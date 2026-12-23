/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    var INSTR =
      '(@request.auth.role = "instrutor" || @request.auth.role = "encarregado_orquestra" || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao")';

    var activities = app.findCollectionByNameOrId('activities');
    // Allow any instructor/manager/admin to delete generated activities, not
    // only the original owner — matches materials, hymn_calls and
    // regional_rehearsals. Fixes the 404 ("no rows in result set") that occurred
    // when a manager tried to delete an activity created by another user.
    activities.deleteRule = 'owner = @request.auth.id || ' + INSTR;
    activities.updateRule = 'owner = @request.auth.id || ' + INSTR;
    app.save(activities);
  },
  (app) => {
    var activities = app.findCollectionByNameOrId('activities');
    activities.deleteRule = 'owner = @request.auth.id';
    activities.updateRule = 'owner = @request.auth.id';
    app.save(activities);
  },
);
