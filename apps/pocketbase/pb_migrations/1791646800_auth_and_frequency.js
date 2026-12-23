/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // --- Profile / role / comum fields on the existing users auth collection ---
    function addField(name, field) {
      if (!users.fields.getByName(name)) users.fields.add(field);
    }

    addField('firstName', new TextField({ name: 'firstName', max: 80 }));
    addField('lastName', new TextField({ name: 'lastName', max: 80 }));
    addField('age', new NumberField({ name: 'age', min: 0, max: 120 }));
    addField('cpf', new TextField({ name: 'cpf', max: 14 }));
    addField('phone', new TextField({ name: 'phone', max: 20 }));
    addField('instrument', new TextField({ name: 'instrument', max: 80 }));
    addField('comum', new TextField({ name: 'comum', max: 120 }));

    // role is privileged — lock it on update and create.
    if (!users.fields.getByName('role')) {
      users.fields.add(
        new SelectField({
          name: 'role',
          required: true,
          maxSelect: 1,
          values: ['aluno', 'instrutor', 'encarregado_orquestra', 'encarregado_regional', 'administracao'],
        }),
      );
    }

    // Public sign-up (registration is open). Role is user-selected at registration per requirement.
    users.createRule = '@request.auth.id = ""';
    // Self-update, but role cannot be changed by the user (only admins).
    users.updateRule =
      "(id = @request.auth.id && @request.body.role:changed = false) || @request.auth.role = 'administracao'";
    users.listRule = 'id = @request.auth.id || (comum = @request.auth.comum && (@request.auth.role = "instrutor" || @request.auth.role = "encarregado_orquestra")) || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao"';
    users.viewRule =
      'id = @request.auth.id || (comum = @request.auth.comum && (@request.auth.role = "instrutor" || @request.auth.role = "encarregado_orquestra")) || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao"';
    app.save(users);

    // --- Frequency sessions collection (GEM, Cultos, Ensaios) ---
    let freq;
    try {
      freq = app.findCollectionByNameOrId('frequency_sessions');
    } catch (_) {
      freq = new Collection({
        name: 'frequency_sessions',
        type: 'base',
        // Same-comum reads for local roles; regional/admin see everything.
        listRule:
          '@request.auth.id != "" && (comum = @request.auth.comum || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao")',
        viewRule:
          '@request.auth.id != "" && (comum = @request.auth.comum || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao")',
        createRule: '@request.auth.id != "" && @request.body.owner = @request.auth.id',
        updateRule: 'owner = @request.auth.id',
        deleteRule: 'owner = @request.auth.id',
        fields: [
          { name: 'type', type: 'select', required: true, maxSelect: 1, values: ['gem', 'culto', 'ensaio'] },
          { name: 'comum', type: 'text', required: true, max: 120 },
          { name: 'date', type: 'date', required: true },
          { name: 'window_label', type: 'text', max: 60 },
          { name: 'entries', type: 'json', maxSize: 500000 },
          { name: 'metrics', type: 'json', maxSize: 50000 },
          {
            name: 'owner',
            type: 'relation',
            required: true,
            maxSelect: 1,
            collectionId: users.id,
            cascadeDelete: true,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_freq_comum_type ON frequency_sessions (comum, type)',
          'CREATE INDEX idx_freq_date ON frequency_sessions (date)',
        ],
      });
      app.save(freq);
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('frequency_sessions'));
    } catch (_) {}
    // Best-effort revert of users rules/fields — leave fields in place to avoid data loss.
    const users = app.findCollectionByNameOrId('users');
    users.createRule = null;
    users.updateRule = 'id = @request.auth.id';
    app.save(users);
  },
);
