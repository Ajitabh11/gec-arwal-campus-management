export const departments=['CSE','ECE','Civil','Mechanical','Electrical','Administration','Other'];
const statuses=['Active','Inactive'];
const eventStatus=['Upcoming','Completed','Cancelled'];
const pubStatus=['Published','Draft'];
const regStatus=['Pending','Approved','Rejected'];
const f=(key,label,type='text',options)=>({key,label,type,options});
export const definitions={
 teachers:{label:'Teachers',single:'teacher',description:'Manage faculty and event coordinators.',fields:[f('name','Full name'),f('email','Email','email'),f('department','Department','select',departments),f('status','Status','select',statuses),f('password','Login password (optional)','password')],columns:['name','email','department','status']},
 students:{label:'Students',single:'student',description:'View and manage student records.',fields:[f('name','Full name'),f('email','Email','email'),f('department','Department','select',departments),f('year','Year','select',['1st','2nd','3rd','4th']),f('status','Status','select',statuses),f('password','Login password (optional)','password')],columns:['name','email','department','year','status']},
 parents:{label:'Parents',single:'parent',description:'Manage student guardian contacts.',fields:[f('name','Full name'),f('email','Email','email'),f('studentId','Student','ref','students'),f('status','Status','select',statuses)],columns:['name','studentId','email','status']},
 subjects:{label:'Subjects',single:'subject',description:'Browse subjects and assigned teachers.',fields:[f('name','Subject name'),f('department','Department','select',departments),f('teacherId','Teacher','ref','teachers'),f('status','Status','select',statuses)],columns:['name','department','teacherId','status']},
 exams:{label:'Exams',single:'exam',description:'Organize exam schedules.',fields:[f('name','Exam name'),f('subjectId','Subject','ref','subjects'),f('date','Date','date'),f('status','Status','select',eventStatus)],columns:['name','subjectId','date','status']},
 results:{label:'Results',single:'result',description:'View and publish examination results.',fields:[f('studentId','Student','ref','students'),f('subjectId','Subject','ref','subjects'),f('marks','Marks (out of 100)','number'),f('status','Status','select',pubStatus)],columns:['studentId','subjectId','marks','status']},
 events:{label:'Events',single:'event',description:'Plan college events and track participation.',fields:[f('name','Event name'),f('category','Category','select',['Technical','Cultural','Sports','Academic','Other']),f('date','Event date','date'),f('time','Time'),f('venue','Venue'),f('teacherId','Coordinator','ref','teachers'),f('capacity','Capacity','number'),f('status','Status','select',eventStatus),f('description','Description','textarea')],columns:['name','category','date','venue','teacherId','status']},
 registrations:{label:'Registrations',single:'registration',description:'Review event registrations and participation status.',fields:[f('studentId','Student','ref','students'),f('eventId','Event','ref','events'),f('date','Registration date','date'),f('status','Status','select',regStatus)],columns:['studentId','eventId','date','status']},
 messages:{label:'Messages',single:'message',description:'Communicate with college administration.',fields:[f('name','Subject'),f('recipientId','Recipient','ref','recipients'),f('description','Message','textarea'),f('date','Date','date'),f('status','Status','select',['Sent','Draft'])],columns:['name','senderId','recipientId','date','status']},
 announcements:{label:'Announcements',single:'announcement',description:'Keep the college community informed.',fields:[f('name','Title'),f('description','Announcement','textarea'),f('date','Date','date'),f('status','Status','select',pubStatus)],columns:['name','authorId','date','status']},
};
export const menuFor=role=>role==='admin'?['dashboard','teachers','students','parents','subjects','exams','results','events','registrations','messages','announcements']:role==='teacher'?['dashboard','students','subjects','exams','results','events','registrations','messages','announcements']:['dashboard','events','registrations','results','messages','announcements'];
export const canCreate=(role,key)=>role==='admin'||key==='messages';
export const canEdit=(role,key)=>role==='admin'||(role==='teacher'&&key==='registrations');
export const canDelete=(role,key,row)=>role==='admin'||(role==='student'&&key==='registrations'&&row.status==='Pending');
export const dateISO=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const dateValue=s=>new Date(s+'T12:00:00');
export function readable(row,key){if(key.endsWith('Id'))return row[key.replace(/Id$/,'Name')]||'—';if(key==='date')return row.date?dateValue(row.date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'—';return row[key]??'—'}
export const initials=s=>String(s||'User').split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase();
