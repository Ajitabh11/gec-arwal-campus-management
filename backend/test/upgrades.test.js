import {test} from 'node:test';
import assert from 'node:assert/strict';
import {models} from '../src/models/index.js';
import {createApp} from '../src/app.js';
test('private media and QR credentials excluded from default queries; registration participation fields exist',()=>{
 for(const name of ['teachers','students','events'])assert.equal(models[name].schema.path('photoData').options.select,false);
 assert.equal(models.registrations.schema.path('passCode').options.select,false);
 assert.ok(models.registrations.schema.path('checkedInAt'));
});
test('new endpoints enforce authentication before accessing MongoDB',async()=>{
 const server=createApp().listen(0);try{
  const url='http://127.0.0.1:'+server.address().port+'/api/upgrade';
  for(const [path,method] of [['/admin/audit','GET'],['/admin/export?resource=students','GET'],['/check-in','POST'],['/pass/0123456789abcdef01234567','GET'],['/media/events/0123456789abcdef01234567','GET']]){
   const response=await fetch(url+path,{method});assert.equal(response.status,401,path)
  }
 }finally{server.close()}
});
