import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import auth from './routes/auth.js';
import account from './routes/account.js';
import records from './routes/records.js';
import upgrades from './routes/upgrades.js';
import {Audit} from './models/index.js';
import {AppError} from './lib/validation.js';
export function createApp(){
 const app=express();app.disable('x-powered-by');
 if(process.env.TRUST_PROXY_HOPS)app.set('trust proxy',Number(process.env.TRUST_PROXY_HOPS));
 app.use(helmet());app.use(express.json({limit:'64kb'}));app.use(cookieParser());
 app.use('/api',(req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(!['GET','HEAD','OPTIONS'].includes(req.method)){
   const origin=req.get('Origin');
   if(origin&&origin!==(process.env.APP_ORIGIN||'http://localhost:3000'))return res.status(403).json({error:'Untrusted request origin.'});
   if(req.get('Sec-Fetch-Site')==='cross-site')return res.status(403).json({error:'Cross-site requests are not allowed.'});
  }
  next();
 });
 app.get('/api/health',(req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({status:mongoose.connection.readyState===1?'ok':'database unavailable'}));
 app.use('/api/auth',auth);app.use('/api/account',account);app.use('/api/upgrade',rateLimit({windowMs:60000,limit:120,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many requests. Please retry shortly.'}}),upgrades);
 app.use('/api',(req,res,next)=>{if(['POST','PATCH','DELETE'].includes(req.method))res.on('finish',()=>{if(req.user&&res.statusCode<300)Audit.create({actor:req.user.name,action:req.method,target:req.path.slice(0,200)}).catch(()=>{});});next()});
 app.use('/api',records);
 app.use((req,res)=>res.status(404).json({error:'Not found.'}));
 app.use((err,req,res,next)=>{
  if(res.headersSent)return next(err);
  if(err instanceof AppError)return res.status(err.status).json({error:err.message});
  if(err.code===11000)return res.status(409).json({error:'A record with these details already exists.'});
  if(err.name==='ValidationError'||err.name==='CastError'||err.type==='entity.parse.failed')return res.status(400).json({error:'Invalid request data.'});
  if(err.status===413)return res.status(413).json({error:'Request is too large.'});
  console.error('Request failed:',err.name||'Error');
  res.status(500).json({error:'Server error. Please try again.'});
 });
 return app;
}
