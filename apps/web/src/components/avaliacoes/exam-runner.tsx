import { useEffect, useState } from 'react';
import pb from '@/lib/pocketbase-client';
import { X, Check, AlertCircle, Trophy, Lock, RotateCcw } from 'lucide-react';

type ExamQuestion = { id: string; question: string; image: string | null; options: string[] };
type StartResponse = { questions: ExamQuestion[]; attemptNumber: number; attemptsUsed: number };
type SubmitResponse = {
	score: number;
	correct: number;
	total: number;
	passed: boolean;
	attemptsUsed: number;
	blocked: boolean;
};

export function ExamRunner({ phase, onClose, onDone }: { phase: number; onClose: () => void; onDone: () => void }) {
	const [questions, setQuestions] = useState<ExamQuestion[]>([]);
	const [answers, setAnswers] = useState<Record<string, number>>({});
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [result, setResult] = useState<SubmitResponse | null>(null);
	const [submitting, setSubmitting] = useState(false);

	useEffect(() => {
		const token = pb.authStore.token;
		fetch('/api/exam/start', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ phase, token }),
		})
			.then(async (r) => {
				if (!r.ok) {
					const e = await r.json().catch(() => ({}));
					throw new Error(e.error || 'Não foi possível iniciar a prova.');
				}
				return r.json();
			})
			.then((data: StartResponse) => {
				setQuestions(data.questions);
				setLoading(false);
			})
			.catch((e) => {
				setError(e.message);
				setLoading(false);
			});
	}, [phase]);

	function submit() {
		setSubmitting(true);
		setError('');
		const token = pb.authStore.token;
		const answerList = questions.map((q) => ({ questionId: q.id, selectedIndex: answers[q.id] ?? -1 }));
		fetch('/api/exam/submit', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ phase, token, answers: answerList }),
		})
			.then(async (r) => {
				if (!r.ok) {
					const e = await r.json().catch(() => ({}));
					throw new Error(e.error || 'Não foi possível enviar a prova.');
				}
				return r.json();
			})
			.then((data: SubmitResponse) => {
				setResult(data);
				setSubmitting(false);
			})
			.catch((e) => {
				setError(e.message);
				setSubmitting(false);
			});
	}

	const answeredCount = Object.values(answers).filter((v) => v >= 0).length;

	return (
		<div className="exam-overlay" role="dialog" aria-modal="true">
			<div className="exam-modal">
				<header className="exam-head">
					<div>
						<span className="eyebrow">PROVA DE FASE</span>
						<h2>Fase {phase}</h2>
					</div>
					<button className="icon-action" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
				</header>

				{loading && <div className="empty">Sorteando questões…</div>}
				{error && !loading && (
					<div className="exam-error-box"><AlertCircle size={18} /><p>{error}</p></div>
				)}

				{!loading && !error && !result && (
					<>
						<p className="exam-hint">Foram sorteadas {questions.length} questões. Cada questão vale 10%. Nota mínima para aprovação: <strong>70%</strong>.</p>
						<div className="exam-questions">
							{questions.map((q, qi) => (
								<div key={q.id} className="exam-question">
									<strong className="exam-q-num">Questão {qi + 1}</strong>
									<p className="exam-q-text">{q.question}</p>
									{q.image && <img src={q.image} alt="Referência" className="exam-q-image" />}
									<div className="exam-options">
										{q.options.map((opt, oi) => (
											<label key={oi} className={`exam-option ${answers[q.id] === oi ? 'selected' : ''}`}>
												<input
													type="radio"
													name={`q-${q.id}`}
													checked={answers[q.id] === oi}
													onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
												/>
												<span>{opt}</span>
											</label>
										))}
									</div>
								</div>
							))}
						</div>
						<footer className="exam-footer">
							<span>{answeredCount} de {questions.length} respondidas</span>
							<button className="button primary" disabled={submitting || answeredCount < questions.length} onClick={submit}>
								<Check size={15} />{submitting ? 'Enviando…' : 'Enviar prova'}
							</button>
						</footer>
					</>
				)}

				{result && (
					<div className="exam-result">
						<div className={`exam-result-icon ${result.passed ? 'pass' : 'fail'}`}>
							{result.passed ? <Trophy size={40} /> : result.blocked ? <Lock size={40} /> : <RotateCcw size={40} />}
						</div>
						<strong className="exam-result-score">{result.score}%</strong>
						<p className="exam-result-detail">{result.correct} de {result.total} questões corretas</p>
						{result.passed ? (
							<p className="exam-result-msg pass">Parabéns! Você foi aprovado na Fase {phase}.</p>
						) : result.blocked ? (
							<p className="exam-result-msg fail">Você reprovou nas 2 tentativas. A prova está bloqueada. Aguarde a liberação do instrutor.</p>
						) : (
							<p className="exam-result-msg fail">Você reprovou (tentativa {result.attemptsUsed} de 2). Tente novamente — esta é sua última chance.</p>
						)}
						<button className="button primary" onClick={() => { onDone(); onClose(); }}>Concluir</button>
					</div>
				)}
			</div>
		</div>
	);
}
