import { NavLink, Link, useLocation, useNavigate } from 'react-router';
import { LayoutDashboard, UsersRound, BookOpen, ChartNoAxesCombined, Settings2, Music2, ChevronRight, Menu, X, LogOut, CalendarCheck, IdCard, GraduationCap, Library, CalendarDays } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useWorkspace } from '@/components/workspace-provider';
import { useAuth } from '@/hooks/use-auth';
import { roleLevel, ROLE_LABEL } from '@/lib/comuns';
import { userField } from '@/lib/user-fields';
import { ProfilePopover } from '@/components/profile-popover';
import type { ReactNode } from 'react';

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard };

export function SiteShell({ children }: { children: ReactNode }) {
	const { status } = useWorkspace();
	const { user, logout } = useAuth();
	const navigate = useNavigate();
	const [mobile, setMobile] = useState(false);
	const location = useLocation();

	const role = userField(user, 'role') || 'aluno';
	const level = roleLevel(role);
	const firstName = userField(user, 'firstName') || userField(user, 'name') || 'Responsável';

	const links: NavItem[] =
		level === 1
			? [
					{ to: '/minha-ficha', label: 'Minha ficha', icon: IdCard },
					{ to: '/atividades', label: 'Atividades e provas', icon: GraduationCap },
					{ to: '/materiais', label: 'Materiais', icon: Library },
					{ to: '/ensaios-regiao', label: 'Ensaios da Região', icon: CalendarDays },
					{ to: '/convites', label: 'Avisos e convites', icon: Music2 },
				]
			: [
					{ to: '/', label: 'Painel principal', icon: LayoutDashboard },
					{ to: '/pessoas', label: 'Pessoas', icon: UsersRound },
					{ to: '/aulas', label: 'Aulas', icon: BookOpen },
					{ to: '/avaliacoes', label: 'Avaliações', icon: GraduationCap },
					{ to: '/materiais', label: 'Materiais', icon: Library },
					{ to: '/ensaios-regiao', label: 'Ensaios da Região', icon: CalendarDays },
					{ to: '/relatorios', label: 'Relatórios e orquestra', icon: ChartNoAxesCombined },
					{ to: '/convites', label: 'Convites', icon: Music2 },
					{ to: '/ajustes', label: 'Ajustes', icon: Settings2 },
				];

	const active = links.find((l) => l.to === location.pathname);
	const [today, setToday] = useState('');
	useEffect(() => {
		setToday(new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date()));
	}, []);

	function handleLogout() {
		logout();
		navigate('/login');
	}

	return (
		<div className="app-shell">
			<aside className={`sidebar ${mobile ? 'is-open' : ''}`}>
				<Link to="/" className="brand">
					<span className="brand-mark"><Music2 size={25} /></span>
					<span>CCB<small>GESTÃO MUSICAL</small></span>
				</Link>
				<button className="mobile-close" aria-label="Fechar menu" onClick={() => setMobile(false)}><X /></button>

				<div className="community">
					<span className="tiny-label">SUA COMUM</span>
					<strong>{userField(user, 'comum') || '—'}</strong>
					<span>{ROLE_LABEL[role] || 'Aluno'}</span>
				</div>
				<span className="nav-label">ACOMPANHAMENTO</span>
				<nav>
					{links.map((l) => (
						<NavLink key={l.to} to={l.to} end={l.to === '/'} onClick={() => setMobile(false)} className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
							<l.icon size={19} />
							<span>{l.label}</span>
							{l.to === '/' && <ChevronRight size={14} />}
						</NavLink>
					))}
				</nav>

				<div className="sidebar-bottom">
					<div className="sidebar-note">
						<Music2 size={21} />
						<p>Cada lição é um passo.<br /><strong>Vamos crescer juntos.</strong></p>
					</div>
					<div className="cloud-state">
						<CalendarCheck size={17} />
						<span>{status}</span>
						<i />
					</div>
					<button className="profile" onClick={handleLogout}>
						<span className="avatar small">{firstName.slice(0, 2).toUpperCase()}</span>
						<span><strong>{firstName}</strong><small>Sair da conta</small></span>
						<LogOut size={17} />
					</button>
				</div>
			</aside>

			{mobile && <button className="mobile-backdrop" aria-label="Fechar navegação" onClick={() => setMobile(false)} />}

			<div className="main-shell">
				<header className="topbar">
					<div className="breadcrumb">
						<button className="mobile-toggle" onClick={() => setMobile(true)} aria-label="Abrir menu"><Menu size={22} /></button>
						<span>Minha comum</span>
						<ChevronRight size={13} />
						<strong>{active?.label || 'Painel'}</strong>
					</div>
					<span className="top-date">{today}</span>
					<ProfilePopover />
				</header>
				<main className="main-content">{children}</main>
				<footer>
					<span>CCB Congregação Cristã no Brasil</span>
					<span>Feito para ensinar, acompanhar e inspirar.</span>
					<span>© 2026</span>
				</footer>
			</div>
		</div>
	);
}
