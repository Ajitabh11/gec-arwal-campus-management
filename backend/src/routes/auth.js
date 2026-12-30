import express from 'express';
import rateLimit from 'express-rate-limit';
import {User,Session,models} from '../models/index.js';
import {hashPassword,verifyPassword} from '../lib/password.js';
import {records,validateFields,validatePassword,validEmail,fail} from '../lib/validation.js';
import {authenticate,startSession,endSession,publicUser} from '../lib/session.js';
import {createLinkedAccount} from '../lib/accounts.js';
import passwordReset from './password-reset.js';
const router=express.Router();
const limiter=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many attempts. Try again later.'}});
const run=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
let dummyHash;
router.post('/login',limiter,run(async(req,res)=>{
 const {email,password}=req.body||{};
 if(!validEmail(email)||typeof password!=='string'||password.length>128)fail(401,'Invalid email or password.');
 const user=await User.findOne({email:email.toLowerCase().trim()}).select('+passwordHash');
 if(!dummyHash)dummyHash=await hashPassword('dummy account timing only');
 const ok=await verifyPassword(password,user?.passwordHash||dummyHash);
 if(!user||!user.active||!ok)fail(401,'Invalid email or password.');
 await endSession(req,res);await startSession(res,user);res.json({user:publicUser(user)});
}));
router.post('/register',limiter,run(async(req,res)=>{
 const {password,...input}=req.body||{};validatePassword(password);
 const data=validateFields({...input,status:'Active'},records.students.fields);
 if(await User.exists({email:data.email})||await models.students.exists({email:data.email}))fail(409,'Email already registered.');
 const student=await models.students.create(data);
 try{
  const user=await createLinkedAccount('student',student,password);await startSession(res,user);res.status(201).json({user:publicUser(user)});
 }catch(e){if(!await User.exists({recordId:student._id}))await models.students.deleteOne({_id:student._id});throw e}
}));
router.use(passwordReset);
router.get('/me',authenticate,(req,res)=>res.json({user:publicUser(req.user)}));
router.post('/logout',run(async(req,res)=>{await endSession(req,res);res.json({ok:true})}));
export default router;
