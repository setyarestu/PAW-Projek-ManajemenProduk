import app from './app.js';
import telegramBot from './services/telegramBot.js';

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server jalan di port ${PORT}`);
  telegramBot.startPolling();
});
