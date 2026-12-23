import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useWorkspace } from '@/components/workspace-provider';
import { roleLevel, ROLE_LABEL } from '@/lib/comuns';
import { userField, userId } from '@/lib/user-fields';
import { cultoWindowFor, ensaioStatus, formatLongDate, todayISO } from '@/lib/frequency-windows';
import pb from '@/lib/pocketbase-client';
import { PageHeading } from '@/components/page-heading';
import { Users, Church, Music2, Save, Lock, Check, TrendingUp } from 'lucide-react';

type Person = { id: string; name: string; role: string; instrument?: string; official: boolean };
type Entry = { personId: string; name: string; present: boolean };
type Session = {
	id: string;
	type: string;
	comum: string;
	date: string;
	window_label: string;
	entries: Entry[];
	metrics?: { encarregados_locais?: number; encarregados_regionais?: number; musicos_visitantes?: number };
};

function computeGeneralPercent(sessions: Session[], type: string): number {
	const typed = sessions.filter((s) => s.type === type);
	if (typed.length === 0) return 0;
	let totalPresent = 0;
	let totalEntries = 0;
	for (const s of typed) {
		totalPresent += s.entries.filter((e) => e.present).length;
		totalEntries += s.entries.length;
	}
	return totalEntries ? Math.round((totalPresent / totalEntries) * 100) : 0;
}

