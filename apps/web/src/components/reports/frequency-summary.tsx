import { useEffect, useMemo, useState } from 'react';
import { Users, Church, Music2, TrendingUp, Save, Check, ChevronDown, Download } from 'lucide-react';
import pb from '@/lib/pocketbase-client';
import { useAuth } from '@/hooks/use-auth';
import { userField, userId } from '@/lib/user-fields';
import { roleLevel, ROLE_LABEL } from '@/lib/comuns';
import { cultoWindowFor, formatLongDate, todayISO } from '@/lib/frequency-windows';

type Person = { id: string; name: string; role: string; instrument?: string; official: boolean };
type Entry = { personId: string; name: string; present: boolean };
type Metrics = { encarregados_locais?: number; encarregados_regionais?: number; musicos_visitantes?: number };
type Session = {
	id: string;
	type: string;
	comum: string;
	date: string;
	window_label: string;
	entries: Entry[];
	metrics?: Metrics;
};

type Summary = {
	percent: number;
	present: number;
	total: number;
	sessions: number;
};

function summarize(sessions: Session[]): Summary {
	let present = 0;
	let total = 0;
	for (const s of sessions) {
		for (const e of s.entries) {
			total += 1;
			if (e.present) present += 1;
		}
	}
	return {
		percent: total ? Math.round((present / total) * 100) : 0,
		present,
		total,
		sessions: sessions.length,
	};
}

