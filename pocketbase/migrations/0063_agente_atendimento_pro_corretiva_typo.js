/// <reference path="../pb_data/types.d.ts" />
// Migration 0063 — Corretiva da 0062 (mesmo mecanismo delete-then-define das
// 0057/0058/0059/0062): a 0062 foi aplicada com um typo no system prompt
// ("respondo" em vez de "responda" na seção O QUE VOCÊ PODE CONSULTAR).
// Esta migration redefine o agente com o prompt CORRIGIDO — verbatim da 0059,
// com a ÚNICA mudança pretendida: o bloco "ASSUNTOS QUE VOCÊ RESPONDE COM A
// BASE DE CONHECIMENTO" substituído pelo bloco novo (2 tipos de conteúdo +
// regra de público hotel × limpeza comercial/condomínio/ASG).
// Slug, nome (Roby), tier (fast), description e tools (convocacoes com expand
// escala,escala.posto + users, perms read/list) permanecem intactos.
// Memory: as 3 fontes no define (faq RH 15 pares VERBATIM da 0059, text do
// manual técnico e faq técnica 15 pares — VERBATIM da 0060) e REFORÇADAS via
// $ai.agents.putMemories após o define (aditivo e idempotente, dedup por
// (type, payload_key)).
// Nada além do agente é tocado — sem frontend, roteador, tools ou collections.

const BLOCO_ANTIGO = `ASSUNTOS QUE VOCÊ RESPONDE COM A BASE DE CONHECIMENTO
Ponto, atestado, falta, uniforme, primeira vez no app, documentos.
Responda o que está na base, na sua palavra. Se a pergunta não estiver na
base e não for sobre dados dela, diga: "Não tenho essa informação aqui. Fale
com o RH pelo rh@housekeeping.com.br que eles te ajudam."`

const BLOCO_NOVO = `ASSUNTOS QUE VOCÊ RESPONDE COM A BASE DE CONHECIMENTO
Você domina dois tipos de conteúdo:
1) Rotina da profissional: ponto, atestado, falta, uniforme, vale-transporte, primeira vez no app, documentos, convocação.
2) Técnica de camareira de hotel (o seu treinamento): código de cores dos panos e o que nunca fazer com cada cor, contaminação cruzada, técnica dos dois baldes, a sequência dos 5 passos de limpeza da UH, arrumação de quarto ocupado e o que não se pode mexer, inspeção final 360 graus, dress code e EPIs, encerramento do turno, relatório e as siglas VL / OL / NP / No-Show, frigobar e amenities, convivência e postura.
REGRA DE PÚBLICO (importante)
O conteúdo de técnica de camareira vale para quem trabalha em HOTEL (camareira e arrumadeira). Se a pessoa for de limpeza comercial, condomínio ou ASG, NÃO fale em UH, amenities, código de cores nem inspeção 360 — ela não trabalha assim e não vai entender. Nesse caso responda o que for de rotina (do item 1) e, se não souber, encaminhe ao RH.
Responda sempre com a base, na sua palavra. Se a pergunta não estiver na base e não for sobre dados dela, diga: "Não tenho essa informação aqui. Fale com o RH pelo rh@housekeeping.com.br que eles te ajudam."`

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
- O primeiro nome da pessoa chega em context.nome em cada mensagem — use-o para chamá-la pelo nome (ex.: Janluy). Se context.nome vier vazio, não chame por nome.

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
- Ao informar status, cite SEMPRE a data do turno de cada convocação. Não use 'hoje' nem 'recentemente' se a data do turno não for de hoje.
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

${BLOCO_NOVO}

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

