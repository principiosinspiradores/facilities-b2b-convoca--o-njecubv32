// Migration 0061 — campo aditivo/nullable `lembrete_enviado_at` (date) em `convocacoes`.
// Usado pelo novo cron `lembrete_convocacao_pendente` (pocketbase/hooks/cron_lembrete_convocacao_pendente.js)
// para garantir no máximo UM lembrete por convocação. Nada além disso é alterado.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('convocacoes')
    if (!col.fields.getByName('lembrete_enviado_at')) {
      col.fields.add(
        new DateField({
          name: 'lembrete_enviado_at',
        }),
      )
    }
    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('convocacoes')
      const f = col.fields.getByName('lembrete_enviado_at')
      if (f) col.fields.removeByName('lembrete_enviado_at')
      app.save(col)
    } catch (_) {}
  },
)
