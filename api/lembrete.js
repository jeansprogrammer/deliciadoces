const { sb: sbL, notificar: notificarL } = require('./_push');

module.exports = async (req, res) => {
  try {
    if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`)
      return res.status(401).json({ erro: 'Não autorizado' });

    // amanhã, no horário de Garanhuns (UTC-3)
    const amanha = new Date(Date.now() - 3 * 36e5 + 864e5).toISOString().slice(0, 10);
    const peds = await sbL('pedidos?select=id,cliente,itens&order=id.desc&limit=300');

    const lista = [];
    peds.forEach(p => (Array.isArray(p.itens) ? p.itens : []).forEach(i => {
      if (i.bolo?.data === amanha) lista.push({ hora: i.bolo.hora || '', nome: p.cliente?.nome || 'Cliente', id: p.id });
    }));
    if (!lista.length) return res.status(200).json({ enviado: false });

    lista.sort((a, b) => a.hora.localeCompare(b.hora));
    await notificarL({
      title: `🎂 ${lista.length} bolo(s) para amanhã`,
      body: lista.map(l => `${l.hora} ${l.nome} (#${l.id})`).join(' · '),
      tag: 'lembrete-bolos', url: '/painel'
    });
    res.status(200).json({ enviado: true, total: lista.length });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro no lembrete.' });
  }
};