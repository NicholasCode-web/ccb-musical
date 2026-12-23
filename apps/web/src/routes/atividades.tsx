import { useEffect, useState } from 'react';
import type { Route } from './+types/atividades';
import { seo } from '@/lib/seo';
import { useAuth } from '@/hooks/use-auth';
import { userId } from '@/lib/user-fields';
import pb from '@/lib/pocketbase-client';
import { PageHeading } from '@/components/page-heading';
import { ExamRunner } from '@/components/avaliacoes/exam-runner';
import { BookOpen, GraduationCap, Check, Lock, Play, RotateCcw, Music2 } from 'lucide-react';

export function meta({ matches, location }: Route.MetaArgs) {
	return seo({ matches, location }, {
		title: 'Atividades e provas | CCB São José do Rio Preto',
		description: 'Veja suas atividades pendentes e as provas de fase liberadas pelo instrutor.',
	});
}

type Activity = { id: string; title: string; description: string; type: string; image: string };
type Assignment = { id: string; activity: string; status: string; expand?: { activity?: Activity } };
type Attempt = { id: string; phase: number; attempts_used: number; best_score: number; passed: boolean; blocked: boolean };
type Note = { id: string; next_lesson: string; released_phases?: number[] };

const PHASES = Array.from({ length: 16 }, (_, i) => i + 1);

export default function AtividadesPage() {
	const { user } = useAuth();
	const uid = userId(user);

	const [assignments, setAssignments] = useState<Assignment[]>([]);
	const [attempts, setAttempts] = useState<Attempt[]>([]);
	const [released, setReleased] = useState<number[]>([]);
	const [loading, setLoading] = useState(true);
	const [examPhase, setExamPhase] = useState<number | null>(null);
	const [notice, setNotice] = useState('');

	function load() {
		if (!uid) return;
		setLoading(true);
		Promise.all([
			pb.collection('activity_assignments').getFullList<Assignment>({
				filter: pb.filter('student = {:s}', { s: uid }),
				expand: 'activity',
				sort: '-created',
			}),
			pb.collection('exam_attempts').getFullList<Attempt>({ filter: pb.filter('student = {:s}', { s: uid }) }),
			pb.collection('student_notes').getFirstListItem<Note>(pb.filter('student = {:s}', { s: uid })).catch(() => null),
		])
			.then(([a, att, note]) => {
				setAssignments(a as unknown as Assignment[]);
				setAttempts(att as unknown as Attempt[]);
				const phases = (note as Note | null)?.released_phases;
				setReleased(Array.isArray(phases) ? phases.map(Number) : []);
			})
			.catch(() => {})
			.finally(() => setLoading(false));
	}

	useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [uid]);

	async function markDone(assignment: Assignment) {
		setNotice('');
		try {
			await pb.collection('activity_assignments').update(assignment.id, { status: 'completed' });
			setAssignments((prev) => prev.map((a) => (a.id === assignment.id ? { ...a, status: 'completed' } : a)));
			setNotice('Atividade marcada como concluída.');
		} catch {
			setNotice('Não foi possível atualizar a atividade. Tente novamente.');
		}
	}

	const attemptByPhase = new Map(attempts.map((a) => [a.phase, a]));
	const pending = assignments.filter((a) => a.status !== 'completed');
	const done = assignments.filter((a) => a.status === 'completed');

	if (loading) return <div className="empty">Carregando suas atividades…</div>;

	return (
		<div className="atividades-page">
			<PageHeading
				eyebrow="MINHA JORNADA"
				title="Atividades e provas"
				description="Exercícios enviados pelo seu instrutor e as provas de fase liberadas para você."
			/>

			{notice && <div className="freq-notice"><Check size={15} />{notice}</div>}

			<section className="panel">
				<div className="section-title">
					<div><span className="eyebrow">PARA ESTUDAR</span><h2>Atividades pendentes</h2></div>
					<span className="freq-date">{pending.length} pendente(s)</span>
				</div>
				<p className="freq-hint">Tarefas que o instrutor enviou especificamente para você. Leia as orientações e marque como concluída quando terminar.</p>

				{pending.length === 0 ? (
					<div className="empty">Nenhuma atividade pendente no momento.</div>
				) : (
					<ul className="activity-list">
						{pending.map((a) => {
							const act = a.expand?.activity;
							return (
								<li key={a.id}>
									<div className="activity-icon">{act?.type === 'practice' ? <Music2 size={15} /> : <BookOpen size={15} />}</div>
									<div className="activity-body">
										<strong>{act?.title || 'Atividade'}</strong>
										<small>{act?.type === 'practice' ? 'Prática' : 'Teórica'}{act?.description ? ` · ${act.description}` : ''}</small>
							{act?.image && <img src={pb.files.getURL(act as never, act.image)} alt="" className="activity-image" />}
									</div>
									<button className="button secondary" onClick={() => markDone(a)}><Check size={14} />Concluir</button>
								</li>
							);
						})}
					</ul>
				)}

				{done.length > 0 && (
					<>
						<div className="ficha-subhead" style={{ marginTop: 22 }}><Check size={14} /> Concluídas</div>
						<ul className="activity-list done">
							{done.map((a) => {
								const act = a.expand?.activity;
								return (
									<li key={a.id}>
										<div className="activity-icon done"><Check size={15} /></div>
										<div className="activity-body">
											<strong>{act?.title || 'Atividade'}</strong>
											<small>Concluída</small>
										</div>
										<span className="pass-tag pass">Concluída</span>
									</li>
								);
							})}
						</ul>
					</>
				)}
			</section>

			<section className="panel" style={{ marginTop: 18 }}>
				<div className="section-title">
					<div><span className="eyebrow">CENTRAL DE PROVAS</span><h2>Fases do MSA</h2></div>
					<GraduationCap size={18} color="#9aa8b6" />
				</div>
				<p className="freq-hint">
					Cada prova sorteia 10 questões e exige <strong>70%</strong> para aprovação, com 2 tentativas.
					Você só pode iniciar uma fase depois que o instrutor liberá-la na sua ficha.
				</p>
				<div className="phase-grid">
					{PHASES.map((p) => {
						const att = attemptByPhase.get(p);
						const isReleased = released.includes(p);
						const status = att?.passed
							? 'passed'
							: att?.blocked
								? 'blocked'
								: !isReleased
									? 'locked'
									: att
										? 'retry'
										: 'open';
						const disabled = status === 'passed' || status === 'blocked' || status === 'locked';
						return (
							<button
								key={p}
								className={`phase-tile ${status}`}
								onClick={() => !disabled && setExamPhase(p)}
								disabled={disabled}
							>
								<span className="phase-num">Fase {p}</span>
								<span className="phase-status">
									{status === 'passed' && <><Check size={13} /> Aprovado</>}
									{status === 'blocked' && <><Lock size={13} /> Bloqueada</>}
									{status === 'locked' && <><Lock size={13} /> Aguardando liberação</>}
									{status === 'retry' && <><RotateCcw size={13} /> {2 - (att?.attempts_used || 0)} tentativa(s)</>}
									{status === 'open' && <><Play size={13} /> Iniciar prova</>}
								</span>
							</button>
						);
					})}
				</div>
			</section>

			{examPhase !== null && (
				<ExamRunner
					phase={examPhase}
					onClose={() => setExamPhase(null)}
					onDone={load}
				/>
			)}
		</div>
	);
}
