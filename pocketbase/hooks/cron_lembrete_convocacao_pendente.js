// pocketbase/hooks/cron_lembrete_convocacao_pendente.js
// Cron horário (09h às 21h, horário de São Paulo / UTC-3) — lembrete de convocação pendente.
//
// Diagnóstico: o pro recebe push na criação da convocação (hook_nova_convocacao), mas não
// existe lembrete intermediário — a pendente é cancelada às 23h55 pelo cron
// expirar_convocacoes_pendentes (que NÃO é tocado aqui).
//
// Comportamento:
// - Busca convocações status='pendente' cuja escala (data do turno) seja HOJE no fuso SP (UTC-3).
// - Envia push à pro: "Você tem uma convocação para [posto] em [data do turno] (turno HH:MM–HH:MM)
//   que vence hoje às 23h55. Responda no app: aceita ou recusa."
// - Anti-duplicidade: campo aditivo/nullable `lembrete_enviado_at` (date) em `convocacoes`
//   (migration 0061). Se o campo já estiver preenchido, a convocação é ignorada.
//
// Agendamento: cronAdd usa UTC. 09h–21h SP = 12h–00h UTC → '0 12-23 * * *' (dispara à hora cheia,
// de 12:00 a 23:59 UTC = 09:00 a 20:59 SP; a rodada das 00:00 UTC = 21:00 SP cai fora da faixa pedida,
// por isso a faixa vai de 12 a 23).

cronAdd('lembrete_convocacao_pendente', '0 12-23 * * *', () => {
  // Biblioteca VAPID global (lib_vapid.js é carregada pelo runtime e expõe globalThis.VAPID)
  const VAPID_LIB = (typeof globalThis !== 'undefined' && globalThis.VAPID) || null

  const agoraUtcMs = new Date().getTime()
  // Fuso America/Sao_Paulo (UTC-3 fixo)
  const spOffsetMs = -3 * 60 * 60 * 1000
  const dSp = new Date(agoraUtcMs + spOffsetMs)
  const yyyy = dSp.getUTCFullYear()
  const mm = String(dSp.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(dSp.getUTCDate()).padStart(2, '0')
  const hojeSpStr = `${yyyy}-${mm}-${dd}`

  try {
    const convocacoesPendentes = $app.findRecordsByFilter(
      'convocacoes',
      "status = 'pendente' && lembrete_enviado_at = ''",
      '-created',
      500,
      0,
    )

    if (!convocacoesPendentes || convocacoesPendentes.length === 0) {
      return
    }

    let creds = null
    if (VAPID_LIB && typeof VAPID_LIB.getVapidCredentials === 'function') {
      creds = VAPID_LIB.getVapidCredentials()
    }
    const vapidConfigurado = !!(creds && creds.publicKey && creds.privateKey)
    if (!vapidConfigurado) {
      console.log(
        '[CRON_LEMBRETE_CONV] VAPID não configurado — lembretes serão apenas registrados em outbox',
      )
    }

    const outboxCol = $app.findCollectionByNameOrId('push_outbox')

    for (let i = 0; i < convocacoesPendentes.length; i++) {
      const conv = convocacoesPendentes[i]
      const convId = conv.id
      const proId = conv.getString('pro')
      const escalaId = conv.getString('escala')
      if (!proId || !escalaId) continue

      let escala = null
      try {
        escala = $app.findRecordById('escalas', escalaId)
      } catch (_) {
        continue
      }
      if (!escala) continue

      // Somente escalas de HOJE (fuso SP) — turnos futuros não recebem lembrete
      const dataEscalaStr = (escala.getString('data') || '').slice(0, 10)
      if (dataEscalaStr !== hojeSpStr) {
        continue
      }

      const escalaStatus = escala.getString('status')
      if (
        escalaStatus === 'falta' ||
        escalaStatus === 'cancelada' ||
        escalaStatus === 'concluida'
      ) {
        continue
      }

      // Obter nome do posto
      let postoNome = 'Posto'
      try {
        const postoId = escala.getString('posto')
        if (postoId) {
          const postoRec = $app.findRecordById('postos', postoId)
          postoNome = postoRec.getString('nome') || postoNome
        }
      } catch (_) {}

      const turnoInicioStr = (escala.getString('turno_inicio') || '').trim()
      const turnoFimStr = (escala.getString('turno_fim') || '').trim()

      // Formatar data do turno em pt-BR (dd/mm/aaaa) a partir do YYYY-MM-DD do banco
      const dataFormatada = `${dataEscalaStr.slice(8, 10)}/${dataEscalaStr.slice(5, 7)}/${dataEscalaStr.slice(0, 4)}`

      const pushTitle = 'Lembrete de Convocação'
      const pushBody = `Você tem uma convocação para ${postoNome} em ${dataFormatada} (turno ${turnoInicioStr}–${turnoFimStr}) que vence hoje às 23h55. Responda no app: aceita ou recusa.`
      const pushUrl = '/convocacoes'

      let subs = []
      try {
        subs = $app.findRecordsByFilter(
          'push_subscriptions',
          `user = '${proId}'`,
          '-created',
          10,
          0,
        )
      } catch (_) {}

      if (!subs || subs.length === 0) {
        // Sem inscrição ativa: registra no outbox com endpoint vazio para manter histórico
        try {
          const outboxRec = new Record(outboxCol)
          outboxRec.set('user', proId)
          outboxRec.set('endpoint', '')
          outboxRec.set('title', pushTitle)
          outboxRec.set('body', pushBody)
          outboxRec.set('url', pushUrl)
          outboxRec.set('tag', `lembrete-conv-${convId}`)
          outboxRec.set('lido', false)
          $app.save(outboxRec)
        } catch (_) {}
      } else {
        for (let s = 0; s < subs.length; s++) {
          const sub = subs[s]
          const ep = sub.getString('endpoint')
          try {
            const outboxRec = new Record(outboxCol)
            outboxRec.set('user', proId)
            outboxRec.set('endpoint', ep)
            outboxRec.set('title', pushTitle)
            outboxRec.set('body', pushBody)
            outboxRec.set('url', pushUrl)
            outboxRec.set('tag', `lembrete-conv-${convId}`)
            outboxRec.set('lido', false)
            $app.save(outboxRec)
          } catch (_) {}

          if (vapidConfigurado && ep && VAPID_LIB.sendPushNotification) {
            try {
              VAPID_LIB.sendPushNotification(
                ep,
                {
                  title: pushTitle,
                  body: pushBody,
                  url: pushUrl,
                  icon: '/favicon.ico',
                  badge: '/favicon.ico',
                  tag: `lembrete-conv-${convId}`,
                },
                { urgency: 'high', ttl: 86400 },
              )
            } catch (_) {}
          }
        }
      }

      // Anti-duplicidade: marca o campo aditivo/nullable — no máximo UM lembrete por convocação
      try {
        conv.set('lembrete_enviado_at', new Date().toISOString())
        $app.save(conv)
      } catch (errMarca) {
        console.log(
          `[CRON_LEMBRETE_CONV] Erro ao marcar lembrete_enviado_at da convocação ${convId}:`,
          errMarca,
        )
      }
    }
  } catch (errGeral) {
    console.log('[CRON_LEMBRETE_CONV] Erro geral:', errGeral)
  }
})
