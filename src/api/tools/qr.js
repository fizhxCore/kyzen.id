const QRCode = require("qrcode");

module.exports = function (app) {
  app.get("/tools/qr", async (req, res) => {
    const text = String(req.query.text || "");
    if (!text || text.length > 1000) return res.status(400).json({ status: false, error: "Parameter text wajib, maksimal 1000 huruf" });
    res.type("png").send(await QRCode.toBuffer(text, { width: 600, margin: 2 }));
  });
};
