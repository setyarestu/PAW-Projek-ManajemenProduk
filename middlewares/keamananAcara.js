const LABEL = {
  judul: "Judul",
  lokasi: "Lokasi",
  pembicara: "Pembicara",
  target_peserta: "Target peserta",
  deskripsi: "Deskripsi",
};

const ATURAN = {
  judul: { min: 3, max: 100, wajib: true },
  lokasi: { min: 3, max: 100, wajib: true },
  pembicara: { min: 3, max: 100, wajib: true },
  target_peserta: { min: 3, max: 100, wajib: true },
  deskripsi: { min: 0, max: 2000, wajib: false },
};

function tolak(res, pesan) {
  return res.status(400).json({ success: false, message: pesan });
}

// Sanitasi: buang blok script/style, buang tag HTML, buang karakter kontrol, rapikan spasi
function bersihkan(nilai) {
  return String(nilai)
    .replace(/<(script|style)[\s\S]*?>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim();
}

function tanggalValid(t) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const d = new Date(t + "T00:00:00Z");
  if (isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== t) return false;
  const tahun = Number(t.slice(0, 4));
  return tahun >= 2000 && tahun <= 2100;
}

function sanitasiValidasi(req, res, next) {
  const method = req.method;
  const path = req.path;

  if (path === "/chat") {
    if (method === "POST" && req.body && typeof req.body.message === "string") {
      req.body.message = bersihkan(req.body.message);
    }
    return next();
  }

  if (/^\/[^/]+$/.test(path) && path !== "/generate-deskripsi" && !/^\/\d{1,9}$/.test(path)) {
    return tolak(res, "ID tidak valid");
  }

  const menulis =
    (method === "POST" && (path === "/" || path === "/generate-deskripsi")) ||
    (method === "PUT" && /^\/\d+$/.test(path));
  if (!menulis) return next();

  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return tolak(res, "Data harus berupa objek JSON");
  }

  for (const field of Object.keys(ATURAN)) {
    const aturan = ATURAN[field];
    let nilai = body[field];
    if (nilai === undefined || nilai === null) {
      if (aturan.wajib) return tolak(res, LABEL[field] + " wajib diisi");
      body[field] = "";
      continue;
    }
    if (typeof nilai !== "string") return tolak(res, LABEL[field] + " harus berupa teks");
    nilai = bersihkan(nilai);
    if (aturan.wajib && nilai.length === 0) return tolak(res, LABEL[field] + " wajib diisi");
    if (nilai.length > 0 && nilai.length < aturan.min) {
      return tolak(res, LABEL[field] + " minimal " + aturan.min + " karakter");
    }
    if (nilai.length > aturan.max) {
      return tolak(res, LABEL[field] + " maksimal " + aturan.max + " karakter");
    }
    body[field] = nilai;
  }

  let tanggal = body.tanggal;
  if (typeof tanggal !== "string") return tolak(res, "Tanggal wajib diisi (YYYY-MM-DD)");
  tanggal = bersihkan(tanggal);
  if (!tanggalValid(tanggal)) {
    return tolak(res, "Tanggal harus format YYYY-MM-DD yang valid (tahun 2000-2100)");
  }
  body.tanggal = tanggal;

  body.gaya_bahasa = body.gaya_bahasa === "Santai" ? "Santai" : "Formal";
  next();
}

function headerAman(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  next();
}

module.exports = { sanitasiValidasi, headerAman, bersihkan };