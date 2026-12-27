const fs = require('fs')
const path = require('path')
const STORE_FILE = process.env.BAILEYS_STORE_FILE || './baileys_store.json'

// Config: keep last 20 messages per chat (configurable) - More aggressive for lower RAM
let MAX_MESSAGES = 20

// Try to read config from settings
try {
    const settings = require('../settings.js')
    if (settings.maxStoreMessages && typeof settings.maxStoreMessages === 'number') {
        MAX_MESSAGES = settings.maxStoreMessages
    }
} catch (e) {
    // Use default if settings not available
}

const store = {
    messages: {},
    contacts: {},
    chats: {},
    settings: {},
    messageCounts: {},
    _loaded: false,
    _persistTimer: null,

    // File ek baar lazy-load karo taaki settings/counts restart par bachein.
    _ensureLoaded() {
        if (!this._loaded) {
            this._loaded = true;
            this.readFromFile();
        }
    },

    // Atomic write: pehle tmp file, phir rename. Crash beech me ho to
    // purani file kharab nahi hoti.
    _persist() {
        try {
            const dir = path.dirname(path.resolve(STORE_FILE));
            fs.mkdirSync(dir, { recursive: true });
            const tmp = `${STORE_FILE}.tmp-${process.pid}`;
            fs.writeFileSync(tmp, JSON.stringify({
                contacts: this.contacts,
                chats: this.chats,
                messages: this.messages,
                settings: this.settings,
                messageCounts: this.messageCounts
            }));
            fs.renameSync(tmp, STORE_FILE);
        } catch (e) {
            console.warn('Failed to persist store file:', e.message);
        }
    },

    _persistSoon() {
        if (this._persistTimer) return;
        this._persistTimer = setTimeout(() => {
            this._persistTimer = null;
            this._persist();
        }, 2000);
        if (this._persistTimer.unref) this._persistTimer.unref();
    },

    // --- Settings API (mode/pmblocker/anticall/rentbot/lib-index use karte hain) ---
    async getSetting(scope, key) {
        this._ensureLoaded();
        const value = this.settings?.[scope]?.[key];
        return value === undefined ? null : value;
    },

    async saveSetting(scope, key, value) {
        this._ensureLoaded();
        if (!this.settings[scope]) this.settings[scope] = {};
        if (value === null || value === undefined) delete this.settings[scope][key];
        else this.settings[scope][key] = value;
        this._persist();
        return true;
    },

    async getBotMode() {
        const mode = await this.getSetting('global', 'botMode');
        return ['public', 'private', 'groups', 'inbox', 'self'].includes(mode) ? mode : 'public';
    },

    async setBotMode(mode) {
        const valid = ['public', 'private', 'groups', 'inbox', 'self'];
        if (!valid.includes(mode)) throw new Error(`Invalid bot mode: ${mode}`);
        await this.saveSetting('global', 'botMode', mode);
        return mode;
    },

    async incrementMessageCount(chatId, userId) {
        this._ensureLoaded();
        if (!chatId || !userId) return 0;
        if (!this.messageCounts[chatId]) this.messageCounts[chatId] = {};
        this.messageCounts[chatId][userId] = (this.messageCounts[chatId][userId] || 0) + 1;
        this._persistSoon();
        return this.messageCounts[chatId][userId];
    },

    readFromFile(filePath = STORE_FILE) {
        try {
            if (fs.existsSync(filePath)) {
                const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
                this.contacts = data.contacts || {}
                this.chats = data.chats || {}
                this.messages = data.messages || {}
                this.settings = data.settings || {}
                this.messageCounts = data.messageCounts || {}
                
                // Clean up any existing data to match new format
                this.cleanupData()
            }
        } catch (e) {
            console.warn('Failed to read store file:', e.message)
        }
    },

    writeToFile(filePath = STORE_FILE) {
        try {
            if (filePath === STORE_FILE) { this._persist(); return; }
            const data = JSON.stringify({
                contacts: this.contacts,
                chats: this.chats,
                messages: this.messages,
                settings: this.settings,
                messageCounts: this.messageCounts
            })
            const tmp = `${filePath}.tmp-${process.pid}`
            fs.writeFileSync(tmp, data)
            fs.renameSync(tmp, filePath)
        } catch (e) {
            console.warn('Failed to write store file:', e.message)
        }
    },

    cleanupData() {
        // Convert old format messages to new format if needed
        if (this.messages) {
            Object.keys(this.messages).forEach(jid => {
                if (typeof this.messages[jid] === 'object' && !Array.isArray(this.messages[jid])) {
                    // Old format - convert to new format
                    const messages = Object.values(this.messages[jid])
                    this.messages[jid] = messages.slice(-MAX_MESSAGES)
                }
            })
        }
    },

    bind(ev) {
        ev.on('messages.upsert', ({ messages }) => {
            messages.forEach(msg => {
                if (!msg.key?.remoteJid) return
                const jid = msg.key.remoteJid
                this.messages[jid] = this.messages[jid] || []

                // push new message
                this.messages[jid].push(msg)

                // trim old ones
                if (this.messages[jid].length > MAX_MESSAGES) {
                    this.messages[jid] = this.messages[jid].slice(-MAX_MESSAGES)
                }
            })
        })

        ev.on('contacts.update', (contacts) => {
            contacts.forEach(contact => {
                if (contact.id) {
                    this.contacts[contact.id] = {
                        id: contact.id,
                        name: contact.notify || contact.name || ''
                    }
                }
            })
        })

        ev.on('chats.set', (chats) => {
            this.chats = {}
            chats.forEach(chat => {
                this.chats[chat.id] = { id: chat.id, subject: chat.subject || '' }
            })
        })
    },

    async loadMessage(jid, id) {
        return this.messages[jid]?.find(m => m.key.id === id) || null
    },

    // Get store statistics
    getStats() {
        let totalMessages = 0
        let totalContacts = Object.keys(this.contacts).length
        let totalChats = Object.keys(this.chats).length
        
        Object.values(this.messages).forEach(chatMessages => {
            if (Array.isArray(chatMessages)) {
                totalMessages += chatMessages.length
            }
        })
        
        return {
            messages: totalMessages,
            contacts: totalContacts,
            chats: totalChats,
            maxMessagesPerChat: MAX_MESSAGES
        }
    }
}

module.exports = store
