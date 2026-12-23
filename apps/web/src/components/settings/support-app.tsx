import { useEffect, useState } from 'react';
import { Heart, Copy, Check, HandCoins, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { pocketbaseClient as pb } from '@/lib/pocketbase-client';

const PIX_KEY = 'ac91b503-42ce-4646-a206-329cc13f3c9a';
const ADMIN_EMAIL = 'nickbritto4@gmail.com';

type AppSettings = { id: string; support_visible: boolean };

export function SupportApp() {
	const { user } = useAuth();
	const isAdmin = user?.email === ADMIN_EMAIL;

	const [open, setOpen] = useState(false);
	const [copied, setCopied] = useState(false);

	const [settings, setSettings] = useState<AppSettings | null>(null);
	const [loaded, setLoaded] = useState(false);
	const [toggling, setToggling] = useState(false);

	useEffect(() => {
		let active = true;
		pb.collection('app_settings')
			.getFullList<AppSettings>()
			.then((records) => {
				if (!active) return;
				setSettings(records[0] ?? null);
			})
			.catch(() => {
				if (!active) return;
				setSettings(null);
			})
			.finally(() => {
				if (active) setLoaded(true);
			});
		return () => {
			active = false;
		};
	}, []);

	async function toggleVisibility() {
		if (!settings || toggling) return;
		const next = !settings.support_visible;
		setToggling(true);
		try {
			const updated = await pb
				.collection('app_settings')
				.update<AppSettings>(settings.id, { support_visible: next });
			setSettings(updated);
		} catch {
			/* ignore — keep current state */
		} finally {
			setToggling(false);
		}
	}

	async function copyPix() {
		try {
			await navigator.clipboard.writeText(PIX_KEY);
		} catch {
			const el = document.createElement('textarea');
			el.value = PIX_KEY;
			el.style.position = 'fixed';
			el.style.opacity = '0';
			document.body.appendChild(el);
			el.select();
			try {
				document.execCommand('copy');
			} catch {
				/* noop */
			}
			document.body.removeChild(el);
		}
		setCopied(true);
		window.setTimeout(() => setCopied(false), 2500);
	}

	// While the global setting loads, render nothing to avoid a flash.
	if (!loaded) return null;

	// Hidden for everyone — but the admin still sees the toggle to re-enable it.
	const visible = settings ? settings.support_visible : true;
	if (!visible && !isAdmin) return null;

	return (
		<section className="panel support-panel">
			<div className="support-head">
				<span className="icon-box support-icon">
					<Heart size={20} />
				</span>
				<div>
					<span className="eyebrow">SEJA PARTE DESTA OBRA</span>
					<h2>Ajude a manter o app</h2>
				</div>
				{isAdmin && settings && (
					<button
						type="button"
						className="support-visibility-toggle"
						onClick={toggleVisibility}
						disabled={toggling}
						title={
							visible
								? 'Ocultar para todos os usuários'
								: 'Mostrar para todos os usuários'
						}
						aria-label={
							visible
								? 'Ocultar para todos os usuários'
								: 'Mostrar para todos os usuários'
						}
					>
						{visible ? <Eye size={16} /> : <EyeOff size={16} />}
						<span>{visible ? 'Visível' : 'Oculto'}</span>
					</button>
				)}
			</div>

			{!visible ? (
				<p className="support-hidden-note">
					A opção “Ajude a manter o app” está oculta para todos os usuários.
					Ative-a acima para exibi-la novamente.
				</p>
			) : (
				<>
					<p className="support-description">
						Toda contribuição faz a diferença para que a música continue tocando.
					</p>

					{!open ? (
						<button
							type="button"
							className="button primary support-toggle"
							onClick={() => setOpen(true)}
						>
							<HandCoins size={16} />
							Ajude a manter o app
						</button>
					) : (
						<div className="support-body">
							<div className="pix-card">
								<div className="pix-label">
									<Copy size={15} />
									Chave Pix
								</div>
								<code className="pix-key">{PIX_KEY}</code>
								<button
									type="button"
									className="button secondary pix-copy"
									onClick={copyPix}
								>
									{copied ? <Check size={16} /> : <Copy size={16} />}
									{copied ? 'Chave copiada!' : 'Copiar chave Pix'}
								</button>
							</div>
							<p className="support-message">
								todo fruto arrecadado é para manter o app no ar e para compra de
								instrumentos
							</p>
						</div>
					)}
				</>
			)}
		</section>
	);
}
