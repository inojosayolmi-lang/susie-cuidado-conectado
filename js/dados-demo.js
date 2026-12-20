
/* ==========================================================================
   Susie – Cuidado Conectado | Dados DEMONSTRATIVOS
   --------------------------------------------------------------------------
   ATENÇÃO: tudo neste arquivo é FICTÍCIO. Nenhum dado aqui pertence a uma
   pessoa, a um hospital ou a um prontuário reais.

   Este arquivo guarda informações demonstrativas da paciente e do
   acompanhante. A Susie é utilizada exclusivamente por eles.

   O paciente e o acompanhante decidem voluntariamente quais informações
   desejam adicionar à plataforma.

   Como ler os registros da linha do tempo:
   - origem: "paciente"     → informação adicionada pela paciente
             "acompanhante" → informação adicionada pelo acompanhante
   - dia:    0 = hoje, -1 = ontem
   - tipo:   "medicacao" | "procedimento" | "atualizacao" | "relato"

   IMPORTANTE:
   Os relatos são pessoais e não representam registros oficiais do hospital.
   Relatos sobre medicamentos não confirmam sua administração.
   ========================================================================== */

window.SUSIE_DEMO = {

  /* Pessoa internada (fictícia) ------------------------------------------- */
  paciente: {
    nome: 'Maria Souza',
    primeiroNome: 'Maria',
    idade: 58,
    unidade: 'Clínica Médica – Hospital Exemplo',
    quarto: '305',
    leito: 'B',
    internadaDesde: 'ontem, às 14:00',
    situacao: 'Internada para observação e acompanhamento',
    alergia: 'Penicilina (informação demonstrativa)'
  },

  /* Acompanhante autorizado (fictício) ------------------------------------ */
  acompanhante: {
    nome: 'Pedro Souza',
    primeiroNome: 'Pedro',
    relacao: 'Filho da paciente',
    autorizadoDesde: 'ontem, às 15:00',
    pode: [
      'Consultar as informações disponíveis para seu acompanhamento',
      'Adicionar relatos, observações e dúvidas à linha do tempo',
      'Adicionar informações que deseja compartilhar a partir de documentos',
      'Conversar com a Susie sobre as informações disponíveis'
    ],
    naoPode: []
  },

  /* Informações sobre medicamentos ----------------------------------------
     Dados demonstrativos transcritos pela paciente a partir de um documento
     fictício. Não representam uma prescrição validada pela Susie.

     Uma informação sobre medicamento não confirma que ele foi administrado.
     Os relatos na linha do tempo são pessoais e identificam quem os adicionou.
     ---------------------------------------------------------------------- */
  prescricoes: [
    {
      id: 'paracetamol',
      nome: 'Paracetamol',
      dose: '750 mg',
      frequencia: 'de 8 em 8 horas',
      via: 'via oral',
      proximaPrevista: '16:00'
    },
    {
      id: 'omeprazol',
      nome: 'Omeprazol',
      dose: '20 mg',
      frequencia: '1 vez ao dia, em jejum',
      via: 'via oral',
      proximaPrevista: null
    },
    {
      id: 'soro',
      nome: 'Soro fisiológico 0,9%',
      dose: '500 mL',
      frequencia: 'conforme informação presente no documento',
      via: 'via endovenosa',
      proximaPrevista: null
    }
  ],

  /* Linha do tempo (relatos demonstrativos) ------------------------------- */
  registros: [

    /* Ontem */
    {
      id: 'ont-entrada',
      origem: 'paciente',
      tipo: 'atualizacao',
      dia: -1,
      hora: '14:00',
      titulo: 'Relato sobre minha internação',
      texto: 'Registrei que fui internada para observação e acompanhamento.',
      autor: { nome: 'Maria Souza', papel: 'paciente' }
    },
    {
      id: 'ont-para',
      origem: 'paciente',
      tipo: 'medicacao',
      dia: -1,
      hora: '16:00',
      medId: 'paracetamol',
      titulo: 'Relato sobre Paracetamol 750 mg',
      texto: 'Registrei que recebi Paracetamol 750 mg neste horário. Esta informação é um relato pessoal, não uma confirmação oficial de administração.',
      autor: { nome: 'Maria Souza', papel: 'paciente' }
    },
    {
      id: 'ont-sono',
      origem: 'acompanhante',
      tipo: 'relato',
      dia: -1,
      hora: '22:40',
      titulo: 'Observação do acompanhante',
      texto: 'Observei que Maria teve dificuldade para dormir.',
      autor: { nome: 'Pedro Souza', papel: 'acompanhante' }
    },

    /* Hoje */
    {
      id: 'hoje-para0',
      origem: 'paciente',
      tipo: 'medicacao',
      dia: 0,
      hora: '00:00',
      medId: 'paracetamol',
      titulo: 'Relato sobre Paracetamol 750 mg',
      texto: 'Registrei que recebi Paracetamol 750 mg neste horário. Esta informação não representa confirmação oficial de administração.',
      autor: { nome: 'Maria Souza', papel: 'paciente' }
    },
    {
      id: 'hoje-ome',
      origem: 'paciente',
      tipo: 'medicacao',
      dia: 0,
      hora: '06:30',
      medId: 'omeprazol',
      titulo: 'Relato sobre Omeprazol 20 mg',
      texto: 'Registrei que recebi Omeprazol 20 mg neste horário. Esta informação não representa confirmação oficial de administração.',
      autor: { nome: 'Maria Souza', papel: 'paciente' }
    },
    {
      id: 'hoje-para8',
      origem: 'paciente',
      tipo: 'medicacao',
      dia: 0,
      hora: '08:00',
      medId: 'paracetamol',
      titulo: 'Relato sobre Paracetamol 750 mg',
      texto: 'Registrei que recebi Paracetamol 750 mg neste horário. Esta informação não representa confirmação oficial de administração.',
      autor: { nome: 'Maria Souza', papel: 'paciente' }
    },
    {
      id: 'hoje-tontura',
      origem: 'paciente',
      tipo: 'relato',
      dia: 0,
      hora: '09:15',
      titulo: 'Relato sobre tontura',
      texto: 'Senti tontura ao me levantar da cama.',
      autor: { nome: 'Maria Souza', papel: 'paciente' }
    },
    {
      id: 'hoje-coleta',
      origem: 'paciente',
      tipo: 'procedimento',
      dia: 0,
      hora: '10:30',
      titulo: 'Relato sobre coleta de sangue',
      texto: 'Registrei que foi realizada uma coleta de sangue para exames de rotina.',
      autor: { nome: 'Maria Souza', papel: 'paciente' }
    },
    {
      id: 'hoje-duvida',
      origem: 'acompanhante',
      tipo: 'relato',
      dia: 0,
      hora: '11:20',
      titulo: 'Dúvida do acompanhante',
      texto: 'Quando saem os resultados dos exames?',
      autor: { nome: 'Pedro Souza', papel: 'acompanhante' }
    },
    {
      id: 'hoje-atual',
      origem: 'paciente',
      tipo: 'atualizacao',
      dia: 0,
      hora: '13:00',
      titulo: 'Relato sobre os exames',
      texto: 'Registrei que fui informada de que os exames estão em análise.',
      autor: { nome: 'Maria Souza', papel: 'paciente' }
    }
  ]
};
