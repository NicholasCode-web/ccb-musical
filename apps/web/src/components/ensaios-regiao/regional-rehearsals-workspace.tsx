import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { roleLevel, COMUNS } from '@/lib/comuns';
import { userField, userId } from '@/lib/user-fields';
import pb from '@/lib/pocketbase-client';
import { PageHeading } from '@/components/page-heading';
import {
	buildMonthGrid,
	formatRule,
	formatTime,
	MONTH_LABELS,
	ORDINAL_LABELS,
	WEEKDAY_FULL,
	WEEKDAY_SHORT,
	nthWeekdayOfMonth,
	type Ordinal,
	type RegionalRehearsal,
	type Weekday,
} from '@/lib/rehearsal-dates';
import { CalendarDays, Plus, ChevronLeft, ChevronRight, MapPin, Clock, Loader2, Church, Pencil, Trash2 } from 'lucide-react';

const ORDINAL_OPTIONS: Ordinal[] = ['1', '2', '3', '4', 'last'];

export function RegionalRehearsalsWorkspace() {
	const { user } = useAuth();
	const role = userField(user, 'role') || 'aluno';
	const level = roleLevel(role);
	const canManage = level >= 2;

	const [rehearsals, setRehearsals] = useState<RegionalRehearsal[]>([]);
	const [loading, setLoading] = useState(true);
	const [cursor, setCursor] = useState(() => {
		const d = new Date();
		return { year: d.getFullYear(), month: d.getMonth() };
	});
	const [selectedDay, setSelectedDay] = useState<string>('');
	const [editorOpen, setEditorOpen] = useState(false);
	const [editing, setEditing] = useState<RegionalRehearsal | null>(null);
	const [notice, setNotice] = useState('');

	useEffect(() => {
		pb.collection('regional_rehearsals')
			.getFullList<RegionalRehearsal>({ sort: 'comum' })
			.then((r) => setRehearsals(r as unknown as RegionalRehearsal[]))
			.catch(() => setRehearsals([]))
			.finally(() => setLoading(false));
	}, []);

	const weeks = useMemo(
		() => buildMonthGrid(cursor.year, cursor.month, rehearsals),
		[cursor, rehearsals],
	);

	const selectedRehearsals = useMemo(() => {
		if (!selectedDay) return [];
		const d = new Date(selectedDay + 'T12:00:00Z');
		if (d.getUTCMonth() !== cursor.month || d.getUTCFullYear() !== cursor.year) return [];
		return rehearsals.filter((r) => {
			if (r.specific_date) return r.specific_date === selectedDay;
			return nthWeekdayOfMonth(cursor.year, cursor.month, r.ordinal, Number(r.weekday)) === selectedDay;
		});
	}, [selectedDay, rehearsals, cursor]);

	function shiftMonth(delta: number) {
		setCursor((c) => {
			let m = c.month + delta;
			let y = c.year;
			if (m < 0) { m = 11; y--; }
			if (m > 11) { m = 0; y++; }
			return { year: y, month: m };
		});
		setSelectedDay('');
	}

	useEffect(() => {
		if (!notice) return;
		const t = setTimeout(() => setNotice(''), 3500);
		return () => clearTimeout(t);
	}, [notice]);

	async function deleteRehearsal(r: RegionalRehearsal) {
		if (!confirm(`Remover o ensaio de "${r.comum}"?`)) return;
		try {
			await pb.collection('regional_rehearsals').delete(r.id);
			setRehearsals((prev) => prev.filter((x) => x.id !== r.id));
			setNotice('Ensaio removido.');
		} catch {
			setNotice('Não foi possível remover.');
		}
	}

	if (loading) return <div className="empty">Carregando ensaios da região…</div>;

	const comunsWithRehearsal = new Set(rehearsals.map((r) => r.comum));
	const comunsWithout = COMUNS.filter((c) => !comunsWithRehearsal.has(c));

	return (
		<>
			<PageHeading
				eyebrow="CALENDÁRIO REGIONAL"
				title="Ensaios da Região"
				description="Calendário mensal dos ensaios e dias fixos de cada comum da região."
				action={
					canManage ? (
						<button className="button primary" onClick={() => { setEditing(null); setEditorOpen(true); }}>
							<Plus size={15} />Adicionar / Definir Ensaio
						</button>
					) : undefined
				}
			/>

			{notice && <div className="freq-notice"><CalendarDays size={15} />{notice}</div>}

			{/* 1. Calendar */}
			<section className="panel rr-calendar-panel">
				<div className="rr-cal-head">
					<button className="rr-nav" onClick={() => shiftMonth(-1)} aria-label="Mês anterior"><ChevronLeft size={18} /></button>
					<h2>{MONTH_LABELS[cursor.month]} <span>{cursor.year}</span></h2>
					<button className="rr-nav" onClick={() => shiftMonth(1)} aria-label="Próximo mês"><ChevronRight size={18} /></button>
				</div>
				<div className="rr-cal-grid">
					{WEEKDAY_SHORT.map((w) => (
						<div key={w} className="rr-cal-dow">{w}</div>
					))}
					{weeks.flat().map((d) => (
						<button
							key={d.iso}
							className={`rr-cal-day ${d.inMonth ? '' : 'outside'} ${d.isToday ? 'today' : ''} ${selectedDay === d.iso ? 'selected' : ''} ${d.rehearsals.length ? 'has-event' : ''}`}
							onClick={() => setSelectedDay(d.iso)}
						>
							<span className="rr-day-num">{d.day}</span>
							{d.rehearsals.length > 0 && <span className="rr-dot" />}
						</button>
					))}
				</div>
			</section>

			{/* Selected day detail */}
			{selectedDay && (
				<section className="panel rr-day-panel">
					<div className="section-title">
						<div>
							<span className="eyebrow">IGREJAS COM ENSAIO NESTE DIA</span>
							<h2>{formatDayLabel(selectedDay)}</h2>
						</div>
					</div>
					{selectedRehearsals.length === 0 ? (
						<div className="empty">Nenhum ensaio agendado para este dia.</div>
					) : (
						<div className="rr-day-list">
							{selectedRehearsals.map((r) => (
								<div className="rr-day-row" key={r.id}>
									<span className="icon-box"><Church size={16} /></span>
									<div className="rr-day-info">
										<strong>{r.comum}</strong>
										<span><Clock size={12} /> {formatTime(r.time)}</span>
									</div>
									<span className="badge">{formatRule(r)}</span>
								</div>
							))}
						</div>
					)}
				</section>
			)}

			{/* 2. General list */}
			<section className="panel rr-list-panel">
				<div className="section-title">
					<div>
						<span className="eyebrow">COMUNS E DIAS DE ENSAIO</span>
						<h2>Lista geral</h2>
					</div>
				</div>
				{rehearsals.length === 0 ? (
					<div className="empty">Nenhuma comum com ensaio cadastrado ainda.</div>
				) : (
					<div className="rr-list">
						{rehearsals.map((r) => (
							<div className="rr-list-row" key={r.id}>
								<span className="icon-box"><MapPin size={16} /></span>
								<div className="rr-list-info">
									<strong>{r.comum}</strong>
									<span>{formatRule(r)}</span>
								</div>
								{canManage && (
									<div className="rr-list-actions">
										<button className="icon-action edit" aria-label="Editar" onClick={() => { setEditing(r); setEditorOpen(true); }}><Pencil size={15} /></button>
										<button className="icon-action" aria-label="Excluir" onClick={() => deleteRehearsal(r)}><Trash2 size={15} /></button>
									</div>
								)}
							</div>
						))}
					</div>
				)}
				{canManage && comunsWithout.length > 0 && (
					<div className="rr-missing">
						<span className="eyebrow">COMUNS SEM ENSAIO DEFINIDO</span>
						<div className="rr-missing-chips">
							{comunsWithout.map((c) => (
								<button
									key={c}
									className="rr-chip"
									onClick={() => { setEditing({ id: '', comum: c, ordinal: '1', weekday: '5', time: '19:30' } as RegionalRehearsal); setEditorOpen(true); }}
								>
									<Plus size={12} />{c}
								</button>
							))}
						</div>
					</div>
				)}
			</section>

			{editorOpen && (
				<RehearsalEditor
					editing={editing}
					usedComuns={rehearsals.filter((r) => !editing || r.id !== editing.id).map((r) => r.comum)}
					ownerId={userId(user)}
					onClose={() => setEditorOpen(false)}
					onSaved={(rec, isNew) => {
						setRehearsals((prev) => {
							if (isNew) return [...prev, rec].sort((a, b) => a.comum.localeCompare(b.comum));
							return prev.map((r) => (r.id === rec.id ? rec : r)).sort((a, b) => a.comum.localeCompare(b.comum));
						});
						setEditorOpen(false);
						setNotice(isNew ? 'Ensaio cadastrado.' : 'Ensaio atualizado.');
					}}
				/>
			)}
		</>
	);
}

