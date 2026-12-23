import type { Route } from './+types/aulas';
import { seo } from '@/lib/seo';
import { LessonHistory } from '@/components/lessons/lesson-history';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Aulas | Luz da Esperança',description:'Registre presença, lições de teoria e prática e hinos aprovados dos alunos.'});}
export default function LessonsPage(){return <LessonHistory/>;}
