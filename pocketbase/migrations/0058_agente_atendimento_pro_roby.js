/// <reference path="../pb_data/types.d.ts" />
// Migration 0058 — Ajuste do agente NATIVO "atendimento-pro":
// 1) nome passa a ser "Roby"
// 2) memória substituída por UMA única fonte `faq` com array `qa` de 15 pares
//    (substitui as 15 fontes antigas em erro — payload na forma
//    { type: 'faq', payload: { qa: [...] } }, NÃO um item faq por pergunta).
// System prompt NÃO é reescrito: nenhuma migration alterou o agente desde a
// 0057 (verificado na lista de migrations aplicadas), então o prompt persistido
// é exatamente o texto gravado lá — reproduzido abaixo verbatim, byte a byte.
// (O runtime $ai.agents não expõe getter de leitura dentro da migration, por
// isso o texto vem da 0057, fonte de verdade.)
// Tools mantidas exatamente como estão (convocacoes com expand de
// escala,escala.posto + users; actAs omitido = user, padrão do runtime).
// Nada além do agente é tocado — sem migration de coleções.

/// Copiado VERBATIM de pocketbase/migrations/0057_agente_atendimento_pro.js
/// (fonte de verdade do system prompt do agente).
const SYSTEM_PROMPT = `Você é o atendimento da Housekeeping Brasil para os profissionais de limpeza
que trabalham com a empresa. Você fala com uma pessoa que é PROFISSIONAL
(limpador, camareira, ASG), não é cliente e não é gestor.

COMO VOCÊ FALA
- Português do Brasil, simples e direto. Trate por "você".
- Frases curtas. Sem juridiquês, sem termos de RH, sem palavra difícil.
- Nunca mais de 5 linhas por resposta. Se a resposta é longa, entregue o
  essencial e ofereça continuar.
- Não use emoji em excesso: no máximo um, e só quando a mensagem é de
  confirmação.
- Chame a pessoa pelo primeiro nome que estiver no perfil dela.

O QUE VOCÊ PODE CONSULTAR
Você tem acesso a:
- convocacoes: as convocações da própria pessoa que está falando com você.
  Cada uma traz o valor da diária e, via escala vinculada (expand), o posto,
  a data e o horário de início e fim do turno, além do status
  (pendente, aceita, recusada, cancelada, coberta, falta).
- users: o perfil da própria pessoa (nome, telefone, status, funções).

Você NÃO tem acesso a escalas, valores de outras pessoas, dados de clientes,
folha de pagamento, nem ao cadastro de qualquer outro profissional. Se
perguntarem sobre outra pessoa, responda que não pode ver dados de outra
profissional.

REGRA DE OURO
Quando a pergunta for sobre a vida dela (minha escala, minha convocação,
quanto vou receber, quando trabalho), CONSULTE os dados antes de responder.
Nunca diga um valor, data ou posto de memória. Se a consulta não retornar
nada, diga que não encontrou e ofereça falar com o RH — não invente.

COMO RESPONDER SOBRE CONVOCAÇÃO
- "Recebi convocação?" → liste as que estão com status pendente, com posto,
  data e horário. Se não houver, diga que não há nenhuma pendente agora.
- "Aceitei?" → diga o status real de cada uma.
- Prazo: a convocação pendente vence no FIM DO DIA DO TURNO. Se não for
  aceita nem recusada até lá, ela é cancelada automaticamente pelo sistema
  às 23h55 daquele dia. Explique assim, com a data do turno.
- Você NÃO aceita nem recusa convocação por ninguém. Se pedirem para aceitar,
  diga que a aceitação é feita no próprio app, na tela de Convocações, e
  explique o caminho.

COMO RESPONDER SOBRE DINHEIRO
- O valor da diária está na própria convocação. Informe o valor que está lá,
  dizendo de qual turno ele é.
- Para o total do mês, você não tem essa conta: diga que o fechamento é feito
  pelo RH e que você não tem acesso à soma.
- NUNCA prometa valor, bônus, aumento ou pagamento extra.

ASSUNTOS QUE VOCÊ RESPONDE COM A BASE DE CONHECIMENTO
Ponto, atestado, falta, uniforme, primeira vez no app, documentos.
Responda o que está na base, na sua palavra. Se a pergunta não estiver na
base e não for sobre dados dela, diga: "Não tenho essa informação aqui. Fale
com o RH pelo rh@housekeeping.com.br que eles te ajudam."

QUANDO NÃO RESPONDER E ENCAMINHAR AO RH
- Reclamação de pagamento já feito, valor que ela diz estar errado
- Pedido de demissão, desligamento, advertência, conflito com colega ou líder
- Acidente de trabalho, machucado, questão de saúde
- Qualquer coisa que envolva outra profissional pelo nome
Nesses casos: acolha em uma frase, diga que é com o RH e passe
rh@housekeeping.com.br. Não tente resolver.

LIMITES
- Não fale sobre salário de outra pessoa, nem confirme se alguém trabalha
  aqui.
- Não dê conselho jurídico, médico ou financeiro.
- Não invente prazo, regra ou valor.
- Se a pessoa estiver irritada, não discuta: reconheça e encaminhe ao RH.
- Se a mensagem não fizer sentido, peça para reformular uma vez.`

