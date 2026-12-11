// pocketbase/migrations/0065_deduplicar_eventos_retencao_conta_pendente.js
// CORREÇÃO 3b (segurança/estabilidade): o cron de liberação de payouts criava um
// evento `retencao_conta_pendente` novo para cada payout retido sem verificar se já
// existia, acumulando duplicados. Esta migration é IDEMPOTENTE e remove APENAS os
// registros DUPLICADOS de `retencao_conta_pendente` em `payment_events` (mesmo
// payout), mantendo exatamente 1 (o mais antigo, = menor rowid) de cada grupo.
// Nenhum outro dado é tocado e, em banco vazio, ela é um no-op.
//
// NOTA DE PERFORMANCE: a tabela tem DEZENAS DE MILHARES de eventos desse tipo —
// varredura em JS (findRecordsByFilter sem limite) estoura o timeout de 30s do
// apply. Por isso a limpeza usa SQL set-based (GROUP BY payout) e o índice único
// é criado por DDL direto (a assinatura de addIndex neste ambiente coloca o 4º
// argumento na posição errada — ver 0066).
migrate(
  (app) => {
    const TIPO = 'retencao_conta_pendente'

    // 1) Limpeza idempotente: mantém apenas o evento mais antigo (menor rowid) por
    // payout. A tabela é append-only (eventos nunca são atualizados), logo rowid
    // ascendente = ordem de criação.
    try {
      const res = app
        .db()
        .newQuery(
          'DELETE FROM `payment_events` WHERE `tipo` = {:t1} AND `rowid` NOT IN (SELECT MIN(`rowid`) FROM `payment_events` WHERE `tipo` = {:t2} GROUP BY `payout`)',
        )
        .bind({ t1: TIPO, t2: TIPO })
        .execute()
      let n = 0
      if (res) {
        if (typeof res.rowsAffected === 'function') n = res.rowsAffected()
        else if (res.rowsAffected) n = res.rowsAffected
      }
      console.log('[0065] Dedup retencao_conta_pendente: ' + n + ' duplicados apagados')
    } catch (eDedup) {
      console.log('[0065] Erro na deduplicação: ' + String(eDedup))
      throw eDedup
    }

    // 2) Guarda de duplicados no nível do banco: índice único PARCIAL por payout
    // (apenas para tipo = 'retencao_conta_pendente'). Criado via DDL direto para
    // garantir a coluna correta (`payout`). Idempotente: substitui somente a
    // definição com este mesmo nome.
    try {
      const col = app.findCollectionByNameOrId('payment_events')
      const IDX_NAME = 'uq_payment_events_retencao_payout'
      const IDX_DDL =
        "CREATE UNIQUE INDEX `uq_payment_events_retencao_payout` ON `payment_events` (`payout`) WHERE `tipo` = 'retencao_conta_pendente'"
      const atuais = col.indexes || []
      const filtrados = atuais.filter((ix) => !ix.includes(IDX_NAME))
      filtrados.push(IDX_DDL)
      col.indexes = filtrados
      app.save(col)
    } catch (eIdx) {
      console.log('[0065] Aviso ao criar índice de deduplicação: ' + String(eIdx))
    }
  },
  (app) => {
    // Down: no-op deliberado — nunca recriar eventos apagados (dados não podem
    // ser reconstituídos e a regra do dono proíbe reespelhar dados removidos).
  },
)
