import {MEDIA_MAX_BYTES,MEDIA_MAX_DIM} from "./media";
import {originalCrop,paintCrop,type PhotoCrop} from "./image-crop";
export function validatePhotoFile(file:File){
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8*1024*1024||!file.size)throw Error("Chọn JPEG, PNG hoặc WebP tối đa 8 MB.");
}
export async function decodePhoto(file:File):Promise<ImageBitmap>{
 validatePhotoFile(file);
 if(typeof createImageBitmap!=="function")throw Error("Trình duyệt chưa hỗ trợ chỉnh ảnh. Hãy thử Chrome hoặc Safari mới.");
 let image:ImageBitmap;
 try{image=await createImageBitmap(file)}catch{throw Error("Không đọc được ảnh. Hãy chọn một ảnh JPEG, PNG hoặc WebP khác.")}
 if(!image.width||!image.height||image.width*image.height>40_000_000){image.close();throw Error("Ảnh có độ phân giải quá lớn hoặc không hợp lệ.")}
 return image;
}
/** Re-encode from the local bitmap; the raw file, EXIF and crop settings never leave the device. */
export async function compressBitmap(image:ImageBitmap,crop:PhotoCrop=originalCrop):Promise<Blob>{
 const canvas=document.createElement("canvas");
 try{
  for(const dim of [MEDIA_MAX_DIM,1200,900,640]){
   paintCrop(canvas,image,crop,dim);
   for(const quality of [.84,.68,.50]){
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
    if(blob?.type==="image/jpeg"&&blob.size>0&&blob.size<=MEDIA_MAX_BYTES)return blob;
   }
  }
  throw Error("Không thể nén ảnh dưới 300 KB. Vui lòng chọn ảnh khác.");
 }finally{canvas.width=0;canvas.height=0}
}
export async function compressPhoto(file:File):Promise<Blob>{
 const image=await decodePhoto(file);
 try{return await compressBitmap(image)}finally{image.close()}
}
