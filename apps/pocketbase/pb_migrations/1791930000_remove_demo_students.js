/// <reference path="../pb_data/types.d.ts" />

// Remove os registros de demonstração (alunos s1–s7 e o oficializado s7)
// criados junto com o site, de todos os workspaces de usuários (todas as Comuns).
// Preserva quaisquer alunos reais cadastrados pelos usuários.
migrate(
  (app) => {
    const DEMO_IDS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'];
    const demo = new Set(DEMO_IDS);

    let records;
    try {
      records = app.findRecordsByFilter('music_workspaces', "id != ''");
    } catch (e) {
      if (e.message && e.message.includes('no rows in result set')) return;
      throw e;
    }

    for (const record of records) {
      const content = record.get('content');
      if (!content || typeof content !== 'object') continue;

      let changed = false;

      // students
      if (Array.isArray(content.students)) {
        const next = content.students.filter(
          (s) => s && typeof s === 'object' && !demo.has(String(s.id)),
        );
        if (next.length !== content.students.length) {
          content.students = next;
          changed = true;
        }
      }

      // lesson entries referencing demo students
      if (Array.isArray(content.lessons)) {
        for (const lesson of content.lessons) {
          if (lesson && Array.isArray(lesson.entries)) {
            const next = lesson.entries.filter(
              (e) => e && !demo.has(String(e.studentId)),
            );
            if (next.length !== lesson.entries.length) {
              lesson.entries = next;
              changed = true;
            }
          }
        }
      }

      if (changed) {
        record.set('content', content);
        app.save(record);
      }
    }
  },
  (app) => {
    // Não é possível restaurar os registros de demonstração removidos.
  },
);
