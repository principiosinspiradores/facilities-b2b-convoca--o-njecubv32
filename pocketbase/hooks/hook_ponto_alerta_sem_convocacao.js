// pocketbase/hooks/hook_ponto_alerta_sem_convocacao.js
// Alerta imediato quando o profissional registra ponto sem convocação válida (não-intermediação)

onRecordAfterCreateSuccess((e) => {
  e.next()

  const record = e.record
  const isAvisoSemConvocacao = record.getBool('aviso_sem_convocacao')
  if (!isAvisoSemConvocacao) return

  try {
    const proId = record.getString('pro')
    const postoId = record.getString('posto')
    const timestampReal = record.getString('timestamp_real') || new Date().toISOString()
    let formatarDataBR = (s) => s
    try {
      if (typeof DataBRExports !== 'undefined' && DataBRExports.formatarDataBR) {
        formatarDataBR = DataBRExports.formatarDataBR
      } else if (typeof require !== 'undefined') {
        formatarDataBR = require(`${__hooks}/lib_data_br.js`).formatarDataBR
      }
    } catch (_) {}
    const dataFormatada = formatarDataBR(timestampReal.slice(0, 10))

    let proNome = 'Profissional'
    try {
      const proUser = $app.findRecordById('users', proId)
      if (proUser) {
        proNome = proUser.getString('name') || proUser.email() || 'Profissional'
      }
    } catch (_) {}

    let postoNome = 'Posto'
    try {
      if (postoId) {
        const postoRec = $app.findRecordById('postos', postoId)
        if (postoRec) {
          postoNome = postoRec.getString('nome') || 'Posto'
        }
      }
    } catch (_) {}

    const textoAlerta = `O profissional ${proNome} esteve no posto ${postoNome} em ${dataFormatada} sem convocação`

    // Buscar usuários da empresa e admin para alertar via chat interno
    const destinatarios = []
    try {
      const gestores = $app.findRecordsByFilter(
        'users',
        "(role = 'empresa' || role = 'admin') && status = 'ativo'",
        '-created',
        10,
        0,
      )
      for (let g = 0; g < gestores.length; g++) {
        destinatarios.push(gestores[g])
      }
    } catch (errG) {
      console.log('Erro ao buscar gestores para alerta sem convocação:', errG)
    }

    if (destinatarios.length === 0) return

    const conversasCol = $app.findCollectionByNameOrId('mensagens_conversas')
    const msgsCol = $app.findCollectionByNameOrId('mensagens_mensagens')
    const agora = new Date().toISOString()

    // 1 fio de alerta por profissional: reaproveita a conversa de alerta existente
    // em vez de criar uma nova por gestor a cada evento
    let conversaAlerta = null
    try {
      const existentes = $app.findRecordsByFilter(
        'mensagens_conversas',
        `tipo = "direta" && pro = "${proId}" && titulo_contexto ~ "ALERTA DE PRESENÇA"`,
        '-ultima_mensagem_data',
        1,
        0,
      )
      if (existentes && existentes.length > 0) {
        conversaAlerta = existentes[0]
      }
    } catch (errBusca) {
      console.log('Erro ao buscar conversa de alerta existente:', errBusca)
    }

    try {
      if (conversaAlerta) {
        // Reaproveita: só atualiza o resumo da conversa
        conversaAlerta.set('ultima_mensagem_texto', textoAlerta)
        conversaAlerta.set('ultima_mensagem_data', agora)
        $app.save(conversaAlerta)
      } else {
        // Não existe: cria UMA conversa única com todos os gestores destinatários
        const participantes = [proId]
        for (let d = 0; d < destinatarios.length; d++) {
          const idDest = destinatarios[d].id
          if (participantes.indexOf(idDest) === -1) {
            participantes.push(idDest)
          }
        }
        const conv = new Record(conversasCol)
        conv.set('tipo', 'direta')
        conv.set('pro', proId)
        conv.set('participantes', participantes)
        conv.set('titulo_contexto', `ALERTA DE PRESENÇA: ${postoNome}`)
        conv.set('ultima_mensagem_texto', textoAlerta)
        conv.set('ultima_mensagem_data', agora)
        $app.save(conv)
        conversaAlerta = conv
      }

      const msg = new Record(msgsCol)
      msg.set('conversa', conversaAlerta.id)
      msg.set('remetente', destinatarios[0].id)
      msg.set('destinatario_tipo', 'empresa')
      msg.set('texto', textoAlerta)
      msg.set('lida', false)
      $app.save(msg)
    } catch (errEnvio) {
      console.log('Erro ao registrar alerta de presença sem convocação:', errEnvio)
    }
  } catch (errGeral) {
    console.log('Erro no hook_ponto_alerta_sem_convocacao:', errGeral)
  }
}, 'pontos')
