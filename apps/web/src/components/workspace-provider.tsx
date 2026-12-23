import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { initialWorkspace, type Workspace } from '@/data/music';
import { useAuth } from '@/hooks/use-auth';
import { pocketbaseClient as pb } from '@/lib/pocketbase-client';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Cloud, LockKeyhole } from 'lucide-react';

type Context = { data: Workspace; save: (next: Workspace) => Promise<boolean>; busy: boolean; status: string; demo: boolean; openLogin: () => void; notice: (text: string) => void };
const WorkspaceContext = createContext<Context | null>(null);
export function useWorkspace() { const value = useContext(WorkspaceContext); if (!value) throw new Error('Painel indisponível'); return value; }
export function WorkspaceProvider({ children }: { children: ReactNode }) {
 const { user, isLoading, login } = useAuth();
 const [data,setData] = useState<Workspace>(initialWorkspace);
 const [recordId,setRecordId] = useState('');
 const [busy,setBusy] = useState(false);
 const [status,setStatus] = useState('Modo demonstração');
 const [loginOpen,setLoginOpen] = useState(false);
 const [message,setMessage] = useState('');
 const [authError,setAuthError] = useState('');
 useEffect(()=>{ if(isLoading) return; if(!user){setData(initialWorkspace);setRecordId('');setStatus('Modo demonstração');return;} let active=true; setBusy(true); setStatus('Conectando à nuvem…');
 pb.collection('music_workspaces').getFullList<{id:string;content:Workspace}>().then(async records=>{
   const record = records[0] || await pb.collection('music_workspaces').create<{id:string;content:Workspace}>({owner:user.id,content:initialWorkspace});
   if(active){setRecordId(record.id);setData(record.content);setStatus('Tudo sincronizado');}
 }).catch(()=>{if(active)setStatus('Não foi possível sincronizar');}).finally(()=>{if(active)setBusy(false);});
 return ()=>{active=false;}; },[user,isLoading]);
 useEffect(()=>{ if(!message) return; const timeout=setTimeout(()=>setMessage(''),4500); return ()=>clearTimeout(timeout); },[message]);
 async function save(next:Workspace) {
   if(!user){ setData(next);setMessage('Alteração na demonstração. Entre para salvar na nuvem.');return true; }
   if(!recordId){setMessage('Aguarde a conexão com a nuvem antes de salvar.');return false;}
   setBusy(true);setStatus('Sincronizando…');
   try{ await pb.collection('music_workspaces').update(recordId,{content:next});setData(next);setStatus('Tudo sincronizado');setMessage('Alterações salvas com sucesso.');return true; }
   catch{setStatus('Falha na sincronização');setMessage('Não foi possível salvar. Tente novamente.');return false;}
   finally{setBusy(false);}
 }
 return <WorkspaceContext.Provider value={{data,save,busy,status,demo:!user,openLogin:()=>setLoginOpen(true),notice:setMessage}}>
 {children}
 {message && <div className="toast" role="status"><Cloud size={18}/>{message}</div>}
 <Dialog open={loginOpen} onOpenChange={setLoginOpen}><DialogContent className="auth-dialog"><span className="icon-box"><LockKeyhole size={23}/></span><DialogTitle>Acesse sua comum</DialogTitle><DialogDescription>Entre com sua conta de responsável para salvar alunos, aulas e configurações na nuvem.</DialogDescription>
 <form className="form-stack" onSubmit={async e=>{e.preventDefault();setAuthError('');setBusy(true);const f=new FormData(e.currentTarget);try{await login(String(f.get('email')),String(f.get('password')));setLoginOpen(false);}catch{setAuthError('E-mail ou senha inválidos. Verifique seus dados.');}finally{setBusy(false);}}}>
 <label>E-mail<input name="email" type="email" required autoComplete="email" placeholder="seu@email.com"/></label><label>Senha<input name="password" type="password" required autoComplete="current-password" placeholder="Sua senha"/></label>
 {authError && <p className="error">{authError}</p>}<button className="button primary" disabled={busy}>{busy?'Entrando…':'Entrar no painel'}</button></form><p className="fine">O acesso é restrito aos responsáveis. A primeira conta deve ser criada pelo administrador do site.</p>
 </DialogContent></Dialog>
 </WorkspaceContext.Provider>;
}
