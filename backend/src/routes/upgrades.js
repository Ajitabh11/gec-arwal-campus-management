import express from 'express';
import {randomBytes} from 'node:crypto';
import {models,User,Audit,MailJob} from '../models/index.js';
import {authenticate} from '../lib/session.js';
import {getRow} from './records.js';
import {parseTeacherPhoto} from '../lib/teacher-photo.js';
import {fail,validateFields,records,objectId} from '../lib/validation.js';
const router=express.Router();
router.use(authenticate);
const run=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next);
const admin=u=>{if(u.role!=='admin')fail(403,'Administrator access required.');};
const audit=(u,action,target)=>Audit.create({actor:u.name,action,target}).catch(()=>{});
const id=r=>String(r._id);
const publicRow=r=>{const {_id,...data}=r;return {id:String(_id),...data}};
router.get('/media/:resource/:id',run(async(req,res)=>{
 const r=req.params.resource;if(!['students','events'].includes(r))fail(404,'Not found.');
 const doc=await getRow(req.user,r,req.params.id);
 const photo=await models[r].findById(doc._id).select('+photoData');
 if(!photo?.photoData?.length)fail(404,'No image.');
 res.set('Cache-Control','private, no-store').type('jpeg').send(Buffer.from(photo.photoData));
}));
router.patch('/media/:resource/:id',run(async(req,res)=>{
 const r=req.params.resource;if(!['students','events'].includes(r))fail(404,'Not found.');
 if(req.user.role!=='admin'&&!(r==='students'&&req.user.role==='student'&&String(req.user.recordId)===req.params.id))fail(403,'Access denied.');
 const doc=await getRow(req.user,r,req.params.id);
 const photo=parseTeacherPhoto(req.body?.photo,{maxDimension:r==='events'?1024:512});
 const photoVersion=photo?randomBytes(8).toString('hex'):'';
 await models[r].updateOne({_id:doc._id},photo?{$set:{photoData:photo,photoVersion}}:{$set:{photoVersion},$unset:{photoData:1}});
 await audit(req.user,'Update image',r+'/'+doc._id);res.json({photoVersion});
}));
router.get('/pass/:id',run(async(req,res)=>{
 const row=await getRow(req.user,'registrations',req.params.id);
 if(row.status!=='Approved')fail(409,'Registration must be approved.');
 const ev=await models.events.findById(row.eventId);if(!ev||ev.status==='Cancelled')fail(409,'Event unavailable.');
 await models.registrations.updateOne({_id:row._id,passCode:{$exists:false},status:'Approved'},{$set:{passCode:randomBytes(16).toString('hex')}});
 const reg=await models.registrations.findById(row._id).select('+passCode');
 res.json({code:reg.passCode,event:ev.name,checkedInAt:reg.checkedInAt});
}));
router.post('/check-in',run(async(req,res)=>{
 if(!['teacher','admin'].includes(req.user.role))fail(403,'Access denied.');
 const code=req.body?.code;if(typeof code!=='string'||! /^[a-f0-9]{32}$/.test(code))fail(400,'Enter a valid pass code.');
 const reg=await models.registrations.findOne({passCode:code});
 if(!reg)fail(404,'Pass not found.');
 await getRow(req.user,'registrations',id(reg));
 const ev=await models.events.findById(reg.eventId);
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
 if(!ev||ev.status==='Cancelled'||ev.date!==today)fail(409,'Check-in is allowed on the event date only.');
 const result=await models.registrations.findOneAndUpdate({_id:reg._id,status:'Approved',checkedInAt:{$exists:false}},{$set:{checkedInAt:new Date()}},{returnDocument:'after'});
 if(!result)fail(409,'Pass already used or registration not approved.');
 await audit(req.user,'Event check-in',id(reg));
 const student=await models.students.findById(reg.studentId);res.json({message:'Checked in: '+(student?.name||'Participant')});
}));
router.post('/feedback/:id',run(async(req,res)=>{
 if(req.user.role!=='student')fail(403,'Student access required.');
 const reg=await getRow(req.user,'registrations',req.params.id);
 const ev=await models.events.findById(reg.eventId);
 if(!reg.checkedInAt||ev?.status!=='Completed')fail(409,'Feedback opens after attended events are completed.');
 const data=validateFields(req.body,{rating:{type:'number',min:1,max:5},feedback:{type:'string',max:500,optional:true}});
 const result=await models.registrations.updateOne({_id:reg._id,rating:{$exists:false}},{$set:data});
 if(!result.modifiedCount)fail(409,'Feedback already submitted.');res.json({ok:true});
}));
router.get('/certificate/:id',run(async(req,res)=>{
 const reg=await getRow(req.user,'registrations',req.params.id);
 const ev=await models.events.findById(reg.eventId);
 if(!reg.checkedInAt||ev?.status!=='Completed')fail(409,'Certificate available after attended event completion.');
 const student=await models.students.findById(reg.studentId);
 res.json({name:student?.name||'Participant',event:ev.name,date:ev.date,certificateId:id(reg)});
}));
router.get('/admin/audit',run(async(req,res)=>{admin(req.user);res.json({data:await Audit.find().sort({at:-1}).limit(200).lean()});}));
router.get('/admin/mail',run(async(req,res)=>{admin(req.user);res.json({data:await MailJob.aggregate([{$group:{_id:'$state',count:{$sum:1}}}])});}));
router.post('/admin/import',run(async(req,res)=>{
 admin(req.user);const rows=req.body?.rows;
 if(!Array.isArray(rows)||!rows.length||rows.length>100)fail(400,'Import 1–100 students at a time.');
 const results=[];
 for(let i=0;i<rows.length;i++){
  try{const data=validateFields(rows[i],records.students.fields);
   if(await User.exists({email:data.email}))fail(409,'Email already has an account.');
   await models.students.create(data);results.push({line:i+1,ok:true});
  }catch(e){results.push({line:i+1,ok:false,error:e.code===11000?'Duplicate email':e.status?e.message:'Could not import record'});}
 }
 await audit(req.user,'Bulk student import',String(results.filter(r=>r.ok).length)+' records');res.json({results});
}));
router.get('/admin/export',run(async(req,res)=>{
 admin(req.user);const r=req.query.resource;if(!Object.hasOwn(models,r))fail(400,'Invalid report.');
 const rows=await models[r].find().limit(5000).lean();await audit(req.user,'Export report',r);
 res.json({data:rows.map(publicRow),limit:5000});
}));
export default router;
