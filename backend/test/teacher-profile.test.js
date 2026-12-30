import test from 'node:test';
import assert from 'node:assert/strict';
import {validateFields,records} from '../src/lib/validation.js';
import {parseTeacherPhoto} from '../src/lib/teacher-photo.js';
import {canWrite} from '../src/lib/policy.js';
import {models} from '../src/models/index.js';
const teacher={name:'Faculty Example',email:'faculty@example.test',department:'CSE',status:'Active'};
test('existing teacher records remain valid; optional details can be added or cleared',async()=>{
 assert.deepEqual(validateFields(teacher,records.teachers.fields),teacher);
 assert.equal(validateFields({...teacher,designation:' Assistant Professor '},records.teachers.fields).designation,'Assistant Professor');
 assert.deepEqual(validateFields({phone:''},records.teachers.fields,{partial:true}),{phone:''});
 assert.throws(()=>validateFields({photoData:'unsafe'},records.teachers.fields,{partial:true}));
 assert.throws(()=>validateFields({bio:'x'.repeat(1501)},records.teachers.fields,{partial:true}));
 await new models.teachers(teacher).validate();
 assert.equal(models.teachers.schema.path('photoData').options.select,false);
});
test('photo input restricts type, size, dimensions and write permissions',()=>{
 // Minimal bounded JPEG marker fixture exercises dimension validation.
 const jpeg=Buffer.from('ffd8ffc00011080100010003011100021100031100ffda0008ffd9','hex');
 const encode=bytes=>'data:image/jpeg;base64,'+bytes.toString('base64');
 assert.deepEqual(parseTeacherPhoto(encode(jpeg)),jpeg);
 const big=Buffer.from(jpeg);big.writeUInt16BE(513,7);assert.throws(()=>parseTeacherPhoto(encode(big)));
 assert.throws(()=>parseTeacherPhoto('data:image/svg+xml;base64,PHN2Zz4='));
 assert.throws(()=>parseTeacherPhoto(encode(Buffer.alloc(42000))));
 assert.equal(parseTeacherPhoto(null),null);
 assert.equal(canWrite('admin','teachers','PATCH'),true);assert.equal(canWrite('teacher','teachers','PATCH'),false);assert.equal(canWrite('student','teachers','PATCH'),false);
});
