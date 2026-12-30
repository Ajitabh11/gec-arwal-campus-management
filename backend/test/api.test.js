import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {createApp} from '../src/app.js';
import {models,User,Session} from '../src/models/index.js';
import {hashPassword} from '../src/lib/password.js';
import {randomBytes} from 'node:crypto';

const listen=async()=>{const server=createApp().listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));return {server,url:'http://127.0.0.1:'+server.address().port+'/api'}};
test('HTTP API rejects unauthenticated, malformed login and cross-origin writes',async()=>{
 const {server,url}=await listen();
 try{
  assert.equal((await fetch(url+'/dashboard')).status,401);
  const login=await fetch(url+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'bad',password:'bad'})});
  assert.equal(login.status,401);
  const cross=await fetch(url+'/auth/logout',{method:'POST',headers:{origin:'https://untrusted.example'}});
  assert.equal(cross.status,403);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
test('MongoDB integration: signup, login, CRUD, permissions, registration lifecycle and logout',{skip:!process.env.TEST_MONGODB_URI},async()=>{
 // Uses its own random disposable database, never the application's database.
 await mongoose.connect(process.env.TEST_MONGODB_URI,{dbName:'campusevents_test_'+randomBytes(6).toString('hex')});
 await Promise.all([...Object.values(models),User,Session].map(m=>m.init()));
 const {server,url}=await listen();
 let adminCookie='',teacherCookie='',studentCookie='';
 async function request(path,method='GET',body,cookie=''){
  const response=await fetch(url+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data=await response.json();
  const newCookie=(response.headers.getSetCookie?.()||[]).map(x=>x.split(';')[0]).filter(x=>/^campus_session=[a-f0-9]{64}$/.test(x)).at(-1)||'';
  return {status:response.status,data,cookie:newCookie}
 }
 try{
  await User.create({name:'Test Admin',email:'admin@example.test',role:'admin',department:'Administration',passwordHash:await hashPassword('test-admin-password')});
  const login=await request('/auth/login','POST',{email:'admin@example.test',password:'test-admin-password'});assert.equal(login.status,200);adminCookie=login.cookie;assert.ok(adminCookie);
  const t=await request('/teachers','POST',{name:'Test Teacher',email:'teacher@example.test',department:'CSE',status:'Active',password:'teacher-test-password'},adminCookie);assert.equal(t.status,201,JSON.stringify(t.data));const teacherId=t.data.data.id;
  const t2=await request('/teachers','POST',{name:'Other Teacher',email:'other@example.test',department:'CSE',status:'Active'},adminCookie);assert.equal(t2.status,201);
  const teachLogin=await request('/auth/login','POST',{email:'teacher@example.test',password:'teacher-test-password'});assert.equal(teachLogin.status,200);teacherCookie=teachLogin.cookie;
  assert.equal((await request('/parents','GET',null,teacherCookie)).status,403);
  const event={name:'Test Event',category:'Technical',date:'2099-12-01',time:'10:00 AM',venue:'Hall',teacherId,capacity:5,status:'Upcoming',description:'Test event'};
  const e=await request('/events','POST',event,adminCookie);assert.equal(e.status,201,JSON.stringify(e.data));assert.equal(e.data.data.teacherName,'Test Teacher');const eventId=e.data.data.id;
  const e2=await request('/events','POST',{...event,name:'Other Event',teacherId:t2.data.data.id},adminCookie);assert.equal(e2.status,201);
  assert.equal((await request('/events','POST',event,teacherCookie)).status,403);
  assert.equal((await request('/events/'+e2.data.data.id,'GET',null,teacherCookie)).status,404);
  const teacherDash=await request('/dashboard','GET',null,teacherCookie);assert.equal(teacherDash.status,200,JSON.stringify(teacherDash.data));assert.equal(teacherDash.data.data.events.length,1);
  const sign=await request('/auth/register','POST',{name:'Test Student',email:'student@example.test',department:'CSE',year:'1st',password:'student-test-password'});assert.equal(sign.status,201,JSON.stringify(sign.data));studentCookie=sign.cookie;
  const reg=await request('/registrations','POST',{eventId},studentCookie);assert.equal(reg.status,201,JSON.stringify(reg.data));assert.equal(reg.data.data.status,'Pending');
  assert.equal((await request('/registrations','POST',{eventId},studentCookie)).status,409);
  assert.equal((await request('/registrations/'+reg.data.data.id,'PATCH',{status:'Approved'},studentCookie)).status,403);
  assert.equal((await request('/registrations/'+reg.data.data.id,'PATCH',{status:'Approved',eventId:e2.data.data.id},teacherCookie)).status,403);
  const approved=await request('/registrations/'+reg.data.data.id,'PATCH',{status:'Approved'},teacherCookie);assert.equal(approved.status,200,JSON.stringify(approved.data));assert.equal(approved.data.data.status,'Approved');
  assert.equal((await request('/registrations/'+reg.data.data.id,'DELETE',null,studentCookie)).status,409);
  assert.equal((await request('/events/'+eventId,'DELETE',null,adminCookie)).status,409);
  const a=await request('/announcements','POST',{name:'Notice',description:'Sample notice',date:'2026-12-30',status:'Published'},adminCookie);assert.equal(a.status,201);assert.equal((await request('/announcements','GET',null,studentCookie)).data.data.length,1);
  assert.equal((await request('/auth/logout','POST',{},teacherCookie)).status,200);
  assert.equal((await request('/dashboard','GET',null,teacherCookie)).status,401);
 }finally{await new Promise(resolve=>server.close(resolve));await mongoose.connection.dropDatabase();await mongoose.disconnect()}
});
