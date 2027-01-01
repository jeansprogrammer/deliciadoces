const API = '/api';
const SB = 'https://rwtncpmpqmjnpulgvrqu.supabase.co', SBK = 'sb_publishable_8MFfK01yehLPg8z0XJ3X3g_MrGZhjnJ';
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const R = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const qs = k => new URLSearchParams(location.search).get(k);
const precoMin = p => { const o = p.grupos?.[0]?.ops || []; return o.length ? Math.min(...o.map(x => +x.p || 0)) : 0; };
/* ===== Mídias do produto =====
   Fonte: p.midias (lista de links ou {u, t}) ou p.img (um link, ou vários separados por | ou quebra de linha).
   Vídeo = .mp4/.webm/.mov/.m4v/.ogv (ou t:'video') */
const VID = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i;
const midias = p => {
  const l = Array.isArray(p.midias) ? p.midias : String(p.img ?? '').split(/[\n|]+/);
  return l.map(x => typeof x === 'string' ? { u: x.trim(), t: '' } : { u: String(x?.u || x?.url || '').trim(), t: x?.t || x?.tipo || '' })
    .filter(m => m.u).map(m => ({ u: m.u, v: m.t === 'video' || VID.test(m.u) }));
};
const capa = p => midias(p).find(m => !m.v)?.u || '';
const falha = `onerror="this.style.visibility='hidden'"`;
/* Imagem estática (carrinho): usa só o primeiro link */
const foto = (src, alt = '') => `<div class="ph"><img src="${esc(String(src || '').split(/[\n|]+/)[0].trim())}" alt="${esc(alt)}" loading="lazy" onerror="this.remove()"></div>`;
const pontos = n => n > 1 ? `<span class="car-dots" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</span>` : '';

/* Página principal: automático (3 s), só imagens */
const carAuto = p => {
  const L = midias(p).filter(m => !m.v);
  if (!L.length) return foto('', p.nome);
  return `<div class="ph car-auto">${L.map((m, i) => `<img class="sl${i ? '' : ' on'}" src="${esc(m.u)}" alt="${i ? '' : esc(p.nome)}" ${i ? 'loading="lazy"' : ''} ${falha}>`).join('')}${pontos(L.length)}</div>`;
};
function girar() {
  if (document.hidden) return;
  document.querySelectorAll('.car-auto').forEach(c => {
    const s = c.querySelectorAll('.sl'); if (s.length < 2) return;
    const r = c.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return;
    const i = [...s].findIndex(x => x.classList.contains('on')), j = (i + 1) % s.length;
    s[i].classList.remove('on'); s[j].classList.add('on');
    c.querySelectorAll('.car-dots i').forEach((d, k) => d.classList.toggle('on', k === j));
  });
}

/* Página do produto: manual (arrastar/setas), foto ou vídeo */
const carManual = p => {
  const L = midias(p), n = L.length;
  if (!n) return foto('', p.nome);
  return `<div class="ph car-man" role="region" aria-roledescription="carrossel" aria-label="Fotos e vídeos de ${esc(p.nome)}">
    <div class="car-track" tabindex="0">${L.map((m, i) => `<div class="car-s">${m.v
    ? `<video src="${esc(m.u)}" muted loop playsinline preload="metadata" ${falha}></video>`
    : `<img src="${esc(m.u)}" alt="${esc(p.nome)}${n > 1 ? ' ' + (i + 1) : ''}" ${i ? 'loading="lazy"' : ''} ${falha}>`}</div>`).join('')}</div>
    ${n > 1 ? '<button type="button" class="car-btn car-prev" aria-label="Anterior">‹</button><button type="button" class="car-btn car-next" aria-label="Próximo">›</button>' : ''}${pontos(n)}</div>`;
};
function iniciaCar(root) {
  const tr = root?.querySelector('.car-track'); if (!tr) return;
  const ds = [...root.querySelectorAll('.car-dots i')], pv = root.querySelector('.car-prev'), nx = root.querySelector('.car-next'), n = tr.children.length;
  const idx = () => Math.round(tr.scrollLeft / (tr.clientWidth || 1));
  const ir = i => tr.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * tr.clientWidth, behavior: RM.matches ? 'auto' : 'smooth' });
  const up = () => { const i = idx(); ds.forEach((d, k) => d.classList.toggle('on', k === i)); if (pv) { pv.disabled = i <= 0; nx.disabled = i >= n - 1; } };
  pv?.addEventListener('click', () => ir(idx() - 1));
  nx?.addEventListener('click', () => ir(idx() + 1));
  tr.addEventListener('scroll', up, { passive: true });
  /* vídeo: toca (sem áudio) só quando está visível */
  const vo = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => { }) : e.target.pause()), { root: tr, threshold: .6 });
  tr.querySelectorAll('video').forEach(v => { v.muted = true; vo.observe(v); });
  up();
}

/* ===== Carrinho (localStorage) ===== */
const Cart = {
  get: () => JSON.parse(localStorage.getItem('dd_cart') || '[]'),
  set(c) { localStorage.setItem('dd_cart', JSON.stringify(c)); barra(); },
  add(i) { const c = Cart.get(); c.push(i); Cart.set(c); },
  total: () => Cart.get().reduce((s, i) => s + i.unit * i.qtd, 0),
  qtd: () => Cart.get().reduce((s, i) => s + i.qtd, 0)
};
const MAX_QTD = 10;
const qtdNoCarrinho = id => Cart.get().filter(i => i.id === id).reduce((s, i) => s + i.qtd, 0);

