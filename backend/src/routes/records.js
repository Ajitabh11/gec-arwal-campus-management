import faculty from './faculty.js';
import express from 'express';
import {randomBytes} from 'node:crypto';
import {parseTeacherPhoto} from '../lib/teacher-photo.js';
import {models,User,Session} from '../models/index.js';
import {records,validateFields,validatePassword,objectId,currentDate,fail} from '../lib/validation.js';
import {canRead,canWrite,registrationFields,resources} from '../lib/policy.js';
import {authenticate} from '../lib/session.js';
import {queueRegistration,queueAnnouncement} from '../lib/notifications.js';
import {createLinkedAccount,syncLinkedAccount} from '../lib/accounts.js';
const router=express.Router();
router.use(authenticate);
router.use('/faculty',faculty);
const run=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const modelByName=name=>name==='User'?User:Object.values(models).find(m=>m.modelName===name);
function assertResource(resource){if(!Object.hasOwn(models,resource))fail(404,'Unknown resource.')}
export async function scope(user,resource){
 if(!canRead(user.role,resource))fail(403,'Access denied.');
 if(user.role==='admin')return {};
 if(resource==='messages')return {$or:[{senderId:user._id},{recipientId:user._id,status:'Sent'}]};
 if(resource==='announcements')return {status:'Published'};
 if(user.role==='student'){
  if(resource==='students')return {_id:user.recordId};
  if(resource==='events')return {status:{$in:['Upcoming','Completed']}};
  if(resource==='registrations'||resource==='results')return {studentId:user.recordId,...(resource==='results'?{status:'Published'}:{})};
 }
 if(user.role==='teacher'){
  if(resource==='teachers')return {_id:user.recordId};
  if(resource==='events'||resource==='subjects')return {teacherId:user.recordId};
  const [events,subjects]=await Promise.all([models.events.find({teacherId:user.recordId}).distinct('_id'),models.subjects.find({teacherId:user.recordId}).distinct('_id')]);
  if(resource==='registrations')return {eventId:{$in:events}};
  if(resource==='exams'||resource==='results')return {subjectId:{$in:subjects}};
  if(resource==='students'){
   const [registered,results]=await Promise.all([models.registrations.find({eventId:{$in:events}}).distinct('studentId'),models.results.find({subjectId:{$in:subjects}}).distinct('studentId')]);
   return {_id:{$in:[...registered,...results]}};
  }
 }
 fail(403,'Access denied.');
}
const labelFields=resource=>[
 ...Object.entries(records[resource].fields).filter(([,f])=>f.type==='ref').map(([field])=>field),
 ...(resource==='messages'?['senderId']:resource==='announcements'?['authorId']:[])
];
function expand(query,resource){for(const field of labelFields(resource))query.populate({path:field,select:'name'});return query}
function serialize(doc,resource){
 const row=doc.toObject?doc.toObject():doc;const {_id,createdAt,updatedAt,...data}=row;
 const out={id:String(_id),...data};
 for(const field of labelFields(resource)){
  const ref=data[field];
  if(ref&&typeof ref==='object'&&ref._id){out[field]=String(ref._id);out[field.replace(/Id$/,'Name')]=ref.name}
  else if(ref)out[field]=String(ref);
 }
 return out;
}
async function list(user,resource){return (await expand(models[resource].find(await scope(user,resource)).sort({createdAt:-1}).limit(2000),resource).lean()).map(row=>serialize(row,resource))}
export async function getRow(user,resource,id){
 if(!objectId(id))fail(400,'Invalid ID.');
 const doc=await models[resource].findOne({$and:[{_id:id},await scope(user,resource)]});
 if(!doc)fail(404,'Record not found.');return doc;
}
async function validateRefs(resource,data){
 for(const [field,spec] of Object.entries(records[resource].fields)){
  if(spec.type==='ref'&&Object.hasOwn(data,field)&&!await modelByName(spec.model).exists({_id:data[field]}))fail(400,field+' does not exist.');
 }
}
async function checkRegistration(data,id,studentAction=false){
 const event=await models.events.findById(data.eventId);if(!event)fail(400,'Event no longer exists.');
 if(studentAction&&(event.status!=='Upcoming'||event.date<currentDate()))fail(409,'Registration for this event is closed.');
 if(data.status==='Approved'){
  const n=await models.registrations.countDocuments({eventId:event._id,status:'Approved',...(id?{_id:{$ne:id}}:{})});
  if(n>=event.capacity)fail(409,'Event capacity has been reached.');
 }
}
async function checkMessage(user,recipientId){
 const recipient=await User.findOne({_id:recipientId,active:true});if(!recipient)fail(400,'Recipient is not available.');
 if(user.role!=='admin'&&recipient.role!=='admin')fail(403,'You can message the administration only.');
}
async function accountAvailable(resource,data,doc){
 if(!['teachers','students'].includes(resource)||!data.email)return;
 const role=resource==='teachers'?'teacher':'student';
 const user=await User.findOne({email:data.email});
 if(user&&(!doc||user.role!==role||String(user.recordId)!==String(doc._id)))fail(409,'An account already uses this email.');
}
router.get('/dashboard',run(async(req,res)=>{
 const data={};
 await Promise.all(resources.filter(r=>canRead(req.user.role,r)).map(async r=>{data[r]=await list(req.user,r)}));
 const users=await User.find({active:true,...(req.user.role==='admin'?{}:{role:'admin'})}).select('name role').lean();
 res.json({data,recipients:users.map(u=>({id:String(u._id),name:u.name,role:u.role}))});
}));
// The list contains only a photo version, never the image bytes.
router.get('/teachers/:id/photo',run(async(req,res)=>{
 const doc=await getRow(req.user,'teachers',req.params.id);
 const photo=await models.teachers.findById(doc._id).select('+photoData');
 if(!photo?.photoData?.length)fail(404,'No teacher photo.');
 res.set('Cache-Control','private, no-store');res.type('jpeg').send(Buffer.from(photo.photoData));
}));
router.patch('/teachers/:id/photo',run(async(req,res)=>{
 if(!canWrite(req.user.role,'teachers','PATCH'))fail(403,'Access denied.');
 const doc=await getRow(req.user,'teachers',req.params.id);
 const photo=parseTeacherPhoto(req.body?.photo);
 const photoVersion=photo?randomBytes(8).toString('hex'):'';
 await models.teachers.updateOne({_id:doc._id},photo?{$set:{photoData:photo,photoVersion}}:{$set:{photoVersion},$unset:{photoData:1}});
 res.json({photoVersion});
}));
router.get('/:resource',run(async(req,res)=>{const r=req.params.resource;assertResource(r);res.json({data:await list(req.user,r)})}));
router.get('/:resource/:id',run(async(req,res)=>{const r=req.params.resource;assertResource(r);const doc=await getRow(req.user,r,req.params.id);res.json({data:serialize(await expand(models[r].findById(doc._id),r),r)})}));
router.post('/:resource',run(async(req,res)=>{
 const r=req.params.resource;assertResource(r);const u=req.user;
 if(!canWrite(u.role,r,'POST'))fail(403,'Access denied.');
 let input=req.body||{},password;
 if(['teachers','students'].includes(r)){({password,...input}=input);if(password)validatePassword(password)}
 if(r==='registrations'&&u.role==='student'){
  if(!registrationFields('student',input))fail(400,'Select an event.');
  input={eventId:input.eventId,studentId:String(u.recordId),date:currentDate(),status:'Pending'};
 }
 if(r==='messages'&&u.role!=='admin'){
  input={...input,date:currentDate(),status:'Sent'};
 }
 const data=validateFields(input,records[r].fields);
 await validateRefs(r,data);await accountAvailable(r,data);
 if(r==='registrations')await checkRegistration(data,null,u.role==='student');
 if(r==='messages'){await checkMessage(u,data.recipientId);data.senderId=u._id}
 if(r==='announcements')data.authorId=u._id;
 const doc=await models[r].create(data);
 if(password){
  try{await createLinkedAccount(r==='teachers'?'teacher':'student',doc,password)}
  catch(e){await models[r].deleteOne({_id:doc._id});throw e}
 }
 if(r==='registrations')await queueRegistration(doc).catch(()=>{});
 if(r==='announcements'&&doc.status==='Published')await queueAnnouncement(doc).catch(()=>{});
 res.status(201).json({data:serialize(await expand(models[r].findById(doc._id),r),r)});
}));
router.patch('/:resource/:id',run(async(req,res)=>{
 const r=req.params.resource;assertResource(r);const u=req.user;
 if(!canWrite(u.role,r,'PATCH'))fail(403,'Access denied.');
 const doc=await getRow(u,r,req.params.id);let input=req.body||{},password;
 if(r==='registrations'&&u.role==='teacher'&&!registrationFields('teacher',input))fail(403,'Teachers can update registration status only.');
 if(['teachers','students'].includes(r)){({password,...input}=input);if(password)validatePassword(password)}
 const data=validateFields(input,records[r].fields,{partial:true});
 if(!Object.keys(data).length&&!password)fail(400,'No changes supplied.');
 await validateRefs(r,data);await accountAvailable(r,data,doc);
 if(r==='registrations'){if(doc.checkedInAt&&(data.status&&data.status!==doc.status||data.eventId&&String(data.eventId)!==String(doc.eventId)||data.studentId&&String(data.studentId)!==String(doc.studentId)))fail(409,'Checked-in registration cannot be reassigned or revoked.');await checkRegistration({...doc.toObject(),...data},doc._id);}
 if(r==='messages'&&data.recipientId)await checkMessage(u,data.recipientId);
 const original=doc.toObject();Object.assign(doc,data);await doc.save();
 if(['teachers','students'].includes(r)){
  try{await syncLinkedAccount(r==='teachers'?'teacher':'student',doc,password)}
  catch(e){await models[r].updateOne({_id:doc._id},{$set:Object.fromEntries(Object.keys(records[r].fields).map(k=>[k,original[k]]))});throw e}
 }
 if(r==='registrations'&&data.status&&original.status!==doc.status)await queueRegistration(doc).catch(()=>{});
 if(r==='announcements'&&original.status!==doc.status&&doc.status==='Published')await queueAnnouncement(doc).catch(()=>{});
 res.json({data:serialize(await expand(models[r].findById(doc._id),r),r)});
}));
router.delete('/:resource/:id',run(async(req,res)=>{
 const r=req.params.resource;assertResource(r);const u=req.user;
 if(!canWrite(u.role,r,'DELETE'))fail(403,'Access denied.');
 const doc=await getRow(u,r,req.params.id);
 if(r==='registrations'&&doc.checkedInAt)fail(409,'Checked-in registration cannot be deleted.');
 if(u.role==='student'&&doc.status!=='Pending')fail(409,'Only pending registrations can be withdrawn.');
 // Preserve referential integrity: remove or archive linked records first.
 for(const [related,cfg] of Object.entries(records)){
  for(const [field,s] of Object.entries(cfg.fields)){
   if(s.type==='ref'&&s.model===records[r].model&&await models[related].exists({[field]:doc._id}))fail(409,'This record is linked to '+related+'. Remove those links first.');
  }
 }
 if(['teachers','students'].includes(r)){
  const account=await User.findOne({recordId:doc._id,role:r==='teachers'?'teacher':'student'});
  if(account){
   if(await models.messages.exists({$or:[{senderId:account._id},{recipientId:account._id}]})||await models.announcements.exists({authorId:account._id}))fail(409,'Account has linked communications. Mark it inactive instead.');
   await Session.deleteMany({userId:account._id});await account.deleteOne();
  }
 }
 await doc.deleteOne();res.json({ok:true})
}));
export default router;
