const api = (method) =>
  `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`;

async function sendMessage(text, chatId = process.env.TELEGRAM_CHAT_ID) {
  if (process.env.NODE_ENV === "test" || !process.env.TELEGRAM_BOT_TOKEN || !chatId) {
    return false;
  }
  try {
    const res = await fetch(api("sendMessage"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
    const data = await res.json();
    if (!data.ok) console.error("Telegram error:", data.description);
    return data.ok;
  } catch (err) {
    console.error("Telegram gagal terkirim:", err.message);
    return false;
  }
}

function notifyAcaraBaru(acara) {
  return sendMessage(
    `ACARA BARU\n\nID: ${acara.id}\nJudul: ${acara.judul}\nTanggal: ${acara.tanggal}\nLokasi: ${acara.lokasi}\nPembicara: ${acara.pembicara}\nTarget Peserta: ${acara.target_peserta}\n\nStatus: Berhasil dibuat`
  );
}

module.exports = { api, sendMessage, notifyAcaraBaru };
