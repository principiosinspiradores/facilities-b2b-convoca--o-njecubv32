/// <reference path="../pb_data/types.d.ts" />
// Migration 0060 — ADIÇÃO de 2 fontes de memória ao agente NATIVO "atendimento-pro"
// (Roby), via $ai.agents.putMemories (aditivo, dedup por (type, payload_key);
// put em fonte existente é no-op — NÃO re-ingere e NÃO apaga nada).
// Fontes adicionadas:
//   1) type 'text' — Manual de Treinamento Técnico e Gestão de Qualidade
//      (Housekeeping Brasil, camareiras/arrumadeiras de hotel), verbatim.
//   2) type 'faq'  — 15 pares sobre o manual técnico (UH, código de cores,
//      dois baldes, inspeção 360, siglas etc.).
// A fonte 'faq' original com os 15 pares de RH (da 0057/0058/0059) permanece
// intacta — putMemories não a toca.
// NADA mais muda: system prompt, nome (Roby), tier (fast) e tools
// (convocacoes + users) não são tocados por putMemories.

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

// Fontes novas — declaradas em const para o down remover exatamente as mesmas
// (deleteMemories re-deriva a chave do payload; precisa do conteúdo idêntico).
const FONTES_NOVAS = [
  { type: 'text', payload: { text: MANUAL_TREINAMENTO } },
  { type: 'faq', payload: { qa: FAQ_TECNICO } },
]

migrate(
  (app) => {
    $ai.agents.putMemories(app, 'atendimento-pro', FONTES_NOVAS)
  },
  (app) => {
    // Down: remove APENAS as duas fontes adicionadas nesta migration.
    // A faq original de RH (0058) não é tocada.
    try {
      $ai.agents.deleteMemories(app, 'atendimento-pro', FONTES_NOVAS)
    } catch (_) {}
  },
)
