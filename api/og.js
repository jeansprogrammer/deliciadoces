const fs = require('fs');
const path = require('path');

const SB_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const KEY = (process.env.SUPABASE_SERVICE_KEY || '').trim().replace(/^["']|["']$/g, '');
const VID = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async (req, res) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const site = `https://${host}`;
  let html = fs.readFileSync(path.join(process.cwd(), 'produto.html'), 'utf8');
  let nome = 'Delícia Doces', desc = 'Bolos e doces artesanais em Garanhuns - PE.', img = `${site}/public/og.jpg`;

  try {
    const id = encodeURIComponent(req.query.id || '');
    const headers = { apikey: KEY };
    if (KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${KEY}`;
    const r = await fetch(`${SB_URL}/rest/v1/produtos?id=eq.${id}&select=nome,descricao,img&limit=1`, { headers });
    const [p] = r.ok ? await r.json() : [];
    if (p) {
      nome = p.nome;
      desc = (p.descricao || desc).slice(0, 150);
      const foto = String(p.img || '').split(/[\n|]+/).map(x => x.trim()).find(u => u && !VID.test(u));
      if (foto) img = foto;
    }
  } catch {}

  const tags = `
<title>${esc(nome)} | Delícia Doces</title>
<meta property="og:type" content="product">
<meta property="og:site_name" content="Delícia Doces">
<meta property="og:title" content="${esc(nome)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${site}/produto?id=${esc(req.query.id)}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">`;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, '').replace('</head>', tags + '\n</head>');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
  res.status(200).send(html);
};
