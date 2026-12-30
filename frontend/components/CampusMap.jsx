'use client';
import {useRef,useEffect,useState} from 'react';
import Link from 'next/link';
import {Users,GraduationCap,BookOpen,CalendarDays,ClipboardCheck,Megaphone,MessageCircle,ChartColumn,Landmark,UserRound,Pin,PinOff} from 'lucide-react';
import './campus-map.css';
const items={
 students:['Students',Users],teachers:['Teachers',GraduationCap],subjects:['Subjects',BookOpen],
 results:['Results',ChartColumn],events:['Events',CalendarDays],registrations:['Registrations',ClipboardCheck],
 announcements:['Notices',Megaphone],messages:['Messages',MessageCircle],profile:['Profile',UserRound]
};
const left={admin:['teachers','students','subjects'],teacher:['students','subjects','results'],student:['teachers','results','messages']};
export default function CampusMap({role,data}){
 const box=useRef(null),[pin,setPin]=useState(false),[step,setStep]=useState(0),[lit,setLit]=useState(-1);
 useEffect(()=>{
  const el=box.current,reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,timer=0,current=0,target=0;
  function advance(){
   timer=0;if(current===target)return;
   current+=Math.sign(target-current);setStep(current);
   if(current!==target)timer=setTimeout(advance,155);
  }
  function read(){
   frame=0;const top=el.getBoundingClientRect().top;
   if(pin||reduce.matches||el.matches(':focus-within')||top>innerHeight){
    clearTimeout(timer);timer=0;target=current=0;setStep(0);return;
   }
   const start=top+window.scrollY;
   target=Math.min(7,Math.max(0,Math.floor((start-top)/(Math.max(24,(start-30)/7)))));
   if(!timer)advance();
  }
  function queue(){if(!frame)frame=requestAnimationFrame(read)}
  addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);
  reduce.addEventListener('change',queue);el.addEventListener('focusin',queue);el.addEventListener('focusout',queue);read();
  return()=>{clearTimeout(timer);cancelAnimationFrame(frame);removeEventListener('scroll',queue);removeEventListener('resize',queue);reduce.removeEventListener('change',queue);el.removeEventListener('focusin',queue);el.removeEventListener('focusout',queue)}
 },[pin]);
 const entries=[...left[role]||left.student,'events','registrations','announcements'];
 return <section className="campus-map" aria-label="Campus shortcuts" ref={box}>
  <div className="map-top"><h2>Campus links</h2><button type="button" aria-pressed={pin} aria-label={pin?'Resume scroll animation':'Keep shortcuts visible'} onClick={()=>setPin(v=>!v)}>{pin?<PinOff size={16}/>:<Pin size={16}/>}</button></div>
  <nav aria-label="Dashboard shortcuts" className="map-board" onPointerLeave={()=>setLit(-1)}>
   <svg viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
   {entries.map((k,i)=>{
    const y=36+84*(i%3),side=i<3?-1:1,x=500+side*(i%3===1?350:260);
    const d='M500 120 C'+(500+side*150)+' 120 '+(x-side*150)+' '+y+' '+x+' '+y;
    return <g key={k} className={(step>i?'map-away ':'')+(lit===i?'active':'')}><path d={d}/><path className="signal" d={d} style={{animationDelay:-i*.45+'s'}}/></g>
   })}</svg>
   {entries.map((k,i)=>{
    const [label,Icon]=items[k],count=data[k]?.length;
    return <Link key={k} href={'/'+k} className={'map-node '+(step>i?'map-away':'')} style={{'--x':(i<3?(i===1?15:24):(i===4?85:76))+'%','--y':(15+35*(i%3))+'%'}} onPointerEnter={()=>setLit(i)} onPointerLeave={()=>setLit(-1)} onFocus={()=>setLit(i)} onBlur={()=>setLit(-1)}>
     <span><Icon size={19}/></span><strong>{label}</strong>{count!=null&&<small>{count}</small>}
    </Link>
   })}
   <div className={'map-hub '+(step>6?'map-away':'')}><Landmark size={25}/><strong>GEC Arwal</strong></div>
  </nav>
 </section>
}
