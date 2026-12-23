/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    const activities = app.findCollectionByNameOrId('activities');
    if (!activities.fields.getByName('image')) {
      activities.fields.add(
        new FileField({
          name: 'image',
          maxSelect: 1,
          maxSize: 5242880,
          mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        }),
      );
    }
    app.save(activities);
  },
  (app) => {
    const activities = app.findCollectionByNameOrId('activities');
    if (activities.fields.getByName('image')) {
      activities.fields.removeByName('image');
      app.save(activities);
    }
  },
);
