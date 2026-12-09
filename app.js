const express = require("express");
const path = require("path");
require("dotenv").config();

const acaraRoutes = require("./acaraRoutes");

const app = express();
app.use(require("./middlewares/keamananAcara").headerAman);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

const acaraRoot = require("./acaraController");
const { tanyaAiPerihalAcara } = require("./services/gemini.service");
app.use("/api/acara", require("./middlewares/keamananAcara").sanitasiValidasi);
app.post("/api/acara/chat", require("./middlewares/validateChatInput"), async (req, res) => {
  try {
    let daftarAcara = [];
    const resPalsu = {
      status() { return this; },
      json(b) { daftarAcara = Array.isArray(b) ? b : (b && b.data) || []; return this; },
    };
    await acaraRoot.getAll({}, resPalsu);
    const reply = await tanyaAiPerihalAcara({
      pertanyaan: req.body.message,
      daftarAcara,
      acaraAktif: req.body.acaraAktif || null,
    });
    res.json({ success: true, data: { reply } });
  } catch (err) {
    console.error("Error chat AI:", err);
    res.status(500).json({ success: false, message: "Gagal memproses pertanyaan ke AI." });
  }
});
app.get("/api/acara", async (req, res, next) => {
  if (req.query.q === undefined) return next();
  const q = req.query.q;
  if (typeof q !== "string") {
    return res.status(400).json({ success: false, message: "Parameter q harus berupa teks" });
  }
  if (q.length > 100) {
    return res.status(400).json({ success: false, message: "Kata kunci maksimal 100 karakter" });
  }
  let daftar = [];
  const resPalsu = {
    status() { return this; },
    json(b) { daftar = Array.isArray(b) ? b : (b && b.data) || []; return this; },
  };
  await require("./acaraController").getAll({}, resPalsu);
  const kata = q.trim().toLowerCase();
  const hasil = daftar.filter((a) =>
    [a.judul, a.lokasi, a.pembicara, a.target_peserta].some((v) => String(v || "").toLowerCase().includes(kata))
  );
  res.json({ success: true, data: hasil });
});
app.use("/api/acara", acaraRoutes);

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ success: false, message: "Permintaan tidak valid" });
});

module.exports = app;

