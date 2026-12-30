import mongoose from 'mongoose';
import {records} from '../lib/validation.js';
const {Schema}=mongoose;
const refField=model=>({type:Schema.Types.ObjectId,ref:model,required:true,index:true});
function typeFor(spec){
 const required=!spec.optional;
 if(spec.type==='ref')return refField(spec.model);
 if(spec.type==='number')return {type:Number,required,min:spec.min,max:spec.max};
 if(spec.type==='enum')return {type:String,required,enum:spec.values};
 return {type:String,required,trim:true,maxlength:spec.max||254,...(spec.type==='email'?{lowercase:true}:{})};
}
export const models={};
for(const [name,cfg] of Object.entries(records)){
 const fields=Object.fromEntries(Object.entries(cfg.fields).map(([k,s])=>[k,typeFor(s)]));
 if(['teachers','students','events'].includes(name)){fields.photoData={type:Buffer,select:false};fields.photoVersion={type:String,default:''};}
 if(name==='registrations'){fields.passCode={type:String,select:false};fields.checkedInAt={type:Date};fields.rating={type:Number,min:1,max:5};fields.feedback={type:String,maxlength:500};}
 if(name==='messages')fields.senderId=refField('User');
 if(name==='announcements')fields.authorId=refField('User');
 const schema=new Schema(fields,{timestamps:true,versionKey:false});
 if(['teachers','students'].includes(name))schema.index({email:1},{unique:true});
 if(name==='registrations'){schema.index({studentId:1,eventId:1},{unique:true});schema.index({passCode:1},{unique:true,sparse:true});schema.index({eventId:1,status:1});}
 schema.index({createdAt:-1});
 models[name]=mongoose.model(cfg.model,schema);
}
const userSchema=new Schema({
 name:{type:String,required:true,trim:true},email:{type:String,required:true,unique:true,lowercase:true,trim:true},
 passwordHash:{type:String,required:true,select:false},
 passwordReset:{type:new Schema({digest:{type:String,required:true},expiresAt:{type:Date,required:true},sentAt:{type:Date,required:true},attempts:{type:Number,default:0}},{_id:false}),select:false},
 role:{type:String,enum:['admin','teacher','student'],required:true},
 recordId:{type:Schema.Types.ObjectId},department:{type:String,required:true},
 active:{type:Boolean,default:true},settings:{events:{type:Boolean,default:true},registrations:{type:Boolean,default:true},announcements:{type:Boolean,default:true}}
},{timestamps:true,versionKey:false});
userSchema.index({role:1,recordId:1},{unique:true,partialFilterExpression:{recordId:{$type:'objectId'}}});
export const User=mongoose.model('User',userSchema);
export const Session=mongoose.model('Session',new Schema({
 token:{type:String,required:true,unique:true},
 userId:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},
 expiresAt:{type:Date,required:true,index:{expires:0}}
},{versionKey:false}));
export const Audit=mongoose.model('Audit',new Schema({actor:{type:String,required:true},action:{type:String,required:true},target:{type:String,required:true},at:{type:Date,default:Date.now,index:true}},{versionKey:false}));
export const MailJob=mongoose.model('MailJob',new Schema({key:{type:String,unique:true,required:true},userId:{type:Schema.Types.ObjectId,required:true},preference:{type:String,required:true},subject:String,text:String,state:{type:String,default:'pending',index:true},attempts:{type:Number,default:0},nextAt:{type:Date,default:Date.now},createdAt:{type:Date,default:Date.now,index:{expires:60*60*24*90}}},{versionKey:false}));
export const connect=async()=>{if(!process.env.MONGODB_URI)throw new Error('MONGODB_URI is required in backend/.env');await mongoose.connect(process.env.MONGODB_URI);await Promise.all([...Object.values(models),User,Session,Audit,MailJob].map(m=>m.init()))};
