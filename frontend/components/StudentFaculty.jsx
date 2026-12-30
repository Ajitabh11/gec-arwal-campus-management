'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,BookOpen,CalendarDays,Search,X} from 'lucide-react';
import {api} from './api';
import {initials,departments,readable} from './config';
import './student-faculty.css';

function Portrait({person,large=false}){
 const [failed,setFailed]=useState(false);
 const size=large?'h-24 w-24 text-2xl':'h-16 w-16 text-lg';
 return person.photoVersion&&!failed?<img src={'/api/faculty/'+person.id+'/photo?v='+encodeURIComponent(person.photoVersion)} loading="lazy" decoding="async" onError={()=>setFailed(true)} alt="" className={size+' shrink-0 rounded-full border-2 border-white object-cover shadow-sm'}/>:<span className={size+' grid shrink-0 place-items-center rounded-full bg-emerald-50 font-bold text-forest-800'}>{initials(person.name)}</span>
}
export default function StudentFaculty({teacherId}){
 const [search,setSearch]=useState(false),[query,setQuery]=useState(''),[department,setDepartment]=useState(''),[page,setPage]=useState(1);
 const [result,setResult]=useState(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const path=teacherId?'/faculty/'+encodeURIComponent(teacherId):'/faculty?'+new URLSearchParams({q:query.trim(),department,page});
 useEffect(()=>{
  const ctrl=new AbortController();
  setResult(null);setError('');
  const timer=setTimeout(()=>api(path,{signal:ctrl.signal}).then(r=>{if(!ctrl.signal.aborted)setResult(r)}).catch(e=>{if(!ctrl.signal.aborted)setError(e.message)}),query?320:0);
  return()=>{clearTimeout(timer);ctrl.abort()}
 },[path,retry]);
 const upcoming=result?.events||[];
 return <div className="space-y-5">
 {teacherId?<Link href="/teachers" className="secondary"><ArrowLeft size={16}/>All teachers</Link>:<header className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-extrabold tracking-tight text-navy-900">Teachers</h1>
 <div className="flex max-w-full flex-wrap items-center gap-2">
 {search&&<input autoFocus aria-label="Search teachers by name" className="control !w-48" placeholder="Teacher name" maxLength={60} value={query} onChange={e=>{setPage(1);setQuery(e.target.value)}}/>}
 <button className="icon-btn" aria-label={search?'Close search':'Search teachers'} onClick={()=>{setQuery('');setPage(1);setSearch(!search)}}>{search?<X size={17}/>:<Search size={18}/>}</button>
 <select aria-label="Filter department" className="control !w-auto" value={department} onChange={e=>{setPage(1);setDepartment(e.target.value)}}><option value="">All departments</option>{departments.map(d=><option key={d}>{d}</option>)}</select></div></header>}
 {error?<div role="alert" className="panel">{error} <button className="secondary" onClick={()=>setRetry(v=>v+1)}>Retry</button></div>:!result?<p className="muted" role="status">Loading faculty…</p>:teacherId?<div className="faculty-in space-y-5">
 <section className="flex flex-wrap items-center gap-5 rounded-2xl bg-gradient-to-r from-navy-900 to-forest-950 p-6 text-white"><Portrait person={result} large/><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-emerald-200">{result.department}</p><h1 className="my-1 break-words text-2xl font-bold">{result.name}</h1><p className="break-words text-sm">{[result.designation,result.qualification].filter(Boolean).join(' · ')}</p></div></section>
 <div className="grid gap-4 md:grid-cols-2"><section className="panel"><h2 className="panel-title flex items-center gap-2"><BookOpen size={18}/>Subjects</h2><div className="mt-4 flex flex-wrap gap-2">{result.subjects.length?result.subjects.map((s,i)=><span className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-forest-800" key={i}>{s}</span>):<p className="muted">No subjects listed.</p>}</div></section>
 <section className="panel"><h2 className="panel-title mb-3 flex items-center gap-2"><CalendarDays size={18}/>Upcoming events</h2>{upcoming.length?upcoming.map(e=><div className="border-t border-slate-100 py-3" key={e.id}><strong className="text-sm">{e.name}</strong><p className="muted">{readable(e,'date')} · {e.venue}</p></div>):<p className="muted">No upcoming events.</p>}</section></div></div>:<>
 <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{result.items.map((t,i)=><Link prefetch={false} key={t.id} href={'/teachers/'+t.id} className="faculty-card panel" style={{'--i':i}}>
 <div className="flex items-start justify-between"><Portrait person={t}/><ArrowUpRight size={19} className="text-forest-700"/></div>
 <h2 className="panel-title mt-4 break-words">{t.name}</h2><p className="muted mt-1 break-words">{t.designation||'Faculty member'}</p><span className="mt-4 inline-block rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-forest-800">{t.department}</span></Link>)}</div>
 {!result.items.length&&<p className="panel muted">No teachers found.</p>}
 {(page>1||result.more)&&<div className="flex items-center justify-end gap-3"><button className="secondary" disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><span className="muted">Page {page}</span><button className="secondary" disabled={!result.more} onClick={()=>setPage(page+1)}>Next</button></div>}</>}
 </div>
}
