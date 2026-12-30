import test from 'node:test';
import assert from 'node:assert/strict';
import {canRead,canWrite,registrationFields} from '../src/lib/policy.js';
import {validateFields,validDate,records,validatePassword} from '../src/lib/validation.js';
import {hashPassword,verifyPassword,sessionToken,tokenHash} from '../src/lib/password.js';
test('role permission matrix prevents teacher/admin privilege escalation',()=>{
 assert.equal(canRead('teacher','parents'),false);
 assert.equal(canWrite('teacher','events','POST'),false);
 assert.equal(canWrite('teacher','registrations','PATCH'),true);
 assert.equal(canWrite('teacher','registrations','DELETE'),false);
 assert.equal(canWrite('student','teachers','POST'),false);
 assert.equal(canWrite('student','registrations','POST'),true);
 assert.equal(canWrite('admin','announcements','POST'),true);
 assert.equal(canRead('unknown','events'),false);
});
test('registration allowlists reject arbitrary changes',()=>{
 assert.equal(registrationFields('teacher',{status:'Approved'}),true);
 assert.equal(registrationFields('teacher',{status:'Approved',studentId:'x'}),false);
 assert.equal(registrationFields('student',{eventId:'abc'}),true);
 assert.equal(registrationFields('student',{eventId:'abc',status:'Approved'}),false);
});
test('input validation normalizes and rejects invalid/unknown fields',()=>{
 assert.equal(validDate('2026-02-30'),false);
 assert.equal(validDate('2028-02-29'),true);
 assert.deepEqual(validateFields({marks:'85'},records.results.fields,{partial:true}),{marks:85});
 assert.throws(()=>validateFields({marks:101},records.results.fields,{partial:true}));
 assert.throws(()=>validateFields({role:'admin'},records.students.fields,{partial:true}));
 assert.throws(()=>validatePassword('short'));
});
test('password hash and session token',async()=>{
 const password='great-long-password';
 const hash=await hashPassword(password);assert.notEqual(hash,password);
 assert.equal(await verifyPassword(password,hash),true);
 assert.equal(await verifyPassword('wrong-password',hash),false);
 assert.equal(await verifyPassword(password,'bad'),false);
 const token=sessionToken();assert.equal(token.length,64);assert.notEqual(tokenHash(token),token);
});
