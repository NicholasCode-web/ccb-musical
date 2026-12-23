import type { Route } from './+types/pessoas';
import { seo } from '@/lib/seo';
import { PeopleWorkspace } from '@/components/people/people-workspace';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Pessoas | Luz da Esperança',description:'Alunos, instrumentos, fases de teoria e acompanhamento de cada jornada musical.'});}
export default function PeoplePage(){return <PeopleWorkspace/>;}
