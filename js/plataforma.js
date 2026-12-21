/* ==========================================================================
   Susie – Cuidado Conectado | Plataforma principal (terceira etapa)

   JavaScript da plataforma, com integração à Supabase Edge Function
   e à inteligência artificial Gemini.

   IMPORTANTE (protótipo demonstrativo):
   - Os dados de demonstração vêm de js/dados-demo.js e são FICTÍCIOS.
   - A Susie é utilizada pela paciente e pelo acompanhante autorizado.
   - Profissionais de saúde não utilizam nem alimentam esta plataforma.
   - Relatos são informações pessoais, não confirmações clínicas.
   - Os arquivos originais permanecem na memória do navegador e desaparecem
     ao recarregar a página.
   - PDFs, DOCX e imagens podem ter texto extraído no navegador.
   - O texto extraído é enviado à função susie-chat, que o encaminha à Gemini.
   - Os arquivos originais não são enviados ao Supabase.
   - A extração automática pode apresentar erros e não valida informações clínicas.
   - A integração com a IA não substitui profissionais de saúde.

   Organização:
   1. Perfil
   2. Funções auxiliares
   3. Estado
   4. Linha do tempo
   5. Menu e seções
   6. Conversa com a Susie
   7. Voz e relatos
   8. Anexos
   9. Abas do celular
   10. Início
   ========================================================================== */

