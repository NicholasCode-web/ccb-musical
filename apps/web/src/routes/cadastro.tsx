import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { Route } from './+types/cadastro';
import { seo } from '@/lib/seo';
import { useAuth } from '@/hooks/use-auth';
import { COMUNS, ROLES, maskCpf, maskPhone, cpfDigits } from '@/lib/comuns';
import { Music2, Camera, ArrowLeft, ArrowRight, AlertCircle, Plus, CheckCircle2 } from 'lucide-react';
import pb from '@/lib/pocketbase-client';

export function meta({ matches, location }: Route.MetaArgs) {
	return seo({ matches, location }, {
		title: 'Cadastro | CCB São José do Rio Preto',
		description: 'Crie sua conta no portal de gestão musical da CCB São José do Rio Preto.',
	});
}

type FieldError = { code?: string; message?: string };

/**
 * Turns a PocketBase validation error into a friendly, field-specific message
 * without ever exposing raw values (CPF, password, etc.).
 */
function describeError(err: unknown): string {
	const e = err as {
		status?: number;
		response?: { message?: string; data?: Record<string, FieldError> };
	};
	const data = e.response?.data;
	if (data && typeof data === 'object') {
		const fields = Object.keys(data);
		for (const field of fields) {
			const code = data[field]?.code || '';
			const message = data[field]?.message || '';
			if (field === 'email' && (code === 'validation_not_unique' || /unique|already/i.test(message))) {
				return 'Este e-mail já está em uso. Tente acessar sua conta ou use outro e-mail.';
			}
			if (field === 'cpf' && (code === 'validation_not_unique' || /unique|already/i.test(message))) {
				return 'Este CPF já está cadastrado.';
			}
			if (field === 'password') {
				return 'A senha gerada a partir do CPF não atende aos requisitos. Verifique se o CPF tem 11 dígitos.';
			}
			if (code === 'validation_required' || /required/i.test(message)) {
				return `Preencha o campo obrigatório: ${fieldLabel(field)}.`;
			}
		}
		const first = fields[0];
		if (first && data[first]?.message) {
			return `Verifique o campo ${fieldLabel(first)}: ${data[first].message}`;
		}
	}
	if (e.status === 0 || /network|fetch/i.test(String((err as Error)?.message || ''))) {
		return 'Sem conexão com o servidor. Verifique sua internet e tente novamente.';
	}
	return 'Não foi possível concluir o cadastro. Verifique os dados e tente novamente.';
}

function fieldLabel(field: string): string {
	const labels: Record<string, string> = {
		email: 'e-mail',
		password: 'senha',
		firstName: 'nome',
		lastName: 'sobrenome',
		cpf: 'CPF',
		phone: 'telefone',
		comum: 'comum',
		role: 'cargo',
		instrument: 'instrumento',
		age: 'idade',
	};
	return labels[field] || field;
}

