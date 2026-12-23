import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { Route } from './+types/login';
import { seo } from '@/lib/seo';
import { useAuth } from '@/hooks/use-auth';
import { Mail, LockKeyhole, ArrowRight, AlertCircle } from 'lucide-react';

export function meta({ matches, location }: Route.MetaArgs) {
	return seo({ matches, location }, {
		title: 'Acessar | CCB São José do Rio Preto',
		description: 'Portal de gestão musical da CCB São José do Rio Preto. Acesse sua conta.',
	});
}

export default function LoginPage() {
	const { login } = useAuth();
	const navigate = useNavigate();
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError('');
		setBusy(true);
		try {
			await login(email.trim(), password);
			navigate('/');
		} catch {
			setError('E-mail ou senha inválidos. Verifique seus dados.');
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="auth-page">
			<div className="auth-ambient" aria-hidden="true">
				<span className="auth-glow" />
				<span className="auth-glow alt" />
			</div>

			<div className="auth-frame">
				<div className="auth-frame-inner">
					<div className="login-frame" aria-hidden="true">
						<img
							src="/login-frame.svg"
							alt=""
							className="login-frame-art"
						/>
					</div>

					<h1>Acessar</h1>
					<p className="auth-sub">Entre com sua conta para gerenciar a música da sua comum.</p>

					<form className="auth-form" onSubmit={handleSubmit}>
						<label>
							<span>E-mail</span>
							<div className="auth-input">
								<Mail size={16} />
								<input
									type="email"
									required
									autoComplete="email"
									placeholder="seu@email.com"
									value={email}
									onChange={(e) => setEmail(e.target.value)}
								/>
							</div>
						</label>

						<label>
							<span>Senha</span>
							<div className="auth-input">
								<LockKeyhole size={16} />
								<input
									type="password"
									required
									autoComplete="current-password"
									placeholder="Sua senha"
									value={password}
									onChange={(e) => setPassword(e.target.value)}
								/>
							</div>
						</label>

						{error && (
							<p className="auth-error"><AlertCircle size={14} />{error}</p>
						)}

						<button className="auth-submit" disabled={busy}>
							{busy ? 'Entrando…' : 'Acessar'}
							<ArrowRight size={16} />
						</button>
					</form>

					<p className="auth-foot">
						Não tem conta?{' '}
						<Link to="/cadastro">Criar novo cadastro</Link>
					</p>
				</div>
			</div>

			<p className="auth-note">A senha é gerada automaticamente a partir do seu CPF no ato do cadastro.</p>
		</div>
	);
}
