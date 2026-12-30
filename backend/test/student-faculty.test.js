import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../src/app.js';
import {models,Session,User} from '../src/models/index.js';
test('student faculty directory limits results, never exposes private fields or enables teacher changes',async t=>{
 const id='a'.repeat(24),row={_id:id,name:'Faculty',department:'CSE',email:'private',phone:'private',employeeId:'private',bio:'private',qualification:'PhD'};
 t.mock.method(Session,'findOne',async()=>({userId:id}));
 t.mock.method(User,'findOne',async()=>({_id:id,recordId:id,role:'student'}));
 t.mock.method(models.teachers,'find',filter=>{
  assert.equal(filter.status,'Active');assert.equal(filter.department,'CSE');
  return {select(){return this},sort(){return this},skip(){return this},limit(n){assert.equal(n,10);return this},lean:async()=>Array(10).fill(row)}
 });
 t.mock.method(models.teachers,'findOne',filter=>{assert.equal(filter.status,'Active');return {select(){return this},lean:async()=>row}});
 t.mock.method(models.subjects,'find',()=>({select(){return this},sort(){return this},limit(){return this},lean:async()=>[{name:'DSA'}]}));
 t.mock.method(models.events,'find',()=>({select(){return this},sort(){return this},limit(){return this},lean:async()=>[]}));
 const server=createApp().listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const get=(path,method='GET',cookie=true)=>fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{method,headers:cookie?{Cookie:'campus_session='+'a'.repeat(64)}:{}});
 try{
 assert.equal((await get('faculty','GET',false)).status,401);
 const list=await (await get('faculty?department=CSE')).json();
 assert.equal(list.items.length,9);assert.equal(list.more,true);assert.ok(!JSON.stringify(list).includes('private'));
 const profile=await (await get('faculty/'+id)).json();
 assert.deepEqual(profile.subjects,['DSA']);assert.ok(!JSON.stringify(profile).includes('private'));
 assert.equal((await get('teachers/'+id,'PATCH')).status,403);
 assert.equal((await get('teachers')).status,403);
 assert.equal((await get('faculty?page=-1')).status,400);
 }finally{server.close()}
});
