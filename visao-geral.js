import { esc, brl, dt, tag } from '../core/ui.js';
import { classe, ROTULO, vencendo, pendente } from '../core/regras.js';
export const id = 'visao', titulo = 'Visão geral';
export async function render(el, { store, ir }) {
  const cs = store.clientes, cont = k => cs.filter(c => classe(c) === k).length, venc = cs.filter(c => vencendo(c)), abertas = store.faturas.filter(pendente);
  const prevista = cs.filter(c => classe(c) === 'ativo').reduce((s, c) => s + (c.plano_preco_centavos || 0), 0);
  const K = [['Clientes', cs.length, 'todos'], ['Em teste', cont('teste'), 'teste'], ['Ativos', cont('ativo'), 'ativo'], ['Vencendo em 7 dias', venc.length, 'vencendo'], ['Vencidos', cont('vencido'), 'vencido'], ['Bloqueados', cont('bloqueado'), 'bloqueado']];
  const linha = c => `<div class="item"><div class="top"><div><strong>${esc(c.empresa_nome)}</strong><p>${esc(c.email_dono)} · ${esc(c.plano_nome || 'sem plano')}</p></div>${tag(ROTULO[classe(c)], classe(c))}</div><p>${c.fim_acesso ? 'Acesso até ' + dt(c.fim_acesso) + (c.dias_restantes != null ? ` (${c.dias_restantes} dia(s))` : '') : '—'}${c.valor_pendente > 0 ? ' · pendente ' + brl(c.valor_pendente) : ''}</p></div>`;
  el.innerHTML = `<div id="vg"><h2 style="margin:6px 0">Visão geral — Gestor Pro</h2>
    <div class="cards">${K.map(([r, n, f]) => `<button type="button" class="kpi" data-f="${f}"><b>${n}</b><span>${esc(r)}</span></button>`).join('')}</div>
    <div class="cards"><button type="button" class="kpi" data-go="cobrancas"><b>${abertas.length}</b><span>Cobranças em aberto · ${brl(abertas.reduce((s, f) => s + (f.valor_centavos || 0), 0))}</span></button>
      <div class="kpi" style="cursor:default"><b>${brl(prevista)}</b><span>Mensalidades dos clientes ativos (por mês)</span></div></div>
    <div class="grid2"><section class="card"><h2>Vencimentos nos próximos 7 dias</h2>${venc.length ? venc.sort((a, b) => a.dias_restantes - b.dias_restantes).map(linha).join('') : '<p class="empty">Nenhum vencimento próximo.</p>'}</section>
      <section class="card"><h2>Acesso vencido</h2>${cs.filter(c => classe(c) === 'vencido').length ? cs.filter(c => classe(c) === 'vencido').map(linha).join('') : '<p class="empty">Nenhum cliente vencido.</p>'}</section></div></div>`;
  el.querySelector('#vg').onclick = e => { const b = e.target.closest('[data-f],[data-go]'); if (!b) return; b.dataset.go ? ir(b.dataset.go) : ir('clientes', { f: b.dataset.f }); };
}