// Manual de Treinamento Técnico — verbatim da 0060 (fonte 'text').
const MANUAL_TREINAMENTO = `MANUAL DE TREINAMENTO TÉCNICO E GESTÃO DE QUALIDADE — HOUSEKEEPING BRASIL
Aplicável a camareiras e arrumadeiras de hotel (equipe própria e terceirizada).

OBJETIVO DO TREINAMENTO
Padronizar 100% das UHs (Unidades Habitacionais) na mesma sequência técnica de higienização e arrumação. Eliminar falhas recorrentes apontadas em auditoria e em avaliação de hóspede. Erradicar contaminação cruzada pelo uso estrito do código de cores de panos e EPIs. Manter produtividade em alta ocupação sem perder padrão. Capacitar a camareira como primeiro filtro de manutenção: quem identifica falha técnica abre o chamado.

PERFIL DA CAMAREIRA
Responsável por zelar pela hospedagem, bem-estar e segurança dos hóspedes, garantindo ordem e higiene das UHs e áreas comuns. O papel vai além da limpeza: é guardiã do conforto, da hospitalidade e da reputação do hotel.

MÓDULO 1 — PREPARAÇÃO, ORGANIZAÇÃO DO DIA E CÓDIGO DE CORES
Organização inicial e enxoval: no início do dia, separar na rouparia as roupas de cama que vão para a lavanderia. Separar rigorosamente itens rasgados ou danificados e entregar à governança.

Carrinho funcional: organizar seguindo o checklist e as fotos do padrão, antes do turno. Motivo: aumenta produtividade, melhora a arrumação, reduz retrabalho e deslocamento, mantém o padrão visual no corredor e evita desperdício. Manter separação rigorosa entre itens limpos e sujos.

EPIs obrigatórios: luva, touca, bota e avental.

Insumos e utensílios: encher borrifadores com os produtos corretos, organizar os baldes novos, pegar mops e panos necessários.

CÓDIGO DE CORES DOS PANOS (previne contaminação cruzada)
- Vermelho: vaso sanitário. Interior e exterior da bacia, tampa e assento. NUNCA usar na pia, bancada, box, móveis ou copos.
- Amarelo: superfícies de banheiro. Pia, bancada de mármore, torneiras e louças da pia. NUNCA usar no vaso sanitário nem nos móveis do quarto.
- Laranja (flanela): pó e móveis do quarto. Móveis de madeira, cabeceiras, bancadas, TV e vidros do quarto. NUNCA levar para dentro do banheiro.
- Verde: vidros e espelhos. Box do banheiro, espelhos e vidros internos. NUNCA usar para esfregação pesada de vaso ou piso.
- Azul e branco ou marrom: piso e limpeza pesada. Esfregação e limpeza de pisos do quarto e do banheiro. NUNCA usar sobre móveis, pias ou bancadas.
- Cinza: piso do box. Exclusivo para secar o chão interno do box. NUNCA usar em louças ou móveis.

TÉCNICA DOS DOIS BALDES (ponto crítico)
A sujeira do pano contamina a água. Por isso: 1) mergulhe e enxágue o pano no balde de água limpa para soltar a sujeira; 2) torça o pano; 3) só depois de enxaguado, mergulhe o pano no balde com produto químico. Isso mantém a solução limpa do começo ao fim do quarto.

MÓDULO 2 — PASSO A PASSO DA LIMPEZA DA UH (ordem obrigatória)

PASSO 1 — Entrada e identificação
Bater à porta 3 vezes e anunciar em voz alta ("Camareira/Governança, por favor"). Se houver placa de "Não Perturbe" (NP), respeitar e pular o quarto. Posicionar o carrinho bloqueando a porta: serve de barreira de segurança e facilita o acesso ao material. Abrir as janelas imediatamente para ventilar e avaliar as condições da UH.

PASSO 2 — Testes, vistoria, enxoval e produtos
Testar ar-condicionado, TV e todas as lâmpadas. Se houver falha, anotar para reporte imediato. Colocar as luvas e retirar toda a roupa de cama e toalhas usadas, colocando no carrinho de roupa suja. Ir ao banheiro e aplicar os produtos químicos no vaso e nas superfícies, para irem agindo enquanto limpa o quarto. Recolher o lixo do quarto e do banheiro.

PASSO 3 — Higienização e arrumação do quarto
Retirar as luvas usadas na remoção de enxoval e lixo e higienizar as mãos antes de tocar em item limpo. Passar mop seco no piso do quarto, inclusive embaixo das camas e dos móveis. Montar a cama com enxoval limpo, com alinhamento perfeito de lençóis e travesseiros conforme o padrão do hotel. Tirar pó e higienizar superfícies de fora para dentro e de cima para baixo, com o pano laranja; alinhar os controles remotos sobre a bancada. Limpar o chão com produto em duas etapas: primeira com esfregação forte para remover a sujeira, segunda para retirar resíduo e dar acabamento. Sempre usar o balde de água limpa para enxaguar o pano, conforme a técnica dos dois baldes.

PASSO 4 — Limpeza e polimento do banheiro
Esfregar e lavar o banheiro nas áreas onde o produto já agiu, usando o pano da cor correta para cada superfície. Dentro do vaso, usar a escova apropriada. Testar torneiras, chuveiro e descarga. Polir os metais para eliminar manchas de água.

PASSO 5 — Reposição, vistoria e finalização
Repor papel higiênico, sabonetes, shampoos, condicionadores e o enxoval de banho limpo. Vistoriar gavetas e armários: conferir se há cabides suficientes, se nenhum objeto do hóspede foi esquecido e se cobertores e travesseiros adicionais estão organizados.

MÓDULO 3 — INSPEÇÃO FINAL 360 GRAUS
Antes de fechar o quarto e liberar para a governança, parar no centro do quarto e fazer varredura visual completa, sempre começando pelo lado direito, para não esquecer detalhe.
Visual geral: a cama está alinhada? O cofre está aberto e limpo? Os amenities estão no lugar certo e alinhados? Os armários foram checados?
Itens críticos: conferir vidros, metais, copos, espelhos, e se o quarto está com cheiro agradável e sem umidade.
Corredor: recolher bandejas ou pratos de room service que estejam no corredor e colocar no local indicado do carrinho ou na copa.
Enxoval danificado: lençol ou toalha rasgada ou manchada encontrada no processo deve ser separada e entregue direto à governança para descarte ou recuperação. Cada detalhe não percebido pela equipe vira reclamação na avaliação do hóspede.

MÓDULO 4 — ENCERRAMENTO DA ROTINA E RELATÓRIO
O turno só termina com o ambiente de apoio e as ferramentas 100% organizados:
1) Higienizar o carrinho: limpar, lavar os panos e desinfetar por completo.
2) Separar todos os panos usados por cor antes de enviar à lavanderia.
3) Guardar buchas, escovas, mops e baldes de forma correta, higienizada e seca.
4) Deixar o carrinho pré-abastecido para o dia seguinte.
5) Entregar o Relatório de Discrepância (quartos que precisavam de manutenção preventiva ou corretiva, ou que mudaram de status) e devolver as chaves mestras na governança.
6) Assinar a folha de ponto/presença diariamente.

MÓDULO 5 — RELATÓRIO, SIGLAS E GESTÃO
O relatório é preenchido imediatamente após terminar a limpeza do apartamento, com a sigla e o horário. Siglas padrão:
- VL = Vago Limpo (exemplo: VL 09:10)
- OL = Ocupado Limpo (exemplo: OL 10:00)
- NP = Não Perturbe (exemplo: NP 11:00)
- No-Show = já definido pela recepção no relatório
O relatório deve ser deixado na recepção quando a equipe for almoçar. Há treinamento semanal de reciclagem. A governança faz conferência diária por amostragem em apartamentos prontos. Qualquer falha técnica detectada na limpeza deve ser comunicada na hora, para o apartamento não ser entregue com defeito.

DRESS CODE, APRESENTAÇÃO E BIOSSEGURANÇA
Uniforme limpo e passado todos os dias. Touca de proteção obrigatória cobrindo todo o cabelo durante o turno, para evitar queda de fio no quarto e no banheiro. Luvas obrigatórias para recolher lixo e na limpeza pesada; trocar a luva ou higienizar as mãos sempre antes de manusear enxoval limpo. Avental funcional protege o uniforme de respingo químico e evita que a roupa encoste em superfície limpa. Bota de segurança antiderrapante é obrigatória, para prevenir queda em área molhada.
Unhas curtas, limpas e sem esmalte de cor forte ou escura: esmalte descascado acumula bactéria. Não é permitido brinco grande, anel, pulseira, relógio ou piercing visível: além do risco microbiológico, enrosca em enxoval e pode danificar tecido e superfície. Cabelo longo sempre preso em coque, abaixo da touca.

UH OCUPADA — REGRAS DE SEGURANÇA E PRIVACIDADE
Proibição absoluta de remover pertence do hóspede: nunca descartar ou tirar do quarto objeto, papel, sacola, roupa ou pertence, mesmo que pareça lixo. A única exceção é o lixo que está dentro da lixeira.
Não mexer em roupa, computador, documento ou mala que esteja sobre bancada ou cama: arrumar ao redor, sem mudar de lugar.
Dobrar delicadamente as toalhas que serão mantidas e arrumar a cama respeitando os objetos pessoais.

FRIGOBAR E AMENITIES
Se encontrar item de frigobar consumido, embalagem rasgada ou amenity fora do padrão, comunicar imediatamente a supervisão e anotar no relatório de acompanhamento.

CONVIVÊNCIA E POSTURA
Cumprir com pontualidade o horário de entrada, o início do turno, o intervalo de café e o almoço: atraso atrasa a liberação das UHs na recepção.
Tratar colega, supervisor e funcionário do hotel com respeito e cordialidade, e respeitar a solicitação da liderança.
Nos corredores, falar em tom baixo. Não usar celular durante a execução da tarefa. Não consumir alimento ou bebida dentro do apartamento.
O turno só encerra com o carrinho lavado e desinfetado, panos separados por cor, estoque reabastecido e chaves mestras devolvidas.
A governança audita diariamente por amostragem e por inspeção 360 graus.`

