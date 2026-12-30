import {models,User,MailJob} from '../models/index.js';
import {config,sendMail} from '../routes/password-reset.js';
async function enqueue(key,user,preference,subject,text){
 if(!user?.active||user.settings?.[preference]===false)return;
 await MailJob.updateOne({key},{$setOnInsert:{key,userId:user._id,preference,subject,text,state:'pending'}},{upsert:true});
}
export async function queueRegistration(row){
 const [user,event]=await Promise.all([User.findOne({role:'student',recordId:row.studentId,active:true}),models.events.findById(row.eventId)]);
 if(event)await enqueue('registration:'+row._id+':'+row.status+':'+row.updatedAt.getTime(),user,'registrations','Registration '+row.status,event.name+' — your registration is '+row.status+'. Visit the campus portal for details.');
}
export async function queueAnnouncement(row){
 for await(const user of User.find({active:true}).cursor())await enqueue('announcement:'+row._id,user,'announcements',row.name,row.description);
}
export async function queueReminders(){
 const tomorrow=new Date(Date.now()+86400000).toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
 for await(const event of models.events.find({status:'Upcoming',date:tomorrow}).cursor()){
  for await(const reg of models.registrations.find({eventId:event._id,status:'Approved'}).cursor()){
   const user=await User.findOne({role:'student',recordId:reg.studentId,active:true});
   await enqueue('reminder:'+event._id+':'+event.date+':'+reg._id,user,'events','Reminder: '+event.name,event.name+' is scheduled for '+event.date+' '+event.time+' at '+event.venue+'.');
  }
 }
}
let busy=false;
export async function processMail(){
 if(busy)return;busy=true;
 try{
  let settings;try{settings=config()}catch{return}
  await queueReminders();
  // Never automatically re-send an ambiguous delivery after a process crash.
  await MailJob.updateMany({state:'sending',nextAt:{$lt:new Date(Date.now()-600000)}},{$set:{state:'uncertain'}});
  for(let i=0;i<10;i++){
   const job=await MailJob.findOneAndUpdate({state:'pending',nextAt:{$lte:new Date()}},{$set:{state:'sending',nextAt:new Date()},$inc:{attempts:1}},{returnDocument:'after'});
   if(!job)break;
   const user=await User.findById(job.userId);
   if(!user?.active||user.settings?.[job.preference]===false){await MailJob.updateOne({_id:job._id},{$set:{state:'skipped'}});continue}
   try{await sendMail(settings,user.email,job.subject,job.text);await MailJob.updateOne({_id:job._id},{$set:{state:'sent'}})}
   catch(e){await MailJob.updateOne({_id:job._id},{$set:{state:'failed'}});console.error('Notification delivery failed:',e.code||e.name);}
  }
 }finally{busy=false}
}
export function startNotifications(){const run=()=>processMail().catch(e=>console.error('Notification worker:',e.name));setInterval(run,60000).unref();run()}
