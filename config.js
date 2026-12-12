// Gestor Pro — Painel Administrativo. Usa o MESMO projeto Supabase do Gestor Pro PDV (não cria outro) e só a chave pública (publishable).
// Toda a segurança está nas funções do banco: só quem é administrador da plataforma consegue usar este painel.
export const SUPABASE_URL = 'https://nopxuyscsiqmtnnexttw.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_ldAxzoQ6fPDs1pgBqfgiLQ_DAoecerD';
export const SISTEMA = 'gestorpro';            // este painel só enxerga e administra o GESTOR PRO
// Endereço do Gestor Pro PDV, sem barra no final (ex.: https://gestor-pro.pages.dev). Aparece em "Ver acesso". Vazio = o painel avisa que falta configurar.
export const GESTOR_URL = '';
// Função (Edge Function) usada só para redefinir a senha de um cliente. Sempre chamada com acao: 'redefinir_senha'.
export const FUNCAO_REDEFINIR_SENHA = 'admin-lojista';
