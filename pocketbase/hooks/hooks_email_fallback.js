// pocketbase/hooks/hooks_email_fallback.js
// Rede de segurança de transporte de e-mail: qualquer mensagem que saia pelo
// retransmissor padrão da plataforma (teto 10/h) e seja BLOQUEADA por rate limit
// é reenviada via Resend (owner connector), com remetente fixo
// convocacoes@housekeeping.com.br e reply-to contato@housekeeping.com.br.
// As mensagens cujo envio pelo relay padrão funciona NÃO são tocadas.

const libResend = require(`${__hooks}/lib_resend_mailer.js`)

onMailerSend((e) => {
  const errText = e.error ? String(e.error.message || e.error) : ''

  if (errText.indexOf('rate limit') === -1) {
    e.next()
    return
  }

  try {
    const r = libResend.enviarMailerMessage(e.message)
    if (r.ok) {
      console.log(
        '[MAIL_FALLBACK] E-mail reenviado via Resend após rate limit do relay padrão: "' +
          e.message.subject +
          '"',
      )
    } else {
      console.log('[MAIL_FALLBACK] Falha também no Resend (' + e.message.subject + '): ' + r.error)
    }
  } catch (errFallback) {
    console.log('[MAIL_FALLBACK] Erro inesperado no fallback via Resend:', errFallback)
  }
})
