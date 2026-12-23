(() => {
  const suporta = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let sbc = null, cb = null, ctx = null, btn = null;

  const b64 = s => {
    const r = (s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/');
    return Uint8Array.from(atob(r), c => c.charCodeAt(0));
  };
  const token = async () => (await sbc.auth.getSession()).data.session?.access_token;

  /* som: o navegador só libera depois do 1º toque na página */
  const destrava = () => { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch (_) {} };
  addEventListener('pointerdown', destrava, { once: true });
  function bipe() {
    if (!ctx) return;
    [0, .25, .5].forEach(t => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      const a = ctx.currentTime + t;
      g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(.4, a + .02); g.gain.exponentialRampToValueAtTime(.0001, a + .2);
      o.start(a); o.stop(a + .22);
    });
  }

  function banner(p) {
    const total = ((p.total_cents || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    const el = document.createElement('div');
    el.setAttribute('role', 'alert');
    el.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:9999;max-width:92vw;background:#d6336c;color:#fff;padding:14px 18px;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);font:600 15px system-ui,sans-serif;cursor:pointer;text-align:center';
    el.textContent = `🧁 Novo pedido #${p.id} · ${p.cliente?.nome || 'Cliente'} · ${total}`;
    el.onclick = () => el.remove();
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 15000);
    bipe();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    try { cb && cb(p); } catch (_) {}
  }

  function botao(txt, fn) {
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:9998;background:#fff;color:#d6336c;border:2px solid #d6336c;border-radius:999px;padding:10px 16px;font:600 14px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.2);max-width:80vw';
      document.body.appendChild(btn);
    }
    btn.textContent = txt; btn.onclick = fn; btn.hidden = false;
  }

  async function enviar(sub) {
    const t = await token();
    if (!t) throw new Error('sessão expirada, saia e entre de novo');
    const j = sub.toJSON();
    const r = await fetch('/api/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
      body: JSON.stringify({ endpoint: j.endpoint, keys: j.keys })
    });
    if (!r.ok) {
      let m = ''; try { m = (await r.json()).erro || ''; } catch (_) {}
      throw new Error(`API ${r.status}${m ? ': ' + m : ''}`);
    }
    return true;
  }

  async function chavePublica() {
    const r = await fetch('/api/push');
    if (!r.ok) throw new Error(`GET /api/push deu ${r.status}`);
    const { key } = await r.json();
    if (!key) throw new Error('chave VAPID_PUBLIC não configurada');
    return key;
  }

  async function ativar() {
    destrava();
    try {
      if (await Notification.requestPermission() !== 'granted') return botao('🔕 Avisos bloqueados (libere nas configurações)', null);
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const key = await chavePublica();
      const sub = (await reg.pushManager.getSubscription()) ||
        await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
      await enviar(sub);
      btn.hidden = true;
      try {
        await reg.showNotification('Avisos ativados ✅', { body: 'Você será avisada a cada novo pedido.', icon: '/public/logo-circular.png' });
      } catch (_) {} // o cadastro já deu certo; a notificação de teste é só um extra
    } catch (e) {
      console.error(e);
      botao(`⚠️ ${e.message || 'Erro'} · Toque para tentar de novo`, ativar);
    }
  }

  async function preparar() {
    if (!suporta) {
      if (ios && !instalado) botao('📲 iPhone: Compartilhar › Adicionar à Tela de Início, e abra pelo ícone', null);
      return;
    }
    if (Notification.permission === 'denied') return botao('🔕 Avisos bloqueados (libere nas configurações)', null);
    if (Notification.permission === 'granted') {
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) { enviar(sub).catch(e => console.error(e)); return; } // reaproveita e mantém cadastrado
    }
    botao('🔔 Ativar avisos', ativar);
  }

  /* chame uma vez, logo depois do login: Notif.iniciar(sb) */
  window.Notif = {
    iniciar(client, opts = {}) {
      if (sbc) return;
      sbc = client; cb = opts.aoChegar;
      sbc.channel('pedidos-novos')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pedidos' }, p => banner(p.new))
        .subscribe();
      preparar().catch(console.error);
    }
  };
})();
