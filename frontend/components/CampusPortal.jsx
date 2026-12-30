'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {GraduationCap,LayoutDashboard,Users,UserRound,BookOpen,FileText,ChartNoAxesColumn,CalendarDays,ClipboardCheck,MessageCircle,Megaphone,Settings,LogOut,Search,Bell,Menu,Plus,Eye,EyeOff,Pencil,Trash2,X,ChevronRight,Clock,MapPin,CheckCircle,AlertCircle,LoaderCircle} from 'lucide-react';
import {api} from './api';
import {definitions,menuFor,canCreate,canEdit,canDelete,readable,initials,dateISO,dateValue,departments} from './config';
import {Overview,Status,DateBlock} from './widgets';
const routeIcons={dashboard:LayoutDashboard,teachers:GraduationCap,students:Users,parents:Users,subjects:BookOpen,exams:FileText,results:ChartNoAxesColumn,events:CalendarDays,registrations:ClipboardCheck,messages:MessageCircle,announcements:Megaphone,profile:UserRound,settings:Settings};
const titles={dashboard:'Dashboard',profile:'Profile',settings:'Settings'};
const label=key=>titles[key]||definitions[key]?.label||key;
const roleName=role=>role.charAt(0).toUpperCase()+role.slice(1);
const Button=({children,onClick,variant='primary',type='button',disabled=false,...rest})=><button type={type} className={variant} onClick={onClick} disabled={disabled} {...rest}>{children}</button>;
function Avatar({name,size='h-9 w-9'}){return <div className={size+' grid shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-forest-800'}>{initials(name)}</div>}
function Brand() {
  return (
    <div className="flex items-center gap-3">
      <img
        src="/gec-arwal-logo.webp"
        alt="GEC Arwal Logo"
        className="h-12 w-12 shrink-0 rounded-lg bg-white p-0.5 object-contain"
      />

      <div className="min-w-0 leading-tight">
        <strong className="block whitespace-nowrap text-[15px] font-extrabold text-white">
          GEC ARWAL
        </strong>

        <span className="mt-1 block whitespace-nowrap text-[11px] text-slate-300">
          Campus Management
        </span>
      </div>
    </div>
  );
}
function PageHead({title,description,children}){return <header className="mb-6 flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-3xl font-extrabold tracking-tight text-navy-900">{title}</h1><p className="mt-1.5 text-sm text-slate-500">{description}</p></div>{children}</header>}
function Modal({title,children,onClose}){const ref=useRef(null);useEffect(()=>{const el=ref.current;el.showModal();return()=>el.close()},[]);return <dialog ref={ref} onCancel={e=>{e.preventDefault();onClose()}} className="m-auto w-[calc(100%-24px)] max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-2xl"><div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-xl font-bold text-navy-900">{title}</h2><button className="icon-btn" aria-label="Close dialog" onClick={onClose}><X size={18}/></button></div>{children}</dialog>}
function ErrorBox({error}){return error?<div role="alert" className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={17} className="mt-0.5 shrink-0"/>{error}</div>:null}
function AuthScreen({onSuccess,initialError}){
 const [mode,setMode]=useState('login');
 const [error,setError]=useState(initialError||'');
 const [busy,setBusy]=useState(false);
 const [showPassword,setShowPassword]=useState(false);
 const [recoveryEmail,setRecoveryEmail]=useState('');
 const [recoveryStep,setRecoveryStep]=useState('email');
 const [message,setMessage]=useState('');
 const [resendAt,setResendAt]=useState(0);
 const [clock,setClock]=useState(0);
 useEffect(()=>{if(!resendAt)return;const t=setInterval(()=>setClock(Date.now()),1000);return()=>clearInterval(t)},[resendAt]);
 const resendSeconds=Math.max(0,Math.ceil((resendAt-clock)/1000));
 const register=mode==='register';
 const forgot=mode==='forgot';
 function switchMode(next){setMode(next);setError('');setMessage('');setShowPassword(false);setRecoveryStep('email');setResendAt(0)}
 async function requestCode(email){
  setBusy(true);setError('');setMessage('');
  try{
   const result=await api('/auth/forgot-password',{method:'POST',body:JSON.stringify({email})});
   setRecoveryEmail(email);setRecoveryStep('code');setMessage(result.message);const now=Date.now();setClock(now);setResendAt(now+120000);
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 async function resetPassword(e){
  e.preventDefault();const body=Object.fromEntries(new FormData(e.currentTarget));
  if(body.newPassword!==body.confirmPassword){setError('Passwords do not match.');return}
  setBusy(true);setError('');setMessage('');
  try{
   const result=await api('/auth/reset-password',{method:'POST',body:JSON.stringify({...body,email:recoveryEmail})});
   switchMode('login');setMessage(result.message);
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 async function submit(e){
  e.preventDefault();setBusy(true);setError('');
  try{
   const body=Object.fromEntries(new FormData(e.currentTarget));
   const result=await api('/auth/'+(register?'register':'login'),{method:'POST',body:JSON.stringify(body)});
   onSuccess(result.user);
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 const control='control min-h-[46px] border-slate-200 focus:border-forest-700';
 return <main className="flex min-h-screen items-center justify-center bg-white px-4 py-8 sm:py-12">
  <section className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_16px_50px_-20px_rgba(20,43,69,0.28)]" aria-label={forgot?'Password recovery':register?'Student registration':'Sign in'}>
   <header className="border-b-4 border-[#24654d] bg-gradient-to-br from-navy-950 to-forest-950 px-6 py-7 text-center text-white sm:py-8">
    <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl bg-white p-1">
  <img src="/gec-arwal-logo.webp" alt="GEC Arwal College Logo" width={80} height={80} className="h-full w-full object-contain"/>
</div>
    <h1 className="text-xl font-bold tracking-tight sm:text-[23px]">GEC ARWAL CAMPUS</h1>
    <p className="mt-2 text-sm text-slate-200">College Event Management System</p>
   </header>
   <div className="px-6 py-7 sm:px-8">
    {message&&<p role="status" className="mb-4 rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm leading-5 text-forest-800">{message}</p>}
    {forgot?<div className="space-y-4">
     <h2 className="text-lg font-bold text-navy-900">{recoveryStep==='email'?'Forgot password?':'Reset password'}</h2>
     <ErrorBox error={error}/>
    {recoveryStep==='email'?<form key="recovery-email" className="space-y-4" onSubmit={e=>{e.preventDefault();requestCode(recoveryEmail.trim())}}>
      <p className="text-sm leading-6 text-slate-600">Enter your registered email to receive a 6-digit verification code.</p>
      <label className="field text-navy-900">Email address<input className={control} type="email" name="email" required autoComplete="email" placeholder="Enter registered email" value={recoveryEmail} onChange={e=>setRecoveryEmail(e.target.value)}/></label>
      <button type="submit" disabled={busy} className="primary min-h-[48px] w-full">{busy?'Requesting code…':'Send OTP'}</button>
     </form>:<form key="recovery-code" className="space-y-4" onSubmit={resetPassword}>
      <p className="break-all text-sm text-slate-600">Registered email: <strong>{recoveryEmail}</strong></p>
      <label className="field text-navy-900">Verification code<input className={control+' tracking-widest'} name="otp" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required placeholder="6-digit OTP"/></label>
      <label className="field text-navy-900">New password<input className={control} type="password" name="newPassword" required minLength={12} maxLength={128} autoComplete="new-password" placeholder="At least 12 characters"/></label>
      <label className="field text-navy-900">Confirm password<input className={control} type="password" name="confirmPassword" required minLength={12} maxLength={128} autoComplete="new-password" placeholder="Re-enter your new password"/></label>
      <button disabled={busy} className="primary min-h-[48px] w-full" type="submit">{busy?'Please wait…':'Verify OTP & reset password'}</button>
      <button type="button" disabled={busy||resendSeconds>0} className="w-full text-sm font-semibold text-forest-700 hover:underline" onClick={()=>requestCode(recoveryEmail)}>{resendSeconds>0?`Resend OTP in ${resendSeconds}s`:'Resend OTP'}</button>
      <button type="button" disabled={busy} className="w-full text-sm text-slate-600 hover:underline" onClick={()=>{setRecoveryStep('email');setMessage('');setError('')}}>Change email address</button>
     </form>}
     <button type="button" disabled={busy} className="w-full text-sm font-semibold text-forest-700 hover:underline" onClick={()=>switchMode('login')}>Back to sign in</button>
    </div>:<>
     <form key={mode} onSubmit={submit} className="space-y-4">
      <ErrorBox error={error}/>
      {register&&<>
       <label className="field text-navy-900">Full name<input className={control} name="name" required maxLength={160} autoComplete="name" placeholder="Enter your full name"/></label>
       <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,110px)] gap-3">
        <label className="field text-navy-900">Department<select className={control} name="department" required>{departments.filter(x=>x!=='Administration').map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="field text-navy-900">Year<select className={control} name="year" required>{['1st','2nd','3rd','4th'].map(x=><option key={x}>{x}</option>)}</select></label>
       </div>
      </>}
      <label className="field text-navy-900">Email address<input className={control} type="email" name="email" required autoComplete="email" placeholder="Enter your email"/></label>
      <div>
       <label className="field text-navy-900" htmlFor="campus-auth-password">Password</label>
       <div className="relative mt-1.5">
        <input id="campus-auth-password" className={control+' pr-12'} type={showPassword?'text':'password'} name="password" required minLength={register?12:undefined} maxLength={128} autoComplete={register?'new-password':'current-password'} placeholder={register?'At least 12 characters':'Enter your password'}/>
        <button type="button" className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-slate-500 hover:text-forest-800" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button>
       </div>
       {!register&&<div className="mt-3 flex justify-end"><button type="button" disabled={busy} className="text-sm font-semibold text-forest-700 hover:underline" onClick={()=>switchMode('forgot')}>Forgot password?</button></div>}
      </div>
      <button disabled={busy} className="primary min-h-[48px] w-full !text-base" type="submit">{busy&&<LoaderCircle className="animate-spin" size={17}/>} {register?'Create Account':'Sign In'}</button>
     </form>
     <p className="mt-6 text-center text-sm text-slate-500">{register?'Already have an account?':'New student?'} <button type="button" disabled={busy} className="font-semibold text-forest-700 hover:underline" onClick={()=>switchMode(register?'login':'register')}>{register?'Sign In':'Create an account'}</button></p>
    </>}
   </div>
  </section>
 </main>
}
function Sidebar({user,page,open,onClose,onLogout}){return <><div className={'fixed inset-0 z-30 bg-navy-950/40 lg:hidden '+(open?'block':'hidden')} onClick={onClose}/><aside className={'fixed inset-y-0 left-0 z-40 flex w-[242px] flex-col overflow-y-auto bg-navy-900 text-slate-200 transition-transform lg:translate-x-0 '+(open?'translate-x-0':'-translate-x-full')}><div className="border-b border-white/10 px-5 py-6 text-white"><Brand/></div><nav className="flex-1 space-y-1 px-3 py-5" aria-label="Main navigation"><p className="mb-3 px-3 text-[11px] font-bold tracking-[.15em] text-slate-400">MENU</p>{menuFor(user.role).map(key=>{const Icon=routeIcons[key];return <Link onClick={onClose} key={key} href={key==='dashboard'?'/':'/'+key} aria-current={page===key?'page':undefined} className={'flex min-h-10 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium '+(page===key?'bg-[#225744] text-white':'hover:bg-white/10 hover:text-white')}><Icon size={18}/>{user.role==='student'&&key==='registrations'?'My Registrations':label(key)}</Link>})}<p className="!mt-6 mb-3 px-3 text-[11px] font-bold tracking-[.15em] text-slate-400">ACCOUNT</p>{['profile','settings'].map(key=>{const Icon=routeIcons[key];return <Link key={key} href={'/'+key} onClick={onClose} aria-current={page===key?'page':undefined} className={'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm '+(page===key?'bg-[#225744] text-white':'hover:bg-white/10')}><Icon size={18}/>{label(key)}</Link>})}<button onClick={onLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-white/10"><LogOut size={18}/>Logout</button></nav><div className="flex items-center gap-3 border-t border-white/10 p-4"><Avatar name={user.name}/><div className="min-w-0"><p className="truncate text-sm font-semibold text-white">{user.name}</p><p className="text-xs text-slate-400">{roleName(user.role)} panel</p></div></div></aside></>}
function Header({user,page,onMenu,onSearch}){const[q,setQ]=useState('');return <header className="sticky top-0 z-20 flex min-h-[72px] flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-7"><div className="flex items-center gap-2 text-sm"><button className="icon-btn lg:hidden" onClick={onMenu} aria-label="Open sidebar"><Menu size={20}/></button><span className="hidden text-slate-500 sm:inline">Pages</span><ChevronRight size={15} className="hidden text-slate-400 sm:inline"/><strong>{label(page)}</strong></div><div className="flex items-center gap-2.5"><form onSubmit={e=>{e.preventDefault();if(q.trim())onSearch(q.trim())}} className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 md:flex"><Search size={17} className="text-slate-400"/><input aria-label="Search records" className="w-32 bg-transparent text-sm outline-none" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search anything…"/></form><Link className="icon-btn" href="/announcements" aria-label="Announcements"><Bell size={18}/></Link><span className="rounded-lg bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-forest-800">{roleName(user.role)} Panel</span><Link className="flex items-center gap-2" href="/profile"><Avatar name={user.name}/><div className="hidden xl:block"><p className="max-w-[150px] truncate text-xs font-semibold">{user.name}</p><p className="text-xs text-slate-500">{roleName(user.role)}</p></div></Link></div></header>}
function FormModal({resource,row,user,data,recipients,onClose,onSave}){const cfg=definitions[resource];let fields=cfg.fields;if(resource==='registrations'&&user.role==='teacher')fields=fields.filter(f=>f.key==='status');if(resource==='messages'&&user.role!=='admin')fields=fields.filter(f=>!['date','status'].includes(f.key));const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const getOptions=f=>f.type==='ref'?(f.options==='recipients'?recipients:data[f.options]||[]).map(x=>({value:x.id,label:x.name||(x.studentName+' — '+x.eventName)})):(f.options||[]).map(x=>({value:x,label:x}));
 const defaultVal=f=>row?.[f.key]??(f.type==='date'?dateISO(new Date()):f.key==='time'?'10:00 AM':f.key==='capacity'?100:'');
 async function submit(e){e.preventDefault();setBusy(true);setError('');try{const body=Object.fromEntries(new FormData(e.currentTarget));if(body.password==='')delete body.password;await onSave(resource,row?.id,body);onClose()}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <Modal title={(row?'Edit ':'Add ')+cfg.single} onClose={onClose}><form onSubmit={submit} className="space-y-4"><ErrorBox error={error}/>{fields.map(f=><label className="field" key={f.key}>{f.label}{['ref','select'].includes(f.type)?<select className="control" name={f.key} defaultValue={defaultVal(f)} required><option value="" disabled>Select {f.label.toLowerCase()}</option>{getOptions(f).map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:f.type==='textarea'?<textarea className="control min-h-24" name={f.key} defaultValue={defaultVal(f)} required maxLength={3000}/>:<input className="control" name={f.key} defaultValue={f.key==='password'?'':defaultVal(f)} type={f.type} required={f.key!=='password'} min={f.type==='number'?(f.key==='marks'?0:1):undefined} max={f.key==='marks'?100:undefined} minLength={f.key==='password'?12:undefined} maxLength={f.key==='password'?128:undefined} autoComplete={f.key==='password'?'new-password':undefined}/>} {f.key==='password'&&<small className="text-xs text-slate-500">{row?'Supply a new password to create or reset an account.':'Enter a password to enable login access.'}</small>}</label>)}<div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}>{busy?'Saving…':row?'Save changes':'Create '+cfg.single}</Button></div></form></Modal>
}
function DetailModal({resource,row,onClose,onEdit,user}){const fields=definitions[resource].fields.filter(f=>f.key!=='password');if(resource==='announcements')fields.push({key:'authorId',label:'Author'});if(resource==='messages')fields.push({key:'senderId',label:'Sender'});return <Modal title={row.name||definitions[resource].label} onClose={onClose}><dl className="space-y-4">{fields.map(f=><div key={f.key}><dt className="text-xs font-medium text-slate-500">{f.label}</dt><dd className="mt-1 break-words text-sm font-medium">{f.key==='status'?<Status value={row.status}/>:readable(row,f.key)}</dd></div>)}</dl><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Close</Button>{canEdit(user.role,resource)&&<Button onClick={onEdit}><Pencil size={15}/>Edit</Button>}</div></Modal>}
function TablePage({resource,rows,user,onAdd,onDetails,onEdit,onDelete}){const[filter,setFilter]=useState('');const cfg=definitions[resource];const match=rows.filter(r=>Object.values(r).some(v=>String(v).toLowerCase().includes(filter.toLowerCase())));return <><PageHead title={user.role==='student'&&resource==='registrations'?'My Registrations':resource==='registrations'?'Manage Registrations':cfg.label} description={cfg.description}>{canCreate(user.role,resource)&&<Button onClick={onAdd}><Plus size={17}/>Add {cfg.single}</Button>}</PageHead><section className="panel overflow-hidden !p-0"><div className="flex flex-wrap items-center justify-between gap-3 p-4"><strong className="text-sm">{cfg.label} list</strong><div className="flex w-full items-center gap-2 rounded-lg border border-slate-200 p-2.5 sm:w-64"><Search size={16} className="text-slate-400"/><input value={filter} onChange={e=>setFilter(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none" placeholder={'Search '+resource+'…'} aria-label={'Filter '+resource}/></div></div><div className="overflow-x-auto"><table className="w-full text-left"><thead><tr>{cfg.columns.map(k=><th className="table-th" key={k}>{cfg.fields.find(f=>f.key===k)?.label||({authorId:'Author',senderId:'Sender'}[k]||k)}</th>)}<th className="table-th">Actions</th></tr></thead><tbody>{match.map(row=><tr key={row.id}>{cfg.columns.map((k,i)=><td key={k} className="table-td">{k==='status'?<Status value={row.status}/>:i===0&&['students','teachers','parents'].includes(resource)?<div className="flex min-w-[140px] items-center gap-2"><Avatar name={row.name} size="h-8 w-8"/><strong>{row.name}</strong></div>:readable(row,k)}</td>)}<td className="table-td"><div className="flex gap-1.5"><button className="icon-btn !h-8 !w-8" aria-label="View details" onClick={()=>onDetails(resource,row)}><Eye size={15}/></button>{canEdit(user.role,resource)&&<button className="icon-btn !h-8 !w-8" aria-label="Edit record" onClick={()=>onEdit(resource,row)}><Pencil size={15}/></button>}{canDelete(user.role,resource,row)&&<button className="icon-btn !h-8 !w-8" aria-label="Delete record" onClick={()=>onDelete(resource,row)}><Trash2 size={15}/></button>}</div></td></tr>)}{!match.length&&<tr><td colSpan={cfg.columns.length+1} className="p-10 text-center text-sm text-slate-500">No records found.</td></tr>}</tbody></table></div><div className="border-t border-slate-100 p-4 text-xs text-slate-500">Showing {match.length} of {rows.length} records</div></section></>}
function EventsPage({events,registrations,user,onAdd,onDetails,onEdit,onDelete,onRegister}){return <><PageHead title="Events" description={user.role==='teacher'?'Manage participation for your assigned events.':'Explore upcoming college events and registration details.'}>{user.role==='admin'&&<Button onClick={onAdd}><Plus size={17}/>Create event</Button>}</PageHead><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{events.map((e,i)=>{const existing=registrations.find(r=>r.eventId===e.id&&r.studentId===user.recordId);return <article key={e.id} className="panel flex flex-col gap-4"><div className="flex items-center gap-3"><DateBlock event={e} index={i}/><div><h2 className="panel-title">{e.name}</h2><p className="text-xs text-slate-500">{e.category}</p></div></div><div><Status value={e.status}/></div><div className="space-y-2 text-sm text-slate-600"><p className="flex items-center gap-2"><CalendarDays size={16}/>{readable(e,'date')}</p><p className="flex items-center gap-2"><Clock size={16}/>{e.time}</p><p className="flex items-center gap-2"><MapPin size={16}/>{e.venue}</p><p className="flex items-center gap-2"><GraduationCap size={16}/>{e.teacherName||'Coordinator'}</p><p className="flex items-center gap-2"><Users size={16}/>{user.role==='student'?'Capacity: '+e.capacity:registrations.filter(r=>r.eventId===e.id&&r.status==='Approved').length+' / '+e.capacity+' approved'}</p></div><div className="mt-auto flex flex-wrap items-center gap-2"><Button variant="secondary" onClick={()=>onDetails('events',e)}>View details</Button>{user.role==='admin'&&<><button className="icon-btn" aria-label="Edit event" onClick={()=>onEdit('events',e)}><Pencil size={17}/></button><button className="icon-btn" aria-label="Delete event" onClick={()=>onDelete('events',e)}><Trash2 size={17}/></button></>}{user.role==='student'&&(existing?<Status value={existing.status}/>:e.status==='Upcoming'&&e.date>=dateISO(new Date())?<Button onClick={()=>onRegister(e)}>Register</Button>:null)}</div></article>})}</div>{!events.length&&<div className="panel text-center text-sm text-slate-500">No events found.</div>}</>}
function Announcements({rows,user,onAdd,onDetails,onEdit,onDelete}){return <><PageHead title="Announcements" description="College notices and important updates.">{user.role==='admin'&&<Button onClick={onAdd}><Plus size={17}/>New announcement</Button>}</PageHead><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rows.map(a=><article key={a.id} className="panel flex flex-col gap-3"><div><Status value={a.status}/></div><h2 className="panel-title">{a.name}</h2><p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">{a.description}</p><p className="text-xs text-slate-500">{a.authorName||'College administration'} · {readable(a,'date')}</p><div className="mt-auto flex items-center gap-2"><Button variant="secondary" onClick={()=>onDetails('announcements',a)}>View details</Button>{user.role==='admin'&&<><button className="icon-btn" aria-label="Edit announcement" onClick={()=>onEdit('announcements',a)}><Pencil size={17}/></button><button className="icon-btn" aria-label="Delete announcement" onClick={()=>onDelete('announcements',a)}><Trash2 size={17}/></button></>}</div></article>)}</div>{!rows.length&&<div className="panel text-center text-sm text-slate-500">No announcements yet.</div>}</>}
function Profile({user,onUser,notify,onSignOut}){const[error,setError]=useState(''),[busy,setBusy]=useState(false);async function save(e){e.preventDefault();setBusy(true);setError('');const form=e.currentTarget;try{const data=Object.fromEntries(new FormData(form));const response=await api('/account',{method:'PATCH',body:JSON.stringify(data)});onUser(response.user);notify('Profile saved')}catch(e){setError(e.message)}finally{setBusy(false)}}async function password(e){e.preventDefault();setBusy(true);setError('');try{await api('/account/password',{method:'PATCH',body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});notify('Password changed. Sign in again.');onSignOut()}catch(e){setError(e.message)}finally{setBusy(false)}}return <><PageHead title="My Profile" description="Manage your account details and password."/><div className="grid max-w-5xl gap-5 lg:grid-cols-2"><section className="panel"><div className="mb-5 flex items-center gap-3"><Avatar name={user.name} size="h-14 w-14"/><div><h2 className="panel-title">{user.name}</h2><p className="muted">{roleName(user.role)}</p></div></div><ErrorBox error={error}/><form onSubmit={save} className="mt-3 space-y-4"><label className="field">Full name<input name="name" defaultValue={user.name} required className="control"/></label><label className="field">Email address<input value={user.email} disabled className="control bg-slate-50"/></label><label className="field">Department<input name={user.role==='admin'?'department':undefined} defaultValue={user.department} disabled={user.role!=='admin'} required className="control"/></label><Button type="submit" disabled={busy}>Save profile</Button></form></section><section className="panel"><h2 className="mb-4 panel-title">Change password</h2><form onSubmit={password} className="space-y-4"><label className="field">Current password<input type="password" name="currentPassword" className="control" autoComplete="current-password" required/></label><label className="field">New password<input type="password" name="newPassword" className="control" autoComplete="new-password" minLength={12} maxLength={128} required/></label><Button type="submit" disabled={busy}>Update password</Button></form></section></div></>}
function SettingsPage({user,onUser,notify}){const[busy,setBusy]=useState(false),[error,setError]=useState('');async function submit(e){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);try{const settings=Object.fromEntries(['events','registrations','announcements'].map(k=>[k,f.has(k)]));const result=await api('/account/settings',{method:'PATCH',body:JSON.stringify(settings)});onUser(result.user);notify('Preferences saved');setError('')}catch(e){setError(e.message)}finally{setBusy(false)}}return <><PageHead title="Settings" description="Manage saved notification preferences."/><section className="panel max-w-xl"><h2 className="panel-title">Notification preferences</h2><p className="mt-1 text-xs text-slate-500">Preferences are stored in your account. Email or SMS delivery is not configured.</p><ErrorBox error={error}/><form onSubmit={submit}>{[['events','Event reminders'],['registrations','Registration updates'],['announcements','Announcements']].map(([k,name])=><label key={k} className="flex items-center justify-between border-b border-slate-100 py-4 text-sm font-medium">{name}<input type="checkbox" name={k} defaultChecked={user.settings?.[k]!==false} className="h-4 w-4 accent-forest-800"/></label>)}<div className="mt-5"><Button type="submit" disabled={busy}>Save preferences</Button></div></form></section></>}
function ConfirmModal({title,description,action,buttonText,onClose}){const[busy,setBusy]=useState(false),[error,setError]=useState('');const confirm=async()=>{setBusy(true);try{await action();onClose()}catch(e){setError(e.message)}finally{setBusy(false)}};return <Modal title={title} onClose={onClose}><div className="space-y-3"><ErrorBox error={error}/><p className="text-sm leading-6 text-slate-600">{description}</p><div className="flex justify-end gap-3"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={busy} onClick={confirm}>{busy?'Working…':buttonText}</Button></div></div></Modal>}

export default function CampusPortal(){
 const router=useRouter(),pathname=usePathname();const page=pathname?.split('/').filter(Boolean)[0]||'dashboard';
 const [user,setUser]=useState(null),[booting,setBooting]=useState(true),[data,setData]=useState({}),[recipients,setRecipients]=useState([]),[loadError,setLoadError]=useState(''),[loading,setLoading]=useState(false),[authError,setAuthError]=useState(''),[sidebar,setSidebar]=useState(false),[modal,setModal]=useState(null),[notice,setNotice]=useState('');
 const notify=useCallback(message=>{setNotice(message)},[]);
 useEffect(()=>{if(!notice)return;const t=window.setTimeout(()=>setNotice(''),3500);return()=>clearTimeout(t)},[notice]);
 const signOut=useCallback(()=>{setUser(null);setData({});setRecipients([]);setModal(null);router.replace('/')},[router]);
 const refresh=useCallback(async()=>{setLoading(true);setLoadError('');try{const result=await api('/dashboard');setData(result.data);setRecipients(result.recipients)}catch(e){if(e.status===401){signOut();return}setLoadError(e.message);throw e}finally{setLoading(false)}},[signOut]);
 useEffect(()=>{let active=true;api('/auth/me').then(r=>{if(active)setUser(r.user)}).catch(e=>{if(active&&e.status!==401)setAuthError(e.message)}).finally(()=>{if(active)setBooting(false)});return()=>{active=false}},[]);
 useEffect(()=>{if(user)refresh().catch(()=>{})},[user?.id,refresh]);
 useEffect(()=>{if(user&&![...menuFor(user.role),'profile','settings'].includes(page))router.replace('/')},[page,user,router]);
 useEffect(()=>setSidebar(false),[pathname]);
 const onSuccess=u=>{setUser(u);setAuthError('');router.replace('/')};
 const onDetails=(resource,row)=>setModal({kind:'details',resource,row});
 const onEdit=(resource,row)=>setModal({kind:'form',resource,row});
 const onAdd=resource=>setModal({kind:'form',resource});
 const onDelete=(resource,row)=>setModal({kind:'confirm',title:'Delete '+definitions[resource].single+'?',description:'This removes the record from the database. Linked records may prevent deletion.',buttonText:'Delete',action:async()=>{await api('/'+resource+'/'+row.id,{method:'DELETE'});await refresh().catch(()=>{});notify('Record deleted')}});
 const onRegister=e=>setModal({kind:'confirm',title:'Register for '+e.name+'?',description:'Your registration will be submitted for approval.',buttonText:'Register',action:async()=>{await api('/registrations',{method:'POST',body:JSON.stringify({eventId:e.id})});await refresh().catch(()=>{});notify('Registration submitted')}});
 const onSave=async(resource,id,body)=>{await api('/'+resource+(id?'/'+id:''),{method:id?'PATCH':'POST',body:JSON.stringify(body)});await refresh().catch(()=>{});notify(id?'Changes saved':'Record created')};
 const onLogout=()=>setModal({kind:'confirm',title:'Sign out?',description:'You can sign in again with your college account.',buttonText:'Sign out',action:async()=>{await api('/auth/logout',{method:'POST'});signOut()}});
 const search=q=>setModal({kind:'search',query:q,matches:Object.entries(data).flatMap(([resource,rows])=>rows.filter(row=>Object.values(row).some(v=>String(v).toLowerCase().includes(q.toLowerCase()))).map(row=>({resource,row}))).slice(0,40)});
 const onUser=u=>{setUser(u);refresh().catch(()=>{})};
 if(booting)return <div className="grid min-h-screen place-items-center"><div className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle className="animate-spin" size={20}/>Loading CampusEvents</div></div>;
 if(!user)return <AuthScreen onSuccess={onSuccess} initialError={authError}/>;
 const allowed=[...menuFor(user.role),'profile','settings'].includes(page);
 return <div className="min-h-screen"><Sidebar user={user} page={page} open={sidebar} onClose={()=>setSidebar(false)} onLogout={onLogout}/><div className="flex min-h-screen flex-col lg:ml-[242px]"><Header user={user} page={page} onMenu={()=>setSidebar(true)} onSearch={search}/><main className="flex-1 p-4 sm:p-7">
 {loadError&&<div className="mb-4"><ErrorBox error={loadError}/><button className="link-button mt-2" onClick={()=>refresh().catch(()=>{})}>Retry</button></div>}
 {loading&&!Object.keys(data).length?<div className="panel text-sm text-slate-500">Loading your records…</div>:allowed&&page==='dashboard'?<><PageHead title={roleName(user.role)+' Dashboard'} description={'Welcome back, '+user.name+'. Here’s what’s happening at your college.'}>{user.role==='admin'?<Button onClick={()=>onAdd('events')}><Plus size={17}/>Create event</Button>:<Link href="/events" className="primary"><CalendarDays size={17}/>View events</Link>}</PageHead><Overview data={data} user={user} onDetails={onDetails}/></>:allowed&&page==='events'?<EventsPage events={data.events||[]} registrations={data.registrations||[]} user={user} onAdd={()=>onAdd('events')} onDetails={onDetails} onEdit={onEdit} onDelete={onDelete} onRegister={onRegister}/>:allowed&&page==='announcements'?<Announcements rows={data.announcements||[]} user={user} onAdd={()=>onAdd('announcements')} onEdit={onEdit} onDetails={onDetails} onDelete={onDelete}/>:allowed&&page==='profile'?<Profile user={user} onUser={onUser} notify={notify} onSignOut={signOut}/>:allowed&&page==='settings'?<SettingsPage user={user} onUser={onUser} notify={notify}/>:allowed&&definitions[page]?<TablePage key={page} resource={page} rows={data[page]||[]} user={user} onAdd={()=>onAdd(page)} onDetails={onDetails} onEdit={onEdit} onDelete={onDelete}/>:null}
 </main><footer className="p-4 text-center text-xs text-slate-400">College Event Management · GEC Arwal</footer></div>
 {modal?.kind==='form'&&<FormModal key={modal.resource+(modal.row?.id||'new')} resource={modal.resource} row={modal.row} user={user} data={data} recipients={recipients} onClose={()=>setModal(null)} onSave={onSave}/>}
 {modal?.kind==='details'&&<DetailModal resource={modal.resource} row={modal.row} user={user} onClose={()=>setModal(null)} onEdit={()=>onEdit(modal.resource,modal.row)}/>}
 {modal?.kind==='confirm'&&<ConfirmModal title={modal.title} description={modal.description} buttonText={modal.buttonText} action={modal.action} onClose={()=>setModal(null)}/>}
 {modal?.kind==='search'&&<Modal title={'Search results for “'+modal.query+'”'} onClose={()=>setModal(null)}><div className="space-y-2">{modal.matches.length?modal.matches.map(({resource,row})=><button key={resource+row.id} className="flex w-full items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3 text-left" onClick={()=>onDetails(resource,row)}><div><p className="text-sm font-semibold">{row.name||row.studentName||row.eventName||'Record'}</p><p className="text-xs text-slate-500">{label(resource)}</p></div><ChevronRight size={16}/></button>):<p className="muted">No matching records.</p>}</div></Modal>}
 {notice&&<div role="status" className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-forest-950 p-4 text-sm font-semibold text-white shadow-lg"><CheckCircle size={18}/>{notice}</div>}
 </div>
}
