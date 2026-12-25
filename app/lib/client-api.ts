export async function post<T>(path:string,data:unknown):Promise<T>{
 const res=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify(data)});
 const body=await res.json().catch(()=>null) as (T&{error?:string})|null;
 if(!res.ok||!body)throw Error(body?.error||"Không thể kết nối. Vui lòng thử lại.");
 return body;
}
export async function uploadPhoto(slug:string,blob:Blob){const r=await fetch("/api/studio/"+slug+"/media-upload",{method:"POST",headers:{"Content-Type":"image/jpeg"},credentials:"same-origin",body:blob});const value=await r.json().catch(()=>null) as {asset?:import("./media").MediaAsset;error?:string}|null;if(!r.ok||!value?.asset)throw Error(value?.error||"Không tải được ảnh.");return value.asset}
export function photoSrc(slug:string,id:string){return "/m/"+slug+"/"+id}
