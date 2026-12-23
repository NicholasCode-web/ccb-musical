export type InviteEventType =
	| 'Aula Prática'
	| 'Aula Teórica'
	| 'Ensaio do GEM'
	| 'Ensaio Musical';

export type InviteEvent = {
	id: string;
	date: string; // YYYY-MM-DD
	time: string;
	type: InviteEventType;
	tag: 'aula' | 'ensaio';
	location: string;
};

/** Meses de pausa de férias das aulas (0-indexado): julho e dezembro. */
const VACATION_MONTHS = [6, 11];

const TUESDAY = 2;
const FRIDAY = 5;
const SATURDAY = 6;

const DEFAULT_TIME = '19:30';

function toISO(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

/** True se `date` é o último `weekday` do próprio mês. */
function isLastWeekdayOfMonth(date: Date, weekday: number): boolean {
	if (date.getDay() !== weekday) return false;
	const next = new Date(date);
	next.setDate(next.getDate() + 7);
	return next.getMonth() !== date.getMonth();
}

/**
 * Gera a lista de próximos encontros a partir de `from` seguindo as regras:
 * - Aulas práticas: todas as terças (pausa em julho/dezembro).
 * - Aulas teóricas: todos os sábados (pausa em julho/dezembro).
 * - Ensaio do GEM: última terça do mês, substituindo a aula prática (pausa em julho/dezembro).
 * - Ensaios musicais: última sexta do mês, o ano todo (sem pausa).
 */
export function generateSchedule(
	from: Date,
	count: number,
	defaultLocation: string,
): InviteEvent[] {
	const events: InviteEvent[] = [];
	const cursor = new Date(from);
	cursor.setHours(0, 0, 0, 0);
	const limit = new Date(cursor);
	limit.setFullYear(limit.getFullYear() + 2);

	let seq = 0;
	while (events.length < count && cursor < limit) {
		const month = cursor.getMonth();
		const vacation = VACATION_MONTHS.includes(month);
		const weekday = cursor.getDay();

		if (!vacation && weekday === TUESDAY) {
			if (isLastWeekdayOfMonth(cursor, TUESDAY)) {
				events.push({
					id: `gem-${seq++}`,
					date: toISO(cursor),
					time: DEFAULT_TIME,
					type: 'Ensaio do GEM',
					tag: 'ensaio',
					location: defaultLocation,
				});
			} else {
				events.push({
					id: `pratica-${seq++}`,
					date: toISO(cursor),
					time: DEFAULT_TIME,
					type: 'Aula Prática',
					tag: 'aula',
					location: defaultLocation,
				});
			}
		} else if (!vacation && weekday === SATURDAY) {
			events.push({
				id: `teoria-${seq++}`,
				date: toISO(cursor),
				time: DEFAULT_TIME,
				type: 'Aula Teórica',
				tag: 'aula',
				location: defaultLocation,
			});
		} else if (weekday === FRIDAY && isLastWeekdayOfMonth(cursor, FRIDAY)) {
			events.push({
				id: `musical-${seq++}`,
				date: toISO(cursor),
				time: DEFAULT_TIME,
				type: 'Ensaio Musical',
				tag: 'ensaio',
				location: defaultLocation,
			});
		}

		cursor.setDate(cursor.getDate() + 1);
	}

	return events;
}

/** Rótulo em destaque para a arte do convite. */
export function highlightLabel(type: InviteEventType): string {
	if (type === 'Ensaio do GEM') return 'ENSAIO DO GEM';
	if (type === 'Ensaio Musical') return 'ENSAIO';
	return 'AULA';
}
