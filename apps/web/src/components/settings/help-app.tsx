import { MessageCircle } from 'lucide-react';

const WHATSAPP_NUMBER = '5511969196317';
const WHATSAPP_MESSAGE = 'Paz de Deus!, preciso de ajuda com o APP';

export function HelpApp() {
	const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

	return (
		<section className="panel help-panel">
			<div className="help-head">
				<span className="icon-box help-icon">
					<MessageCircle size={20} />
				</span>
				<div>
					<span className="eyebrow">SUPORTE RÁPIDO</span>
					<h2>Precisa de ajuda?</h2>
				</div>
			</div>
			<p className="help-description">
				Encontrou alguma dificuldade ou tem alguma dúvida? Fale conosco agora pelo WhatsApp.
			</p>
			<a
				className="button primary help-whatsapp"
				href={href}
				target="_blank"
				rel="noreferrer"
			>
				<MessageCircle size={16} />
				Falar no WhatsApp
			</a>
		</section>
	);
}
