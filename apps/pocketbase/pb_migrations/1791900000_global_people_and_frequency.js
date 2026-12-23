/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    // Users: lista global — todos os usuários autenticados veem todos os alunos
    // e músicos oficializados, sem filtro por Comum. Novos cadastros e
    // oficializações ficam visíveis para todos, sem exceção.
    const users = app.findCollectionByNameOrId('users');
    users.listRule = '@request.auth.id != ""';
    users.viewRule = '@request.auth.id != ""';
    app.save(users);

    // Frequency sessions: também globais, sem filtro por Comum, para que a
    // marcação de presença reflita o mesmo banco de pessoas para todos.
    const freq = app.findCollectionByNameOrId('frequency_sessions');
    freq.listRule = '@request.auth.id != ""';
    freq.viewRule = '@request.auth.id != ""';
    app.save(freq);
  },
  (app) => {
    const users = app.findCollectionByNameOrId('users');
    users.listRule =
      'id = @request.auth.id || (comum = @request.auth.comum && (@request.auth.role = "instrutor" || @request.auth.role = "encarregado_orquestra")) || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao"';
    users.viewRule = users.listRule;
    app.save(users);

    const freq = app.findCollectionByNameOrId('frequency_sessions');
    freq.listRule =
      '@request.auth.id != "" && (comum = @request.auth.comum || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao")';
    freq.viewRule = freq.listRule;
    app.save(freq);
  },
);
