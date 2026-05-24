const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const Groq = require('groq-sdk');
const { Boom } = require('@hapi/boom');

const groq = new Groq({ apiKey: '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' });

async function perguntarIA(pergunta) {
  const r = await groq.chat.completions.create({
    messages: [
      { role: 'system', content: 'Voce e um atendente virtual simpatico. Responda curto e objetivo.' },
      { role: 'user', content: pergunta }
    ],
    model: 'llama3-8b-8192',
  });
  return r.choices[0].message.content;
}

async function conectar() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const sock = makeWASocket({ auth: state, printQRInTerminal: false });

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      const code = await sock.requestPairingCode('5545998329697');
      console.log('CODIGO: ' + code);
    }
    if (connection === 'close') {
      const reconectar = new Boom(lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('Desconectado. Reconectando: ' + reconectar);
      if (reconectar) setTimeout(conectar, 3000);
    }
    if (connection === 'open') console.log('BOT CONECTADO!');
  });

  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    const texto = msg.message.conversation || msg.message.extendedTextMessage?.text;
    const resposta = await perguntarIA(texto);
    await sock.sendMessage(msg.key.remoteJid, { text: resposta });
  });
}

conectar();
