import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatCurrencyBRL, formatDateTimeBR } from '@/lib/formatters'
import { formatarCPF, mascararCPF } from '@/lib/cpf'
import { UserRecord } from '@/types/facilities'
import {
  Mail,
  Phone,
  Clock,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Edit,
  Lock,
  Unlock,
  MapPin,
} from 'lucide-react'

interface GateMobileCardsProps {
  pros: UserRecord[]
  isAdmin: boolean
  actionLoadingId: string | null
  onResendInvite: (pro: UserRecord) => void
  onToggleBlock: (pro: UserRecord) => void
  onEdit: (pro: UserRecord) => void
}

/**
 * Lista de cartões do Gate de Pros — renderizada SOMENTE abaixo do breakpoint `sm`.
 * Substitui a tabela (min-w-[980px] + colunas sticky) que trunca o conteúdo em telas estreitas.
 * Rolagem apenas vertical, sem scroll horizontal e sem colunas fixas.
 */
export function GateMobileCards({
  pros,
  isAdmin,
  actionLoadingId,
  onResendInvite,
  onToggleBlock,
  onEdit,
}: GateMobileCardsProps) {
  return (
    <div className="sm:hidden flex flex-col gap-3 pb-2">
      {pros.map((p) => {
        const isTeste = p.status === 'teste'

        const docs = p.documentos || []
        const docsVerificados = docs.filter((d: any) => d.status === 'verificado').length
        const docsRejeitados = docs.filter((d: any) => d.status === 'rejeitado').length
        const docsPendentes = docs.filter((d: any) => d.status === 'pendente').length

        const end = (p.endereco_completo as any) || {}
        const localTexto = end.bairro || end.cidade || '—'

        const funcsList = Array.isArray(p.funcoes) && p.funcoes.length > 0 ? p.funcoes : ['Geral']

        return (
          <div
            key={p.id}
            className="border border-slate-200 rounded-lg bg-white p-3.5 shadow-xs break-words"
          >
            {/* Nome (destaque) e contato */}
            <div className="font-semibold text-slate-900 text-base leading-snug">
              {p.name || 'Sem nome'}
            </div>
            <div className="text-xs text-slate-500 font-mono flex items-start gap-1.5 mt-1">
              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span className="break-all">{p.email}</span>
            </div>
            {p.telefone && (
              <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{p.telefone}</span>
              </div>
            )}

            {/* Local (bairro/cidade, como na tabela) */}
            <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{localTexto}</span>
            </div>

            {/* Funções (chips como hoje) */}
            <div className="flex flex-wrap gap-1 mt-2.5">
              {funcsList.map((fn, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center text-[10px] font-medium bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200"
                >
                  {fn}
                </span>
              ))}
            </div>

            {/* Status + verificação de e-mail */}
            <div className="flex flex-wrap gap-1.5 items-center mt-2.5">
              {p.status === 'ativo' && (
                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px]">
                  Ativo
                </Badge>
              )}
              {isTeste && (
                <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px]">
                  {(() => {
                    const diasTeste = Number(p.periodo_teste_dias) || 0
                    let restam = 0
                    if (p.created && diasTeste > 0) {
                      const createdMs = new Date(p.created.replace(' ', 'T')).getTime()
                      const diffDias = Math.floor((Date.now() - createdMs) / (1000 * 60 * 60 * 24))
                      restam = Math.max(0, diasTeste - diffDias)
                    }
                    return `Em Teste (restam ${restam} ${restam === 1 ? 'dia' : 'dias'})`
                  })()}
                </Badge>
              )}
              {p.status === 'suspenso' && (
                <Badge className="bg-rose-100 text-rose-800 border-rose-200 text-[10px]">
                  Suspenso
                </Badge>
              )}
              {p.status === 'bloqueado' && (
                <Badge className="bg-slate-800 text-white text-[10px]">Bloqueado</Badge>
              )}
              {p.verified ? (
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 text-[10px] font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                  E-mail verificado
                </Badge>
              ) : (
                <Badge className="bg-amber-50 text-amber-800 border-amber-300 text-[10px] font-medium flex items-center gap-1">
                  <AlertTriangle className="w-2.5 h-2.5 text-amber-600" />
                  E-mail não verificado
                </Badge>
              )}
            </div>

            {/* CPF conforme regra atual (admin completo / empresa mascarado) */}
            <div className="text-xs text-slate-600 mt-2.5">
              CPF:{' '}
              {p.cpf ? (
                <span className="font-mono font-medium text-slate-800">
                  {isAdmin ? formatarCPF(p.cpf) : mascararCPF(p.cpf)}
                </span>
              ) : (
                <span className="italic text-slate-400">Não inf.</span>
              )}
            </div>

            {/* Documentos + último acesso */}
            <div className="text-xs text-slate-600 mt-1.5 flex flex-col gap-1">
              <div className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  Documentos:{' '}
                  <span className="font-semibold text-slate-800">
                    {docsVerificados} de {docs.length || 3}
                  </span>
                </span>
              </div>
              {(docsPendentes > 0 || docsRejeitados > 0) && (
                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  {docsPendentes > 0 && (
                    <span className="text-amber-600 font-medium">{docsPendentes} pendente(s)</span>
                  )}
                  {docsRejeitados > 0 && (
                    <span className="text-rose-600 font-medium">{docsRejeitados} recusado(s)</span>
                  )}
                </div>
              )}
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <Clock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                <span>
                  {p.ultimo_acesso
                    ? `Último acesso: ${formatDateTimeBR(p.ultimo_acesso)}`
                    : 'Nunca acessou'}
                </span>
              </div>
              {isTeste && (
                <div className="text-[10px] text-amber-700 font-semibold">
                  Ajuda Custo: {formatCurrencyBRL(p.ajuda_custo || 50)}
                </div>
              )}
            </div>

            {/* Ações (mesmos handlers da tabela) */}
            <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                disabled={actionLoadingId === `invite-${p.id}`}
                className="w-full text-slate-700 border-slate-200 hover:bg-slate-100 text-xs h-8"
                onClick={() => onResendInvite(p)}
              >
                <Mail className="w-3.5 h-3.5 mr-1 text-primary" />
                Reenviar Convite
              </Button>

              {isAdmin &&
                (p.status === 'bloqueado' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={actionLoadingId === p.id}
                    className="w-full text-emerald-700 border-emerald-200 hover:bg-emerald-50 text-xs h-8"
                    onClick={() => onToggleBlock(p)}
                  >
                    <Unlock className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                    Desbloquear
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={actionLoadingId === p.id}
                    className="w-full text-rose-700 border-rose-200 hover:bg-rose-50 text-xs h-8"
                    onClick={() => onToggleBlock(p)}
                  >
                    <Lock className="w-3.5 h-3.5 mr-1 text-rose-600" />
                    Bloquear
                  </Button>
                ))}

              <Button
                variant="default"
                size="sm"
                className="w-full text-xs h-8"
                onClick={() => onEdit(p)}
              >
                <Edit className="w-3.5 h-3.5 mr-1" />
                Editar & Gate
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
