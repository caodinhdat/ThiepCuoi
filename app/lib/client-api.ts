export async function post<T>(path:string,data:unknown):Promise<T>{
 const res=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify(data)});
 const body=await res.json().catch(()=>null) as (T&{error?:string})|null;
 if(!res.ok||!body)throw Error(body?.error||"Không thể kết nối. Vui lòng thử lại.");
 return body;
}
