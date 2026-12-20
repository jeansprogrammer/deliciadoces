(() => {
  const $ = id => document.getElementById(id);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== 1. Chips lado a lado (inclusive no celular) ===== */
  const st = document.createElement('style');
  st.textContent = `
    .hero .info{display:flex;flex-wrap:nowrap;gap:8px}
    .hero .info .chip{white-space:nowrap}
    @media(max-width:480px){
      .hero .info{gap:6px}
      .hero .info .chip{flex:1 1 0;min-width:0;justify-content:center;text-align:center;padding:6px 8px;font-size:.75rem}
    }`;
  document.head.appendChild(st);

  /* ===== 2. Animação "esticar e soltar" nos carrosséis ===== */
  const ease = {
    inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    out: t => 1 - Math.pow(1 - t, 3)
  };
  const tween = (dur, fn, easing) => new Promise(res => {
    const t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / dur);
      fn(easing(k));
      k < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function peek(el) {
    const items = [...el.children].filter(c => !c.classList.contains('skel'));
    if (items.length < 2) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 4) return;

    // quanto rolar para o 2º item ficar 100% visível
    const rEl = el.getBoundingClientRect(), r2 = items[1].getBoundingClientRect();
    let alvo = el.scrollLeft + (r2.right - rEl.right) + 16;
    if (alvo < 40) alvo = 40;
    alvo = Math.min(alvo, max);

    let cancelado = false;
    const parar = () => { cancelado = true; };
    ['pointerdown', 'wheel', 'touchstart'].forEach(ev => el.addEventListener(ev, parar, { once: true, passive: true }));

    const snap = el.style.scrollSnapType, beh = el.style.scrollBehavior;
    el.style.scrollSnapType = 'none'; el.style.scrollBehavior = 'auto';

    // 1) arrasta devagar até o 2º produto
    await tween(900, v => { if (!cancelado) el.scrollLeft = alvo * v; }, ease.inOut);
    if (!cancelado) {
      // 2) estica (os cards ficam "puxados" no fim)
      items.forEach(i => { i.style.transition = 'transform .25s ease-out'; i.style.transform = 'translateX(-14px)'; });
      await wait(450);
      // 3) solta: mola nos cards + volta ao primeiro
      items.forEach(i => { i.style.transition = 'transform .6s cubic-bezier(.34,1.56,.64,1)'; i.style.transform = ''; });
      await tween(700, v => { if (!cancelado) el.scrollLeft = alvo * (1 - v); }, ease.out);
      await wait(600);
    }
    items.forEach(i => { i.style.transition = ''; i.style.transform = ''; });
    el.style.scrollSnapType = snap; el.style.scrollBehavior = beh;
  }

  function armar(el) {
    if (!el || RM) return;
    let visivel = false, feito = false;
    const pronto = () => el.children.length > 0 && ![...el.children].some(c => c.classList.contains('skel'));
    const tentar = () => {
      if (feito || !visivel || !pronto()) return;
      feito = true; io.disconnect(); mo.disconnect();
      setTimeout(() => peek(el), 250);
    };
    const io = new IntersectionObserver(es => { visivel = es.some(e => e.isIntersecting); tentar(); }, { threshold: .5 });
    const mo = new MutationObserver(tentar);
    io.observe(el); mo.observe(el, { childList: true });
  }
  armar($('listaNatal'));
  armar($('cats'));

  /* ===== 3. Clicar na categoria -> topo da lista dela ===== */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim();
  const fixoH = el => el && ['sticky', 'fixed'].includes(getComputedStyle(el).position) ? el.offsetHeight : 0;

  function alvoDaCategoria(label) {
    const lista = $('cardapio');
    if (!lista) return null;
    if (label && !/^(todos|todas)$/.test(label)) {
      const h = [...lista.querySelectorAll('h2,h3,h4')].find(x => norm(x.textContent).includes(label));
      if (h) return h.closest('section') || h;
    }
    return lista;
  }
  function irParaLista(label) {
    const el = alvoDaCategoria(label);
    if (!el) return;
    const off = fixoH(document.querySelector('header')) + fixoH($('cats')) + 12;
    window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - off, behavior: RM ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('#cats button, #cats a, #cats .cat');
    if (!b) return;
    const label = norm(b.textContent);
    setTimeout(() => irParaLista(label), 120); // espera o script.js redesenhar a lista
  });

  /* ===== 4. Voltou do produto/carrinho -> cai direto no cardápio ===== */
  try {
    const nav = performance.getEntriesByType('navigation')[0];
    const veioDoSite = document.referrer && new URL(document.referrer).origin === location.origin &&
      /^\/(produto|bolo|carrinho)(\.html)?\/?$/.test(new URL(document.referrer).pathname);
    if (veioDoSite && !location.hash && nav && nav.type === 'navigate') {
      const ir = () => {
        const s = $('cardapio-sec');
        if (s) window.scrollTo({ top: s.getBoundingClientRect().top + scrollY - fixoH(document.querySelector('header')) - 8, behavior: 'auto' });
      };
      ir();
      addEventListener('load', ir, { once: true });
    }
  } catch (_) {}
})();
