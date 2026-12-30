'use client';
import {useRef,useState} from 'react';
import {ArrowLeft,BookOpen,CalendarDays,Camera,ChevronLeft,ChevronRight,Eye,GraduationCap,Mail,MapPin,Pencil,Phone,Plus,Search,Trash2,Users,UserRound,X} from 'lucide-react';
import {api} from './api';
import {IconSearch} from './Upgrades';
import {departments,initials,readable} from './config';
import {Status} from './widgets';
const PAGE_SIZE=10;
const photoUrl=row=>row.photoVersion?`/api/teachers/${encodeURIComponent(row.id)}/photo?v=${encodeURIComponent(row.photoVersion)}`:'';
function TeacherPhoto({row,size='h-12 w-12'}){
 const src=photoUrl(row);const [failed,setFailed]=useState('');
 return src&&failed!==src?<img src={src} alt={`${row.name} portrait`} onError={()=>setFailed(src)} className={`${size} shrink-0 rounded-full border border-slate-200 bg-white object-cover`} loading="lazy"/>:<div aria-label={`${row.name} initials`} className={`${size} grid shrink-0 place-items-center rounded-full border border-emerald-100 bg-emerald-50 font-bold text-forest-800`}>{initials(row.name)}</div>
}
function Actions({row,editable,onView,onEdit,onDelete}){return <div className="flex items-center gap-1.5"><button type="button" className="icon-btn" aria-label={`View ${row.name}`} onClick={()=>onView(row)}><Eye size={17}/></button>{editable&&<><button type="button" className="icon-btn" aria-label={`Edit ${row.name}`} onClick={()=>onEdit(row)}><Pencil size={16}/></button><button type="button" className="icon-btn hover:!bg-red-50 hover:!text-red-700" aria-label={`Delete ${row.name}`} onClick={()=>onDelete(row)}><Trash2 size={16}/></button></>}</div>}
async function compressPortrait(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Select a JPG, PNG or WebP image.');
 if(file.size>10*1024*1024)throw new Error('Select a photo smaller than 10 MB.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth||!img.naturalHeight)throw new Error('Invalid image.');
  if(img.naturalWidth*img.naturalHeight>40_000_000)throw new Error('Image is too large. Choose a smaller image.');
  const canvas=document.createElement('canvas');const side=Math.min(img.naturalWidth,img.naturalHeight);const context=canvas.getContext('2d');
  for(const size of [384,320,256]){
   canvas.width=size;canvas.height=size;context.fillStyle='#ffffff';context.fillRect(0,0,size,size);context.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,size,size);
   for(const quality of [.85,.72,.58,.42]){const image=canvas.toDataURL('image/jpeg',quality);if(image.length<=Math.floor(40*1024/3)*4)return image;}
  }
  throw new Error('Could not compress this photo. Try a smaller one.');
 }finally{URL.revokeObjectURL(url)}
}
function PhotoEditor({row,onRefresh,notify}){
 const input=useRef(null);const [preview,setPreview]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[remove,setRemove]=useState(false);
 async function choose(e){const file=e.target.files?.[0];e.target.value='';if(!file)return;setBusy(true);setError('');setRemove(false);setPreview('');try{setPreview(await compressPortrait(file))}catch(err){setError(err.message)}finally{setBusy(false)}}
 async function save(photo){setBusy(true);setError('');try{await api(`/teachers/${row.id}/photo`,{method:'PATCH',body:JSON.stringify({photo})});setPreview('');setRemove(false);await onRefresh();notify(photo?'Teacher photo updated':'Teacher photo removed')}catch(err){setError(err.message)}finally{setBusy(false)}}
 return <div className="mt-4 space-y-3">
  <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={choose} aria-label="Choose teacher portrait"/>
  {error&&<p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
  {preview?<div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3"><img src={preview} alt="New portrait preview" className="h-16 w-16 rounded-full object-cover"/><div className="flex flex-wrap gap-2"><button className="primary" disabled={busy} onClick={()=>save(preview)}>Save photo</button><button className="secondary" disabled={busy} onClick={()=>setPreview('')}>Cancel</button></div></div>:<div className="flex flex-wrap gap-2"><button type="button" disabled={busy} className="secondary" onClick={()=>input.current?.click()}><Camera size={16}/>{busy?'Preparing…':row.photoVersion?'Change photo':'Upload photo'}</button>{row.photoVersion&&<button type="button" disabled={busy} className="secondary" onClick={()=>setRemove(true)}><Trash2 size={16}/>Remove</button>}</div>}
  {remove&&<div className="flex flex-wrap items-center gap-2 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-800"><span>Remove this portrait?</span><button className="primary" disabled={busy} onClick={()=>save(null)}>Remove photo</button><button className="secondary" onClick={()=>setRemove(false)}>Cancel</button></div>}
  <p className="text-xs text-slate-500">JPG, PNG or WebP · Images are resized and stored in the database.</p>
 </div>
}
function Info({icon:Icon,label,value}){return <div className="min-w-0 border-b border-slate-100 py-3"><dt className="flex items-center gap-2 text-xs font-medium text-slate-500">{Icon&&<Icon size={15}/>} {label}</dt><dd className="mt-1.5 break-words text-sm font-semibold text-navy-900">{value||'Not provided'}</dd></div>}
function Metric({icon:Icon,label,value}){return <div className="panel flex items-center gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-emerald-50 text-forest-800"><Icon size={20}/></div><div><p className="text-2xl font-bold text-navy-900">{value}</p><p className="text-xs text-slate-500">{label}</p></div></div>}
function TeacherProfile({row,data,editable,onBack,onEdit,onRefresh,notify}){
 const subjects=(data.subjects||[]).filter(s=>s.teacherId===row.id);
 const events=(data.events||[]).filter(e=>e.teacherId===row.id).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const eventIds=new Set(events.map(e=>e.id));const regs=(data.registrations||[]).filter(r=>eventIds.has(r.eventId));
 const upcoming=events.filter(e=>e.status==='Upcoming');
 return <div className="space-y-5">
  <div className="flex flex-wrap items-center justify-between gap-3"><button className="secondary" onClick={onBack}><ArrowLeft size={17}/>All teachers</button>{editable&&<button className="primary" onClick={()=>onEdit(row)}><Pencil size={16}/>Edit details</button>}</div>
  <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-panel">
   <div className="flex flex-col gap-4 bg-gradient-to-r from-navy-900 to-forest-950 p-6 text-white sm:flex-row sm:items-center sm:p-7"><TeacherPhoto row={row} size="h-24 w-24 text-3xl"/><div className="min-w-0 flex-1"><p className="text-xs font-medium uppercase tracking-wider text-emerald-200">Faculty profile</p><h1 className="mt-1 break-words text-3xl font-extrabold tracking-tight">{row.name}</h1><p className="mt-1 text-sm text-slate-200">{row.designation||'Faculty member'} · {row.department}</p><p className="mt-2 break-all text-sm text-emerald-100">{row.email}</p></div><div className="self-start"><Status value={row.status}/></div></div>
   {editable&&<div className="px-5 pb-4"><PhotoEditor key={row.id} row={row} onRefresh={onRefresh} notify={notify}/></div>}
  </section>
  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3"><Metric icon={BookOpen} label="Assigned subjects" value={subjects.length}/><Metric icon={CalendarDays} label="Coordinated events" value={events.length}/><Metric icon={Users} label="Event registrations" value={regs.length}/></div>
  <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
   <section className="panel"><h2 className="panel-title">Faculty information</h2><dl className="mt-2 grid gap-x-5 sm:grid-cols-2"><Info icon={UserRound} label="Employee ID" value={row.employeeId}/><Info icon={GraduationCap} label="Department" value={row.department}/><Info icon={UserRound} label="Designation" value={row.designation}/><Info icon={GraduationCap} label="Qualification" value={row.qualification}/><Info icon={Mail} label="Email address" value={row.email}/><Info icon={Phone} label="Contact number" value={row.phone}/></dl><h3 className="mt-5 text-sm font-bold text-navy-900">About</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{row.bio||'No faculty biography has been added.'}</p></section>
   <div className="space-y-5"><section className="panel"><div className="flex items-center justify-between gap-2"><h2 className="panel-title">Coordinated events</h2><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-forest-800">{upcoming.length} upcoming</span></div><div className="mt-3 divide-y divide-slate-100">{events.length?events.map(e=><div key={e.id} className="flex items-start gap-3 py-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-emerald-50 text-forest-800"><CalendarDays size={19}/></div><div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold text-navy-900">{e.name}</p><p className="mt-1 text-xs text-slate-500">{readable(e,'date')} · {e.time}</p><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={13}/>{e.venue}</p></div><Status value={e.status}/></div>):<p className="py-4 text-sm text-slate-500">No coordinated events.</p>}</div></section>
   <section className="panel"><h2 className="panel-title">Assigned subjects</h2><div className="mt-3 divide-y divide-slate-100">{subjects.length?subjects.map(s=><div key={s.id} className="flex items-center justify-between gap-3 py-3"><div className="flex min-w-0 items-center gap-2 text-sm font-medium text-navy-900"><BookOpen size={17} className="shrink-0 text-forest-700"/><span className="break-words">{s.name}</span></div><Status value={s.status}/></div>):<p className="py-4 text-sm text-slate-500">No subjects assigned.</p>}</div></section></div>
  </div>
 </div>
}
export default function TeacherDirectory({rows,data,user,teacherId,onView,onBack,onAdd,onEdit,onDelete,onRefresh,notify,loading}){
 const [query,setQuery]=useState(''),[department,setDepartment]=useState(''),[page,setPage]=useState(1);
 const editable=user.role==='admin';
 if(teacherId){const teacher=rows.find(r=>r.id===teacherId);if(!teacher)return <div className="panel space-y-3"><p className="text-sm text-slate-600">{loading?'Loading teacher profile…':'Teacher profile not found.'}</p><button className="secondary" onClick={onBack}><ArrowLeft size={16}/>All teachers</button></div>;return <TeacherProfile key={teacher.id} row={teacher} data={data} editable={editable} onBack={onBack} onEdit={onEdit} onRefresh={onRefresh} notify={notify}/>}
 const matches=rows.filter(r=>(!department||r.department===department)&&[r.name,r.email,r.employeeId,r.designation,r.department,r.qualification].some(v=>String(v||'').toLowerCase().includes(query.trim().toLowerCase())));
 const pages=Math.max(1,Math.ceil(matches.length/PAGE_SIZE));const current=Math.min(page,pages);const shown=matches.slice((current-1)*PAGE_SIZE,current*PAGE_SIZE);
 return <div className="space-y-5"><header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-extrabold tracking-tight text-navy-900">Teachers</h1><p className="mt-1 text-sm text-slate-500">Faculty directory and event coordinators.</p></div>{editable&&<button className="primary" onClick={onAdd}><Plus size={18}/>Add teacher</button>}</header>
 <section className="panel overflow-hidden !p-0"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5"><h2 className="panel-title">Faculty directory <span className="ml-1 text-xs font-medium text-slate-500">({rows.length})</span></h2><div className="flex w-full flex-wrap gap-2 sm:w-auto"><IconSearch value={query} onChange={v=>{setQuery(v);setPage(1)}} placeholder="Search faculty"/><select className="control !w-auto max-w-full" value={department} onChange={e=>{setDepartment(e.target.value);setPage(1)}} aria-label="Filter department"><option value="">All departments</option>{departments.map(d=><option key={d}>{d}</option>)}</select></div></div>
 <div className="hidden overflow-x-auto md:block"><table className="w-full text-left"><thead><tr>{['Faculty member','Employee ID','Department','Designation','Status','Actions'].map(h=><th key={h} className="table-th">{h}</th>)}</tr></thead><tbody>{shown.map(r=><tr key={r.id} className="hover:bg-emerald-50/30"><td className="table-td"><button onClick={()=>onView(r)} className="flex min-w-[180px] items-center gap-3 text-left hover:text-forest-700"><TeacherPhoto row={r}/><span><strong className="block text-sm">{r.name}</strong><span className="block break-all text-xs text-slate-500">{r.email}</span></span></button></td><td className="table-td">{r.employeeId||'—'}</td><td className="table-td">{r.department}</td><td className="table-td">{r.designation||'—'}</td><td className="table-td"><Status value={r.status}/></td><td className="table-td"><Actions row={r} editable={editable} onView={onView} onEdit={onEdit} onDelete={onDelete}/></td></tr>)}</tbody></table></div>
 <div className="divide-y divide-slate-100 md:hidden">{shown.map(r=><article key={r.id} className="space-y-3 p-4"><button className="flex w-full items-center gap-3 text-left" onClick={()=>onView(r)}><TeacherPhoto row={r}/><span className="min-w-0 flex-1"><strong className="block text-navy-900">{r.name}</strong><span className="block break-all text-xs text-slate-500">{r.email}</span></span><ChevronRight size={18} className="shrink-0 text-slate-400"/></button><div className="flex items-center justify-between gap-2"><span className="text-xs text-slate-600">{r.department}{r.designation?' · '+r.designation:''}</span><Status value={r.status}/></div><Actions row={r} editable={editable} onView={onView} onEdit={onEdit} onDelete={onDelete}/></article>)}</div>
 {!shown.length&&<p className="p-10 text-center text-sm text-slate-500">No teachers match your search.</p>}
 <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4"><span className="text-xs text-slate-500">{matches.length?`${(current-1)*PAGE_SIZE+1}–${Math.min(current*PAGE_SIZE,matches.length)} of ${matches.length}`:'0 teachers'}</span><div className="flex items-center gap-2"><button className="icon-btn" aria-label="Previous page" disabled={current===1} onClick={()=>setPage(current-1)}><ChevronLeft size={17}/></button><span className="text-xs text-slate-600">{current} / {pages}</span><button className="icon-btn" aria-label="Next page" disabled={current===pages} onClick={()=>setPage(current+1)}><ChevronRight size={17}/></button></div></div>
 </section></div>
}
