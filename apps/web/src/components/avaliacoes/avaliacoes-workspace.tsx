import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { roleLevel, ROLE_LABEL } from '@/lib/comuns';
import { userField, userId } from '@/lib/user-fields';
import pb from '@/lib/pocketbase-client';
import { PageHeading } from '@/components/page-heading';
import { ClipboardList, GraduationCap, Plus, Send, Trash2, ImagePlus, Check, Lock, RotateCcw, BookOpen, Music2, X } from 'lucide-react';

type Activity = { id: string; title: string; description: string; type: string; image: string };
type Assignment = { id: string; activity: string; student: string; status: string; expand?: { activity?: Activity; student?: Person } };
type Person = { id: string; name: string; role: string };
type Question = { id: string; phase: number; question: string; image: string; options: string[]; correct_index: number };
type Attempt = { id: string; student: string; phase: number; attempts_used: number; best_score: number; passed: boolean; blocked: boolean; expand?: { student?: Person } };

const PHASES = Array.from({ length: 16 }, (_, i) => i + 1);

export function AvaliacoesWorkspace() {
	const { user } = useAuth();
	const role = userField(user, 'role') || 'aluno';
	const level = roleLevel(role);
	const [tab, setTab] = useState<'atividades' | 'provas'>('atividades');

	if (level < 2) {
		return (
			<>
				<PageHeading eyebrow="AVALIAÇÕES" title="Avaliações" description="Atividades e provas por fase." />
				<div className="empty">Esta área é restrita a instrutores e encarregados.</div>
			</>
		);
	}

	return (
		<>
			<PageHeading eyebrow="AVALIAÇÕES" title="Avaliações" description="Crie atividades, monte provas por fase e acompanhe o progresso dos alunos." />
			<div className="freq-tabs">
				<button className={tab === 'atividades' ? 'selected' : ''} onClick={() => setTab('atividades')}><ClipboardList size={15} />Atividades</button>
				<button className={tab === 'provas' ? 'selected' : ''} onClick={() => setTab('provas')}><GraduationCap size={15} />Provas</button>
			</div>
			{tab === 'atividades' ? <AtividadesPanel /> : <ProvasPanel />}
		</>
	);
}

/* ============ ATIVIDADES ============ */

