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
  type QueuePushJob,
  type SpikeEnv,
} from './shared';

interface QueueScaleBody {
  n?: number;
  sinkUrl?: string;
}

export default {
  async fetch(request: Request, env: SpikeEnv): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/') {
      return new Response(renderTestPageHtml(env.VAPID_PUBLIC_KEY ?? '', 'queue'), {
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
      return jsonResponse({ ok: true, mode: 'queue', hasQueue: Boolean(env.PUSH_QUEUE), serverTime: epochSeconds() });
    }
    if (request.method === 'POST' && url.pathname === '/sink') {
      await request.body?.cancel();
      return new Response(null, { status: 201 });
    }

    if (!isAuthorized(request, env)) {
      return jsonResponse({ error: 'unauthorized' }, 401);
    }

    if (!env.PUSH_QUEUE) {
      return jsonResponse({ error: 'queue_binding_missing' }, 500);
    }

    // Enqueue a single real device push so the consumer path is exercised end-to-end.
    if (request.method === 'POST' && url.pathname === '/send-real') {
      const body = (await request.json().catch(() => null)) as { subscription?: unknown } | null;
      const subscription = validateSubscription(body?.subscription);
      if (!subscription) {
        return jsonResponse({ error: 'invalid_subscription' }, 400);
      }

      const job: QueuePushJob = {
        runId: `queue-real-${epochSeconds()}`,
        index: 0,
        target: 'real',
        endpoint: subscription.endpoint,
        keys: subscription.keys,
        sentAtEpochSec: epochSeconds(),
        payload: {
          title: 'GrowTracks Spike 0 (Queue)',
          body: `Queued push at UTC ${epochSeconds()}`,
          tag: `spike0-queue-${epochSeconds()}`,
        },
      };
      await env.PUSH_QUEUE.send(job);
      return jsonResponse({ enqueued: true, runId: job.runId, sentAtEpochSec: job.sentAtEpochSec });
    }

    // Enqueue N synthetic jobs (e.g. N=100 for the pass criterion test).
    if (request.method === 'POST' && url.pathname === '/bench/queue') {
      const body = ((await request.json().catch(() => ({}))) ?? {}) as QueueScaleBody;
      const n = Math.max(1, Math.min(100, Math.floor(body.n ?? 100)));
      const defaultSink = `${url.origin}/sink`;
      const sinkUrl = isValidHttpsSink(body.sinkUrl ?? defaultSink, url.origin);
      if (!sinkUrl) {
        return jsonResponse({ error: 'invalid_sink_url' }, 400);
      }

      const templateSub = await generateSyntheticSubscription(sinkUrl, 0);
      const sentAtEpochSec = epochSeconds();
      const runId = `queue-${n}-${sentAtEpochSec}`;

      // sendBatch allows up to 100 messages per call (256 KB total).
      const messages = Array.from({ length: n }, (_, i) => ({
        body: {
          runId,
          index: i,
          target: 'sink' as const,
          endpoint: `${sinkUrl}${sinkUrl.includes('?') ? '&' : '?'}run=${runId}&i=${i}`,
          keys: templateSub.keys,
          sentAtEpochSec,
          payload: {
            title: 'GrowTracks Ready',
            body: `MAINWORLD: 1 item ready (#${i + 1})`,
            tag: runId,
          },
        },
      }));

      const enqueueStart = performance.now();
      await env.PUSH_QUEUE.sendBatch(messages);
      const enqueueWallMs = Math.round((performance.now() - enqueueStart) * 100) / 100;

      const report = {
        event: 'spike0_queue_enqueued',
        runId,
        n,
        sinkKind: sinkUrl === defaultSink ? 'self-sink' : 'external-sink',
        enqueueWallMs,
        sentAtEpochSec,
      };
      console.log(JSON.stringify(report));
      return jsonResponse(report);
    }

    return jsonResponse({ error: 'not_found' }, 404);
  },

  async queue(batch: MessageBatch<QueuePushJob>, env: SpikeEnv): Promise<void> {
    const startSec = epochSeconds();
    const runIds = [...new Set(batch.messages.map((m) => m.body.runId))];
    const minSentAt = Math.min(...batch.messages.map((m) => m.body.sentAtEpochSec));

    if (batch.messages.length === 1) {
      const msg = batch.messages[0]!;
      const res = await sendOnePush(
        env,
        { endpoint: msg.body.endpoint, keys: msg.body.keys },
        msg.body.payload,
      );
      if (res.status >= 200 && res.status < 300) {
        msg.ack();
      } else {
        msg.retry();
      }
      console.log(
        JSON.stringify({
          event: 'spike0_queue_batch',
          batchSize: 1,
          runIds,
          succeeded: res.status >= 200 && res.status < 300 ? 1 : 0,
          failed: res.status >= 200 && res.status < 300 ? 0 : 1,
          status: res.status,
          error: res.error,
          signMs: Math.round(res.signMs * 100) / 100,
          fetchMs: Math.round(res.fetchMs * 100) / 100,
          endToEndSec: epochSeconds() - minSentAt,
          serverTime: startSec,
        }),
      );
      return;
    }

    const items = batch.messages.map((msg) => ({
      subscription: { endpoint: msg.body.endpoint, keys: msg.body.keys },
      payload: msg.body.payload,
    }));

    const summary = await runPushBatch(env, items, 6);
    if (summary.failed === 0) {
      batch.ackAll();
    } else {
      batch.retryAll();
    }

    console.log(
      JSON.stringify({
        event: 'spike0_queue_batch',
        batchSize: batch.messages.length,
        runIds,
        avgSignMsPerPush: Math.round((summary.signingTimeMs / batch.messages.length) * 100) / 100,
        avgFetchMsPerPush: Math.round((summary.fetchTimeMs / batch.messages.length) * 100) / 100,
        endToEndSec: epochSeconds() - minSentAt,
        serverTime: startSec,
        ...summary,
      }),
    );
  },
} satisfies ExportedHandler<SpikeEnv, QueuePushJob>;