export function FrequencyWorkspace() {
	const { user } = useAuth();
	const { data: workspace } = useWorkspace();
	const role = userField(user, 'role') || 'aluno';
	const level = roleLevel(role);
	const myComum = userField(user, 'comum') || '';
	const [tab, setTab] = useState<'gem' | 'culto' | 'ensaio'>('culto');
	const [date, setDate] = useState(todayISO());
	const [people, setPeople] = useState<Person[]>([]);
	const [sessions, setSessions] = useState<Session[]>([]);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);
	const [notice, setNotice] = useState('');

	const canManage = level >= 2;

	// A consulta retorna apenas usuários da mesma Comum do responsável (além de
	// si mesmo, encarregados regionais e administração) — o isolamento por Comum
	// é aplicado pelas regras de acesso do PocketBase. As sessões de frequência
	// também são filtradas pela mesma Comum.
	useEffect(() => {
		setLoading(true);
		Promise.all([
			pb.collection('users').getFullList<Person>(),
			pb.collection('frequency_sessions').getFullList<Session>({
				sort: '-date',
			}),
		])
			.then(([p, s]) => {
				setPeople(
					p.map((u) => {
						const raw = u as unknown as Record<string, unknown>;
						const firstName = raw.firstName as string;
						const lastName = raw.lastName as string;
						const name = firstName
							? `${firstName} ${lastName || ''}`.trim()
							: (raw.name as string) || '—';
						return {
							id: u.id,
							name,
							role: raw.role as string,
							instrument: raw.instrument as string,
							official: Boolean(raw.official),
						};
					}),
				);
				setSessions(s as unknown as Session[]);
			})
			.catch(() => {
				setPeople([]);
				setSessions([]);
			})
			.finally(() => setLoading(false));
	}, []);

	const generalPercent = useMemo(() => computeGeneralPercent(sessions, tab), [sessions, tab]);

	// MÓDULO 1 — category filters
	const STAFF = ['instrutor', 'encarregado_orquestra', 'encarregado_regional'];
	// GEM: alunos e responsáveis (instrutor, encarregado, regional).
	// Alunos de Órgão não entram nas opções de marcação de presença do GEM
	// (seus cadastros e registros continuam intactos).
	const gemPeople = people.filter(
		(p) => (p.role === 'aluno' && p.instrument !== 'Órgão') || STAFF.includes(p.role),
	);
	// Cultos: músicos cadastrados (cargo musico), oficializados, instrutores e encarregados.
	const cultoPeople = people.filter(
		(p) => p.role === 'musico' || p.official || STAFF.includes(p.role),
	);
	// Ensaios: músicos cadastrados (cargo musico), oficializados e responsáveis da comum.
	const ensaioPeople = people.filter(
		(p) => p.role === 'musico' || p.official || STAFF.includes(p.role),
	);

	const cultoWindow = useMemo(() => cultoWindowFor(new Date(date + 'T12:00:00Z')), [date]);
	const ensaioDates = useMemo(() => {
		const fromSessions = sessions.filter((s) => s.type === 'ensaio').map((s) => s.date);
		const fromMeetings = workspace.meetings.filter((m) => /ensaio/i.test(m.type)).map((m) => m.date);
		return [...fromSessions, ...fromMeetings].sort();
	}, [sessions, workspace.meetings]);
	const ensaio = useMemo(() => ensaioStatus(ensaioDates, date), [ensaioDates, date]);

	function findSession(type: string, d: string): Session | undefined {
		return sessions.find((s) => s.type === type && s.date === d);
	}

	async function saveSession(
		type: string,
		d: string,
		windowLabel: string,
		entries: Entry[],
		metrics?: Session['metrics'],
	) {
		setBusy(true);
		setNotice('');
		const existing = findSession(type, d);
		try {
			if (existing) {
				const updated = await pb
					.collection('frequency_sessions')
					.update<Session>(existing.id, { entries, metrics });
				setSessions((prev) => prev.map((s) => (s.id === existing.id ? updated : s)));
			} else {
				const created = await pb.collection('frequency_sessions').create<Session>({
					type,
					comum: myComum || 'Geral',
					date: d,
					window_label: windowLabel,
					entries,
					metrics,
					owner: userId(user),
				});
				setSessions((prev) => [created, ...prev]);
			}
			setNotice('Frequência registrada com sucesso.');
		} catch {
			setNotice('Não foi possível salvar. Tente novamente.');
		} finally {
			setBusy(false);
		}
	}

	if (loading) return <div className="empty">Carregando frequência…</div>;

	const tabPeople = tab === 'gem' ? gemPeople : tab === 'culto' ? cultoPeople : ensaioPeople;
	const tabLabel = tab === 'gem' ? 'GEM' : tab === 'culto' ? cultoWindow.label : 'Ensaio';
	const session = findSession(tab, date);

	return (
		<>
			<PageHeading
				eyebrow="JANELAS DE TEMPO DINÂMICAS"
				title="Frequência"
				description="Registro de presença em GEM, cultos e ensaios com janelas automáticas."
			/>

			<div className="freq-general-card">
				<div className="freq-general-icon"><TrendingUp size={22} /></div>
				<div className="freq-general-body">
					<span className="eyebrow">FREQUÊNCIA GERAL — {tabLabel.toUpperCase()}</span>
					<strong>{generalPercent}%</strong>
					<p>Média de presença calculada dinamicamente a partir dos registros salvos desta categoria.</p>
				</div>
			</div>

			<div className="freq-tabs">
				<button className={tab === 'gem' ? 'selected' : ''} onClick={() => setTab('gem')}><Users size={15} />GEM</button>
				<button className={tab === 'culto' ? 'selected' : ''} onClick={() => setTab('culto')}><Church size={15} />Cultos</button>
				<button className={tab === 'ensaio' ? 'selected' : ''} onClick={() => setTab('ensaio')}><Music2 size={15} />Ensaios</button>
			</div>

			{notice && <div className="freq-notice"><Check size={15} />{notice}</div>}

			<FrequencyPanel
				people={tabPeople}
				date={date}
				onDateChange={setDate}
				session={session}
				ensaio={tab === 'ensaio' ? ensaio : undefined}
				windowLabel={tabLabel}
				type={tab}
				canManage={canManage}
				busy={busy}
				onSave={(entries, metrics) => saveSession(tab, date, tabLabel, entries, metrics)}
			/>
		</>
	);
}

