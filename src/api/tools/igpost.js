const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">").replace(/&amp;/g, "&");

module.exports = function (app) {
  app.get("/tools/igpost", async (req, res) => {
    const code = String(req.query.url || "").match(/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(?:p|reel)\/([\w-]+)/)?.[1];
    if (!code) return res.status(400).json({ status: false, error: "Parameter url harus link post/reel Instagram" });

    const r = await fetch(`https://www.instagram.com/p/${code}/`, {
      headers: { "User-Agent": "facebookexternalhit/1.1" },
      signal: AbortSignal.timeout(15000),
    });
    const html = await r.text();
    const meta = (p) => {
      const m = html.match(new RegExp(`<meta property="${p}" content="([^"]*)"`));
      return m && decode(m[1]);
    };

    const image = meta("og:image");
    if (!image) return res.status(502).json({ status: false, error: `Data tidak ditemukan (IG status ${r.status})` });

    const desc = meta("og:description") || "";
    res.json({ result: { caption: desc.match(/: "([\s\S]*)"/)?.[1] ?? desc, image } });
  });
};
