import {randomBytes,scrypt as scryptCallback,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
const scrypt=promisify(scryptCallback);
export async function hashPassword(password){
 const salt=randomBytes(16).toString('hex');
 const hash=await scrypt(password,salt,64);
 return salt+':'+hash.toString('hex');
}
export async function verifyPassword(password,encoded){
 if(typeof password!=='string'||password.length>128||typeof encoded!=='string')return false;
 const parts=encoded.split(':');if(parts.length!==2||!/^[a-f0-9]{32}$/.test(parts[0])||!/^[a-f0-9]{128}$/.test(parts[1]))return false;
 const actual=await scrypt(password,parts[0],64);return timingSafeEqual(actual,Buffer.from(parts[1],'hex'));
}
export const sessionToken=()=>randomBytes(32).toString('hex');
export const tokenHash=value=>createHash('sha256').update(value).digest('hex');
