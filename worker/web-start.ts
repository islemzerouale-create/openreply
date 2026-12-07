import http from "node:http";
import "./dm-worker";

// Render (and most PaaS free tiers) require an HTTP port. The worker itself is
// a long-running consumer, so this wrapper only answers health checks; Render
// keeps the service awake off real traffic, and the queue does the actual work.
const port = Number(process.env.PORT ?? 10000);

http
  .createServer((_req, res) => {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
  })
  .listen(port, () => {
    console.log(`[DM Worker] health server listening on :${port}`);
  });

// Free Render instances sleep after 15 idle minutes. A request through the
// public proxy counts as activity, so ping our own URL well inside that window.
const publicUrl = process.env.RENDER_EXTERNAL_URL;
if (publicUrl) {
  setInterval(() => {
    void fetch(`${publicUrl}/healthz`).catch(() => {});
  }, 8 * 60_000);
  console.log(`[DM Worker] self-ping enabled for ${publicUrl}`);
}
