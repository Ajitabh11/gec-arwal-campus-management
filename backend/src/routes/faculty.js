import express from 'express';
import {models} from '../models/index.js';
import {departments,objectId,fail} from '../lib/validation.js';
const router=express.Router();
// Mounted inside the authenticated records router. Only explicit public fields are returned.
router.use((req,res,next)=>req.user?.role==='student'?next():res.status(403).json({error:'Student access required.'}));
const run=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next);
const fields='_id name department designation photoVersion';
const card=t=>({id:String(t._id),name:t.name,department:t.department,designation:t.designation||'',photoVersion:t.photoVersion||''});
router.get('/',run(async(req,res)=>{
 const {department='',q='',page='1'}=req.query;
 if(typeof q!=='string'||q.length>60||typeof department!=='string'||(department&&!departments.includes(department))||typeof page!=='string'||!(/^[1-9][0-9]{0,3}$/).test(page))fail(400,'Invalid faculty filter.');
 const filter={status:'Active'};
 if(department)filter.department=department;
 if(q.trim())filter.name={$regex:q.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'};
 const rows=await models.teachers.find(filter).select(fields).sort({name:1,_id:1}).skip((Number(page)-1)*9).limit(10).lean();
 res.json({items:rows.slice(0,9).map(card),more:rows.length>9});
}));
router.get('/:id',run(async(req,res)=>{
 if(!objectId(req.params.id))fail(404,'Teacher not found.');
 const teacher=await models.teachers.findOne({_id:req.params.id,status:'Active'}).select(fields+' qualification').lean();
 if(!teacher)fail(404,'Teacher not found.');
 const subjects=await models.subjects.find({teacherId:teacher._id,status:'Active'}).select('name').sort({name:1}).limit(100).lean();
 const events=await models.events.find({teacherId:teacher._id,status:'Upcoming',date:{$gte:new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'})}}).select('name date venue').sort({date:1}).limit(20).lean();
 res.json({...card(teacher),events:events.map(e=>({id:String(e._id),name:e.name,date:e.date,venue:e.venue})),qualification:teacher.qualification||'',subjects:subjects.map(s=>s.name)});
}));
router.get('/:id/photo',run(async(req,res)=>{
 if(!objectId(req.params.id))fail(404,'Photo unavailable.');
 const t=await models.teachers.findOne({_id:req.params.id,status:'Active'}).select('_id +photoData');
 if(!t?.photoData?.length)fail(404,'Photo unavailable.');
 res.set('Cache-Control','private, no-store').type('jpeg').send(Buffer.from(t.photoData));
}));
export default router;
