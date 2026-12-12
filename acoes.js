// Ações usadas em mais de uma tela.
import { api } from './supa.js';
import { form, confirmar, toast, brl, dt, hojeSP } from './ui.js';
import { candidatosCobranca } from './regras.js';
export async function novaCobranca({ store }, empresaId) {
  if (!store.clientes.length) throw new Error('Cadastre um cliente antes de criar uma cobrança.');
  const por = id => store.clientes.find(c => c.empresa_id === id), ini = por(empresaId) || store.clientes[0];
  const v = await form('Nova cobrança (PIX)', [
    { k: 'empresa_id', label: 'Cliente', type: 'select', req: true, opts: store.clientes.map(c => [c.empresa_id, c.empresa_nome]), onChange: (val, set) => { const c = por(val); if (c?.plano_preco_centavos) set('valor', (c.plano_preco_centavos / 100).toFixed(2)); } },
    { k: 'valor', label: 'Valor (R$)', type: 'number', req: true }, { k: 'vencimento', label: 'Vencimento', type: 'date', req: true }],
    { empresa_id: ini.empresa_id, valor: ini.plano_preco_centavos ? (ini.plano_preco_centavos / 100).toFixed(2) : '', vencimento: hojeSP() }, { ok: 'Criar cobrança' });
  if (!v) return false;
  await api.criarFatura({ empresa_id: v.empresa_id, valor_centavos: Math.round(v.valor * 100), vencimento: v.vencimento }); return true;
}
// Gera as cobranças dos clientes do Gestor Pro que vencem em até 5 dias (só do Gestor Pro; usa a função de criar cobrança por contrato)
export async function gerarCobrancas({ store }) {
  const cand = candidatosCobranca(store.clientes, store.faturas, 5);
  if (!cand.length) { toast('Nenhum cliente vence nos próximos 5 dias sem cobrança em aberto.'); return false; }
  if (!(await confirmar('Gerar cobranças', `Serão criadas ${cand.length} cobrança(s) do Gestor Pro: ` + cand.map(c => `${c.empresa_nome} — ${brl(c.plano_preco_centavos)}, vence ${dt(c.vencimento_cobranca)}`).join(' · '), { ok: 'Gerar cobranças' }))) return false;
  let n = 0; const falhas = [];
  for (const c of cand) { try { await api.criarFatura({ empresa_id: c.empresa_id, valor_centavos: c.plano_preco_centavos, vencimento: c.vencimento_cobranca }); n++; } catch (e) { falhas.push(`${c.empresa_nome}: ${e.message}`); } }
  if (falhas.length) throw new Error(`${n} criada(s); falhas: ${falhas.join(' | ')}`);
  toast(`${n} cobrança(s) gerada(s)`); return true;
}
