const settings = {
  packname: 'DEX-BOT-MD',
  author: '.‎',
  botName: "DEX-BOT-MD",
  botOwner: 'Dex Shyam Chaudhari', // Your name
  ownerNumber: process.env.OWNER_NUMBER || '', // Env OWNER_NUMBER se set karo (country code + number, bina +). Khaali = koi owner nahi (safe default)
  giphyApiKey: process.env.GIPHY_API_KEY || '',
  commandMode: "public",
  maxStoreMessages: 20, 
  storeWriteInterval: 10000,
  description: "DEX-BOT-MD — WhatsApp multi-device bot by Dex Shyam Chaudhari (DEX SHYAM TECH).",
  version: "5.1.0",
  prefixes: ['.'],
  updateZipUrl: "https://github.com/Dexsam07/DEX-BOT-MD/archive/refs/heads/main.zip",
};

module.exports = settings;