/* ===== Dados do cliente (cookie) ===== */
const Cliente = {
  nome: 'dd_cliente', dias: 180,
  get() {
    const m = document.cookie.match(/(?:^|; )dd_cliente=([^;]*)/);
    if (m) try { return JSON.parse(decodeURIComponent(m[1])); } catch { }
    const old = localStorage.getItem('dd_cliente'); // migra quem já tinha dados salvos
    if (old) { localStorage.removeItem('dd_cliente'); const d = JSON.parse(old); Cliente.set(d); return d; }
    return {};
  },
  set(d) {
    const seg = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `dd_cliente=${encodeURIComponent(JSON.stringify(d))}; max-age=${Cliente.dias * 864e2}; path=/; SameSite=Lax${seg}`;
  },
  apagar() { document.cookie = 'dd_cliente=; max-age=0; path=/'; }
};
let rascunho = null; // guarda o que foi digitado ao trocar entrega/retirada

/* ===== Dados da API (cache de 20 s na sessão) ===== */
async function dados() {
  const c = JSON.parse(sessionStorage.getItem('dd_dados') || 'null');
  if (c?.t && Date.now() - c.t < 20e3) return c.d;
  const r = await fetch(API);
  if (!r.ok) throw new Error('API ' + r.status);
  const d = await r.json();
  try {
    const rc = await fetch(`${SB}/rest/v1/categorias?select=nome&order=ordem,id`, { headers: { apikey: SBK } });
    if (rc.ok) { const cs = (await rc.json()).map(x => x.nome); if (cs.length) d.cfg.cats = cs; }
  } catch { }
  try {
    const hoje = new Date().toLocaleDateString('en-CA');
    const h = { headers: { apikey: SBK } };
    const [ra, rf] = await Promise.all([
      fetch(`${SB}/rest/v1/agenda?select=abre,fecha,dias&id=eq.1`, h),
      fetch(`${SB}/rest/v1/folgas?select=inicio,fim,motivo&fim=gte.${hoje}&order=inicio`, h)
    ]);
    if (ra.ok) { const [a] = await ra.json(); if (a) d.cfg.horario = { abre: a.abre.slice(0, 5), fecha: a.fecha.slice(0, 5), dias: a.dias }; }
    d.cfg.folgas = rf.ok ? await rf.json() : [];
  } catch { d.cfg.folgas = []; }
  sessionStorage.setItem('dd_dados', JSON.stringify({ t: Date.now(), d }));
  return d;
}

/* ===== UI comum ===== */
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); }

const hm = v => typeof v === 'number' ? `${String(v).padStart(2, '0')}:00` : String(v).slice(0, 5);
const diaFechado = (cfg, k) => { // k = 'AAAA-MM-DD'
  if (!cfg.horario.dias.includes(new Date(k + 'T12:00:00').getDay())) return 'Não trabalhamos nesse dia da semana.';
  const f = (cfg.folgas || []).find(f => f.inicio <= k && k <= f.fim);
  return f ? `Estaremos de folga nesse dia${f.motivo ? ' (' + f.motivo + ')' : ''}.` : '';
};

/* ===== Voo até o carrinho ===== */
function voar(el) {
  const alvo = document.querySelector('.cart-ic');
  if (!el || !alvo || RM.matches || !el.animate) return Promise.resolve();
  const a = el.getBoundingClientRect(), b = alvo.getBoundingClientRect();
  const c = el.cloneNode(true);
  c.removeAttribute('id');
  c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  c.querySelectorAll('.cai').forEach(x => x.classList.remove('cai'));
  c.querySelectorAll('video,.car-btn,.car-dots').forEach(x => x.remove());
  Object.assign(c.style, {
    position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px',
    margin: 0, zIndex: 300, pointerEvents: 'none', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 12px 30px rgba(0,0,0,.25)'
  });
  document.body.appendChild(c);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  return c.animate([
    { transform: 'translate(0,0) scale(1)', opacity: 1 },
    { transform: `translate(${dx * .5}px,${dy * .5 - 120}px) scale(.45)`, opacity: 1, offset: .55 },
    { transform: `translate(${dx}px,${dy}px) scale(.06)`, opacity: .3 }
  ], { duration: 850, easing: 'cubic-bezier(.5,0,.3,1)' }).finished.then(() => {
    c.remove();
    alvo.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3) rotate(-8deg)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'ease-out' });
  });
}
function barra() {
  const n = Cart.qtd();
  document.body.classList.toggle('tem-barra', n > 0);
  if ($('cCount')) $('cCount').textContent = n || '';
  if ($('barra')) { $('bQtd').textContent = n; $('bTotal').textContent = R(Cart.total()); $('barra').classList.toggle('show', n > 0); }
}
function status(cfg) {
  const el = $('status'); if (!el) return;
  const d = new Date(), hoje = d.toLocaleDateString('en-CA'), agora = d.toTimeString().slice(0, 5);
  const { abre, fecha, dias } = cfg.horario;
  const folga = (cfg.folgas || []).some(f => f.inicio <= hoje && hoje <= f.fim);
  const ok = !folga && dias.includes(d.getDay()) && agora >= hm(abre) && agora < hm(fecha);
  el.textContent = ok ? '● Aberto agora' : folga ? '● Folga hoje · aceitando encomendas' : '● Fechado · aceitando encomendas';
  el.className = 'status ' + (ok ? 'aberto' : 'fechado');
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), { threshold: .1 });
const observar = () => document.querySelectorAll('.reveal:not(.vis)').forEach(el => io.observe(el));

