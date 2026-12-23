/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const collection = new Collection({
      type: 'base',
      name: 'hymn_calls',
      // Registros globais: todos os usuários autenticados veem os hinos
      // chamados, sem filtro por Comum (mesmo padrão da frequência).
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule:
        '@request.auth.id != "" && (@request.auth.role = "instrutor" || @request.auth.role = "encarregado_orquestra" || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao")',
      updateRule:
        'owner = @request.auth.id || (@request.auth.role = "instrutor" || @request.auth.role = "encarregado_orquestra" || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao")',
      deleteRule:
        'owner = @request.auth.id || (@request.auth.role = "instrutor" || @request.auth.role = "encarregado_orquestra" || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao")',
      fields: [
        { name: 'hymn_number', type: 'number', required: true, min: 1, max: 480, onlyInt: true },
        { name: 'date', type: 'date', required: true },
        { name: 'comum', type: 'text', max: 120 },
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
        'CREATE INDEX idx_hymn_calls_number ON hymn_calls (hymn_number)',
        'CREATE INDEX idx_hymn_calls_date ON hymn_calls (date)',
      ],
    });
    app.save(collection);
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('hymn_calls');
    app.delete(collection);
  },
);
