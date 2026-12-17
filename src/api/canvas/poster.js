const dns = require("node:dns/promises");
const { BlockList } = require("node:net");

const lokal = new BlockList();
for (const [ip, n] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.168.0.0", 16]]) lokal.addSubnet(ip, n);

async function unduh(url) {
  const u = new URL(url);
  if (u.protocol !== "https:") throw new Error("url harus https");
  const { address, family } = await dns.lookup(u.hostname, { family: 4 });
  if (lokal.check(address, "ipv" + family)) throw new Error("url tidak diizinkan");
  const r = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error("gagal unduh gambar " + r.status);
  const parts = [];
  let size = 0;
  for await (const c of r.body) {
    size += c.length;
    if (size > 8e6) throw new Error("file maksimal 8 MB");
    parts.push(c);
  }
  return Buffer.concat(parts);
}

let antre = Promise.resolve();

module.exports = function (app) {
  app.get("/canvas/poster", async (req, res) => {
    const isi = (k, max) => String(req.query[k] || "").trim().slice(0, max) || undefined;
    try {
      const { makePoster } = await import("../../lib/poster.mjs");
      const job = antre.then(async () => makePoster(await unduh(req.query.url), isi("name", 30), isi("title", 16), isi("desc", 220)));
      antre = job.catch(() => {});
      res.type("jpg").send(await job);
    } catch (e) {
      res.status(400).json({ status: false, error: e.message });
    }
  });
};
