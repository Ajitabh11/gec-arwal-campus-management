import {fail} from './validation.js';
export const MAX_PHOTO_BYTES=40*1024;
// Accept only bounded JPEGs produced by the portrait picker; never serve arbitrary file types.
export function parseTeacherPhoto(value,{maxDimension=512}={}){
 if(value===null)return null;
 if(typeof value!=='string'||value.length>Math.ceil(MAX_PHOTO_BYTES/3)*4+24||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))fail(400,'Choose a JPEG portrait under 40 KB.');
 const encoded=value.slice('data:image/jpeg;base64,'.length);
 const bytes=Buffer.from(encoded,'base64');
 if(bytes.toString('base64')!==encoded||bytes.length<16||bytes.length>MAX_PHOTO_BYTES||bytes[0]!==0xff||bytes[1]!==0xd8||bytes.at(-2)!==0xff||bytes.at(-1)!==0xd9)fail(400,'Invalid JPEG portrait.');
 let offset=2,dimensions=false;
 while(offset<bytes.length-2){
  if(bytes[offset++]!==0xff)break;
  while(bytes[offset]===0xff)offset++;
  const marker=bytes[offset++];
  if(marker===0xda)break;
  if(offset+2>bytes.length)break;
  const length=bytes.readUInt16BE(offset);
  if(length<2||offset+length>bytes.length)break;
  if([0xc0,0xc1,0xc2].includes(marker)){
   if(length<8)break;
   const height=bytes.readUInt16BE(offset+3),width=bytes.readUInt16BE(offset+5);
   if(!width||!height||width>maxDimension||height>maxDimension)fail(400,'Image dimensions exceed the allowed size.');
   dimensions=true;
  }
  offset+=length;
 }
 if(!dimensions)fail(400,'Invalid JPEG portrait.');
 return bytes;
}