export default function CadastroPage() {
	const { login } = useAuth();
	const navigate = useNavigate();
	const fileRef = useRef<HTMLInputElement>(null);

	const [photo, setPhoto] = useState('');
	const [firstName, setFirstName] = useState('');
	const [lastName, setLastName] = useState('');
	const [birthDate, setBirthDate] = useState('');
	const [cpf, setCpf] = useState('');
	const [phone, setPhone] = useState('');
	const [email, setEmail] = useState('');
	const [instrument, setInstrument] = useState('');
	const [role, setRole] = useState('aluno');
	const [official, setOfficial] = useState(false);
	const [comum, setComum] = useState('');
	const [customComum, setCustomComum] = useState(false);
	const [error, setError] = useState('');
	const [success, setSuccess] = useState('');
	const [busy, setBusy] = useState(false);

	function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
		const file = e.target.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => setPhoto(String(reader.result));
		reader.readAsDataURL(file);
	}

	function resetForm() {
		setPhoto('');
		setFirstName('');
		setLastName('');
		setBirthDate('');
		setCpf('');
		setPhone('');
		setEmail('');
		setInstrument('');
		setRole('aluno');
		setOfficial(false);
		setComum('');
		setCustomComum(false);
		if (fileRef.current) fileRef.current.value = '';
	}

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError('');
		setSuccess('');

		// CPF is the password: strip the mask (dots and dash) before sending.
		const digits = cpfDigits(cpf);
		if (digits.length !== 11) {
			setError('Informe um CPF válido com 11 dígitos.');
			return;
		}
		const finalComum = (customComum ? comum.trim() : comum).trim();
		if (!finalComum) {
			setError('Selecione ou informe sua comum.');
			return;
		}
		if (!firstName.trim()) {
			setError('Preencha o campo nome.');
			return;
		}
		if (!email.trim()) {
			setError('Preencha o campo e-mail.');
			return;
		}

		setBusy(true);
		try {
			// The users create rule requires an unauthenticated caller
			// (@request.auth.id = ""). If a logged-in visitor opens /cadastro,
			// clear the stale session before creating the new account.
			if (pb.authStore.isValid) {
				pb.authStore.clear();
			}

			const fd = new FormData();
			fd.set('email', email.trim());
			// Password generated from the CPF digits only — the mask is never stored.
			fd.set('password', digits);
			fd.set('passwordConfirm', digits);
			fd.set('firstName', firstName.trim());
			fd.set('lastName', lastName.trim());
			if (birthDate) fd.set('birthDate', birthDate);
			fd.set('cpf', maskCpf(digits));
			fd.set('phone', maskPhone(phone));
			fd.set('instrument', instrument.trim());
			fd.set('role', role);
			fd.set('official', official ? 'true' : 'false');
			fd.set('comum', finalComum);
			fd.set('name', `${firstName.trim()} ${lastName.trim()}`.trim());
			if (photo) {
				const res = await fetch(photo);
				const blob = await res.blob();
				fd.set('avatar', blob, 'avatar.jpg');
			}

			await pb.collection('users').create(fd);
			setSuccess('Cadastro realizado com sucesso!');
			resetForm();

			// Sign in and go to the panel. The profile is visible immediately to
			// instructors of the same comum — no approval step.
			try {
				await login(email.trim(), digits);
				navigate('/');
			} catch {
				// Account was created; login can be retried from the access page.
				setSuccess('Cadastro realizado com sucesso! Acesse com seu e-mail e o CPF.');
			}
		} catch (err) {
			setError(describeError(err));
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

			<div className="register-card">
				<div className="register-head">
					<Link to="/login" className="back-link"><ArrowLeft size={16} />Voltar</Link>
					<div className="auth-brand center">
						<span className="auth-brand-mark"><Music2 size={24} /></span>
						<small>CCB · SÃO JOSÉ DO RIO PRETO</small>
					</div>
				</div>

				<h1>Novo cadastro</h1>
				<p className="auth-sub">Preencha seus dados para participar da gestão musical da sua comum.</p>

				<form className="register-form" onSubmit={handleSubmit}>
					<div className="photo-row">
						<div className="register-photo">
							{photo ? <img src={photo} alt="" /> : <Camera size={22} />}
						</div>
						<div className="photo-actions">
							<button type="button" className="ghost-btn" onClick={() => fileRef.current?.click()}>
								{photo ? 'Trocar foto' : 'Adicionar foto'}
							</button>
							{photo && (
								<button type="button" className="ghost-btn danger" onClick={() => setPhoto('')}>Remover</button>
							)}
						</div>
						<input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
					</div>

					<div className="form-grid two">
						<label><span>Nome</span>
							<input required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Seu nome" />
						</label>
						<label><span>Sobrenome</span>
							<input required value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Seu sobrenome" />
						</label>
					</div>

					<div className="form-grid three">
						<label><span>Data de nascimento</span>
							<input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
						</label>
						<label><span>CPF</span>
							<input required value={cpf} onChange={(e) => setCpf(maskCpf(e.target.value))} placeholder="000.000.000-00" inputMode="numeric" />
						</label>
						<label><span>Telefone</span>
							<input value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} placeholder="(00) 00000-0000" inputMode="numeric" />
						</label>
					</div>

					<label><span>E-mail (login)</span>
						<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" />
					</label>

					<div className="form-grid two">
						<label><span>Instrumento</span>
							<input value={instrument} onChange={(e) => setInstrument(e.target.value)} placeholder="Ex.: Violino" />
						</label>
						<label><span>Cargo</span>
							<select required value={role} onChange={(e) => setRole(e.target.value)}>
								{ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
							</select>
						</label>
					</div>

					<label className="big-check-row">
						<input type="checkbox" checked={official} onChange={(e) => setOfficial(e.target.checked)} />
						<span>Sou músico oficializado (toco em cultos)</span>
					</label>

					<label><span>Comum (vínculo)</span>
						{customComum ? (
							<div className="comum-custom">
								<input required value={comum} onChange={(e) => setComum(e.target.value)} placeholder="Nome da nova comum" />
								<button type="button" className="ghost-btn" onClick={() => { setCustomComum(false); setComum(''); }}>Usar lista</button>
							</div>
						) : (
							<div className="comum-custom">
								<select required value={comum} onChange={(e) => {
									if (e.target.value === '__new__') { setCustomComum(true); setComum(''); }
									else setComum(e.target.value);
								}}>
									<option value="">Selecione sua comum…</option>
									{COMUNS.map((c) => <option key={c} value={c}>{c}</option>)}
									<option value="__new__">+ Adicionar nova Comum</option>
								</select>
								<button type="button" className="ghost-btn" onClick={() => { setCustomComum(true); setComum(''); }}><Plus size={14} />Nova</button>
							</div>
						)}
					</label>

					<div className="help-text">
						<strong>Senha automática:</strong> o campo de senha é ocultado no cadastro. O sistema gera sua senha
						automaticamente a partir do seu CPF — use os 11 dígitos do CPF para entrar após o cadastro.
					</div>

					{error && <p className="auth-error"><AlertCircle size={14} />{error}</p>}
					{success && <p className="auth-success"><CheckCircle2 size={14} />{success}</p>}

					<button className="auth-submit" disabled={busy}>
						{busy ? 'Cadastrando…' : 'Concluir cadastro'}
						<ArrowRight size={16} />
					</button>
				</form>

				<p className="auth-foot">Já tem conta? <Link to="/login">Acessar</Link></p>
			</div>
		</div>
	);
}
