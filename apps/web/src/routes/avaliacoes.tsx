import type { Route } from './+types/avaliacoes';
import { seo } from '@/lib/seo';
import { AvaliacoesWorkspace } from '@/components/avaliacoes/avaliacoes-workspace';

export function meta({ matches, location }: Route.MetaArgs) {
	return seo({ matches, location }, {
		title: 'Avaliações | CCB São José do Rio Preto',
		description: 'Crie atividades, monte provas por fase e acompanhe o progresso dos alunos.',
	});
}

export default function AvaliacoesPage() {
	return <AvaliacoesWorkspace />;
}
