// Acesso ao Supabase do Gestor Pro. Só usa funções administrativas que JÁ existem no banco e SEMPRE filtra pelo sistema "gestorpro":
// os dados do Cantina Pro nunca são exibidos nem alterados por este painel.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_KEY, SISTEMA, FUNCAO_REDEFINIR_SENHA } from '../config.js';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'gestorpro-painel-auth' } });
const traduz = m => /Invalid login credentials/i.test(m) ? 'E-mail ou senha incorretos.' : /Email not confirmed/i.test(m) ? 'E-mail ainda não confirmado.' : /Acesso negado|not.*admin/i.test(m) ? 'Esta conta não é administradora da plataforma.' : m;
export const rpc = async (nome, args) => { const { data, error } = await sb.rpc(nome, args); if (error) throw new Error(traduz(error.message)); return data; };
const edge = async (nome, body) => {
  const { data, error } = await sb.functions.invoke(nome, { body });
  if (error) { let m = error.message; try { m = (await error.context.json()).erro || m; } catch { /* mantém */ } throw new Error(/not found|404|Failed to send/i.test(m) ? `A função "${nome}" não está disponível no Supabase.` : m); }
  if (data?.erro) throw new Error(data.erro); return data;
};
const arr = v => (Array.isArray(v) ? v : []);

export const api = {
  login: async (email, senha) => { const { error } = await sb.auth.signInWithPassword({ email, password: senha }); if (error) throw new Error(traduz(error.message)); },
  logout: () => sb.auth.signOut(),
  sessao: async () => (await sb.auth.getSession()).data.session,
  souAdmin: () => rpc('admin_sou_admin').then(v => v === true).catch(() => false),

  // ---- leitura (filtrada: só Gestor Pro) ----
  async clientes() {
    const [k, l] = await Promise.all([rpc('admin_listar_contratos'), rpc('admin_listar_lojistas')]);
    const mapa = new Map(arr(l).map(x => [x.empresa_id, x]));
    return arr(k).filter(c => c.sistema === SISTEMA).map(c => { const x = mapa.get(c.empresa_id) || {}; return { ...c, email_dono: x.email_dono || '', documento: x.documento || '', criado_em: x.created_at || null }; });
  },
  planos: async () => arr(await rpc('admin_listar_planos')).filter(p => p.sistema === SISTEMA),
  faturas: async () => arr(await rpc('admin_listar_todas_faturas')).filter(f => f.sistema === SISTEMA),

  // ---- clientes e acessos (sempre com p_sistema = gestorpro) ----
  criarCliente: o => edge('admin-cliente', { acao: 'criar', email: o.email, senha: o.senha, nome: o.nome, documento: o.documento || null, plano_id: o.plano_id || null, dias_teste: o.dias_teste ?? 7 }),
  definirAcesso: (empresa, acao, dias, motivo) => rpc('admin_definir_acesso_contrato', { p_empresa: empresa, p_sistema: SISTEMA, p_acao: acao, p_dias: dias, p_motivo: motivo || null }),
  definirPlano: (empresa, plano) => rpc('admin_definir_plano_contrato', { p_empresa: empresa, p_sistema: SISTEMA, p_plano: plano }),
  // redefinir senha: chama SEMPRE com acao explícita (sem ela a função criaria uma loja do Cantina Pro)
  redefinirSenha: (empresa, senha) => edge(FUNCAO_REDEFINIR_SENHA, { acao: 'redefinir_senha', empresa_id: empresa, senha }),

  // ---- planos ----
  async salvarPlano(o) {
    const r = await rpc('admin_salvar_plano', { p_id: o.id || null, p_codigo: o.codigo, p_nome: o.nome, p_descricao: o.descricao || null, p_intervalo: o.intervalo, p_preco_centavos: o.preco_centavos, p_ativo: o.ativo });
    await rpc('admin_definir_plano_sistema', { p_plano: r?.id || o.id, p_sistema: SISTEMA }); return r;
  },

  // ---- cobranças por PIX (manuais) ----
  criarFatura: o => rpc('admin_criar_fatura_contrato', { p_empresa: o.empresa_id, p_sistema: SISTEMA, p_valor_centavos: o.valor_centavos, p_vencimento: o.vencimento, p_plano: null }),
  baixa: id => rpc('admin_baixa_fatura', { p_fatura: id, p_metodo: 'pix' }),
  cancelarFatura: id => rpc('admin_cancelar_fatura', { p_fatura: id }),
  pix: id => rpc('fatura_pix', { p_fatura: id }),
  lerPix: () => rpc('admin_ler_config_pix'),
  salvarPix: o => rpc('admin_salvar_config_pix', { p_tipo: o.tipo_chave, p_chave: o.chave_pix, p_nome: o.nome_recebedor, p_cidade: o.cidade, p_instrucoes: o.instrucoes || null }),
};
