import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { BookOpen, Music2, ArrowUpRight, Check } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { userId } from '@/lib/user-fields';
import pb from '@/lib/pocketbase-client';

type Activity = { id: string; title: string; description: string; type: string; image: string };
type Assignment = { id: string; activity: string; status: string; expand?: { activity?: Activity } };

/**
 * Painel "Para estudar" — substitui o card "Pequenos avanços" no painel
 * principal para usuários com perfil de aluno. Lista as atividades pendentes
 * atribuídas ao aluno pelo instrutor.
 */
export function StudentActivities() {
	const { user, isLoading } = useAuth();
	const uid = userId(user);
	const [assignments, setAssignments] = useState<Assignment[]>([]);
	const [loading, setLoading] = useState(true);
	const [notice, setNotice] = useState('');

	useEffect(() => {
		if (isLoading || !uid) return;
		let active = true;
		setLoading(true);
		pb.collection('activity_assignments')
			.getFullList<Assignment>({
				filter: pb.filter('student = {:s}', { s: uid }),
				expand: 'activity',
				sort: '-created',
			})
			.then((rows) => {
				if (active) setAssignments(rows as unknown as Assignment[]);
			})
			.catch(() => {})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => {
			active = false;
		};
	}, [uid, isLoading]);

	const pending = assignments.filter((a) => a.status !== 'completed');
	const done = assignments.filter((a) => a.status === 'completed');

	async function markDone(assignment: Assignment) {
		setNotice('');
		try {
			await pb.collection('activity_assignments').update(assignment.id, { status: 'completed' });
			setAssignments((prev) => prev.map((a) => (a.id === assignment.id ? { ...a, status: 'completed' } : a)));
			setNotice('Atividade marcada como concluída.');
		} catch {
			setNotice('Não foi possível atualizar a atividade.');
		}
	}

	return (
		<div className="welcome-panel student-activities-panel">
			<div className="student-activities-inner">
				<span className="tiny-label">PARA ESTUDAR</span>
				<h2>Suas atividades<br />de hoje.</h2>
				<p className="student-activities-sub">Tarefas enviadas pelo seu instrutor.</p>

				{loading ? (
					<p className="student-activities-empty">Carregando suas atividades…</p>
				) : pending.length === 0 && done.length === 0 ? (
					<div className="student-activities-empty">
						<BookOpen size={22} />
						<p>Nenhuma atividade atribuída no momento.</p>
						<Link to="/atividades" className="text-button">Ver central de provas <ArrowUpRight size={14} /></Link>
					</div>
				) : (
					<ul className="student-activities-list">
						{pending.map((a) => {
							const act = a.expand?.activity;
							return (
								<li key={a.id}>
									<span className="sa-icon">{act?.type === 'practice' ? <Music2 size={14} /> : <BookOpen size={14} />}</span>
									<div className="sa-body">
										<strong>{act?.title || 'Atividade'}</strong>
										<small>{act?.type === 'practice' ? 'Prática' : 'Teórica'}{act?.description ? ` · ${act.description}` : ''}</small>
									</div>
									<button className="sa-done" onClick={() => markDone(a)} title="Marcar como concluída"><Check size={13} /></button>
								</li>
							);
						})}
						{done.map((a) => {
							const act = a.expand?.activity;
							return (
								<li key={a.id} className="done">
									<span className="sa-icon done"><Check size={14} /></span>
									<div className="sa-body">
										<strong>{act?.title || 'Atividade'}</strong>
										<small>Concluída</small>
									</div>
								</li>
							);
						})}
					</ul>
				)}

				{notice && <p className="sa-notice">{notice}</p>}

				<Link to="/atividades" className="student-activities-link">Ver todas as atividades e provas <ArrowUpRight size={15} /></Link>
			</div>
		</div>
	);
}
