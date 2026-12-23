import type { Route } from './+types/home';
import { seo } from '@/lib/seo';
import { Overview } from '@/components/home/overview';
import { Agenda } from '@/components/home/agenda';
import { QuickMenu } from '@/components/home/quick-menu';
import { InstructorCards } from '@/components/home/instructor-cards';
import { SupportApp } from '@/components/settings/support-app';
import { HelpApp } from '@/components/settings/help-app';
export function meta({matches,location}:Route.MetaArgs){return seo({matches,location},{title:'Painel principal | CCB São José do Rio Preto',description:'Acompanhe alunos, próximos encontros e a jornada musical da sua comum.'});}
export default function HomePage(){return <><Overview/><div id="agenda"><Agenda/></div><InstructorCards/><QuickMenu/><HelpApp/><SupportApp/><div className="dashboard-closing"><span>JUNTOS, EM HARMONIA</span><p>O cuidado de hoje se torna a música de amanhã.</p><div className="closing-lines" aria-hidden="true"><i/><i/><i/></div></div></>;}
