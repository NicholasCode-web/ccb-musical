import type { Route } from './+types/frequencia';
import { seo } from '@/lib/seo';
import { FrequencyWorkspace } from '@/components/frequency/frequency-workspace';

export function meta({ matches, location }: Route.MetaArgs) {
	return seo({ matches, location }, {
		title: 'Frequência | CCB São José do Rio Preto',
		description: 'Registro de presença em GEM, cultos e ensaios com janelas de tempo dinâmicas.',
	});
}

export default function FrequenciaPage() {
	return <FrequencyWorkspace />;
}
