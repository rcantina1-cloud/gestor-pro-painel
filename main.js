import { api } from './core/supa.js';
import { $, esc, toast } from './core/ui.js';
import * as visao from './modules/visao-geral.js';
import * as clientes from './modules/clientes.js';
import * as cobrancas from './modules/cobrancas.js';
import * as planos from './modules/planos.js';
import * as config from './modules/configuracoes.js';
const MODS = [visao, clientes, cobrancas, planos, config];
const store = { clientes: [], faturas: [], planos: [] };
const rota = () => { const [id, qs] = location.hash.slice(1).split('?'); return { id: MODS.some(m => m.id === id) ? id : 'visao', params: Object.fromEntries(new URLSearchParams(qs || '')) }; };
async function carregar() { const [c, f, p] = await Promise.all([api.clientes(), api.faturas(), api.planos()]); store.clientes = c; store.faturas = f; store.planos = p; }
const contexto = params => ({ store, params, ir: (id, p) => { location.hash = id + (p ? '?' + new URLSearchParams(p) : ''); },
  agir: async (fn, ok) => { try { const r = await fn(); if (r === false) return; if (ok) toast(ok); await carregar(); await desenhar(); } catch (e) { toast(e.message, true); } } });
async function desenhar() {
  const { id, params } = rota(), m = MODS.find(x => x.id === id), el = $('#view');
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  try { await m.render(el, contexto(params)); } catch (e) { el.innerHTML = `<div class="card"><p class="err">${esc(e.message)}</p></div>`; }
}
function login(msg) { $('#app').hidden = true; $('#login').hidden = false; $('#msg').textContent = msg || ''; }
async function entrar() {
  if (!(await api.souAdmin())) { await api.logout(); throw new Error('Esta conta não é administradora da plataforma.'); }
  const s = await api.sessao(); $('#quem').textContent = s.user.email; $('#login').hidden = true; $('#app').hidden = false;
  $('#nav').innerHTML = MODS.map(m => `<button type="button" data-id="${m.id}">${esc(m.titulo)}</button>`).join('');
  $('#nav').onclick = e => { const b = e.target.closest('[data-id]'); if (b) location.hash = b.dataset.id; };
  try { await carregar(); } catch (e) { toast(e.message, true); }
  await desenhar();
}
$('#lf').onsubmit = async e => { e.preventDefault(); const b = $('#go'); b.disabled = true; $('#msg').textContent = '';
  try { await api.login($('#em').value.trim(), $('#se').value); await entrar(); } catch (err) { $('#msg').textContent = err.message; } b.disabled = false; };
$('#sair').onclick = async () => { await api.logout(); location.hash = ''; login(); };
window.addEventListener('hashchange', () => { if (!$('#app').hidden) desenhar(); });
(async () => { if (await api.sessao()) { try { await entrar(); } catch (e) { login(e.message); } } else login(); })();
