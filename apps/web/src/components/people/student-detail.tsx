import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Pencil, Printer, BookOpen, Music2, Check, Phone, MapPin, CalendarDays, User, StickyNote, ArrowRight, Award, ClipboardList, GraduationCap, ArrowLeft, Lock, Unlock } from 'lucide-react';
import { useWorkspace } from '@/components/workspace-provider';
import { useAuth } from '@/hooks/use-auth';
import { roleLevel } from '@/lib/comuns';
import { userField, userId } from '@/lib/user-fields';
import { initials, dateLabel, computeAttendance } from '@/data/music';
import { StudentEdit } from '@/components/people/student-edit';
import pb from '@/lib/pocketbase-client';

export function StudentDetail({ id, onBack }: { id: string; onBack?: () => void }) {
	const { data, save } = useWorkspace();
	const { user } = useAuth();
	const canEdit = roleLevel(userField(user, 'role') || 'aluno') >= 2;
	const [editing, setEditing] = useState(false);
	const [editingNext, setEditingNext] = useState(false);
	const [released, setReleased] = useState<number[]>([]);
	const [noteId, setNoteId] = useState('');
	const student = data.students.find(s => s.id === id);

	// Mirror "Para a próxima aula" into student_notes so the student's own
	// dashboard reads exactly the same text, and load which phases are released.
	useEffect(() => {
		if (!student?.studentId) return;
		let active = true;
		pb.collection('student_notes')
			.getFirstListItem<{ id: string; released_phases?: number[] }>(pb.filter('student = {:s}', { s: student.studentId }))
			.then((note) => {
				if (!active) return;
				setNoteId(note.id);
				setReleased(Array.isArray(note.released_phases) ? note.released_phases.map(Number) : []);
			})
			.catch(() => { if (active) { setNoteId(''); setReleased([]); } });
		return () => { active = false; };
	}, [student?.studentId]);

	async function saveNext(text: string) {
		setEditingNext(false);
		const next = text.trim();
		if (next === student!.next) return;
		await save({ ...data, students: data.students.map(s => s.id === id ? { ...s, next } : s) });
		// Sync the mirror the student reads. Only real accounts (linked by id) sync.
		if (!student!.studentId) return;
		try {
			if (noteId) {
				await pb.collection('student_notes').update(noteId, { next_lesson: next });
			} else {
				const created = await pb.collection('student_notes').create<{ id: string }>({
					student: student!.studentId,
					next_lesson: next,
					released_phases: released,
					owner: userId(user),
				});
				setNoteId(created.id);
			}
		} catch { /* the local copy is already saved */ }
	}

	async function togglePhase(phase: number) {
		if (!student?.studentId) return;
		const next = released.includes(phase)
			? released.filter((p) => p !== phase)
			: [...released, phase].sort((a, b) => a - b);
		setReleased(next);
		try {
			if (noteId) {
				await pb.collection('student_notes').update(noteId, { released_phases: next });
			} else {
				const created = await pb.collection('student_notes').create<{ id: string }>({
					student: student.studentId,
					next_lesson: student.next || '',
					released_phases: next,
					owner: userId(user),
				});
				setNoteId(created.id);
			}
		} catch {
			setReleased(released);
		}
	}

	if (!student) return <section className="ficha-empty">Selecione um aluno para ver sua ficha.</section>;

	const att = computeAttendance(student, data.lessons);
	const lessonHistory = data.lessons
		.filter(l => l.entries.some(e => e.studentId === id && (e.theoryPassed || e.practicePassed)))
		.sort((a, b) => b.date.localeCompare(a.date));

	return (
		<section className="ficha">
			<header className="ficha-header">
				<div className="ficha-identity">
					<span className="ficha-photo">{student.photo ? <img src={student.photo} alt={`Foto de ${student.name}`} /> : initials(student.name)}</span>
					<div>
						<h2>{student.name}</h2>
						<p><Music2 size={15} /> {student.instrument}</p>
						<div className="ficha-tags">
							<span className={`sit-tag ${student.official ? 'oficializado' : 'aluno'}`}>{student.official ? 'Oficializado' : 'Aluno'}</span>
							{student.baptized && <span className="sit-tag batizado">Batizado</span>}
							{student.active ? <span className="sit-tag ativo">Frequenta</span> : <span className="sit-tag inativo">Inativo</span>}
						</div>
					</div>
				</div>
				<div className="ficha-header-actions">
					{onBack && <button className="icon-action back" title="Voltar à lista" onClick={onBack}><ArrowLeft size={17} /></button>}
					<button className="icon-action" title="Imprimir / exportar" onClick={() => window.print()}><Printer size={17} /></button>
					<button className="icon-action edit" title="Editar pessoa" onClick={() => setEditing(true)}><Pencil size={17} /></button>
				</div>
			</header>

			<div className="ficha-grid">
				<article className="ficha-card">
					<div className="ficha-card-head"><BookOpen size={16} /><h3>Próximo passo</h3></div>
					<ul className="next-list">
						<li><span>Fases do MSA</span><strong>{student.msa} de 12 aprovadas</strong></li>
						<li><span>Hinos do hinário</span><strong>{student.hymns} de 480</strong></li>
						<li><span>Lição do método</span><strong>{student.practice}</strong></li>
					</ul>
					<p className="ficha-note">{student.next}</p>
				</article>

				<article className="ficha-card">
					<div className="ficha-card-head"><CalendarDays size={16} /><h3>Para a próxima aula</h3>{!canEdit && <Lock size={13} className="inline-lock" />}</div>
					{editingNext ? (
						<textarea className="inline-edit-area" autoFocus defaultValue={student.next} onBlur={(e) => saveNext(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }} />
					) : (
						<p className={`ficha-paragraph inline-editable ${canEdit ? 'editable' : 'readonly'}`} onClick={() => canEdit && setEditingNext(true)}>
							{student.next || (canEdit ? 'Clique para definir o que estudar…' : '—')}
						</p>
					)}
					<p className="ficha-paragraph soft">Estude a <strong>{student.theoryLesson}</strong>{student.theoryPage ? ` (${student.theoryPage})` : ''} e a lição <strong>{student.practice}</strong> do método {student.method}.</p>
				</article>

				<article className="ficha-card">
					<div className="ficha-card-head"><StickyNote size={16} /><h3>Informações básicas</h3></div>
					<ul className="info-list">
						<li><CalendarDays size={14} /><span>Estuda desde</span><strong>{student.studyStartDate ? dateLabel(student.studyStartDate) : '—'}</strong></li>
						<li><Phone size={14} /><span>Telefone</span><strong>{student.phone || '—'}</strong></li>
						<li><MapPin size={14} /><span>Endereço</span><strong>{student.address || '—'}</strong></li>
						<li><User size={14} /><span>Responsável</span><strong>{student.guardian || '—'}</strong></li>
						<li><StickyNote size={14} /><span>Observações</span><strong className="wrap">{student.notes || '—'}</strong></li>
					</ul>
				</article>

				<article className="ficha-card attendance-card">
					<div className="ficha-card-head"><Check size={16} /><h3>Presença</h3></div>
					<div className="attendance-figure">
						<span className="attendance-percent">{att.percent}%</span>
						<span className="attendance-count">{att.present} de {att.total} aulas</span>
					</div>
					<div className="attendance-blocks">
						{att.history.length ? att.history.map((h, i) => (
							<span key={i} className={`att-block ${h.present ? 'present' : 'absent'}`} title={`${dateLabel(h.date, { day: '2-digit', month: '2-digit' })} — ${h.present ? 'Presente' : 'Falta'}`} />
						)) : <span className="ficha-note">Sem aulas registradas no período.</span>}
					</div>
					<p className="ficha-note">Contagem a partir de {student.attendanceFrom ? dateLabel(student.attendanceFrom) : 'o início'}.</p>
				</article>

				<article className="ficha-card span-2">
					<div className="ficha-card-head"><Award size={16} /><h3>Onde parou</h3></div>
					<div className="progress-grid">
						<div className="progress-block">
							<span className="progress-label">Fases do MSA</span>
							<strong className="progress-value">{student.msa}<small>/12</small></strong>
							<div className="progress"><i style={{ width: `${(student.msa / 12) * 100}%` }} /></div>
						</div>
						<div className="progress-block">
							<span className="progress-label">Teoria</span>
							<strong className="progress-value">{student.theoryLesson}</strong>
							<div className="progress-meta">
								<span>{student.theoryPage || '—'}</span>
								<span>{student.theoryDate ? dateLabel(student.theoryDate) : '—'}</span>
								<span className={`pass-tag ${student.theoryPassed ? 'pass' : 'retry'}`}>{student.theoryPassed ? 'Passou' : 'Em estudo'}</span>
							</div>
						</div>
						<div className="progress-block">
							<span className="progress-label">Prática</span>
							<strong className="progress-value">{student.practice}</strong>
							<div className="progress-meta">
								<span>{student.practicePage || '—'}</span>
								<span>{student.practiceDate ? dateLabel(student.practiceDate) : '—'}</span>
								<span className={`pass-tag ${student.practicePassed ? 'pass' : 'retry'}`}>{student.practicePassed ? 'Passou' : 'Em estudo'}</span>
							</div>
						</div>
						<div className="progress-block">
							<span className="progress-label">Método do instrumento ({student.method})</span>
							<strong className="progress-value">{student.methodProgress}%</strong>
							<div className="progress"><i style={{ width: `${student.methodProgress}%` }} /></div>
						</div>
						<div className="progress-block">
							<span className="progress-label">Hinos aprovados</span>
							<strong className="progress-value">{student.hymns}<small>/480</small></strong>
							<div className="progress"><i style={{ width: `${(student.hymns / 480) * 100}%` }} /></div>
						</div>
					</div>
				</article>

				<article className="ficha-card span-2">
					<div className="ficha-card-head"><Unlock size={16} /><h3>Liberar provas de fase</h3></div>
					<p className="ficha-note">Marque as fases que este aluno pode iniciar. Fases não liberadas ficam bloqueadas no painel dele.</p>
					{student.studentId ? (
						<div className="phase-release-grid">
							{Array.from({ length: 16 }, (_, i) => i + 1).map((phase) => {
								const on = released.includes(phase);
								return (
									<button
										key={phase}
										type="button"
										className={`phase-release ${on ? 'on' : ''}`}
										disabled={!canEdit}
										onClick={() => togglePhase(phase)}
									>
										{on ? <Unlock size={12} /> : <Lock size={12} />}
										Fase {phase}
									</button>
								);
							})}
						</div>
					) : (
						<p className="ficha-note">Vincule esta ficha a uma conta cadastrada para liberar provas.</p>
					)}
				</article>

				<article className="ficha-card">
					<div className="ficha-card-head"><GraduationCap size={16} /><h3>Provas dos módulos</h3></div>
					{student.exams.length ? (
						<ul className="exam-list">
							{student.exams.map(e => (
								<li key={e.id}>
									<span className={`pass-tag ${e.passed ? 'pass' : 'retry'}`}>{e.passed ? 'Aprovado' : 'Pendente'}</span>
									<strong>{e.module}</strong>
									<small>{e.date ? dateLabel(e.date) : '—'}</small>
								</li>
							))}
						</ul>
					) : <p className="ficha-note">Nenhuma prova registrada.</p>}
				</article>

				<article className="ficha-card">
					<div className="ficha-card-head"><ClipboardList size={16} /><h3>Histórico de lições</h3></div>
					{lessonHistory.length ? (
						<ul className="history-list">
							{lessonHistory.map(l => {
								const e = l.entries.find(x => x.studentId === id)!;
								return (
									<li key={l.id}>
										<span className="history-date">{dateLabel(l.date, { day: '2-digit', month: 'short' })}</span>
										<span className="history-lessons">
											{e.theoryPassed && <span className="pass-tag pass">Teoria</span>}
											{e.practicePassed && <span className="pass-tag pass">Prática</span>}
										</span>
									</li>
								);
							})}
						</ul>
					) : <p className="ficha-note">Nenhuma lição aprovada ainda.</p>}
				</article>
			</div>

			<div className="ficha-footer-actions">
				<Link className="button primary" to={`/aulas?registrar=1&aluno=${id}`}><BookOpen size={17} /> Registrar aula <ArrowRight size={15} /></Link>
			</div>

			{editing && <StudentEdit student={student} onClose={() => setEditing(false)} />}
		</section>
	);
}
