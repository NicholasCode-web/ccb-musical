import { useEffect, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { useWorkspace } from '@/components/workspace-provider';
import { useAuth } from '@/hooks/use-auth';
import { userField } from '@/lib/user-fields';
import { roleLevel, ROLE_LABEL } from '@/lib/comuns';
import pb from '@/lib/pocketbase-client';
import { initials, blankStudent, type Student } from '@/data/music';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export function StudentList({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
	const { data, save, busy } = useWorkspace();
	const { user } = useAuth();
	const [params] = useSearchParams();
	const [filter, setFilter] = useState(params.get('filtro') === 'oficializados' ? 'Oficializados' : 'Todos');
	const [search, setSearch] = useState('');
	const [open, setOpen] = useState(false);
	const [registered, setRegistered] = useState<Student[]>([]);

	const canSee = roleLevel(userField(user, 'role') || 'aluno') >= 2;

	// Alunos e músicos oficializados são globais: todos os responsáveis veem os
	// mesmos registros, sem filtro por Comum.
	useEffect(() => {
		if (!canSee) return;
		let active = true;
		// Novos cadastros aparecem primeiro (ordem de criação decrescente). A
		// regra de acesso do PocketBase já isola a consulta por Comum: só
		// retornam usuários da mesma Comum do responsável (além de si mesmo),
		// mais encarregados regionais e administração.
		pb.collection('users').getFullList({ sort: '-created' })
			.then((rows) => {
				if (!active) return;
				setRegistered(rows.map((u) => {
					const raw = u as unknown as Record<string, unknown>;
					const name = `${raw.firstName || ''} ${raw.lastName || ''}`.trim() || String(raw.name || '—');
					return blankStudent({
						id: `user-${u.id}`,
						studentId: u.id,
						name,
						instrument: String(raw.instrument || '—'),
						official: Boolean(raw.official),
						phone: String(raw.phone || ''),
						role: String(raw.role || ''),
					});
				}));
			})
			.catch(() => {});
		return () => { active = false; };
	}, [canSee]);

	const linked = new Set(data.students.map((s) => s.studentId).filter(Boolean));
	const merged = [...data.students, ...registered.filter((r) => !linked.has(r.studentId))];

	const students = merged.filter(s =>
		s.name.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR')) &&
		(filter === 'Todos' || (filter === 'Oficializados' ? s.official : !s.official))
	);

	async function openStudent(s: Student) {
		if (data.students.some((x) => x.id === s.id)) {
			onSelect(s.id);
			return;
		}
		if (await save({ ...data, students: [...data.students, s] })) onSelect(s.id);
	}

	return (
		<>
			<section className="panel student-list-panel">
				<div className="student-list-toolbar">
					<div className="search-input">
						<Search size={18} />
						<input aria-label="Pesquisar alunos" placeholder="Buscar nome do aluno…" value={search} onChange={e => setSearch(e.target.value)} />
					</div>
					<button className="button primary" onClick={() => setOpen(true)}><Plus size={16} /> Novo aluno</button>
				</div>
				<div className="filter-tabs">
					{['Todos', 'Alunos', 'Oficializados'].map(f => (
						<button className={filter === f ? 'selected' : ''} key={f} onClick={() => setFilter(f)}>{f}</button>
					))}
				</div>
				<div className="list-caption"><span>{students.length} pessoas</span></div>

				<div className="student-grid">
					{students.map(s => (
						<button key={s.id} onClick={() => openStudent(s)} className={`student-card ${selected === s.id ? 'selected' : ''}`}>
							<span className="avatar">{s.photo ? <img src={s.photo} alt={s.name} /> : initials(s.name)}</span>
							<span className="student-card-info">
								<strong>{s.name}</strong>
								<small>{s.instrument}</small>
								<span className={`sit-tag ${s.official ? 'oficializado' : 'aluno'}`}>{s.official ? 'Oficializado' : (s.role ? (ROLE_LABEL[s.role] || 'Aluno') : 'Aluno')}</span>
							</span>
						</button>
					))}
					{!students.length && <p className="empty">Nenhuma pessoa encontrada.</p>}
				</div>
			</section>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="auth-dialog">
					<DialogTitle>Adicionar aluno</DialogTitle>
					<DialogDescription>Uma nova jornada musical começa aqui.</DialogDescription>
					<form className="form-stack" onSubmit={async e => {
						e.preventDefault();
						const f = new FormData(e.currentTarget);
						const id = crypto.randomUUID();
						if (await save({ ...data, students: [...data.students, blankStudent({ id, name: String(f.get('name')), instrument: String(f.get('instrument')) })] })) {
							setOpen(false);
							onSelect(id);
						}
					}}>
						<label>Nome completo<input name="name" required placeholder="Nome do aluno" /></label>
						<label>Instrumento<select name="instrument">{data.instruments.map(i => <option key={i.name}>{i.name}</option>)}</select></label>
						<button className="button primary" disabled={busy}>Adicionar aluno</button>
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}
