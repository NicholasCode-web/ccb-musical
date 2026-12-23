import { json, withApi, apiError, readJsonBody } from '@/lib/api.server';
import pocketbaseAdmin from '@/lib/pocketbase-client.server';
import { getIdentityFromToken, isInstructor } from '@/lib/student-auth.server';

type ReleaseBody = { studentId: string; phase: number; token: string };

export const action = withApi(async ({ request }) => {
	const body = await readJsonBody<ReleaseBody>(request);
	const identity = await getIdentityFromToken(body.token);
	if (!isInstructor(identity.role)) throw apiError(403, 'Sem permissão.');

	const phase = Number(body.phase);
	if (!Number.isInteger(phase) || phase < 1 || phase > 16) throw apiError(422, 'Fase inválida.');

	const existing = await pocketbaseAdmin.listRecords<Record<string, unknown>>('exam_attempts', {
		filter: `student = "${body.studentId}" && phase = ${phase}`,
	});
	const attempt = existing.items[0];
	if (!attempt) throw apiError(404, 'Tentativa não encontrada.');

	await pocketbaseAdmin.updateRecord('exam_attempts', attempt.id as string, {
		blocked: false,
		attempts_used: 0,
	});

	return json({ ok: true });
});