/* ===== INDEX ===== */
let D, catAtiva = 'Todos';
function card(p, i = 0) {
  return `<a class="card reveal" style="--i:${i % 4}" href="/produto?id=${p.id}">
    <div style="position:relative">${p.cat === 'Natal' ? '<span class="tag">🎄 Natal</span>' : ''}${carAuto(p)}</div>
    <div class="card-b"><h3>${esc(p.nome)}</h3><p>${esc(p.descricao)}</p>
    <span class="preco"><small>a partir de</small>${R(precoMin(p))}</span></div></a>`;
}
function renderCats() {
  $('cats').innerHTML = ['Todos', ...D.cfg.cats].map(c => `<button class="cat ${c === catAtiva ? 'ativo' : ''}" onclick="filtrar('${c}')">${c}</button>`).join('');
}
function renderCardapio() {
  const q = $('busca').value.toLowerCase().trim();
  let html = '';
  D.cfg.cats.forEach(c => {
    if (catAtiva !== 'Todos' && catAtiva !== c) return;
    const itens = D.produtos.filter(p => p.cat === c && (p.nome + (p.descricao || '')).toLowerCase().includes(q));
    if (itens.length) html += `<section class="secao"><h2>${c}</h2><div class="grid">${itens.map(card).join('')}</div></section>`;
  });
  $('cardapio').innerHTML = html || `<div class="estado"><div>🔍</div><h2>Nenhum produto encontrado</h2>
  <p>Tente outro termo ou veja todas as categorias.</p><button class="btn btn-sec" onclick="$('busca').value='';filtrar('Todos')">Limpar busca</button></div>`;
  $('cardapio').removeAttribute('aria-busy');
  observar();
}
function filtrar(c) { catAtiva = c; renderCats(); renderCardapio(); }
function neve() {
  const box = $('natalBox');
  for (let i = 0; i < 16; i++) {
    const f = document.createElement('span');
    f.className = 'floco'; f.textContent = '❄'; f.setAttribute('aria-hidden', 'true');
    Object.assign(f.style, { left: Math.random() * 100 + '%', fontSize: 8 + Math.random() * 12 + 'px', animationDuration: 6 + Math.random() * 6 + 's', animationDelay: -Math.random() * 10 + 's' });
    box.appendChild(f);
  }
}

let hi = 0;
function heroVida() {
  const foto = $('heroFoto'), bg = $('heroBg'); if (!foto || !bg) return;
  const fotos = [...new Set(D.produtos.map(capa).filter(Boolean))].sort(() => Math.random() - .5).slice(0, 5);
  if (fotos.length) {
    const html = alt => fotos.map((u, i) => `<img class="sl${i ? '' : ' on'}" src="${esc(u)}" alt="${i ? '' : alt}" ${i ? 'loading="lazy"' : ''} onerror="this.remove()">`).join('');
    foto.innerHTML = html('Bolos e doces artesanais da Delícia Doces');
    bg.innerHTML = html('');
  }
  if (!RM.matches) addEventListener('scroll', () => {
    if (scrollY < 900) bg.style.transform = `translateY(${scrollY * .2}px) scale(1.15)`;
  }, { passive: true });
}
function girarHero() {
  if (document.hidden || scrollY > 900) return;
  hi++;
  ['heroFoto', 'heroBg'].forEach(id => {
    const s = [...$(id).querySelectorAll('.sl')]; if (s.length < 2) return;
    s.forEach((x, k) => x.classList.toggle('on', k === hi % s.length));
  });
}

async function pgIndex() {
  D = await dados(); status(D.cfg); heroVida();
  const natal = D.produtos.filter(p => p.cat === 'Natal');
  if (natal.length) { $('listaNatal').innerHTML = natal.map(card).join(''); neve(); } else $('natalSec').remove();
  $('busca').addEventListener('input', renderCardapio);
  setInterval(girar, 3000); setInterval(girarHero, 4500);
  renderCats(); renderCardapio();
}

