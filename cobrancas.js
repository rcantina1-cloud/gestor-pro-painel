import { api } from '../core/supa.js';
import { esc, brl, dt, tag, confirmar, pixDialog } from '../core/ui.js';
import { pendente, statusFatura } from '../core/regras.js';
import { novaCobranca, gerarCobrancas } from '../core/acoes.js';
export const id = 'cobrancas', titulo = 'Cobranças (PIX)';
const FILTROS = [['todas', 'Todas'], ['abertas', 'Em aberto'], ['vencidas', 'Vencidas'], ['pagas', 'Pagas'], ['canceladas', 'Canceladas']];
const passa = (f, k) => k === 'todas' || (k === 'abertas' ? statusFatura(f) === 'aberta' : k === 'vencidas' ? statusFatura(f) === 'vencida' : k === 'pagas' ? f.status === 'paga' : f.status === 'cancelada');
export async function render(el, ctx) {
  const { store, agir } = ctx; let filtro = 'abertas';
  el.innerHTML = `<div class="bar"><button class="btn pri" id="nova">+ Nova cobrança</button><button class="btn ok" id="gerar">Gerar cobranças (5 dias antes)</button></div><p class="hint">Pagamento somente por PIX, direto ao recebedor. A confirmação é manual: use "Dar baixa" quando o dinheiro cair na conta.</p><div class="chips" id="chips"></div><div id="lista"></div>`;
  const desenhar = () => {
    el.querySelector('#chips').innerHTML = FILTROS.map(([k, r]) => `<button type="button" class="chip ${k === filtro ? 'on' : ''}" data-f="${k}">${esc(r)} (${store.faturas.filter(f => passa(f, k)).length})</button>`).join('');
    const vis = store.faturas.filter(f => passa(f, filtro)).sort((a, b) => String(b.vencimento).localeCompare(String(a.vencimento)));
    el.querySelector('#lista').innerHTML = vis.map(f => { const s = statusFatura(f); return `<article class="item" data-i="${esc(f.id)}"><div class="top"><div><strong>${esc(f.empresa_nome || 'Cliente')}</strong><p>${brl(f.valor_centavos)} · vence ${dt(f.vencimento)}${f.pago_em ? ' · pago em ' + dt(f.pago_em) : ''}</p></div>${tag(s, s)}</div>
      ${pendente(f) ? '<div class="acts"><button class="btn" data-a="pix">PIX</button><button class="btn ok" data-a="baixa">Dar baixa</button><button class="btn dng" data-a="cancelar">Cancelar</button></div>' : ''}</article>`; }).join('') || '<p class="empty">Nenhuma cobrança neste filtro.</p>';
  };
  desenhar();
  el.querySelector('#chips').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { filtro = b.dataset.f; desenhar(); } };
  el.querySelector('#nova').onclick = () => agir(() => novaCobranca(ctx), 'Cobrança criada');
  el.querySelector('#gerar').onclick = () => agir(() => gerarCobrancas(ctx));
  el.querySelector('#lista').onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const f = store.faturas.find(x => x.id === b.closest('[data-i]').dataset.i), a = b.dataset.a;
    agir(async () => {
      if (a === 'pix') { const i = await api.pix(f.id); if (i.erro) throw new Error(i.erro); await pixDialog(i, f.empresa_nome); return false; }
      if (a === 'baixa') { if (!(await confirmar('Dar baixa (PIX)', `Confirmar o recebimento de ${brl(f.valor_centavos)} por PIX de "${f.empresa_nome}"? O período de acesso do Gestor Pro será renovado.`, { ok: 'Confirmar recebimento' }))) return false; await api.baixa(f.id); return true; }
      if (a === 'cancelar') { if (!(await confirmar('Cancelar cobrança', `Cancelar a cobrança de ${brl(f.valor_centavos)} de "${f.empresa_nome}"?`, { ok: 'Cancelar cobrança', perigo: true }))) return false; await api.cancelarFatura(f.id); return true; }
    }, a === 'baixa' ? 'Pagamento registrado e acesso renovado' : 'Cobrança cancelada');
  };
}
