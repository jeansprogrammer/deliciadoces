const API = '/api';
const R = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const qs = k => new URLSearchParams(location.search).get(k);
const precoMin = p => Math.min(...p.grupos[0].ops.map(o => o.p));
const foto = (src, alt = '') => `<div class="ph"><img src="${esc(src || '')}" alt="${esc(alt)}" loading="lazy" onerror="this.remove()"></div>`;

/* ===== Carrinho (localStorage) ===== */
const Cart = {
  get: () => JSON.parse(localStorage.getItem('dd_cart') || '[]'),
  set(c) { localStorage.setItem('dd_cart', JSON.stringify(c)); barra(); },
  add(i) { const c = Cart.get(); c.push(i); Cart.set(c); },
  total: () => Cart.get().reduce((s, i) => s + i.unit * i.qtd, 0),
  qtd: () => Cart.get().reduce((s, i) => s + i.qtd, 0)
};

/* ===== Dados da API (cache na sessão) ===== */
async function dados() {
  const c = sessionStorage.getItem('dd_dados');
  if (c) return JSON.parse(c);
  const r = await fetch(API);
  if (!r.ok) throw new Error('API');
  const d = await r.json();
  sessionStorage.setItem('dd_dados', JSON.stringify(d));
  return d;
}

/* ===== UI comum ===== */
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); }
function barra() {
  const n = Cart.qtd();
  if ($('cCount')) $('cCount').textContent = n || '';
  if ($('barra')) { $('bQtd').textContent = n; $('bTotal').textContent = R(Cart.total()); $('barra').classList.toggle('show', n > 0); }
}
function status(cfg) {
  const el = $('status'); if (!el) return;
  const d = new Date(), h = d.getHours(), { abre, fecha, dias } = cfg.horario;
  const ok = dias.includes(d.getDay()) && h >= abre && h < fecha;
  el.textContent = ok ? '● Aberto agora' : '● Fechado · aceitando encomendas';
  el.className = 'status ' + (ok ? 'aberto' : 'fechado');
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), { threshold: .1 });
const observar = () => document.querySelectorAll('.reveal:not(.vis)').forEach(el => io.observe(el));

