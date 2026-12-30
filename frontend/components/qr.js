// QR Model 2, version 2-L, byte mode, mask 0. Exactly 32 ASCII hex characters.
export function passQR(code){
 if(!/^[a-f0-9]{32}$/.test(code))throw Error('Invalid pass');
 const bits=[];const push=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push(v>>>i&1)};
 push(4,4);push(code.length,8);for(const c of code)push(c.charCodeAt(0),8);push(0,4);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));
 const mul=(a,b)=>{let r=0;while(b){if(b&1)r^=a;a<<=1;if(a&256)a^=285;b>>=1}return r};
 let gen=[1],root=1;for(let i=0;i<10;i++){const g=Array(gen.length+1).fill(0);gen.forEach((v,j)=>{g[j]^=v;g[j+1]^=mul(v,root)});gen=g;root=mul(root,2)}
 const rem=[...data,...Array(10).fill(0)];for(let i=0;i<data.length;i++){const factor=rem[i];for(let j=0;j<gen.length;j++)rem[i+j]^=mul(gen[j],factor)}
 const stream=[...data,...rem.slice(-10)].flatMap(v=>Array.from({length:8},(_,i)=>v>>>(7-i)&1));
 const n=25,m=Array.from({length:n},()=>Array(n).fill(null));
 const put=(x,y,v)=>{if(x>=0&&y>=0&&x<n&&y<n)m[y][x]=v?1:0};
 for(const [cx,cy] of [[3,3],[21,3],[3,21]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));put(cx+dx,cy+dy,d!==2&&d!==4)}
 for(let i=8;i<n-8;i++){put(i,6,i%2===0);put(6,i,i%2===0)}
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)put(18+x,18+y,Math.max(Math.abs(x),Math.abs(y))!==1);
 const format=0x77c4;const b=i=>(format>>>i)&1;
 for(let i=0;i<=5;i++)put(8,i,b(i));put(8,7,b(6));put(8,8,b(7));put(7,8,b(8));for(let i=9;i<15;i++)put(14-i,8,b(i));
 for(let i=0;i<8;i++)put(n-1-i,8,b(i));for(let i=8;i<15;i++)put(8,n-15+i,b(i));put(8,n-8,1);
 let k=0,up=true;for(let right=n-1;right>=1;right-=2){if(right===6)right--;for(let v=0;v<n;v++){const y=up?n-1-v:v;for(let j=0;j<2;j++){const x=right-j;if(m[y][x]!==null)continue;put(x,y,(stream[k++]||0)^((x+y)%2===0?1:0))}}up=!up}
 return m;
}
