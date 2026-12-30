import {User,Session} from '../models/index.js';
import {sessionToken,tokenHash} from './password.js';
import {fail} from './validation.js';
export const COOKIE='campus_session';
const maxAge=7*24*60*60*1000;
const cookieOptions=()=>({httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/'});
export const publicUser=u=>({id:String(u._id),name:u.name,email:u.email,role:u.role,recordId:u.recordId?String(u.recordId):null,department:u.department,settings:u.settings});
export async function startSession(res,user){
 const raw=sessionToken();
 await Session.create({token:tokenHash(raw),userId:user._id,expiresAt:new Date(Date.now()+maxAge)});
 res.cookie(COOKIE,raw,{...cookieOptions(),maxAge});
}
export async function endSession(req,res){
 const token=req.cookies?.[COOKIE];if(typeof token==='string'&&/^[0-9a-f]{64}$/.test(token))await Session.deleteOne({token:tokenHash(token)});
 res.clearCookie(COOKIE,cookieOptions());
}
export async function authenticate(req,res,next){
 try{
  const token=req.cookies?.[COOKIE];if(typeof token!=='string'||!/^[0-9a-f]{64}$/.test(token))fail(401,'Please sign in.');
  const session=await Session.findOne({token:tokenHash(token),expiresAt:{$gt:new Date()}});
  if(!session)fail(401,'Session expired. Please sign in.');
  const user=await User.findOne({_id:session.userId,active:true});if(!user)fail(401,'Account unavailable.');
  req.user=user;next();
 }catch(e){next(e)}
}
