const { api, sendMessage } = require("./telegram.service");
const acaraController = require("../acaraController");

function ambilDaftarAcara() {
  let daftar = [];
  acaraController.getAll({}, {
    json(b) { daftar = (b && b.data) || []; },
  });
  return daftar;
}

const handlers = {
  "/start": () =>
    "Halo! Bot Asisten Acara aktif.\n\nPerintah:\n/start - bantuan\n/acara - daftar acara\n/jumlah - jumlah acara terdaftar",
  "/acara": () => {
    const daftar = ambilDaftarAcara();
    if (!daftar.length) return "Belum ada acara terdaftar.";
    return daftar
      .map((a) => `${a.id}. ${a.judul}\n   ${a.tanggal} | ${a.lokasi}`)
      .join("\n\n");
  },
  "/jumlah": () => `Total acara terdaftar: ${ambilDaftarAcara().length}`,
};

async function startPolling() {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.warn("TELEGRAM_BOT_TOKEN kosong, bot Telegram tidak dijalankan.");
    return;
  }
  let offset = 0;
  console.log("Telegram long polling aktif...");
  while (true) {
    try {
      const res = await fetch(api("getUpdates") + `?timeout=30&offset=${offset}`);
      const data = await res.json();
      for (const u of data.result || []) {
        offset = u.update_id + 1;
        const msg = u.message;
        if (!msg || !msg.text) continue;
        if (String(msg.chat.id) !== String(process.env.TELEGRAM_CHAT_ID)) {
          await sendMessage("Akses ditolak: hanya admin yang boleh memakai bot ini.", msg.chat.id);
          continue;
        }
        const cmd = msg.text.split(" ")[0].split("@")[0];
        const handler = handlers[cmd];
        await sendMessage(handler ? handler() : "Perintah tidak dikenal. Coba /start", msg.chat.id);
      }
    } catch (err) {
      console.error("Polling error:", err.message);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

module.exports = { startPolling };