(function () {
  'use strict';

  const D = window.SUSIE_DEMO;
  if (!D) return;

  const NS = 'http://www.w3.org/2000/svg';

  const $ = function (id) {
    return document.getElementById(id);
  };

  /* ------------------------------------------------------------------------
     1. PERFIL
     ------------------------------------------------------------------------ */

  const PERFIS = {
    paciente: {
      id: 'paciente',
      rotulo: 'Paciente',
      relato: 'relato do paciente',
      selo: 'Relato do paciente',
      pessoa: D.paciente
    },
    acompanhante: {
      id: 'acompanhante',
      rotulo: 'Acompanhante',
      relato: 'relato do acompanhante',
      selo: 'Relato do acompanhante',
      pessoa: D.acompanhante
    }
  };

  const perfilNaUrl = new URLSearchParams(window.location.search).get('perfil');

  const perfil = Object.prototype.hasOwnProperty.call(PERFIS, perfilNaUrl)
    ? PERFIS[perfilNaUrl]
    : null;

  const PAC = D.paciente;
  const EU = perfil ? perfil.pessoa : null;
  const ehPaciente = perfil && perfil.id === 'paciente';

  if (!perfil) {
    ['painel-menu', 'conversa', 'linha-tempo'].forEach(function (id) {
      if ($(id)) $(id).hidden = true;
    });

    const abasEl = document.querySelector('.abas');
    if (abasEl) abasEl.hidden = true;

    if ($('sem-perfil')) $('sem-perfil').hidden = false;
    return;
  }

  /* ------------------------------------------------------------------------
     2. FUNÇÕES AUXILIARES
     ------------------------------------------------------------------------ */

  function el(tag, attrs, filhos) {
    const n = document.createElement(tag);

    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        const v = attrs[k];

        if (v === null || v === undefined || v === false) return;

        if (k === 'class') {
          n.className = v;
        } else if (k === 'texto') {
          n.textContent = v;
        } else if (k.indexOf('on') === 0) {
          n.addEventListener(k.slice(2), v);
        } else {
          n.setAttribute(k, v === true ? '' : v);
        }
      });
    }

    (filhos || []).forEach(function (f) {
      if (f === null || f === undefined) return;

      n.appendChild(
        typeof f === 'string' ? document.createTextNode(f) : f
      );
    });

    return n;
  }

  function icone(nome) {
    const s = document.createElementNS(NS, 'svg');

    s.setAttribute('class', 'icone');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');

    const u = document.createElementNS(NS, 'use');
    u.setAttribute('href', '#i-' + nome);

    s.appendChild(u);
    return s;
  }

  function normalizar(texto) {
    return texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function dois(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function horaAgora() {
    const d = new Date();
    return dois(d.getHours()) + ':' + dois(d.getMinutes());
  }

  function rotuloDia(dia) {
    if (dia === 0) return 'Hoje';
    if (dia === -1) return 'Ontem';
    return 'Antes';
  }

  function ordemDe(dia, hora) {
    const p = hora.split(':');

    return (dia + 1) * 1440 +
      Number(p[0]) * 60 +
      Number(p[1]);
  }

  function tamanho(bytes) {
    if (bytes < 1024 * 1024) {
      return Math.max(1, Math.round(bytes / 1024)) + ' KB';
    }

    return (bytes / (1024 * 1024))
      .toFixed(1)
      .replace('.', ',') + ' MB';
  }

  function ehTelaGrande() {
    return window.matchMedia('(min-width: 960px)').matches;
  }

  function anunciar(texto) {
    const r = $('anexos-status');

    if (!r) return;

    r.textContent = '';

    window.setTimeout(function () {
      r.textContent = texto;
    }, 50);
  }

  /* ------------------------------------------------------------------------
     3. ESTADO
     ------------------------------------------------------------------------ */

  const registros = D.registros.map(function (r) {
    return Object.assign({}, r, {
      ordem: ordemDe(r.dia, r.hora)
    });
  });

  let contadorNovos = 0;
  let filtroAtual = 'todos';

  const arquivos = [];
  let contadorArquivos = 0;

  function registrosDeMedicacaoHoje() {
    return registros
      .filter(function (r) {
        return r.tipo === 'medicacao' && r.dia === 0;
      })
      .sort(function (a, b) {
        return a.ordem - b.ordem;
      });
  }

  function registroPorId(id) {
    return registros.filter(function (r) {
      return r.id === id;
    })[0] || null;
  }

  /* ------------------------------------------------------------------------
     4. LINHA DO TEMPO
     ------------------------------------------------------------------------ */

  function itemDoRegistro(r, destacar) {
    const ehPacienteRegistro = r.origem === 'paciente';

    const seloTexto = ehPacienteRegistro
      ? PERFIS.paciente.selo
      : PERFIS.acompanhante.selo;

    const li = el('li', {
      class: 'reg reg--relato' + (destacar ? ' reg--novo' : ''),
      id: 'reg-' + r.id
    });

    li.appendChild(el('div', { class: 'reg__topo' }, [
      el('span', { class: 'selo-reg selo-reg--relato' }, [
        icone('relato'),
        seloTexto
      ]),
      el('time', {
        class: 'reg__hora',
        datetime: r.hora,
        texto: r.hora
      })
    ]));

    li.appendChild(el('p', {
      class: 'reg__titulo',
      texto: r.titulo
    }));

    li.appendChild(el('p', {
      class: 'reg__texto',
      texto: '“' + r.texto + '”'
    }));

    li.appendChild(el('p', {
      class: 'reg__autor',
      texto: 'Adicionado por ' + r.autor.nome
    }));

  li.appendChild(el('p', {
  class: 'reg__aviso',
  texto: 'Informação pessoal. Não representa confirmação oficial do hospital.'
}));

const podeEditar = r.tipo === 'relato' &&
  r.origem === perfil.id &&
  String(r.id).indexOf('novo-') === 0;

if (podeEditar) {
  const acoes = el('div', {
    class: 'reg__acoes'
  });

  const botaoEditar = el('button', {
    class: 'btn btn--secundario',
    texto: 'Editar',
    tipo: 'button'
  });

  botaoEditar.addEventListener('click', function () {
    editarRelato(r.id);
  });

  const botaoExcluir = el('button', {
    class: 'btn btn--secundario',
    texto: 'Excluir',
    tipo: 'button'
  });

  botaoExcluir.addEventListener('click', function () {
    excluirRelato(r.id);
  });

  acoes.appendChild(botaoEditar);
  acoes.appendChild(botaoExcluir);

  li.appendChild(acoes);
}
   
    return li;
  }
 
  function renderLinhaDoTempo(idDestaque) {
    const lista = $('tempo-lista');
    lista.textContent = '';

    const visiveis = registros
      .filter(function (r) {
        if (filtroAtual === 'paciente') {
          return r.origem === 'paciente';
        }

        if (filtroAtual === 'acompanhante') {
          return r.origem === 'acompanhante';
        }

        return true;
      })
      .sort(function (a, b) {
        return (b.dia - a.dia) || (b.ordem - a.ordem);
      });

    if (!visiveis.length) {
      lista.appendChild(el('p', {
        class: 'tempo__vazio',
        texto: 'Nenhuma informação nesta visão.'
      }));
    }

    let diaAtual = null;
    let ol = null;

    visiveis.forEach(function (r) {
      if (r.dia !== diaAtual) {
        diaAtual = r.dia;

        lista.appendChild(el('h3', {
          class: 'tempo__dia',
          texto: rotuloDia(r.dia)
        }));

        ol = el('ol', {
          class: 'tempo__registros'
        });

        lista.appendChild(ol);
      }

      ol.appendChild(itemDoRegistro(r, r.id === idDestaque));
    });

    const nomes = {
      todos: 'todas as informações',
      paciente: 'informações adicionadas pela paciente',
      acompanhante: 'informações adicionadas pelo acompanhante'
    };

    $('tempo-status').textContent =
      'Linha do tempo: ' + nomes[filtroAtual] +
      ' (' + visiveis.length + ').';
  }

  function iniciarFiltro() {
    const botoes = Array.prototype.slice.call(
      document.querySelectorAll('.filtro__botao')
    );

    botoes.forEach(function (b) {
      b.addEventListener('click', function () {
        filtroAtual = b.dataset.filtro;

        botoes.forEach(function (x) {
          x.setAttribute(
            'aria-pressed',
            x === b ? 'true' : 'false'
          );
        });

        renderLinhaDoTempo();
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. MENU E SEÇÕES DO PAINEL ESQUERDO
     ------------------------------------------------------------------------ */

  function cartao(titulo, filhos, classe) {
    return el(
      'section',
      { class: 'cartao' + (classe ? ' ' + classe : '') },
      [
        titulo
          ? el('h3', {
              class: 'cartao__titulo',
              texto: titulo
            })
          : null
      ].concat(filhos)
    );
  }

  function dl(pares) {
    return el('dl', { class: 'dados' }, pares.map(function (p) {
      return el('div', null, [
        el('dt', { texto: p[0] }),
        el('dd', { texto: p[1] })
      ]);
    }));
  }

  function paragrafo(texto) {
    return el('p', { texto: texto });
  }

  function etiquetaDemo() {
    return el('span', {
      class: 'etiqueta etiqueta--demo',
      texto: 'Dados demonstrativos'
    });
  }

  function listaSimples(itens) {
    return el('ul', { class: 'lista-simples' },
      itens.map(function (t) {
        return el('li', { texto: t });
      })
    );
  }

  function dadosDaInternacao() {
    return dl([
      ['Nome', PAC.nome],
      ['Idade', PAC.idade + ' anos'],
      ['Unidade', PAC.unidade],
      ['Quarto e leito', 'Quarto ' + PAC.quarto + ', leito ' + PAC.leito],
      ['Situação', PAC.situacao],
      ['Internada desde', PAC.internadaDesde]
    ]);
  }

  /* --- Visão geral --- */

  function secaoVisao() {
    const hoje = registros.filter(function (r) {
      return r.dia === 0;
    });

    const nPaciente = hoje.filter(function (r) {
      return r.origem === 'paciente';
    }).length;

    const nAcompanhante = hoje.filter(function (r) {
      return r.origem === 'acompanhante';
    }).length;

    const nos = [etiquetaDemo()];

    if (ehPaciente) {
      nos.push(cartao('Olá, ' + PAC.primeiroNome + '!', [
        paragrafo('Este é o seu espaço para consultar informações e acompanhar a sua internação.'),
        dadosDaInternacao()
      ], 'cartao--destaque'));
    } else {
      nos.push(cartao('Paciente acompanhada', [
        paragrafo(
          'Você está acompanhando ' + PAC.nome +
          '. As informações abaixo são referentes à paciente.'
        ),
        dadosDaInternacao()
      ], 'cartao--destaque'));
    }

    nos.push(cartao('Hoje, em resumo', [
      el('dl', { class: 'resumo' }, [
        el('div', null, [
          el('dt', { texto: 'adicionados pela paciente' }),
          el('dd', { texto: String(nPaciente) })
        ]),
        el('div', null, [
          el('dt', { texto: 'adicionados pelo acompanhante' }),
          el('dd', { texto: String(nAcompanhante) })
        ])
      ])
    ]));

    const proxima = D.prescricoes.filter(function (m) {
      return m.proximaPrevista;
    })[0];

    if (proxima) {
      nos.push(cartao('Informação de horário no exemplo', [
        paragrafo(
          proxima.nome + ' ' + proxima.dose +
          ', às ' + proxima.proximaPrevista + '.'
        ),
        paragrafo(
          'Horário apresentado apenas como informação demonstrativa ' +
          'transcrita de um documento fictício. A Susie não confirma ' +
          'horários nem administrações.'
        )
      ]));
    }

    nos.push(cartao('Como a Susie ajuda', [
      listaSimples([
        'Consultar as informações disponíveis na demonstração.',
        'Registrar relatos por texto ou voz, sempre com a sua confirmação.',
        'Adicionar informações que você deseja guardar sobre a internação.',
        'Selecionar PDFs, DOCX e imagens; o texto pode ser extraído para consulta da Susie.',
        'Organizar as informações adicionadas pela paciente e pelo acompanhante.'
      ]),
      paragrafo(
        'A Susie não faz diagnósticos, não prescreve e não substitui ' +
        'a orientação dos profissionais de saúde.'
      )
    ]));

    return nos;
  }

  /* --- Meu perfil --- */

  function secaoPerfil() {
    const nos = [etiquetaDemo()];

    if (ehPaciente) {
      nos.push(cartao('Meus dados', [
        dl([
          ['Nome', PAC.nome],
          ['Idade', PAC.idade + ' anos'],
          ['Perfil nesta tela', 'Paciente'],
          ['Unidade', PAC.unidade],
          ['Quarto e leito', 'Quarto ' + PAC.quarto + ', leito ' + PAC.leito],
          ['Alergia registrada', PAC.alergia]
        ])
      ]));
    } else {
      nos.push(cartao('Meus dados', [
        dl([
          ['Nome', EU.nome],
          ['Perfil nesta tela', 'Acompanhante autorizado'],
          ['Relação com a paciente', EU.relacao],
          ['Autorizado desde', EU.autorizadoDesde]
        ])
      ]));

      nos.push(cartao('Paciente acompanhada', [
        paragrafo('Dados da pessoa internada, separados dos seus.'),
        dl([
          ['Nome', PAC.nome],
          ['Idade', PAC.idade + ' anos'],
          ['Quarto e leito', 'Quarto ' + PAC.quarto + ', leito ' + PAC.leito],
          ['Alergia registrada', PAC.alergia]
        ])
      ], 'cartao--outro'));
    }

    return nos;
  }

  /* --- Meu histórico --- */

  function secaoHistorico() {
    const historico = registros
      .slice()
      .sort(function (a, b) {
        return (b.dia - a.dia) || (b.ordem - a.ordem);
      });

    const nos = [etiquetaDemo()];

    const itens = historico.length
      ? el('ul', { class: 'lista-registros' },
          historico.map(function (r) {
            return el('li', null, [
              el('time', {
                datetime: r.hora,
                texto: rotuloDia(r.dia) + ', ' + r.hora
              }),
              el('span', {
                texto: r.titulo + ': ' + r.texto
              }),
              el('small', {
                texto: 'Adicionado por ' + r.autor.nome +
                  ' (' + r.autor.papel + ')'
              })
            ]);
          })
        )
      : paragrafo('Ainda não há informações na linha do tempo.');

    nos.push(cartao('Histórico de informações', [
      paragrafo(
        'Este histórico reúne informações adicionadas voluntariamente ' +
        'pela paciente e pelo acompanhante.'
      ),
      itens,
      paragrafo(
        'Os relatos não são registros oficiais do hospital e não ' +
        'confirmam procedimentos ou administrações de medicamentos.'
      )
    ]));

    return nos;
  }

  /* --- Medicações --- */

  function secaoMedicacoes() {
    const relatos = registrosDeMedicacaoHoje();
    const nos = [etiquetaDemo()];

    nos.push(cartao(null, [
      paragrafo(
        'As informações abaixo são demonstrativas e foram transcritas ' +
        'pela paciente a partir de um documento fictício.'
      ),
      paragrafo(
        'A Susie não valida prescrições, não confirma administrações ' +
        'e não substitui a conferência com um profissional de saúde.'
      )
    ], 'cartao--destaque'));

    nos.push(el('h3', {
      class: 'sec-subtitulo',
      texto: 'Informações do documento demonstrativo'
    }));

    D.prescricoes.forEach(function (m) {
      const filhos = [
        el('span', {
          class: 'etiqueta',
          texto: 'Informações transcritas'
        }),
        dl([
          ['Dose informada', m.dose],
          ['Frequência informada', m.frequencia],
          ['Via informada', m.via]
        ])
      ];

      if (m.proximaPrevista) {
        filhos.push(paragrafo(
          'Horário indicado no exemplo de documento: ' +
          m.proximaPrevista + '.'
        ));
      }

      filhos.push(paragrafo(
        'Esses dados são apenas demonstrativos e não confirmam ' +
        'qual é a orientação atual do tratamento.'
      ));

      nos.push(cartao(m.nome, filhos));
    });

    nos.push(el('h3', {
      class: 'sec-subtitulo',
      texto: 'Relatos sobre medicamentos'
    }));

    nos.push(cartao(null, [
      relatos.length
        ? el('ul', { class: 'lista-registros' },
            relatos.map(function (r) {
              return el('li', null, [
                el('time', {
                  datetime: r.hora,
                  texto: rotuloDia(r.dia) + ', ' + r.hora
                }),
                el('span', { texto: r.titulo + ': ' + r.texto }),
                el('small', {
                  texto: 'Relatado por ' + r.autor.nome +
                    ' (' + r.autor.papel + ')'
                })
              ]);
            })
          )
        : paragrafo(
            'Ainda não há relatos sobre medicamentos adicionados hoje.'
          ),
      paragrafo(
        'Os relatos representam informações fornecidas pela paciente ' +
        'ou pelo acompanhante. Não confirmam que um medicamento foi ' +
        'administrado ou deixou de ser administrado.'
      )
    ]));

    return nos;
  }

  /* --- Documentos --- */

  function secaoDocumentos() {
    const nos = [etiquetaDemo()];

    nos.push(cartao(null, [
      paragrafo(
        'Aqui ficam os PDFs, DOCX e imagens que você selecionou neste aparelho.'
      ),
      paragrafo(
        'Os arquivos originais permanecem na memória do navegador e ' +
        'desaparecem quando a página é recarregada.'
      ),
      paragrafo(
        'Quando você envia uma mensagem com um PDF, DOCX ou imagem, ' +
        'a Susie tenta extrair o texto no próprio navegador. Esse texto ' +
        'é enviado à função do Supabase e encaminhado à Gemini para responder.'
      ),
      paragrafo(
        'O arquivo original não é enviado ao Supabase. A leitura automática ' +
        'pode apresentar erros e não valida informações clínicas.'
      )
    ], 'cartao--destaque'));

    if (!arquivos.length) {
      nos.push(cartao('Nenhum documento selecionado', [
        paragrafo(
          'Você pode anexar receitas, exames, orientações recebidas ' +
          'ou fotografias de documentos.'
        ),
        el('button', {
          type: 'button',
          class: 'btn btn--primario',
          onclick: function () {
            $('campo-arquivo').click();
          }
        }, [
          icone('clipe'),
          'Selecionar documento'
        ])
      ]));
    } else {
      arquivos.forEach(function (a) {
        const tipoNome = a.tipo === 'pdf'
          ? 'PDF'
          : a.tipo === 'docx'
            ? 'DOCX'
            : 'Imagem';

        const filhos = [
          el('span', {
            class: 'etiqueta ' +
              (a.estado === 'pendente' ? 'etiqueta--sem' : ''),
            texto: a.estado === 'pendente'
              ? 'Selecionado, ainda não enviado à conversa'
              : 'Enviado à conversa'
          }),
          paragrafo(
            tipoNome + ' · ' + tamanho(a.arquivo.size)
          ),
          paragrafo(
            'Leitura: ' + (a.statusLeitura || 'não processado')
          )
        ];

        if (a.erroExtracao) {
          filhos.push(paragrafo(
            'Não foi possível extrair o texto: ' + a.erroExtracao
          ));
        }

        filhos.push(el('a', {
          class: 'link-arquivo',
          href: a.url,
          target: '_blank',
          rel: 'noopener',
          'aria-label': 'Visualizar ' + a.nome + ' (abre em nova aba)',
          texto: 'Visualizar'
        }));

        nos.push(cartao(a.nome, filhos));
      });
    }

    return nos;
  }

  /* --- Acompanhante --- */

  function secaoAcompanhante() {
    const ACO = D.acompanhante;
    const nos = [etiquetaDemo()];

    nos.push(cartao(
      ehPaciente
        ? 'Acompanhante autorizado'
        : 'Você (acompanhante autorizado)',
      [
        dl([
          ['Nome', ACO.nome],
          ['Relação com a paciente', ACO.relacao],
          ['Autorizado desde', ACO.autorizadoDesde]
        ])
      ],
      'cartao--destaque'
    ));

    if (ACO.pode && ACO.pode.length) {
      nos.push(cartao(
        'O que o acompanhante pode fazer',
        [listaSimples(ACO.pode)]
      ));
    }

    if (!ehPaciente) {
      nos.push(cartao('Paciente acompanhada', [
        paragrafo(
          PAC.nome + ', ' + PAC.idade +
          ' anos. Quarto ' + PAC.quarto +
          ', leito ' + PAC.leito + '.'
        )
      ], 'cartao--outro'));
    }

    nos.push(cartao('Informações e relatos', [
      paragrafo(
        'A paciente e o acompanhante autorizado podem adicionar ' +
        'suas próprias informações, observações e dúvidas.'
      ),
      paragrafo(
        'Cada informação mostra quem a adicionou. Os relatos são ' +
        'pessoais e não representam confirmações oficiais do hospital.'
      )
    ]));

    return nos;
  }

  const SECOES = {
    visao: {
      titulo: 'Visão geral',
      montar: secaoVisao
    },
    perfil: {
      titulo: 'Meu perfil',
      montar: secaoPerfil
    },
    historico: {
      titulo: 'Meu histórico',
      montar: secaoHistorico
    },
    medicacoes: {
      titulo: 'Medicações',
      montar: secaoMedicacoes
    },
    documentos: {
      titulo: 'Documentos',
      montar: secaoDocumentos
    },
    acompanhante: {
      titulo: 'Acompanhante',
      montar: secaoAcompanhante
    }
  };

  let secaoAberta = null;
  let botaoOrigem = null;

  function desenharSecao() {
    if (!secaoAberta) return;

    const alvo = $('detalhe-conteudo');
    alvo.textContent = '';

    SECOES[secaoAberta].montar().forEach(function (n) {
      alvo.appendChild(n);
    });
  }

  function abrirSecao(chave, opcoes) {
    if (!SECOES[chave]) return;

    secaoAberta = chave;

    botaoOrigem = document.querySelector(
      '.menu__item[data-secao="' + chave + '"]'
    );

    $('detalhe-titulo').textContent = SECOES[chave].titulo;

    desenharSecao();

    $('menu-vista').hidden = true;
    $('detalhe-vista').hidden = false;
    $('detalhe-vista').scrollTop = 0;

    if (opcoes && opcoes.foco) {
      $('detalhe-titulo').focus();
    }
  }

  function voltarAoMenu() {
    secaoAberta = null;

    $('detalhe-vista').hidden = true;
    $('menu-vista').hidden = false;

    if (botaoOrigem) botaoOrigem.focus();
  }

  function atualizarSecaoAberta() {
    desenharSecao();
  }

  function iniciarMenu() {
    Array.prototype.forEach.call(
      document.querySelectorAll('.menu__item'),
      function (b) {
        b.addEventListener('click', function () {
          abrirSecao(b.dataset.secao, { foco: true });
        });
      }
    );

    $('detalhe-voltar').addEventListener('click', voltarAoMenu);
  }

  /* ------------------------------------------------------------------------
     6. CONVERSA COM A SUSIE
     Integração com a Supabase Edge Function "susie-chat".
     ------------------------------------------------------------------------ */

  const areaMensagens = $('mensagens');
  const campo = $('campo-mensagem');

  const historicoGemini = [];
  let aguardandoGemini = false;

 
  function montarContextoGemini(arquivosDoTurno) {
    const limiteTotal = 24000;
    let totalTexto = 0;

    const arquivosContexto = arquivosDoTurno.map(function (arquivo) {
      let texto = arquivo.textoExtraido || '';

      if (texto && totalTexto < limiteTotal) {
        texto = texto.slice(0, limiteTotal - totalTexto);
        totalTexto += texto.length;
      } else {
        texto = '';
      }

      return {
        nome: arquivo.nome,
        tipo: arquivo.tipo,
        estado: arquivo.estado,
        statusLeitura: arquivo.statusLeitura || 'não processado',
        origem: texto
          ? 'Texto extraído de um arquivo recém-enviado pelo paciente ou acompanhante.'
          : 'Arquivo recém-enviado pelo paciente ou acompanhante.',
        textoExtraido: texto || null,
        erroExtracao: arquivo.erroExtracao || null
      };
    });

    return {
      dadosFicticios: true,

      perfilAtual: {
        tipo: ehPaciente ? 'paciente' : 'acompanhante',
        nome: EU.nome,
        paciente: PAC.nome
      },

      paciente: D.paciente,
      acompanhante: D.acompanhante,

      informacoesMedicamentos: {
        origem: 'Informações demonstrativas transcritas de documentos. Não representam confirmação de administração.',
        dados: D.prescricoes
      },

      linhaDoTempo: registros.slice(-30),

      arquivosAnexadosNestaMensagem: arquivosContexto,

      limitacoes: [
        'Os dados são fictícios e demonstrativos.',
        'O contexto de documentos contém somente os arquivos enviados nesta mensagem.',
        'Documentos enviados anteriormente podem ser mencionados no histórico da conversa, mas não estão sendo anexados novamente.',
        'Os documentos podem conter texto extraído, mas isso não valida informações clínicas.',
        'PDFs, DOCX e imagens podem ter texto extraído, mas a extração pode apresentar erros.',
        'Os relatos são informações fornecidas pelo paciente ou acompanhante.',
        'A plataforma não recebe registros da equipe hospitalar.',
        'A Susie não confirma a administração de medicamentos.',
        'O texto extraído dos documentos é enviado à inteligência artificial para análise.',
        'Os arquivos originais permanecem no navegador e não são enviados ao Supabase.',
        'Os arquivos e textos extraídos não permanecem disponíveis após recarregar a página.'
      ]
    };
  }


  function rolarParaOFim() {
    areaMensagens.scrollTop = areaMensagens.scrollHeight;
  }

  function criarMensagem(quem, partes, opcoes) {
    opcoes = opcoes || {};

    const balao = el('div', { class: 'msg__balao' });

    partes.forEach(function (parte) {
      if (typeof parte === 'string') {
        balao.appendChild(el('p', { texto: parte }));
      } else if (parte.lista) {
        balao.appendChild(el('ul', null,
          parte.lista.map(function (t) {
            return el('li', { texto: t });
          })
        ));
      }
    });

    if (opcoes.arquivos && opcoes.arquivos.length) {
      balao.appendChild(el('ul', {
        class: 'msg__arquivos'
      }, opcoes.arquivos.map(function (n) {
        return el('li', { texto: 'Arquivo: ' + n });
      })));
    }

    if (opcoes.acoes && opcoes.acoes.length) {
      balao.appendChild(el('div', {
        class: 'msg__acoes'
      }, opcoes.acoes.map(function (a) {
        return el('button', {
          type: 'button',
          class: 'msg__acao',
          texto: a.rotulo,
          onclick: a.fn
        });
      })));
    }

    const msg = el('div', {
      class: 'msg msg--' + quem
    }, [
      el('p', {
        class: 'msg__autor',
        texto: quem === 'susie' ? 'Susie' : 'Você'
      }),
      balao
    ]);

    areaMensagens.appendChild(msg);
    rolarParaOFim();

    return msg;
  }

  function susieDiz(partes, opcoes, imediato) {
    if (imediato) {
      criarMensagem('susie', partes, opcoes);
      return;
    }

    const digitando = criarMensagem('susie', [
      'Susie está escrevendo…'
    ]);

    digitando.classList.add('msg--digitando');
    digitando.setAttribute('aria-hidden', 'true');

    window.setTimeout(function () {
      digitando.remove();
      criarMensagem('susie', partes, opcoes);
    }, 550);
  }

  function acaoAbrirSecao(chave, rotulo) {
    return {
      rotulo: rotulo,
      fn: function () {
        abrirSecao(chave, { foco: true });
        mudarAba('painel-menu', false);
      }
    };
  }

  function abrirSecaoNoComputador(chave) {
    if (ehTelaGrande()) {
      abrirSecao(chave, { foco: false });
    }
  }

  function acaoRegistrarComoRelato(textoSugerido, rotulo) {
    return {
      rotulo: rotulo,
      fn: function () {
        abrirRelato(textoSugerido);
      }
    };
  }

  const TEXTO_LIMITE_CLINICO = [
    'Entendo a sua preocupação, mas eu não posso tomar decisões clínicas: não faço diagnósticos, não indico nem altero doses e não sugiro mudanças no tratamento.',
    'Quem pode responder com segurança é um profissional de saúde. Posso mostrar as informações demonstrativas disponíveis em “Medicações” ou guardar a sua dúvida como relato.'
  ];

  const TEXTO_URGENCIA = [
    'Se alguém está passando mal agora, peça ajuda imediatamente: use a campainha do quarto ou chame a equipe de saúde.',
    'A Susie não acompanha ninguém em tempo real e os relatos feitos aqui não avisam a equipe automaticamente.'
  ];

  function respostaMedicacoes() {
    const relatos = registrosDeMedicacaoHoje();

    const partes = [
      'A área “Medicações” apresenta informações demonstrativas transcritas de um documento fictício e relatos pessoais sobre medicamentos.'
    ];

    if (relatos.length) {
      partes.push('Existem estes relatos adicionados hoje:');

      partes.push({
        lista: relatos.map(function (r) {
          return r.hora + ' – ' + r.titulo + ': ' + r.texto;
        })
      });
    } else {
      partes.push(
        'Ainda não há relatos sobre medicamentos adicionados hoje.'
      );
    }

    partes.push(
      'Importante: a Susie não confirma prescrições nem administrações. ' +
      'Para conferir medicamentos, doses e horários atuais, converse ' +
      'com um profissional de saúde.'
    );

    return {
      partes: partes,
      acoes: [
        acaoAbrirSecao('medicacoes', 'Abrir Medicações')
      ],
      secao: 'medicacoes'
    };
  }

  function respostaHistorico() {
    const nPaciente = registros.filter(function (r) {
      return r.origem === 'paciente';
    }).length;

    const nAcompanhante = registros.filter(function (r) {
      return r.origem === 'acompanhante';
    }).length;

    return {
      partes: [
        'A linha do tempo reúne informações adicionadas pela paciente e pelo acompanhante.',
        {
          lista: [
            nPaciente + ' informações adicionadas pela paciente.',
            nAcompanhante + ' informações adicionadas pelo acompanhante.'
          ]
        },
        'Cada informação mostra quem a adicionou e o horário. Esse histórico é pessoal e não representa registros oficiais do hospital.'
      ],
      acoes: [
        acaoAbrirSecao('historico', 'Abrir Meu histórico')
      ],
      secao: 'historico'
    };
  }

  function respostaExames() {
    const coleta = registroPorId('hoje-coleta');
    const atual = registroPorId('hoje-atual');

    const partes = [];

    if (coleta) {
      partes.push(
        'Existe um relato sobre coleta de exame, adicionado às ' +
        coleta.hora + ': ' + coleta.texto
      );
    }

    if (atual) {
      partes.push(
        'Também existe uma informação adicionada às ' +
        atual.hora + ': ' + atual.texto
      );
    }

    if (!coleta && !atual) {
      partes.push(
        'Ainda não encontrei relatos sobre exames na demonstração.'
      );
    }

    partes.push(
      'Essas informações são relatos pessoais. A Susie não recebe ' +
      'atualizações do hospital, não acessa resultados de exames e ' +
      'não consegue interpretá-los.'
    );

    partes.push(
      'Quando quiser, você pode registrar uma dúvida para não esquecer ' +
      'de conversar com um profissional de saúde.'
    );

    return {
      partes: partes,
      acoes: [
        acaoRegistrarComoRelato(
          'Dúvida: quando saem os resultados dos exames?',
          'Registrar dúvida como relato'
        )
      ]
    };
  }

  function respostaAcompanhante() {
    const ACO = D.acompanhante;

    const partes = ehPaciente
      ? [
          ACO.nome + ' (' + ACO.relacao.toLowerCase() +
          ') está cadastrado como acompanhante autorizado desde ' +
          ACO.autorizadoDesde + '.',
          'A paciente e o acompanhante podem adicionar suas próprias informações, observações e dúvidas. Cada relato identifica quem o adicionou.'
        ]
      : [
          'Você está identificado como acompanhante autorizado de ' +
          PAC.nome + '.',
          'Você pode consultar as informações disponíveis e adicionar seus próprios relatos, observações e dúvidas. As informações adicionadas pela paciente aparecem identificadas separadamente das suas.'
        ];

    return {
      partes: partes,
      acoes: [
        acaoAbrirSecao('acompanhante', 'Abrir Acompanhante')
      ],
      secao: 'acompanhante'
    };
  }

  function respostaLinhaDoTempo() {
    return {
      partes: [
        'A linha do tempo organiza as informações adicionadas pela paciente e pelo acompanhante.',
        {
          lista: [
            'Relato do paciente: informação adicionada pela própria pessoa internada.',
            'Relato do acompanhante: informação adicionada pelo acompanhante autorizado.'
          ]
        },
        'Cada item apresenta o autor e o horário. Nenhum deles é um registro oficial do hospital ou uma confirmação de procedimento ou medicação.',
        'Os relatos também não avisam a equipe automaticamente.'
      ]
    };
  }

  function respostaSintoma(texto) {
    return {
      partes: [
        'Sinto muito por isso. Eu não consigo avaliar sintomas nem dizer o que fazer, mas posso guardar essa informação como um relato pessoal na linha do tempo.',
        'Atenção: o relato fica registrado apenas na Susie e não avisa a equipe. Se estiver incomodando agora, chame a equipe de saúde pela campainha do quarto.'
      ],
      acoes: [
        acaoRegistrarComoRelato(texto, 'Adicionar como relato')
      ]
    };
  }

  function respostaDocumento(tipo) {
    const nomeTipo = tipo === 'receita'
      ? 'receita'
      : 'documento';

    const pendentes = arquivos.filter(function (a) {
      return a.estado === 'pendente';
    });

    if (!pendentes.length) {
      return {
        partes: [
          'Para consultar uma ' + nomeTipo +
          ', anexe o arquivo pelo botão de clipe ao lado do campo de conversa.',
          'Consigo tentar extrair texto de arquivos PDF, DOCX, PNG e JPG. A leitura pode apresentar erros, especialmente em imagens pouco nítidas.',
          'O arquivo original permanece no navegador. Quando você envia a mensagem, o texto extraído pode ser encaminhado à inteligência artificial para análise.',
          'A leitura automática não valida prescrições nem substitui a conferência com um profissional de saúde.'
        ]
      };
    }

    return {
      partes: [
        'Os arquivos estão selecionados. Envie uma mensagem para que eu possa processar o texto dos PDFs, DOCX e imagens anexados.'
      ],
      acoes: [
        acaoAbrirSecao('documentos', 'Abrir Documentos')
      ],
      secao: 'documentos'
    };
  }

  function respostaAjuda() {
    return {
      partes: [
        'Posso ajudar você a:',
        {
          lista: [
            'consultar informações demonstrativas sobre medicamentos;',
            'consultar o histórico e entender a linha do tempo;',
            'registrar observações, sintomas e dúvidas por texto ou voz (demonstração);',
            'anexar receitas, exames e outros documentos em PDF ou DOCX para extração de texto;',
            'anexar imagens PNG e JPG para tentar extrair o texto;',
            'organizar informações adicionadas pela paciente e pelo acompanhante.'
          ]
        },
        'Os textos extraídos de PDFs, DOCX e imagens podem ser enviados à inteligência artificial para explicação. A leitura automática pode apresentar erros.',
        'Não confirmo administrações de medicamentos, não faço diagnósticos, não indico doses e não substituo os profissionais de saúde.'
      ]
    };
  }

  function respostaPadrao() {
    return {
      partes: [
        'Ainda estou em modo demonstração e não entendi bem essa pergunta. Você pode tentar, por exemplo:',
        {
          lista: [
            '“Quais informações existem sobre medicamentos?”',
            '“Consultar histórico”',
            '“Quando saem os exames?”',
            '“Como funciona a linha do tempo?”'
          ]
        },
        'Para dúvidas sobre diagnóstico ou tratamento, converse sempre com um profissional de saúde.'
      ]
    };
  }

  const RE_URGENCIA = /(nao consigo respirar|falta de ar|dor no peito|desmai|sangrando|sangramento|convuls|engasg)/;

  const RE_CLINICO = /(diagnost|qual (e )?(a )?doenca|que doenca|o que (eu )?tenho|o que (ela|ele) tem|(posso|devo|vou) (tomar|parar|suspender|trocar|aumentar|diminuir)|\bdoses?\b|dosagem|prescrev|me receita|trocar (o |de )?(remedio|medicamento|medicacao)|tomar mais|dobrar|suspender|vou melhorar|e grave)/;

  const RE_ADICIONAR = /\b(adicione|adicionar|adiciona|registre|registrar|anote|anotar|inclua|incluir)\b/;

  const RE_SINTOMA = /(\bdor\b|\bdores\b|dolorid|tontur|\btont[oa]\b|enjo|nausea|vomit|febre|calafrio|coceira|cansad|fraqueza|mal.estar|insonia|nao consigo dormir|dificuldade para dormir|ansios)/;

  const RE_EXAMES = /(exame|resultado|coleta|sangue)/;

  const RE_DOCUMENTO = /(receita|documento|laudo|\bpdf\b|foto|imagem|anexo|anexar)/;

  const RE_MEDICACAO = /(medic|remedio|administr|prescri|paracetamol|omeprazol|soro)/;

  const RE_HISTORICO = /(historico|resumo|o que aconteceu|aconteceu)/;

  const RE_ACOMPANHANTE = /(acompanhante|pedro|quem pode)/;

  const RE_TEMPO = /(linha do tempo|oficial|relato|diferenca)/;

  const RE_AJUDA = /(\boi\b|\bola\b|bom dia|boa tarde|boa noite|ajuda|ajudar|o que (voce )?faz|quem e voce)/;

  function extrairRelato(texto) {
    const m = texto.match(/\bque\b\s+(.+)$/i);

    return m
      ? m[1]
          .replace(/[.!\s]+$/, '')
          .replace(/^./, function (c) {
            return c.toUpperCase();
          }) + '.'
      : '';
  }

  function escolherResposta(texto) {
    const n = normalizar(texto);
    const ehPergunta = n.indexOf('?') !== -1;

    if (RE_URGENCIA.test(n)) {
      return { partes: TEXTO_URGENCIA };
    }

    if (RE_CLINICO.test(n)) {
      return {
        partes: TEXTO_LIMITE_CLINICO,
        acoes: [
          acaoAbrirSecao('medicacoes', 'Ver Medicações'),
          acaoRegistrarComoRelato(texto, 'Registrar como dúvida')
        ]
      };
    }

    if (RE_ADICIONAR.test(n)) {
      return {
        partes: [
          'Claro! Abri o espaço de relato logo acima do campo de conversa. Revise o texto e confirme para adicioná-lo à linha do tempo.',
          'Ele será identificado como ' + perfil.relato +
          ', com o seu nome e horário. É uma informação pessoal e não avisa a equipe automaticamente.'
        ],
        depois: function () {
          abrirRelato(extrairRelato(texto));
        }
      };
    }

    if (RE_SINTOMA.test(n) && !ehPergunta) {
      return respostaSintoma(texto);
    }

    if (RE_EXAMES.test(n)) {
      return respostaExames();
    }

    if (RE_DOCUMENTO.test(n)) {
      return respostaDocumento(
        n.indexOf('receita') !== -1 ? 'receita' : 'documento'
      );
    }

    if (RE_MEDICACAO.test(n)) {
      return respostaMedicacoes();
    }

    if (RE_HISTORICO.test(n)) {
      return respostaHistorico();
    }

    if (RE_ACOMPANHANTE.test(n)) {
      return respostaAcompanhante();
    }

    if (RE_TEMPO.test(n)) {
      return respostaLinhaDoTempo();
    }

    if (RE_AJUDA.test(n)) {
      return respostaAjuda();
    }

    return respostaPadrao();
  }

  function responder(resposta) {
    susieDiz(resposta.partes, {
      acoes: resposta.acoes
    });

    if (resposta.secao) {
      abrirSecaoNoComputador(resposta.secao);
    }

    if (resposta.depois) {
      window.setTimeout(resposta.depois, 600);
    }
  }
    /* --- Envio da mensagem --- */

  async function enviarMensagem() {
    if (aguardandoGemini) return;

    const texto = campo.value.trim();

    const pendentes = arquivos.filter(function (a) {
      return a.estado === 'pendente';
    });

    if (!texto && !pendentes.length) {
      campo.focus();
      return;
    }

    const nomes = pendentes.map(function (a) {
      return a.nome;
    });

    const n = normalizar(texto);
    const ehPergunta = n.indexOf('?') !== -1;

    /*
     * As proteções de urgência e limites clínicos acontecem antes
     * da chamada à IA.
     *
     * Se houver anexos selecionados, eles permanecem pendentes.
     */

    if (texto && RE_URGENCIA.test(n)) {
      criarMensagem('usuario', [texto], {
        arquivos: nomes
      });

      campo.value = '';

      responder({
        partes: TEXTO_URGENCIA
      });

      return;
    }

    if (texto && RE_CLINICO.test(n)) {
      criarMensagem('usuario', [texto], {
        arquivos: nomes
      });

      campo.value = '';

      responder({
        partes: TEXTO_LIMITE_CLINICO,
        acoes: [
          acaoAbrirSecao('medicacoes', 'Ver Medicações'),
          acaoRegistrarComoRelato(texto, 'Registrar como dúvida')
        ]
      });

      return;
    }

    /*
     * Solicitações de registro e relatos de sintomas continuam
     * utilizando o fluxo local de confirmação.
     *
     * Quando existem anexos, a mensagem segue para a Gemini.
     */

    if (
      !pendentes.length &&
      texto &&
      (
        RE_ADICIONAR.test(n) ||
        (RE_SINTOMA.test(n) && !ehPergunta)
      )
    ) {
      criarMensagem('usuario', [texto]);
      campo.value = '';

      responder(escolherResposta(texto));
      return;
    }

    /*
     * Se a pessoa pediu um documento, mas não selecionou nenhum,
     * mostramos a orientação para anexar.
     */

    if (!pendentes.length && texto && RE_DOCUMENTO.test(n)) {
      criarMensagem('usuario', [texto]);
      campo.value = '';

      responder(respostaDocumento(
        n.indexOf('receita') !== -1 ? 'receita' : 'documento'
      ));

      return;
    }

    const textoVisivel = texto ||
      (nomes.length === 1
        ? 'Enviei um arquivo.'
        : 'Enviei ' + nomes.length + ' arquivos.');

    criarMensagem('usuario', [textoVisivel], {
      arquivos: nomes
    });

    campo.value = '';

    aguardandoGemini = true;
    campo.disabled = true;

    try {
      /*
       * Primeiro processa os arquivos selecionados.
       * O arquivo original continua apenas no navegador.
       */

      for (const a of pendentes) {
        a.erroExtracao = null;
        a.textoExtraido = null;

        if (a.tipo === 'pdf') {
          a.statusLeitura = 'extraindo texto';

          try {
            a.textoExtraido = await extrairTextoPDF(a.arquivo);

            a.statusLeitura = a.textoExtraido
              ? 'texto extraído'
              : 'nenhum texto encontrado';

          } catch (erro) {
            a.erroExtracao = erro.message;
            a.statusLeitura = 'falha na leitura';
          }

        } else if (a.tipo === 'docx') {
          a.statusLeitura = 'extraindo texto';

          try {
            a.textoExtraido = await extrairTextoDOCX(a.arquivo);

            a.statusLeitura = a.textoExtraido
              ? 'texto extraído'
              : 'nenhum texto encontrado';

          } catch (erro) {
            a.erroExtracao = erro.message;
            a.statusLeitura = 'falha na leitura';
          }

        } else if (a.tipo === 'img') {
          a.statusLeitura = 'extraindo texto';

          try {
            a.textoExtraido = await extrairTextoImagem(
              a.arquivo
            );

            a.statusLeitura = a.textoExtraido
              ? 'texto extraído'
              : 'nenhum texto encontrado';

          } catch (erro) {
            a.erroExtracao = erro.message;
            a.statusLeitura = 'falha na leitura';
          }

        } else {
          a.statusLeitura = 'formato não reconhecido';
        }

        a.estado = 'enviado';
      }

      desenharAnexos();
      atualizarSecaoAberta();

      /*
       * Se a pessoa enviou apenas arquivos, a Susie recebe uma
       * solicitação padrão para analisar o texto extraído.
       */

      let textoEnviar = texto;

      if (!textoEnviar && pendentes.length) {
        textoEnviar =
          'Analise o conteúdo textual dos documentos anexados. ' +
          'Identifique a origem de cada informação e informe claramente ' +
          'quando não houver texto extraído. Não faça diagnóstico nem ' +
          'recomende alterações no tratamento.';
      }

      await window.susieAuthReady;

      if (!window.supabaseClient?.functions?.invoke) {
        throw new Error(
          'A integração do Supabase não está disponível.'
        );
      }

      /*
       * Envia a mensagem, o histórico e o contexto dos anexos
       * para a Edge Function susie-chat.
       */

      const { data, error } =
        await window.supabaseClient.functions.invoke(
          'susie-chat',
          {
            body: {
              message: textoEnviar,
              history: historicoGemini.slice(-12),
              context: montarContextoGemini(pendentes)
            }
          }
        );

      if (error) throw error;

      if (data?.error) {
        throw new Error(data.error);
      }

      if (!data?.answer || typeof data.answer !== 'string') {
        throw new Error(
          'Resposta inválida da inteligência artificial.'
        );
      }

      susieDiz([data.answer]);

      historicoGemini.push(
        { role: 'user', text: textoEnviar },
        { role: 'model', text: data.answer }
      );

      if (historicoGemini.length > 12) {
        historicoGemini.splice(
          0,
          historicoGemini.length - 12
        );
      }

    } catch (erro) {
      console.error(
        'Erro na conversa com a Susie:',
        erro
      );

      susieDiz([
        'Não consegui concluir a consulta neste momento. Se um texto foi extraído, ele permanece apenas nesta sessão do navegador. Você pode tentar novamente. O arquivo original não foi enviado ao Supabase.'
      ]);

    } finally {
      aguardandoGemini = false;
      campo.disabled = false;
      campo.focus();
      atualizarSecaoAberta();
    }
  }

  /* --- Atalhos --- */

  function atalhoDocumento(tipo) {
    const rotulo = tipo === 'receita'
      ? 'Adicionar receita'
      : 'Adicionar documento';

    const pendentes = arquivos.filter(function (a) {
      return a.estado === 'pendente';
    });

    if (!pendentes.length) {
      criarMensagem('usuario', [rotulo]);
      responder(respostaDocumento(tipo));
      $('campo-arquivo').click();
      return;
    }

    campo.value = tipo === 'receita'
      ? 'Leia o conteúdo textual da receita anexada e explique o que está escrito, identificando o documento como origem. Não faça diagnóstico nem recomende mudanças no tratamento.'
      : 'Leia o conteúdo textual do documento anexado e explique as informações, identificando a origem. Não faça diagnóstico nem recomende mudanças no tratamento.';

    enviarMensagem();
  }

  function atalhoHistorico() {
    criarMensagem('usuario', ['Consultar histórico']);
    responder(respostaHistorico());
  }

  function iniciarAtalhos() {
    Array.prototype.forEach.call(
      document.querySelectorAll('.atalho'),
      function (b) {
        b.addEventListener('click', function () {
          const qual = b.dataset.atalho;

          if (qual === 'voz') iniciarDitadoMensagem();
          else if (qual === 'relato') abrirRelato('');
          else if (qual === 'receita') atalhoDocumento('receita');
          else if (qual === 'documento') atalhoDocumento('documento');
          else if (qual === 'historico') atalhoHistorico();
        });
      }
    );
  }

  function iniciarConversa() {
    $('chat-quem').textContent = ehPaciente
      ? EU.nome + ' · Paciente'
      : EU.nome + ' · Acompanhante de ' + PAC.nome;

    $('form-chat').addEventListener('submit', function (e) {
      e.preventDefault();
      enviarMensagem();
    });

    campo.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        enviarMensagem();
      }
    });

    const abertura = ehPaciente
      ? [
          'Olá, ' + EU.primeiroNome +
          '! Eu sou a Susie. Posso ajudar você a consultar as informações disponíveis sobre a sua internação e registrar o que você sentir, observar ou quiser guardar.',
          'Tudo aqui é uma demonstração, com dados fictícios. Experimente perguntar: “Como funciona a linha do tempo?”'
        ]
      : [
          'Olá, ' + EU.primeiroNome +
          '! Eu sou a Susie. Você está acompanhando ' + PAC.nome +
          '. Posso ajudar a consultar as informações disponíveis e registrar o que você observar ou quiser guardar.',
          'Tudo aqui é uma demonstração, com dados fictícios. Experimente perguntar: “Como funciona a linha do tempo?”'
        ];

    susieDiz(abertura, null, true);
  }


  const relatoBox = $('relato-box');
  const botaoMic = $('botao-mic');

  let estadoRelato = null;
  let temporizadorEscuta = null;

  const ReconhecimentoVoz =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let reconhecimentoVoz = null;


function iniciarDitadoMensagem() {
  if (!ReconhecimentoVoz) {
    alert(
      'Seu navegador não oferece suporte ao reconhecimento de voz. ' +
      'Tente usar o Google Chrome ou Microsoft Edge.'
    );
    return;
  }

  if (reconhecimentoVoz) {
    reconhecimentoVoz.stop();
    return;
  }

  reconhecimentoVoz = new ReconhecimentoVoz();

  reconhecimentoVoz.lang = 'pt-BR';
  reconhecimentoVoz.continuous = false;
  reconhecimentoVoz.interimResults = true;

  const campoMensagem = $('campo-mensagem');
  const textoAnterior = campoMensagem.value.trim();

  let textoReconhecido = '';

  botaoMic.setAttribute('aria-pressed', 'true');
  botaoMic.classList.add('ativo');

  reconhecimentoVoz.onresult = function (evento) {
    let textoParcial = '';

    for (let i = evento.resultIndex; i < evento.results.length; i++) {
      const resultado = evento.results[i];

      if (resultado.isFinal) {
        textoReconhecido += resultado[0].transcript + ' ';
      } else {
        textoParcial += resultado[0].transcript;
      }
    }

    campoMensagem.value = (
      textoAnterior + ' ' + textoReconhecido + textoParcial
    ).trim();

    campoMensagem.dispatchEvent(new Event('input', {
      bubbles: true
    }));
  };

  reconhecimentoVoz.onerror = function (evento) {
    console.error('Erro no reconhecimento de voz:', evento.error);

    if (evento.error === 'not-allowed') {
      alert('Permita o acesso ao microfone para usar a transcrição.');
    } else if (evento.error === 'no-speech') {
      console.log('Nenhuma fala foi identificada.');
    }
  };

  reconhecimentoVoz.onend = function () {
    reconhecimentoVoz = null;
    botaoMic.setAttribute('aria-pressed', 'false');
    botaoMic.classList.remove('ativo');
    campoMensagem.focus();
  };

  reconhecimentoVoz.start();
}
  const FALA_EXEMPLO = ehPaciente
    ? 'Susie, por favor, adicione que estou com dor.'
    : 'Susie, por favor, adicione que ' +
      PAC.primeiroNome + ' está com dor.';

  const RELATO_EXEMPLO = ehPaciente
    ? 'Estou com dor.'
    : PAC.nome + ' está com dor.';

  function definirTituloRelato(texto, nomeIcone) {
    const t = $('relato-titulo');

    t.textContent = '';
    t.appendChild(icone(nomeIcone));
    t.appendChild(document.createTextNode(texto));
  }

  function notaDeAutoria() {
    return 'Será identificado como ' + perfil.relato +
      ', por ' + EU.nome +
      '. É uma informação pessoal e não avisa a equipe automaticamente. ' +
      'Se for urgente, chame a equipe pela campainha do quarto.';
  }

  function abrirVoz() {
    if (estadoRelato === 'ouvindo') {
      finalizarEscuta();
      return;
    }

    reiniciarRelato();

    estadoRelato = 'ouvindo';
    relatoBox.hidden = false;

    definirTituloRelato('Ouvindo…', 'mic');

    $('relato-ouvindo').hidden = false;
    $('relato-edicao').hidden = true;

    $('relato-nota-voz').textContent =
      'Simulação: nesta demonstração não há reconhecimento de voz real. ' +
      'Exemplo do que a Susie poderia ouvir: “' + FALA_EXEMPLO + '”';

    botaoMic.setAttribute('aria-pressed', 'true');

    $('relato-status').textContent =
      'Ouvindo. Esta é uma simulação.';

    $('relato-parar').focus();

    temporizadorEscuta = window.setTimeout(
      finalizarEscuta,
      3500
    );
  }

  function finalizarEscuta() {
    window.clearTimeout(temporizadorEscuta);

    estadoRelato = 'revisar';

    botaoMic.setAttribute('aria-pressed', 'false');

    definirTituloRelato('Revisar relato', 'relato');

    $('relato-ouvindo').hidden = true;
    $('relato-edicao').hidden = false;

    $('relato-ouvido').hidden = false;

    $('relato-ouvido').textContent =
      'Você disse: “' + FALA_EXEMPLO +
      '” (exemplo da simulação)';

    $('relato-label').textContent =
      'Revise o texto antes de adicionar';

    $('relato-texto').value = RELATO_EXEMPLO;
    $('relato-nota').textContent = notaDeAutoria();

    $('relato-status').textContent =
      'Revisar relato. Confira o texto e escolha adicionar ou descartar.';

    $('relato-texto').focus();
  }

  let relatoEmEdicao = null;

 function abrirRelato(textoInicial, idEdicao) {
    relatoEmEdicao = idEdicao || null;
    reiniciarRelato();

    estadoRelato = 'escrever';
    relatoBox.hidden = false;

    definirTituloRelato('Adicionar relato', 'relato');

    $('relato-ouvindo').hidden = true;
    $('relato-edicao').hidden = false;
    $('relato-ouvido').hidden = true;

    $('relato-label').textContent = 'Escreva o relato';
    $('relato-texto').value = textoInicial || '';
    $('relato-nota').textContent = notaDeAutoria();

    $('relato-status').textContent =
      'Adicionar relato. Escreva o texto e confirme.';

    relatoBox.scrollIntoView({ block: 'nearest' });
    $('relato-texto').focus();
  }

  function reiniciarRelato() {
    window.clearTimeout(temporizadorEscuta);

    estadoRelato = null;
    botaoMic.setAttribute('aria-pressed', 'false');
  }

  function fecharRelato(retornarFoco) {
    reiniciarRelato();
    relatoBox.hidden = true;

    if (retornarFoco) campo.focus();
  }

  function descartarRelato() {
    fecharRelato(true);

    anunciar(
      'Relato descartado. Nada foi adicionado à linha do tempo.'
    );
  }
   function editarRelato(id) {
  const registro = registros.find(function (r) {
    return r.id === id &&
      r.tipo === 'relato' &&
      r.origem === perfil.id;
  });

  if (!registro) {
    anunciar('Não foi possível localizar este relato.');
    return;
  }

  abrirRelato(registro.texto, registro.id);

  definirTituloRelato('Editar relato', 'relato');

  $('relato-label').textContent = 'Corrija o texto do relato';

  $('relato-status').textContent =
    'Editando relato. Confira o texto e confirme as alterações.';
}
let relatoParaExcluir = null;

function excluirRelato(id) {
  const registro = registros.find(function (r) {
    return r.id === id &&
      r.tipo === 'relato' &&
      r.origem === perfil.id &&
      String(r.id).indexOf('novo-') === 0;
  });

  if (!registro) {
    anunciar('Não foi possível localizar este relato.');
    return;
  }

  relatoParaExcluir = id;

  const confirmacao = $('confirmacao-exclusao');

  confirmacao.hidden = false;

  $('confirmacao-confirmar').focus();
}
function confirmarExclusaoRelato() {
  if (!relatoParaExcluir) return;

  const indice = registros.findIndex(function (r) {
    return r.id === relatoParaExcluir &&
      r.tipo === 'relato' &&
      r.origem === perfil.id;
  });

  if (indice === -1) {
    fecharConfirmacaoExclusao();
    anunciar('Não foi possível localizar este relato.');
    return;
  }

  registros.splice(indice, 1);

  fecharConfirmacaoExclusao();

  renderLinhaDoTempo();
  atualizarSecaoAberta();

  anunciar('Relato excluído da linha do tempo.');
}

function fecharConfirmacaoExclusao() {
  relatoParaExcluir = null;

  $('confirmacao-exclusao').hidden = true;
}
  function confirmarRelato() {
    const texto = $('relato-texto').value.trim();

    if (!texto) {
      $('relato-status').textContent =
        'O relato está vazio. Escreva algo antes de adicionar.';

      $('relato-texto').focus();
      return;
    }
    if (relatoEmEdicao) {
      const registro = registros.find(function (r) {
        return r.id === relatoEmEdicao &&
          r.tipo === 'relato' &&
          r.origem === perfil.id;
      });

      if (!registro) {
        $('relato-status').textContent =
          'Não foi possível localizar este relato.';

        return;
      }

      registro.texto = texto;
      registro.hora = horaAgora();

      const idAtualizado = registro.id;

      relatoEmEdicao = null;

      filtroAtual = 'todos';

      Array.prototype.forEach.call(
        document.querySelectorAll('.filtro__botao'),
        function (b) {
          b.setAttribute(
            'aria-pressed',
            b.dataset.filtro === 'todos' ? 'true' : 'false'
          );
        }
      );

      renderLinhaDoTempo(idAtualizado);
      atualizarSecaoAberta();
      fecharRelato(true);

      anunciar('Relato atualizado com sucesso.');

      return;
    }
    contadorNovos += 1;

    const novo = {
      id: 'novo-' + contadorNovos,
      origem: perfil.id,
      tipo: 'relato',
      dia: 0,
      hora: horaAgora(),
      titulo: perfil.selo,
      texto: texto,
      autor: {
        nome: EU.nome,
        papel: perfil.id
      },
      ordem: 100000 + contadorNovos
    };

    registros.push(novo);

    filtroAtual = 'todos';

    Array.prototype.forEach.call(
      document.querySelectorAll('.filtro__botao'),
      function (b) {
        b.setAttribute(
          'aria-pressed',
          b.dataset.filtro === 'todos' ? 'true' : 'false'
        );
      }
    );

    renderLinhaDoTempo(novo.id);
    atualizarSecaoAberta();

    fecharRelato(true);

    anunciar(
      'Relato adicionado à linha do tempo como ' +
      perfil.relato + '.'
    );

    const item = $('reg-' + novo.id);

    if (item && item.scrollIntoView) {
      item.scrollIntoView({ block: 'nearest' });
    }

    susieDiz([
      'Pronto! Adicionei o seu texto à linha do tempo como ' +
      perfil.relato + ', às ' + novo.hora + '.',
      'Lembre-se: é uma informação pessoal e não avisa a equipe. ' +
      'Se precisar de ajuda agora, use a campainha do quarto.' +
      (ehTelaGrande()
        ? ''
        : ' Você encontra o relato na aba “Linha do tempo”.')
    ]);
  }

  function iniciarRelato() {
   botaoMic.addEventListener('click', iniciarDitadoMensagem);

    $('relato-parar').addEventListener(
      'click',
      finalizarEscuta
    );

    $('relato-confirmar').addEventListener(
      'click',
      confirmarRelato
    );

    $('relato-descartar').addEventListener(
      'click',
      descartarRelato
    );

    $('relato-fechar').addEventListener(
      'click',
      descartarRelato
    );
    $('confirmacao-confirmar').addEventListener(
      'click',
      confirmarExclusaoRelato
    );

    $('confirmacao-cancelar').addEventListener(
      'click',
      fecharConfirmacaoExclusao
    );
    relatoBox.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') descartarRelato();
    });
  }

  /* ------------------------------------------------------------------------
     8. ANEXOS
     Arquivos originais ficam no navegador.
     PDFs, DOCX e imagens podem ter texto extraído por OCR.
     ------------------------------------------------------------------------ */

  const MAX_PENDENTES = 5;
  const MAX_MB = 15;
  const LIMITE_TEXTO_DOCUMENTO = 12000;

  /* --- Extração de texto de PDF com OCR --- */

  async function extrairTextoPDF(arquivo) {
    if (!window.pdfjsLib) {
      throw new Error(
        'A biblioteca de leitura de PDF não foi carregada.'
      );
    }

    if (!window.Tesseract) {
      throw new Error(
        'A biblioteca OCR não foi carregada.'
      );
    }

    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

    const dados = await arquivo.arrayBuffer();

    const pdf = await window.pdfjsLib
      .getDocument({ data: dados })
      .promise;

    let textoCompleto = '';

    for (
      let pagina = 1;
      pagina <= pdf.numPages;
      pagina++
    ) {
      const paginaAtual = await pdf.getPage(pagina);
      const conteudo = await paginaAtual.getTextContent();

      let textoPagina = conteudo.items
        .map(function (item) {
          return item.str || '';
        })
        .join(' ')
        .trim();

      // Se não houver texto selecionável, utiliza OCR.
      if (!textoPagina) {
        const escala = 1.5;

        const viewport = paginaAtual.getViewport({
          scale: escala
        });

        const canvas = document.createElement('canvas');
        const contexto = canvas.getContext('2d');

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await paginaAtual.render({
          canvasContext: contexto,
          viewport: viewport
        }).promise;

        const resultadoOCR = await window.Tesseract.recognize(
          canvas,
          'por'
        );

        textoPagina = resultadoOCR.data.text.trim();

        canvas.width = 0;
        canvas.height = 0;
      }

      textoCompleto += textoPagina + '\n';

      if (textoCompleto.length >= LIMITE_TEXTO_DOCUMENTO) {
        textoCompleto = textoCompleto.slice(
          0,
          LIMITE_TEXTO_DOCUMENTO
        );

        break;
      }
    }

    return textoCompleto.trim();
  }

  /* --- Extração de texto de DOCX --- */

  async function extrairTextoDOCX(arquivo) {
    if (!window.mammoth) {
      throw new Error(
        'A biblioteca de leitura de DOCX não foi carregada.'
      );
    }

    const dados = await arquivo.arrayBuffer();

    const resultado = await window.mammoth.extractRawText({
      arrayBuffer: dados
    });

    return (resultado.value || '')
      .slice(0, LIMITE_TEXTO_DOCUMENTO)
      .trim();
  }

  /* --- Extração de texto de imagens com OCR --- */

  async function extrairTextoImagem(arquivo) {
    if (!window.Tesseract) {
      throw new Error(
        'A biblioteca OCR não foi carregada.'
      );
    }

    const resultado = await window.Tesseract.recognize(
      arquivo,
      'por'
    );

    return resultado.data.text
      .trim()
      .slice(0, LIMITE_TEXTO_DOCUMENTO);
  }

  /* --- Identificação do tipo de arquivo --- */

  function tipoDoArquivo(f) {
    const nome = f.name.toLowerCase();

    if (
      f.type === 'application/pdf' ||
      /\.pdf$/.test(nome)
    ) {
      return 'pdf';
    }

    if (
      f.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      /\.docx$/.test(nome)
    ) {
      return 'docx';
    }

    if (
      /^image\/(png|jpeg)$/.test(f.type) ||
      /\.(png|jpe?g)$/.test(nome)
    ) {
      return 'img';
    }

    return null;
  }

  /* --- Adicionar arquivos --- */

  function adicionarArquivos(lista) {
    const aceitos = [];

    Array.prototype.forEach.call(lista, function (f) {
      const tipo = tipoDoArquivo(f);

      const pendentes = arquivos.filter(function (a) {
        return a.estado === 'pendente';
      }).length;

      if (!tipo) {
        susieDiz([
          'Não consegui adicionar “' + f.name +
          '”: aceito somente PDF, DOCX, PNG ou JPG.'
        ], null, true);

        return;
      }

      if (f.size > MAX_MB * 1024 * 1024) {
        susieDiz([
          'O arquivo “' + f.name +
          '” é grande demais para esta demonstração (máximo de ' +
          MAX_MB + ' MB).'
        ], null, true);

        return;
      }

      if (pendentes >= MAX_PENDENTES) {
        susieDiz([
          'Você já selecionou ' + MAX_PENDENTES +
          ' arquivos pendentes. Envie ou remova algum antes de adicionar outro.'
        ], null, true);

        return;
      }

      contadorArquivos += 1;

      arquivos.push({
        id: contadorArquivos,
        arquivo: f,
        nome: f.name,
        tipo: tipo,
        url: URL.createObjectURL(f),
        estado: 'pendente',
        textoExtraido: null,
        erroExtracao: null,
        statusLeitura: 'não processado'
      });

      aceitos.push(f.name);
    });

    desenharAnexos();
    atualizarSecaoAberta();

    if (aceitos.length) {
      anunciar(
        aceitos.length === 1
          ? 'Arquivo adicionado: ' + aceitos[0] + '.'
          : aceitos.length + ' arquivos adicionados.'
      );
    }
  }

  /* --- Remover arquivo --- */

  function removerArquivo(id) {
    const i = arquivos.findIndex(function (a) {
      return a.id === id;
    });

    if (i === -1) return;

    const nome = arquivos[i].nome;

    URL.revokeObjectURL(arquivos[i].url);
    arquivos.splice(i, 1);

    desenharAnexos();
    atualizarSecaoAberta();

    anunciar('Arquivo removido: ' + nome + '.');
    campo.focus();
  }

  /* --- Desenhar anexos selecionados --- */

  function desenharAnexos() {
    const ul = $('anexos');

    ul.textContent = '';

    const pendentes = arquivos.filter(function (a) {
      return a.estado === 'pendente';
    });

    ul.hidden = pendentes.length === 0;

    pendentes.forEach(function (a) {
      const previa = el('span', {
        class: 'anexo__previa'
      });

      if (a.tipo === 'img') {
        previa.appendChild(el('img', {
          src: a.url,
          alt: ''
        }));

      } else {
        previa.appendChild(
          document.createTextNode(
            a.tipo === 'pdf' ? 'PDF' : 'DOCX'
          )
        );
      }

      ul.appendChild(el('li', {
        class: 'anexo'
      }, [
        previa,

        el('span', {
          class: 'anexo__info'
        }, [
          el('span', {
            class: 'anexo__nome',
            texto: a.nome,
            title: a.nome
          }),

          el('span', {
            class: 'anexo__meta',
            texto:
              (a.tipo === 'pdf'
                ? 'PDF'
                : a.tipo === 'docx'
                  ? 'DOCX'
                  : 'Imagem') +
              ' · ' + tamanho(a.arquivo.size)
          })
        ]),

        el('a', {
          class: 'anexo__ver',
          href: a.url,
          target: '_blank',
          rel: 'noopener',
          'aria-label': 'Visualizar ' + a.nome + ' (abre em nova aba)'
        }, [
          icone('olho'),
          'Ver'
        ]),

        el('button', {
          type: 'button',
          class: 'icone-botao',
          'aria-label': 'Remover ' + a.nome,
          onclick: function () {
            removerArquivo(a.id);
          }
        }, [
          icone('lixeira')
        ])
      ]));
    });
  }

  /* --- Inicializar anexos --- */

  function iniciarAnexos() {
    const entrada = $('campo-arquivo');

    $('botao-anexar').addEventListener('click', function () {
      entrada.click();
    });

    entrada.addEventListener('change', function () {
      if (entrada.files && entrada.files.length) {
        adicionarArquivos(entrada.files);
      }

      entrada.value = '';
    });
  }

  /* ------------------------------------------------------------------------
     9. ABAS DO CELULAR
     No computador as três áreas aparecem juntas.
     ------------------------------------------------------------------------ */

  function mudarAba(idPainel, moverFoco) {
    ['conversa', 'linha-tempo', 'painel-menu'].forEach(function (id) {
      $(id).classList.toggle('is-ativo', id === idPainel);
    });

    Array.prototype.forEach.call(
      document.querySelectorAll('.abas__botao'),
      function (b) {
        b.setAttribute(
          'aria-pressed',
          b.dataset.aba === idPainel ? 'true' : 'false'
        );
      }
    );

    if (moverFoco) {
      $(idPainel).focus({ preventScroll: true });
    }
  }

  function iniciarAbas() {
    Array.prototype.forEach.call(
      document.querySelectorAll('.abas__botao'),
      function (b) {
        b.addEventListener('click', function () {
          mudarAba(b.dataset.aba, true);
        });
      }
    );
  }

  /* ------------------------------------------------------------------------
     10. INÍCIO
     ------------------------------------------------------------------------ */

  document.title = (ehPaciente ? 'Paciente' : 'Acompanhante') +
    ' – Plataforma – Susie';

  iniciarMenu();
  iniciarFiltro();
  iniciarAtalhos();
  iniciarConversa();
  iniciarRelato();
  iniciarAnexos();
  iniciarAbas();

  renderLinhaDoTempo();

})();