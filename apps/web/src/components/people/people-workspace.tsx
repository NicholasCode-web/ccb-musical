import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeading } from '@/components/page-heading';
import { StudentList } from '@/components/people/student-list';
import { StudentDetail } from '@/components/people/student-detail';
import { useWorkspace } from '@/components/workspace-provider';

export function PeopleWorkspace() {
	const { data } = useWorkspace();
	const [params] = useSearchParams();
	const [selected, setSelected] = useState('');
	const [view, setView] = useState<'list' | 'detail'>('list');

	const openStudent = (id: string) => {
		setSelected(id);
		setView('detail');
	};
	const backToList = () => {
		setView('list');
		setSelected('');
	};

	if (view === 'detail' && selected) {
		return (
			<StudentDetail id={selected} onBack={backToList} />
		);
	}

	return (
		<>
			<PageHeading
				eyebrow="CUIDAR DE CADA JORNADA"
				title={params.has('avaliacoes') ? 'Progresso e avaliações' : 'Pessoas'}
				description={params.has('avaliacoes') ? 'Selecione um aluno para consultar as fases aprovadas e liberar novos estudos.' : 'Mais que nomes. Histórias que estamos ajudando a construir.'}
			/>
			<StudentList selected={selected} onSelect={openStudent} />
		</>
	);
}
