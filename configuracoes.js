import { api } from '../core/supa.js';
import { esc, form, toast } from '../core/ui.js';
import { GESTOR_URL } from '../config.js';
export const id = 'config', titulo = 'Configurações';
export async function render(el, { agir }) {
  const s = await api.sessao(); let c = null, erro = '';
  try { c = await api.lerPix(); } catch (e) { erro = e.message; }
  const mask = k => (k ? '••••' + String(k).slice(-4) : '');
  el.innerHTML = `<section class="card"><h2>Cobrança por PIX</h2>${erro ? `<p class="err">${esc(erro)}</p>` : c?.configurado ? `<p>Chave <b>${esc(c.tipo_chave)}</b> ${esc(mask(c.chave_pix))} · recebedor <b>${esc(c.nome_recebedor)}</b> · ${esc(c.cidade)}</p>` : '<p><b>Nenhuma chave PIX cadastrada.</b> Sem chave, as cobranças não mostram o PIX para o cliente.</p>'}
    <p class="hint">Atenção: hoje a chave PIX é <b>uma só para a plataforma</b> (a mesma configuração vale para os outros produtos que usam este banco). Alterar aqui muda o recebedor em todos.</p><button class="btn pri" id="pixcfg">${c?.configurado ? 'Alterar chave PIX' : 'Cadastrar chave PIX'}</button></section>
    <section class="card"><h2>Conta e integração</h2><p>Administrador conectado: <b>${esc(s?.user?.email || '')}</b></p><p>Gestor Pro PDV: ${GESTOR_URL ? `<b>${esc(GESTOR_URL)}</b>` : '<b>endereço não configurado</b> (edite GESTOR_URL em src/config.js)'}</p><p>Este painel administra apenas clientes, planos e cobranças do <b>Gestor Pro</b>.</p></section>`;
  el.querySelector('#pixcfg').onclick = () => agir(async () => {
    const v = await form('Chave PIX para receber as mensalidades', [{ k: 'tipo_chave', label: 'Tipo da chave', type: 'select', opts: [['cpf', 'CPF'], ['cnpj', 'CNPJ'], ['email', 'E-mail'], ['telefone', 'Telefone'], ['aleatoria', 'Chave aleatória']] },
      { k: 'chave_pix', label: 'Chave PIX', req: true }, { k: 'nome_recebedor', label: 'Nome do recebedor (até 25 letras, como no banco)', req: true }, { k: 'cidade', label: 'Cidade do recebedor', req: true }, { k: 'instrucoes', label: 'Instruções ao cliente (opcional)' }],
      c?.configurado ? { ...c } : { tipo_chave: 'cpf' }); if (!v) return false; await api.salvarPix(v); return true; }, 'Chave PIX salva');
}
