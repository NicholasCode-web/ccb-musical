import { useState } from 'react';
import { Camera, Trash2, Save, X } from 'lucide-react';
import { useWorkspace } from '@/components/workspace-provider';
import { initials, studyMethods, playsAtOptions, type Student } from '@/data/music';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export function StudentEdit({ student, onClose }: { student: Student; onClose: () => void }) {
	const { data, save, busy } = useWorkspace();
	const [form, setForm] = useState<Student>({ ...student });

	const set = <K extends keyof Student>(key: K, value: Student[K]) => setForm(prev => ({ ...prev, [key]: value }));

	const onPhoto = (file?: File) => {
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => set('photo', String(reader.result));
		reader.readAsDataURL(file);
	};

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		const next = { ...data, students: data.students.map(s => (s.id === student.id ? form : s)) };
		if (await save(next)) onClose();
	};

	const removeStudent = async () => {
		if (!window.confirm(`Remover ${student.name} da lista de alunos? Os registros de aulas anteriores serão mantidos.`)) return;
		if (await save({ ...data, students: data.students.filter(s => s.id !== student.id) })) onClose();
	};

	return (
		<Dialog open onOpenChange={open => !open && onClose()}>
			<DialogContent className="edit-dialog">
				<div className="edit-dialog-head">
					<div>
						<DialogTitle>Editar pessoa</DialogTitle>
						<DialogDescription>Mantenha os dados do aluno sempre atualizados.</DialogDescription>
					</div>
					<button type="button" className="icon-action" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
				</div>

				<form className="edit-form" onSubmit={submit}>
					<div className="photo-row">
						<span className="ficha-photo large">{form.photo ? <img src={form.photo} alt={form.name} /> : initials(form.name)}</span>
						<div className="photo-actions">
							<label className="button secondary"><Camera size={15} /> Trocar foto<input type="file" accept="image/*" hidden onChange={e => onPhoto(e.target.files?.[0])} /></label>
							{form.photo && <button type="button" className="text-button danger" onClick={() => set('photo', '')}><Trash2 size={15} /> Remover foto</button>}
						</div>
					</div>

					<div className="toggle-row">
						<span className="toggle-label">Situação</span>
						<div className="sit-toggle">
							<button type="button" className={!form.official ? 'active' : ''} onClick={() => set('official', false)}>Aluno</button>
							<button type="button" className={form.official ? 'active' : ''} onClick={() => set('official', true)}>Oficializado</button>
						</div>
					</div>

					<div className="check-row">
						<label className="big-check"><input type="checkbox" checked={form.baptized} onChange={e => set('baptized', e.target.checked)} /> <span>É batizado</span></label>
						<label className="big-check"><input type="checkbox" checked={form.active} onChange={e => set('active', e.target.checked)} /> <span>Frequenta atualmente</span></label>
					</div>

					<div className="form-grid">
						<label>Nome completo<input value={form.name} onChange={e => set('name', e.target.value)} required /></label>
						<label>ID do aluno<input value={form.studentId} placeholder="MSA-000" onChange={e => set('studentId', e.target.value)} /></label>
						<label>Instrumento<select value={form.instrument} onChange={e => set('instrument', e.target.value)}>{[...new Set([form.instrument, ...data.instruments.map(i => i.name)])].map(i => <option key={i}>{i}</option>)}</select></label>
						<label>Método de estudo<select value={form.method} onChange={e => set('method', e.target.value)}>{studyMethods.map(m => <option key={m}>{m}</option>)}</select></label>
					</div>
					<p className="help-text">Programa mínimo: o aluno progride do <strong>RJM</strong> (Reunião de Jovens e Menores) para os <strong>Cultos</strong> e, ao concluir as fases do MSA e o método, segue para a <strong>Oficialização</strong> na orquestra.</p>

					<label>Onde já toca<select value={form.playsAt} onChange={e => set('playsAt', e.target.value)}>{playsAtOptions.map(o => <option key={o}>{o}</option>)}</select></label>

					<div className="form-grid three">
						<label>Data de nascimento<input type="date" value={form.birthDate} onChange={e => set('birthDate', e.target.value)} /></label>
						<label>Início do estudo<input type="date" value={form.studyStartDate} onChange={e => set('studyStartDate', e.target.value)} /></label>
						<label>Presença conta a partir de<input type="date" value={form.attendanceFrom} onChange={e => set('attendanceFrom', e.target.value)} /></label>
					</div>

					<div className="form-grid">
						<label>Telefone<input value={form.phone} placeholder="(00) 00000-0000" onChange={e => set('phone', e.target.value)} /></label>
						<label>Nome do responsável<input value={form.guardian} placeholder="Nome do pai/mãe" onChange={e => set('guardian', e.target.value)} /></label>
					</div>
					<label>Endereço<input value={form.address} onChange={e => set('address', e.target.value)} /></label>
					<label>Observações<textarea rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} /></label>

					<div className="edit-footer">
						<button type="button" className="text-button danger" disabled={busy} onClick={removeStudent}><Trash2 size={16} /> Remover aluno</button>
						<button className="button primary save" disabled={busy}><Save size={17} /> {busy ? 'Salvando…' : 'Salvar'}</button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