/* ===== PRODUTO ===== */
let atual;
async function pgProduto() {
  D = await dados();
  const p = D.produtos.find(x => x.id == qs('id'));
  if (!p) return location.replace('/');
  document.title = p.nome + ' | Delícia Doces';
  atual = { p, sel: [], qtd: 1 };
  $('prod').innerHTML = `<div class="container prod-wrap">
    <div class="p-img">${carManual(p)}<a href="/" class="voltar" aria-label="Voltar">←</a></div>
    <div class="p-info">
      ${p.cat === 'Natal' ? '<span class="tag">🎄 Natal</span>' : ''}
      <h1>${esc(p.nome)}</h1><p class="desc">${esc(p.descricao)}</p>
      <span class="preco"><small>a partir de</small>${R(precoMin(p))}</span>
      ${p.grupos.map((g, gi) => `<div class="grupo"><div class="grupo-t"><span>${esc(g.t)}</span>${g.obg ? '<span class="obg">OBRIGATÓRIO</span>' : ''}</div>
        ${g.ops.map((o, oi) => `<label class="opc"><span>${esc(o.n)}${o.p ? ` <b class="preco">${gi === 0 ? R(o.p) : '+ ' + R(o.p)}</b>` : ''}</span>
        <input type="radio" name="g${gi}" onchange="atual.sel[${gi}]=${oi};calc()"></label>`).join('')}</div>`).join('')}
      <label class="campo" for="obs">Alguma observação?</label>
      <textarea id="obs" rows="2" maxlength="200" placeholder="Ex: embalar para presente..."></textarea>
    </div></div>
    <div class="p-foot">
      <div class="qtd"><button onclick="mudaQtd(-1)" aria-label="Diminuir">−</button><span id="q">1</span><button onclick="mudaQtd(1)" aria-label="Aumentar">+</button></div>
      <button class="btn btn-full" id="add" onclick="addProduto()" disabled>Escolha as opções</button>
    </div>`;
  iniciaCar(document.querySelector('.p-img .car-man'));
  barra();
}
function calc() {
  const { p, sel, qtd } = atual;
  const ok = p.grupos.every((g, i) => !g.obg || sel[i] !== undefined);
  const unit = p.grupos.reduce((s, g, i) => s + (sel[i] !== undefined ? g.ops[sel[i]].p : 0), 0);
  $('add').disabled = !ok;
  $('add').textContent = ok ? `Adicionar • ${R(unit * qtd)}` : 'Escolha as opções';
  return unit;
}
function mudaQtd(d) {
  const livre = Math.max(1, MAX_QTD - qtdNoCarrinho(atual.p.id)), n = atual.qtd + d;
  if (n > livre) toast(`Limite de ${MAX_QTD} unidades por produto`);
  atual.qtd = Math.min(livre, Math.max(1, n)); $('q').textContent = atual.qtd; calc();
}
function addProduto() {
  const { p, sel, qtd } = atual, obs = $('obs').value.trim();
  const ja = qtdNoCarrinho(p.id);
  if (ja + qtd > MAX_QTD) return toast(`Você já tem ${ja} no carrinho. Limite: ${MAX_QTD} por produto.`);
  const det = p.grupos.map((g, i) => sel[i] !== undefined ? `${g.t}: ${g.ops[sel[i]].n}` : null).filter(Boolean);
  if (obs) det.push('Obs: ' + obs);
  $('add').disabled = true;
  Cart.add({ id: p.id, sel, qtd, obs, nome: p.nome, img: capa(p), det, unit: calc() });
  voar(document.querySelector('.p-img .ph')).then(() => {
    toast('Adicionado ao carrinho! 🧁');
    setTimeout(() => location.href = '/', 600);
  });
}

/* ===== MONTADOR DE BOLO ===== */
let bolo;
const IMG_BOLO = '/imagens/bolo-personalizado.jpg';
const COR = {
  'Branca': '#F3E3C3', 'Chocolate': '#6B3E26', 'Red Velvet': '#A3243B', 'Cenoura': '#E8A04B',
  'Brigadeiro': '#4A2A1A', 'Ninho': '#FFF6E5', 'Doce de leite': '#C98A3F', 'Morango': '#E2557A',
  'Abacaxi': '#F2D04B', 'Nutella': '#5C3317', 'Ameixa': '#5B2A4A',
  'Chantininho': '#FFFFFF', 'Ganache': '#3E2213', 'Pasta americana': '#F7C6DA', 'Naked cake': '#FFF8EE'
};
const ESCALA = [.8, .9, 1, 1.1];

async function pgBolo() {
  D = await dados();
  bolo = { passo: 0, sel: { recheio: [] }, tema: '', msg: '', data: '', hora: '', ref: '', refPrev: '', enviando: false };
  $('bolo').innerHTML = `<div class="palco" id="palco" aria-hidden="true">
      <p class="palco-dica" id="dica"></p><div class="bolo-vis" id="boloVis"></div></div>
    <div id="passoBox"></div>`;
  renderBolo(); barra();
}

/* Foto de referência (Supabase Storage) */
function reduzir(file, max = 1280) {
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? ok(b) : no(new Error('img')), 'image/jpeg', .82);
    };
    img.onerror = () => no(new Error('img'));
    img.src = url;
  });
}
function renderRef() {
  const b = $('refBox'); if (!b) return;
  b.innerHTML = bolo.enviando ? '<p style="font-size:.875rem;color:var(--cinza)">Enviando foto...</p>'
    : bolo.ref ? `<div class="refprev"><img src="${esc(bolo.refPrev || bolo.ref)}" alt="Foto de referência"><button type="button" class="rm" onclick="tiraRef()">Remover foto</button></div>`
      : `<label class="btn btn-sec refbtn">📷 Anexar foto de referência<input type="file" accept="image/*" hidden onchange="enviaRef(this)"></label>`;
}
function tiraRef() { bolo.ref = bolo.refPrev = ''; renderRef(); }
async function enviaRef(inp) {
  const f = inp.files[0]; if (!f) return;
  if (!f.type.startsWith('image/')) return toast('Envie uma imagem');
  bolo.enviando = true; renderRef();
  try {
    const blob = await reduzir(f);
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const r = await fetch(`${SB}/storage/v1/object/referencias/${path}`, {
      method: 'POST', headers: { apikey: SBK, 'Content-Type': 'image/jpeg' }, body: blob
    });
    if (!r.ok) throw new Error('up');
    bolo.ref = `${SB}/storage/v1/object/public/referencias/${path}`;
    bolo.refPrev = URL.createObjectURL(blob);
  } catch { toast('Não foi possível enviar a foto. Tente outra.'); }
  bolo.enviando = false; renderRef();
}

