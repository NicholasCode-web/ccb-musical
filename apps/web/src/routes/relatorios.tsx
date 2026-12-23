import type { Route } from './+types/relatorios';
import { seo } from '@/lib/seo';
import { PageHeading } from '@/components/page-heading';
import { StudentReport } from '@/components/reports/student-report';
import { OrchestraBalance } from '@/components/reports/orchestra-balance';
import { FrequencySummary } from '@/components/reports/frequency-summary';
import { HymnTracker } from '@/components/reports/hymn-tracker';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Relatórios e orquestra | Luz da Esperança',description:'Veja o progresso dos alunos e as necessidades de cada família da orquestra.'});}
export default function ReportsPage(){return <><PageHeading eyebrow="UM OLHAR PARA O TODO" title="Relatórios e orquestra" description="O progresso de cada aluno. A harmonia da nossa comum."/><FrequencySummary/><HymnTracker/><StudentReport/><OrchestraBalance/></>;}
