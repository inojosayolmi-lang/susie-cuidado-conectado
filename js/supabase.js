(function () {
  "use strict";

  const config = window.SUSIE_CONFIG;

  if (!config?.SUPABASE_URL || !config?.SUPABASE_PUBLISHABLE_KEY) {
    console.error("Configuração do Supabase não encontrada.");
    return;
  }

  if (!window.supabase?.createClient) {
    console.error("Biblioteca do Supabase não carregada.");
    return;
  }

  window.supabaseClient = window.supabase.createClient(
    config.SUPABASE_URL,
    config.SUPABASE_PUBLISHABLE_KEY
  );

  window.susieAuthReady = (async function () {
    const { data, error } =
      await window.supabaseClient.auth.getSession();

    if (error) throw error;

    if (data.session) {
      return data.session;
    }

    const { data: novaSessao, error: erroLogin } =
      await window.supabaseClient.auth.signInAnonymously();

    if (erroLogin) throw erroLogin;

    return novaSessao.session;
  })();
})();