/* Lista de camadas conforme as escolhas */
function camadas() {
  const o = k => D.bolo.find(x => x.k === k).ops, s = bolo.sel, L = [{ k: 'prato', c: 'prato', y: 0 }];
  if (s.massa === undefined) return L;
  const corM = COR[o('massa')[s.massa].n], recs = s.recheio;
  let y = 10;
  for (let i = 0; i <= recs.length; i++) {
    L.push({ k: `m${i}-${s.massa}`, c: 'massa', y, cor: corM }); y += 36;
    if (i < recs.length) { L.push({ k: `r${i}-${recs[i]}`, c: 'rech', y, cor: COR[o('recheio')[recs[i]].n] }); y += 10; }
  }
  if (s.cobertura !== undefined) {
    const n = o('cobertura')[s.cobertura].n, naked = n === 'Naked cake';
    L.push(naked ? { k: `c${s.cobertura}-${y}`, c: 'cob', y, h: 8, cor: COR[n] }
      : { k: `c${s.cobertura}-${y}`, c: 'cob', y: 8, h: y - 2, cor: COR[n] });
    y += naked ? 8 : 6;
  }
  if (bolo.tema) L.push({ k: `deco-${y}`, c: 'deco', y });
  if (bolo.data) L.push({ k: `vela-${y}`, c: 'vela', y: y + (bolo.tema ? 10 : 0) });
  return L;
}

/* Mantém as camadas que já existem e anima só as novas e as removidas */
function desenhaBolo() {
  const vis = $('boloVis'); if (!vis) return;
  const atuais = new Map([...vis.children].filter(e => !e.classList.contains('sai')).map(e => [e.dataset.k, e]));
  let novas = 0;
  camadas().forEach(c => {
    if (atuais.has(c.k)) return atuais.delete(c.k);
    const el = document.createElement('div');
    el.dataset.k = c.k; el.className = c.c + ' cai';
    el.style.setProperty('--y', c.y + 'px');
    el.style.setProperty('--d', (novas++ * .12) + 's');
    if (c.cor) el.style.setProperty('--cor', c.cor);
    if (c.h) el.style.height = c.h + 'px';
    el.addEventListener('animationend', () => el.classList.remove('cai'), { once: true });
    vis.appendChild(el);
  });
  atuais.forEach(el => {
    if (RM.matches) return el.remove();
    el.classList.add('sai');
    el.addEventListener('animationend', () => el.remove(), { once: true });
  });
  const t = bolo.sel.tamanho;
  vis.style.setProperty('--esc', t !== undefined ? ESCALA[t] : 1);
  const s = bolo.sel;
  $('dica').textContent = s.massa === undefined ? 'Escolha a massa e veja seu bolo ganhar forma 👇'
    : s.cobertura === undefined ? 'Agora os recheios e a cobertura…' : bolo.data ? 'Seu bolo está pronto! 🎉' : '';
}

function renderBolo() {
  const B = D.bolo, s = B[bolo.passo], ult = bolo.passo === B.length - 1;
  let corpo;
  if (s.k === 'tema') corpo = `<label class="campo" for="tema">Tema / descrição *</label>
    <textarea id="tema" rows="3" maxlength="300" placeholder="Ex: Tema Frozen, tons de azul e lilás"
      oninput="bolo.tema=this.value.trim();desenhaBolo()">${esc(bolo.tema)}</textarea>
    <label class="campo" for="msg">Escrita no bolo (opcional)</label>
    <input class="inp" id="msg" maxlength="60" value="${esc(bolo.msg)}" placeholder="Ex: Feliz aniversário, Maria!">
    <label class="campo">Foto de referência (opcional)</label><div id="refBox"></div>`;
  else if (s.k === 'data') {
    const min = new Date(); min.setDate(min.getDate() + D.cfg.antecedencia);
    corpo = `<label class="campo" for="data">Data *</label>
    <input type="date" class="inp" id="data" min="${min.toISOString().slice(0, 10)}" value="${bolo.data}" onchange="bolo.data=this.value;desenhaBolo();$('errB').textContent=diaFechado(D.cfg,this.value)">
    <label class="campo" for="hora">Horário *</label><input type="time" class="inp" id="hora" min="${hm(D.cfg.horario.abre)}" max="${hm(D.cfg.horario.fecha)}" value="${bolo.hora}">`;
  } else corpo = `<div class="ops">${s.ops.map((o, i) => {
    const sel = s.max ? bolo.sel[s.k].includes(i) : bolo.sel[s.k] === i;
    return `<button class="op ${sel ? 'sel' : ''}" onclick="escolheBolo('${s.k}',${i})" aria-pressed="${sel}">
      <b>${esc(o.n)}</b>${o.s ? `<small>${o.s}</small><br>` : ''}<small class="preco">${s.k === 'tamanho' ? R(o.p) : o.p ? '+ ' + R(o.p) : 'incluso'}</small></button>`;
  }).join('')}</div>`;

  $('passoBox').innerHTML = `
    <div class="steps">${B.map((_, i) => `<span class="${i <= bolo.passo ? 'ok' : ''}"></span>`).join('')}</div>
    <div class="passo"><h2>Passo ${bolo.passo + 1} de ${B.length}: ${s.t}</h2><p>${s.d}</p>${corpo}<div id="errB" class="erro"></div></div>`;
  if (s.k === 'tema') renderRef();
  $('bFoot').innerHTML = `${bolo.passo > 0 ? '<button class="btn btn-sec" onclick="voltaBolo()">Voltar</button>' : '<a href="/" class="btn btn-sec">Cancelar</a>'}
    <button class="btn btn-full" id="bAdd" onclick="avancaBolo()">${ult ? 'Adicionar • ' + R(totalBolo()) : 'Continuar • ' + R(totalBolo())}</button>`;
  desenhaBolo();
}

