import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { roleLevel } from '@/lib/comuns';
import { userField, userId } from '@/lib/user-fields';
import pb from '@/lib/pocketbase-client';
import { PageHeading } from '@/components/page-heading';
import {
	FileText,
	Upload,
	FolderPlus,
	Trash2,
	Download,
	Eye,
	Plus,
	Loader2,
	Library,
	Search,
} from 'lucide-react';

type Category = { id: string; name: string; sort?: number };
type Material = {
	id: string;
	title: string;
	category: string;
	file: string;
	created: string;
};

export function MaterialsWorkspace() {
	const { user } = useAuth();
	const role = userField(user, 'role') || 'aluno';
	const level = roleLevel(role);
	const canManage = level >= 2;

	const [categories, setCategories] = useState<Category[]>([]);
	const [materials, setMaterials] = useState<Material[]>([]);
	const [activeCat, setActiveCat] = useState<string>('');
	const [query, setQuery] = useState('');
	const [loading, setLoading] = useState(true);
	const [uploadOpen, setUploadOpen] = useState(false);
	const [catOpen, setCatOpen] = useState(false);
	const [notice, setNotice] = useState('');

	useEffect(() => {
		Promise.all([
			pb.collection('material_categories').getFullList<Category>({ sort: 'sort,name' }),
			pb.collection('materials').getFullList<Material>({ sort: '-created', expand: 'category' }),
		])
			.then(([c, m]) => {
				setCategories(c);
				setMaterials(m);
				if (c.length && !activeCat) setActiveCat(c[0].id);
			})
			.catch(() => {
				setCategories([]);
				setMaterials([]);
			})
			.finally(() => setLoading(false));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return materials.filter(
			(m) =>
				m.category === activeCat &&
				(q === '' || m.title.toLowerCase().includes(q)),
		);
	}, [materials, activeCat, query]);

	function fileUrl(m: Material): string {
		return `${pb.baseUrl}/api/files/materials/${m.id}/${m.file}`;
	}

	async function deleteMaterial(m: Material) {
		if (!confirm(`Excluir "${m.title}"? Esta ação não pode ser desfeita.`)) return;
		try {
			await pb.collection('materials').delete(m.id);
			setMaterials((prev) => prev.filter((x) => x.id !== m.id));
			setNotice('Arquivo excluído.');
		} catch {
			setNotice('Não foi possível excluir o arquivo.');
		}
	}

	useEffect(() => {
		if (!notice) return;
		const t = setTimeout(() => setNotice(''), 3500);
		return () => clearTimeout(t);
	}, [notice]);

	if (loading) return <div className="empty">Carregando materiais…</div>;

	return (
		<>
			<PageHeading
				eyebrow="BIBLIOTECA DIGITAL"
				title="Materiais"
				description="Métodos, atividades e documentos do MSA organizados por categoria."
				action={
					canManage ? (
						<div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
							<button className="button secondary" onClick={() => setCatOpen(true)}>
								<FolderPlus size={15} />Nova categoria
							</button>
							<button className="button primary" onClick={() => setUploadOpen(true)}>
								<Upload size={15} />Enviar PDF
							</button>
						</div>
					) : undefined
				}
			/>

			{notice && <div className="freq-notice"><Plus size={15} />{notice}</div>}

			<div className="mat-tabs">
				{categories.map((c) => (
					<button
						key={c.id}
						className={activeCat === c.id ? 'selected' : ''}
						onClick={() => setActiveCat(c.id)}
					>
						<FolderPlus size={14} />
						{c.name}
						<span className="mat-count">
							{materials.filter((m) => m.category === c.id).length}
						</span>
					</button>
				))}
			</div>

			<div className="search-input mat-search">
				<Search size={15} />
				<input
					type="text"
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder="Pesquisar PDF por nome nesta categoria…"
				/>
			</div>

			<section className="panel mat-panel">
				{filtered.length === 0 ? (
					<div className="empty">
						<Library size={28} style={{ margin: '0 auto 10px', display: 'block', color: '#9aa8b6' }} />
						Nenhum material nesta categoria ainda.
					</div>
				) : (
					<div className="mat-grid">
						{filtered.map((m) => (
							<div className="mat-card" key={m.id}>
								<div className="mat-card-top">
									<span className="mat-file-icon"><FileText size={26} /></span>
									<span className="mat-pdf-tag">PDF</span>
								</div>
								<strong>{m.title}</strong>
								<div className="mat-card-actions">
									<a className="mat-link" href={fileUrl(m)} target="_blank" rel="noreferrer">
										<Eye size={14} />Visualizar
									</a>
									<a className="mat-link" href={`${fileUrl(m)}?download=1`} download>
										<Download size={14} />Baixar
									</a>
									{canManage && (
										<button className="mat-delete" onClick={() => deleteMaterial(m)} aria-label="Excluir">
											<Trash2 size={14} />
										</button>
									)}
								</div>
							</div>
						))}
					</div>
				)}
			</section>

			{uploadOpen && (
				<UploadDialog
					categories={categories}
					defaultCat={activeCat}
					onClose={() => setUploadOpen(false)}
					onSaved={(m) => {
						setMaterials((prev) => [m, ...prev]);
						setUploadOpen(false);
						setNotice('PDF enviado com sucesso.');
					}}
					ownerId={userId(user)}
				/>
			)}

			{catOpen && (
				<CategoryDialog
					onClose={() => setCatOpen(false)}
					onSaved={(c) => {
						setCategories((prev) => [...prev, c].sort((a, b) => (a.sort ?? 99) - (b.sort ?? 99)));
						setActiveCat(c.id);
						setCatOpen(false);
						setNotice('Categoria criada.');
					}}
					ownerId={userId(user)}
				/>
			)}
		</>
	);
}

