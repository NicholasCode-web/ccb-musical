/** Recurrence + calendar helpers for the 'Ensaios da Região' module. */

export type Ordinal = '1' | '2' | '3' | '4' | 'last';
export type Weekday = '0' | '1' | '2' | '3' | '4' | '5' | '6';

export type RegionalRehearsal = {
	id: string;
	comum: string;
	ordinal: Ordinal;
	weekday: Weekday;
	time: string;
	specific_date?: string;
};

export const WEEKDAY_LABELS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const WEEKDAY_FULL = [
	'Domingo',
	'Segunda-feira',
	'Terça-feira',
	'Quarta-feira',
	'Quinta-feira',
	'Sexta-feira',
	'Sábado',
];

export const ORDINAL_LABELS: Record<Ordinal, string> = {
	'1': '1º',
	'2': '2º',
	'3': '3º',
	'4': '4º',
	last: 'Último',
};

/** Returns the ISO date (yyyy-mm-dd) of the Nth/last weekday in a month, or null. */
export function nthWeekdayOfMonth(year: number, month: number, ordinal: Ordinal, weekday: number): string | null {
	// month is 0-based
	if (ordinal === 'last') {
		const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
		for (let d = lastDay; d >= 1; d--) {
			const date = new Date(Date.UTC(year, month, d));
			if (date.getUTCDay() === weekday) {
				return toISO(date);
			}
		}
		return null;
	}
	const n = Number(ordinal);
	let count = 0;
	const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
	for (let d = 1; d <= daysInMonth; d++) {
		const date = new Date(Date.UTC(year, month, d));
		if (date.getUTCDay() === weekday) {
			count++;
			if (count === n) return toISO(date);
		}
	}
	return null;
}

function toISO(d: Date): string {
	const y = d.getUTCFullYear();
	const m = String(d.getUTCMonth() + 1).padStart(2, '0');
	const day = String(d.getUTCDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

/** The ISO date of this rehearsal in a given month, or null if it doesn't occur. */
export function rehearsalDateInMonth(r: RegionalRehearsal, year: number, month: number): string | null {
	if (r.specific_date) {
		const d = new Date(r.specific_date + 'T12:00:00Z');
		if (d.getUTCFullYear() === year && d.getUTCMonth() === month) return r.specific_date;
		return null;
	}
	return nthWeekdayOfMonth(year, month, r.ordinal, Number(r.weekday));
}

/** Human-readable rule label, e.g. "Toda 1ª Sexta-feira às 19h30". */
export function formatRule(r: Pick<RegionalRehearsal, 'ordinal' | 'weekday' | 'time' | 'specific_date'>): string {
	if (r.specific_date) {
		const d = new Date(r.specific_date + 'T12:00:00Z');
		const label = new Intl.DateTimeFormat('pt-BR', {
			day: '2-digit',
			month: 'long',
			timeZone: 'UTC',
		}).format(d);
		return `${label} às ${formatTime(r.time)}`;
	}
	const ord = ORDINAL_LABELS[r.ordinal];
	const wd = WEEKDAY_FULL[Number(r.weekday)];
	return `Toda ${ord} ${wd} às ${formatTime(r.time)}`;
}

/** Normalize a time string like "19:30" → "19h30". */
export function formatTime(time: string): string {
	if (!time) return '';
	const t = time.trim();
	// Already formatted like "19h30"
	if (/h/i.test(t)) return t.toLowerCase();
	const [h, m] = t.split(':');
	if (!h) return t;
	return m ? `${h}h${m}` : `${h}h`;
}

export type CalendarDay = {
	iso: string;
	day: number;
	inMonth: boolean;
	rehearsals: RegionalRehearsal[];
	isToday: boolean;
};

/** Build a 6-week grid (42 cells) for a month, with rehearsals attached. */
export function buildMonthGrid(year: number, month: number, rehearsals: RegionalRehearsal[]): CalendarDay[][] {
	const first = new Date(Date.UTC(year, month, 1));
	const startOffset = first.getUTCDay(); // 0=Sun
	const today = todayISO();

	const cells: CalendarDay[] = [];
	// Leading days from previous month
	for (let i = startOffset - 1; i >= 0; i--) {
		const d = new Date(Date.UTC(year, month, -i));
		cells.push(makeDay(d, false, rehearsals, today));
	}
	const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
	for (let d = 1; d <= daysInMonth; d++) {
		const date = new Date(Date.UTC(year, month, d));
		cells.push(makeDay(date, true, rehearsals, today));
	}
	// Trailing days to fill 42
	while (cells.length < 42) {
		const last = new Date(cells[cells.length - 1].iso + 'T12:00:00Z');
		last.setUTCDate(last.getUTCDate() + 1);
		cells.push(makeDay(last, false, rehearsals, today));
	}

	const weeks: CalendarDay[][] = [];
	for (let i = 0; i < 42; i += 7) weeks.push(cells.slice(i, i + 7));
	return weeks;
}

function makeDay(d: Date, inMonth: boolean, rehearsals: RegionalRehearsal[], today: string): CalendarDay {
	const iso = toISO(d);
	const year = d.getUTCFullYear();
	const month = d.getUTCMonth();
	const dayRehearsals = rehearsals.filter((r) => rehearsalDateInMonth(r, year, month) === iso);
	return {
		iso,
		day: d.getUTCDate(),
		inMonth,
		rehearsals: dayRehearsals,
		isToday: iso === today,
	};
}

export function todayISO(): string {
	const d = new Date();
	return toISO(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())));
}

export const MONTH_LABELS = [
	'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
	'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