function escolheBolo(k, i) {
  const s = D.bolo.find(x => x.k === k);
  if (s.max) { const a = bolo.sel[k]; a.includes(i) ? a.splice(a.indexOf(i), 1) : a.length < s.max ? a.push(i) : toast(`Máximo ${s.max} opções`); }
  else bolo.sel[k] = i;
  renderBolo();
}

function guarda() {
  if ($('tema')) { bolo.tema = $('tema').value.trim(); bolo.msg = $('msg').value.trim(); }
  if ($('data')) { bolo.data = $('data').value; bolo.hora = $('hora').value; }
}
function voltaBolo() { guarda(); bolo.passo--; renderBolo(); }
function avancaBolo() {
  guarda();
  const s = D.bolo[bolo.passo], err = m => $('errB').textContent = m;
  if (s.max && !bolo.sel[s.k].length) return err('Escolha ao menos 1 opção.');
  if (!s.form && !s.max && bolo.sel[s.k] === undefined) return err('Selecione uma opção.');
  if (s.k === 'tema' && !bolo.tema) return err('Descreva o tema.');
  if (s.k === 'tema' && bolo.enviando) return err('Aguarde o envio da foto.');
  if (s.k === 'data') {
    if (!bolo.data || !bolo.hora) return err('Informe data e horário.');
    if (bolo.data < $('data').min) return err(`Mínimo de ${D.cfg.antecedencia} dias de antecedência.`);
    const fe = diaFechado(D.cfg, bolo.data); if (fe) return err(fe);
    const { abre, fecha } = D.cfg.horario;
    if (bolo.hora < hm(abre) || bolo.hora > hm(fecha)) return err(`Escolha um horário entre ${hm(abre)} e ${hm(fecha)}.`);
    if (Cart.get().filter(i => i.bolo).length >= MAX_QTD) return err(`Limite de ${MAX_QTD} bolos por pedido.`);
    const o = k => D.bolo.find(x => x.k === k).ops, sl = bolo.sel;
    Cart.add({
      bolo: {
        tamanho: sl.tamanho, massa: sl.massa, recheio: sl.recheio, cobertura: sl.cobertura,
        tema: bolo.ref ? `📷 ${bolo.ref} · ${bolo.tema}` : bolo.tema,
        msg: bolo.msg, data: bolo.data, hora: bolo.hora
      },
      qtd: 1, nome: 'Bolo personalizado', img: IMG_BOLO, unit: totalBolo(),
      det: [`${o('tamanho')[sl.tamanho].n} · ${o('massa')[sl.massa].n}`, `Recheio: ${sl.recheio.map(i => o('recheio')[i].n).join(' + ')}`,
      `Cobertura: ${o('cobertura')[sl.cobertura].n}`, `Tema: ${bolo.tema}`, `Para: ${bolo.data.split('-').reverse().join('/')} às ${bolo.hora}`,
      ...(bolo.ref ? ['Foto de referência: anexada ✅'] : [])]
    });
    $('bAdd').disabled = true;
    return voar($('palco')).then(() => {
      toast('Bolo adicionado! 🎂');
      setTimeout(() => location.href = '/carrinho', 600);
    });
  }
  bolo.passo++; renderBolo(); scrollTo({ top: 0, behavior: 'smooth' });
}
function totalBolo() {
  return D.bolo.reduce((t, s) => s.form ? t : s.max ? t + bolo.sel[s.k].reduce((a, i) => a + s.ops[i].p, 0)
    : t + (bolo.sel[s.k] !== undefined ? s.ops[bolo.sel[s.k]].p : 0), 0);
}

