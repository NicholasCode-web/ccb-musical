import { useEffect, type RefObject } from 'react';
import { dateLabel } from '@/data/music';
import { highlightLabel, type InviteEventType } from '@/lib/invite-schedule';

export type InviteFormData = {
	type: InviteEventType;
	date: string;
	time: string;
	body: string;
	location: string;
	extra: string;
};

function wrapText(
	ctx: CanvasRenderingContext2D,
	text: string,
	maxWidth: number,
): string[] {
	const words = text.split(/\s+/).filter(Boolean);
	if (words.length === 0) return [];
	const lines: string[] = [];
	let line = '';
	for (const word of words) {
		const test = line ? `${line} ${word}` : word;
		if (ctx.measureText(test).width > maxWidth && line) {
			lines.push(line);
			line = word;
		} else {
			line = test;
		}
	}
	if (line) lines.push(line);
	return lines;
}

/** Desenha a arte do convite no canvas (template escuro). */
export function drawInvite(canvas: HTMLCanvasElement, form: InviteFormData) {
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	const W = canvas.width;
	const H = canvas.height;

	// Fundo com gradiente escuro
	const gradient = ctx.createLinearGradient(0, 0, 0, H);
	gradient.addColorStop(0, '#1d1611');
	gradient.addColorStop(1, '#2c211a');
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, W, H);

	// Pauta musical decorativa
	ctx.strokeStyle = 'rgba(201,168,106,0.10)';
	ctx.lineWidth = 2;
	for (let i = 0; i < 5; i++) {
		const y = H * 0.6 + i * 28;
		ctx.beginPath();
		ctx.moveTo(W * 0.08, y);
		ctx.lineTo(W * 0.92, y);
		ctx.stroke();
	}

	// Barra de destaque dourada
	ctx.fillStyle = '#c9a86a';
	ctx.fillRect(W / 2 - 70, H * 0.155, 140, 4);

	ctx.textAlign = 'center';

	// Cabeçalho institucional
	ctx.fillStyle = '#c9a86a';
	ctx.font = '600 30px Manrope, sans-serif';
	ctx.fillText('CONGREGAÇÃO CRISTÃ NO BRASIL', W / 2, H * 0.115);

	ctx.fillStyle = '#e8dcc8';
	ctx.font = '700 26px Manrope, sans-serif';
	ctx.fillText('COMUM LUZ DA ESPERANÇA', W / 2, H * 0.145);

	// Tipo do evento em destaque
	ctx.fillStyle = '#c9a86a';
	ctx.font = '800 92px Manrope, sans-serif';
	ctx.fillText(highlightLabel(form.type), W / 2, H * 0.265);

	// Dia da semana
	const weekday = dateLabel(form.date, { weekday: 'long' }).toUpperCase();
	ctx.fillStyle = '#f3ece1';
	ctx.font = '700 50px Manrope, sans-serif';
	ctx.fillText(weekday, W / 2, H * 0.375);

	// Data formatada
	const dateStr = dateLabel(form.date, { day: 'numeric', month: 'long' });
	ctx.fillStyle = '#d8c7a8';
	ctx.font = '500 40px Manrope, sans-serif';
	ctx.fillText(dateStr, W / 2, H * 0.435);

	// Horário
	ctx.fillStyle = '#ffffff';
	ctx.font = '700 62px Manrope, sans-serif';
	ctx.fillText(form.time || '19:30', W / 2, H * 0.525);

	// Texto do convite (corpo)
	ctx.fillStyle = '#e8dcc8';
	ctx.font = '400 32px Manrope, sans-serif';
	const body = form.body?.trim() || 'Vamos fazer música juntos!';
	const lines = wrapText(ctx, body, W * 0.8);
	let y = H * 0.74;
	for (const line of lines.slice(0, 6)) {
		ctx.fillText(line, W / 2, y);
		y += 46;
	}

	// Local
	if (form.location?.trim()) {
		ctx.fillStyle = '#9c846a';
		ctx.font = '500 26px Manrope, sans-serif';
		ctx.fillText(form.location, W / 2, H * 0.925);
	}

	// Informações adicionais
	if (form.extra?.trim()) {
		ctx.fillStyle = '#7a6a55';
		ctx.font = '400 22px Manrope, sans-serif';
		const extraLines = wrapText(ctx, form.extra, W * 0.8);
		let ey = H * 0.955;
		for (const line of extraLines.slice(0, 2)) {
			ctx.fillText(line, W / 2, ey);
			ey += 28;
		}
	}
}

export function InviteCanvas({
	form,
	canvasRef,
}: {
	form: InviteFormData;
	canvasRef: RefObject<HTMLCanvasElement | null>;
}) {
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		let cancelled = false;
		const run = () => {
			if (!cancelled) drawInvite(canvas, form);
		};
		run();
		if (typeof document !== 'undefined' && document.fonts?.ready) {
			document.fonts.ready.then(run);
		}
		return () => {
			cancelled = true;
		};
	}, [form, canvasRef]);

	return (
		<canvas
			ref={canvasRef}
			width={1080}
			height={1350}
			className="invite-canvas"
			aria-label="Pré-visualização da arte do convite"
		/>
	);
}
