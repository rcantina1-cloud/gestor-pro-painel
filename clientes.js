import { api } from '../core/supa.js';
import { esc, brl, dt, tag, form, confirmar, aviso } from '../core/ui.js';
import { classe, ROTULO, vencendo } from '../core/regras.js';
import { novaCobranca } from '../core/acoes.js';
import { GESTOR_URL } from '../config.js';
export const id = 'clientes', titulo = 'Clientes';
const FILTROS = [['todos', 'Todos'], ['teste', 'Em teste'], ['ativo', 'Ativos'], ['vencendo', 'Vencendo (7 dias)'], ['vencido', 'Vencidos'], ['bloqueado', 'Bloqueados']];
const ALF = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const senhaNova = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => ALF[b % ALF.length]).join('');
const gestorUrl = () => (GESTOR_URL ? GESTOR_URL.replace(/\/+$/, '') + '/' : '');
const opcPlanos = store => [['', '— sem plano —'], ...store.planos.filter(p => p.ativo).map(p => [p.id, `${p.nome} · ${brl(p.preco_centavos)}`])];
const boasVindas = (email, senha) => `Olá! Seu acesso ao GESTOR PRO foi criado.\n\n${gestorUrl() ? 'Entre por este endereço:\n' + gestorUrl() + '\n\n' : ''}E-mail: ${email}\n${senha ? 'Senha: ' + senha + '\n\n' : ''}Troque a senha no primeiro acesso.`;
const passa = (c, f) => f === 'todos' || (f === 'vencendo' ? vencendo(c) : classe(c) === f);

