import { api } from '../core/supa.js';
import { esc, brl, tag, form } from '../core/ui.js';
export const id = 'planos', titulo = 'Planos';
const INTERVALOS = [['mensal', 'Mensal'], ['trimestral', 'Trimestral'], ['semestral', 'Semestral'], ['anual', 'Anual']];
export async function render(el, ctx) {
  const { store, agir } = ctx;
  el.innerHTML = `<div class="bar"><button class="btn pri" id="novo">+ Novo plano</button></div><p class="hint">Planos exclusivos do Gestor Pro. Mudar o preço não altera cobranças já criadas.</p><div id="lista"></div>`;
  el.querySelector('#lista').innerHTML = store.planos.map(p => `<article class="item" data-p="${esc(p.id)}"><div class="top"><div><strong>${esc(p.nome)}</strong><p>${esc(p.codigo)} · ${brl(p.preco_centavos)} / ${esc(p.intervalo)}${p.limites?.max_usuarios ? ' · até ' + p.limites.max_usuarios + ' usuários' : ''}${p.descricao ? ' · ' + esc(p.descricao) : ''}</p><p>${store.clientes.filter(c => c.plano_id === p.id).length} cliente(s) neste plano</p></div>${p.ativo ? tag('ativo', 'ativo') : tag('inativo', 'cancelada')}</div><div class="acts"><button class="btn" data-a="editar">Editar</button></div></article>`).join('') || '<p class="empty">Nenhum plano do Gestor Pro.</p>';
  const campos = novo => [{ k: 'nome', label: 'Nome', req: true }, { k: 'codigo', label: 'Código (letras minúsculas, números e hífen)', req: true, ro: !novo }, { k: 'descricao', label: 'Descrição (opcional)' },
    { k: 'intervalo', label: 'Cobrança', type: 'select', opts: INTERVALOS }, { k: 'preco', label: 'Preço (R$)', type: 'number', req: true }, { k: 'ativo', label: 'Disponível para novos clientes', type: 'select', opts: [['true', 'Sim'], ['false', 'Não']] }];
  const salvar = (r, v) => api.salvarPlano({ id: r?.id, codigo: v.codigo, nome: v.nome, descricao: v.descricao, intervalo: v.intervalo, preco_centavos: Math.round(v.preco * 100), ativo: v.ativo === 'true' });
  el.querySelector('#novo').onclick = () => agir(async () => { const v = await form('Novo plano do Gestor Pro', campos(true), { intervalo: 'mensal', ativo: 'true' }, { texto: 'O limite de usuários do plano é definido no banco; planos novos usam o limite padrão.' }); if (!v) return false; if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.codigo)) throw new Error('Código inválido: use só letras minúsculas, números e hífen entre palavras (ex.: plus ou plano-gold).'); await salvar(null, v); return true; }, 'Plano criado');
  el.querySelector('#lista').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const p = store.planos.find(x => x.id === b.closest('[data-p]').dataset.p);
    agir(async () => { const v = await form(`Editar plano — ${p.nome}`, campos(false), { ...p, preco: p.preco_centavos / 100, ativo: String(p.ativo) }); if (!v) return false; await salvar(p, { ...v, codigo: p.codigo }); return true; }, 'Plano atualizado'); };
}
