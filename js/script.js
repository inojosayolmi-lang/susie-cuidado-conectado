/* ==========================================================================
   Susie – Cuidado Conectado | Página inicial
   JavaScript puro, sem dependências.
   ========================================================================== */
(function () {
  'use strict';

  /* ----------------------------------------------------------------------
     ROTAS DAS PRÓXIMAS ETAPAS
     Enquanto o valor for null, a etapa ainda não existe e o botão apenas
     informa isso ao visitante. Quando a próxima página estiver pronta,
     basta trocar o valor, por exemplo:  conheca: 'conheca.html'
     ---------------------------------------------------------------------- */
  const ROTAS = {
    conheca: 'acesso.html'
  };

  const MENSAGEM_EM_PREPARACAO =
    'Esta etapa ainda está sendo preparada. Em breve você poderá conhecer a Susie por aqui.';

  /* Ano do rodapé */
  const ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();

  /* Aviso discreto (acessível: a área é anunciada por leitores de tela) */
  const aviso = document.getElementById('aviso');
  let temporizador;

  function mostrarAviso(mensagem, duracao = 5000) {
    if (!aviso) return;
    aviso.textContent = mensagem;
    aviso.classList.add('is-visivel');
    clearTimeout(temporizador);
    temporizador = setTimeout(esconderAviso, duracao);
  }

  function esconderAviso() {
    if (aviso) aviso.classList.remove('is-visivel');
  }

  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape') esconderAviso();
  });

  /* Botão "Conheça a Susie" */
  const botao = document.getElementById('botao-conheca');

  if (botao) {
    botao.addEventListener('click', function () {
      const destino = ROTAS[botao.dataset.rota];

      if (destino) {
        window.location.assign(destino);
        return;
      }
      mostrarAviso(MENSAGEM_EM_PREPARACAO);
    });
  }
})();