export async function render(el, ctx) {
  const { store, params, agir } = ctx; let filtro = params.f || 'todos', busca = '';
  el.innerHTML = `<div class="bar"><input id="busca" placeholder="Buscar por cliente, e-mail ou CPF/CNPJ"><button class="btn pri" id="novo">+ Novo cliente</button></div><div class="chips" id="chips"></div><div id="lista"></div>`;
  const desenhar = () => {
    el.querySelector('#chips').innerHTML = FILTROS.map(([k, r]) => `<button type="button" class="chip ${k === filtro ? 'on' : ''}" data-f="${k}">${esc(r)} (${store.clientes.filter(c => passa(c, k)).length})</button>`).join('');
    const q = busca.toLowerCase(), vis = store.clientes.filter(c => passa(c, filtro) && (!q || `${c.empresa_nome} ${c.email_dono} ${c.documento}`.toLowerCase().includes(q)));
    el.querySelector('#lista').innerHTML = vis.map(c => { const k = classe(c); return `<article class="item" data-e="${esc(c.empresa_id)}"><div class="top"><div><strong>${esc(c.empresa_nome)}</strong><p>${esc(c.email_dono || 'e-mail não localizado')}${c.documento ? ' · ' + esc(c.documento) : ''}</p></div>${tag(ROTULO[k], k)}${vencendo(c) && k === 'ativo' ? tag('vencendo', 'vencendo') : ''}</div>
      <p>Plano: <b>${esc(c.plano_nome || 'sem plano')}</b>${c.plano_preco_centavos ? ' · ' + brl(c.plano_preco_centavos) : ''} · Acesso até <b>${dt(c.fim_acesso)}</b>${c.dias_restantes != null ? ` (${c.dias_restantes} dia(s))` : ''}${c.valor_pendente > 0 ? ' · pendente <b>' + brl(c.valor_pendente) + '</b>' : ''}</p>
      <div class="acts"><button class="btn" data-a="ver">Ver acesso</button><button class="btn" data-a="plano">Plano</button>${c.acesso_ativo ? '<button class="btn ok" data-a="estender">Estender</button><button class="btn warn" data-a="bloquear">Bloquear</button>' : '<button class="btn ok" data-a="reativar">Reativar</button>'}<button class="btn" data-a="cobrar">Cobrar</button><button class="btn" data-a="senha">Senha</button></div></article>`; }).join('') || '<p class="empty">Nenhum cliente encontrado.</p>';
  };
  desenhar();
  el.querySelector('#busca').oninput = e => { busca = e.target.value; desenhar(); };
  el.querySelector('#chips').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { filtro = b.dataset.f; desenhar(); } };
  el.querySelector('#novo').onclick = () => agir(async () => {
    const v = await form('Novo cliente — Gestor Pro', [{ k: 'nome', label: 'Nome do cliente / empresa', req: true }, { k: 'email', label: 'E-mail de acesso (login)', type: 'email', req: true }, { k: 'senha', label: 'Senha (vazio = gerar automática; mín. 8)' },
      { k: 'documento', label: 'CPF / CNPJ' }, { k: 'plano_id', label: 'Plano', type: 'select', opts: opcPlanos(store) }, { k: 'dias_teste', label: 'Dias de teste grátis', type: 'number' }], { dias_teste: 7 }, { ok: 'Cadastrar', texto: 'Cria o login e o contrato do Gestor Pro (sem loja e sem acesso ao Cantina Pro).' });
    if (!v) return false;
    if (v.senha && v.senha.length < 8) throw new Error('A senha precisa ter no mínimo 8 caracteres.');
    const senha = v.senha || senhaNova(); await api.criarCliente({ ...v, senha });
    await aviso('Cliente cadastrado — envie estes dados', boasVindas(v.email.toLowerCase(), senha)); return true;
  }, 'Cliente cadastrado');
  el.querySelector('#lista').onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const c = store.clientes.find(x => x.empresa_id === b.closest('[data-e]').dataset.e), a = b.dataset.a;
    agir(async () => {
      if (a === 'ver') { await aviso(`Acesso de "${c.empresa_nome}"`, `Gestor Pro PDV:\n${gestorUrl() || '(endereço do Gestor Pro ainda não configurado em src/config.js)'}\n\nE-mail de login: ${c.email_dono}\nPlano: ${c.plano_nome || '—'}\nSituação: ${ROTULO[classe(c)]}\nAcesso até: ${dt(c.fim_acesso)}\n\nA senha não pode ser consultada; use "Senha" para definir uma nova.`); return false; }
      if (a === 'plano') { const v = await form(`Plano — ${c.empresa_nome}`, [{ k: 'plano_id', label: 'Plano do Gestor Pro', type: 'select', opts: opcPlanos(store).slice(1), req: true }], { plano_id: c.plano_id }); if (!v) return false; await api.definirPlano(c.empresa_id, v.plano_id); return true; }
      if (a === 'estender' || a === 'reativar') { const v = await form(a === 'estender' ? 'Estender acesso' : 'Reativar acesso', [{ k: 'dias', label: 'Dias de acesso a partir de hoje', type: 'number', req: true }, { k: 'motivo', label: 'Motivo (opcional)' }], { dias: 30 }, { texto: 'Concede acesso pago pelo período informado, sem gerar cobrança. Afeta só o Gestor Pro deste cliente.' }); if (!v || !(v.dias > 0)) return false; await api.definirAcesso(c.empresa_id, a === 'estender' ? 'liberar' : 'reativar', Math.round(v.dias), v.motivo); return true; }
      if (a === 'bloquear') { const v = await form('Bloquear acesso ao Gestor Pro', [{ k: 'motivo', label: 'Motivo (opcional)' }], {}, { ok: 'Bloquear', texto: `O cliente "${c.empresa_nome}" perde o acesso ao Gestor Pro. O Cantina Pro não é afetado.` }); if (!v) return false; await api.definirAcesso(c.empresa_id, 'bloquear', 0, v.motivo); return true; }
      if (a === 'cobrar') return novaCobranca(ctx, c.empresa_id);
      if (a === 'senha') { const v = await form(`Redefinir senha — ${c.empresa_nome}`, [{ k: 'senha', label: 'Nova senha (vazio = gerar automática; mín. 8)' }], {}, { ok: 'Redefinir' }); if (!v) return false; if (v.senha && v.senha.length < 8) throw new Error('A senha precisa ter no mínimo 8 caracteres.'); const senha = v.senha || senhaNova(); await api.redefinirSenha(c.empresa_id, senha); await aviso('Senha redefinida — envie ao cliente', boasVindas(c.email_dono, senha)); return false; }
    }, a === 'plano' ? 'Plano atualizado' : a === 'bloquear' ? 'Acesso bloqueado' : a === 'cobrar' ? 'Cobrança criada' : 'Acesso atualizado');
  };
}
