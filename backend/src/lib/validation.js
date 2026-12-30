export class AppError extends Error {
  constructor(status,message){super(message);this.status=status}
}
export const fail=(status,message)=>{throw new AppError(status,message)};
export const objectId=value=>typeof value==='string'&&/^[a-f0-9]{24}$/i.test(value);
export const departments=['CSE','ECE','Civil','Mechanical','Electrical','Administration','Other'];
const str=(max=160)=>({type:'string',max});
const optionalStr=max=>({type:'string',max,optional:true});
const choice=values=>({type:'enum',values});
const ref=model=>({type:'ref',model});
const date={type:'date'};
const email={type:'email'};
const number=(min,max)=>({type:'number',min,max});
export const records={
 teachers:{model:'Teacher',fields:{name:str(),email,department:choice(departments),status:choice(['Active','Inactive']),employeeId:optionalStr(50),designation:optionalStr(120),qualification:optionalStr(200),phone:optionalStr(40),bio:optionalStr(1500)}},
 students:{model:'Student',fields:{name:str(),email,department:choice(departments),year:choice(['1st','2nd','3rd','4th']),status:choice(['Active','Inactive'])}},
 parents:{model:'Parent',fields:{name:str(),email,studentId:ref('Student'),status:choice(['Active','Inactive'])}},
 subjects:{model:'Subject',fields:{name:str(),department:choice(departments),teacherId:ref('Teacher'),status:choice(['Active','Inactive'])}},
 exams:{model:'Exam',fields:{name:str(),subjectId:ref('Subject'),date,status:choice(['Upcoming','Completed','Cancelled'])}},
 results:{model:'Result',fields:{studentId:ref('Student'),subjectId:ref('Subject'),marks:number(0,100),status:choice(['Published','Draft'])}},
 events:{model:'Event',fields:{name:str(),category:choice(['Technical','Cultural','Sports','Academic','Other']),date,time:str(40),venue:str(200),teacherId:ref('Teacher'),capacity:number(1,100000),status:choice(['Upcoming','Completed','Cancelled']),description:str(3000)}},
 registrations:{model:'Registration',fields:{studentId:ref('Student'),eventId:ref('Event'),date,status:choice(['Pending','Approved','Rejected'])}},
 messages:{model:'Message',fields:{name:str(),recipientId:ref('User'),description:str(3000),date,status:choice(['Sent','Draft'])}},
 announcements:{model:'Announcement',fields:{name:str(),description:str(3000),date,status:choice(['Published','Draft'])}},
};
export function validDate(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value}
export const currentDate=()=>new Date().toISOString().slice(0,10);
export function validEmail(value){
 return typeof value==='string'&&value.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
export function validatePassword(password){if(typeof password!=='string'||password.length<12||password.length>128)fail(400,'Password must be between 12 and 128 characters.');return password}
export function validateFields(input,fields,{partial=false,extras=[]}={}){
 if(!input||typeof input!=='object'||Array.isArray(input))fail(400,'Expected a JSON object.');
 const result={};
 for(const key of Object.keys(input))if(!Object.hasOwn(fields,key)&&!extras.includes(key))fail(400,'Unknown field: '+key);
 for(const [key,spec] of Object.entries(fields)){
  if(!Object.hasOwn(input,key)){if(!partial&&!spec.optional)fail(400,key+' is required.');continue}
  let value=input[key];
  if(spec.type==='string'){if(typeof value!=='string'||((value=value.trim())===''&&!spec.optional)||value.length>spec.max)fail(400,key+' is invalid.')}
  if(spec.type==='email'){if(!validEmail(value))fail(400,'Enter a valid email address.');value=value.trim().toLowerCase()}
  if(spec.type==='enum'&&!spec.values.includes(value))fail(400,key+' is invalid.');
  if(spec.type==='ref'&&!objectId(value))fail(400,key+' is invalid.');
  if(spec.type==='date'&&!validDate(value))fail(400,key+' must be a valid YYYY-MM-DD date.');
  if(spec.type==='number'){if(typeof value==='string'&&value.trim()!=='')value=Number(value);if(!Number.isInteger(value)||value<spec.min||value>spec.max)fail(400,key+' must be an integer from '+spec.min+' to '+spec.max+'.')}
  result[key]=value;
 }
 return result;
}
