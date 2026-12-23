import { useEffect, useMemo, useState } from 'react';
import { Music2, Plus, X, Check, ListMusic, ChevronDown, ChevronUp } from 'lucide-react';
import pb from '@/lib/pocketbase-client';
import { useAuth } from '@/hooks/use-auth';
import { userField, userId } from '@/lib/user-fields';
import { roleLevel } from '@/lib/comuns';
import { formatLongDate, todayISO } from '@/lib/frequency-windows';

type HymnCall = {
	id: string;
	hymn_number: number;
	date: string;
	comum?: string;
};

const TOTAL_HYMNS = 480;

export function HymnTracker() {
	const { user } = useAuth();
	const role = userField(user, 'role') || 'aluno';
	const level = roleLevel(role);
	const myComum = userField(user, 'comum') || '';

	const [calls, setCalls] = useState<HymnCall[]>([]);
	const [loading, setLoading] = useState(true);
	const [input, setInput] = useState('');
	const [date, setDate] = useState(todayISO());
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	const [notice, setNotice] = useState('');
	const [view, setView] = useState<'called' | 'uncalled'>('called');

	const canManage = level >= 2;

	useEffect(() => {
		setLoading(true);
		pb.collection('hymn_calls')
			.getFullList<HymnCall>({ sort: '-date,-created' })
			.then(setCalls)
			.catch(() => setCalls([]))
			.finally(() => setLoading(false));
	}, []);

	// Contagem de vezes que cada hino foi chamado.
	const counts = useMemo(() => {
		const map = new Map<number, number>();
		for (const c of calls) {
			map.set(c.hymn_number, (map.get(c.hymn_number) || 0) + 1);
		}
		return map;
	}, [calls]);

	const calledNumbers = useMemo(
		() => Array.from(counts.keys()).sort((a, b) => a - b),
		[counts],
	);

	const uncalledNumbers = useMemo(() => {
		const set = new Set(counts.keys());
		const list: number[] = [];
		for (let n = 1; n <= TOTAL_HYMNS; n++) {
			if (!set.has(n)) list.push(n);
		}
		return list;
	}, [counts]);

	// Hinos chamados ordenados por número, com a contagem de cada um.
	const calledList = useMemo(
		() => calledNumbers.map((n) => ({ number: n, count: counts.get(n) || 0 })),
		[calledNumbers, counts],
	);

	// Hinos chamados ordenados pela frequência (mais chamados primeiro).
	const mostCalled = useMemo(
		() => [...calledList].sort((a, b) => b.count - a.count || a.number - b.number),
		[calledList],
	);

	function parseInput(raw: string): number[] {
		// Aceita números separados por vírgula, espaço ou quebra de linha.
		const parts = raw.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
		const nums: number[] = [];
		for (const p of parts) {
			const n = Number(p);
			if (!Number.isInteger(n) || n < 1 || n > TOTAL_HYMNS) {
				throw new Error(`"${p}" não é um hino válido (1 a ${TOTAL_HYMNS}).`);
			}
			nums.push(n);
		}
		return nums;
	}

	async function addHymns(e: React.FormEvent) {
		e.preventDefault();
		setError('');
		setNotice('');
		let nums: number[];
		try {
			nums = parseInput(input);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Hino inválido.');
			return;
		}
		if (nums.length === 0) {
			setError('Digite ao menos um número de hino (1 a 480).');
			return;
		}
		setBusy(true);
		try {
			const created = await Promise.all(
				nums.map((n, i) =>
					pb.collection('hymn_calls').create<HymnCall>(
						{
							hymn_number: n,
							date,
							comum: myComum || 'Geral',
							owner: userId(user),
						},
						{ requestKey: `hymn-call-${i}-${n}` },
					),
				),
			);
			setCalls((prev) => [...created, ...prev]);
			setInput('');
			setNotice(
				nums.length === 1
					? `Hino ${nums[0]} registrado em ${formatLongDate(date)}.`
					: `${nums.length} hinos registrados em ${formatLongDate(date)}.`,
			);
		} catch {
			setError('Não foi possível registrar. Tente novamente.');
		} finally {
			setBusy(false);
		}
	}

	async function removeCall(id: string) {
		try {
			await pb.collection('hymn_calls').delete(id);
			setCalls((prev) => prev.filter((c) => c.id !== id));
		} catch {
			// silencioso
		}
	}

	if (level < 2) return null;

	return (
		<section className="panel hymn-tracker-panel">
			<div className="section-title">
				<div>
					<span className="eyebrow">HINOS CHAMADOS</span>
					<h2>Controle de hinos</h2>
				</div>
				<span className="hymn-total-pill">
					<ListMusic size={15} />
					{calledNumbers.length} de {TOTAL_HYMNS} chamados
				</span>
			</div>
			<p className="report-hint">
				Registre os hinos chamados nos cultos e ensaios (1 a {TOTAL_HYMNS}). Abaixo, consulte os hinos já chamados e quantas vezes cada um foi solicitado, ou veja os que ainda não foram chamados.
			</p>

			{canManage && (
				<form className="hymn-form" onSubmit={addHymns}>
					<div className="hymn-form-row">
						<label className="hymn-date-field">
							<span>Data</span>
							<input
								type="date"
								value={date}
								onChange={(e) => setDate(e.target.value)}
								max={todayISO()}
							/>
						</label>
						<label className="hymn-input-field">
							<span>Nº do hino (1 a 480)</span>
							<input
								type="text"
								inputMode="numeric"
								value={input}
								placeholder="Ex.: 127, 280, 45"
								onChange={(e) => setInput(e.target.value)}
							/>
						</label>
						<button type="submit" className="button primary hymn-add-btn" disabled={busy}>
							<Plus size={16} />
							{busy ? 'Registrando…' : 'Registrar'}
						</button>
					</div>
					{error && <p className="error hymn-error">{error}</p>}
					{notice && (
						<div className="freq-notice">
							<Check size={15} />
							{notice}
						</div>
					)}
				</form>
			)}

			<div className="hymn-tabs">
				<button
					type="button"
					className={view === 'called' ? 'selected' : ''}
					onClick={() => setView('called')}
				>
					Já chamados ({calledNumbers.length})
				</button>
				<button
					type="button"
					className={view === 'uncalled' ? 'selected' : ''}
					onClick={() => setView('uncalled')}
				>
					Não chamados ({uncalledNumbers.length})
				</button>
			</div>

			{loading ? (
				<div className="empty">Carregando hinos…</div>
			) : view === 'called' ? (
				<CalledView
					calledList={calledList}
					mostCalled={mostCalled}
					calls={calls}
					canManage={canManage}
					onRemove={removeCall}
				/>
			) : (
				<UncalledView numbers={uncalledNumbers} />
			)}
		</section>
	);
}

