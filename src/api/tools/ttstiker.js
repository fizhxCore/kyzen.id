const { getStickers } = require("../../lib/ttstiker.js");

module.exports = function (app) {
  app.get("/tools/ttstiker", async (req, res) => {
    const url = String(req.query.url || "");
    if (!url) return res.status(400).json({ status: false, error: "Parameter url wajib" });

    const hasil = await getStickers(url, { limit: 10, maxPages: 3, noReplies: true });
    if (!hasil.status) return res.status(502).json({ status: false, error: hasil.error });
    res.json({ creator: hasil.Creator, result: { video: hasil.video, stickers: hasil.stickers } });
  });
};
