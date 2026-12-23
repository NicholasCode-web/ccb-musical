/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');
    const role = users.fields.getByName('role');
    role.values = [
      'aluno',
      'musico',
      'organista',
      'instrutor',
      'encarregado_orquestra',
      'encarregado_regional',
      'administracao',
    ];
    app.save(users);
  },
  (app) => {
    const users = app.findCollectionByNameOrId('users');
    const role = users.fields.getByName('role');
    role.values = [
      'aluno',
      'musico',
      'instrutor',
      'encarregado_orquestra',
      'encarregado_regional',
      'administracao',
    ];
    app.save(users);
  },
);
