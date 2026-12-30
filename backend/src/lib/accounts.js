import {models,User,Session} from '../models/index.js';
import {hashPassword} from './password.js';
import {validatePassword,fail} from './validation.js';
export async function createLinkedAccount(role,record,password){
 validatePassword(password);
 if(await User.exists({email:record.email}))fail(409,'An account already uses this email.');
 return User.create({name:record.name,email:record.email,department:record.department,recordId:record._id,role,passwordHash:await hashPassword(password),active:record.status==='Active'});
}
export async function syncLinkedAccount(role,record,password){
 const user=await User.findOne({role,recordId:record._id});
 if(!user){if(password)await createLinkedAccount(role,record,password);return}
 if(await User.exists({email:record.email,_id:{$ne:user._id}}))fail(409,'An account already uses this email.');
 user.name=record.name;user.email=record.email;user.department=record.department;user.active=record.status==='Active';
 if(password)user.passwordHash=await hashPassword(validatePassword(password));
 await user.save();
 if(password||!user.active)await Session.deleteMany({userId:user._id});
}