/* ===== CARRINHO ===== */
let entrega = 'entrega';
async function pgCarrinho() {
  D = await dados();
  entrega = Cliente.get().entrega || 'entrega';
  renderCarrinho();
}
function renderCarrinho() {
  const c = Cart.get(); barra();
  if (!c.length) return $('carrinho').innerHTML = `<div class="vazio"><div>🛒</div><h2>Seu carrinho está vazio</h2>
    <p style="color:var(--cinza);margin:8px 0 20px">Que tal um docinho?</p><a href="/" class="btn">Ver cardápio</a></div>`;
  const salvo = Cliente.get(), d = rascunho || salvo, lembrar = rascunho ? rascunho.lembrar : true;
  const PAGS = ['Pix', 'Cartão de crédito', 'Cartão de débito', 'Dinheiro'];
  const sub = Cart.total(), taxa = entrega === 'entrega' ? D.cfg.taxa : 0;
  $('carrinho').innerHTML = `<h1>Seu pedido</h1>
  <div class="box">${c.map((i, k) => `<div class="item">${foto(i.img, i.nome)}
    <div><b>${i.qtd}x ${esc(i.nome)}</b>${i.det.map(x => `<small>${esc(x)}</small>`).join('')}<button class="rm" onclick="remover(${k})">Remover</button></div>
    <b class="preco">${R(i.unit * i.qtd)}</b></div>`).join('')}
    <a href="/" class="btn btn-sec btn-full" style="margin-top:12px">+ Adicionar mais itens</a></div>

  <div class="box"><b>Como deseja receber?</b>
    <div class="toggle">
      <button class="${entrega === 'entrega' ? 'ativo' : ''}" onclick="setEntrega('entrega')">🛵 Entrega</button>
      <button class="${entrega === 'retirada' ? 'ativo' : ''}" onclick="setEntrega('retirada')">🏠 Retirada</button>
    </div>
    ${entrega === 'retirada' ? `<p style="font-size:.85rem;color:var(--cinza);margin-top:10px">📍 ${D.cfg.endereco}</p>` : ''}
    <label class="campo" for="cNome">Nome *</label><input class="inp" id="cNome" autocomplete="name" value="${esc(d.nome)}">
    <label class="campo" for="cTel">WhatsApp *</label><input class="inp" id="cTel" type="tel" inputmode="numeric" autocomplete="tel" placeholder="(87) 9xxxx-xxxx" value="${esc(d.tel)}">
    ${entrega === 'entrega' ? `
    <label class="campo" for="cEnd">Endereço (rua, número) *</label><input class="inp" id="cEnd" autocomplete="street-address" value="${esc(d.end)}">
    <label class="campo" for="cBairro">Bairro *</label><input class="inp" id="cBairro" value="${esc(d.bairro)}">
    <label class="campo" for="cRef">Ponto de referência</label><input class="inp" id="cRef" value="${esc(d.ref)}">` : ''}
    <label class="campo" for="cPag">Pagamento *</label>
    <select id="cPag" onchange="$('trocoBox').hidden=this.value!=='Dinheiro'">
      <option value="">Selecione</option>
      ${PAGS.map(p => `<option ${d.pagamento === p ? 'selected' : ''}>${p}</option>`).join('')}
    </select>
    <div id="trocoBox" ${d.pagamento === 'Dinheiro' ? '' : 'hidden'}><label class="campo" for="cTroco">Troco para quanto?</label><input class="inp" id="cTroco" inputmode="decimal"></div>
    <label class="opc" style="border:none;padding-left:0;margin-top:8px">
      <span style="font-size:.875rem">Lembrar meus dados neste aparelho</span>
      <input type="checkbox" id="cLembrar" ${lembrar ? 'checked' : ''}>
    </label>
    ${salvo.nome ? `<button class="rm" style="color:var(--cinza)" onclick="esquecer()">Esquecer meus dados</button>` : ''}
  </div>

  <div class="box resumo">
    <div><span>Subtotal</span><span>${R(sub)}</span></div>
    <div><span>Taxa de entrega</span><span>${taxa ? R(taxa) : 'Grátis'}</span></div>
    <div class="total"><span>Total</span><span>${R(sub + taxa)}</span></div>
    <div id="errC" class="erro"></div>
    <button class="btn btn-whats btn-full" id="enviar" style="margin-top:10px" onclick="finalizar()">Enviar pedido pelo WhatsApp</button>
    <p style="font-size:.75rem;color:var(--cinza);margin-top:10px">Seus dados são usados apenas para entregar este pedido.</p>
  </div>`;
  $('cTel').addEventListener('input', e => {
    const v = e.target.value.replace(/\D/g, '').slice(0, 11);
    e.target.value = v.length > 6 ? `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}` : v.length > 2 ? `(${v.slice(0, 2)}) ${v.slice(2)}` : v;
  });
}
function lerForm() {
  const v = id => $(id) ? $(id).value.trim() : '';
  return {
    nome: v('cNome'), tel: v('cTel'), end: v('cEnd'), bairro: v('cBairro'), ref: v('cRef'),
    pagamento: v('cPag'), lembrar: $('cLembrar')?.checked ?? true
  };
}
function setEntrega(t) {
  const atual = lerForm(), base = rascunho || Cliente.get();
  rascunho = { ...base, ...Object.fromEntries(Object.entries(atual).filter(([, x]) => x !== '')), lembrar: atual.lembrar };
  entrega = t; renderCarrinho();
}
function esquecer() { Cliente.apagar(); rascunho = null; entrega = 'entrega'; renderCarrinho(); toast('Dados apagados deste aparelho'); }
function confirmar(msg, ok = 'Remover') {
  return new Promise(res => {
    const ant = document.activeElement, m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `<div class="modal-box" role="alertdialog" aria-modal="true" aria-labelledby="mT">
      <h2 id="mT">${esc(msg)}</h2>
      <div class="modal-ac"><button type="button" class="btn btn-sec" data-r="0">Cancelar</button>
      <button type="button" class="btn btn-perigo" data-r="1">${esc(ok)}</button></div></div>`;
    const tecla = e => { if (e.key === 'Escape') fim(false); };
    const fim = v => { document.removeEventListener('keydown', tecla); m.remove(); ant?.focus?.(); res(v); };
    m.addEventListener('click', e => { if (e.target === m) fim(false); else if (e.target.dataset.r) fim(e.target.dataset.r === '1'); });
    document.addEventListener('keydown', tecla);
    document.body.appendChild(m);
    m.querySelector('[data-r="0"]').focus();
  });
}
async function remover(k) {
  const i = Cart.get()[k]; if (!i) return;
  if (!await confirmar(`Remover "${i.nome}" do carrinho?`)) return;
  const c = Cart.get(); c.splice(k, 1); Cart.set(c); renderCarrinho(); toast('Item removido');
}
async function finalizar() {
  const v = id => $(id) ? $(id).value.trim() : '';
  const cliente = { nome: v('cNome'), tel: v('cTel'), end: v('cEnd'), bairro: v('cBairro'), ref: v('cRef') };
  const err = $('errC'), btn = $('enviar');
  if (cliente.nome.length < 2) return err.textContent = 'Informe seu nome.';
  if (cliente.tel.replace(/\D/g, '').length < 10) return err.textContent = 'Informe um WhatsApp válido.';
  if (entrega === 'entrega' && (!cliente.end || !cliente.bairro)) return err.textContent = 'Informe endereço e bairro.';
  if (!v('cPag')) return err.textContent = 'Escolha a forma de pagamento.';
  btn.disabled = true; btn.textContent = 'Enviando...'; err.textContent = '';
  try {
    const r = await fetch(API, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itens: Cart.get().map(({ id, sel, qtd, obs, bolo }) => ({ id, sel, qtd, obs, bolo })), cliente, entrega, pagamento: v('cPag'), troco: v('cTroco') })
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.erro);
    if ($('cLembrar').checked) {
      const ant = Cliente.get();
      Cliente.set({ ...ant, ...Object.fromEntries(Object.entries(cliente).filter(([, x]) => x)), pagamento: v('cPag'), entrega });
    } else Cliente.apagar();
    rascunho = null;
    Cart.set([]);
    const local = encodeURIComponent(D.cfg.endereco);
    $('carrinho').innerHTML = `<div class="vazio"><div>💜</div><h2>Pedido #${j.id} registrado!</h2>
      <p style="color:var(--cinza);margin:8px 0 20px">Envie o pedido pelo WhatsApp para confirmar.</p>
      <div style="display:grid;gap:10px;max-width:360px;margin:0 auto">
        <a href="${j.whats}" class="btn btn-whats btn-full">Abrir WhatsApp</a>
        ${j.token ? `<a href="/pedido?t=${encodeURIComponent(j.token)}" class="btn btn-sec btn-full">📦 Acompanhar pedido</a>` : ''}
      </div></div>
      ${entrega === 'retirada' ? `<div class="box">
        <b>📍 Local de retirada</b>
        <p style="font-size:.875rem;color:var(--cinza);margin:6px 0 10px">${esc(D.cfg.endereco)}</p>
        <iframe title="Mapa do local de retirada" src="https://www.google.com/maps?q=${local}&output=embed"
          style="width:100%;height:260px;border:0;border-radius:14px" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
        <a href="https://www.google.com/maps/dir/?api=1&destination=${local}" target="_blank" rel="noopener"
          class="btn btn-sec btn-full" style="margin-top:10px">🧭 Como chegar</a>
      </div>` : ''}`;
    scrollTo({ top: 0 });
  } catch (e) {
    err.textContent = e.message || 'Erro ao enviar. Tente novamente.';
    btn.disabled = false; btn.textContent = 'Enviar pedido pelo WhatsApp';
  }
}

/* ===== INIT ===== */
function erroTela() {
  $('natalSec')?.remove();
  const alvo = $('cardapio') || $('prod') || $('bolo') || $('carrinho');
  if (alvo) alvo.innerHTML = `<div class="estado"><div>😕</div><h2>Não foi possível carregar</h2>
    <p>Verifique sua conexão e tente novamente.</p>
    <button class="btn" onclick="sessionStorage.removeItem('dd_dados');location.reload()">Tentar novamente</button></div>`;
}
const PAGINAS = { index: pgIndex, produto: pgProduto, bolo: pgBolo, carrinho: pgCarrinho };
document.addEventListener('DOMContentLoaded', () => {
  barra();
  const fn = PAGINAS[document.body.dataset.page];
  if (fn) fn().catch(e => { console.error('Falha ao carregar:', e); erroTela(); });
});
