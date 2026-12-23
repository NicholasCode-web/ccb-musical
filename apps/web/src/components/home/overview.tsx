import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight, UsersRound, BadgeCheck, Music2 } from 'lucide-react';
import { useWorkspace } from '@/components/workspace-provider';
import { useAuth } from '@/hooks/use-auth';
import { userField } from '@/lib/user-fields';
import { StudentActivities } from '@/components/home/student-activities';
export function Overview() {
  const {
    data
  } = useWorkspace();
  const { user, isLoading } = useAuth();
  const isStudent = userField(user, 'role') === 'aluno';
  const [date, setDate] = useState('');
  useEffect(() => {
    setDate(new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'America/Sao_Paulo'
    }).format(new Date()));
  }, []);
  return <><div className="dashboard-heading"><span className="eyebrow">ENSINAR É SEMEAR</span><h1>Comum<br />Luz da Esperança<span>.</span></h1><div className="heading-bottom"><p>Um novo dia para aprender e fazer a música acontecer.</p><span className="current-date">{date}</span></div></div><div className="overview-grid">{(isLoading || !isStudent) ? <div className="welcome-panel"><div><span className="tiny-label">CADA PASSO IMPORTA</span><h2>Pequenos avanços.<br />Grandes harmonias.</h2><p>Acompanhe de perto a jornada de cada aluno.</p><Link to="/pessoas">Ver meus alunos <ArrowUpRight size={17} /></Link></div><div className="music-decoration" aria-hidden="true"><div className="staff-lines" /><Music2 strokeWidth={1.1} /><span>crescer em harmonia</span></div></div> : <StudentActivities />}<Link to="/pessoas" className="stat-panel"><div className="stat-top"><span className="icon-box"><UsersRound size={22} /></span><ArrowUpRight size={17} /></div><strong>{data.students.filter(s => !s.official).length}<span>alunos</span></strong><p>Aprendendo a cada encontro</p></Link><Link to="/pessoas?filtro=oficializados" className="stat-panel"><div className="stat-top"><span className="icon-box"><BadgeCheck size={22} /></span><ArrowUpRight size={17} /></div><strong>{data.students.filter(s => s.official).length}<span>oficializados</span></strong><p>Prontos para a orquestra</p></Link></div></>;
}
