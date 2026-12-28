/**
 * Keep-alive self-ping service to prevent cold starts on single-instance free-tier hosts.
 *
 * NOTE FOR HORIZONTAL SCALING:
 * When running multiple instances behind a load balancer, set ENABLE_SELF_PING=false
 * and rely on an external uptime monitor or always-on instances instead.
 */
export function startKeepAliveService() {
  const enabled = process.env.ENABLE_SELF_PING === "true";
  const targetUrl = (process.env.SELF_PING_URL || "").trim();

  if (!enabled || !targetUrl || process.env.NODE_ENV === "test") {
    return null;
  }

  const intervalMs = Math.max(
    60_000,
    Number(process.env.SELF_PING_INTERVAL_MS) || 12 * 60 * 1000,
  );

  const ping = async () => {
    try {
      const res = await fetch(targetUrl, {
        method: "GET",
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        console.warn(`[keep-alive] Ping returned status ${res.status}`);
      }
    } catch (err) {
      console.warn("[keep-alive] Ping failed:", err?.message || err);
    }
  };

  const timer = setInterval(ping, intervalMs);
  if (typeof timer.unref === "function") {
    timer.unref();
  }
  console.log(
    `[keep-alive] Enabled: pinging ${targetUrl} every ${Math.round(intervalMs / 60_000)}m`,
  );
  return timer;
}
