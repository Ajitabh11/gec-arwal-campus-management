import express from 'express';
import {User,models,Session} from '../models/index.js';
import {publicUser,authenticate} from '../lib/session.js';
import {validatePassword,validateFields,validEmail,fail} from '../lib/validation.js';
import {verifyPassword,hashPassword} from '../lib/password.js';
const router=express.Router();router.use(authenticate);
const run=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
router.patch('/',run(async(req,res)=>{
 const fields={name:{type:'string',max:160}};
 if(req.user.role==='admin')fields.department={type:'string',max:100};
 const data=validateFields(req.body,fields,{partial:true});
 if(!Object.keys(data).length)fail(400,'No changes supplied.');
 if(req.user.recordId&&data.name){const collection=req.user.role==='teacher'?'teachers':'students';await models[collection].updateOne({_id:req.user.recordId},{$set:{name:data.name}},{runValidators:true})}
 Object.assign(req.user,data);await req.user.save();res.json({user:publicUser(req.user)})
}));
router.patch('/settings',run(async(req,res)=>{
 const keys=['events','registrations','announcements'];
 if(!req.body||Object.keys(req.body).some(k=>!keys.includes(k)||typeof req.body[k]!=='boolean'))fail(400,'Invalid preferences.');
 for(const k of keys)if(Object.hasOwn(req.body,k))req.user.settings[k]=req.body[k];
 await req.user.save();res.json({user:publicUser(req.user)});
}));
router.patch('/password',run(async(req,res)=>{
 const {currentPassword,newPassword}=req.body||{};validatePassword(newPassword);
 const user=await User.findById(req.user._id).select('+passwordHash');
 if(!await verifyPassword(currentPassword,user.passwordHash))fail(400,'Current password is incorrect.');
 user.passwordHash=await hashPassword(newPassword);await user.save();await Session.deleteMany({userId:user._id});
 res.clearCookie('campus_session',{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/'});res.json({ok:true});
}));
export default router;
