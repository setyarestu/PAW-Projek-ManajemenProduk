const { GoogleGenAI } = require("@google/genai");

function getAiClient() {
  const apiKey = String(process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey || !(apiKey.startsWith("AIza") || apiKey.startsWith("AQ."))) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

function buatDeskripsiFallback({
  judul,
  tanggal,
  lokasi,
  pembicara,
  target_peserta,
  gaya_bahasa = "Formal",
}) {
  if (gaya_bahasa === "Santai") {
    return (
      `Halo ${target_peserta}! Yuk ikutan "${judul}" bareng ${pembicara} pada ${tanggal} di ${lokasi}. ` +
      `Catat tanggalnya dan jangan sampai kelewatan!`
    );
  }
  return (
    `Diselenggarakan kegiatan "${judul}" pada ${tanggal} bertempat di ${lokasi} bersama pembicara ${pembicara}, ` +
    `yang ditujukan bagi ${target_peserta}. Silakan mengikuti acara sesuai jadwal yang telah ditentukan.`
  );
}

function jawabChatFallback({ pertanyaan, daftarAcara = [], acaraAktif = null }) {
  const q = String(pertanyaan || "").toLowerCase();
  const target =
    acaraAktif && acaraAktif.judul ? acaraAktif : daftarAcara[0] || null;

  if (!target) {
    return "Belum ada data acara yang tersimpan maupun yang sedang diisi di form. Isi data acara terlebih dahulu ya.";
  }

  if (q.includes("jadwal") || q.includes("tanggal") || q.includes("kapan")) {
    return `Acara "${target.judul}" dijadwalkan pada ${target.tanggal}.`;
  }
  if (q.includes("lokasi") || q.includes("tempat") || q.includes("di mana")) {
    return `Lokasi acara "${target.judul}" berada di ${target.lokasi}.`;
  }
  if (q.includes("pembicara") || q.includes("siapa")) {
    return `Pembicara untuk "${target.judul}" adalah ${target.pembicara}, dengan target peserta ${target.target_peserta}.`;
  }
  if (q.includes("promosi") || q.includes("ajakan") || q.includes("caption")) {
    return `Jangan lewatkan "${target.judul}" bersama ${target.pembicara} pada ${target.tanggal} di ${target.lokasi}, khusus untuk ${target.target_peserta}!`;
  }
  if (q.includes("daftar") || q.includes("semua acara")) {
    if (!daftarAcara.length) return "Belum ada acara tersimpan di daftar.";
    return daftarAcara
      .map((a, i) => `${i + 1}. ${a.judul} (${a.tanggal}, ${a.lokasi})`)
      .join("\n");
  }

  return (
    `Ringkasan acara "${target.judul}": tanggal ${target.tanggal}, lokasi di ${target.lokasi}, ` +
    `pembicara ${target.pembicara}, target peserta ${target.target_peserta}.`
  );
}

async function panggilGeminiDenganFallback(prompt) {
  const ai = getAiClient();
  if (!ai) {
    throw new Error("GEMINI_API_KEY belum menggunakan kunci AIza... yang valid.");
  }

  const modelUtama = String(process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  try {
    return await ai.models.generateContent({
      model: modelUtama,
      contents: prompt,
    });
  } catch (err) {
    if (modelUtama !== "gemini-2.5-flash") {
      return await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });
    }
    throw err;
  }
}

async function generateDeskripsiAcara({
  judul,
  tanggal,
  lokasi,
  pembicara,
  target_peserta,
  gaya_bahasa = "Formal",
}) {
  const gaya = gaya_bahasa === "Santai" ? "Santai" : "Formal";

  const prompt = `
Buatkan deskripsi acara dalam Bahasa Indonesia dengan gaya bahasa ${gaya}.
Gunakan HANYA informasi berikut dan jangan mengarang fakta baru di luar data ini:
- Judul Acara: ${judul}
- Tanggal: ${tanggal}
- Lokasi: ${lokasi}
- Pembicara: ${pembicara}
- Target Peserta: ${target_peserta}

Tulis deskripsi yang jelas, informatif, dan menarik untuk dipublikasikan.
`.trim();

  try {
    const response = await panggilGeminiDenganFallback(prompt);
    return response.text;
  } catch (err) {
    return buatDeskripsiFallback({
      judul,
      tanggal,
      lokasi,
      pembicara,
      target_peserta,
      gaya_bahasa: gaya,
    });
  }
}

function formatDaftarAcara(daftarAcara = []) {
  if (!Array.isArray(daftarAcara) || daftarAcara.length === 0) {
    return "Belum ada data acara yang tersimpan.";
  }

  return daftarAcara
    .map(
      (a, i) =>
        `${i + 1}. Judul: ${a.judul} | Tanggal: ${a.tanggal} | Lokasi: ${a.lokasi} | Pembicara: ${a.pembicara} | Target Peserta: ${a.target_peserta} | Deskripsi: ${a.deskripsi || "-"}`
    )
    .join("\n");
}

async function tanyaAiPerihalAcara({
  pertanyaan,
  daftarAcara = [],
  acaraAktif = null,
}) {
  const ringkasanDaftar = formatDaftarAcara(daftarAcara);
  const infoAcaraAktif =
    acaraAktif &&
    (acaraAktif.judul ||
      acaraAktif.tanggal ||
      acaraAktif.lokasi ||
      acaraAktif.pembicara)
      ? `Judul: ${acaraAktif.judul || "-"} | Tanggal: ${acaraAktif.tanggal || "-"} | Lokasi: ${acaraAktif.lokasi || "-"} | Pembicara: ${acaraAktif.pembicara || "-"} | Target Peserta: ${acaraAktif.target_peserta || "-"} | Deskripsi: ${acaraAktif.deskripsi || "-"}`
      : "Tidak ada acara spesifik yang sedang difokuskan di form.";

  const prompt = `
Kamu adalah asisten AI khusus untuk panitia acara di aplikasi "Asisten Deskripsi Acara Berbasis AI".
Jawab pertanyaan pengguna dalam Bahasa Indonesia yang jelas, ringkas, dan membantu seputar acara (jadwal, lokasi, pembicara, target peserta, ide promosi, rundown singkat, atau penyempurnaan deskripsi acara).
Jika pertanyaan di luar topik acara, tetap jawab dengan benar, ramah, dan ringkas; bila relevan, kaitkan kembali dengan acara.
Jika informasi acara belum ada pada data di bawah, katakan sejujurnya tanpa mengarang fakta baru.

Acara yang sedang dibuka/diisi di form:
${infoAcaraAktif}

Daftar seluruh acara tersimpan:
${ringkasanDaftar}

Pertanyaan panitia:
${pertanyaan}
`.trim();

  try {
    const response = await panggilGeminiDenganFallback(prompt);
    return response.text;
  } catch (err) {
    console.warn("Gemini chat gagal:", err.message); return jawabChatFallback({ pertanyaan, daftarAcara, acaraAktif });
  }
}

module.exports = { generateDeskripsiAcara, tanyaAiPerihalAcara };