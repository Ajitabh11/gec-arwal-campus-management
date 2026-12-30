export const resources=['teachers','students','parents','subjects','exams','results','events','registrations','messages','announcements'];
const teacherReadable=['teachers','students','subjects','exams','results','events','registrations','messages','announcements'];
const studentReadable=['students','events','registrations','results','messages','announcements'];
export const canRead=(role,resource)=>resources.includes(resource)&&(role==='admin'||(role==='teacher'&&teacherReadable.includes(resource))||(role==='student'&&studentReadable.includes(resource)));
export function canWrite(role,resource,method){
 if(!resources.includes(resource))return false;
 if(role==='admin')return true;
 if(role==='teacher')return (resource==='registrations'&&method==='PATCH')||(resource==='messages'&&method==='POST');
 if(role==='student')return (resource==='registrations'&&['POST','DELETE'].includes(method))||(resource==='messages'&&method==='POST');
 return false;
}
export function registrationFields(role,input){
 if(role==='teacher')return Object.keys(input).length===1&&['Pending','Approved','Rejected'].includes(input.status);
 if(role==='student')return Object.keys(input).length===1&&typeof input.eventId==='string';
 return role==='admin';
}
