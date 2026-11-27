// Vercel serverless function: submits a job to fal.ai queue
// Model IDs: fal.ai-la check pannikko, maaridha irukkalaam.
const TEXT_MODEL = "fal-ai/kling-video/v1.6/standard/text-to-video";
const IMAGE_MODEL = "fal-ai/kling-video/v1.6/standard/image-to-video";

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const key = process.env.FAL_KEY;
  if (!key) return res.status(500).json({ error: "FAL_KEY environment variable set pannala." });

  const { prompt, duration, aspectRatio, imageDataUrl } = req.body || {};
  if (!prompt || typeof prompt !== "string" || prompt.length > 2000) {
    return res.status(400).json({ error: "Prompt sariya illa." });
  }

  const body = {
    prompt,
    duration: Number(duration) === 10 ? "10" : "5",
  };

  let model = TEXT_MODEL;
  if (imageDataUrl) {
    if (typeof imageDataUrl !== "string" || !imageDataUrl.startsWith("data:image/")) {
      return res.status(400).json({ error: "Image sariya illa." });
    }
    model = IMAGE_MODEL;
    body.image_url = imageDataUrl;
  } else {
    body.aspect_ratio = ["9:16", "16:9", "1:1"].includes(aspectRatio) ? aspectRatio : "16:9";
  }

  try {
    const r = await fetch(`https://queue.fal.run/${model}`, {
      method: "POST",
      headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const detail = data && data.detail ? (typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail)) : "";
      return res.status(502).json({ error: `fal.ai error ${r.status}. ${detail}`.trim() });
    }
    return res.status(200).json({ statusUrl: data.status_url, responseUrl: data.response_url });
  } catch (e) {
    return res.status(500).json({ error: "Server error: " + e.message });
  }
};