function formatDayLabel(iso: string): string {
	return new Intl.DateTimeFormat('pt-BR', {
		day: '2-digit',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC',
	}).format(new Date(iso + 'T12:00:00Z'));
}

function RehearsalEditor({
	editing,
	usedComuns,
	ownerId,
	onClose,
	onSaved,
}: {
	editing: RegionalRehearsal | null;
	usedComuns: string[];
	ownerId: string;
	onClose: () => void;
	onSaved: (rec: RegionalRehearsal, isNew: boolean) => void;
}) {
	const isNew = !editing || !editing.id;
	const [comum, setComum] = useState(editing?.comum || '');
	const [customComum, setCustomComum] = useState('');
	const [ordinal, setOrdinal] = useState<Ordinal>(editing?.ordinal || '1');
	const [weekday, setWeekday] = useState<Weekday>(editing?.weekday || '5');
	const [time, setTime] = useState(editing?.time || '19:30');
	const [specificDate, setSpecificDate] = useState(editing?.specific_date || '');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');

	const availableComuns = COMUNS.filter((c) => !usedComuns.includes(c));

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		setError('');
		const finalComum = comum === '__custom' ? customComum.trim() : comum;
		if (!finalComum) return setError('Selecione ou informe a comum.');
		if (!specificDate && !time.trim()) return setError('Informe o horário.');
		setBusy(true);
		try {
			const payload: Record<string, unknown> = {
				comum: finalComum,
				ordinal,
				weekday,
				time: time.trim(),
				specific_date: specificDate || null,
				owner: ownerId,
			};
			let rec: RegionalRehearsal;
			if (editing?.id) {
				rec = await pb.collection('regional_rehearsals').update<RegionalRehearsal>(editing.id, payload);
			} else {
				rec = await pb.collection('regional_rehearsals').create<RegionalRehearsal>(payload);
			}
			onSaved(rec, Boolean(isNew));
		} catch {
			setError('Não foi possível salvar. Verifique os dados.');
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="modal-backdrop" onClick={onClose}>
			<div className="edit-dialog mat-dialog" onClick={(e) => e.stopPropagation()}>
				<div className="edit-dialog-head">
					<div>
						<h2>{isNew ? 'Adicionar ensaio' : 'Editar ensaio'}</h2>
						<p>Defina a comum e a regra de recorrência do ensaio.</p>
					</div>
					<button className="mobile-close" onClick={onClose} aria-label="Fechar">×</button>
				</div>
				<form className="edit-form" onSubmit={submit}>
					<label>
						<span>Comum</span>
						<select value={comum} onChange={(e) => setComum(e.target.value)}>
							<option value="">Selecione…</option>
							{availableComuns.map((c) => (
								<option key={c} value={c}>{c}</option>
							))}
							{editing && !availableComuns.includes(editing.comum) && (
								<option value={editing.comum}>{editing.comum}</option>
							)}
							<option value="__custom">Outra / personalizada…</option>
						</select>
					</label>
					{comum === '__custom' && (
						<label>
							<span>Nome da comum</span>
							<input value={customComum} onChange={(e) => setCustomComum(e.target.value)} placeholder="Ex: Comum Central" />
						</label>
					)}

					<label className="rr-check-row">
						<input type="checkbox" checked={Boolean(specificDate)} onChange={(e) => setSpecificDate(e.target.checked ? todayLocal() : '')} />
						<span>Data específica (avulsa)</span>
					</label>

					{specificDate ? (
						<label>
							<span>Data do ensaio</span>
							<input type="date" value={specificDate} onChange={(e) => setSpecificDate(e.target.value)} />
						</label>
					) : (
						<>
							<div className="form-grid two">
								<label>
									<span>Ocorrência</span>
									<select value={ordinal} onChange={(e) => setOrdinal(e.target.value as Ordinal)}>
										{ORDINAL_OPTIONS.map((o) => (
											<option key={o} value={o}>{ORDINAL_LABELS[o]}</option>
										))}
									</select>
								</label>
								<label>
									<span>Dia da semana</span>
									<select value={weekday} onChange={(e) => setWeekday(e.target.value as Weekday)}>
										{WEEKDAY_FULL.map((w, i) => (
											<option key={i} value={String(i)}>{w}</option>
										))}
									</select>
								</label>
							</div>
							<label>
								<span>Horário</span>
								<input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
							</label>
							<p className="help-text">
								Regra atual: <strong>{formatRule({ ordinal, weekday, time, specific_date: specificDate || undefined })}</strong>
							</p>
						</>
					)}

					{error && <p className="error">{error}</p>}
					<div className="edit-footer">
						<span />
						<button type="button" className="button secondary" onClick={onClose}>Cancelar</button>
						<button type="submit" className="button primary" disabled={busy}>
							{busy ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
							{isNew ? 'Cadastrar' : 'Salvar'}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}

function todayLocal(): string {
	const d = new Date();
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}