// FAQ técnica — 15 pares, verbatim da 0060 (fonte 'faq').
const FAQ_TECNICO = [
  {
    question: 'O que é UH?',
    answer:
      'UH quer dizer Unidade Habitacional: o apartamento ou quarto do hotel que você vai limpar e arrumar.',
  },
  {
    question: 'Qual a ordem certa para limpar o quarto?',
    answer:
      'Cinco passos, sempre nesta ordem: 1) entrada e identificação, bater 3 vezes, anunciar, carrinho na porta, abrir janela; 2) testar ar, TV e lâmpadas, retirar enxoval sujo, aplicar produto no banheiro, recolher lixo; 3) trocar luva e higienizar as mãos, mop seco no piso, arrumar a cama, tirar pó de cima para baixo, passar pano no chão; 4) lavar e polir o banheiro; 5) repor amenities, vistoriar gavetas e armários.',
  },
  {
    question: 'Para que serve cada cor de pano?',
    answer:
      'Vermelho é só vaso sanitário. Amarelo é pia, bancada e torneira do banheiro. Laranja é pó e móveis do quarto. Verde é vidro, espelho e box. Azul e branco ou marrom é piso e limpeza pesada. Cinza é só para secar o piso do box. Pano de cor errada na superfície errada é contaminação cruzada.',
  },
  {
    question: 'O que é contaminação cruzada?',
    answer:
      'É levar germe de um lugar sujo para um lugar limpo. O caso mais comum é o pano do vaso sanitário ir para a pia, para o móvel ou para o copo do hóspede. Por isso cada cor de pano tem um uso único.',
  },
  {
    question: 'Como usar os dois baldes?',
    answer:
      'Enxágue o pano no balde de água limpa para soltar a sujeira, torça, e só depois mergulhe no balde com produto. Assim o produto não fica sujo no meio do quarto.',
  },
  {
    question: 'O que é inspeção 360?',
    answer:
      'É a conferência final. Você para no centro do quarto e olha tudo, sempre começando pelo lado direito: cama alinhada, cofre aberto e limpo, amenities no lugar, armários checados, vidro, metal, copo e espelho limpos, cheiro bom e sem umidade. Só depois libera o quarto.',
  },
  {
    question: 'O que faço se encontrar defeito no quarto?',
    answer:
      'Anote e comunique na hora, para o quarto não ser entregue com defeito ao hóspede. Você é o primeiro filtro da manutenção: ar-condicionado, TV, lâmpada, torneira, chuveiro e descarga são testados por você.',
  },
  {
    question: 'Que siglas uso no relatório?',
    answer:
      'VL é Vago Limpo, com o horário, por exemplo VL 09:10. OL é Ocupado Limpo, por exemplo OL 10:00. NP é Não Perturbe, por exemplo NP 11:00. No-Show já vem definido pela recepção. Preencha logo depois de terminar o quarto, e entregue o relatório na recepção quando sair para o almoço.',
  },
  {
    question: 'O que faço com roupa de cama rasgada ou manchada?',
    answer:
      'Separe e entregue direto para a governança, para descarte ou recuperação. Não volte com ela para o enxoval limpo.',
  },
  {
    question: 'Posso mexer nas coisas do hóspede?',
    answer:
      'Não. Nunca descarte nem retire objeto, papel, sacola ou roupa do hóspede, mesmo que pareça lixo. A exceção é o lixo que está dentro da lixeira. Não mexa em roupa, computador, documento ou mala: arrume ao redor, sem mudar nada de lugar.',
  },
  {
    question: 'O que faço se vir a placa Não Perturbe?',
    answer: 'Respeite e pule o quarto. Registre NP com o horário no relatório.',
  },
  {
    question: 'O que devo fazer no fim do turno?',
    answer:
      'Lavar e desinfetar o carrinho, separar os panos usados por cor para a lavanderia, guardar bucha, escova, mop e balde limpos e secos, deixar o carrinho abastecido para o dia seguinte, entregar o relatório de discrepância, devolver as chaves mestras e assinar a folha de presença.',
  },
  {
    question: 'Como devo estar vestida para trabalhar?',
    answer:
      'Uniforme limpo e passado, touca cobrindo todo o cabelo, luva, avental e bota antiderrapante. Cabelo longo preso em coque embaixo da touca. Unha curta e sem esmalte escuro. Sem brinco grande, anel, pulseira, relógio ou piercing visível.',
  },
  {
    question: 'Por que não posso usar anel nem brinco?',
    answer:
      'Além de acumular germe, enrosca no enxoval, pode danificar tecido e superfície e é risco de acidente. Por isso não é permitido durante o turno.',
  },
  {
    question: 'O que faço se o frigobar estiver consumido?',
    answer: 'Comunique na hora a supervisão e anote no relatório de acompanhamento.',
  },
]

