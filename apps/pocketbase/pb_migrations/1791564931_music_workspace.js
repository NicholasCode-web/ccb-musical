migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  users.createRule = null;
  app.save(users);
  let collection;
  try { collection = app.findCollectionByNameOrId('music_workspaces'); } catch (_) {
    collection = new Collection({ name: 'music_workspaces', type: 'base',
      listRule: '@request.auth.id != "" && owner = @request.auth.id',
      viewRule: '@request.auth.id != "" && owner = @request.auth.id',
      createRule: '@request.auth.id != "" && @request.body.owner = @request.auth.id',
      updateRule: 'owner = @request.auth.id && @request.body.owner:changed = false',
      deleteRule: 'owner = @request.auth.id',
      fields: [
        { name: 'owner', type: 'relation', collectionId: users.id, required: true, maxSelect: 1, cascadeDelete: true },
        { name: 'content', type: 'json', required: true, maxSize: 2000000 },
        { name: 'created', type: 'autodate', onCreate: true },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true }
      ], indexes: ['CREATE UNIQUE INDEX idx_music_owner ON music_workspaces (owner)'] });
    app.save(collection);
  }
}, (app) => { app.delete(app.findCollectionByNameOrId('music_workspaces')); });
