import { useMemo, useRef, useState } from 'react';
import { Share2, Download, Clock3, MapPin, CalendarDays, Music2, ChevronRight } from 'lucide-react';
import { PageHeading } from '@/components/page-heading';
import { generateSchedule, type InviteEvent } from '@/lib/invite-schedule';
import { dateLabel } from '@/data/music';
import { InviteCanvas, type InviteFormData } from './invite-canvas';

const DEFAULT_LOCATION = 'Comum Luz da Esperança';
const DEFAULT_BODY =
	'Vamos nos reunir para crescer em harmonia. Sua presença faz toda a diferença.';

export function InviteWorkspace() {
	const events = useMemo(
		() => generateSchedule(new Date(), 24, DEFAULT_LOCATION),
		[],
	);
	const [selectedId, setSelectedId] = useState(events[0]?.id ?? '');
	const selected = events.find((e) => e.id === selectedId) ?? events[0];
	const canvasRef = useRef<HTMLCanvasElement | null>(null);

	const [form, setForm] = useState<InviteFormData>({
		type: selected?.type ?? 'Aula Prática',
		date: selected?.date ?? '',
		time: selected?.time ?? '19:30',
		body: DEFAULT_BODY,
		location: DEFAULT_LOCATION,
		extra: '',
	});

	function selectEvent(ev: InviteEvent) {
		setSelectedId(ev.id);
		setForm((f) => ({
			...f,
			type: ev.type,
			date: ev.date,
			time: ev.time,
			location: ev.location || DEFAULT_LOCATION,
		}));
	}

	function patch(p: Partial<InviteFormData>) {
		setForm((f) => ({ ...f, ...p }));
	}

	function handleDownload() {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const url = canvas.toDataURL('image/png');
		const a = document.createElement('a');
		a.href = url;
		a.download = `convite-${form.date || 'encontro'}.png`;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
	}

	async function handleShare() {
		const canvas = canvasRef.current;
		const text = `${form.type}\n${dateLabel(form.date, { weekday: 'long', day: 'numeric', month: 'long' })} às ${form.time}\n${form.location}\n${form.body}`;

		if (canvas && typeof navigator !== 'undefined' && navigator.share) {
			try {
				const blob = await new Promise<Blob | null>((res) =>
					canvas.toBlob(res, 'image/png'),
				);
				if (blob && navigator.canShare?.({ files: [new File([], 'x')] })) {
					const file = new File([blob], 'convite.png', { type: 'image/png' });
					if (navigator.canShare({ files: [file] })) {
						await navigator.share({ files: [file], text });
						return;
					}
				}
				await navigator.share({ text });
				return;
			} catch {
				/* cai para o fallback do WhatsApp */
			}
		}

		const wa = `https://wa.me/?text=${encodeURIComponent(text)}`;
		window.open(wa, '_blank', 'noopener,noreferrer');
	}

	return (
		<>
			<PageHeading
				eyebrow="COMUNICADO DA COMUM"
				title="Convites"
				description="Gere artes de convite para os próximos encontros e compartilhe com seus alunos."
			/>
			<div className="invite-grid">
				<section className="invite-list-panel panel">
					<div className="section-title">
						<div>
							<span className="eyebrow">PRÓXIMOS ENCONTROS</span>
							<h2>Agenda automática</h2>
						</div>
					</div>
					<p className="invite-hint">
						Aulas às terças e sábados, ensaios do GEM na última terça e ensaios
						musicais na última sexta do mês.
					</p>
					<div className="invite-list">
						{events.map((ev) => (
							<button
								key={ev.id}
								type="button"
								className={`invite-row ${ev.id === selectedId ? 'selected' : ''}`}
								onClick={() => selectEvent(ev)}
							>
								<span className="calendar-tile">
									<small>{dateLabel(ev.date, { month: 'short' }).replace('.', '')}</small>
									<strong>{dateLabel(ev.date, { day: '2-digit' })}</strong>
								</span>
								<span className="invite-info">
									<strong>
										{ev.type}
										<span className={`meeting-tag ${ev.tag}`}>{ev.tag === 'aula' ? 'AULA' : 'ENSAIO'}</span>
									</strong>
									<span>{dateLabel(ev.date, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
									<span className="invite-row-time">
										<Clock3 size={13} /> {ev.time}
									</span>
								</span>
								<ChevronRight size={16} />
							</button>
						))}
					</div>
				</section>

				<section className="invite-editor panel">
					<div className="invite-preview">
						<InviteCanvas form={form} canvasRef={canvasRef} />
					</div>

					<form
						className="invite-form"
						onSubmit={(e) => {
							e.preventDefault();
							handleDownload();
						}}
					>
						<div className="section-title">
							<div>
								<span className="eyebrow">EDITAR CONVITE</span>
								<h2>{form.type}</h2>
							</div>
							<span className="invite-date-pill">
								<CalendarDays size={14} />
								{dateLabel(form.date, { weekday: 'short', day: '2-digit', month: 'short' })}
							</span>
						</div>

						<div className="form-grid">
							<label>
								Data
								<input
									type="date"
									value={form.date}
									onChange={(e) => patch({ date: e.target.value })}
								/>
							</label>
							<label>
								Hora
								<input
									type="time"
									value={form.time}
									onChange={(e) => patch({ time: e.target.value })}
								/>
							</label>
						</div>

						<label>
							Convite
							<textarea
								rows={3}
								value={form.body}
								placeholder="Texto do corpo do convite"
								onChange={(e) => patch({ body: e.target.value })}
							/>
						</label>

						<label>
							<span className="label-with-icon">
								<MapPin size={14} /> Local
							</span>
							<input
								value={form.location}
								placeholder="Local do encontro"
								onChange={(e) => patch({ location: e.target.value })}
							/>
						</label>

						<label>
							Informações adicionais
							<input
								value={form.extra}
								placeholder="Ex.: tragam seus instrumentos"
								onChange={(e) => patch({ extra: e.target.value })}
							/>
						</label>

						<div className="invite-actions">
							<button type="button" className="button secondary" onClick={handleShare}>
								<Share2 size={17} /> Compartilhar
							</button>
							<button type="submit" className="button primary">
								<Download size={17} /> Baixar imagem
							</button>
						</div>
						<p className="invite-foot-note">
							<Music2 size={14} /> A arte é gerada automaticamente e atualizada em tempo real.
						</p>
					</form>
				</section>
			</div>
		</>
	);
}
