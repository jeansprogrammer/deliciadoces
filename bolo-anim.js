/* Bolo 3D do montador. Carregar DEPOIS do script.js */
(() => {
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const css = document.createElement('style');
  css.textContent = `
  .palco{height:300px}
  .bolo-vis{transition:transform .8s ease-in-out}
  .bolo-vis>.bolo3d{position:absolute;left:50%;bottom:0;width:300px;height:260px;transform:translateX(-50%);overflow:visible}`;
  document.head.appendChild(css);

  /* ===== Desenho ===== */
  const faixa = (a, b) => `M40 ${a}A110 30 0 0 0 260 ${a}V${b}A110 30 0 0 1 40 ${b}Z`;
  const poros = Array.from({ length: 70 }, (_, i) =>
    `<circle cx="${46 + (i * 83) % 208}" cy="${112 + (i * 47) % 78}" r="${1 + i % 3 * .6}"/>`).join('');
  const recheio = (i, y) => `<clipPath id="cr${i}"><rect x="38" y="${y - 5}" width="0" height="60"/></clipPath>
    <g id="r${i}" clip-path="url(#cr${i})">
      <path class="cor" d="${faixa(y, y + 13)}"/><path d="${faixa(y, y + 13)}" fill="url(#luz)"/>
      <path d="M40 ${y}A110 30 0 0 0 260 ${y}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/></g>`;

  const SVG = `<svg class="bolo3d" viewBox="0 -20 300 260">
  <defs>
    <linearGradient id="luz" gradientUnits="userSpaceOnUse" x1="36" x2="264" y1="0" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".28" stop-color="#fff" stop-opacity=".18"/>
      <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
    <radialGradient id="topoLuz" cx=".35" cy=".3" r=".8">
      <stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></radialGradient>
    <linearGradient id="ouro" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFF1A8"/><stop offset=".35" stop-color="#D4A017"/><stop offset=".65" stop-color="#FFE56B"/><stop offset="1" stop-color="#A87400"/></linearGradient>
    <filter id="desfoque" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <ellipse cx="158" cy="205" rx="138" ry="32" fill="#000" opacity=".18" filter="url(#desfoque)"/>
  <ellipse cx="150" cy="197" rx="140" ry="39" fill="#D9D3D8"/>
  <ellipse cx="150" cy="193" rx="140" ry="39" fill="#fff"/>
  <g id="massa" opacity="0">
    <ellipse cx="153" cy="193" rx="116" ry="32" fill="#000" opacity=".3" filter="url(#desfoque)"/>
    <path class="cor" d="${faixa(80, 190)}"/><g fill="#000" opacity=".16">${poros}</g>
    <path d="${faixa(80, 190)}" fill="url(#luz)"/>
    <ellipse class="cor" cx="150" cy="80" rx="110" ry="30"/><ellipse cx="150" cy="80" rx="110" ry="30" fill="url(#topoLuz)"/>
    ${recheio(0, 154)}${recheio(1, 122)}
  </g>
  <g id="cob" opacity="0">
    <path class="cor d"/><path class="d" fill="url(#luz)"/>
    <ellipse cx="150" cy="80" rx="108" ry="28" fill="url(#topoLuz)" class="liso"/>
    <g class="liso" fill="none" stroke="#fff" stroke-linecap="round"><path d="M62 75Q80 60 122 58" stroke-width="5" opacity=".35"/><path d="M58 112Q78 121 100 124" stroke-width="4" opacity=".25"/></g>
  </g>
  <g id="vela" opacity="0">
    <ellipse cx="93" cy="85" rx="10" ry="3" fill="#000" opacity=".3"/>
    <rect x="86" y="48" width="9" height="37" rx="2" fill="#C9358F"/><path d="M86 56l9-5M86 68l9-5M86 80l9-5" stroke="#fff" stroke-width="3"/>
    <path d="M90.500 28Q100 43 90.500 47Q81 43 90.500 28" fill="#FF9A3C"/><circle cx="90.500" cy="42" r="3" fill="#FFE27A"/>
  </g>
  <g id="topo" opacity="0">
    <ellipse cx="156" cy="86" rx="20" ry="4" fill="#000" opacity=".3"/>
    <rect x="148" y="38" width="4" height="49" rx="2" fill="#EEE" stroke="#BBB" stroke-width=".5"/>
    <text x="150" y="40" text-anchor="middle" textLength="150" lengthAdjust="spacingAndGlyphs" font-family="'Dancing Script',cursive" font-weight="700" font-size="46" fill="url(#ouro)" stroke="#8A6000" stroke-width=".8">Parabéns</text>
  </g></svg>`;

  /* Cobertura: p de 0 (nada) a 1 (escorrida) */
  const GOTAS = [4, 30, 12, 20, 38, 10, 18, 34, 14, 28, 9, 36, 16, 24, 4];
  function caminhoCob(p, naked) {
    const abre = Math.min(1, p / .35), desce = Math.max(0, (p - .35) / .65);
    const rx = 114 * abre, ry = 33 * abre, n = GOTAS.length - 1;
    const pts = GOTAS.map((g, i) => {
      const x = 150 + rx - 2 * rx * i / n, arco = Math.sqrt(Math.max(0, 1 - (1 - 2 * i / n) ** 2));
      return [x, 80 + ry * arco + desce * (naked ? g * .15 : 8 + g)];
    });
    let d = `M${150 - rx} 80A${rx} ${ry} 0 0 1 ${150 + rx} 80L${pts[0]}`;
    for (let i = 1; i < n; i++) d += `Q${pts[i]} ${(pts[i][0] + pts[i + 1][0]) / 2} ${(pts[i][1] + pts[i + 1][1]) / 2}`;
    return d + `L${pts[n]}Z`;
  }

  /* ===== Animação (entrada e saída reversíveis) ===== */
  let raiz, rodando = false, anterior = 0;
  const camada = (id, dur) => ({ id, dur, p: 0, cor: '', quer: '' });
  const C = [camada('massa', 900), camada('r0', 1000), camada('r1', 1000), camada('cob', 1800), camada('vela', 700), camada('topo', 900)];

  function pintar(c) {
    const g = raiz.querySelector('#' + c.id), e = inOut(c.p);
    if (c.cor.startsWith('#') || c.cor.startsWith('rgb')) g.querySelectorAll('.cor').forEach(x => x.style.fill = c.cor);
    if (c.id[0] === 'r') raiz.querySelector(`#c${c.id} rect`).setAttribute('width', 224 * e);
    else if (c.id === 'cob') {
      g.setAttribute('opacity', Math.min(1, c.p * 8));
      const d = caminhoCob(e, c.naked);
      g.querySelectorAll('.d').forEach(x => x.setAttribute('d', d));
      g.querySelectorAll('.liso').forEach(x => x.style.opacity = Math.max(0, e * 3 - 2));
    } else {
      g.setAttribute('opacity', e);
      g.setAttribute('transform', `translate(0 ${-70 * (1 - e)})`);
    }
  }

  function quadro(t) {
    const dt = anterior ? t - anterior : 16; anterior = t;
    let falta = false;
    C.forEach(c => {
      const alvo = c.quer && c.quer === c.cor ? 1 : 0, passo = RM.matches ? 1 : dt / c.dur;
      if (c.p !== alvo) c.p = alvo ? Math.min(1, c.p + passo) : Math.max(0, c.p - passo);
      // trocou de sabor: sai o antigo e depois entra o novo
      if (c.p === 0 && c.cor !== c.quer) { c.cor = c.quer; c.naked = c.nakedNovo; }
      if (c.p !== (c.quer && c.quer === c.cor ? 1 : 0) || c.cor !== c.quer) falta = true;
      pintar(c);
    });
    if (falta) requestAnimationFrame(quadro); else { rodando = false; anterior = 0; }
  }

  /* ===== Em qual passo o cliente está ===== */
  const ordem = D.bolo.filter(x => x.ops?.length).map(x => x.k);
  function passoAtual() {
    const area = $('bolo');
    const els = [...area.querySelectorAll('button,label')].filter(e => !e.closest('#bFoot,#boloVis'));
    const tem = n => {
      const r = new RegExp(`(^|[^\\p{L}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`, 'u');
      return els.some(e => r.test(e.textContent));
    };
    const achados = D.bolo.filter(x => x.ops?.length && x.ops.every(o => tem(o.n)))
      .sort((a, b) => Math.abs(els.length - a.ops.length) - Math.abs(els.length - b.ops.length));
    if (achados[0]) return [achados[0].k];
    const extras = [];
    if (area.querySelector('textarea,input[type=text],input:not([type])')) extras.push('tema');
    if (area.querySelector('input[type=date]')) extras.push('data');
    return extras;
  }

  /* Substitui o desenho original do script.js */
  desenhaBolo = function () {
    const vis = $('boloVis'); if (!vis) return;
    if (!raiz) { const t = document.createElement('div'); t.innerHTML = SVG; raiz = t.firstElementChild; }
    if (raiz.parentNode !== vis) { vis.innerHTML = ''; vis.appendChild(raiz); } // mantém o estado entre os passos

    const agora = passoAtual();
    agora.forEach(k => { if (!ordem.includes(k)) ordem.push(k); });
    const limite = Math.max(-1, ...agora.map(k => ordem.indexOf(k)));
    const visivel = k => limite < 0 || ordem.indexOf(k) <= limite; // passos à frente ficam ocultos, mas salvos

    const s = bolo.sel, op = (k, i) => D.bolo.find(x => x.k === k).ops[i]?.n;
    vis.style.setProperty('--esc', s.tamanho !== undefined && visivel('tamanho') ? ESCALA[s.tamanho] : 1);

    const massa = s.massa !== undefined && visivel('massa') ? COR[op('massa', s.massa)] : '';
    C[0].quer = massa;
    const nomes = massa && visivel('recheio') ? (s.recheio || []).map(i => op('recheio', i)) : [];
    C[1].quer = COR[nomes[0]] || '';
    C[2].quer = COR[nomes[1] ?? nomes[0]] || '';
    const cob = massa && s.cobertura !== undefined && visivel('cobertura') ? op('cobertura', s.cobertura) : '';
    C[3].quer = COR[cob] || ''; C[3].nakedNovo = cob === 'Naked cake';
    C[4].quer = bolo.data && visivel('data') ? '1' : '';
    C[5].quer = bolo.tema && visivel('tema') ? '1' : '';

    const dica = $('dica');
    if (dica) dica.textContent = massa ? '' : 'Escolha a massa e veja seu bolo ganhar forma 👇';
    if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
  };

  /* Redesenha ao avançar, voltar ou digitar */
  let pendente;
  const redesenhar = () => { cancelAnimationFrame(pendente); pendente = requestAnimationFrame(() => desenhaBolo()); };
  new MutationObserver(m => {
    if (m.some(x => !x.target.closest?.('#boloVis,#dica'))) redesenhar();
  }).observe($('bolo'), { childList: true, subtree: true });
  $('bolo').addEventListener('input', redesenhar);
  redesenhar();
})();
