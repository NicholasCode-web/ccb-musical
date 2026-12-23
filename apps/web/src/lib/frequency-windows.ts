/** Time-window logic for the Frequência module. */

export type CultoWindow = { key: 'quinta' | 'domingo'; label: string };

/**
 * Cultos (janelas automáticas):
 *  - Quinta a sábado (fim) → registra o "Culto de Quinta".
 *  - Domingo a quarta-feira (fim) → registra o "Culto de Domingo".
 */
export function cultoWindowFor(date = new Date()): CultoWindow {
	const day = date.getDay(); // 0=Dom ... 4=Qui ... 6=Sáb
	if (day >= 4 && day <= 6) return { key: 'quinta', label: 'Culto de Quinta' };
	return { key: 'domingo', label: 'Culto de Domingo' };
}

/** Format an ISO date (yyyy-mm-dd) as pt-BR long date, UTC-safe. */
export function formatLongDate(iso: string): string {
	if (!iso) return '';
	// PocketBase devolve datas como "yyyy-mm-dd HH:mm:ss.sssZ".
	// Concatenar "T12:00:00Z" nesse formato gera data inválida e derruba a página.
	const day = String(iso).slice(0, 10);
	const parsed = new Date(`${day}T12:00:00Z`);
	if (Number.isNaN(parsed.getTime())) return day;
	return new Intl.DateTimeFormat('pt-BR', {
		day: '2-digit',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC',
	}).format(parsed);
}

export function todayISO(): string {
	const d = new Date();
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

export type EnsaioStatus = {
	open: boolean;
	reason: string;
	current?: { date: string; label: string };
	next?: { date: string };
};

/**
 * Ensaios: o formulário abre no dia do ensaio e fecha 1 dia antes do próximo.
 * Recebe a lista de datas (ISO) dos ensaios ordenadas crescentemente.
 */
export function ensaioStatus(ensaioDates: string[], today = todayISO()): EnsaioStatus {
	const sorted = [...ensaioDates].filter(Boolean).sort();
	if (sorted.length === 0) return { open: false, reason: 'Nenhum ensaio agendado.' };

	// Encontra o ensaio atual: o mais recente cuja data <= today e o próximo ainda não chegou.
	let current: string | undefined;
	for (const d of sorted) {
		if (d <= today) current = d;
	}

	if (!current) {
		return { open: false, reason: 'O primeiro ensaio ainda não chegou.', next: { date: sorted[0] } };
	}

	const next = sorted.find((d) => d > today);
	// Fecha 1 dia antes do próximo ensaio.
	if (next) {
		const closeDay = addDays(next, -1);
		if (today > closeDay) {
			return { open: false, reason: `Formulário reabre no próximo ensaio (${formatLongDate(next)}).`, current: { date: current, label: formatLongDate(current) }, next: { date: next } };
		}
	}
	return { open: true, reason: `Aberto para registro.`, current: { date: current, label: formatLongDate(current) }, next: next ? { date: next } : undefined };
}

function addDays(iso: string, days: number): string {
	const d = new Date(iso + 'T12:00:00Z');
	d.setUTCDate(d.getUTCDate() + days);
	return d.toISOString().slice(0, 10);
}
