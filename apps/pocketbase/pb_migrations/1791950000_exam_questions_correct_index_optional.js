/// <reference path="../pb_data/types.d.ts" />

// Root cause: `correct_index` is a number field with `required: true`.
// PocketBase treats 0 as the empty/zero value for required number fields,
// so saving a question whose correct alternative is the FIRST option
// (index 0) was rejected with "correct_index: cannot be blank".
// 0 is a legitimate value (the first alternative), so the field must NOT
// be required. This does not change the data format — still a number,
// still min 0, still onlyInt.
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('exam_questions');
    const field = collection.fields.getByName('correct_index');
    field.required = false;
    app.save(collection);
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('exam_questions');
    const field = collection.fields.getByName('correct_index');
    field.required = true;
    app.save(collection);
  },
);