function AtividadesPanel() {
	const { user } = useAuth();
	const [activities, setActivities] = useState<Activity[]>([]);
	const [people, setPeople] = useState<Person[]>([]);
	const [assignments, setAssignments] = useState<Assignment[]>([]);
	const [loading, setLoading] = useState(true);
	const [title, setTitle] = useState('');
	const [description, setDescription] = useState('');
	const [type, setType] = useState('theory');
	const [image, setImage] = useState<File | null>(null);
	const [selectedActivity, setSelectedActivity] = useState('');
	const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
	const [notice, setNotice] = useState('');

	useEffect(() => {
		Promise.all([
			pb.collection('activities').getFullList<Activity>({ sort: '-created' }),
			pb.collection('users').getFullList<Person>({ filter: pb.filter('role = "aluno"') }),
			pb.collection('activity_assignments').getFullList<Assignment>({ sort: '-created', expand: 'activity,student' }),
		])
			.then(([a, p, asgn]) => {
				setActivities(a as unknown as Activity[]);
				setPeople(p.map((u) => {
					const raw = u as unknown as Record<string, unknown>;
					const fn = raw.firstName as string;
					const ln = raw.lastName as string;
					return { id: u.id, name: fn ? `${fn} ${ln || ''}`.trim() : (raw.name as string) || '—', role: raw.role as string };
				}));
				setAssignments(asgn as unknown as Assignment[]);
			})
			.catch(() => {})
			.finally(() => setLoading(false));
	}, []);

	async function createActivity(e: React.FormEvent) {
		e.preventDefault();
		if (!title.trim()) return;
		try {
			const fd = new FormData();
			fd.set('title', title.trim());
			fd.set('description', description.trim());
			fd.set('type', type);
			fd.set('owner', userId(user));
			if (image) fd.set('image', image);
			const created = await pb.collection('activities').create<Activity>(fd);
			setActivities((prev) => [created, ...prev]);
			setTitle('');
			setDescription('');
			setImage(null);
			setNotice('Atividade criada.');
		} catch {
			setNotice('Erro ao criar atividade.');
		}
	}

	async function assign() {
		if (!selectedActivity || selectedStudents.length === 0) {
			setNotice('Selecione uma atividade e ao menos um aluno.');
			return;
		}
		setNotice('');
		try {
			await Promise.all(
				selectedStudents.map((sid, i) =>
					pb.collection('activity_assignments').create(
						{ activity: selectedActivity, student: sid, status: 'pending', owner: userId(user) },
						{ requestKey: `assign-${i}` },
					),
				),
			);
			const fresh = await pb.collection('activity_assignments').getFullList<Assignment>({ sort: '-created', expand: 'activity,student' });
			setAssignments(fresh as unknown as Assignment[]);
			setSelectedStudents([]);
			setNotice('Atividade enviada para os alunos selecionados.');
		} catch {
			setNotice('Erro ao enviar atividade.');
		}
	}

	function toggleStudent(id: string) {
		setSelectedStudents((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
	}

	async function deleteActivity(activity: Activity) {
		if (!window.confirm('Apagar esta atividade? As entregas vinculadas também serão removidas.')) return;
		setNotice('');
		try {
			await pb.collection('activities').delete(activity.id);
			setActivities((prev) => prev.filter((a) => a.id !== activity.id));
			setAssignments((prev) => prev.filter((a) => a.activity !== activity.id));
			if (selectedActivity === activity.id) setSelectedActivity('');
			setNotice('Atividade apagada.');
		} catch {
			setNotice('Não foi possível apagar a atividade. Tente novamente.');
		}
	}

	if (loading) return <div className="empty">Carregando atividades…</div>;

	return (
		<div className="avaliacoes-grid">
			<section className="panel">
				<div className="section-title"><div><span className="eyebrow">CRIAR ATIVIDADE</span><h2>Nova atividade</h2></div></div>
				<form className="avaliacoes-form" onSubmit={createActivity}>
					<label><span>Título</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Leitura rítmica — compasso 4/4" /></label>
					<label><span>Descrição / orientações</span><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="O que o aluno deve estudar ou entregar…" /></label>
					<label><span>Tipo</span>
						<select value={type} onChange={(e) => setType(e.target.value)}>
							<option value="theory">Teórica</option>
							<option value="practice">Prática</option>
						</select>
					</label>
					<label className="upload-label"><span>Imagem de referência (opcional)</span>
						<div className="upload-row">
							<button type="button" className="ghost-btn" onClick={() => document.getElementById('activity-image-input')?.click()}>
								<ImagePlus size={15} />{image ? image.name : 'Adicionar imagem'}
							</button>
							{image && <button type="button" className="ghost-btn danger" onClick={() => setImage(null)}><X size={14} />Remover</button>}
							<input id="activity-image-input" type="file" accept="image/*" hidden onChange={(e) => setImage(e.target.files?.[0] || null)} />
						</div>
					</label>
					<button className="button primary" type="submit"><Plus size={15} />Criar atividade</button>
				</form>

				<div className="section-title" style={{ marginTop: 28 }}><div><span className="eyebrow">ENVIAR PARA ALUNOS</span><h2>Distribuir</h2></div></div>
				<label className="avaliacoes-select"><span>Atividade</span>
					<select value={selectedActivity} onChange={(e) => setSelectedActivity(e.target.value)}>
						<option value="">Selecione uma atividade…</option>
						{activities.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
					</select>
				</label>
				<p className="freq-hint">Selecione os alunos que receberão a atividade no dashboard deles:</p>
				<div className="assign-list">
					{people.length === 0 && <div className="empty">Nenhum aluno cadastrado.</div>}
					{people.map((p) => (
						<label key={p.id} className={`assign-row ${selectedStudents.includes(p.id) ? 'checked' : ''}`}>
							<input type="checkbox" checked={selectedStudents.includes(p.id)} onChange={() => toggleStudent(p.id)} />
							<span className="avatar small">{p.name.slice(0, 2).toUpperCase()}</span>
							<strong>{p.name}</strong>
						</label>
					))}
				</div>
				<button className="button primary" onClick={assign} style={{ marginTop: 16 }}><Send size={15} />Enviar para {selectedStudents.length} aluno(s)</button>
				{notice && <div className="freq-notice" style={{ marginTop: 16 }}><Check size={15} />{notice}</div>}

				<div className="section-title" style={{ marginTop: 28 }}><div><span className="eyebrow">ATIVIDADES CRIADAS</span><h2>Gerenciar <span className="freq-date">{activities.length}</span></h2></div></div>
				<p className="freq-hint">Atividades disponíveis para distribuição. Use a lixeira para apagar uma atividade e suas entregas.</p>
				<div className="assign-sent-list">
					{activities.length === 0 && <div className="empty">Nenhuma atividade criada ainda.</div>}
					{activities.map((a) => (
						<div key={a.id} className="assign-sent-row">
							<div className="assign-sent-icon">{a.type === 'practice' ? <Music2 size={15} /> : <BookOpen size={15} />}</div>
							<div className="assign-sent-info">
								<strong>{a.title}</strong>
								<small>{a.type === 'practice' ? 'Prática' : 'Teórica'}{a.description ? ` · ${a.description}` : ''}</small>
							</div>
							<button className="delete-button" onClick={() => deleteActivity(a)} title="Apagar atividade"><Trash2 size={15} /></button>
						</div>
					))}
				</div>
			</section>

			<section className="panel">
				<div className="section-title"><div><span className="eyebrow">REGISTROS</span><h2>Atividades enviadas</h2></div></div>
				<div className="assign-sent-list">
					{assignments.length === 0 && <div className="empty">Nenhuma atividade enviada ainda.</div>}
					{assignments.map((a) => {
						const act = a.expand?.activity;
						const stu = a.expand?.student as unknown as Person | undefined;
						return (
							<div key={a.id} className="assign-sent-row">
								<div className="assign-sent-icon">{act?.type === 'practice' ? <Music2 size={15} /> : <BookOpen size={15} />}</div>
								<div className="assign-sent-info">
									<strong>{act?.title || '—'}</strong>
									<small>{stu?.name || '—'} · {a.status === 'pending' ? 'Pendente' : 'Concluída'}</small>
								</div>
								<span className={`pass-tag ${a.status === 'completed' ? 'pass' : 'retry'}`}>{a.status === 'completed' ? 'Concluída' : 'Pendente'}</span>
							</div>
						);
					})}
				</div>
			</section>
		</div>
	);
}

/* ============ PROVAS (QUESTION BUILDER) ============ */

function ProvasPanel() {
	const { user } = useAuth();
	const [phase, setPhase] = useState(1);
	const [questions, setQuestions] = useState<Question[]>([]);
	const [attempts, setAttempts] = useState<Attempt[]>([]);
	const [people, setPeople] = useState<Person[]>([]);
	const [loading, setLoading] = useState(true);
	const [notice, setNotice] = useState('');

	// Question form state
	const [qText, setQText] = useState('');
	const [qImage, setQImage] = useState<File | null>(null);
	const [qOptions, setQOptions] = useState<string[]>(['', '', '', '']);
	const [qCorrect, setQCorrect] = useState(0);
	const [saving, setSaving] = useState(false);
	const savingRef = useRef(false);

	async function loadPhase() {
		setLoading(true);
		try {
			const [qs, atts, ps] = await Promise.all([
				pb.collection('exam_questions').getFullList<Question>({ filter: pb.filter('phase = {:p}', { p: phase }), sort: '-created' }),
				pb.collection('exam_attempts').getFullList<Attempt>({ filter: pb.filter('phase = {:p}', { p: phase }), expand: 'student' }),
				pb.collection('users').getFullList<Person>(),
			]);
			setQuestions(qs as unknown as Question[]);
			setAttempts(atts as unknown as Attempt[]);
			setPeople(ps.map((u) => {
				const raw = u as unknown as Record<string, unknown>;
				const fn = raw.firstName as string;
				const ln = raw.lastName as string;
				return { id: u.id, name: fn ? `${fn} ${ln || ''}`.trim() : (raw.name as string) || '—', role: raw.role as string };
			}));
		} catch { /* ignore */ }
		finally { setLoading(false); }
	}

	useEffect(() => { loadPhase(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [phase]);

	function setOption(idx: number, val: string) {
		setQOptions((prev) => prev.map((o, i) => (i === idx ? val : o)));
	}
	function addOption() { setQOptions((prev) => [...prev, '']); }
	function removeOption(idx: number) {
		setQOptions((prev) => prev.filter((_, i) => i !== idx));
		setQCorrect((c) => (c >= idx && c > 0 ? c - 1 : c));
	}

	async function saveQuestion(e: React.FormEvent) {
		e.preventDefault();
		// Guard against duplicate submissions (double-click, Enter while saving).
		if (savingRef.current) return;
		const cleanOptions = qOptions.map((o) => o.trim()).filter(Boolean);
		if (!qText.trim() || cleanOptions.length < 2) {
			setNotice('Informe o enunciado e ao menos 2 opções.');
			return;
		}
		// Recompute the correct index against the cleaned options so it never
		// points past the end. 0 is a valid value (first alternative).
		const safeCorrect = qCorrect < cleanOptions.length ? qCorrect : 0;
		savingRef.current = true;
		setSaving(true);
		setNotice('');
		try {
			const fd = new FormData();
			fd.set('phase', String(phase));
			fd.set('question', qText.trim());
			fd.set('options', JSON.stringify(cleanOptions));
			fd.set('correct_index', String(safeCorrect));
			fd.set('owner', userId(user));
			if (qImage) fd.set('image', qImage);
			await pb.collection('exam_questions').create(fd);
			// Only clear the form AFTER storage is confirmed.
			setQText(''); setQImage(null); setQOptions(['', '', '', '']); setQCorrect(0);
			setNotice('Questão salva na Fase ' + phase + '.');
			await loadPhase();
		} catch (err) {
			// Keep the typed data; show a clear error.
			const detail = (err as { response?: { data?: Record<string, { message?: string }> }; message?: string });
			const fieldMsg = detail?.response?.data;
			const first = fieldMsg ? Object.values(fieldMsg)[0] : undefined;
			setNotice(first?.message ? `Não foi possível salvar: ${first.message}` : 'Não foi possível salvar a questão. Verifique os campos e tente novamente.');
		} finally {
			savingRef.current = false;
			setSaving(false);
		}
	}

	async function deleteQuestion(id: string) {
		try {
			await pb.collection('exam_questions').delete(id);
			setQuestions((prev) => prev.filter((q) => q.id !== id));
		} catch { /* ignore */ }
	}

	async function releaseAttempt(studentId: string) {
		try {
			await fetch('/api/exam/release', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ studentId, phase, token: pb.authStore.token }),
			});
			await loadPhase();
			setNotice('Nova tentativa liberada.');
		} catch {
			setNotice('Erro ao liberar tentativa.');
		}
	}

	const attemptByStudent = new Map(attempts.map((a) => [a.student, a]));

	return (
		<div className="avaliacoes-grid">
			<section className="panel">
				<div className="section-title"><div><span className="eyebrow">BANCO DE QUESTÕES</span><h2>Construtor de provas</h2></div></div>
				<label className="avaliacoes-select"><span>Fase</span>
					<select value={phase} onChange={(e) => setPhase(Number(e.target.value))}>
						{PHASES.map((p) => <option key={p} value={p}>Fase {p}</option>)}
					</select>
				</label>

				<form className="avaliacoes-form" onSubmit={saveQuestion} style={{ marginTop: 18 }}>
					<label><span>Enunciado / pergunta</span>
						<textarea value={qText} onChange={(e) => setQText(e.target.value)} rows={3} placeholder="Digite o enunciado da questão…" />
					</label>
					<label className="upload-label"><span>Imagem de referência (opcional)</span>
						<div className="upload-row">
							<button type="button" className="ghost-btn" onClick={() => document.getElementById('q-image-input')?.click()}>
								<ImagePlus size={15} />{qImage ? qImage.name : 'Adicionar imagem'}
							</button>
							{qImage && <button type="button" className="ghost-btn danger" onClick={() => setQImage(null)}><Trash2 size={14} />Remover</button>}
							<input id="q-image-input" type="file" accept="image/*" hidden onChange={(e) => setQImage(e.target.files?.[0] || null)} />
						</div>
					</label>
					<fieldset className="options-fieldset">
						<legend>Opções de resposta (múltipla escolha)</legend>
						{qOptions.map((opt, i) => (
							<div key={i} className="option-row">
								<label className="option-radio">
									<input type="radio" name="correct" checked={qCorrect === i} onChange={() => setQCorrect(i)} />
									<span className="radio-mark" />
								</label>
								<input value={opt} onChange={(e) => setOption(i, e.target.value)} placeholder={`Opção ${i + 1}`} />
								{qOptions.length > 2 && <button type="button" className="delete-button" onClick={() => removeOption(i)}><Trash2 size={14} /></button>}
							</div>
						))}
						<button type="button" className="ghost-btn" onClick={addOption} style={{ marginTop: 8 }}><Plus size={14} />Adicionar opção</button>
						<p className="freq-hint">Marque o rádio ao lado da opção correta.</p>
					</fieldset>
					<button className="button primary" type="submit" disabled={saving}><Check size={15} />{saving ? 'Salvando…' : 'Salvar questão'}</button>
					{notice && <div className="freq-notice" style={{ marginTop: 12 }}><Check size={15} />{notice}</div>}
				</form>

				<div className="section-title" style={{ marginTop: 28 }}><div><span className="eyebrow">FASE {phase}</span><h2>Questões cadastradas ({questions.length})</h2></div></div>
				<div className="question-list">
					{loading && <div className="empty">Carregando…</div>}
					{!loading && questions.length === 0 && <div className="empty">Nenhuma questão nesta fase ainda.</div>}
					{questions.map((q, i) => (
						<div key={q.id} className="question-card">
							<div className="question-card-head">
								<strong>Questão {i + 1}</strong>
								<button className="delete-button" onClick={() => deleteQuestion(q.id)}><Trash2 size={14} /></button>
							</div>
							<p className="question-text">{q.question}</p>
							{q.image && <img src={pb.files.getURL(q as never, q.image)} alt="" className="question-image" />}
							<ul className="question-options">
								{q.options.map((opt, oi) => (
									<li key={oi} className={oi === q.correct_index ? 'correct' : ''}>{String.fromCharCode(65 + oi)}. {opt}{oi === q.correct_index && <Check size={13} />}</li>
								))}
							</ul>
						</div>
					))}
				</div>
			</section>

			<section className="panel">
				<div className="section-title"><div><span className="eyebrow">PROGRESSO — FASE {phase}</span><h2>Alunos</h2></div></div>
				<p className="freq-hint">Acompanhe o status de cada aluno e libere novas tentativas quando bloqueado.</p>
				<div className="progress-list">
					{people.filter((p) => p.role === 'aluno').map((p) => {
						const att = attemptByStudent.get(p.id);
						return (
							<div key={p.id} className="progress-row">
								<span className="avatar small">{p.name.slice(0, 2).toUpperCase()}</span>
								<div className="progress-row-info">
									<strong>{p.name}</strong>
									<small>{att ? `${att.attempts_used}/2 tentativas · melhor: ${att.best_score}%` : 'Não iniciou'}</small>
								</div>
								{att?.passed ? (
									<span className="pass-tag pass">Aprovado</span>
								) : att?.blocked ? (
									<button className="button secondary" onClick={() => releaseAttempt(p.id)}><RotateCcw size={14} />Liberar</button>
								) : att ? (
									<span className="pass-tag retry">{att.attempts_used}/2</span>
								) : (
									<span className="pass-tag retry">Pendente</span>
								)}
							</div>
						);
					})}
					{people.filter((p) => p.role === 'aluno').length === 0 && <div className="empty">Nenhum aluno cadastrado.</div>}
				</div>
			</section>
		</div>
	);
}
