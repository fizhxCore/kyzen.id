let antre = Promise.resolve();

module.exports = function (app) {
  app.get("/canvas/quote4", async (req, res) => {
    const text = String(req.query.text || "").replace(/\s+/g, " ").trim();
    if (!text || text.length > 120) return res.status(400).json({ status: false, error: "Parameter text wajib, maksimal 120 huruf" });

    const { makeQuote } = await import("../../lib/quote4.mjs");
    const job = antre.then(() => makeQuote(text));
    antre = job.catch(() => {});
    res.type("jpg").send(await job);
  });
};