function CalledView({
	calledList,
	mostCalled,
	calls,
	canManage,
	onRemove,
}: {
	calledList: { number: number; count: number }[];
	mostCalled: { number: number; count: number }[];
	calls: HymnCall[];
	canManage: boolean;
	onRemove: (id: string) => void;
}) {
	const [sortMode, setSortMode] = useState<'number' | 'frequency'>('number');
	const [expanded, setExpanded] = useState(false);

	const list = sortMode === 'number' ? calledList : mostCalled;

	if (calledList.length === 0) {
		return <div className="empty">Nenhum hino registrado ainda.</div>;
	}

	const shown = expanded ? list : list.slice(0, 24);

	return (
		<div className="hymn-called-wrap">
			<div className="hymn-sort">
				<span>Ordenar por:</span>
				<button
					type="button"
					className={sortMode === 'number' ? 'selected' : ''}
					onClick={() => setSortMode('number')}
				>
					Número
				</button>
				<button
					type="button"
					className={sortMode === 'frequency' ? 'selected' : ''}
					onClick={() => setSortMode('frequency')}
				>
					Mais chamados
				</button>
			</div>

			<div className="hymn-chips">
				{shown.map(({ number, count }) => (
					<span key={number} className={`hymn-chip${count > 1 ? ' repeated' : ''}`}>
						<strong>{number}</strong>
						<small>{count}x</small>
					</span>
				))}
			</div>

			{list.length > 24 && (
				<button
					type="button"
					className="text-button hymn-expand"
					onClick={() => setExpanded((v) => !v)}
				>
					{expanded ? (
						<>
							<ChevronUp size={15} /> Ver menos
						</>
					) : (
						<>
							<ChevronDown size={15} /> Ver todos os {list.length}
						</>
					)}
				</button>
			)}

			{canManage && (
				<details className="hymn-history">
					<summary>
						<Music2 size={15} />
						Histórico de registros ({calls.length})
					</summary>
					<div className="hymn-history-list">
						{calls.map((c) => (
							<div key={c.id} className="hymn-history-row">
								<span className="hymn-history-num">Hino {c.hymn_number}</span>
								<span className="hymn-history-date">{formatLongDate(c.date)}</span>
								{c.comum && <small className="hymn-history-comum">{c.comum}</small>}
								<button
									type="button"
									className="hymn-remove"
									onClick={() => onRemove(c.id)}
									aria-label={`Remover hino ${c.hymn_number}`}
								>
									<X size={14} />
								</button>
							</div>
						))}
					</div>
				</details>
			)}
		</div>
	);
}

function UncalledView({ numbers }: { numbers: number[] }) {
	if (numbers.length === 0) {
		return <div className="empty">Todos os {TOTAL_HYMNS} hinos já foram chamados!</div>;
	}
	return (
		<div className="hymn-chips hymn-chips-uncalled">
			{numbers.map((n) => (
				<span key={n} className="hymn-chip uncalled">
					<strong>{n}</strong>
				</span>
			))}
		</div>
	);
}
