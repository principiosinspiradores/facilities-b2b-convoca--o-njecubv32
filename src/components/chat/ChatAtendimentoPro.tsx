import React, { useState, useRef, useEffect } from 'react'
import pb from '@/lib/pocketbase/client'
import { useSettings } from '@/contexts/SettingsContext'
import { formatDateTimeBR, formatTimeSP } from '@/lib/formatters'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Send, Bot, Sparkles, Check, CheckCheck, Loader2, RotateCcw } from 'lucide-react'

interface MensagemAgente {
  id: string
  role: 'user' | 'assistant'
  texto: string
  created: Date
  status?: 'sending' | 'sent' | 'error'
}

interface RespostaAgente {
  content?: string
  conversation_id?: string
  message_id?: string
  message?: string
}

const MSG_ERRO_PADRAO =
  'Não consegui responder agora. Tente novamente ou fale com o RH: rh@housekeeping.com.br'

/**
 * Painel de chat "Atendimento Pro" — agente de IA nativo do Skip Cloud
 * (definido na migration 0057), acessível apenas para profissionais (role='pro')
 * pela rota POST /backend/v1/facilities/agente-atendimento-pro.
 */
export function ChatAtendimentoPro() {
  const { settings } = useSettings()
  const corPrimaria = settings?.cor_primaria || '#0F766E'

  const [mensagens, setMensagens] = useState<MensagemAgente[]>([])
  const [textoInput, setTextoInput] = useState('')
  const [isEnviando, setIsEnviando] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const conversationIdRef = useRef<string | null>(null)
  const contadorRef = useRef(0)

  useEffect(() => {
    conversationIdRef.current = conversationId
  }, [conversationId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensagens, isEnviando])

  const handleEnviar = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const texto = textoInput.trim()
    if (!texto || isEnviando) return

    setTextoInput('')
    setIsEnviando(true)
    const agora = new Date()
    const idLocal = `local-${++contadorRef.current}`

    // Mensagem do usuário otimística
    setMensagens((prev) => [
      ...prev,
      { id: idLocal, role: 'user', texto, created: agora, status: 'sending' },
    ])

    try {
      const resposta = await pb.send<RespostaAgente>(
        '/backend/v1/facilities/agente-atendimento-pro',
        {
          method: 'POST',
          body: {
            message: texto,
            conversation_id: conversationIdRef.current,
          },
        },
      )

      setConversationId(resposta.conversation_id || null)
      setMensagens((prev) => {
        const base = prev.map((m) => (m.id === idLocal ? { ...m, status: 'sent' as const } : m))
        return [
          ...base,
          {
            id: resposta.message_id || `resp-${++contadorRef.current}`,
            role: 'assistant',
            texto: resposta.content || MSG_ERRO_PADRAO,
            created: new Date(),
            status: 'sent' as const,
          },
        ]
      })
    } catch (err) {
      console.error('Erro no Atendimento Pro:', err)
      setMensagens((prev) => {
        const base = prev.map((m) => (m.id === idLocal ? { ...m, status: 'error' as const } : m))
        return [
          ...base,
          {
            id: `erro-${++contadorRef.current}`,
            role: 'assistant' as const,
            texto: MSG_ERRO_PADRAO,
            created: new Date(),
            status: 'sent' as const,
          },
        ]
      })
    } finally {
      setIsEnviando(false)
    }
  }

  const handleLimparConversa = () => {
    setMensagens([])
    setConversationId(null)
    conversationIdRef.current = null
  }

  return (
    <div className="flex flex-col h-full bg-slate-50/30">
      {/* Header do chat */}
      <div className="p-3.5 sm:p-4 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div
            style={{ backgroundColor: corPrimaria }}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0 shadow-xs"
          >
            <Bot className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm text-slate-900 truncate flex items-center gap-2">
              <span>Atendimento Pro</span>
              <Badge className="bg-violet-100 text-violet-800 border-violet-200 text-[10px] uppercase font-semibold">
                Assistente IA
              </Badge>
            </div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">
              Tire dúvidas sobre suas convocações, ponto, atestado e uniforme
            </div>
          </div>
        </div>
        {mensagens.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLimparConversa}
            disabled={isEnviando}
            className="text-slate-500 hover:text-slate-700 shrink-0 h-8"
            aria-label="Iniciar nova conversa com o assistente"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            <span className="hidden sm:inline text-xs">Nova conversa</span>
          </Button>
        )}
      </div>

      {/* Área das mensagens */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3" aria-live="polite">
        {mensagens.length === 0 && !isEnviando ? (
          <div className="py-12 text-center text-slate-400 max-w-sm mx-auto">
            <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">Atendimento Pro</p>
            <p className="text-xs text-slate-400 mt-1">
              Olá! Pergunte sobre suas convocações, registro de ponto, atestados, faltas ou
              uniforme. Ex.: <em>&ldquo;Recebi convocação?&rdquo;</em>
            </p>
          </div>
        ) : (
          mensagens.map((msg) => {
            const isMinha = msg.role === 'user'
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMinha ? 'items-end' : 'items-start'}`}
              >
                <div className="text-[10px] text-slate-400 px-1 mb-0.5 flex items-center gap-1">
                  <span>{isMinha ? 'Você' : 'Atendimento Pro'}</span>
                  <span>&bull;</span>
                  <span>{formatDateTimeBR(msg.created.toISOString())}</span>
                </div>
                <div
                  style={isMinha ? { backgroundColor: corPrimaria, color: '#ffffff' } : undefined}
                  className={`max-w-[88%] sm:max-w-[70%] rounded-2xl px-3.5 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-sm shadow-xs break-all sm:break-words whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed ${
                    isMinha
                      ? 'rounded-tr-xs text-white'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-tl-xs'
                  }`}
                >
                  {msg.texto}
                  <div
                    className={`flex items-center justify-end gap-1 mt-1 text-[11px] sm:text-[10px] ${
                      isMinha ? 'text-white/80' : 'text-slate-400'
                    }`}
                  >
                    <span>{formatTimeSP(msg.created.toISOString())}</span>
                    {isMinha &&
                      (msg.status === 'error' ? (
                        <span title="Falha no envio">
                          <Check className="w-3.5 h-3.5 text-red-300 inline" />
                        </span>
                      ) : msg.status === 'sent' ? (
                        <CheckCheck className="w-3.5 h-3.5 text-white inline" />
                      ) : (
                        <Check className="w-3.5 h-3.5 opacity-70 inline" />
                      ))}
                  </div>
                </div>
              </div>
            )
          })
        )}
        {isEnviando && (
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-2xl rounded-tl-xs px-4 py-2.5 text-sm text-slate-500 shadow-xs">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Atendimento Pro está digitando...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Caixa de envio */}
      <div className="p-3 sm:p-4 bg-white border-t border-slate-200">
        <form onSubmit={handleEnviar} className="flex items-center gap-2">
          <Input
            placeholder="Digite sua pergunta... (Pressione Enter para enviar)"
            value={textoInput}
            onChange={(e) => setTextoInput(e.target.value)}
            disabled={isEnviando}
            maxLength={4000}
            className="flex-1 text-xs sm:text-sm h-10 bg-slate-50 border-slate-200 focus:bg-white"
            aria-label="Mensagem para o Atendimento Pro"
          />
          <Button
            type="submit"
            disabled={isEnviando || !textoInput.trim()}
            style={{ backgroundColor: corPrimaria }}
            className="h-10 px-4 text-white font-medium shadow-xs hover:opacity-90"
          >
            {isEnviando ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Send className="w-4 h-4 sm:mr-1.5" />
                <span className="hidden sm:inline">Enviar</span>
              </>
            )}
          </Button>
        </form>
        <div className="text-[10px] text-slate-400 mt-1.5 flex items-center justify-between px-1">
          <span>Assistente com IA • Confira informações importantes com o RH</span>
          <span>Enter para enviar</span>
        </div>
      </div>
    </div>
  )
}

export default ChatAtendimentoPro
