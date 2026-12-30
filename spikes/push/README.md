# Spike 0 — Web Push on Cloudflare Workers Free Plan

Throwaway experiment for task **T0.4**. Nothing in `apps/` or `packages/` imports from `spikes/`.

> **Isolation note:** Because `pnpm-workspace.yaml` excludes `spikes/`, install dependencies inside `spikes/push/` with `--ignore-workspace --lockfile=false` so the root `pnpm-lock.yaml` and root `package.json` stay untouched.

## Files

- `src/shared.ts` — VAPID/Web Push helper (`@pushforge/builder` using Web Crypto API), bounded-concurrency batch runner, synthetic P-256 subscription generator, minimal PWA test page + service worker.
- `src/direct.ts` — Direct-from-tick variant (`wrangler.direct.jsonc`). Endpoints: `GET /`, `GET /health`, `POST /sink`, `POST /send-real`, `POST /bench/direct`.
- `src/queue.ts` — Queue consumer variant (`wrangler.queue.jsonc`). Endpoints: `GET /`, `GET /health`, `POST /sink`, `POST /send-real`, `POST /bench/queue`, plus `queue()` consumer handler.
- `.dev.vars.example` — Secret names template (never commit `.dev.vars` or real keys/subscriptions).

## Setup (one-time)

Run all commands from `spikes/push/`:

```bash
cd spikes/push
pnpm --ignore-workspace install --lockfile=false
```

### 1. Authenticate Wrangler

```bash
pnpm exec wrangler login
pnpm exec wrangler whoami
```

### 2. Generate VAPID keys and admin token

```bash
pnpm run vapid
```

Generate a random bearer token for protecting the spike endpoints:

```bash
node -e "console.log(require('node:crypto').randomBytes(24).toString('base64url'))"
```

Copy `.dev.vars.example` to `.dev.vars` and fill in `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (single-line JSON JWK), `VAPID_SUBJECT` (`mailto:...`), and `SPIKE_ADMIN_TOKEN`.

### 3. Deploy Direct variant and set secrets

```bash
pnpm run deploy:direct
pnpm exec wrangler secret put VAPID_PUBLIC_KEY -c wrangler.direct.jsonc
pnpm exec wrangler secret put VAPID_PRIVATE_KEY -c wrangler.direct.jsonc
pnpm exec wrangler secret put VAPID_SUBJECT -c wrangler.direct.jsonc
pnpm exec wrangler secret put SPIKE_ADMIN_TOKEN -c wrangler.direct.jsonc
```

### 4. Phone test (real Web Push)

1. Open the deployed `https://growtracks-spike0-push-direct.<your-subdomain>.workers.dev` URL on your phone.
   - **iOS 16.4+:** Tap *Share → Add to Home Screen*, then open from the Home Screen icon.
   - **Android Chrome:** Open directly or install via menu.
2. Paste `SPIKE_ADMIN_TOKEN` and tap **1. Enable Push & Send Test**.
3. Confirm a real notification arrives on the device.

### 5. Measure Direct variant (`N = 1, 10, 25, 50`)

Start `wrangler tail` in a second terminal to record Cloudflare's `cpuTime` / `outcome`:

```bash
pnpm run tail:direct
```

Trigger each benchmark run (using `curl` or PowerShell `Invoke-RestMethod`):

```bash
# Replace URL and TOKEN
for N in 1 10 25 50; do
  curl -sS -X POST "$DIRECT_URL/bench/direct" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"n\": $N, \"concurrency\": 6}"
  echo ""
done
```

> **Note on self-sink vs external sink:** Calling the Worker's own `/sink` tests full crypto + HTTP round-trip, **or** you can deploy a second trivial `sink` Worker on `*.workers.dev` (or another HTTPS endpoint returning `201`) to measure external `fetch` subrequests without double-counting self-requests. Record which sink you used in `docs/spikes/spike-0-push.md`.

### 6. Deploy & measure Queue variant (batch sizes `1` and `10`)

```bash
pnpm exec wrangler queues create growtracks-spike0-push-q
pnpm run deploy:queue
pnpm exec wrangler secret put VAPID_PUBLIC_KEY -c wrangler.queue.jsonc
pnpm exec wrangler secret put VAPID_PRIVATE_KEY -c wrangler.queue.jsonc
pnpm exec wrangler secret put VAPID_SUBJECT -c wrangler.queue.jsonc
pnpm exec wrangler secret put SPIKE_ADMIN_TOKEN -c wrangler.queue.jsonc
```

In a second terminal:

```bash
pnpm run tail:queue
```

Enqueue 100 synthetic notifications (pass criterion):

```bash
curl -sS -X POST "$QUEUE_URL/bench/queue" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"n": 100}'
```

To measure `max_batch_size = 1`, change `"max_batch_size": 1` in `wrangler.queue.jsonc`, redeploy (`pnpm run deploy:queue`), and run again.

## Cleanup (after Spike 0 verdict is recorded)

```bash
pnpm exec wrangler delete -c wrangler.direct.jsonc
pnpm exec wrangler delete -c wrangler.queue.jsonc
pnpm exec wrangler queues delete growtracks-spike0-push-q
```
