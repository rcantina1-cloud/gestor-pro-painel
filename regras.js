// Regras de situação e de cobrança do Gestor Pro (só calcula; não acessa o banco).
import { dataSP, hojeSP } from './ui.js';
// Situação do contrato do Gestor Pro: teste | ativo | vencido | bloqueado
export const classe = c => {
  if (['bloqueada', 'cancelada'].includes(c.status) || ['suspensa', 'cancelada'].includes(c.empresa_status)) return 'bloqueado';
  if (c.acesso_ativo) return c.situacao === 'teste' ? 'teste' : 'ativo';
  return 'vencido';
};
export const ROTULO = { teste: 'Em teste', ativo: 'Ativo', vencido: 'Vencido', bloqueado: 'Bloqueado' };
export const vencendo = (c, dias = 7) => !!c.acesso_ativo && c.dias_restantes != null && c.dias_restantes <= dias;
export const pendente = f => ['aberta', 'vencida'].includes(f.status);
// "aberta" com vencimento no passado aparece como vencida (o banco só marca depois da rotina diária)
export const statusFatura = f => (f.status === 'aberta' && f.vencimento && f.vencimento < hojeSP() ? 'vencida' : f.status);
// Clientes que precisam de cobrança: vencem em até N dias (ou já venceram), têm plano com preço e NÃO têm cobrança em aberto
export function candidatosCobranca(clientes, faturas, antecedencia = 5) {
  const abertas = new Set(faturas.filter(pendente).map(f => f.empresa_id));
  return clientes.filter(c => c.empresa_status === 'ativa' && ['teste', 'ativa', 'inadimplente', 'expirada'].includes(c.status) && c.plano_id && c.plano_preco_centavos > 0
    && c.fim_acesso && c.dias_restantes != null && c.dias_restantes <= antecedencia && !abertas.has(c.empresa_id))
    .map(c => ({ ...c, vencimento_cobranca: [dataSP(c.fim_acesso), hojeSP()].sort().pop() }));
}
