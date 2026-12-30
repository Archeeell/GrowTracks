import { buildPushHTTPRequest } from '@pushforge/builder';

export interface PushSubscriptionInput {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface SpikeEnv {
  SPIKE_MODE: 'direct' | 'queue';
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  VAPID_SUBJECT: string;
  SPIKE_ADMIN_TOKEN: string;
  PUSH_QUEUE?: Queue<QueuePushJob>;
}

export interface QueuePushJob {
  runId: string;
  index: number;
  target: 'real' | 'sink';
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  sentAtEpochSec: number;
  payload: {
    title: string;
    body: string;
    tag: string;
  };
}

export interface PushResultSummary {
  total: number;
  succeeded: number;
  failed: number;
  firstError: string | null;
  statuses: Record<string, number>;
  elapsedWallMs: number;
  signingTimeMs: number;
  fetchTimeMs: number;
  subrequestsAttempted: number;
}

export function epochSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

export function isAuthorized(request: Request, env: SpikeEnv): boolean {
  if (!env.SPIKE_ADMIN_TOKEN) {
    return false;
  }
  const auth = request.headers.get('Authorization') ?? '';
  const expected = `Bearer ${env.SPIKE_ADMIN_TOKEN}`;
  if (auth.length !== expected.length) {
    return false;
  }
  // Constant-time comparison to avoid trivial timing leaks on the temporary test URL.
  let diff = 0;
  for (let i = 0; i < auth.length; i += 1) {
    diff |= auth.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

export function validateSubscription(input: unknown): PushSubscriptionInput | null {
  if (!input || typeof input !== 'object') return null;
  const candidate = input as Record<string, unknown>;
  if (typeof candidate['endpoint'] !== 'string') return null;
  try {
    const parsed = new URL(candidate['endpoint']);
    if (parsed.protocol !== 'https:') return null;
  } catch {
    return null;
  }
  const keys = candidate['keys'];
  if (!keys || typeof keys !== 'object') return null;
  const keysObj = keys as Record<string, unknown>;
  if (typeof keysObj['p256dh'] !== 'string' || typeof keysObj['auth'] !== 'string') return null;
  if (keysObj['p256dh'].length < 16 || keysObj['auth'].length < 8) return null;

  return {
    endpoint: candidate['endpoint'],
    keys: {
      p256dh: keysObj['p256dh'],
      auth: keysObj['auth'],
    },
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Generates a valid synthetic P-256 ECDH subscription keypair at runtime so
 * every scale-test push runs the exact same ECDH + AES-GCM + VAPID ES256 crypto
 * work as a real browser subscription — without touching any real user device.
 *
 * Pre-generating one keypair outside the timed loop lets us isolate per-push
 * signing/encryption CPU cost.
 */
export async function generateSyntheticSubscription(
  sinkUrl: string,
  index: number,
): Promise<PushSubscriptionInput> {
  const keyPair = (await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits'],
  )) as CryptoKeyPair;
  const rawPublic = new Uint8Array(
    (await crypto.subtle.exportKey('raw', keyPair.publicKey)) as ArrayBuffer,
  );
  const authBytes = new Uint8Array(16);
  crypto.getRandomValues(authBytes);

  const separator = sinkUrl.includes('?') ? '&' : '?';
  return {
    endpoint: `${sinkUrl}${separator}sub=${index}`,
    keys: {
      p256dh: bytesToBase64Url(rawPublic),
      auth: bytesToBase64Url(authBytes),
    },
  };
}

export function isValidHttpsSink(sinkUrl: string, selfOrigin: string): string | null {
  try {
    const parsed = new URL(sinkUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    // Allow http only for local wrangler dev.
    if (parsed.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(parsed.hostname)) {
      return null;
    }
    if (parsed.origin === selfOrigin) {
      // Allowed — note: self-fetch works via Workers subrequest, or callers can use a separate sink URL.
      return parsed.toString();
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function sendOnePush(
  env: SpikeEnv,
  subscription: PushSubscriptionInput,
  payload: { title: string; body: string; tag: string },
): Promise<{ status: number; signMs: number; fetchMs: number; error: string | null }> {
  const signStart = performance.now();
  const { endpoint, headers, body } = await buildPushHTTPRequest({
    privateJWK: env.VAPID_PRIVATE_KEY,
    subscription,
    message: {
      payload,
      adminContact: env.VAPID_SUBJECT || 'mailto:spike0@example.com',
      options: {
        ttl: 300,
        urgency: 'high',
      },
    },
  });
  const signMs = performance.now() - signStart;

  const fetchStart = performance.now();
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body,
    });
    // Consume/cancel body to release connection promptly per Workers best practices.
    await response.body?.cancel();
    const fetchMs = performance.now() - fetchStart;
    return {
      status: response.status,
      signMs,
      fetchMs,
      error: response.ok ? null : `HTTP ${response.status}`,
    };
  } catch (err) {
    const fetchMs = performance.now() - fetchStart;
    return {
      status: 0,
      signMs,
      fetchMs,
      error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
    };
  }
}

/**
 * Runs N pushes with bounded concurrency (default 6 to match Cloudflare's
 * simultaneous open connection limit).
 */
export async function runPushBatch(
  env: SpikeEnv,
  items: Array<{ subscription: PushSubscriptionInput; payload: { title: string; body: string; tag: string } }>,
  concurrency = 6,
): Promise<PushResultSummary> {
  const wallStart = performance.now();
  const statuses: Record<string, number> = {};
  let succeeded = 0;
  let failed = 0;
  let firstError: string | null = null;
  let signingTimeMs = 0;
  let fetchTimeMs = 0;
  let subrequestsAttempted = 0;

  let cursor = 0;
  const workerCount = Math.min(Math.max(1, concurrency), items.length);

  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      const item = items[idx]!;
      subrequestsAttempted += 1;
      try {
        const res = await sendOnePush(env, item.subscription, item.payload);
        signingTimeMs += res.signMs;
        fetchTimeMs += res.fetchMs;
        const key = String(res.status);
        statuses[key] = (statuses[key] ?? 0) + 1;
        if (res.status >= 200 && res.status < 300) {
          succeeded += 1;
        } else {
          failed += 1;
          if (!firstError && res.error) {
            firstError = res.error;
          }
        }
      } catch (err) {
        failed += 1;
        const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
        statuses['thrown'] = (statuses['thrown'] ?? 0) + 1;
        if (!firstError) {
          firstError = message;
        }
      }
    }
  });

  await Promise.all(workers);

  return {
    total: items.length,
    succeeded,
    failed,
    firstError,
    statuses,
    elapsedWallMs: Math.round((performance.now() - wallStart) * 100) / 100,
    signingTimeMs: Math.round(signingTimeMs * 100) / 100,
    fetchTimeMs: Math.round(fetchTimeMs * 100) / 100,
    subrequestsAttempted,
  };
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function renderServiceWorkerJs(): string {
  return `self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = { title: 'GrowTracks Spike 0', body: 'Push received!', tag: 'spike-0' };
  try {
    if (event.data) {
      data = Object.assign(data, event.data.json());
    }
  } catch {
    if (event.data) {
      data.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      tag: data.tag,
      renotify: true,
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      if (clients.length > 0) {
        return clients[0].focus();
      }
      return self.clients.openWindow('/');
    }),
  );
});
`;
}

export function renderManifestJson(): string {
  return JSON.stringify(
    {
      name: 'GrowTracks Spike 0',
      short_name: 'GT Spike 0',
      start_url: '/',
      display: 'standalone',
      background_color: '#111827',
      theme_color: '#10b981',
    },
    null,
    2,
  );
}

export function renderTestPageHtml(publicVapidKey: string, mode: 'direct' | 'queue'): string {
  const escapedKey = JSON.stringify(publicVapidKey);
  const escapedMode = JSON.stringify(mode);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#10b981" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <title>GrowTracks Spike 0 — Web Push Test</title>
  <style>
    :root { color-scheme: dark; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; padding: 1.25rem; background: #111827; color: #f3f4f6; line-height: 1.5; max-width: 640px; margin-inline: auto; }
    h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
    p, li { font-size: 0.92rem; color: #d1d5db; }
    label { display: block; font-size: 0.85rem; margin: 0.75rem 0 0.25rem; color: #e5e7eb; }
    input { width: 100%; box-sizing: border-box; padding: 0.6rem; border-radius: 8px; border: 1px solid #374151; background: #1f2937; color: #f9fafb; font-size: 0.95rem; }
    button { margin: 0.5rem 0.4rem 0 0; padding: 0.65rem 1rem; border: 0; border-radius: 8px; background: #10b981; color: #052e16; font-weight: 600; font-size: 0.92rem; cursor: pointer; }
    button.secondary { background: #374151; color: #f9fafb; }
    pre { margin-top: 1rem; padding: 0.75rem; background: #030712; border: 1px solid #374151; border-radius: 8px; overflow-x: auto; font-size: 0.78rem; white-space: pre-wrap; word-break: break-all; }
    .note { padding: 0.75rem; border-radius: 8px; background: #1f2937; border-left: 3px solid #f59e0b; margin: 0.75rem 0; font-size: 0.85rem; }
  </style>
</head>
<body>
  <h1>GrowTracks Spike 0 — Web Push Test (${mode})</h1>
  <div class="note">
    <strong>iOS 16.4+:</strong> Tap <em>Share → Add to Home Screen</em> first, then open this page from your Home Screen icon so Push API is available.
  </div>
  <p>This throwaway test page verifies a real Web Push notification reaches your phone without saving your subscription to git.</p>

  <label for="token">Spike Admin Token (from <code>.dev.vars</code> / Cloudflare secret)</label>
  <input id="token" type="password" placeholder="Paste SPIKE_ADMIN_TOKEN" autocomplete="off" />

  <div>
    <button id="btn-sub">1. Enable Push &amp; Send Test</button>
    <button id="btn-copy" class="secondary">Copy Subscription JSON</button>
  </div>

  <pre id="out">Ready. Mode: ${mode}</pre>

  <script>
    const VAPID_PUBLIC_KEY = ${escapedKey};
    const MODE = ${escapedMode};
    const out = document.getElementById('out');
    let lastSub = null;

    function log(msg) {
      out.textContent = typeof msg === 'string' ? msg : JSON.stringify(msg, null, 2);
    }

    function urlBase64ToUint8Array(base64String) {
      const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
      const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
      const rawData = atob(base64);
      const outputArray = new Uint8Array(rawData.length);
      for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
      }
      return outputArray;
    }

    document.getElementById('btn-sub').addEventListener('click', async () => {
      try {
        const token = document.getElementById('token').value.trim();
        if (!token) {
          log('Please paste SPIKE_ADMIN_TOKEN first.');
          return;
        }
        if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
          log('Push API unavailable. On iOS, install to Home Screen first.');
          return;
        }
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          log('Notification permission: ' + permission);
          return;
        }
        const reg = await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        });
        lastSub = sub.toJSON();
        log('Sending real test push via /send-real ...');
        const res = await fetch('/send-real', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token,
          },
          body: JSON.stringify({ subscription: lastSub }),
        });
        const data = await res.json();
        log({ mode: MODE, status: res.status, result: data });
      } catch (err) {
        log('Error: ' + (err && err.message ? err.message : String(err)));
      }
    });

    document.getElementById('btn-copy').addEventListener('click', async () => {
      if (!lastSub) {
        log('Subscribe first.');
        return;
      }
      await navigator.clipboard.writeText(JSON.stringify(lastSub));
      log('Copied subscription JSON to clipboard (do NOT commit it to git!).');
    });
  </script>
</body>
</html>
`;
}