function UploadDialog({
	categories,
	defaultCat,
	onClose,
	onSaved,
	ownerId,
}: {
	categories: Category[];
	defaultCat: string;
	onClose: () => void;
	onSaved: (m: Material) => void;
	ownerId: string;
}) {
	const [title, setTitle] = useState('');
	const [category, setCategory] = useState(defaultCat || categories[0]?.id || '');
	const [file, setFile] = useState<File | null>(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		setError('');
		if (!title.trim()) return setError('Informe um título.');
		if (!category) return setError('Selecione uma categoria.');
		if (!file) return setError('Escolha um arquivo PDF.');
		if (file.type !== 'application/pdf') return setError('O arquivo deve ser um PDF.');
		setBusy(true);
		try {
			const fd = new FormData();
			fd.append('title', title.trim());
			fd.append('category', category);
			fd.append('owner', ownerId);
			fd.append('file', file);
			const rec = await pb.collection('materials').create<Material>(fd);
			onSaved(rec);
		} catch {
			setError('Falha no envio. Tente novamente.');
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="modal-backdrop" onClick={onClose}>
			<div className="edit-dialog mat-dialog" onClick={(e) => e.stopPropagation()}>
				<div className="edit-dialog-head">
					<div>
						<h2>Enviar PDF</h2>
						<p>Adicione um documento à biblioteca.</p>
					</div>
					<button className="mobile-close" onClick={onClose} aria-label="Fechar">×</button>
				</div>
				<form className="edit-form" onSubmit={submit}>
					<label>
						<span>Título</span>
						<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Método Schmoll - Parte 1" />
					</label>
					<label>
						<span>Categoria</span>
						<select value={category} onChange={(e) => setCategory(e.target.value)}>
							{categories.map((c) => (
								<option key={c.id} value={c.id}>{c.name}</option>
							))}
						</select>
					</label>
					<label>
						<span>Arquivo PDF</span>
						<input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
					</label>
					{file && <p className="help-text">Selecionado: {file.name} ({Math.round(file.size / 1024)} KB)</p>}
					{error && <p className="error">{error}</p>}
					<div className="edit-footer">
						<span />
						<button type="button" className="button secondary" onClick={onClose}>Cancelar</button>
						<button type="submit" className="button primary" disabled={busy}>
							{busy ? <Loader2 size={15} className="spin" /> : <Upload size={15} />}
							{busy ? 'Enviando…' : 'Enviar'}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}

function CategoryDialog({
	onClose,
	onSaved,
	ownerId,
}: {
	onClose: () => void;
	onSaved: (c: Category) => void;
	ownerId: string;
}) {
	const [name, setName] = useState('');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		setError('');
		if (!name.trim()) return setError('Informe o nome da categoria.');
		setBusy(true);
		try {
			const rec = await pb.collection('material_categories').create<Category>({
				name: name.trim(),
				sort: 99,
				owner: ownerId,
			});
			onSaved(rec);
		} catch {
			setError('Já existe uma categoria com esse nome.');
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="modal-backdrop" onClick={onClose}>
			<div className="edit-dialog mat-dialog" onClick={(e) => e.stopPropagation()}>
				<div className="edit-dialog-head">
					<div>
						<h2>Nova categoria</h2>
						<p>Crie uma nova pasta para organizar os materiais.</p>
					</div>
					<button className="mobile-close" onClick={onClose} aria-label="Fechar">×</button>
				</div>
				<form className="edit-form" onSubmit={submit}>
					<label>
						<span>Nome da categoria</span>
						<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Hinários, Escalas…" />
					</label>
					{error && <p className="error">{error}</p>}
					<div className="edit-footer">
						<span />
						<button type="button" className="button secondary" onClick={onClose}>Cancelar</button>
						<button type="submit" className="button primary" disabled={busy}>
							{busy ? <Loader2 size={15} className="spin" /> : <FolderPlus size={15} />}
							Criar
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
