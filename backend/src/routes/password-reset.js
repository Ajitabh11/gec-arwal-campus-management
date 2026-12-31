import {waitUntil} from '@vercel/functions';
import express from 'express';
import rateLimit from 'express-rate-limit';
import {createHmac,randomInt} from 'node:crypto';
import nodemailer from 'nodemailer';
import {User,Session} from '../models/index.js';
import {hashPassword} from '../lib/password.js';
import {validEmail,validatePassword,fail} from '../lib/validation.js';

const OTP_LIFETIME=10*60*1000;
const COOLDOWN=2*60*1000;
const MAX_ATTEMPTS=5;
const genericMessage='If an active account exists for this email, a verification code will be sent. Check your inbox and spam folder.';
const invalidCode='Invalid or expired code. Request a new code if necessary.';
const run=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const limiter=limit=>rateLimit({windowMs:15*60*1000,limit,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many attempts. Please wait up to 15 minutes before trying again.'}});
export function config(){
 const provider=(process.env.EMAIL_PROVIDER||'smtp').trim().toLowerCase();
 const secret=process.env.RESET_OTP_SECRET||'';
 if(!/^[a-f0-9]{64}$/i.test(secret))fail(503,'Password reset is not configured. Contact your administrator.');
 if(provider==='brevo'){
  const email=(process.env.BREVO_SENDER_EMAIL||'').trim();
  const apiKey=(process.env.BREVO_API_KEY||'').trim();
  if(!validEmail(email)||!apiKey)fail(503,'Password reset is not configured. Contact your administrator.');
  return {provider,email,apiKey,secret};
 }
 if(provider!=='smtp')fail(503,'Password reset is not configured. Contact your administrator.');
 const email=(process.env.SMTP_USER||'').trim();
 const password=(process.env.SMTP_APP_PASSWORD||'').replace(/\s/g,'');
 if(!validEmail(email)||!password)fail(503,'Password reset is not configured. Contact your administrator.');
 return {provider,email,password,secret};
}
function address(value){if(!validEmail(value))fail(400,'Enter a valid email address.');return value.trim().toLowerCase()}
export function otpDigest(secret,email,passwordHash,code){return createHmac('sha256',secret).update(JSON.stringify([email,passwordHash,code])).digest('hex')}
const getCode=()=>String(randomInt(0,1000000)).padStart(6,'0');
export async function sendMail(settings,to,subject,text){
 if(settings.provider==='brevo'){
  const response=await fetch('https://api.brevo.com/v3/smtp/email',{
   method:'POST',headers:{'api-key':settings.apiKey,'Content-Type':'application/json',Accept:'application/json'},
   signal:AbortSignal.timeout(15000),body:JSON.stringify({sender:{name:'GEC Arwal Campus',email:settings.email},to:[{email:to}],subject,textContent:text})
  });
  if(!response.ok){await response.body?.cancel();const error=new Error('Email provider rejected request');error.code='BREVO_HTTP_'+response.status;throw error;}
  await response.body?.cancel();return;
 }
 const transport=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user:settings.email,pass:settings.password},connectionTimeout:15000,greetingTimeout:15000,socketTimeout:30000});
 await transport.sendMail({from:{name:'GEC Arwal Campus',address:settings.email},to:{address:to},subject,text});
}
// Dependency injection permits testing without sending real mail.
export function createPasswordResetRouter({users=User,sessions=Session,mail=sendMail}={}){
 const router=express.Router();
 router.post('/forgot-password',run(async(req,res,next)=>{res.locals.resetSettings=config();next()}),limiter(6),run(async(req,res)=>{
  const email=address(req.body?.email);const settings=res.locals.resetSettings;
  // Keep the response uniform. Register delivery before completing the HTTP request.
  const delivery=(async()=>{
  console.info('OTP_REQUEST');
  try{
   const user=await users.findOne({email,active:true}).select('+passwordHash');
   if(!user){console.info('OTP_NO_ACTIVE_ACCOUNT');return;}
   const now=new Date(),code=getCode();
   const digest=otpDigest(settings.secret,email,user.passwordHash,code);
   const result=await users.updateOne({_id:user._id,email,active:true,passwordHash:user.passwordHash,$or:[{'passwordReset.sentAt':{$exists:false}},{'passwordReset.sentAt':{$lte:new Date(now.getTime()-COOLDOWN)}}]},{$set:{passwordReset:{digest,expiresAt:new Date(now.getTime()+OTP_LIFETIME),sentAt:now,attempts:0}}});
   if(!result.modifiedCount){console.info('OTP_COOLDOWN_OR_CHANGED');return;}
   try{
    await mail(settings,email,'GEC Arwal Campus password reset code',`Your password reset code is ${code}. It expires in 10 minutes. Do not share this code. If you did not request it, ignore this email.`);
    console.info('OTP_PROVIDER_ACCEPTED');
   }catch(error){
    const reason=String(error?.code||error?.name||'');
    console.error('OTP_SEND_FAILED',/^(BREVO_HTTP_[0-9]{3}|EAUTH|ETIMEDOUT|TimeoutError|AbortError|TypeError)$/.test(reason)?reason:'OTHER');
    await users.updateOne({_id:user._id,'passwordReset.digest':digest},{$unset:{passwordReset:1}});
   }
  }catch{console.error('OTP_DATABASE_ERROR')}
  })();
  waitUntil(delivery);
  res.status(202).json({message:genericMessage});
 }));
 router.post('/reset-password',limiter(20),run(async(req,res)=>{
  const {email:raw,otp,newPassword,confirmPassword}=req.body||{};
  const email=address(raw),settings=config();
  if(typeof otp!=='string'||!/^\d{6}$/.test(otp))fail(400,invalidCode);
  validatePassword(newPassword);
  if(newPassword!==confirmPassword)fail(400,'Passwords do not match.');
  const user=await users.findOne({email,active:true}).select('+passwordHash +passwordReset');
  if(!user?.passwordReset)fail(400,invalidCode);
  const key={_id:user._id,email,active:true,passwordHash:user.passwordHash,'passwordReset.digest':user.passwordReset.digest,'passwordReset.expiresAt':{$gt:new Date()},'passwordReset.attempts':{$lt:MAX_ATTEMPTS}};
  const digest=otpDigest(settings.secret,email,user.passwordHash,otp);
  if(digest!==user.passwordReset.digest){
   await users.updateOne(key,{$inc:{'passwordReset.attempts':1}});
   fail(400,invalidCode);
  }
  if(user.passwordReset.expiresAt<=new Date()||user.passwordReset.attempts>=MAX_ATTEMPTS)fail(400,invalidCode);
  const passwordHash=await hashPassword(newPassword);
  key['passwordReset.expiresAt']={$gt:new Date()};
  // Single atomic update consumes the code and replaces the password.
  const result=await users.updateOne(key,{$set:{passwordHash},$unset:{passwordReset:1}});
  if(!result.modifiedCount)fail(400,invalidCode);
  await sessions.deleteMany({userId:user._id});
  res.clearCookie('campus_session',{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/'});
  waitUntil((async()=>{
  try{await mail(settings,email,'GEC Arwal Campus password changed','Your campus portal password was changed. If this was not you, contact your campus administrator immediately.')}catch(error){console.error('OTP_CHANGE_NOTIFICATION_FAILED')}
  })());
  res.json({message:'Password updated. Sign in using your new password.'});
 }));
 return router;
}
export default createPasswordResetRouter();
