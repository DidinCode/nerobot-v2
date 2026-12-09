const fs = require('fs');
const path = require('path');
const { AttachmentBuilder } = require('discord.js');

const ASSETS_DIR = path.join(__dirname, '..', 'assets');
const CANDIDATES = ['nero.png', 'nero.jpg', 'nero.jpeg', 'nero.gif', 'nero.webp'];

function getThumbnail(client) {
  if (client.config.bot.thumbnail) return { url: client.config.bot.thumbnail, files: [] };

  const file = CANDIDATES.find((name) => fs.existsSync(path.join(ASSETS_DIR, name)));
  if (file) {
    return {
      url: `attachment://${file}`,
      files: [new AttachmentBuilder(path.join(ASSETS_DIR, file), { name: file })],
    };
  }

  return { url: client.user.displayAvatarURL({ extension: 'png', size: 256 }), files: [] };
}

function getBanner(client) {
  const bannerFile = 'banner_small.png';
  if (fs.existsSync(path.join(ASSETS_DIR, bannerFile))) {
    return {
      url: `attachment://${bannerFile}`,
      files: [new AttachmentBuilder(path.join(ASSETS_DIR, bannerFile), { name: bannerFile })],
    };
  }
  return getThumbnail(client);
}

function getSpacer() {
  const spacerFile = 'spacer.png';
  if (fs.existsSync(path.join(ASSETS_DIR, spacerFile))) {
    return {
      url: `attachment://${spacerFile}`,
      files: [new AttachmentBuilder(path.join(ASSETS_DIR, spacerFile), { name: spacerFile })],
    };
  }
  return { url: null, files: [] };
}

module.exports = { getThumbnail, getBanner, getSpacer };
