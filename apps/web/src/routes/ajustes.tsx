import type { Route } from './+types/ajustes';
import { seo } from '@/lib/seo';
import { PageHeading } from '@/components/page-heading';
import { InstrumentSettings } from '@/components/settings/instrument-settings';
import { useWorkspace } from '@/components/workspace-provider';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Ajustes | Luz da Esperança',description:'Configure instrumentos e metas e acompanhe a sincronização da sua comum.'});}
export default function SettingsPage(){const {data}=useWorkspace();return <><PageHeading eyebrow="TUDO NO SEU LUGAR" title="Ajustes" description="Um painel organizado para uma jornada mais leve."/><InstrumentSettings key={data.instruments.map(i=>i.name+':'+i.need).join(',')}/></>;}
