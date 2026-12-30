import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {createPasswordResetRouter} from '../src/routes/password-reset.js';
import {hashPassword,verifyPassword} from '../src/lib/password.js';

// In-memory model doubles: no database writes and no real mail.
test('OTP reset: generic response, one use, expiry, failed attempts and session revocation',async()=>{
 process.env.SMTP_USER='sender@example.test';process.env.SMTP_APP_PASSWORD='test-only';process.env.RESET_OTP_SECRET='a'.repeat(64);
 const user={_id:'test',email:'student@example.test',active:true,passwordHash:await hashPassword('original-password')};
 const sent=[];let revoked=0;
 const get=(obj,key)=>key.split('.').reduce((v,k)=>v?.[k],obj);
 const match=(obj,query)=>Object.entries(query).every(([k,v])=>{
  if(k==='$or')return v.some(q=>match(obj,q));
  const actual=get(obj,k);
  if(v&&typeof v==='object')return Object.entries(v).every(([op,n])=>op==='$exists'?(actual!==undefined)===n:op==='$gt'?actual>n:op==='$lt'?actual<n:op==='$lte'?actual<=n:false);
  return actual===v;
 });
 const users={findOne:q=>({select:async()=>match(user,q)?structuredClone(user):null}),updateOne:async(q,change)=>{
  if(!match(user,q))return {modifiedCount:0};
  Object.assign(user,change.$set||{});
  if(change.$inc)user.passwordReset.attempts+=change.$inc['passwordReset.attempts'];
  if(change.$unset)delete user.passwordReset;
  return {modifiedCount:1};
 }};
 const app=express();app.use(express.json());app.use(createPasswordResetRouter({users,sessions:{deleteMany:async()=>{revoked++}},mail:async(_config,to,subject,body)=>{sent.push({to,subject,body})}}));
 app.use((err,_req,res,_next)=>res.status(err.status||500).json({error:err.message}));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const post=async(path,body)=>{const r=await fetch('http://127.0.0.1:'+server.address().port+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return {status:r.status,body:await r.json()}};
 const email=user.email;const reset=otp=>post('/reset-password',{email,otp,newPassword:'new-test-password',confirmPassword:'new-test-password'});
 try{
  const result=await post('/forgot-password',{email});assert.equal(result.status,202);
  const unknown=await post('/forgot-password',{email:'unknown@example.test'});assert.deepEqual(unknown,result);
  assert.equal(sent.length,1);const otp=sent[0].body.match(/\b\d{6}\b/)[0];
  assert.notEqual(user.passwordReset.digest,otp);
  assert.equal((await reset(otp==='000000'?'000001':'000000')).status,400);
  assert.equal(user.passwordReset.attempts,1);
  const expires=user.passwordReset.expiresAt;user.passwordReset.expiresAt=new Date(0);
  assert.equal((await reset(otp)).status,400);user.passwordReset.expiresAt=expires;
  user.passwordReset.attempts=5;assert.equal((await reset(otp)).status,400);
  user.passwordReset.attempts=1;
  assert.equal((await reset(otp)).status,200);
  assert.equal(revoked,1);assert.equal(user.passwordReset,undefined);
  assert.ok(await verifyPassword('new-test-password',user.passwordHash));
  assert.equal((await reset(otp)).status,400);
 }finally{await new Promise(r=>server.close(r));delete process.env.SMTP_USER;delete process.env.SMTP_APP_PASSWORD;delete process.env.RESET_OTP_SECRET}
});
