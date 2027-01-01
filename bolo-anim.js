/* Animações do montador de bolo. Carregar DEPOIS do script.js */
(() => {
  const ease = 'cubic-bezier(.45,0,.55,1)';
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const ms = v => RM.matches ? 1 : v;
  const anim = (el, frames, dur, opt = {}) =>
    el.animate(frames, { duration: ms(dur), easing: ease, fill: 'both', ...opt }).finished;

  const css = document.createElement('style');
  css.textContent = `
  .palco{height:300px}
  .bolo-vis{transition:transform .8s ${ease}}
  .bolo-vis>.a-bolo{left:0;right:0;top:0;bottom:0;transform:none}
  .a-bolo div,.a-bolo svg{position:absolute}
  .a-prato{left:-12px;right:-12px;bottom:0;height:16px;border-radius:50%;background:linear-gradient(#fff,#DDD3DA);box-shadow:0 6px 12px rgba(0,0,0,.12)}
  .a-corpo{inset:0;opacity:0}
  .a-massa{left:10px;right:10px;height:36px;border-radius:6px;box-shadow:inset 0 -6px 0 rgba(0,0,0,.12);transition:background .6s ${ease}}
  .a-slot{left:16px;right:16px;height:10px;border-radius:5px;background:rgba(255,255,255,.4)}
  .a-slot div{inset:0;border-radius:5px}
  .a-cob{left:6px;bottom:8px;width:208px;height:136px;z-index:5;transition:opacity .4s ${ease}}
  .a-cob svg{left:0;top:0;overflow:visible}
  .a-jato{left:106px;width:8px;border-radius:4px;z-index:6;transform-origin:top}
  .a-apl{width:118px;height:48px;z-index:8;transform-origin:0 50%;opacity:0;filter:drop-shadow(0 4px 4px rgba(0,0,0,.25))}
  .a-topo{left:30px;width:160px;height:92px;z-index:7;overflow:visible;filter:drop-shadow(0 3px 2px rgba(0,0,0,.28))}
  .a-vela{left:34px;width:8px;height:32px;z-index:7;border-radius:2px;background:repeating-linear-gradient(45deg,#fff 0 4px,var(--cta) 4px 8px)}
  .a-vela::after{content:"";position:absolute;top:-14px;left:-1px;width:10px;height:14px;border-radius:50%;background:radial-gradient(circle at 50% 70%,#FFE27A,#FF9A3C 60%,transparent 72%);animation:chama .6s ease-in-out infinite alternate}`;
  document.head.appendChild(css);

  const div = (pai, cls, style = {}) => {
    const el = document.createElement('div');
    el.className = cls; Object.assign(el.style, style);
    return pai.appendChild(el);
  };

  let st, fila = Promise.resolve();
  const enfileirar = fn => { fila = fila.then(fn).catch(console.error); };

  function montar(vis) {
    vis.innerHTML = '';
    const raiz = div(vis, 'a-bolo');
    div(raiz, 'a-prato');
    const corpo = div(raiz, 'a-corpo');
    st = {
      vis, raiz, corpo,
      massas: [10, 56, 102].map(y => div(corpo, 'a-massa', { bottom: y + 'px' })),
      slots: [46, 92].map(y => ({ el: div(corpo, 'a-slot', { bottom: y + 'px' }), y, cor: '' })),
      temMassa: false, cob: null, cobNome: '', topo: null, vela: null
    };
  }

  /* ===== Aplicador de recheio ===== */
  const aplicador = cor => `<svg width="118" height="48" viewBox="0 0 118 48">
    <path d="M0 22h24v4H0z" fill="#F4F1EE" stroke="#C9C2BC"/>
    <rect x="22" y="13" width="10" height="22" rx="3" fill="#C4161C"/>
    <rect x="31" y="15" width="54" height="18" fill="#F7F5F2" stroke="#D5CFC9"/>
    <rect x="34" y="18" width="38" height="12" rx="3" fill="${cor}" opacity=".75"/>
    <rect x="84" y="11" width="10" height="26" rx="3" fill="#D8232A"/>
    <path d="M94 21h10l4 24q-7 4-9-3l-3-14zM96 17h20v6H96z" fill="#D8232A"/>
    <circle cx="97" cy="12" r="4" fill="#EEE"/></svg>`;

  async function rechear(slot, cor) {
    const antigos = [...slot.el.children];
    if (!cor) { await Promise.all(antigos.map(a => anim(a, [{ opacity: 1 }, { opacity: 0 }], 400))); return antigos.forEach(a => a.remove()); }
    const novo = div(slot.el, '', { background: cor, clipPath: 'inset(0 100% 0 0)', boxShadow: 'inset 0 -2px 0 rgba(0,0,0,.15)' });
    const apl = div(st.raiz, 'a-apl', { left: '16px', top: (240 - slot.y - 5 - 24) + 'px' });
    apl.innerHTML = aplicador(cor);
    const pos = (x, y = 0) => `translate(${x}px,${y}px) rotate(-28deg)`;
    await anim(apl, [{ opacity: 0, transform: pos(60, -50) }, { opacity: 1, transform: pos(0) }], 500);
    await Promise.all([
      anim(apl, [{ opacity: 1, transform: pos(0) }, { opacity: 1, transform: pos(188) }], 1100),
      anim(novo, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], 1100)
    ]);
    antigos.forEach(a => a.remove());
    await anim(apl, [{ opacity: 1, transform: pos(188) }, { opacity: 0, transform: pos(220, -45) }], 400);
    apl.remove();
  }

  /* ===== Cobertura derramando ===== */
  const GOTAS = [10, 24, 8, 16, 30, 12, 20, 9, 26, 14, 22, 8, 18];
  function desenharCob(path, p, naked) {
    const L = 208, fim = naked ? 14 : 136, passo = L / GOTAS.length;
    const base = 6 + p * (fim - 6);
    // gotas aparecem no meio do derramamento; no fim a cobertura cobre tudo
    const forca = naked ? p : Math.sin(Math.PI * p) * 1.4;
    let d = `M0 14Q0 0 16 0H${L - 16}Q${L} 0 ${L} 14V${base}`;
    for (let i = GOTAS.length - 1; i >= 0; i--) {
      const x = i * passo, g = Math.min(136, base + GOTAS[i] * forca);
      d += `C${x + passo * .8} ${base} ${x + passo * .9} ${g} ${x + passo * .5} ${g}C${x + passo * .1} ${g} ${x + passo * .2} ${base} ${x} ${base}`;
    }
    path.setAttribute('d', d + 'Z');
  }

  async function cobrir(nome) {
    const antiga = st.cob;
    if (!nome) { st.cob = null; if (antiga) { await anim(antiga, [{ opacity: 1 }, { opacity: 0 }], 400); antiga.remove(); } return; }
    const cor = COR[nome], naked = nome === 'Naked cake';
    const cob = st.cob = div(st.corpo, 'a-cob');
    cob.innerHTML = `<svg width="208" height="136" viewBox="0 0 208 136"><path fill="${cor}" stroke="rgba(0,0,0,.12)"/></svg>`;
    const path = cob.querySelector('path');
    const jato = div(st.raiz, 'a-jato', { background: cor, top: '-40px', height: '136px' });
    await anim(jato, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 500);
    await new Promise(res => {
      const t0 = performance.now(), dur = ms(2200);
      const quadro = t => {
        const k = Math.min(1, Math.max(0, (t - t0) / dur));
        desenharCob(path, inOut(k), naked);
        k < 1 ? requestAnimationFrame(quadro) : res();
      };
      requestAnimationFrame(quadro);
    });
    antiga?.remove();
    await anim(jato, [{ opacity: 1 }, { opacity: 0 }], 350);
    jato.remove();
  }

  /* ===== Topo "Parabéns" ===== */
  function criarTopo() {
    const NS = 'http://www.w3.org/2000/svg', el = document.createElementNS(NS, 'svg');
    el.setAttribute('class', 'a-topo');
    el.setAttribute('viewBox', '0 0 200 115');
    el.innerHTML = `<defs><linearGradient id="ouro" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFF1A8"/><stop offset=".3" stop-color="#D4A017"/><stop offset=".55" stop-color="#FFE56B"/>
      <stop offset=".8" stop-color="#A87400"/><stop offset="1" stop-color="#F5CC3D"/></linearGradient></defs>
      <rect x="98" y="62" width="4" height="53" rx="2" fill="#fff" opacity=".85" stroke="#BBB" stroke-width=".5"/>
      <g fill="none" stroke="url(#ouro)" stroke-width="3.5" stroke-linecap="round">
        <path d="M34 78C20 92 6 70 28 66C70 58 130 88 178 62C194 52 188 38 178 44"/>
        <path d="M36 22C20 6 4 30 20 34M64 26C100 8 120 34 138 18C150 2 130 4 132 18"/></g>
      <text x="100" y="64" text-anchor="middle" textLength="176" lengthAdjust="spacingAndGlyphs"
        font-family="'Dancing Script',cursive" font-weight="700" font-size="54" fill="url(#ouro)" stroke="#8A6000" stroke-width=".6">Parabéns</text>`;
    return el;
  }

  /* Substitui o desenho original do script.js */
  desenhaBolo = function () {
    const vis = $('boloVis'); if (!vis) return;
    if (!st || st.vis !== vis) montar(vis);
    const o = k => D.bolo.find(x => x.k === k).ops, s = bolo.sel;
    vis.style.setProperty('--esc', s.tamanho !== undefined ? ESCALA[s.tamanho] : 1);

    if (s.massa !== undefined) {
      st.massas.forEach(m => m.style.background = COR[o('massa')[s.massa].n]);
      if (!st.temMassa) {
        st.temMassa = true;
        enfileirar(() => anim(st.corpo, [{ opacity: 0, transform: 'translateY(-60px)' }, { opacity: 1, transform: 'none' }], 900));
      }
    }

    // 1º recheio vai nas duas camadas; o 2º substitui a de cima
    const nomes = s.recheio.map(i => o('recheio')[i].n);
    [nomes[0], nomes[1] ?? nomes[0]].forEach((n, i) => {
      const slot = st.slots[i], cor = n ? COR[n] : '';
      if (!st.temMassa || slot.cor === cor) return;
      slot.cor = cor;
      enfileirar(async () => {
        const cob = st.cob;
        if (cob) cob.style.opacity = .15; // deixa ver o recheio
        await rechear(slot, cor);
        if (cob) cob.style.opacity = 1;
      });
    });

    const nomeCob = s.cobertura !== undefined ? o('cobertura')[s.cobertura].n : '';
    if (nomeCob !== st.cobNome) { st.cobNome = nomeCob; enfileirar(() => cobrir(nomeCob)); }

    const base = !nomeCob ? 138 : 144;
    if (bolo.tema && !st.topo) {
      const topo = st.topo = st.raiz.appendChild(criarTopo());
      topo.style.opacity = 0;
      enfileirar(() => anim(topo, [{ opacity: 0, transform: 'translateY(-70px)' }, { opacity: 1, transform: 'none' }], 1000));
    } else if (!bolo.tema && st.topo) {
      const topo = st.topo; st.topo = null;
      enfileirar(async () => { await anim(topo, [{ opacity: 1 }, { opacity: 0 }], 400); topo.remove(); });
    }
    if (st.topo) st.topo.style.bottom = (base - 8) + 'px';

    if (bolo.data && !st.vela) {
      const vela = st.vela = div(st.raiz, 'a-vela');
      anim(vela, [{ opacity: 0, transform: 'translateY(-30px)' }, { opacity: 1, transform: 'none' }], 700);
    }
    if (st.vela) st.vela.style.bottom = (base - 3) + 'px';

    $('dica').textContent = s.massa === undefined ? 'Escolha a massa e veja seu bolo ganhar forma 👇'
      : bolo.tema ? '' : s.cobertura === undefined ? 'Agora os recheios e a cobertura…' : '';
  };
})();
