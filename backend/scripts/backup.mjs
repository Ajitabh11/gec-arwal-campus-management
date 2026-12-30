// Requires MongoDB Database Tools (mongodump) on the local computer.
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync,mkdirSync} from 'node:fs';
import dotenv from 'dotenv';
dotenv.config({path: fileURLToPath(new URL('../.env',import.meta.url))});
const uri=process.env.MONGODB_URI;
if(!uri||!/^mongodb(\+srv)?:\/\//.test(uri)){console.error('Set a valid MONGODB_URI in backend/.env first.');process.exit(1)}
if(!process.argv[2]){console.error('Provide a private backup directory outside the Git project.');process.exit(1)}
const dir=resolve(process.argv[2]);mkdirSync(dir,{recursive:true});
const file=resolve(dir,'campus-'+new Date().toISOString().replace(/[:.]/g,'-')+'.archive.gz');
if(existsSync(file))process.exit(1);
const result=spawnSync('mongodump',['--uri='+uri,'--archive='+file,'--gzip','--quiet'],{stdio:['ignore','ignore','ignore']});
if(result.status!==0){console.error('Backup failed. Check MongoDB Database Tools, database access and destination.');process.exit(1)}
console.log('Backup created: '+file);
