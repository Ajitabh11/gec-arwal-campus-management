import 'dotenv/config';
import mongoose from 'mongoose';
import {models,User,connect} from './models/index.js';
import {hashPassword} from './lib/password.js';
import {validatePassword,validEmail,currentDate} from './lib/validation.js';
import {createLinkedAccount} from './lib/accounts.js';
const mode=process.argv[2]||'admin';
const upsert=async(model,filter,data)=>model.findOneAndUpdate(filter,{$setOnInsert:data},{upsert:true,new:true,setDefaultsOnInsert:true,runValidators:true});
async function main(){
 const email=(process.env.ADMIN_EMAIL||'').toLowerCase().trim(),password=process.env.ADMIN_PASSWORD;
 if(!validEmail(email))throw Error('Set ADMIN_EMAIL in backend/.env.');
 validatePassword(password);
 await connect();
 let admin=await User.findOne({email});
 if(admin&&admin.role!=='admin')throw Error('ADMIN_EMAIL belongs to a non-admin account.');
 if(!admin)admin=await User.create({name:process.env.ADMIN_NAME||'College Administrator',email,passwordHash:await hashPassword(password),role:'admin',department:'Administration'});
 console.log('Admin account ready: '+email+' (existing accounts are not reset).');
 if(mode!=='demo')return;
 const te=(process.env.DEMO_TEACHER_EMAIL||'').toLowerCase(),se=(process.env.DEMO_STUDENT_EMAIL||'').toLowerCase();
 if(!validEmail(te)||!validEmail(se)||new Set([te,se,email]).size!==3)throw Error('Set distinct valid DEMO_TEACHER_EMAIL and DEMO_STUDENT_EMAIL values.');
 validatePassword(process.env.DEMO_TEACHER_PASSWORD);validatePassword(process.env.DEMO_STUDENT_PASSWORD);
 const teacher=await upsert(models.teachers,{email:te},{name:'Dr. Riya Sharma',email:te,department:'CSE',status:'Active'});
 const student=await upsert(models.students,{email:se},{name:'Aarav Kumar',email:se,department:'CSE',year:'1st',status:'Active'});
 if(!await User.exists({email:te}))await createLinkedAccount('teacher',teacher,process.env.DEMO_TEACHER_PASSWORD);
 if(!await User.exists({email:se}))await createLinkedAccount('student',student,process.env.DEMO_STUDENT_PASSWORD);
 const moreStudents=[];
 for(let i=0;i<7;i++){
  const e='sample.student'+(i+1)+'@example.test';
  moreStudents.push(await upsert(models.students,{email:e},{name:['Ananya Singh','Aditya Raj','Diya Sharma','Rohan Verma','Isha Gupta','Vivek Kumar','Meera Sinha'][i],email:e,department:'CSE',year:'1st',status:'Active'}));
 }
 const dates=[4,9,14,19].map(days=>new Date(Date.now()+days*86400000).toISOString().slice(0,10));
 const names=['Tech Innovation Fest','Inter-college Sports Meet','Cultural Evening','Coding Challenge'];
 const events=[];
 for(let i=0;i<names.length;i++){
  events.push(await upsert(models.events,{name:names[i],teacherId:teacher._id},{name:names[i],category:['Technical','Sports','Cultural','Technical'][i],date:dates[i],time:'10:00 AM',venue:['Main Auditorium','College Ground','Main Auditorium','Computer Lab'][i],teacherId:teacher._id,capacity:120,status:'Upcoming',description:'Sample college event. Students are invited to participate.'}));
 }
 const subject=await upsert(models.subjects,{name:'Data Structures',teacherId:teacher._id},{name:'Data Structures',department:'CSE',teacherId:teacher._id,status:'Active'});
 await upsert(models.exams,{name:'Data Structures Mid Semester',subjectId:subject._id},{name:'Data Structures Mid Semester',subjectId:subject._id,date:dates[2],status:'Upcoming'});
 await upsert(models.results,{studentId:student._id,subjectId:subject._id},{studentId:student._id,subjectId:subject._id,marks:87,status:'Published'});
 for(let i=0;i<moreStudents.length;i++)await upsert(models.registrations,{studentId:moreStudents[i]._id,eventId:events[i%events.length]._id},{studentId:moreStudents[i]._id,eventId:events[i%events.length]._id,date:currentDate(),status:i%3===0?'Pending':'Approved'});
 for(const [name,description] of [['Tech Fest registrations open','Students can register for the upcoming Tech Innovation Fest.'],['New semester event schedule','The latest college event schedule is available in the event calendar.']])await upsert(models.announcements,{name},{name,description,date:currentDate(),status:'Published',authorId:admin._id});
 console.log('Demo data ready. Teacher: '+te+' | Student: '+se);
}
try{await main()}catch(e){console.error('Seed failed:',e.message);process.exitCode=1}finally{await mongoose.disconnect()}