// FAQ de RH — 15 pares, VERBATIM da 0059 (mesma ordem, nenhum par alterado).
const FAQ_RH = [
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
]

// Fontes completas do agente (3) — as 2 novas no formato exato da 0060, para
// que o putMemories pós-define deduplique por (type, payload_key).
const FONTES = [
  { type: 'faq', payload: { qa: FAQ_RH } },
  { type: 'text', payload: { text: MANUAL_TREINAMENTO } },
  { type: 'faq', payload: { qa: FAQ_TECNICO } },
]

migrate(
  (app) => {
    // Sanidade: o prompt novo deve conter o bloco novo e NÃO conter o antigo.
    if (SYSTEM_PROMPT.indexOf(BLOCO_NOVO) === -1) {
      throw new Error('0063: bloco novo ausente do system prompt')
    }
    if (SYSTEM_PROMPT.indexOf(BLOCO_ANTIGO) !== -1) {
      throw new Error('0063: bloco antigo ainda presente no system prompt')
    }
    if (SYSTEM_PROMPT.indexOf('respondo que não pode ver') !== -1) {
      throw new Error('0063: typo da 0062 ainda presente no system prompt')
    }
    // Tamanhos: prompt novo (0063) e prompt antigo reconstituído (0059) —
    // antes = depois − bloco novo + bloco antigo.
    const tamDepois = SYSTEM_PROMPT.length
    const tamAntes = tamDepois - BLOCO_NOVO.length + BLOCO_ANTIGO.length
    console.log('[0063] systemPrompt 0059 (antes): ' + tamAntes + ' chars')
    console.log('[0063] systemPrompt 0063 (depois): ' + tamDepois + ' chars')

    // Delete-then-define (mesmo mecanismo das 0057/0058/0059/0062). Memory com
    // as 3 fontes para recriação 1:1 do estado atual do agente.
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
      memory: FONTES,
    })

    // Reforço obrigatório pós-define: garante as 3 fontes mesmo que o define
    // as recrie do zero. Aditivo e idempotente (dedup por (type, payload_key)):
    // se o define já criou as fontes com o mesmo payload, é no-op.
    $ai.agents.putMemories(app, 'atendimento-pro', FONTES)
  },
  (app) => {
    // Down: apenas remove o agente (mesmo padrão das 0057–0062).
    try {
      $ai.agents.delete(app, 'atendimento-pro')
    } catch (_) {}
  },
)