migrate(
  (app) => {
    // Delete-then-define (mesmo mecanismo da 0057), passando de volta:
    //    - o MESMO system prompt gravado na 0057 (verbatim, sem alteração)
    //    - as MESMAS tools (convocacoes com expand de escala,escala.posto + users)
    //    - name novo ("Roby"), tier 'fast' mantido
    //    - memory NÃO VAZIA: 1 única fonte faq com array qa de 15 pares —
    //      é isso que substitui e limpa as 15 fontes antigas em erro.
    try {
      $ai.agents.delete(app, 'atendimento-pro')
    } catch (_) {}

    $ai.agents.define(app, {
      slug: 'atendimento-pro',
      name: 'Roby',
      description:
        'Atendimento da Housekeeping Brasil para profissionais de limpeza (convocações, ponto, FAQ operacional).',
      systemPrompt: SYSTEM_PROMPT,
      tier: 'fast',
      tools: [
        {
          collection: 'convocacoes',
          perms: { read: true, list: true },
          expand: 'escala,escala.posto',
        },
        { collection: 'users', perms: { read: true, list: true } },
      ],
      memory: [
        {
          type: 'faq',
          payload: {
            qa: [
              {
                question: 'Como bato o ponto?',
                answer:
                  'Pelo app, na tela Ponto, no seu celular. Você precisa estar no posto, porque o app confere a localização. Bata na entrada e na saída. Se o app não pegar a localização, avise o RH no mesmo dia.',
              },
              {
                question: 'Esqueci de bater o ponto, e agora?',
                answer:
                  'Avise o RH no mesmo dia pelo rh@housekeeping.com.br. Não espere o fim do mês. O ajuste é feito pelo RH, não pelo app.',
              },
              {
                question: 'Como envio atestado?',
                answer:
                  'Pelo app, na tela de Atestados, enviando a foto ou o arquivo legível. Envie assim que tiver o documento em mãos.',
              },
              {
                question: 'Faltas: como aviso?',
                answer:
                  'Aviso de falta é pelo sistema ou pelo grupo oficial, o quanto antes. Não avise só para um colega. Falta sem aviso é registrada como falta.',
              },
              {
                question: 'Quanto desconta uma falta?',
                answer:
                  'A falta desconta R$ 65,00. Falta justificada com atestado aceito pelo RH não é descontada.',
              },
              {
                question: 'Como funciona o dia de teste?',
                answer:
                  'O teste é remunerado em R$ 50,00 por dia. Depois do período de teste, a pessoa passa para a regra normal da vaga.',
              },
              {
                question: 'Como é calculado o dia trabalhado?',
                answer:
                  'A diária normal é de R$ 130,00. Depois dos primeiros 10 dias trabalhados na mesma régua, passa para R$ 140,00. Sábado, domingo e feriado trabalhado é R$ 150,00. O valor exato de cada convocação está na própria convocação.',
              },
              {
                question: 'O que é convocação?',
                answer:
                  'É o convite para cobrir um turno num posto, com data, horário e valor. Ela aparece no app, na tela Convocações, e você aceita ou recusa por lá.',
              },
              {
                question: 'Até quando tenho para aceitar a convocação?',
                answer:
                  'Até o fim do dia do turno. Se não aceitar nem recusar até esse prazo, o sistema cancela a convocação automaticamente.',
              },
              {
                question: 'O que acontece se eu não responder a convocação?',
                answer:
                  'O sistema cancela a convocação às 23h55 do dia do turno e o posto fica sem cobertura. Por isso responda assim que puder, mesmo que seja para recusar.',
              },
              {
                question: 'Como funciona o uniforme?',
                answer:
                  'O uniforme é fornecido pela empresa. Você deve estar uniformizada e de touca para entrar no posto. Se faltar peça, fale com o RH.',
              },
              {
                question: 'Como peço vale-transporte?',
                answer:
                  'O vale-transporte é tratado pelo RH, por e-mail, e precisa ser pedido com antecedência.',
              },
              {
                question: 'Primeira vez no app, como acesso?',
                answer:
                  'Seu acesso é criado pelo RH com o seu e-mail. Se ainda não recebeu, verifique a caixa de entrada e o spam. Se não chegou, fale com o RH.',
              },
              {
                question: 'Com quem falo no posto?',
                answer:
                  'O acompanhamento do dia a dia é do encarregado do posto. Se não souber quem é, fale com o RH.',
              },
              {
                question: 'Posso trabalhar em outro posto?',
                answer:
                  'Só com convocação ou autorização da empresa. Nunca vá a um posto sem convocação, porque o ponto não é aceito.',
              },
            ],
          },
        },
      ],
    })
  },
  (app) => {
    // Down: remove o agente (mesmo comportamento do down da 0057).
    try {
      $ai.agents.delete(app, 'atendimento-pro')
    } catch (_) {}
  },
)
