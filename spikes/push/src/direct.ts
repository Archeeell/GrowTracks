import {
  epochSeconds,
  generateSyntheticSubscription,
  isAuthorized,
  isValidHttpsSink,
  jsonResponse,
  renderManifestJson,
  renderServiceWorkerJs,
  renderTestPageHtml,
  runPushBatch,
  sendOnePush,
  validateSubscription,
  type SpikeEnv,
} from './shared';

interface DirectScaleBody {
  n?: number;
  concurrency?: number;
  sinkUrl?: string;
}

export default {
  async fetch(request: Request, env: SpikeEnv): Promise<Response> {
    const url = new URL(request.url);

    // Public PWA shell assets for phone testing (no secrets, no subscriptions).
    if (request.method === 'GET' && url.pathname === '/') {
      return new Response(renderTestPageHtml(env.VAPID_PUBLIC_KEY ?? '', 'direct'), {
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
    if (request.method === 'GET' && url.pathname === '/sw.js') {
      return new Response(renderServiceWorkerJs(), {
        headers: { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
    if (request.method === 'GET' && url.pathname === '/manifest.webmanifest') {
      return new Response(renderManifestJson(), {
        headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
      });
    }
    if (request.method === 'GET' && url.pathname === '/health') {
      return jsonResponse({ ok: true, mode: 'direct', serverTime: epochSeconds() });
    }

    // Synthetic push sink endpoint: returns 201 Created to emulate a push service
    // without contacting Google/Apple/Mozilla servers during scale tests.
    if (request.method === 'POST' && url.pathname === '/sink') {
      await request.body?.cancel();
      return new Response(null, { status: 201 });
    }

    // All mutation / push trigger endpoints require bearer auth so the public
    // workers.dev URL cannot be abused to send pushes or burn quota.
    if (!isAuthorized(request, env)) {
      return jsonResponse({ error: 'unauthorized' }, 401);
    }

    // Real single-device Web Push verification (never logs endpoint/keys).
    if (request.method === 'POST' && url.pathname === '/send-real') {
      const body = (await request.json().catch(() => null)) as { subscription?: unknown } | null;
      const subscription = validateSubscription(body?.subscription);
      if (!subscription) {
        return jsonResponse({ error: 'invalid_subscription' }, 400);
      }

      const result = await sendOnePush(env, subscription, {
        title: 'GrowTracks Spike 0 (Direct)',
        body: `Test push at UTC ${epochSeconds()}`,
        tag: `spike0-direct-${epochSeconds()}`,
      });

      const logEvent = {
        event: 'spike0_direct_real',
        status: result.status,
        signMs: Math.round(result.signMs * 100) / 100,
        fetchMs: Math.round(result.fetchMs * 100) / 100,
        error: result.error,
        serverTime: epochSeconds(),
      };
      console.log(JSON.stringify(logEvent));
      return jsonResponse(logEvent, result.status === 201 ? 200 : 502);
    }

    // Scale benchmark: sends N signed + encrypted Web Push requests directly inside
    // one invocation (N = 1, 10, 25, 50 — or up to 60 to observe the 50-subrequest error).
    if (request.method === 'POST' && url.pathname === '/bench/direct') {
      const body = ((await request.json().catch(() => ({}))) ?? {}) as DirectScaleBody;
      const n = Math.max(1, Math.min(100, Math.floor(body.n ?? 1)));
      const concurrency = Math.max(1, Math.min(12, Math.floor(body.concurrency ?? 6)));
      const defaultSink = `${url.origin}/sink`;
      const sinkUrl = isValidHttpsSink(body.sinkUrl ?? defaultSink, url.origin);
      if (!sinkUrl) {
        return jsonResponse({ error: 'invalid_sink_url' }, 400);
      }

      const templateSub = await generateSyntheticSubscription(sinkUrl, 0);
      const runId = `direct-${n}-${epochSeconds()}`;
      const items = Array.from({ length: n }, (_, i) => ({
        subscription: {
          endpoint: `${sinkUrl}${sinkUrl.includes('?') ? '&' : '?'}run=${runId}&i=${i}`,
          keys: templateSub.keys,
        },
        payload: {
          title: 'GrowTracks Ready',
          body: `MAINWORLD: 1 item ready (#${i + 1})`,
          tag: runId,
        },
      }));

      const summary = await runPushBatch(env, items, concurrency);
      const report = {
        event: 'spike0_direct_bench',
        mode: 'direct',
        runId,
        n,
        concurrency,
        sinkKind: sinkUrl === defaultSink ? 'self-sink' : 'external-sink',
        serverTime: epochSeconds(),
        avgSignMsPerPush: Math.round((summary.signingTimeMs / n) * 100) / 100,
        avgFetchMsPerPush: Math.round((summary.fetchTimeMs / n) * 100) / 100,
        ...summary,
      };
      console.log(JSON.stringify(report));
      return jsonResponse(report);
    }

    return jsonResponse({ error: 'not_found' }, 404);
  },

  async scheduled(_controller: ScheduledController, _env: SpikeEnv, _ctx: ExecutionContext): Promise<void> {
    // No active cron trigger configured in wrangler.direct.jsonc; kept for ad-hoc testing.
    console.log(JSON.stringify({ event: 'spike0_direct_scheduled', serverTime: epochSeconds() }));
  },
} satisfies ExportedHandler<SpikeEnv>;
