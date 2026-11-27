// Vercel serverless function: checks job status and returns the video URL
function isFalUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === "https:" && url.hostname === "queue.fal.run";
  } catch (e) {
    return false;
  }
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const key = process.env.FAL_KEY;
  if (!key) return res.status(500).json({ error: "FAL_KEY set pannala." });

  const { statusUrl, responseUrl } = req.body || {};
  // Key leak aagaama irukka, fal URL mattum allow pannrom
  if (!isFalUrl(statusUrl) || !isFalUrl(responseUrl)) {
    return res.status(400).json({ error: "Invalid URL" });
  }
  const headers = { Authorization: `Key ${key}` };

  try {
    const sr = await fetch(statusUrl, { headers, cache: "no-store" });
    const s = await sr.json().catch(() => ({}));
    if (!sr.ok) return res.status(502).json({ error: "Status error " + sr.status });
    if (s.status !== "COMPLETED") return res.status(200).json({ status: s.status });

    const rr = await fetch(responseUrl, { headers, cache: "no-store" });
    const result = await rr.json().catch(() => ({}));
    if (!rr.ok) {
      return res.status(502).json({ error: "Generation fail aachu (" + rr.status + ")" });
    }
    const url = result && result.video && result.video.url ? result.video.url : null;
    return res.status(200).json({ status: "COMPLETED", videoUrl: url });
  } catch (e) {
    return res.status(500).json({ error: "Server error: " + e.message });
  }
};
