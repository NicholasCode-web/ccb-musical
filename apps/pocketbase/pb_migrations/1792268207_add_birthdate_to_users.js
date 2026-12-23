/// <reference path="../pb_data/types.d.ts" />

// Adiciona o campo birthDate (data de nascimento) à coleção users, substituindo
// o uso do campo "age" no cadastro. Assim a data de nascimento informada no
// cadastro já alimenta a área de aniversariantes do painel do responsável.
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');
    if (!users.fields.getByName('birthDate')) {
      users.fields.add(new DateField({ name: 'birthDate' }));
    }
    app.save(users);
  },
  (app) => {
    const users = app.findCollectionByNameOrId('users');
    users.fields.removeByName('birthDate');
    app.save(users);
  },
);
