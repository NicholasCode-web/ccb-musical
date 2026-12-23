import { useEffect, useMemo, useState } from 'react';
import { useWorkspace } from '@/components/workspace-provider';
import { useAuth } from '@/hooks/use-auth';
import { userField } from '@/lib/user-fields';
import { roleLevel } from '@/lib/comuns';
import { computeAttendance } from '@/data/music';
import pb from '@/lib/pocketbase-client';
import { Cake, AlertTriangle, Award, ArrowUpRight, ChevronDown, MessageCircle } from 'lucide-react';
import { Link } from 'react-router';

type Person = {
	id: string;
	name: string;
	role: string;
	official: boolean;
	phone: string;
	birthDate: string;
};
type Entry = { personId: string; name: string; present: boolean };
type Session = { id: string; type: string; comum: string; date: string; entries: Entry[] };

type AlertType = 'gem' | 'ensaio' | 'culto';

const ALERT_MESSAGES: Record<AlertType, string> = {
	gem: 'Paz de Deus meu irmão, estamos sentindo sua falta, não esqueça do GEM',
	culto: 'Paz de Deus meu irmão, estamos sentindo sua falta, não esqueça do culto',
	ensaio: 'Paz de Deus meu irmão, estamos sentindo sua falta, não esqueça do ensaio',
};

const ALERT_LABELS: Record<AlertType, string> = {
	gem: 'GEM',
	culto: 'Cultos',
	ensaio: 'Ensaios',
};

