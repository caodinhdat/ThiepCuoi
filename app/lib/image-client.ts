import {MEDIA_MAX_BYTES,MEDIA_MAX_DIM} from "./media";
export async function compressPhoto(file:File):Promise<Blob>{
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8*1024*1024||!file.size)throw Error("Chọn JPEG, PNG hoặc WebP tối đa 8 MB.");
 const image=await createImageBitmap(file);
 try{
  if(image.width*image.height>40_000_000)throw Error("Ảnh có độ phân giải quá lớn.");
  const canvas=document.createElement("canvas");const ctx=canvas.getContext("2d");if(!ctx)throw Error("Trình duyệt không hỗ trợ nén ảnh.");
  for(const dim of [MEDIA_MAX_DIM,1200,900,640]){
   const scale=Math.min(dim/Math.max(image.width,image.height),1);canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
   for(const quality of [.84,.68,.50]){const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));if(blob&&blob.size<=MEDIA_MAX_BYTES)return blob}
  }
  throw Error("Không thể nén ảnh dưới 300 KB. Vui lòng chọn ảnh khác.");
 }finally{image.close()}
}
