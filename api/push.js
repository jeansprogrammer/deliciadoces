const { sb, PUB } = require('./_push');

const SB_URL2 = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const KEY2 = (process.env.SUPABASE_SERVICE_KEY || '').trim().replace(/^["']|["']$/g, '');

async function logado(req) {
  const t = String(req.headers.authorization || '').replace(/^Bearer /i, '');
  if (!t) return false;
  const r = await fetch(`${SB_URL2}/auth/v1/user`, { headers: { apikey: KEY2, Authorization: `Bearer ${t}` } });
  return r.ok;
}

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') return res.status(200).json({ key: PUB });
    if (req.method === 'POST') {
      if (!(await logado(req))) return res.status(401).json({ erro: 'Entre no painel primeiro.' });
      const { endpoint, keys } = req.body || {};
      if (!endpoint || !keys?.p256dh || !keys?.auth) return res.status(400).json({ erro: 'Inscrição inválida.' });
      await sb('push_subscriptions?on_conflict=endpoint', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ endpoint, p256dh: keys.p256dh, auth: keys.auth })
      });
      return res.status(201).json({ ok: true });
    }
    res.status(405).json({ erro: 'Método não permitido' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro no servidor.' });
  }
};