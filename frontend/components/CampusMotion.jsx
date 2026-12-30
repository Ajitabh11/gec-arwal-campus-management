'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowUp,Pause,Play,RotateCcw} from 'lucide-react';
import './campus-motion.css';

const letters={G:[14,17,16,23,17,17,14],E:[31,16,16,30,16,16,31],C:[15,16,16,16,16,16,15],A:[14,17,17,31,17,17,17],R:[30,17,17,30,20,18,17],W:[17,17,17,21,21,21,10],L:[16,16,16,16,16,16,31]};
function pixelField(host,paused){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 host.append(canvas);
 let w,h,unit,cols,rows,marks=[],trail=new Map(),previous,frame,visible=false,disposed=false,engine,loading=false,last=0,nextDrop=0,restore=-5000;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function layout(){
  w=host.clientWidth;h=host.clientHeight;if(!w||!h)return;
  const d=Math.min(devicePixelRatio,2);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  unit=Math.min(w/62,h/15);cols=Math.floor(w/unit);rows=Math.floor(h/unit);marks=[];trail.clear();previous=null;restore=-5000;
  let left=(cols-51)/2;
  for(const char of 'GEC ARWAL'){
   if(char===' '){left+=4;continue}
   letters[char].forEach((v,y)=>{for(let x=0;x<5;x++)if(v&(16>>x))marks.push([left+x,(rows-7)/2+y,left>cols/2-6])});left+=6;
  }
  engine?.resize(w,h);draw(performance.now());
 }
 function draw(t){
  if(!unit)return;
  ctx.clearRect(0,0,w,h);
  const ox=(w-cols*unit)/2+unit/2,oy=(h-rows*unit)/2+unit/2;
  ctx.fillStyle='#92cabe40';
  for(let x=0;x<cols;x++)for(let y=0;y<rows;y++)ctx.fillRect(ox+x*unit-1,oy+y*unit-1,2,2);
  const cubes=[];
  function tile(x,y,size,color,z){
   const a=ox+x*unit,b=oy+y*unit,s=unit*size;
   if(engine)cubes.push([a,b,s,color,z]);
   else{ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(a-s/2,b-s/2,s,s,s*.2);ctx.fill()}
  }
  const rest=paused||reduce.matches;
  // Only the oldest cell can retire on a frame, even after a long render stall.
  if(trail.size&&t>=nextDrop){
   trail.delete(trail.keys().next().value);
   nextDrop=t+(trail.size>48?19:trail.size>24?32:52);
   if(!trail.size)restore=t+100;
  }
  if(!trail.size)marks.forEach(([x,y,green],i)=>{
   const f=rest?1:Math.max(0,Math.min(1,(t-restore-i*4)/170));
   if(f)tile(x,y,.79*f,green?'#79e4bd':'#f4fafb',(1-f)*.42);
  });
  let first=true;
  for(const [key,start] of trail){
   const elapsed=t-start;
   const f=first?Math.max(.16,Math.min(1,(nextDrop-t)/38)):1;
   tile(key%cols,Math.floor(key/cols),.85*f,elapsed<120?'#82f4cb':'#ffffff',.34*Math.exp(-elapsed/220)+(1-f)*.56);
   first=false;
  }
  engine?.paint(cubes);
 }
 function loop(t){frame=0;if(!visible||paused||reduce.matches||disposed||document.hidden)return;draw(t);if(!trail.size&&t-restore>marks.length*4+180)return;frame=requestAnimationFrame(loop)}
 function wake(){if(!frame&&visible&&!disposed)frame=requestAnimationFrame(loop)}
 function move(e){
  if(paused||reduce.matches||!unit)return;
  const rect=host.getBoundingClientRect(),x=Math.floor((e.clientX-rect.left-(w-cols*unit)/2)/unit),y=Math.floor((e.clientY-rect.top-(h-rows*unit)/2)/unit);
  if(x<0||y<0||x>=cols||y>=rows)return;
  const [a,b]=previous||[x,y],steps=Math.max(1,Math.abs(x-a),Math.abs(y-b));last=performance.now();
  if(previous&&x===a&&y===b)return;
  if(!trail.size)nextDrop=last+460;
  for(let i=1;i<=steps;i++){
   const key=Math.round(a+(x-a)*i/steps)+cols*Math.round(b+(y-b)*i/steps);
   trail.delete(key);trail.set(key,last);
  }
  previous=[x,y];wake()
 }
 function stop(){previous=null}
 function reset(){trail.clear();restore=-5000;last=-5000;stop();draw(performance.now())}
 function sync(){if(paused||reduce.matches){reset();return}wake();
  if(visible&&!loading&&!engine){loading=true;import('./CampusCubes').then(({createCubes})=>{
   if(disposed||reduce.matches)return;engine=createCubes(host);engine?.resize(w,h);draw(performance.now())
  }).catch(()=>{}).finally(()=>{loading=false})}
 }
 last=-5000;
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
 observer.observe(host);const resize=new ResizeObserver(layout);resize.observe(host);
 host.addEventListener('pointermove',move);host.addEventListener('pointerdown',move);host.addEventListener('pointerleave',stop);host.addEventListener('pointerup',stop);
 reduce.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);layout();
 return {reset,destroy(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();engine?.destroy();canvas.remove();host.removeEventListener('pointermove',move);host.removeEventListener('pointerdown',move);host.removeEventListener('pointerleave',stop);host.removeEventListener('pointerup',stop);reduce.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync)}}
}
export function CampusFooter(){
 const ref=useRef(),field=useRef(),[paused,setPaused]=useState(false);
 useEffect(()=>{field.current=pixelField(ref.current,paused);return()=>field.current.destroy()},[paused]);
 return <footer className="campus-foot"><div className="pixel-field" ref={ref} aria-hidden="true"/><div className="foot-links"><strong>GEC Arwal</strong><Link href="/events">Events</Link><Link href="/announcements">Announcements</Link><div><button className="draw-control" aria-label="Reset pixel drawing" onClick={()=>field.current?.reset()}><RotateCcw size={17}/></button><button className="draw-control" aria-label={paused?'Enable motion':'Pause motion'} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={17}/>:<Pause size={17}/>}</button><button aria-label="Back to top" onClick={()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}><ArrowUp size={19}/></button></div></div></footer>
}
const hints={'/':'View campus overview','/events':'Browse events and venues','/registrations':'Review registrations and passes','/messages':'Open messages','/teachers':'View faculty profiles','/students':'Browse student records','/profile':'Manage your profile','/settings':'Notification preferences','/announcements':'Read campus notices','/admin':'Reports, imports and audit log','/parents':'View guardian contacts','/subjects':'View assigned subjects','/exams':'View exam schedule','/results':'View results'};
export function CampusHints(){
 const tip=useRef();
 useEffect(()=>{
  let timer,active;
  function clear(){clearTimeout(timer);active=null;tip.current?.setAttribute('hidden','')}
  function show(e){
   if(e.pointerType==='touch')return;
   const node=e.target.closest?.('a,button');if(node===active)return;clear();if(!node||node.closest('dialog'))return;
   const hint=node.getAttribute('aria-label')||hints[node.getAttribute('href')]||node.getAttribute('title');
   if(!hint||hint===node.textContent.trim())return;active=node;
   timer=setTimeout(()=>{const el=tip.current;if(!el||!node.isConnected)return;el.textContent=hint;el.hidden=false;
    const b=node.getBoundingClientRect();el.style.left=Math.max(6,Math.min(innerWidth-el.offsetWidth-6,b.left+(b.width-el.offsetWidth)/2))+'px';el.style.top=(b.top>el.offsetHeight+12?b.top-el.offsetHeight-7:b.bottom+7)+'px'},350)
  }
  const events={pointerover:show,focusin:show,focusout:clear,pointerdown:clear,keydown:clear,scroll:clear,pointerleave:clear};
  for(const [key,fn] of Object.entries(events))document.addEventListener(key,fn,key==='scroll');
  return()=>{clear();for(const [key,fn] of Object.entries(events))document.removeEventListener(key,fn,key==='scroll')}
 },[]);
 return <span hidden ref={tip} role="tooltip" className="campus-tip"/>
}
