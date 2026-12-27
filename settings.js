const settings = {
  packname: 'DexBot',
  author: '.‎',
  botName: "Dexbotmd",
  botOwner: 'Dex Shyam Chaudhari', // Your name
  ownerNumber: process.env.OWNER_NUMBER || '', // Env OWNER_NUMBER se set karo (country code + number, bina +). Khaali = koi owner nahi (safe default)
  giphyApiKey: process.env.GIPHY_API_KEY || '',
  commandMode: "public",
  maxStoreMessages: 20, 
  storeWriteInterval: 10000,
  description: "This is a bot for managing group commands and automating tasks.",
  version: "5.0.2",
  prefixes: ['.'],
  updateZipUrl: "https://github.com/Dexsam07/DEX-BOT-MD/archive/refs/heads/main.zip",
};

module.exports = settings;
