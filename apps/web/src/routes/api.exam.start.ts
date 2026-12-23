import { json, withApi, apiError, readJsonBody } from '@/lib/api.server';
import pocketbaseAdmin from '@/lib/pocketbase-client.server';
import { getIdentityFromToken } from '@/lib/student-auth.server';

type StartBody = { phase: number; token: string };
type QuestionRow = { id: string; question: string; image: string; options: string[]; correct_index: number };

export const action = withApi(async ({ request }) => {
	const body = await readJsonBody<StartBody>(request);
	const phase = Number(body.phase);
	if (!Number.isInteger(phase) || phase < 1 || phase > 16) {
		throw apiError(422, 'Fase inválida');
	}

	const identity = await getIdentityFromToken(body.token);

	// A phase exam can only start once an instructor has released it on the
	// student's record (student_notes.released_phases).
	const notes = await pocketbaseAdmin.listRecords<Record<string, unknown>>('student_notes', {
		filter: `student = "${identity.id}"`,
	});
	const released = notes.items[0]?.released_phases;
	const releasedPhases = Array.isArray(released) ? released.map(Number) : [];
	if (!releasedPhases.includes(phase)) {
		throw apiError(403, 'Esta fase ainda não foi liberada pelo instrutor.');
	}

	// Check existing attempt state for this student + phase.
	const existing = await pocketbaseAdmin.listRecords<QuestionRow & Record<string, unknown>>('exam_attempts', {
		filter: `student = "${identity.id}" && phase = ${phase}`,
	});
	const attempt = existing.items[0] as Record<string, unknown> | undefined;

	if (attempt) {
		if (attempt.passed) throw apiError(403, 'Você já foi aprovado nesta fase.');
		if (attempt.blocked) throw apiError(403, 'Sua prova está bloqueada. Aguarde a liberação do instrutor.');
	}
	const attemptsUsed = attempt ? Number(attempt.attempts_used || 0) : 0;
	if (attemptsUsed >= 2) throw apiError(403, 'Tentativas esgotadas para esta fase.');

	// Fetch all questions for this phase (superuser bypasses the instructor-only rule).
	const all = await pocketbaseAdmin.listRecords<QuestionRow>('exam_questions', {
		filter: `phase = ${phase}`,
		perPage: 500,
	});

	if (all.items.length === 0) throw apiError(404, 'Nenhuma questão cadastrada para esta fase ainda.');

	// Shuffle and pick up to 10.
	const shuffled = [...all.items].sort(() => Math.random() - 0.5);
	const picked = shuffled.slice(0, 10);

	let fileToken = '';
	try {
		fileToken = await pocketbaseAdmin.getFileToken();
	} catch {
		/* images optional */
	}
	const baseUrl = process.env.POCKETBASE_URL || 'http://localhost:8090';

	const questions = picked.map((q) => {
		const image = q.image
			? `${baseUrl}/api/files/exam_questions/${q.id}/${q.image}?token=${fileToken}`
			: null;
		return { id: q.id, question: q.question, image, options: q.options };
	});

	return json({ questions, attemptNumber: attemptsUsed + 1, attemptsUsed });
});
