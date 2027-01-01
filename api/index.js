let avisarPedido = async () => {};
try { ({ avisarPedido } = require('./_push')); }
catch (e) { console.error('push desativado:', e.message); }

const SB_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const KEY = (process.env.SUPABASE_SERVICE_KEY || '').trim().replace(/^["']|["']$/g, '');

if (!SB_URL || !KEY) console.error('Faltam SUPABASE_URL ou SUPABASE_SERVICE_KEY no ambiente');

const CFG = {
  whats: '+5587981335589',
  taxa: 8, min: 20, antecedencia: 3,
  horario: { abre: 8, fecha: 20, dias: [1, 2, 3, 4, 5, 6] },
  cats: ['Natal', 'Bolos', 'Doces', 'Salgados', 'Tortas', 'Bebidas'],
  endereco: 'Rua do Livramento, 55, Boa Vista, Garanhuns - PE, 55292-740'
};

const BOLO = [
  { k: 'tamanho', t: 'Tamanho', d: 'Quantas pessoas vão comer?', ops: [
    { n: 'P (aro 15)', s: '~15 fatias', p: 90 }, { n: 'M (aro 20)', s: '~25 fatias', p: 140 },
    { n: 'G (aro 25)', s: '~40 fatias', p: 210 }, { n: 'GG (aro 30)', s: '~60 fatias', p: 290 }] },
  { k: 'massa', t: 'Massa', d: 'Escolha a massa.', ops: [
    { n: 'Branca', p: 0 }, { n: 'Chocolate', p: 0 }, { n: 'Red Velvet', p: 15 }, { n: 'Cenoura', p: 0 }] },
  { k: 'recheio', t: 'Recheios', d: 'Escolha até 2 recheios.', max: 2, ops: [
    { n: 'Brigadeiro', p: 0 }, { n: 'Ninho', p: 0 }, { n: 'Doce de leite', p: 0 }, { n: 'Morango', p: 15 },
    { n: 'Abacaxi', p: 0 }, { n: 'Nutella', p: 25 }, { n: 'Ameixa', p: 10 }] },
  { k: 'cobertura', t: 'Cobertura', d: 'Como será o acabamento?', ops: [
    { n: 'Chantininho', p: 0 }, { n: 'Ganache', p: 20 }, { n: 'Pasta americana', p: 60 }, { n: 'Naked cake', p: 0 }] },
  { k: 'tema', t: 'Decoração', d: 'Conte o tema e os detalhes.', form: true },
  { k: 'data', t: 'Data', d: `Encomendas com no mínimo ${CFG.antecedencia} dias de antecedência.`, form: true }
];

const PAGAMENTOS = ['Pix', 'Cartão de crédito', 'Cartão de débito', 'Dinheiro'];
const R = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const txt = (v, max) => String(v ?? '').trim().slice(0, max);
const fail = m => { throw Object.assign(new Error(m), { user: true }); };

async function sb(path, opt = {}) {
  const headers = { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' };
  if (KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${KEY}`; // só para chaves JWT (service_role antiga)
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, { ...opt, headers });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

function calcBolo(b = {}) {
  const g = k => BOLO.find(x => x.k === k).ops;
  const T = g('tamanho')[b.tamanho], M = g('massa')[b.massa], C = g('cobertura')[b.cobertura];
  const rec = Array.isArray(b.recheio) ? [...new Set(b.recheio)].map(i => g('recheio')[i]) : [];
  if (!T || !M || !C || !rec.length || rec.length > 2 || rec.includes(undefined)) fail('Bolo inválido.');
  const tema = txt(b.tema, 300), msg = txt(b.msg, 60);
  if (!tema) fail('Informe o tema do bolo.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.data) || !/^\d{2}:\d{2}$/.test(b.hora)) fail('Data/hora inválidas.');
  const min = new Date(Date.now() - 3 * 36e5 + CFG.antecedencia * 864e5).toISOString().slice(0, 10);
  if (b.data < min) fail(`Bolos exigem ${CFG.antecedencia} dias de antecedência.`);
  return {
    nome: 'Bolo personalizado',
    unit: T.p + M.p + C.p + rec.reduce((s, r) => s + r.p, 0),
    det: [`Tamanho: ${T.n}`, `Massa: ${M.n}`, `Recheio: ${rec.map(r => r.n).join(' + ')}`, `Cobertura: ${C.n}`,
      `Tema: ${tema}`, ...(msg ? [`Escrita: "${msg}"`] : []), `Para: ${b.data.split('-').reverse().join('/')} às ${b.hora}`]
  };
}

async function checarAgenda(itens) {
  const datas = itens.filter(i => i.bolo && /^\d{4}-\d{2}-\d{2}$/.test(i.bolo.data)).map(i => i.bolo.data);
  if (!datas.length) return;
  const [[a], folgas] = await Promise.all([
    sb('agenda?id=eq.1&select=dias'),
    sb(`folgas?select=inicio,fim&fim=gte.${[...datas].sort()[0]}`)
  ]);
  const dias = a?.dias ?? CFG.horario.dias;
  for (const k of datas) {
    const br = k.split('-').reverse().join('/');
    if (!dias.includes(new Date(k + 'T12:00:00').getDay())) fail(`Não trabalhamos no dia ${br}.`);
    if (folgas.some(f => f.inicio <= k && k <= f.fim)) fail(`Estaremos de folga no dia ${br}.`);
  }
}

async function criarPedido(body = {}) {
  const { itens, cliente = {}, entrega, pagamento } = body;
  if (!Array.isArray(itens) || !itens.length || itens.length > 50) fail('Carrinho vazio.');
  if (!['entrega', 'retirada'].includes(entrega)) fail('Escolha entrega ou retirada.');
  if (!PAGAMENTOS.includes(pagamento)) fail('Forma de pagamento inválida.');

  const c = { nome: txt(cliente.nome, 80), tel: txt(cliente.tel, 20), end: txt(cliente.end, 150), bairro: txt(cliente.bairro, 80), ref: txt(cliente.ref, 120) };
  if (c.nome.length < 2) fail('Informe seu nome.');
  if (!/^\d{10,11}$/.test(c.tel.replace(/\D/g, ''))) fail('WhatsApp inválido.');
  if (entrega === 'entrega' && (!c.end || !c.bairro)) fail('Informe endereço e bairro.');

  await checarAgenda(itens);
  const ids = [...new Set(itens.filter(i => !i.bolo).map(i => Number(i.id)).filter(Number.isInteger))];
  const prods = ids.length ? await sb(`produtos?ativo=eq.true&id=in.(${ids.join(',')})`) : [];
  const map = Object.fromEntries(prods.map(p => [p.id, p]));

  const linhas = itens.map(i => {
    const qtd = Number(i.qtd);
    if (!Number.isInteger(qtd) || qtd < 1 || qtd > 99) fail('Quantidade inválida.');
    if (i.bolo) return { ...calcBolo(i.bolo), qtd, bolo: { data: i.bolo.data, hora: i.bolo.hora } }; // data/hora: usadas no aviso e no lembrete
    const p = map[i.id]; if (!p) fail('Produto indisponível.');
    const sel = Array.isArray(i.sel) ? i.sel : [];
    const det = []; let unit = 0;
    p.grupos.forEach((g, gi) => {
      const o = g.ops[sel[gi]];
      if (!o) { if (g.obg) fail(`Escolha "${g.t}" em ${p.nome}.`); return; }
      unit += o.p; det.push(`${g.t}: ${o.n}`);
    });
    const obs = txt(i.obs, 200); if (obs) det.push('Obs: ' + obs);
    return { nome: p.nome, unit, qtd, det };
  });

  const sub = linhas.reduce((s, l) => s + l.unit * l.qtd, 0);
  if (sub < CFG.min) fail(`Pedido mínimo: ${R(CFG.min)}.`);
  const taxa = entrega === 'entrega' ? CFG.taxa : 0;
  const troco = pagamento === 'Dinheiro' ? txt(body.troco, 20) : '';
  const cents = v => Math.round(v * 100);

  const [row] = await sb('pedidos', {
    method: 'POST',
    body: JSON.stringify({ cliente: c, itens: linhas, entrega, pagamento, troco, subtotal_cents: cents(sub), taxa_cents: cents(taxa), total_cents: cents(sub + taxa) })
  });

  // Avisa a Jamile. Precisa do await: na Vercel a função congela assim que responde.
  // Se o aviso falhar, o pedido já está salvo e segue normalmente.
  try { await avisarPedido(row); } catch (e) { console.error('aviso:', e.message); }

  let t = `*🧁 NOVO PEDIDO #${row.id} - Delícia Doces*\n\n`;
  linhas.forEach(l => { t += `*${l.qtd}x ${l.nome}* - ${R(l.unit * l.qtd)}\n${l.det.map(d => '   • ' + d).join('\n')}\n\n`; });
  t += `*Cliente:* ${c.nome}\n*Telefone:* ${c.tel}\n`;
  t += entrega === 'entrega' ? `*🛵 Entrega:* ${c.end}, ${c.bairro}${c.ref ? ' (Ref: ' + c.ref + ')' : ''}\n` : `*🏠 Retirada no local*\n`;
  t += `*Pagamento:* ${pagamento}${troco ? ' (troco p/ R$ ' + troco + ')' : ''}\n\n`;
  t += `Subtotal: ${R(sub)}\nEntrega: ${R(taxa)}\n*TOTAL: ${R(sub + taxa)}*`;
  return { id: row.id, token: row.token, whats: `https://wa.me/${CFG.whats}?text=${encodeURIComponent(t)}` };
}

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {
      const produtos = await sb('produtos?ativo=eq.true&order=ordem.asc,id.asc&select=id,cat,nome,descricao,img,grupos');
      res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
      return res.status(200).json({ produtos, bolo: BOLO, cfg: CFG });
    }
    if (req.method === 'POST') return res.status(201).json(await criarPedido(req.body));
    res.status(405).json({ erro: 'Método não permitido' });
  } catch (e) {
    if (e.user) return res.status(400).json({ erro: e.message });
    console.error(e);
    res.status(500).json({ erro: 'Erro no servidor. Tente novamente.' });
  }
};