/** Build a wa.me link from a (possibly masked) Brazilian phone and a message. */
function whatsappUrl(phone: string, message: string): string {
	const digits = (phone || '').replace(/\D/g, '');
	if (!digits) return '';
	const full = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
	return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

/** Compute a person's attendance for a given frequency type. */
function personFrequency(sessions: Session[], personId: string, type: AlertType) {
	const typed = sessions.filter((s) => s.type === type);
	let total = 0;
	let present = 0;
	for (const s of typed) {
		const entry = s.entries.find((e) => e.personId === personId);
		if (entry) {
			total += 1;
			if (entry.present) present += 1;
		}
	}
	const absent = total - present;
	const percent = total ? Math.round((present / total) * 100) : 0;
	return { total, present, absent, percent };
}

/** Low frequency = at least one recorded session and presence below 70%. */
function isLowFrequency(sessions: Session[], personId: string, type: AlertType): boolean {
	const f = personFrequency(sessions, personId, type);
	return f.total >= 1 && f.percent < 70;
}

export function InstructorCards() {
	const { data } = useWorkspace();
	const { user } = useAuth();
	const role = userField(user, 'role') || 'aluno';
	const now = new Date();
	const month = now.getMonth() + 1;
	const apt = data.students.filter((s) => s.methodProgress >= 80 || s.hymns >= 30);

	// Frequency-based absence alerts (Comum-scoped by collection access rules).
	const [people, setPeople] = useState<Person[]>([]);
	const [sessions, setSessions] = useState<Session[]>([]);
	const [expanded, setExpanded] = useState(false);
	const [section, setSection] = useState<AlertType>('gem');

	// Aniversariantes vindos dos usuários cadastrados (campo birthDate),
	// alimentado pelo formulário de cadastro.
	const birthdays = people.filter((p) => {
		if (!p.birthDate) return false;
		const m = Number(p.birthDate.slice(5, 7));
		return m === month;
	});

	useEffect(() => {
		let active = true;
		Promise.all([
			pb.collection('users').getFullList<Person>(),
			pb.collection('frequency_sessions').getFullList<Session>({ sort: '-date' }),
		])
			.then(([p, s]) => {
				if (!active) return;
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
							official: Boolean(raw.official),
							phone: String(raw.phone || ''),
							birthDate: String(raw.birthDate || ''),
						};
					}),
				);
				setSessions(s as unknown as Session[]);
			})
			.catch(() => {
				if (!active) return;
				setPeople([]);
				setSessions([]);
			});
		return () => {
			active = false;
		};
	}, [role]);

	// Category membership mirrors the Frequência module.
	const gemPeople = useMemo(() => people.filter((p) => p.role === 'aluno'), [people]);
	const cultoPeople = useMemo(() => people.filter((p) => p.official), [people]);
	const ensaioPeople = useMemo(() => people.filter((p) => p.official), [people]);

	const realLowByType = useMemo<Record<AlertType, Person[]>>(
		() => ({
			gem: gemPeople.filter((p) => isLowFrequency(sessions, p.id, 'gem')),
			culto: cultoPeople.filter((p) => isLowFrequency(sessions, p.id, 'culto')),
			ensaio: ensaioPeople.filter((p) => isLowFrequency(sessions, p.id, 'ensaio')),
		}),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[gemPeople, cultoPeople, ensaioPeople, sessions],
	);

	const lowByType = realLowByType;

	const totalAlerts = lowByType.gem.length + lowByType.culto.length + lowByType.ensaio.length;

	const isManager = roleLevel(role) >= 2;

	// Usuários comuns (aluno/músico/organista) veem apenas o alerta das próprias
	// faltas. Instrutores e encarregados veem todas as pessoas faltantes da
	// comum (isolamento por Comum garantido pelas regras de acesso).
	if (!isManager) {
		const myId = user?.id || '';
		const myLowTypes = (['gem', 'ensaio', 'culto'] as AlertType[]).filter((t) =>
			myId ? isLowFrequency(sessions, myId, t) : false,
		);
		if (myLowTypes.length === 0) return null;
		return (
			<section className="instructor-cards">
				<div className="section-title">
					<div><span className="eyebrow">SUA FREQUÊNCIA</span><h2>Atenção às suas faltas</h2></div>
				</div>
				<div className="instructor-grid">
					<div className="instructor-card alert">
						<div className="ic-head"><span className="icon-box"><AlertTriangle size={20} /></span><strong>Suas faltas</strong></div>
						<p className="ic-alert-summary">
							Você está com baixa frequência em {myLowTypes.length} {myLowTypes.length === 1 ? 'atividade' : 'atividades'}.
						</p>
						<ul className="ic-alert-list">
							{myLowTypes.map((t) => {
								const f = personFrequency(sessions, myId, t);
								return (
									<li key={t}>
										<div className="ic-alert-name">
											<span>{ALERT_LABELS[t]}</span>
											<small>{f.percent}% presença · {f.absent} {f.absent === 1 ? 'falta' : 'faltas'}</small>
										</div>
									</li>
								);
							})}
						</ul>
					</div>
				</div>
			</section>
		);
	}

	return (
		<section className="instructor-cards">
			<div className="section-title">
				<div><span className="eyebrow">PAINEL DO RESPONSÁVEL</span><h2>Atenção da semana</h2></div>
				<span className="section-caption">Visão rápida da sua comum.</span>
			</div>
			<div className="instructor-grid">
				<div className="instructor-card birthday">
					<div className="ic-head"><span className="icon-box"><Cake size={20} /></span><strong>Aniversariantes do mês</strong></div>
					{birthdays.length === 0 ? (
						<p className="ic-empty">Nenhum aniversariante neste mês.</p>
					) : (
						<ul className="ic-list">
							{birthdays.map((s) => (
								<li key={s.id}><span>{s.name}</span><small>{s.birthDate.slice(5).split('-').reverse().join('/')}</small></li>
							))}
						</ul>
					)}
				</div>

				<div className="instructor-card alert">
					<div className="ic-head"><span className="icon-box"><AlertTriangle size={20} /></span><strong>Alerta de faltas</strong></div>
					<p className="ic-alert-summary">
						{totalAlerts === 0
							? 'Nenhum alerta no momento.'
							: `${totalAlerts} ${totalAlerts === 1 ? 'pessoa com' : 'pessoas com'} baixa frequência.`}
					</p>
					<button
						type="button"
						className="ic-alert-toggle"
						onClick={() => setExpanded((v) => !v)}
						aria-expanded={expanded}
					>
						{expanded ? 'Ocultar nomes' : 'Ver nomes'}
						<ChevronDown size={15} className={expanded ? 'ic-chev open' : 'ic-chev'} />
					</button>
					{expanded && (
						<div className="ic-alert-body">
							<div className="ic-alert-tabs">
								{(['gem', 'ensaio', 'culto'] as AlertType[]).map((t) => (
									<button
										key={t}
										type="button"
										className={section === t ? 'selected' : ''}
										onClick={() => setSection(t)}
									>
										{ALERT_LABELS[t]}
										{lowByType[t].length > 0 && <span className="ic-alert-count">{lowByType[t].length}</span>}
									</button>
								))}
							</div>
							{lowByType[section].length === 0 ? (
								<p className="ic-empty">Ninguém com baixa frequência em {ALERT_LABELS[section].toLowerCase()}.</p>
							) : (
								<ul className="ic-alert-list">
									{lowByType[section].map((p) => {
										const f = personFrequency(sessions, p.id, section);
										const url = whatsappUrl(p.phone, ALERT_MESSAGES[section]);
										return (
											<li key={p.id}>
												<div className="ic-alert-name">
													<span>{p.name}</span>
													<small>{f.percent}% presença · {f.absent} {f.absent === 1 ? 'falta' : 'faltas'}</small>
												</div>
												{url ? (
													<a
														className="ic-wa-button"
														href={url}
														target="_blank"
														rel="noopener noreferrer"
														title="Enviar mensagem no WhatsApp"
													>
														<MessageCircle size={14} />WhatsApp
													</a>
												) : (
													<span className="ic-wa-missing" title="Telefone não cadastrado">sem telefone</span>
												)}
											</li>
										);
									})}
								</ul>
							)}
						</div>
					)}
				</div>

				<div className="instructor-card apt">
					<div className="ic-head"><span className="icon-box"><Award size={20} /></span><strong>Aptos para teste</strong></div>
					{apt.length === 0 ? (
						<p className="ic-empty">Ninguém apto ainda.</p>
					) : (
						<ul className="ic-list">
							{apt.map((s) => (
								<li key={s.id}><span>{s.name}</span><small>{s.methodProgress}% método · {s.hymns} hinos</small></li>
							))}
						</ul>
					)}
					<Link className="ic-link" to="/pessoas?avaliacoes=1">Ver avaliações <ArrowUpRight size={14} /></Link>
				</div>
			</div>
			<p className="fine">Olá, {role}. Estes alertas consideram os alunos cadastrados na sua comum.</p>
		</section>
	);
}