function PresenceToggle({ present, onChange, disabled }: { present: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
	return (
		<div className="presence-toggle">
			<button type="button" className={present ? 'on' : ''} disabled={disabled} onClick={() => onChange(true)}>Presente</button>
			<button type="button" className={!present ? 'off' : ''} disabled={disabled} onClick={() => onChange(false)}>Falta</button>
		</div>
	);
}

function FrequencyPanel({
	people,
	date,
	onDateChange,
	session,
	ensaio,
	windowLabel,
	type,
	canManage,
	busy,
	onSave,
}: {
	people: Person[];
	date: string;
	onDateChange: (d: string) => void;
	session?: Session;
	ensaio?: ReturnType<typeof ensaioStatus>;
	windowLabel: string;
	type: 'gem' | 'culto' | 'ensaio';
	canManage: boolean;
	busy: boolean;
	onSave: (entries: Entry[], metrics?: Session['metrics']) => void;
}) {
	const [entries, setEntries] = useState<Entry[]>(
		session?.entries || people.map((p) => ({ personId: p.id, name: p.name, present: true })),
	);
	const [metrics, setMetrics] = useState<Session['metrics']>(
		session?.metrics || { encarregados_locais: 0, encarregados_regionais: 0, musicos_visitantes: 0 },
	);

	// Re-sync when people/date/session change
	useEffect(() => {
		setEntries(session?.entries || people.map((p) => ({ personId: p.id, name: p.name, present: true })));
		setMetrics(session?.metrics || { encarregados_locais: 0, encarregados_regionais: 0, musicos_visitantes: 0 });
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [people, date, session]);

	function setEntry(idx: number, v: boolean) {
		setEntries((prev) => prev.map((e, i) => (i === idx ? { ...e, present: v } : e)));
	}

	const locked = type === 'ensaio' && ensaio && !ensaio.open;

	return (
		<section className="panel freq-panel">
			<div className="section-title">
				<div>
					<span className="eyebrow">{type === 'ensaio' ? 'ENSAIO' : type === 'culto' ? 'JANELA AUTOMÁTICA' : 'GEM'}</span>
					<h2>{windowLabel}</h2>
				</div>
				<span className="freq-date">{formatLongDate(date)}</span>
			</div>

			<div className="freq-date-row">
				<label className="freq-date-picker">
					<span>Data do registro</span>
					<input type="date" value={date} onChange={(e) => onDateChange(e.target.value)} />
				</label>
			</div>

			{type === 'ensaio' && locked && (
				<div className="freq-locked"><Lock size={16} /><span>{ensaio?.reason}</span></div>
			)}

			{!(type === 'ensaio' && locked) && (
				<>
					{type === 'ensaio' && (
						<p className="freq-hint">O formulário abre no dia do ensaio e fecha 1 dia antes do próximo. {ensaio?.reason}</p>
					)}
					{people.length === 0 ? (
						<div className="empty">Nenhuma pessoa nesta categoria.</div>
					) : (
						<div className="freq-list">
							{people.map((p, i) => (
								<div key={p.id} className="freq-row">
									<div className="freq-person">
										<span className="avatar small">{p.name.slice(0, 2).toUpperCase()}</span>
										<div>
											<strong>{p.name}</strong>
											<small>{ROLE_LABEL[p.role] || p.role}{p.instrument ? ` · ${p.instrument}` : ''}</small>
										</div>
									</div>
									<PresenceToggle present={entries[i]?.present ?? true} onChange={(v) => setEntry(i, v)} disabled={!canManage} />
								</div>
							))}
						</div>
					)}

					{type === 'ensaio' && (
						<div className="freq-metrics">
							<label><span>Encarregados locais</span><input type="number" min={0} value={metrics?.encarregados_locais ?? 0} onChange={(e) => setMetrics((m) => ({ ...m, encarregados_locais: Number(e.target.value) }))} /></label>
							<label><span>Encarregados regionais</span><input type="number" min={0} value={metrics?.encarregados_regionais ?? 0} onChange={(e) => setMetrics((m) => ({ ...m, encarregados_regionais: Number(e.target.value) }))} /></label>
							<label><span>Músicos visitantes</span><input type="number" min={0} value={metrics?.musicos_visitantes ?? 0} onChange={(e) => setMetrics((m) => ({ ...m, musicos_visitantes: Number(e.target.value) }))} /></label>
						</div>
					)}

					{canManage && (
						<div className="freq-footer">
							<span>Registro de {formatLongDate(date)}</span>
							<button className="button primary" disabled={busy} onClick={() => onSave(entries, type === 'ensaio' ? metrics : undefined)}>
								<Save size={15} />Salvar frequência
							</button>
						</div>
					)}
				</>
			)}
		</section>
	);
}
