const settings = require('../settings');
const { isSudo } = require('./index');

// Owner numbers sirf settings/env se. Khaali ownerNumber = koi owner nahi
// (pehle khaali string par senderId.includes('') hamesha true hota tha,
//  isliye har user owner ban jata tha).
function cleanNumber(value) {
    return String(value || '').replace(/[^0-9]/g, '');
}

function ownerNumbers() {
    const raw = Array.isArray(settings.ownerNumber)
        ? settings.ownerNumber
        : [settings.ownerNumber];
    return raw.map(cleanNumber).filter((n) => n.length >= 7);
}

// Sirf phone JID se number nikalo; @lid ko phone number mat samjho.
function jidPhoneNumber(jid) {
    if (!jid || typeof jid !== 'string') return '';
    if (jid.endsWith('@lid')) return '';
    return cleanNumber(jid.split('@')[0].split(':')[0]);
}

function lidNumber(jid) {
    if (!jid || typeof jid !== 'string' || !jid.endsWith('@lid')) return '';
    return cleanNumber(jid.split('@')[0].split(':')[0]);
}

// Strict owner check (sudo nahi chalega). Exact number match hi chalega.
function isOwnerOnly(senderId) {
    const number = jidPhoneNumber(senderId);
    if (!number) return false;
    return ownerNumbers().includes(number);
}

async function isOwnerOrSudo(senderId, sock = null, chatId = null) {
    if (isOwnerOnly(senderId)) return true;

    const senderLid = lidNumber(senderId);
    if (senderLid && sock) {
        // Bot ke apne account ka LID = owner khud bot number se bol raha hai.
        const botLid = cleanNumber(String(sock.user?.lid || '').split('@')[0].split(':')[0]);
        if (botLid && senderLid === botLid) return true;

        // Group me participant ka LID sender se exact match kare AUR usi
        // participant ka phone number owner ho, tabhi owner mano.
        // (Pehle owner ke group me hone bhar se koi bhi LID user match ho jata tha.)
        if (chatId && chatId.endsWith('@g.us') && ownerNumbers().length > 0) {
            try {
                const metadata = await sock.groupMetadata(chatId);
                const participant = (metadata.participants || []).find((p) => {
                    const pLid = cleanNumber(String(p.lid || '').split('@')[0].split(':')[0]);
                    return pLid && pLid === senderLid;
                });
                if (participant) {
                    const phone = cleanNumber(
                        String(participant.phoneNumber || participant.id || '')
                            .split('@')[0].split(':')[0]
                    );
                    if (phone && ownerNumbers().includes(phone)) return true;
                }
            } catch (e) {
                console.error('[isOwner] group metadata check failed:', e.message);
            }
        }
    }

    try {
        return await isSudo(senderId);
    } catch (e) {
        console.error('[isOwner] sudo check failed:', e.message);
        return false;
    }
}

module.exports = isOwnerOrSudo;
module.exports.isOwnerOrSudo = isOwnerOrSudo;
module.exports.isOwnerOnly = isOwnerOnly;
