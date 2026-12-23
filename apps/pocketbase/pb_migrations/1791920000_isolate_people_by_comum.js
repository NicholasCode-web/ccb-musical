/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    // Reverte a visibilidade global: alunos e músicos oficializados voltam a
    // ser isolados por Comum. Um usuário autenticado vê apenas as pessoas
    // (usuários) da sua própria Comum — além de si mesmo. Encarregados
    // regionais e administração continuam enxergando todas as Comuns, pois
    // supervisionam mais de uma. Os filtros por atividade (GEM = alunos;
    // Cultos e Ensaios = oficializados) continuam sendo aplicados no cliente.
    const users = app.findCollectionByNameOrId('users');
    users.listRule =
      'id = @request.auth.id || (comum = @request.auth.comum && @request.auth.id != "") || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao"';
    users.viewRule = users.listRule;
    app.save(users);

    // Sessões de frequência seguem o mesmo isolamento por Comum.
    const freq = app.findCollectionByNameOrId('frequency_sessions');
    freq.listRule =
      '@request.auth.id != "" && (comum = @request.auth.comum || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao")';
    freq.viewRule = freq.listRule;
    app.save(freq);
  },
  (app) => {
    // Restaura a visibilidade global anterior a esta migração.
    const users = app.findCollectionByNameOrId('users');
    users.listRule = '@request.auth.id != ""';
    users.viewRule = '@request.auth.id != ""';
    app.save(users);

    const freq = app.findCollectionByNameOrId('frequency_sessions');
    freq.listRule = '@request.auth.id != ""';
    freq.viewRule = '@request.auth.id != ""';
    app.save(freq);
  },
);
