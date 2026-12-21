
'use strict';

const formulario = document.getElementById('form-acesso');
const mensagem = document.getElementById('erro-perfil');

if (formulario && mensagem) {

  function mostrar(texto, tipo = 'erro') {
    mensagem.textContent = texto;
    mensagem.className = 'acesso__mensagem is-' + tipo;
  }

  function limpar() {
    mensagem.textContent = '';
    mensagem.className = 'acesso__mensagem';
  }

  formulario.addEventListener('change', limpar);

  formulario.addEventListener('submit', async function (evento) {
    evento.preventDefault();

    const marcada = formulario.querySelector(
      'input[name="perfil"]:checked'
    );

    if (!marcada) {
      mostrar('Escolha uma das opções para continuar.');
      return;
    }

    const botao = formulario.querySelector('button[type="submit"]');
    if (botao) botao.disabled = true;

    try {
      if (window.susieAuthReady) {
        await window.susieAuthReady;
      }

      sessionStorage.setItem('SUSIE_PERFIL', marcada.value);

      window.location.assign(
        'plataforma.html?perfil=' +
        encodeURIComponent(marcada.value)
      );

    } catch (erro) {
      console.error(erro);
      mostrar('Não foi possível iniciar a sessão. Tente novamente.');
      if (botao) botao.disabled = false;
    }
  });
}
