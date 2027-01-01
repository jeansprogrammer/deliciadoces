const SB_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const KEY = (process.env.SUPABASE_SERVICE_KEY || '').trim().replace(/^["']|["']$/g, '');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const t = String(req.query.t || '');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t))
    return res.status(404).json({ erro: 'Não encontrado' });
  try {
    const headers = { apikey: KEY };
    if (KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${KEY}`;
    const r = await fetch(`${SB_URL}/rest/v1/pedidos?token=eq.${t}&select=id,status,cliente,itens,entrega,pagamento,troco,subtotal_cents,taxa_cents,total_cents`, { headers });
    if (!r.ok) throw new Error(await r.text());
    const [p] = await r.json();
    if (!p) return res.status(404).json({ erro: 'Não encontrado' });
    const { cliente, itens, ...resto } = p; // não expõe nome, telefone nem endereço completo
    res.status(200).json({
      ...resto,
      local: p.entrega === 'entrega' ? cliente?.bairro || '' : 'Rua do Livramento, 55, Boa Vista, Garanhuns - PE',
      itens: itens.map(({ nome, qtd, unit, det }) => ({ nome, qtd, unit, det: (det || []).map(d => d.replace(/📷 https?:\/\/\S+ · /, '')) }))
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro no servidor' });
  }
};