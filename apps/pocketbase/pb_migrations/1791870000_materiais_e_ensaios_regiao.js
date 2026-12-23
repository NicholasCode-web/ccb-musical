/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    var INSTR =
      '(@request.auth.role = "instrutor" || @request.auth.role = "encarregado_orquestra" || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao")';

    // --- material_categories (fixed + dynamic folders for the PDF library) ---
    var categories;
    try {
      categories = app.findCollectionByNameOrId('material_categories');
    } catch (_) {
      categories = new Collection({
        name: 'material_categories',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != "" && ' + INSTR,
        updateRule: '@request.auth.id != "" && ' + INSTR,
        deleteRule: '@request.auth.id != "" && ' + INSTR,
        fields: [
          { name: 'name', type: 'text', required: true, max: 80 },
          { name: 'sort', type: 'number', onlyInt: true },
          { name: 'owner', type: 'relation', maxSelect: 1, collectionId: users.id, cascadeDelete: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_material_categories_name ON material_categories (name)'],
      });
      app.save(categories);
    }

    // Seed the 3 default categories if missing.
    const defaults = [
      { name: 'Métodos', sort: 1 },
      { name: 'Atividades', sort: 2 },
      { name: 'MSA', sort: 3 },
    ];
    for (const d of defaults) {
      var existing = [];
      try {
        existing = app.findRecordsByFilter('material_categories', 'name = "' + d.name + '"');
      } catch (_) {}
      if (!existing || existing.length === 0) {
        const rec = new Record(categories);
        rec.set('name', d.name);
        rec.set('sort', d.sort);
        try { app.save(rec); } catch (_) {}
      }
    }

    // --- materials (uploaded PDFs, one per category) ---
    var materials;
    try {
      materials = app.findCollectionByNameOrId('materials');
    } catch (_) {
      materials = new Collection({
        name: 'materials',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != "" && ' + INSTR,
        updateRule: 'owner = @request.auth.id',
        deleteRule: 'owner = @request.auth.id || ' + INSTR,
        fields: [
          { name: 'title', type: 'text', required: true, max: 200 },
          {
            name: 'category',
            type: 'relation',
            required: true,
            maxSelect: 1,
            collectionId: categories.id,
            cascadeDelete: true,
          },
          {
            name: 'file',
            type: 'file',
            required: true,
            maxSelect: 1,
            maxSize: 20971520,
            mimeTypes: ['application/pdf'],
          },
          { name: 'owner', type: 'relation', required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_materials_category ON materials (category)'],
      });
      app.save(materials);
    }

    // --- regional_rehearsals (per-comum recurring rehearsal schedule) ---
    var rehearsals;
    try {
      rehearsals = app.findCollectionByNameOrId('regional_rehearsals');
    } catch (_) {
      rehearsals = new Collection({
        name: 'regional_rehearsals',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != "" && ' + INSTR,
        updateRule: 'owner = @request.auth.id || ' + INSTR,
        deleteRule: 'owner = @request.auth.id || ' + INSTR,
        fields: [
          { name: 'comum', type: 'text', required: true, max: 120 },
          {
            name: 'ordinal',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['1', '2', '3', '4', 'last'],
          },
          {
            name: 'weekday',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['0', '1', '2', '3', '4', '5', '6'],
          },
          { name: 'time', type: 'text', required: true, max: 20 },
          { name: 'specific_date', type: 'date' },
          { name: 'owner', type: 'relation', required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_regional_rehearsals_comum ON regional_rehearsals (comum)'],
      });
      app.save(rehearsals);
    }
  },
  (app) => {
    try { app.delete(app.findCollectionByNameOrId('regional_rehearsals')); } catch (_) {}
    try { app.delete(app.findCollectionByNameOrId('materials')); } catch (_) {}
    try { app.delete(app.findCollectionByNameOrId('material_categories')); } catch (_) {}
  },
);
