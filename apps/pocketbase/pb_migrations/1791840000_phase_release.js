/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    // --- student_notes: add released_phases (JSON array of phase numbers) ---
    // The instructor marks which MSA phases are released for a student; the
    // student's exam grid only allows starting a released phase.
    var notes;
    try {
      notes = app.findCollectionByNameOrId('student_notes');
    } catch (_) {
      notes = null;
    }
    if (notes) {
      if (!notes.fields.getByName('released_phases')) {
        notes.fields.add(new JSONField({ name: 'released_phases', maxSize: 2000 }));
      }
      app.save(notes);
    }

    // --- activity_assignments: allow the assigned student to update their own
    // assignment (so they can mark it "completed"). Instructors keep full access.
    var assignments;
    try {
      assignments = app.findCollectionByNameOrId('activity_assignments');
    } catch (_) {
      assignments = null;
    }
    if (assignments) {
      assignments.updateRule =
        'student = @request.auth.id || (@request.auth.role = "instrutor" || @request.auth.role = "encarregado_orquestra" || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao")';
      app.save(assignments);
    }
  },
  (app) => {
    // best-effort rollback
    try {
      var notes = app.findCollectionByNameOrId('student_notes');
      var f = notes.fields.getByName('released_phases');
      if (f) notes.fields.remove(f);
      app.save(notes);
    } catch (_) {}
  },
);
