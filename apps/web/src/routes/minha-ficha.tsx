import { useEffect, useState } from 'react';
import type { Route } from './+types/minha-ficha';
import { seo } from '@/lib/seo';
import { useAuth } from '@/hooks/use-auth';
import { userField, userId } from '@/lib/user-fields';
import { Link } from 'react-router';
import { IdCard, BookOpen, GraduationCap, Check, Lock, RotateCcw, Play, ClipboardList, TrendingUp } from 'lucide-react';
import pb from '@/lib/pocketbase-client';
import { ExamRunner } from '@/components/avaliacoes/exam-runner';

export function meta({ matches, location }: Route.MetaArgs) {
	return seo({ matches, location }, {
		title: 'Minha ficha | CCB São José do Rio Preto',
		description: 'Acompanhe sua jornada musical, atividades, provas e próximos passos.',
	});
}

type Activity = { id: string; title: string; description: string; type: string };
type Assignment = { id: string; activity: string; status: string; expand?: { activity?: Activity } };
type Attempt = { id: string; phase: number; attempts_used: number; best_score: number; passed: boolean; blocked: boolean };
type Note = { id: string; next_lesson: string; released_phases?: number[] };

const PHASES = Array.from({ length: 16 }, (_, i) => i + 1);

export default function MinhaFichaPage() {
	const { user } = useAuth();
	const firstName = userField(user, 'firstName') || userField(user, 'name') || 'Aluno';
	const role = userField(user, 'role') || 'aluno';
	const comum = userField(user, 'comum') || '—';
	const instrument = userField(user, 'instrument') || '—';
	const uid = userId(user);

	const [note, setNote] = useState<Note | null>(null);
	const [assignments, setAssignments] = useState<Assignment[]>([]);
	const [attempts, setAttempts] = useState<Attempt[]>([]);
	const [released, setReleased] = useState<number[]>([]);
	const [loading, setLoading] = useState(true);
	const [examPhase, setExamPhase] = useState<number | null>(null);

	useEffect(() => {
		if (!uid) return;
		Promise.all([
			pb.collection('student_notes').getFirstListItem<Note>(pb.filter('student = {:s}', { s: uid })).catch(() => null),
			pb.collection('activity_assignments').getFullList<Assignment>({ filter: pb.filter('student = {:s} && status = "pending"', { s: uid }), expand: 'activity' }),
			pb.collection('exam_attempts').getFullList<Attempt>({ filter: pb.filter('student = {:s}', { s: uid }) }),
		])
			.then(([n, a, att]) => {
				const found = n as Note | null;
				setNote(found);
				setReleased(Array.isArray(found?.released_phases) ? found.released_phases.map(Number) : []);
				setAssignments(a as unknown as Assignment[]);
				setAttempts(att as unknown as Attempt[]);
			})
			.catch(() => {})
			.finally(() => setLoading(false));
	}, [uid]);

	const attemptByPhase = new Map(attempts.map((a) => [a.phase, a]));

	if (loading) return <div className="empty">Carregando sua ficha…</div>;

	return (
		<div className="minha-ficha">
			<div className="ficha-header">
				<div className="ficha-identity">
					<span className="ficha-photo large">{firstName.slice(0, 2).toUpperCase()}</span>
					<div>
						<h2>{firstName}</h2>
						<p>{comum} · {instrument}</p>
						<div className="ficha-tags">
							<span className="sit-tag ativo">{role === 'aluno' ? 'Aluno' : 'Responsável'}</span>
						</div>
					</div>
				</div>
				<Link to="/frequencia" className="button secondary"><IdCard size={16} />Ver frequência</Link>
			</div>

			{/* MÓDULO 2 — Pequenos Avanços mirrors "Para a próxima aula" */}
			<article className="ficha-card span-2">
				<div className="ficha-card-head"><TrendingUp size={16} /><h3>Pequenos avanços</h3></div>
				<p className="ficha-paragraph">{note?.next_lesson || 'Seu instrutor ainda não registrou os próximos passos. Em breve eles aparecerão aqui.'}</p>
			</article>

			{/* MÓDULO 2 — Atividades e Provas */}
			<article className="ficha-card span-2">
				<div className="ficha-card-head"><ClipboardList size={16} /><h3>Atividades e provas</h3></div>

				<div className="ficha-subhead"><BookOpen size={14} /> Atividades pendentes</div>
				{assignments.length === 0 ? (
					<p className="ficha-note">Nenhuma atividade pendente no momento.</p>
				) : (
					<ul className="activity-list">
						{assignments.map((a) => {
							const act = a.expand?.activity;
							return (
								<li key={a.id}>
									<div>
										<strong>{act?.title || 'Atividade'}</strong>
										<small>{act?.type === 'practice' ? 'Prática' : 'Teórica'}{act?.description ? ` · ${act.description}` : ''}</small>
									</div>
									<span className="pass-tag retry">Pendente</span>
								</li>
							);
						})}
					</ul>
				)}

				<div className="ficha-subhead" style={{ marginTop: 20 }}><GraduationCap size={14} /> Provas de Fase</div>
				<p className="freq-hint">Cada prova sorteia 10 questões. Nota mínima: 70%. Você tem 2 tentativas.</p>
				<p className="freq-hint">Uma fase só pode ser iniciada depois que o instrutor liberá-la na sua ficha.</p>
				<div className="phase-grid">
					{PHASES.map((p) => {
						const att = attemptByPhase.get(p);
						const isReleased = released.includes(p);
						const status = att?.passed ? 'passed' : att?.blocked ? 'blocked' : !isReleased ? 'locked' : att ? 'retry' : 'open';
						const disabled = status === 'passed' || status === 'blocked' || status === 'locked';
						return (
							<button key={p} className={`phase-tile ${status}`} onClick={() => !disabled && setExamPhase(p)} disabled={disabled}>
								<span className="phase-num">Fase {p}</span>
								<span className="phase-status">
									{status === 'passed' ? <><Check size={13} /> Aprovado</> : status === 'blocked' ? <><Lock size={13} /> Bloqueada</> : status === 'locked' ? <><Lock size={13} /> Aguardando liberação</> : status === 'retry' ? <><RotateCcw size={13} /> {2 - (att?.attempts_used || 0)} tentativa(s)</> : <><Play size={13} /> Iniciar prova</>}
								</span>
							</button>
						);
					})}
				</div>
			</article>

			{examPhase !== null && (
				<ExamRunner phase={examPhase} onClose={() => setExamPhase(null)} onDone={() => {
					// refresh attempts
					pb.collection('exam_attempts').getFullList<Attempt>({ filter: pb.filter('student = {:s}', { s: uid }) })
						.then((att) => setAttempts(att as unknown as Attempt[]))
						.catch(() => {});
				}} />
			)}
		</div>
	);
}
