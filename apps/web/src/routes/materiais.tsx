import type { Route } from './+types/materiais';
import { seo } from '@/lib/seo';
import { MaterialsWorkspace } from '@/components/materiais/materials-workspace';

export function meta({ matches, location }: Route.MetaArgs) {
	return seo({ matches, location }, {
		title: 'Materiais | CCB São José do Rio Preto',
		description: 'Biblioteca digital de métodos, atividades e documentos do MSA em PDF.',
	});
}

export default function MateriaisPage() {
	return <MaterialsWorkspace />;
}
