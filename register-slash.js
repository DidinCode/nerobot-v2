const { REST, Routes } = require('discord.js');
const config = require('./config');

if (!config.token || config.token === 'ISI_TOKEN_BOT_KAMU') {
  console.error('[NERO] TOKEN belum diisi! Buka config.js lalu isi token bot kamu.');
  process.exit(1);
}

const commands = [
  {
    name: 'help',
    description: 'Menampilkan informasi bantuan tentang NERO bot',
  },
];

const rest = new REST({ version: '10' }).setToken(config.token);

(async () => {
  try {
    console.log(`[NERO] Mulai mendaftarkan ${commands.length} slash command (/) ...`);

    const data = await rest.put(
      Routes.applicationCommands(config.clientId),
      { body: commands },
    );

    console.log(`[NERO] Berhasil mendaftarkan ${data.length} slash command (/) secara global!`);
    console.log(`[NERO] Sekarang kamu bisa kembali ke Discord Developer Portal untuk menyelesaikan pendaftaran Premium Apps / Discovery!`);
  } catch (error) {
    console.error(error);
  }
})();
