'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,ArrowLeft,ArrowRight,Github,Linkedin,Globe,Mail,X,Code2,Database,PenTool,Layers} from 'lucide-react';
import {developers} from './teamData';
import './developers.css';

const styles=[
 ['#0b2741','#71f2cf',Code2],
 ['#083936','#b2ef98',Database],
 ['#172d51','#9bcfff',PenTool],
 ['#10353d','#80efe7',Layers]
];
const theme=i=>({'--ink':styles[i][0],'--aqua':styles[i][1],'--delay':i*65+'ms'});
// Four parametric shapes projected from 3D. No WebGL context or network asset needed.
function points(i){
 const list=[],tau=2*Math.PI;
 for(let a=0;a<80;a++)for(let b=0;b<16;b++){
  const u=a*tau/80,v=b*tau/16,s=Math.sin,c=Math.cos;
  if(i===0){const r=0.62+.24*c(v),k=v+u*2;list.push([r*c(u),r*s(u),.26*s(k)+.22*s(3*u)])}
  if(i===1){const k=(a*16+b),y=1-2*(k+.5)/1280,r=Math.sqrt(1-y*y)*(.76+.09*s(14*y));list.push([r*c(k*2.4),.81*y,r*s(k*2.4)])}
  if(i===2){const r=.51+.23*c(3*u)+.13*c(v);list.push([r*c(2*u),r*s(2*u),.32*s(3*u)+.13*s(v)])}
  if(i===3){const r=.54+.13*c(v),k=2*u+(b%2)*Math.PI;list.push([r*c(k),1.54*(a/79-.5)+.11*s(v),r*s(k)])}
 }
 return list;
}
function Sculpture({i,active}){
 const ref=useRef(null);
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas.getContext('2d');if(!ctx)return;
  const data=points(i),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,start=0,prev=0;
  function paint(angle){
   const c=Math.cos,s=Math.sin,t=[.82,.34,.52,-.48][i];
   const projected=data.map(([x,y,z])=>{
    const a=x*c(angle)+z*s(angle),b=z*c(angle)-x*s(angle);
    return [a*c(t)-y*s(t),y*c(t)+a*s(t),b];
   }).sort((a,b)=>a[2]-b[2]);
   ctx.clearRect(0,0,480,400);
   for(const [x,y,z] of projected){
    const d=166/(1-z*.16);
    ctx.globalAlpha=Math.min(1,.61+.51*z);ctx.fillStyle=z>.56?'#edfffa':styles[i][1];
    ctx.beginPath();ctx.arc(240+x*d,200+y*d,2.45+1.25*z,0,Math.PI*2);ctx.fill()
   }
  }
  function play(now){
   if(!start)start=now;
   const f=Math.min(1,(now-start)/2200);
   if(now-prev>32||f===1){paint(.48+Math.PI*2*(.5-.5*Math.cos(Math.PI*f)));prev=now}
   if(f<1&&!reduce.matches&&!document.hidden)frame=requestAnimationFrame(play);
  }
  paint(.48);if(active&&!reduce.matches)frame=requestAnimationFrame(play);
  return()=>cancelAnimationFrame(frame)
 },[i,active]);
 return <canvas ref={ref} width="480" height="400" aria-hidden="true"/>
}
function Art({member,i,active}){
 const [failed,setFailed]=useState(false),Icon=styles[i][2];
 return <div className="team-art">
 {member.photo&&!failed?<img src={member.photo} alt="" loading="lazy" decoding="async" onError={()=>setFailed(true)}/>:<Sculpture i={i} active={active}/>}
 <span className="team-symbol"><Icon size={18}/></span></div>
}
function Card({member:m,i,onOpen}){
 const [active,set]=useState(false);
 function tilt(e){
  if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const el=e.currentTarget,r=el.getBoundingClientRect();
  el.style.setProperty('--rx',(0.5-(e.clientY-r.top)/r.height)*9+'deg');
  el.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*12+'deg');
 }
 return <button className="team-card" style={theme(i)} onPointerMove={tilt} onPointerEnter={()=>set(true)} onPointerLeave={()=>set(false)} onFocus={()=>set(true)} onBlur={()=>set(false)} onClick={onOpen}>
 <Art i={i} member={m} active={active}/>
 <span className="team-copy"><strong>{m.name||m.role}</strong>{m.name&&<span>{m.role}</span>}<span className="team-action">View profile <ArrowUpRight size={17}/></span></span>
 </button>
}
function Profile({index,setIndex,close}){
 const dialog=useRef(null),m=developers[index];
 useEffect(()=>{const d=dialog.current;d.showModal();return()=>d.close()},[]);
 useEffect(()=>{dialog.current.scrollTop=0},[index]);
 const links=[['GitHub',Github,m.github],['LinkedIn',Linkedin,m.linkedin],['Portfolio',Globe,m.portfolio]].filter(([, ,href])=>/^https:\/\//i.test(href));
 function shift(n){setIndex((index+n+developers.length)%developers.length)}
 return <dialog ref={dialog} className="team-dialog" aria-labelledby="member-title" onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}} onKeyDown={e=>{if(e.key==='ArrowRight')shift(1);if(e.key==='ArrowLeft')shift(-1)}}>
 <div><button className="team-close" aria-label="Close profile" onClick={close}><X size={19}/></button>
 <div key={index} className="team-detail" style={theme(index)} aria-live="polite">
 <Art i={index} member={m} active/>
 <div className="team-info">
 <h2 id="member-title">{m.name||m.role}</h2>
 {m.name&&<strong>{m.role}</strong>}
 {(m.department||m.batch)&&<p>{[m.department,m.batch].filter(Boolean).join(' · ')}</p>}
 {m.bio&&<p>{m.bio}</p>}
 {m.contribution&&<><h3>Contribution</h3><p>{m.contribution}</p></>}
 {m.skills?.length>0&&<><h3>Skills</h3><div className="team-tags">{m.skills.map(k=><span key={k}>{k}</span>)}</div></>}
 {(links.length>0||m.email)&&<div className="team-contacts">{links.map(([label,Icon,url])=><a key={label} href={url} target="_blank" rel="noopener noreferrer"><Icon size={16}/>{label}</a>)}{m.email&&<a href={'mailto:'+m.email}><Mail size={16}/>Email</a>}</div>}
 </div></div>
 <div className="team-step"><button onClick={()=>shift(-1)}><ArrowLeft size={16}/>Previous</button><span>{index+1} / {developers.length}</span><button onClick={()=>shift(1)}>Next<ArrowRight size={16}/></button></div>
 </div></dialog>
}
export default function Developers(){
 const [index,setIndex]=useState(null);
 return <section className="team-page">
 <h1>Meet the developers</h1>
 <p>GEC Arwal Campus Management</p>
 <div className="team-grid">{developers.map((m,i)=><Card key={i} i={i} member={m} onOpen={()=>setIndex(i)}/>)}</div>
 {index!==null&&<Profile index={index} setIndex={setIndex} close={()=>setIndex(null)}/>}
 </section>
}
