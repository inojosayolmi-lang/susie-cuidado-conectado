/* ==========================================================================
   Susie – Cuidado Conectado | Tela de acesso
   JavaScript puro, sem dependências.
   Não há autenticação: é apenas a escolha do perfil.
   ========================================================================== */
(function () {
  'use strict';

  /* ----------------------------------------------------------------------
     DESTINO DA PLATAFORMA PRINCIPAL
     A plataforma (terceira etapa) é o arquivo plataforma.html.
     Se o valor voltar a ser null, o botão "Continuar" apenas informa que a
     plataforma ainda não foi liberada.
     O perfil escolhido segue na URL: plataforma.html?perfil=paciente
     ---------------------------------------------------------------------- */
  const PLATAFORMA = 'plataforma.html';

  const MENSAGENS = {
    semEscolha: 'Escolha uma das opções para continuar.',
    emPreparacao: function (perfil) {
      return 'Você escolheu "' + perfil + '". A plataforma principal da Susie será liberada na próxima etapa.';
    }
  };

  const NOMES = {
    paciente: 'Sou paciente',
    acompanhante: 'Sou acompanhante'
  };

  const formulario = document.getElementById('form-acesso');
  const mensagem = document.getElementById('erro-perfil');
  if (!formulario || !mensagem) return;

  function mostrar(texto, tipo) {
    mensagem.textContent = texto;
    mensagem.className = 'acesso__mensagem is-' + tipo;
  }

  function limpar() {
    mensagem.textContent = '';
    mensagem.className = 'acesso__mensagem';
  }

  /* Ao trocar de opção, a mensagem anterior deixa de valer */
  formulario.addEventListener('change', limpar);

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const marcada = formulario.querySelector('input[name="perfil"]:checked');

    if (!marcada) {
      mostrar(MENSAGENS.semEscolha, 'erro');
      const primeira = formulario.querySelector('input[name="perfil"]');
      if (primeira) primeira.focus();
      return;
    }

    if (PLATAFORMA) {
      window.location.assign(PLATAFORMA + '?perfil=' + encodeURIComponent(marcada.value));
      return;
    }

    mostrar(MENSAGENS.emPreparacao(NOMES[marcada.value] || marcada.value), 'info');
  });
})();
