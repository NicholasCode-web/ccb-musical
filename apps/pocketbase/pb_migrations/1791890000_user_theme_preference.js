/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // Per-user color palette preference. Stored on the account so the chosen
    // theme follows the user across devices and never affects other users.
    if (!users.fields.getByName('theme')) {
      users.fields.add(
        new TextField({
          name: 'theme',
          max: 20,
        }),
      );
    }

    app.save(users);
  },
  (app) => {
    const users = app.findCollectionByNameOrId('users');
    const field = users.fields.getByName('theme');
    if (field) users.fields.remove(field);
    app.save(users);
  },
);
