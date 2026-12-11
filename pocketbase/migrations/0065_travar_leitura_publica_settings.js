// pocketbase/migrations/0065_travar_leitura_publica_settings.js
// CORREÇÃO 1 (segurança): a coleção `settings` estava com listRule/viewRule vazios
// (leitura pública anônima), expondo empresa_pix_chave, vapid_private_key e
// empresa_mp_client_id. Esta migration é ADITIVA (nada é apagado): apenas trava
// list/view para exigir autenticação. As regras de escrita (create/update/delete,
// exclusivas de admin) permanecem exatamente como estavam.
// A chave pública VAPID não precisa mais vir daqui: o front obtém a chave pública
// pela rota autenticada GET /backend/v1/push/vapid-public-key, e hooks leem settings
// com acesso admin ($app), que não passa pelas regras de API.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('settings')

    col.listRule = "@request.auth.id != ''"
    col.viewRule = "@request.auth.id != ''"

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('settings')

    // Estado anterior (regras vazias = leitura pública)
    col.listRule = ''
    col.viewRule = ''

    app.save(col)
  },
)
