/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 'official' bool — marks oficializado musicians (used by the CULTOS frequency filter)
    if (!users.fields.getByName('official')) {
      users.fields.add(new BoolField({ name: 'official' }));
    }
    app.save(users);

    var INSTR =
      '(@request.auth.role = "instrutor" || @request.auth.role = "encarregado_orquestra" || @request.auth.role = "encarregado_regional" || @request.auth.role = "administracao")';

    // --- activities (theoretical/practical tasks created by instructors) ---
    var activities;
    try {
      activities = app.findCollectionByNameOrId('activities');
    } catch (_) {
      activities = new Collection({
        name: 'activities',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != "" && ' + INSTR,
        updateRule: 'owner = @request.auth.id',
        deleteRule: 'owner = @request.auth.id',
        fields: [
          { name: 'title', type: 'text', required: true, max: 200 },
          { name: 'description', type: 'text', max: 2000 },
          { name: 'type', type: 'select', required: true, maxSelect: 1, values: ['theory', 'practice'] },
          { name: 'owner', type: 'relation', required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      });
      app.save(activities);
    }

    // --- activity_assignments (links an activity to one student) ---
    var assignments;
    try {
      assignments = app.findCollectionByNameOrId('activity_assignments');
    } catch (_) {
      assignments = new Collection({
        name: 'activity_assignments',
        type: 'base',
        listRule: 'student = @request.auth.id || ' + INSTR,
        viewRule: 'student = @request.auth.id || ' + INSTR,
        createRule: '@request.auth.id != "" && ' + INSTR,
        updateRule: '@request.auth.id != "" && ' + INSTR,
        deleteRule: '@request.auth.id != "" && ' + INSTR,
        fields: [
          { name: 'activity', type: 'relation', required: true, maxSelect: 1, collectionId: activities.id, cascadeDelete: true },
          { name: 'student', type: 'relation', required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
          { name: 'status', type: 'select', required: true, maxSelect: 1, values: ['pending', 'completed'] },
          { name: 'owner', type: 'relation', required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_activity_assignment ON activity_assignments (activity, student)'],
      });
      app.save(assignments);
    }

    // --- exam_questions (question bank, 16 phases, instructor-only reads) ---
    var questions;
    try {
      questions = app.findCollectionByNameOrId('exam_questions');
    } catch (_) {
      questions = new Collection({
        name: 'exam_questions',
        type: 'base',
        listRule: INSTR,
        viewRule: INSTR,
        createRule: '@request.auth.id != "" && ' + INSTR,
        updateRule: 'owner = @request.auth.id',
        deleteRule: 'owner = @request.auth.id',
        fields: [
          { name: 'phase', type: 'number', required: true, min: 1, max: 16, onlyInt: true },
          { name: 'question', type: 'text', required: true, max: 2000 },
          { name: 'image', type: 'file', maxSelect: 1, maxSize: 5242880, mimeTypes: ['image/jpeg', 'image/png', 'image/webp'] },
          { name: 'options', type: 'json', required: true, maxSize: 10000 },
          { name: 'correct_index', type: 'number', required: true, min: 0, onlyInt: true },
          { name: 'owner', type: 'relation', required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_exam_questions_phase ON exam_questions (phase)'],
      });
      app.save(questions);
    }

    // --- exam_attempts (per-student-per-phase attempt/score/block state) ---
    var attempts;
    try {
      attempts = app.findCollectionByNameOrId('exam_attempts');
    } catch (_) {
      attempts = new Collection({
        name: 'exam_attempts',
        type: 'base',
        listRule: 'student = @request.auth.id || ' + INSTR,
        viewRule: 'student = @request.auth.id || ' + INSTR,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'student', type: 'relation', required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
          { name: 'phase', type: 'number', required: true, min: 1, max: 16, onlyInt: true },
          { name: 'attempts_used', type: 'number', onlyInt: true },
          { name: 'best_score', type: 'number', onlyInt: true },
          { name: 'passed', type: 'bool' },
          { name: 'blocked', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_exam_attempts_student_phase ON exam_attempts (student, phase)'],
      });
      app.save(attempts);
    }

    // --- student_notes (mirrors "Para a próxima aula" so the student can read it) ---
    var notes;
    try {
      notes = app.findCollectionByNameOrId('student_notes');
    } catch (_) {
      notes = new Collection({
        name: 'student_notes',
        type: 'base',
        listRule: 'student = @request.auth.id || ' + INSTR,
        viewRule: 'student = @request.auth.id || ' + INSTR,
        createRule: '@request.auth.id != "" && ' + INSTR,
        updateRule: '@request.auth.id != "" && ' + INSTR,
        deleteRule: '@request.auth.id != "" && ' + INSTR,
        fields: [
          { name: 'student', type: 'relation', required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
          { name: 'next_lesson', type: 'text', max: 2000 },
          { name: 'owner', type: 'relation', required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_student_notes_student ON student_notes (student)'],
      });
      app.save(notes);
    }
  },
  (app) => {
    try { app.delete(app.findCollectionByNameOrId('student_notes')); } catch (_) {}
    try { app.delete(app.findCollectionByNameOrId('exam_attempts')); } catch (_) {}
    try { app.delete(app.findCollectionByNameOrId('exam_questions')); } catch (_) {}
    try { app.delete(app.findCollectionByNameOrId('activity_assignments')); } catch (_) {}
    try { app.delete(app.findCollectionByNameOrId('activities')); } catch (_) {}
  },
);
