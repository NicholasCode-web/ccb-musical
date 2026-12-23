import PocketBase from 'pocketbase';

export type StudentIdentity = { id: string; role: string; comum: string };

/**
 * Validates a browser-side PocketBase auth token on the server and returns the
 * caller's identity. Used by the exam API routes, which run as superuser but
 * must act on behalf of a specific signed-in student.
 */
export async function getIdentityFromToken(token: string): Promise<StudentIdentity> {
	if (!token) throw new Error('Token ausente');

	const pb = new PocketBase(process.env.POCKETBASE_URL || 'http://localhost:8090');
	pb.autoCancellation(false);
	pb.authStore.save(token);

	try {
		await pb.collection('users').authRefresh();
	} catch {
		throw new Error('Sessão inválida');
	}

	const record = pb.authStore.record;
	if (!record) throw new Error('Usuário não autenticado');

	return {
		id: record.id,
		role: String((record as Record<string, unknown>).role || ''),
		comum: String((record as Record<string, unknown>).comum || ''),
	};
}

const INSTRUCTOR_ROLES = ['instrutor', 'encarregado_orquestra', 'encarregado_regional', 'administracao'];

export function isInstructor(role: string): boolean {
	return INSTRUCTOR_ROLES.includes(role);
}
