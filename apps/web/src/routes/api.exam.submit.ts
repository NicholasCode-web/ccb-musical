import { json, withApi, apiError, readJsonBody } from '@/lib/api.server';
import pocketbaseAdmin from '@/lib/pocketbase-client.server';
import { getIdentityFromToken } from '@/lib/student-auth.server';

type Answer = { questionId: string; selectedIndex: number };
type SubmitBody = { phase: number; token: string; answers: Answer[] };
type QuestionRow = { id: string; correct_index: number };

export const action = withApi(async ({ request }) => {
	const body = await readJsonBody<SubmitBody>(request);
	const phase = Number(body.phase);
	if (!Number.isInteger(phase) || phase < 1 || phase > 16) {
		throw apiError(422, 'Fase inválida');
	}

	const identity = await getIdentityFromToken(body.token);

	const existing = await pocketbaseAdmin.listRecords<Record<string, unknown>>('exam_attempts', {
		filter: `student = "${identity.id}" && phase = ${phase}`,
	});
	const attempt = existing.items[0];
	if (attempt) {
		if (attempt.passed) throw apiError(403, 'Você já foi aprovado nesta fase.');
		if (attempt.blocked) throw apiError(403, 'Sua prova está bloqueada.');
	}
	const attemptsUsed = attempt ? Number(attempt.attempts_used || 0) : 0;
	if (attemptsUsed >= 2) throw apiError(403, 'Tentativas esgotadas para esta fase.');

	// Fetch the phase questions to grade answers server-side.
	const all = await pocketbaseAdmin.listRecords<QuestionRow>('exam_questions', {
		filter: `phase = ${phase}`,
		perPage: 500,
	});
	const questionMap = new Map(all.items.map((q) => [q.id, q]));

	let correct = 0;
	for (const ans of body.answers) {
		const q = questionMap.get(ans.questionId);
		if (q && ans.selectedIndex === q.correct_index) correct += 1;
	}
	const total = body.answers.length || 1;
	const score = Math.round((correct / total) * 100);
	const passed = score >= 70;
	const newAttemptsUsed = attemptsUsed + 1;
	const blocked = !passed && newAttemptsUsed >= 2;

	const data = {
		student: identity.id,
		phase,
		attempts_used: newAttemptsUsed,
		best_score: Math.max(score, attempt ? Number(attempt.best_score || 0) : 0),
		passed,
		blocked,
	};

	if (attempt) {
		await pocketbaseAdmin.updateRecord('exam_attempts', attempt.id as string, data);
	} else {
		await pocketbaseAdmin.createRecord('exam_attempts', data);
	}

	return json({ score, correct, total, passed, attemptsUsed: newAttemptsUsed, blocked });
});
