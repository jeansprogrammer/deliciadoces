const webpush = require('web-push');

let pushOk = false;
try {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
  pushOk = true;
} catch (e) {
  console.error('VAPID inválido, push desativado:', e.message);
}

const SB_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const KEY = (process.env.SUPABASE_SERVICE_KEY || '').trim().replace(/^["']|["']$/g, '');
const PUB = (process.env.VAPID_PUBLIC || '').trim(), PRIV = (process.env.VAPID_PRIVATE || '').trim();
const VAPID_OK = !!(PUB && PRIV);
if (VAPID_OK) webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:contato@exemplo.com', PUB, PRIV);

const R = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

async function sb(path, opt = {}) {
  const headers = { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=representation', ...opt.headers };
  if (KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${KEY}`;
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, { ...opt, headers });
  if (!r.ok) throw new Error(await r.text());
  const t = await r.text();
  return t ? JSON.parse(t) : [];
}

/* Envia para todos os aparelhos cadastrados. Nunca lança erro. */
async function notificar(payload) {
  try {
    if (!VAPID_OK) return console.error('push: faltam VAPID_PUBLIC / VAPID_PRIVATE');
    const subs = await sb('push_subscriptions?select=endpoint,p256dh,auth');
    const dados = JSON.stringify(payload);
    await Promise.all(subs.map(async s => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, dados, { TTL: 86400, urgency: 'high' });
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410)
          await sb(`push_subscriptions?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: 'DELETE' }).catch(() => {});
        else console.error('push:', e.statusCode, e.body || e.message);
      }
    }));
  } catch (e) { console.error('notificar:', e.message); }
}

async function avisarPedido(row) {
  const itens = Array.isArray(row.itens) ? row.itens : [];
  const bolos = itens.filter(i => i.bolo);
  let body = `${row.cliente?.nome || 'Cliente'} · ${R((row.total_cents || 0) / 100)}`;
  if (bolos.length) body += ` · 🎂 ${bolos.length} bolo(s) para ${bolos[0].bolo.data.split('-').reverse().slice(0, 2).join('/')}`;
  await notificar({ title: `🧁 Novo pedido #${row.id}`, body, tag: `pedido-${row.id}`, url: '/painel' });
}

module.exports = { sb, notificar, avisarPedido, PUB };