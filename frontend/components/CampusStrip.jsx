'use client';
import {useRef,useState} from 'react';
import Link from 'next/link';
import {X} from 'lucide-react';
import FooterSocial from './FooterSocial';
import './campus-strip.css';

const panels={
 About:['GEC Arwal Campus Management','Find college events, check registrations and read announcements in one place.','View events','/events'],
 Security:['Account security','Change your password from your profile. To report a security concern, message the administrator without sharing passwords or verification codes.','Open profile','/profile'],
 Privacy:['Profile visibility','Students can see active faculty names, photos, departments, qualifications, designations, subjects and upcoming events. Contact the administrator through Messages to request a correction.','Open messages','/messages'],
 Help:['Contact administration','Send a message to the college administrator with the page name and a description of the issue.','Open messages','/messages']
};
export default function CampusStrip(){
 const dialog=useRef(null),[panel,setPanel]=useState('About');
 const [title,body,label,url]=panels[panel];
 return <><div className="campus-strip">
 <nav aria-label="Portal information"><Link href="/developers" prefetch={false} className="mr-3 font-semibold text-emerald-200">Developers</Link>{Object.keys(panels).map(k=><button key={k} onClick={()=>{setPanel(k);dialog.current.showModal()}}>{k}</button>)}</nav>
 <FooterSocial/>
 <small>© {new Date().getFullYear()} GEC Arwal · All rights reserved.</small>

 </div>
 <dialog ref={dialog} className="m-auto w-[calc(100%-32px)] max-w-md rounded-2xl bg-white p-6 text-navy-900 shadow-xl" aria-labelledby="strip-title">
 <div className="flex items-center justify-between gap-3"><h2 id="strip-title" className="panel-title">{title}</h2><button className="icon-btn" aria-label="Close" onClick={()=>dialog.current.close()}><X size={17}/></button></div>
 <p className="my-5 text-sm leading-6 text-slate-600">{body}</p><Link href={url} className="primary" onClick={()=>dialog.current.close()}>{label}</Link>
 </dialog></>
}
