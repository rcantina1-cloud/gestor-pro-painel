// Componentes de tela: formatação, avisos, diálogos e PIX (QR + copia e cola).
import { qrSvg } from './qr.js';
export const $ = (s, r = document) => r.querySelector(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const brl = c => (Number(c || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const dt = s => (s ? new Date(s).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—');
export const dataSP = s => new Date(s).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });   // AAAA-MM-DD no horário de Brasília
export const hojeSP = () => dataSP(Date.now());
export const tag = (rotulo, classe) => `<span class="tag t-${esc(classe)}">${esc(rotulo)}</span>`;

let tt; export function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.className = bad ? 'bad' : ''; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, bad ? 6000 : 3000); }


// Formulário em diálogo. campos: { k, label, type, opts:[[valor,rótulo]], req, hint, ro, onChange(valor, set) } → objeto com os valores, ou null se cancelado.
export function form(titulo, campos, valores = {}, { ok = 'Salvar', texto = '' } = {}) {
  return new Promise(resolve => {
    const d = document.createElement('dialog');
    const campo = c => { const v = valores[c.k] ?? ''; const base = `id="f_${c.k}" name="${c.k}" ${c.req ? 'required' : ''} ${c.ro ? 'readonly' : ''}`;
      const ctl = c.type === 'select' ? `<select ${base}>${c.opts.map(([o, r]) => `<option value="${esc(o)}" ${String(o) === String(v) ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>`
        : c.type === 'textarea' ? `<textarea ${base} rows="3">${esc(v)}</textarea>` : `<input ${base} type="${c.type || 'text'}" ${c.type === 'number' ? 'step="any"' : ''} value="${esc(v)}">`;
      return `<label for="f_${c.k}">${esc(c.label)}${c.req ? ' *' : ''}</label>${ctl}${c.hint ? `<p class="hint">${esc(c.hint)}</p>` : ''}`; };
    d.innerHTML = `<form method="dialog"><h3>${esc(titulo)}</h3>${texto ? `<p class="hint">${esc(texto)}</p>` : ''}${campos.map(campo).join('')}<div class="row"><button class="btn" value="x" formnovalidate>Cancelar</button><button class="btn pri" value="ok">${esc(ok)}</button></div></form>`;
    document.body.append(d); d.showModal();
    const set = (k, v) => { const el = d.querySelector(`[name="${k}"]`); if (el) el.value = v ?? ''; };
    campos.forEach(c => { if (c.onChange) d.querySelector(`[name="${c.k}"]`).addEventListener('change', e => c.onChange(e.target.value, set)); });
    d.onclose = () => { let out = null; if (d.returnValue === 'ok') { out = {}; for (const c of campos) { const el = d.querySelector(`[name="${c.k}"]`); let v = el.value.trim(); out[c.k] = v === '' ? null : c.type === 'number' ? Number(v) : v; } } d.remove(); resolve(out); };
  });
}
export function confirmar(titulo, texto, { ok = 'Confirmar', perigo = false } = {}) {
  return new Promise(resolve => { const d = document.createElement('dialog'); d.innerHTML = `<form method="dialog"><h3>${esc(titulo)}</h3><p>${esc(texto)}</p><div class="row"><button class="btn" value="x">Cancelar</button><button class="btn ${perigo ? 'dng' : 'pri'}" value="ok">${esc(ok)}</button></div></form>`;
    document.body.append(d); d.showModal(); d.onclose = () => { const r = d.returnValue === 'ok'; d.remove(); resolve(r); }; });
}
const copiar = async t => { try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch { toast('Não foi possível copiar; selecione o texto.', true); } };
const zap = t => window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
// Texto pronto para copiar / enviar por WhatsApp
export function aviso(titulo, texto) {
  return new Promise(resolve => { const d = document.createElement('dialog'); d.innerHTML = `<form method="dialog"><h3>${esc(titulo)}</h3><textarea readonly rows="9">${esc(texto)}</textarea><div class="row"><button class="btn" type="button" id="cp">Copiar</button><button class="btn ok" type="button" id="wa">WhatsApp</button><button class="btn pri" value="x">Fechar</button></div></form>`;
    document.body.append(d); d.showModal(); d.querySelector('#cp').onclick = () => copiar(texto); d.querySelector('#wa').onclick = () => zap(texto); d.onclose = () => { d.remove(); resolve(); }; });
}
// PIX da cobrança: QR Code + copia e cola (chave do próprio recebedor, sem intermediário)
export function pixDialog(info, quem) {
  return new Promise(resolve => { const d = document.createElement('dialog');
    const msg = `Olá! Segue o PIX da sua mensalidade do Gestor Pro: ${brl(info.valor_centavos)}, vencimento ${dt(info.vencimento)}.\n\nPIX copia e cola:\n${info.copia_cola}`;
    d.innerHTML = `<form method="dialog"><h3>PIX — ${esc(quem || '')}</h3><p class="pixval"><b>${brl(info.valor_centavos)}</b> · vence ${esc(dt(info.vencimento))}<br><small>Recebedor: ${esc(info.beneficiario)}</small></p><div class="qrbox">${qrSvg(info.copia_cola)}</div><textarea readonly rows="4">${esc(info.copia_cola)}</textarea>${info.instrucoes ? `<p class="hint">${esc(info.instrucoes)}</p>` : ''}<div class="row"><button class="btn" type="button" id="cp">Copiar código</button><button class="btn ok" type="button" id="wa">WhatsApp</button><button class="btn pri" value="x">Fechar</button></div></form>`;
    document.body.append(d); d.showModal(); d.querySelector('#cp').onclick = () => copiar(info.copia_cola); d.querySelector('#wa').onclick = () => zap(msg); d.onclose = () => { d.remove(); resolve(); }; });
}
