const {
  generateDeskripsiAcara,
  tanyaAiPerihalAcara,
} = require("../services/gemini.service");

let nextId = 1;
let acaraList = [];

function validasiFieldWajib(body) {
  const judul = String(body.judul || "").trim();
  const tanggal = String(body.tanggal || "").trim();
  const lokasi = String(body.lokasi || "").trim();
  const pembicara = String(body.pembicara || "").trim();
  const target_peserta = String(body.target_peserta || "").trim();
  const gaya_bahasa = body.gaya_bahasa === "Santai" ? "Santai" : "Formal";
  const deskripsi = String(body.deskripsi || "").trim();

  if (!judul || !tanggal || !lokasi || !pembicara || !target_peserta) {
    return {
      valid: false,
      message:
        "Judul, tanggal, lokasi, pembicara, dan target peserta wajib diisi.",
    };
  }

  return {
    valid: true,
    data: {
      judul,
      tanggal,
      lokasi,
      pembicara,
      target_peserta,
      gaya_bahasa,
      deskripsi,
    },
  };
}

exports.getAll = (req, res) => {
  res.json({
    success: true,
    data: acaraList,
  });
};

exports.create = (req, res) => {
  const cek = validasiFieldWajib(req.body || {});
  if (!cek.valid) {
    return res.status(400).json({ success: false, message: cek.message });
  }

  const baru = {
    id: nextId++,
    ...cek.data,
  };
  acaraList.push(baru);

  return res.status(201).json({
    success: true,
    message: "Data acara berhasil disimpan.",
    data: baru,
  });
};

exports.update = (req, res) => {
  const id = Number(req.params.id);
  const idx = acaraList.findIndex((item) => item.id === id);
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      message: "Data acara tidak ditemukan.",
    });
  }

  const cek = validasiFieldWajib(req.body || {});
  if (!cek.valid) {
    return res.status(400).json({ success: false, message: cek.message });
  }

  acaraList[idx] = {
    ...acaraList[idx],
    ...cek.data,
  };

  return res.json({
    success: true,
    message: "Data acara berhasil diperbarui.",
    data: acaraList[idx],
  });
};

exports.remove = (req, res) => {
  const id = Number(req.params.id);
  const idx = acaraList.findIndex((item) => item.id === id);
  if (idx === -1) {
    return res.status(404).json({
      success: false,
      message: "Data acara tidak ditemukan.",
    });
  }

  acaraList.splice(idx, 1);
  return res.json({
    success: true,
    message: "Data acara berhasil dihapus.",
  });
};

exports.generateDeskripsi = async (req, res) => {
  try {
    const cek = validasiFieldWajib(req.body || {});
    if (!cek.valid) {
      return res.status(400).json({ success: false, message: cek.message });
    }

    const deskripsi = await generateDeskripsiAcara(cek.data);
    return res.json({
      success: true,
      data: { deskripsi },
    });
  } catch (err) {
    console.error("Error generateDeskripsi:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal membuat deskripsi acara.",
    });
  }
};

exports.chat = async (req, res) => {
  try {
    const body = req.body || {};
    const pertanyaan = String(body.message || body.pertanyaan || "").trim();
    const acaraAktif = body.acaraAktif || null;

    if (!pertanyaan) {
      return res.status(400).json({
        success: false,
        message: "Pertanyaan tidak boleh kosong.",
      });
    }

    const reply = await tanyaAiPerihalAcara({
      pertanyaan,
      daftarAcara: acaraList,
      acaraAktif,
    });

    return res.json({
      success: true,
      data: { reply },
    });
  } catch (err) {
    console.error("Error chat AI:", err);
    return res.status(500).json({
      success: false,
      message: "Gagal memproses pertanyaan ke AI.",
    });
  }
};