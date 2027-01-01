/* Montador de bolo 3D v4. Carregar DEPOIS do script.js */

/* ===== Carregamento rápido: cache local + requisições em paralelo ===== */
(() => {
  const CHAVE = 'dd_bolo';
  async function buscar() {
    const h = { headers: { apikey: SBK } };
    const hoje = new Date().toLocaleDateString('en-CA');
    const json = url => fetch(url, h).then(r => r.ok ? r.json() : null).catch(() => null);
    const [d, ag, folgas] = await Promise.all([
      fetch(API).then(r => { if (!r.ok) throw new Error('API ' + r.status); return r.json(); }),
      json(`${SB}/rest/v1/agenda?select=abre,fecha,dias&id=eq.1`),
      json(`${SB}/rest/v1/folgas?select=inicio,fim,motivo&fim=gte.${hoje}&order=inicio`)
    ]);
    const a = ag?.[0];
    if (a) d.cfg.horario = { abre: a.abre.slice(0, 5), fecha: a.fecha.slice(0, 5), dias: a.dias };
    d.cfg.folgas = folgas || [];
    const guardar = { bolo: d.bolo, cfg: d.cfg };
    try { localStorage.setItem(CHAVE, JSON.stringify(guardar)); } catch { }
    return guardar;
  }

  dados = async function () {
    let salvo = null;
    try { salvo = JSON.parse(localStorage.getItem(CHAVE)); } catch { }
    if (!salvo?.bolo) return buscar();
    buscar().then(novo => Object.assign(salvo, novo)).catch(console.error); // atualiza em segundo plano
    return salvo;
  };

  /* Naked cake já vem selecionado */
  const original = renderBolo;
  renderBolo = function () {
    if (bolo.sel.cobertura === undefined) {
      const i = D.bolo.find(x => x.k === 'cobertura').ops.findIndex(o => o.n === 'Naked cake');
      if (i >= 0) bolo.sel.cobertura = i;
    }
    original();
  };
})();
(() => {
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const css = document.createElement('style');
  css.textContent = `
  .palco{height:320px}
  .bolo-vis{bottom:8px;transition:transform .8s ease-in-out}
  .bolo-vis>svg{position:absolute;left:50%;bottom:0;width:300px;height:280px;transform:translateX(-50%);overflow:visible}`;
  document.head.appendChild(css);

  /* ===== Cena: vista 3/4 de cima, luz vindo da esquerda ===== */
  const faixa = (a, b) => `M40 ${a}A110 38 0 0 0 260 ${a}V${b}A110 38 0 0 1 40 ${b}Z`;
  const arco = x => 38 * Math.sqrt(Math.max(0, 1 - ((x - 150) / 110) ** 2));
  const poros = Array.from({ length: 80 }, (_, i) =>
    `<circle cx="${46 + (i * 83) % 208}" cy="${112 + (i * 47) % 84}" r="${1 + i % 3 * .6}"/>`).join('');
  const recheio = (i, y) => `<clipPath id="cr${i}"><rect x="38" y="${y - 5}" width="0" height="65"/></clipPath>
    <g id="r${i}" clip-path="url(#cr${i})"><path class="cor" d="${faixa(y, y + 12)}"/><path d="${faixa(y, y + 12)}" fill="url(#luz)"/>
    <path d="M40 ${y}A110 38 0 0 0 260 ${y}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.5"/></g>`;

  const SVG = `<svg viewBox="0 -40 300 280">
  <defs>
    <linearGradient id="luz" gradientUnits="userSpaceOnUse" x1="36" x2="264" y1="0" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".25" stop-color="#fff" stop-opacity=".25"/>
      <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
    <radialGradient id="topoLuz" cx=".32" cy=".3" r=".8">
      <stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient>
    <linearGradient id="ouro" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFF1A8"/><stop offset=".35" stop-color="#D4A017"/><stop offset=".65" stop-color="#FFE56B"/><stop offset="1" stop-color="#A87400"/></linearGradient>
    <filter id="blur" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <ellipse cx="164" cy="195" rx="140" ry="46" fill="#000" opacity=".2" filter="url(#blur)"/>
  <ellipse cx="150" cy="190" rx="140" ry="48" fill="#CFC8CE"/><ellipse cx="150" cy="185" rx="140" ry="48" fill="#fff"/>
  <g id="massa">
    <ellipse cx="160" cy="184" rx="115" ry="40" fill="#000" opacity=".3" filter="url(#blur)"/>
    <path class="cor" d="${faixa(80, 180)}"/><g fill="#000" opacity=".15">${poros}</g><path d="${faixa(80, 180)}" fill="url(#luz)"/>
    <ellipse class="cor" cx="150" cy="80" rx="110" ry="38"/><ellipse cx="150" cy="80" rx="110" ry="38" fill="url(#topoLuz)"/>
    ${recheio(0, 142)}${recheio(1, 110)}
  </g>
  <g id="cob">
    <path class="cor d"/><path class="d" fill="url(#luz)"/>
    <ellipse class="liso" cx="150" cy="80" rx="109" ry="37" fill="url(#topoLuz)"/>
    <path class="liso" d="M65 74Q82 52 128 49" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".4"/>
  </g>
  <rect id="jato" class="cor" x="145" y="-40" width="10" height="0" rx="5"/>
  <g id="vela">
    <ellipse cx="97" cy="87" rx="12" ry="4" fill="#000" opacity=".3"/>
    <rect x="86" y="46" width="9" height="40" rx="3" fill="#C9358F"/><path d="M86 54l9-5M86 66l9-5M86 78l9-5" stroke="#fff" stroke-width="3"/>
    <path d="M90.5 26Q101 41 90.5 45Q80 41 90.5 26" fill="#FF9A3C"/><circle cx="90.5" cy="40" r="3" fill="#FFE27A"/>
  </g>
  <g id="topo">
    <ellipse cx="160" cy="89" rx="22" ry="5" fill="#000" opacity=".3"/>
    <rect x="148" y="36" width="4" height="54" rx="2" fill="#EEE" stroke="#BBB" stroke-width=".5"/>
    <text x="150" y="38" text-anchor="middle" textLength="150" lengthAdjust="spacingAndGlyphs" font-family="'Dancing Script',cursive" font-weight="700" font-size="46" fill="url(#ouro)" stroke="#8A6000" stroke-width=".8">Parabéns</text>
  </g>
  <g id="apl" opacity="0">
    <path d="M0-2h24v4H0z" fill="#F4F1EE"/><rect x="22" y="-11" width="10" height="22" rx="3" fill="#C4161C"/>
    <rect x="31" y="-9" width="54" height="18" fill="#F7F5F2" stroke="#D5CFC9"/><rect class="cor" x="34" y="-6" width="40" height="12" rx="3"/>
    <rect x="84" y="-13" width="10" height="26" rx="3" fill="#D8232A"/><path d="M94-3h10l4 24q-7 4-9-3l-3-14z" fill="#D8232A"/>
  </g></svg>`;

  /* Cobertura: p de 0 (nada) a 1 (completa) */
  const GOTAS = [4, 30, 12, 20, 38, 10, 18, 34, 14, 28, 9, 36, 16, 24, 4];
  function caminho(p, tipo) {
    const abre = Math.min(1, p / .35), desce = Math.max(0, (p - .35) / .65);
    const rx = 112 * abre, ry = 39 * abre, n = GOTAS.length - 1;
    const pts = GOTAS.map((g, i) => {
      const u = 1 - 2 * i / n;
      const h = tipo === 'Naked cake' ? g * .15 : tipo === 'Ganache' ? 8 + g : 101;
      return [150 + rx * u, 80 + ry * Math.sqrt(Math.max(0, 1 - u * u)) + desce * h];
    });
    let d = `M${150 - rx} 80A${rx} ${ry} 0 0 1 ${150 + rx} 80L${pts[0]}`;
    for (let i = 1; i < n; i++) d += `Q${pts[i]} ${(pts[i][0] + pts[i + 1][0]) / 2} ${(pts[i][1] + pts[i + 1][1]) / 2}`;
    return d + `L${pts[n]}Z`;
  }

  /* ===== Motor: entra de baixo para cima, sai de cima para baixo ===== */
  const camada = (id, dur) => ({ id, dur, p: 0, cor: '', quer: '', tipo: '', novoTipo: '' });
  const C = [camada('massa', 900), camada('r0', 1200), camada('r1', 1200), camada('cob', 2200), camada('vela', 700), camada('topo', 900)];
  let raiz, rodando = false, antes = 0;
  const el = id => raiz.querySelector('#' + id);
  const alvo = c => c.quer && c.quer === c.cor && c.tipo === c.novoTipo ? 1 : 0;

  function pintar(c, entrando) {
    const g = el(c.id), e = inOut(c.p);
    if (c.cor && c.cor !== '1') (g.matches('.cor') ? [g] : g.querySelectorAll('.cor')).forEach(x => x.style.fill = c.cor);
    g.style.display = c.p ? '' : 'none';
    if (c.id[0] === 'r') {
      raiz.querySelector(`#c${c.id} rect`).setAttribute('width', 224 * e);
      const apl = el('apl'), ativo = entrando && c.p > 0 && c.p < 1;
      if (ativo) {
        const x = 40 + 220 * e, y = (c.id === 'r0' ? 148 : 116) + arco(x);
        apl.setAttribute('transform', `translate(${x} ${y}) rotate(-28) translate(-101 -19)`);
        apl.querySelector('.cor').style.fill = c.cor;
        apl.setAttribute('opacity', Math.min(1, c.p * 8, (1 - c.p) * 8));
        apl.dataset.de = c.id;
      } else if (apl.dataset.de === c.id) apl.setAttribute('opacity', 0);
    } else if (c.id === 'cob') {
      g.querySelectorAll('.d').forEach(x => x.setAttribute('d', caminho(e, c.tipo)));
      g.querySelectorAll('.liso').forEach(x => x.style.opacity = Math.max(0, e * 3 - 2));
      const jato = el('jato');
      jato.style.fill = c.cor;
      jato.setAttribute('height', entrando && c.p < .55 ? 122 * Math.min(1, c.p * 8) : 0);
      jato.style.opacity = Math.min(1, Math.max(0, (.55 - c.p) * 8));
    } else {
      g.style.opacity = e;
      g.setAttribute('transform', `translate(0 ${-70 * (1 - e)})`);
    }
  }

  function quadro(t) {
    const dt = antes ? t - antes : 16; antes = t;
    let falta = false;
    C.forEach((c, i) => {
      if (c.p === 0) { c.cor = c.quer; c.tipo = c.novoTipo; }
      const a = alvo(c), passo = RM.matches ? 1 : dt / c.dur;
      const entrando = a === 1;
      if (entrando && c.p < 1) {
        if (C.slice(0, i).every(x => x.p === alvo(x))) c.p = Math.min(1, c.p + passo);
      } else if (!entrando && c.p > 0) {
        if (C.slice(i + 1).every(x => alvo(x) === 1 || x.p === 0 || c.quer)) c.p = Math.max(0, c.p - passo * 1.6);
      }
      if (c.p !== alvo(c) || (c.p === 0 && c.cor !== c.quer)) falta = true;
      pintar(c, entrando);
    });
    if (falta) requestAnimationFrame(quadro); else { rodando = false; antes = 0; }
  }

  /* Substitui o desenho original do script.js */
  desenhaBolo = function () {
    const vis = $('boloVis'); if (!vis) return;
    if (!raiz || raiz.parentNode !== vis) {
      vis.innerHTML = SVG; raiz = vis.firstElementChild;
      C.forEach(c => { c.p = 0; pintar(c, false); });
    }
    const s = bolo.sel, op = (k, i) => D.bolo.find(x => x.k === k).ops[i]?.n;
    // só aparece o que pertence ao passo atual ou aos anteriores
    const ate = k => D.bolo.findIndex(x => x.k === k) <= bolo.passo;
    vis.style.setProperty('--esc', s.tamanho !== undefined ? ESCALA[s.tamanho] : 1);

    const massa = s.massa !== undefined && ate('massa') ? COR[op('massa', s.massa)] : '';
    const nomes = massa && ate('recheio') ? s.recheio.map(i => op('recheio', i)) : [];
    const cob = massa && s.cobertura !== undefined && ate('cobertura') ? op('cobertura', s.cobertura) : '';
    C[0].quer = massa;
    C[1].quer = COR[nomes[0]] || '';
    C[2].quer = COR[nomes[1] ?? nomes[0]] || '';
    C[3].quer = cob === 'Naked cake' ? '' : COR[cob] || ''; C[3].novoTipo = cob; // Naked cake: sem cobertura
    C[4].quer = massa && bolo.data && ate('data') ? '1' : '';
    C[5].quer = massa && bolo.tema && ate('tema') ? '1' : '';

    $('dica').textContent = massa ? '' : 'Escolha a massa e veja seu bolo ganhar forma 👇';
    if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
  };
})();
