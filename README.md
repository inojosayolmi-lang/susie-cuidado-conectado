# Susie – Cuidado Conectado

Protótipo demonstrativo criado para o 1º Hackathon Tech Girls (tema: Saúde Pública).
HTML, CSS e JavaScript puros, sem build. **Todos os dados são fictícios.**

## Como abrir

- Dê dois cliques em `index.html`; ou
- No VS Code: abra a pasta `SUSIE`, clique com o botão direito em `index.html` e use **Open with Live Server** (extensão opcional).

## Estrutura

```
SUSIE/
├── index.html           ← 1ª etapa: página inicial
├── acesso.html          ← 2ª etapa: tela de acesso ("Sou paciente" / "Sou acompanhante")
├── plataforma.html      ← 3ª etapa: plataforma principal (3 colunas)
├── css/style.css        ← cores, tipografia e layout (variáveis no topo do arquivo)
├── css/acesso.css       ← estilos exclusivos da tela de acesso (carregar depois do style.css)
├── css/plataforma.css   ← estilos exclusivos da plataforma (carregar depois do style.css)
├── js/script.js         ← ano do rodapé e comportamento do botão "Conheça a Susie"
├── js/acesso.js         ← escolha do perfil e botão "Continuar"
├── js/dados-demo.js     ← TODOS os dados fictícios (paciente, acompanhante, medicações, registros)
├── js/plataforma.js     ← menu, conversa, voz (simulada), relatos, anexos e linha do tempo
└── assets/
    ├── logo.png         ← logo completa (fundo transparente, para fundos roxos escuros)
    ├── logo-icone.png   ← coração da logo (usado no cabeçalho)
    ├── logo-nome.png    ← "Susie" da logo (usado no cabeçalho)
    ├── personagem.png   ← personagem (recorte sem o texto da logo)
    ├── personagem.webp  ← mesma imagem, mais leve (o navegador escolhe sozinho)
    └── favicon.png
```

## Fluxo

`index.html` → botão "Conheça a Susie" (destino em `ROTAS`, em `js/script.js`) → `acesso.html`
→ botão "Continuar" (destino em `PLATAFORMA`, em `js/acesso.js`) → `plataforma.html?perfil=paciente`
ou `plataforma.html?perfil=acompanhante`.

Não há login nem banco de dados: o perfil segue pela URL. Se `plataforma.html` for aberta sem
perfil (ou com um perfil inválido), a página pede para voltar à tela de acesso.

## Plataforma (3ª etapa)

Três áreas:

1. **Esquerda – Funcionalidades:** Visão geral, Meu perfil, Meu histórico, Medicações, Documentos e
   Acompanhante. O conteúdo abre no próprio painel, com o botão "Voltar ao menu".
2. **Centro – Converse com a Susie:** conversa com respostas programadas (sem IA), atalhos, campo de
   texto, microfone (demonstração visual), anexos de PDF/PNG/JPG e relatos.
3. **Direita – Linha do tempo:** separa **registros oficiais da equipe** (borda roxa sólida) de
   **relatos pessoais** (borda tracejada, fundo amarelado). Medicações *prescritas* ficam em
   "Medicações"; na linha do tempo só aparecem as *administradas* (registro da equipe).

No celular as três áreas viram abas (Conversa, Linha do tempo, Menu); a conversa é a tela inicial.

### Limites desta versão

- Sem IA real, sem reconhecimento de voz real, sem servidor, sem banco de dados e sem autenticação.
- Arquivos anexados são lidos só no navegador e somem ao recarregar a página.
- A Susie não diagnostica, não prescreve, não altera doses e não substitui a equipe de saúde.
- Relatos pessoais nunca são tratados como registros oficiais e não avisam a equipe.

### Como editar o cenário da demonstração

Abra `js/dados-demo.js`: nomes, quarto, medicações prescritas e registros da linha do tempo estão ali.
O comportamento da tela fica em `js/plataforma.js`.

## Hospedagem (HostGator)

Envie o **conteúdo** da pasta `SUSIE` (não a pasta em si) para `public_html`, mantendo as subpastas.
