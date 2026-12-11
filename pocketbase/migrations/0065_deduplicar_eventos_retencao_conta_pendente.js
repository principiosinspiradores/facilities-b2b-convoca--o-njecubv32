// pocketbase/migrations/0065_deduplicar_eventos_retencao_conta_pendente.js
// CORREÇÃO 3b (segurança/estabilidade): o cron de liberação de payouts criava um
// evento `retencao_conta_pendente` novo para cada payout retido sem verificar se já
// existia, acumulando duplicados. Esta migration é IDEMPOTENTE e remove APENAS os
// registros DUPLICADOS de `retencao_conta_pendente` em `payment_events` (mesmo
// payout), mantendo exatamente 1 (o mais antigo) de cada grupo. Nenhum outro dado é
// tocado e, em banco vazio (sem eventos desse tipo), ela é um no-op.
//
// IMPORTANTE (performance): a coleção tem dezenas de milhares de eventos desse tipo,
// então o processamento é feito em LOTES paginados (findRecordsByFilter com filtro
// por `tipo`, que usa o índice idx_payment_events_tipo). A tabela é append-only
// (eventos nunca são atualizados), logo a ordem natural (rowid ascendente)
// corresponde à ordem de criação — o primeiro evento de cada payout encontrado é o
// mais antigo. Apagar durante a varredura desloca o rowid das linhas seguintes;
// para não pular registros, cada rodada avança pelo total processado, recalculando
// o offset dentro do próprio bloco de leitura.
migrate(
  (app) => {
    const FILTRO = "tipo = 'retencao_conta_pendente'"
    const TAM_LOTE = 500

    // Guarda de duplicados no nível do banco: índice único PARCIAL (apenas para
    // tipo = 'retencao_conta_pendente') impede que o acúmulo volte a acontecer.
    // Idempotente: cria apenas se ainda não existir.
    try {
      const col = app.findCollectionByNameOrId('payment_events')
      const jaExiste = (col.indexes || []).some((idx) =>
        idx.includes('uq_payment_events_retencao_payout'),
      )
      if (!jaExiste) {
        col.addIndex(
          'uq_payment_events_retencao_payout',
          ['payout'],
          true,
          "tipo = 'retencao_conta_pendente'",
        )
        app.save(col)
      }
    } catch (eIdx) {
      console.log('[0065] Aviso ao criar índice de deduplicação: ' + String(eIdx))
    }

    // Limpeza idempotente: para cada payout com mais de 1 evento, manter o mais
    // antigo e apagar só os extras.
    let mantidos = 0
    let apagados = 0
    let processados = 0
    const vistosGlobal = {}
    let lote
    do {
      const offsetDaRodada = processados - apagados
      lote = app.findRecordsByFilter('payment_events', FILTRO, '', TAM_LOTE, offsetDaRodada)
      if (!lote || lote.length === 0) break

      for (let i = 0; i < lote.length; i++) {
        processados++
        const payoutId = lote[i].getString('payout')
        if (vistosGlobal[payoutId]) {
          app.delete(lote[i])
          apagados++
        } else {
          vistosGlobal[payoutId] = true
          mantidos++
        }
      }
    } while (lote.length === TAM_LOTE && apagados < 200000)

    console.log(
      '[0065] Dedup retencao_conta_pendente: ' +
        mantidos +
        ' mantidos, ' +
        apagados +
        ' duplicados apagados',
    )
  },
  (app) => {
    // Down: no-op deliberado — nunca recriar eventos apagados (dados não podem
    // ser reconstituídos e a regra do dono proíbe reespelhar dados removidos).
  },
)
