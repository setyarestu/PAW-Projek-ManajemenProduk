const express = require("express");
const path = require("path");
require("dotenv").config();

const acaraRoutes = require("./acaraRoutes");

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

const acaraRoot = require("./acaraController");
const { tanyaAiPerihalAcara } = require("./services/gemini.service");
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
app.use("/api/acara", acaraRoutes);

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

module.exports = app;