/* ===== INDEX ===== */
let D, catAtiva = 'Todos';
function card(p) {
  return `<a class="card reveal" href="/produto?id=${p.id}">
    <div style="position:relative">${p.cat === 'Natal' ? '<span class="tag">🎄 Natal</span>' : ''}${foto(p.img, p.nome)}</div>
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
    const itens = D.produtos.filter(p => p.cat === c && (p.nome + p.descricao).toLowerCase().includes(q));
    if (itens.length) html += `<section class="secao"><h2>${c}</h2><div class="grid">${itens.map(card).join('')}</div></section>`;
  });
  $('cardapio').innerHTML = html || `<div class="estado"><div>🔍</div><h2>Nenhum produto encontrado</h2>
  <p>Tente outro termo ou veja todas as categorias.</p>
  <button class="btn btn-sec" onclick="$('busca').value='';filtrar('Todos')">Limpar busca</button></div>`;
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
async function pgIndex() {
  D = await dados(); status(D.cfg);
  const natal = D.produtos.filter(p => p.cat === 'Natal');
  if (natal.length) { $('listaNatal').innerHTML = natal.map(card).join(''); neve(); } else $('natalSec').remove();
  $('busca').addEventListener('input', renderCardapio);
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
    <div class="p-img">${foto(p.img, p.nome)}<a href="/" class="voltar" aria-label="Voltar">←</a></div>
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
function mudaQtd(d) { atual.qtd = Math.min(99, Math.max(1, atual.qtd + d)); $('q').textContent = atual.qtd; calc(); }
function addProduto() {
  const { p, sel, qtd } = atual, obs = $('obs').value.trim();
  const det = p.grupos.map((g, i) => sel[i] !== undefined ? `${g.t}: ${g.ops[sel[i]].n}` : null).filter(Boolean);
  if (obs) det.push('Obs: ' + obs);
  Cart.add({ id: p.id, sel, qtd, obs, nome: p.nome, img: p.img, det, unit: calc() });
  toast('Adicionado ao carrinho! 🧁');
  setTimeout(() => location.href = '/', 700);
}

/* ===== MONTADOR DE BOLO ===== */
let bolo;
const IMG_BOLO = '/imagens/bolo-personalizado.jpg';
async function pgBolo() {
  D = await dados();
  bolo = { passo: 0, sel: { recheio: [] }, tema: '', msg: '', data: '', hora: '' };
  renderBolo(); barra();
}
function renderBolo() {
  const B = D.bolo, s = B[bolo.passo], ult = bolo.passo === B.length - 1;
  let corpo;
  if (s.k === 'tema') corpo = `<label class="campo" for="tema">Tema / descrição *</label>
    <textarea id="tema" rows="3" maxlength="300" placeholder="Ex: Tema Frozen, tons de azul e lilás">${esc(bolo.tema)}</textarea>
    <label class="campo" for="msg">Escrita no bolo (opcional)</label>
    <input class="inp" id="msg" maxlength="60" value="${esc(bolo.msg)}" placeholder="Ex: Feliz aniversário, Maria!">`;
  else if (s.k === 'data') {
    const min = new Date(); min.setDate(min.getDate() + D.cfg.antecedencia);
    corpo = `<label class="campo" for="data">Data *</label><input type="date" class="inp" id="data" min="${min.toISOString().slice(0, 10)}" value="${bolo.data}">
    <label class="campo" for="hora">Horário *</label><input type="time" class="inp" id="hora" min="08:00" max="20:00" value="${bolo.hora}">`;
  } else corpo = `<div class="ops">${s.ops.map((o, i) => {
    const sel = s.max ? bolo.sel[s.k].includes(i) : bolo.sel[s.k] === i;
    return `<button class="op ${sel ? 'sel' : ''}" onclick="escolheBolo('${s.k}',${i})" aria-pressed="${sel}">
      <b>${esc(o.n)}</b>${o.s ? `<small>${o.s}</small><br>` : ''}<small class="preco">${s.k === 'tamanho' ? R(o.p) : o.p ? '+ ' + R(o.p) : 'incluso'}</small></button>`;
  }).join('')}</div>`;

  $('bolo').innerHTML = `
    <div class="bolo-hero">${foto(IMG_BOLO, 'Bolo personalizado')}</div>
    <div class="steps">${B.map((_, i) => `<span class="${i <= bolo.passo ? 'ok' : ''}"></span>`).join('')}</div>
    <div class="passo"><h2>Passo ${bolo.passo + 1} de ${B.length}: ${s.t}</h2><p>${s.d}</p>${corpo}<div id="errB" class="erro"></div></div>`;
  $('bFoot').innerHTML = `${bolo.passo > 0 ? '<button class="btn btn-sec" onclick="voltaBolo()">Voltar</button>' : '<a href="/" class="btn btn-sec">Cancelar</a>'}
    <button class="btn btn-full" onclick="avancaBolo()">${ult ? 'Adicionar • ' + R(totalBolo()) : 'Continuar • ' + R(totalBolo())}</button>`;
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
  if (s.k === 'data') {
    if (!bolo.data || !bolo.hora) return err('Informe data e horário.');
    if (bolo.data < $('data').min) return err(`Mínimo de ${D.cfg.antecedencia} dias de antecedência.`);
    const o = k => D.bolo.find(x => x.k === k).ops, sl = bolo.sel;
    Cart.add({
      bolo: { tamanho: sl.tamanho, massa: sl.massa, recheio: sl.recheio, cobertura: sl.cobertura, tema: bolo.tema, msg: bolo.msg, data: bolo.data, hora: bolo.hora },
      qtd: 1, nome: 'Bolo personalizado', img: IMG_BOLO, unit: totalBolo(),
      det: [`${o('tamanho')[sl.tamanho].n} · ${o('massa')[sl.massa].n}`, `Recheio: ${sl.recheio.map(i => o('recheio')[i].n).join(' + ')}`,
        `Cobertura: ${o('cobertura')[sl.cobertura].n}`, `Tema: ${bolo.tema}`, `Para: ${bolo.data.split('-').reverse().join('/')} às ${bolo.hora}`]
    });
    toast('Bolo adicionado! 🎂');
    return setTimeout(() => location.href = '/carrinho', 700);
  }
  bolo.passo++; renderBolo(); scrollTo({ top: 0, behavior: 'smooth' });
}
function totalBolo() {
  return D.bolo.reduce((t, s) => s.form ? t : s.max ? t + bolo.sel[s.k].reduce((a, i) => a + s.ops[i].p, 0)
    : t + (bolo.sel[s.k] !== undefined ? s.ops[bolo.sel[s.k]].p : 0), 0);
}

/* ===== CARRINHO ===== */
let entrega = 'entrega';
async function pgCarrinho() { D = await dados(); renderCarrinho(); }
function renderCarrinho() {
  const c = Cart.get(); barra();
  if (!c.length) return $('carrinho').innerHTML = `<div class="vazio"><div>🛒</div><h2>Seu carrinho está vazio</h2>
    <p style="color:var(--cinza);margin:8px 0 20px">Que tal um docinho?</p><a href="/" class="btn">Ver cardápio</a></div>`;
  const d = JSON.parse(localStorage.getItem('dd_cliente') || '{}');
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
      <option value="">Selecione</option><option>Pix</option><option>Cartão de crédito</option><option>Cartão de débito</option><option>Dinheiro</option>
    </select>
    <div id="trocoBox" hidden><label class="campo" for="cTroco">Troco para quanto?</label><input class="inp" id="cTroco" inputmode="decimal"></div>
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
function setEntrega(t) { entrega = t; renderCarrinho(); }
function remover(k) { const c = Cart.get(); c.splice(k, 1); Cart.set(c); renderCarrinho(); }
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
    localStorage.setItem('dd_cliente', JSON.stringify(cliente));
    Cart.set([]);
    $('carrinho').innerHTML = `<div class="vazio"><div>💜</div><h2>Pedido #${j.id} registrado!</h2>
      <p style="color:var(--cinza);margin:8px 0 20px">Se o WhatsApp não abrir, toque abaixo.</p>
      <a href="${j.whats}" class="btn btn-whats">Abrir WhatsApp</a></div>`;
    location.href = j.whats;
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
  if (fn) fn().catch(erroTela);
});
