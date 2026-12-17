// Alight Motion Preset Info, by: Dezzify
const axios = require("axios");
const cheerio = require("cheerio");

module.exports = function (app) {
  app.get("/tools/aminfo", async (req, res) => {
    const url = String(req.query.url || "");
    if (!/^https:\/\/(alightcreative\.com|alight\.link)\//.test(url)) return res.status(400).json({ status: false, error: "Parameter url harus link preset Alight Motion" });

    try {
      const r = await axios.get(url, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36" },
        timeout: 15000,
      });
      const $ = cheerio.load(r.data);
      const meta = (p) => $(`meta[property="og:${p}"]`).attr("content") || null;
      res.json({ result: { title: meta("title"), thumbnail: meta("image"), description: meta("description"), importUrl: meta("url") || url } });
    } catch (e) {
      res.status(502).json({ status: false, error: `Gagal mengambil data: ${e.message}` });
    }
  });
};
