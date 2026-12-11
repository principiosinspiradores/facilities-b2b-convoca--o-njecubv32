// pocketbase/hooks/lib_resend_mailer.js
// Transporte de e-mail transacional via Resend (conta do dono — owner connector).
// Substitui o retransmissor padrão da plataforma (teto de 10 e-mails/hora) por
// $connectors.executeAsOwner("RESEND_SEND_EMAIL"). O conteúdo/assunto dos e-mails
// não muda — apenas quem envia.
//
// Uso (a partir de qualquer hook):
//   const libResend = require(`${__hooks}/lib_resend_mailer.js`)
//   libResend.enviarEmail({ to, subject, html, text })   // nunca lança (try/catch interno)
//
// Remetente fixo: convocacoes@housekeeping.com.br (domínio verificado no Resend)
// Reply-To:       contato@housekeeping.com.br

const REMETENTE = 'convocacoes@housekeeping.com.br'
const REPLY_TO = 'contato@housekeeping.com.br'

// Lista de endereços de destino que DEVEM sempre sair pelo caminho padrão da
// plataforma (nunca pelo Resend): são e-mails de sistema/suporte usados em
// testes e notificações internas do dono. Ajuste aqui se necessário.
const DESTINOS_EXCLUIDOS = []

function normalizarDestinatarios(to) {
  if (!to) return []
  const arr = Array.isArray(to) ? to : [to]
  const out = []
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i]
    if (!item) continue
    if (typeof item === 'string') {
      out.push(item.trim())
    } else if (typeof item === 'object' && item.address) {
      out.push(String(item.address).trim())
    }
  }
  return out.filter((e) => e.indexOf('@') > 0)
}

function deveUsarResend(destinatarios) {
  if (!destinatarios || destinatarios.length === 0) return false
  for (let i = 0; i < DESTINOS_EXCLUIDOS.length; i++) {
    for (let j = 0; j < destinatarios.length; j++) {
      if (String(destinatarios[j]).toLowerCase() === String(DESTINOS_EXCLUIDOS[i]).toLowerCase()) {
        return false
      }
    }
  }
  return true
}

/**
 * Envia um e-mail transacional via Resend (owner connector).
 * Opções: { to, subject, html, text, from, fromName, replyTo }
 *  - to: string | array de strings | array de { address }
 *  - from/replyTo: opcionais — o padrão é convocacoes@housekeeping.com.br
 *    com reply-to contato@housekeeping.com.br
 * Nunca lança: registra o erro no log e retorna { ok, error, id }.
 */
function enviarEmail(opcoes) {
  const opts = opcoes || {}
  const destinatarios = normalizarDestinatarios(opts.to)
  const resultado = { ok: false, id: '', error: '' }

  if (destinatarios.length === 0) {
    resultado.error = 'sem destinatário válido'
    console.log('[RESEND] Envio abortado: ' + resultado.error)
    return resultado
  }

  if (!deveUsarResend(destinatarios)) {
    resultado.error = 'destinatário fora da política de envio via Resend'
    console.log('[RESEND] Envio abortado: ' + resultado.error)
    return resultado
  }

  const from = opts.from || REMETENTE
  const args = {
    from: from,
    to: destinatarios,
    subject: opts.subject || '(sem assunto)',
  }
  if (opts.html) args.html = opts.html
  if (opts.text) args.text = opts.text
  if (!opts.html && !opts.text) args.text = '(mensagem sem conteúdo)'

  const replyTo = opts.replyTo || REPLY_TO
  if (replyTo) {
    args.reply_to = Array.isArray(replyTo) ? replyTo : [replyTo]
  }

  try {
    const r = $connectors.executeAsOwner('RESEND_SEND_EMAIL', args)
    if (r && r.successful) {
      resultado.ok = true
      try {
        const data = r.data || {}
        resultado.id = data.id || ''
      } catch (_) {}
      console.log(
        '[RESEND] E-mail enviado: assunto="' +
          args.subject +
          '" para ' +
          destinatarios.join(', ') +
          (resultado.id ? ' (id ' + resultado.id + ')' : ''),
      )
    } else {
      resultado.error = (r && r.error) || 'falha desconhecida no conector Resend'
      console.log('[RESEND] Falha no envio (' + args.subject + '): ' + resultado.error)
    }
  } catch (err) {
    resultado.error = err && err.message ? err.message : String(err)
    console.log(
      '[RESEND] Erro ao chamar conector Resend (' + args.subject + '): ' + resultado.error,
    )
  }

  return resultado
}

// Envia um objeto MailerMessage (usado pelo fallback do onMailerSend,
// quando o relay padrão da plataforma nega o envio).
function enviarMailerMessage(msg) {
  if (!msg) return { ok: false, error: 'mensagem vazia' }
  const to = []
  try {
    if (msg.to && msg.to.length) {
      for (let i = 0; i < msg.to.length; i++) {
        to.push(msg.to[i].address || String(msg.to[i]))
      }
    }
  } catch (_) {}
  return enviarEmail({
    to: to,
    subject: msg.subject || '',
    html: msg.html || '',
    text: msg.text || '',
  })
}

module.exports = {
  REMETENTE: REMETENTE,
  REPLY_TO: REPLY_TO,
  enviarEmail: enviarEmail,
  enviarMailerMessage: enviarMailerMessage,
}
