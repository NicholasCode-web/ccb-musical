/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    var settings;
    try {
      settings = app.findCollectionByNameOrId('app_settings');
    } catch (_) {
      settings = new Collection({
        name: 'app_settings',
        type: 'base',
        // Any signed-in user can read the global setting (so everyone sees
        // whether the support section is visible).
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        // Only the owner account may create / update the setting.
        createRule: '@request.auth.email = "nickbritto4@gmail.com"',
        updateRule: '@request.auth.email = "nickbritto4@gmail.com"',
        deleteRule: null,
        fields: [
          { name: 'support_visible', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      });
      app.save(settings);
    }

    // Seed the single global settings record if it does not exist yet.
    var existing = [];
    try {
      existing = app.findRecordsByFilter('app_settings', '1=1');
    } catch (_) {}
    if (!existing || existing.length === 0) {
      const rec = new Record(settings);
      rec.set('support_visible', true);
      try {
        app.save(rec);
      } catch (_) {}
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('app_settings'));
    } catch (_) {}
  },
);
