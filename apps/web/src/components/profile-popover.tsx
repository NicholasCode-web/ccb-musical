import { useEffect, useRef, useState } from 'react';
import { X, Palette, LogOut, Mail, Phone, Music2, MapPin, IdCard, Camera, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { userField } from '@/lib/user-fields';
import { ROLE_LABEL } from '@/lib/comuns';
import { THEMES, saveThemeToUser, syncThemeFromUser, type ThemeId } from '@/lib/themes';
import pb from '@/lib/pocketbase-client';
import { useNavigate } from 'react-router';

export function ProfilePopover() {
	const { user, logout } = useAuth();
	const navigate = useNavigate();
	const [open, setOpen] = useState(false);
	const [theme, setThemeState] = useState<ThemeId>('marrom');
	const [uploading, setUploading] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const firstName = userField(user, 'firstName') || userField(user, 'name') || 'Responsável';
	const lastName = userField(user, 'lastName');
	const fullName = [firstName, lastName].filter(Boolean).join(' ') || firstName;
	const role = userField(user, 'role') || 'aluno';
	const email = userField(user, 'email');
	const phone = userField(user, 'phone');
	const instrument = userField(user, 'instrument');
	const comum = userField(user, 'comum');
	const cpf = userField(user, 'cpf');
	const avatarFile = userField(user, 'avatar');
	const initials = firstName.slice(0, 2).toUpperCase();

	const avatarUrl = avatarFile && user ? pb.files.getUrl(user, avatarFile) : '';

	useEffect(() => {
		// Apply the user's own saved palette (from their account, falling back
		// to the local cache). Only this user's device is affected.
		const id = syncThemeFromUser(user);
		setThemeState(id);
	}, [user]);

	useEffect(() => {
		if (!open) return;
		function onClick(e: MouseEvent) {
			if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
		}
		function onKey(e: KeyboardEvent) {
			if (e.key === 'Escape') setOpen(false);
		}
		document.addEventListener('mousedown', onClick);
		document.addEventListener('keydown', onKey);
		return () => {
			document.removeEventListener('mousedown', onClick);
			document.removeEventListener('keydown', onKey);
		};
	}, [open]);

	function chooseTheme(id: ThemeId) {
		setThemeState(id);
		// Persist on the signed-in user's own record (per-account) + local cache.
		void saveThemeToUser(id);
	}

	function handleLogout() {
		setOpen(false);
		logout();
		navigate('/login');
	}

	async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
		const file = e.target.files?.[0];
		// Reset so selecting the same file again still fires onChange.
		e.target.value = '';
		if (!file || !pb.authStore.record) return;
		setUploading(true);
		try {
			const fd = new FormData();
			fd.append('avatar', file);
			const updated = await pb.collection('users').update(pb.authStore.record.id, fd);
			// Refresh the in-memory auth record so the new photo shows immediately
			// and persists across remounts.
			pb.authStore.save(pb.authStore.token, updated);
		} catch {
			/* ignore — photo stays as-is */
		} finally {
			setUploading(false);
		}
	}

	return (
		<div className="profile-popover-wrap" ref={ref}>
			<button
				type="button"
				className={`top-avatar ${open ? 'active' : ''}`}
				aria-label="Abrir perfil e ajustes"
				aria-expanded={open}
				onClick={() => setOpen((v) => !v)}
			>
				{avatarUrl ? <img src={avatarUrl} alt={fullName} /> : initials}
			</button>

			{open && (
				<div className="profile-popover" role="dialog" aria-label="Perfil e paleta de cores">
					<button className="pp-close" aria-label="Fechar" onClick={() => setOpen(false)}>
						<X size={16} />
					</button>

					<div className="pp-head">
						<button
							type="button"
							className="pp-photo"
							aria-label="Alterar foto de perfil"
							disabled={uploading}
							onClick={() => fileInputRef.current?.click()}
						>
							{avatarUrl ? <img src={avatarUrl} alt={fullName} /> : initials}
							<span className="pp-photo-cam" aria-hidden="true">
								{uploading ? <Loader2 size={13} className="spin" /> : <Camera size={13} />}
							</span>
						</button>
						<input
							ref={fileInputRef}
							type="file"
							accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
							className="pp-file-input"
							onChange={handlePhotoChange}
						/>
						<div className="pp-head-info">
							<strong>{fullName}</strong>
							<span>{ROLE_LABEL[role] || 'Aluno'}</span>
						</div>
					</div>

					<ul className="pp-info">
						{email && (
							<li>
								<Mail size={14} />
								<span>{email}</span>
							</li>
						)}
						{phone && (
							<li>
								<Phone size={14} />
								<span>{phone}</span>
							</li>
						)}
						{instrument && (
							<li>
								<Music2 size={14} />
								<span>{instrument}</span>
							</li>
						)}
						{comum && (
							<li>
								<MapPin size={14} />
								<span>{comum}</span>
							</li>
						)}
						{cpf && (
							<li>
								<IdCard size={14} />
								<span>{cpf}</span>
							</li>
						)}
					</ul>

					<div className="pp-divider" />

					<div className="pp-theme">
						<div className="pp-theme-head">
							<Palette size={14} />
							<span>Paleta de cores</span>
						</div>
						<div className="pp-swatches">
							{THEMES.map((t) => (
								<button
									key={t.id}
									type="button"
									className={`pp-swatch ${theme === t.id ? 'selected' : ''}`}
									style={{ background: t.swatch }}
									onClick={() => chooseTheme(t.id)}
									aria-label={t.label}
									title={t.label}
								>
									{theme === t.id ? <span className="pp-check" /> : null}
								</button>
							))}
						</div>
						<span className="pp-theme-label">
							{THEMES.find((t) => t.id === theme)?.label || 'Marrom'}
						</span>
					</div>

					<button className="pp-logout" onClick={handleLogout}>
						<LogOut size={15} />
						Sair da conta
					</button>
				</div>
			)}
		</div>
	);
}
