// pocketbase/hooks/router_agente_atendimento_pro.js
/// <reference path="../pb_data/types.d.ts" />

/**
 * Chat nativo do agente "Atendimento Pro" (slug: atendimento-pro), definido na
 * migration 0057 via $ai.agents.define. Rota usada pela página /mensagens.
 * Rota: POST /backend/v1/facilities/agente-atendimento-pro
 * Body: { message: string, conversation_id?: string|null }
 *
 * Regras de segurança (CRÍTICO):
 * 1. Apenas usuários autenticados com role 'pro' podem conversar.
 * 2. user_id passado ao agente é SEMPRE o id do registro autenticado (e.auth)
 *    — nunca aceito do corpo da requisição. As tools do agente rodam
 *    actAs: user, então o pro só consegue ler as PRÓPRIAS convocações
 *    (regra de API da coleção) e o próprio perfil. A coleção escalas não é
 *    tool do agente.
 * 3. Resposta em JSON simples via $ai.agent(slug).chat (o runtime nativo
 *    já persiste a conversa, o histórico e as chamadas de tool).
 */

routerAdd('POST', '/backend/v1/facilities/agente-atendimento-pro', (e) => {
  const authRecord = e.auth
  if (!authRecord) {
    return e.json(401, {
      message: 'Não autorizado. Faça login para falar com o atendimento.',
    })
  }

  const role = authRecord.getString('role')
  if (role !== 'pro') {
    return e.json(403, {
      message: 'O Atendimento Pro é exclusivo para profissionais de limpeza.',
    })
  }

  let body = {}
  try {
    body = e.requestInfo().body || {}
  } catch (_) {
    body = {}
  }

  const message = String(body.message || '').trim()
  if (!message) {
    return e.json(400, { message: 'Mensagem vazia.' })
  }
  if (message.length > 4000) {
    return e.json(400, {
      message: 'Mensagem muito longa. Divida em mensagens menores.',
    })
  }

  // conversation_id é aceito apenas como string do histórico do próprio
  // agente; qualquer outro valor é descartado (nova conversa).
  let conversationId = null
  if (body.conversation_id && typeof body.conversation_id === 'string') {
    conversationId = body.conversation_id
  }

  const userId = authRecord.id
  const nomePro = authRecord.getString('name') || ''

  try {
    const conversa = $ai
      .agent('atendimento-pro')
      .getOrCreateConversation({ user_id: userId, id: conversationId })

    const resposta = $ai.agent('atendimento-pro').chat({
      user_id: userId,
      conversation: conversa,
      message: message,
      context: { nome: nomePro },
    })

    return e.json(200, {
      content: resposta.content || '',
      conversation_id: conversa.id || conversationId || '',
      message_id: resposta.message_id || '',
    })
  } catch (err) {
    console.log('[AGENTE_ATENDIMENTO_PRO] Erro no chat:', err)
    return e.json(502, {
      message:
        'O atendimento temporariamente não conseguiu responder. Tente novamente em instantes ou fale com o RH pelo rh@housekeeping.com.br.',
    })
  }
})