export function FrequencySummary() {
	const { user } = useAuth();
	const role = userField(user, 'role') || 'aluno';
	const level = roleLevel(role);
	const myComum = userField(user, 'comum') || '';

	// Alunos e músicos oficializados são globais: carregamos todos os usuários e
	// todas as sessões, sem filtro por Comum.
	const [people, setPeople] = useState<Person[]>([]);
	const [sessions, setSessions] = useState<Session[]>([]);
	const [loading, setLoading] = useState(true);
	const [expanded, setExpanded] = useState<'gem' | 'culto' | 'ensaio' | null>(null);
	const [pdfMenuOpen, setPdfMenuOpen] = useState(false);

	// Meses disponíveis (YYYY-MM) com registros de frequência, do mais recente ao
	// mais antigo — usados no seletor de download do PDF.
	const mesesDisponiveis = useMemo(() => {
		const set = new Set<string>();
		for (const s of sessions) {
			const mes = (s.date || '').slice(0, 7);
			if (mes) set.add(mes);
		}
		return Array.from(set).sort((a, b) => b.localeCompare(a));
	}, [sessions]);

	// Fecha o menu de download ao clicar fora dele.
	useEffect(() => {
		if (!pdfMenuOpen) return;
		function onDocClick(e: MouseEvent) {
			const target = e.target as HTMLElement | null;
			if (target && !target.closest('.freq-pdf-wrap')) setPdfMenuOpen(false);
		}
		document.addEventListener('mousedown', onDocClick);
		return () => document.removeEventListener('mousedown', onDocClick);
	}, [pdfMenuOpen]);

	useEffect(() => {
		setLoading(true);
		Promise.all([
			pb.collection('users').getFullList<Person>(),
			pb.collection('frequency_sessions').getFullList<Session>({ sort: '-date' }),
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

	const gemSessions = useMemo(() => sessions.filter((s) => s.type === 'gem'), [sessions]);
	const cultoSessions = useMemo(() => sessions.filter((s) => s.type === 'culto'), [sessions]);
	const ensaioSessions = useMemo(() => sessions.filter((s) => s.type === 'ensaio'), [sessions]);

	const gem = summarize(gemSessions);
	const cultos = summarize(cultoSessions);
	const ensaios = summarize(ensaioSessions);

	const ensaioMetrics = ensaioSessions.reduce(
		(acc, s) => ({
			encarregados_locais: acc.encarregados_locais + (s.metrics?.encarregados_locais || 0),
			encarregados_regionais: acc.encarregados_regionais + (s.metrics?.encarregados_regionais || 0),
			musicos_visitantes: acc.musicos_visitantes + (s.metrics?.musicos_visitantes || 0),
		}),
		{ encarregados_locais: 0, encarregados_regionais: 0, musicos_visitantes: 0 },
	);

	if (level < 2) return null;

	const canManage = level >= 2;

	function baixarPdf(mesFilter?: string) {
		const linhas = (tipo: string, s: Summary) => `
			<tr>
				<td>${tipo}</td>
				<td style="text-align:center">${s.sessions}</td>
				<td style="text-align:center">${s.present}</td>
				<td style="text-align:center">${s.total}</td>
				<td style="text-align:center"><strong>${s.percent}%</strong></td>
			</tr>`;

		// Sessões consideradas no relatório: todas ou apenas do mês escolhido.
		const baseSessions = mesFilter
			? sessions.filter((s) => (s.date || '').slice(0, 7) === mesFilter)
			: sessions;

		// Agrupa as sessões por mês (YYYY-MM) e ordena do mais recente ao mais antigo.
		const meses = Array.from(
			baseSessions.reduce<Map<string, Session[]>>((acc, s) => {
				const mes = (s.date || '').slice(0, 7);
				if (!mes) return acc;
				const arr = acc.get(mes) || [];
				arr.push(s);
				acc.set(mes, arr);
				return acc;
			}, new Map()).values(),
		).sort((a, b) => (a[0]?.date || '').localeCompare(b[0]?.date || ''));

		const nomeMes = (mes: string) => {
			const [ano, m] = mes.split('-');
			const d = new Date(Number(ano), Number(m) - 1, 1, 12, 0, 0);
			return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
		};

		const blocoMes = (lista: Session[]) => {
			const mes = (lista[0]?.date || '').slice(0, 7);
			const mGem = summarize(lista.filter((s) => s.type === 'gem'));
			const mCultos = summarize(lista.filter((s) => s.type === 'culto'));
			const mEnsaios = summarize(lista.filter((s) => s.type === 'ensaio'));
			const mMetrics = lista
				.filter((s) => s.type === 'ensaio')
				.reduce(
					(acc, s) => ({
						encarregados_locais: acc.encarregados_locais + (s.metrics?.encarregados_locais || 0),
						encarregados_regionais:
							acc.encarregados_regionais + (s.metrics?.encarregados_regionais || 0),
						musicos_visitantes: acc.musicos_visitantes + (s.metrics?.musicos_visitantes || 0),
					}),
					{ encarregados_locais: 0, encarregados_regionais: 0, musicos_visitantes: 0 },
				);
			return `
				<section class="mes">
					<h2>${nomeMes(mes)}</h2>
					<table>
						<thead><tr><th>Categoria</th><th>Registros</th><th>Presenças</th><th>Total</th><th>Frequência</th></tr></thead>
						<tbody>
							${linhas('GEM', mGem)}
							${linhas('Cultos', mCultos)}
							${linhas('Ensaios', mEnsaios)}
						</tbody>
					</table>
					<div class="visitantes">
						<h3>Presenças externas nos ensaios</h3>
						<div class="visitantes-grid">
							<div><strong>${mMetrics.encarregados_locais}</strong><small>Encarregados locais</small></div>
							<div><strong>${mMetrics.encarregados_regionais}</strong><small>Encarregados regionais</small></div>
							<div><strong>${mMetrics.musicos_visitantes}</strong><small>Músicos visitantes</small></div>
						</div>
					</div>
				</section>`;
		};

		const dataHora = new Date().toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' });
		const tituloMes = mesFilter ? nomeMes(mesFilter) : 'Todos os meses';
		const comumLabel = myComum || 'Geral';
		const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"/>
			<title>Resumo de Frequências — ${comumLabel} — ${tituloMes}</title>
			<style>
				*{box-sizing:border-box}body{font-family:'Manrope',Arial,sans-serif;color:#2c3a48;margin:40px;}
				.cabecalho{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #2c3a48;padding-bottom:16px;margin-bottom:26px;}
				.cabecalho h1{font-size:22px;margin:0;letter-spacing:-.5px;}
				.cabecalho small{display:block;font-size:10px;color:#8493a3;margin-top:6px;letter-spacing:1.4px;font-weight:700;}
				.cabecalho .meta{text-align:right;font-size:11px;color:#8493a3;}
				.comum{font-size:13px;color:#4a5a6c;margin-bottom:22px;}
				.comum strong{color:#2c3a48;}
				.mes{margin-bottom:30px;page-break-inside:avoid;}
				.mes h2{font-size:16px;text-transform:capitalize;letter-spacing:-.3px;color:#2c3a48;margin:0 0 14px;padding-bottom:8px;border-bottom:1px solid #eef1f5;}
				table{width:100%;border-collapse:collapse;margin-bottom:16px;}
				th{background:#f8fafc;font-size:10px;text-transform:uppercase;letter-spacing:.8px;color:#8493a3;padding:13px 14px;text-align:left;border-bottom:2px solid #eef1f5;}
				td{padding:13px 14px;border-bottom:1px solid #eef1f5;font-size:12px;}
				tr:last-child td{border-bottom:0;}
				.visitantes{background:#f8fafc;border:1px solid #eef1f5;border-radius:10px;padding:16px 20px;}
				.visitantes h3{font-size:12px;margin:0 0 12px;color:#2c3a48;}
				.visitantes-grid{display:flex;gap:26px;}
				.visitantes-grid div{display:flex;flex-direction:column;}
				.visitantes-grid strong{font-size:22px;color:#2c3a48;letter-spacing:-.5px;}
				.visitantes-grid small{font-size:10px;color:#8493a3;}
				.vazio{font-size:12px;color:#9aa8b6;font-style:italic;}
				.rodape{margin-top:34px;padding-top:14px;border-top:1px solid #eef1f5;font-size:9px;color:#9aa8b6;text-align:center;}
				@media print{body{margin:18mm;}}
			</style></head><body>
			<div class="cabecalho">
				<div><small>LUZ DA ESPERANÇA</small><h1>Resumo de Frequências — ${tituloMes}</h1></div>
				<div class="meta">Emitido em ${dataHora}</div>
			</div>
			<p class="comum">Comum: <strong>${comumLabel}</strong></p>
			${meses.length
				? meses.map(blocoMes).join('')
				: '<p class="vazio">Nenhum registro de frequência encontrado.</p>'}
			<p class="rodape">Documento gerado automaticamente pelo sistema Luz da Esperança.</p>
			</body></html>`;
		const w = window.open('', '_blank');
		if (!w) return;
		w.document.open();
		w.document.write(html);
		w.document.close();
		w.focus();
		setTimeout(() => w.print(), 400);
	}

	function toggle(type: 'gem' | 'culto' | 'ensaio') {
		setExpanded((prev) => (prev === type ? null : type));
	}

	async function handleSave(
		type: string,
		date: string,
		windowLabel: string,
		entries: Entry[],
		metrics?: Metrics,
	) {
		const existing = sessions.find((s) => s.type === type && s.date === date);
		let saved: Session;
		if (existing) {
			saved = await pb.collection('frequency_sessions').update<Session>(existing.id, {
				entries,
				metrics,
			});
			setSessions((prev) => prev.map((s) => (s.id === existing.id ? saved : s)));
		} else {
			saved = await pb.collection('frequency_sessions').create<Session>({
				type,
				comum: myComum || 'Geral',
				date,
				window_label: windowLabel,
				entries,
				metrics,
				owner: userId(user),
			});
			setSessions((prev) => [saved, ...prev]);
		}
	}

	return (
		<section className="panel freq-report-panel">
			<div className="section-title">
				<div>
					<span className="eyebrow">FREQUÊNCIA CONSOLIDADA</span>
					<h2>Frequência geral</h2>
				</div>
				<div className="freq-report-actions">
					<div className="freq-pdf-wrap">
						<button
							className="button secondary freq-pdf-btn"
							onClick={() => setPdfMenuOpen((v) => !v)}
							disabled={loading}
							aria-haspopup="menu"
							aria-expanded={pdfMenuOpen}
						>
							<Download size={16} />Baixar PDF
							<ChevronDown size={15} className="freq-pdf-chev" />
						</button>
						{pdfMenuOpen && (
							<div className="freq-pdf-menu" role="menu">
								<button
									type="button"
									className="freq-pdf-item"
									onClick={() => {
										setPdfMenuOpen(false);
										baixarPdf();
									}}
								>
									<strong>Todos os meses</strong>
									<small>Relatório completo</small>
								</button>
								{mesesDisponiveis.length === 0 && (
									<span className="freq-pdf-empty">Nenhum mês com registros.</span>
								)}
								{mesesDisponiveis.map((mes) => {
									const [ano, m] = mes.split('-');
									const d = new Date(Number(ano), Number(m) - 1, 1, 12, 0, 0);
									const label = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
									return (
										<button
											key={mes}
											type="button"
											className="freq-pdf-item"
											onClick={() => {
												setPdfMenuOpen(false);
												baixarPdf(mes);
											}}
										>
											<strong style={{ textTransform: 'capitalize' }}>{label}</strong>
										</button>
									);
								})}
							</div>
						)}
					</div>
				</div>
			</div>
			<p className="report-hint">
				Consolidação automática a partir dos registros de GEM, cultos e ensaios. Clique em um card para lançar a presença do dia.
			</p>

			{loading ? (
				<div className="empty">Carregando frequência…</div>
			) : (
				<>
					<div className="freq-summary-grid">
						<FreqCard
							icon={<Users size={18} />}
							label="GEM"
							summary={gem}
							tint="gem"
							active={expanded === 'gem'}
							onClick={() => toggle('gem')}
						/>
						<FreqCard
							icon={<Church size={18} />}
							label="Cultos"
							summary={cultos}
							tint="culto"
							active={expanded === 'culto'}
							onClick={() => toggle('culto')}
						/>
						<FreqCard
							icon={<Music2 size={18} />}
							label="Ensaios"
							summary={ensaios}
							tint="ensaio"
							active={expanded === 'ensaio'}
							onClick={() => toggle('ensaio')}
						/>
					</div>

					{expanded && (
						<AttendancePanel
							key={expanded}
							type={expanded}
							people={people}
							sessions={sessions.filter((s) => s.type === expanded)}
							canManage={canManage}
							onSave={handleSave}
						/>
					)}

					<div className="freq-metrics-summary">
						<div className="freq-metrics-head">
							<TrendingUp size={16} />
							<strong>Presenças externas nos ensaios</strong>
						</div>
						<div className="freq-metrics-row">
							<MetricPill label="Encarregados locais" value={ensaioMetrics.encarregados_locais} />
							<MetricPill label="Encarregados regionais" value={ensaioMetrics.encarregados_regionais} />
							<MetricPill label="Músicos visitantes" value={ensaioMetrics.musicos_visitantes} />
						</div>
						{ensaios.sessions === 0 && (
							<p className="fine">Nenhum ensaio registrado ainda. Os números aparecem conforme a chamada dos ensaios é salva.</p>
						)}
					</div>
				</>
			)}
		</section>
	);
}

function FreqCard({
	icon,
	label,
	summary,
	tint,
	active,
	onClick,
}: {
	icon: React.ReactNode;
	label: string;
	summary: Summary;
	tint: string;
	active: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			className={`freq-card ${tint}${active ? ' expanded' : ''}`}
			onClick={onClick}
			aria-expanded={active}
		>
			<div className="freq-card-head">
				<span className="icon-box">{icon}</span>
				<strong>{label}</strong>
				<ChevronDown size={16} className="freq-card-chev" />
			</div>
			<div className="freq-card-figure">
				<span className="freq-percent">{summary.percent}%</span>
				<span className="freq-count">{summary.present} de {summary.total} presenças</span>
			</div>
			<div className="progress"><i style={{ width: summary.percent + '%' }} /></div>
			<small>{summary.sessions} {summary.sessions === 1 ? 'registro' : 'registros'}</small>
		</button>
	);
}

function MetricPill({ label, value }: { label: string; value: number }) {
	return (
		<div className="metric-pill">
			<strong>{value}</strong>
			<small>{label}</small>
		</div>
	);
}

// Responsáveis da comum que também marcam presença (instrutores e encarregados).
const STAFF = ['instrutor', 'encarregado_orquestra', 'encarregado_regional'];

function peopleForType(type: 'gem' | 'culto' | 'ensaio', people: Person[]): Person[] {
	// GEM: alunos (exceto da categoria Órgão) e responsáveis da comum.
	// Alunas de Órgão são excluídas apenas das opções de presença do GEM —
	// seus cadastros e registros permanecem intactos.
	if (type === 'gem') {
		return people.filter(
			(p) => (p.role === 'aluno' && p.instrument !== 'Órgão') || STAFF.includes(p.role),
		);
	}
	// Cultos e Ensaios: músicos cadastrados (cargo 'musico'), oficializados,
	// instrutores e encarregados — sem excluir responsáveis por não serem
	// classificados como músicos ou alunos.
	return people.filter(
		(p) => p.role === 'musico' || p.official || STAFF.includes(p.role),
	);
}

function AttendancePanel({
	type,
	people,
	sessions,
	canManage,
	onSave,
}: {
	type: 'gem' | 'culto' | 'ensaio';
	people: Person[];
	sessions: Session[];
	canManage: boolean;
	onSave: (type: string, date: string, windowLabel: string, entries: Entry[], metrics?: Metrics) => Promise<void>;
}) {
	const [date, setDate] = useState(todayISO());
	const session = sessions.find((s) => s.date === date);
	const list = useMemo(() => peopleForType(type, people), [type, people]);

	const [entries, setEntries] = useState<Entry[]>([]);
	const [metrics, setMetrics] = useState<Metrics>({
		encarregados_locais: 0,
		encarregados_regionais: 0,
		musicos_visitantes: 0,
	});
	const [busy, setBusy] = useState(false);
	const [notice, setNotice] = useState('');

	useEffect(() => {
		setEntries(
			session?.entries ||
				list.map((p) => ({ personId: p.id, name: p.name, present: true })),
		);
		setMetrics(
			session?.metrics || { encarregados_locais: 0, encarregados_regionais: 0, musicos_visitantes: 0 },
		);
		setNotice('');
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [type, date, list, session]);

	function setEntry(idx: number, v: boolean) {
		setEntries((prev) => prev.map((e, i) => (i === idx ? { ...e, present: v } : e)));
	}

	const windowLabel =
		type === 'gem' ? 'GEM' : type === 'culto' ? cultoWindowFor(new Date(date + 'T12:00:00Z')).label : 'Ensaio';

	async function save() {
		setBusy(true);
		setNotice('');
		try {
			await onSave(type, date, windowLabel, entries, type === 'ensaio' ? metrics : undefined);
			setNotice('Frequência registrada com sucesso.');
		} catch {
			setNotice('Não foi possível salvar. Tente novamente.');
		} finally {
			setBusy(false);
		}
	}

	return (
		<section className="panel freq-panel freq-attendance-panel">
			<div className="section-title">
				<div>
					<span className="eyebrow">{type === 'ensaio' ? 'ENSAIO' : type === 'culto' ? 'CULTO' : 'GEM'}</span>
					<h2>Lançar presença — {windowLabel}</h2>
				</div>
				<span className="freq-date">{formatLongDate(date)}</span>
			</div>

			<div className="freq-date-row">
				<label className="freq-date-picker">
					<span>Data do registro</span>
					<input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
				</label>
			</div>

			{notice && <div className="freq-notice"><Check size={15} />{notice}</div>}

			{list.length === 0 ? (
				<div className="empty">Nenhuma pessoa nesta categoria.</div>
			) : (
				<div className="freq-list">
					{list.map((p, i) => (
						<div key={p.id} className="freq-row">
							<div className="freq-person">
								<span className="avatar small">{p.name.slice(0, 2).toUpperCase()}</span>
								<div>
									<strong>{p.name}</strong>
									<small>{ROLE_LABEL[p.role] || p.role}{p.instrument ? ` · ${p.instrument}` : ''}</small>
								</div>
							</div>
							<PresenceToggle
								present={entries[i]?.present ?? true}
								onChange={(v) => setEntry(i, v)}
								disabled={!canManage}
							/>
						</div>
					))}
				</div>
			)}

			{type === 'ensaio' && (
				<div className="freq-metrics">
					<label>
						<span>Músicos visitantes</span>
						<input
							type="number"
							min={0}
							value={metrics.musicos_visitantes ?? 0}
							onChange={(e) => setMetrics((m) => ({ ...m, musicos_visitantes: Number(e.target.value) }))}
						/>
					</label>
					<label>
						<span>Encarregados locais visitantes</span>
						<input
							type="number"
							min={0}
							value={metrics.encarregados_locais ?? 0}
							onChange={(e) => setMetrics((m) => ({ ...m, encarregados_locais: Number(e.target.value) }))}
						/>
					</label>
					<label>
						<span>Encarregados regionais visitantes</span>
						<input
							type="number"
							min={0}
							value={metrics.encarregados_regionais ?? 0}
							onChange={(e) => setMetrics((m) => ({ ...m, encarregados_regionais: Number(e.target.value) }))}
						/>
					</label>
				</div>
			)}

			{canManage && (
				<div className="freq-footer">
					<span>Registro de {formatLongDate(date)}</span>
					<button className="button primary" disabled={busy} onClick={save}>
						<Save size={15} />{busy ? 'Salvando…' : 'Salvar Frequência'}
					</button>
				</div>
			)}
		</section>
	);
}

function PresenceToggle({
	present,
	onChange,
	disabled,
}: {
	present: boolean;
	onChange: (v: boolean) => void;
	disabled?: boolean;
}) {
	return (
		<div className="presence-toggle">
			<button type="button" className={present ? 'on' : ''} disabled={disabled} onClick={() => onChange(true)}>
				Presente
			</button>
			<button type="button" className={!present ? 'off' : ''} disabled={disabled} onClick={() => onChange(false)}>
				Falta
			</button>
		</div>
	);
}
