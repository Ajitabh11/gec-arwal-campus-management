export async function api(path,options={}){
 const res=await fetch('/api'+path,{...options,credentials:'same-origin',cache:'no-store',headers:{...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});
 let data;try{data=await res.json()}catch{data={error:'Server returned an invalid response.'}}
 if(!res.ok){const error=new Error(data.error||'Request failed ('+res.status+')');error.status=res.status;throw error}
 return data;
}
