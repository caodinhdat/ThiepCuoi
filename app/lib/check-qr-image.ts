/** A client-side quality check only; never treats decoded text as a payment or verified account. */
export async function readableQrImage(src:string):Promise<boolean>{
 try{
  if(!src)return false;
  const img=new Image();img.src=src;await img.decode();
  const scale=Math.min(1,900/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement("canvas");c.width=Math.round(img.naturalWidth*scale);c.height=Math.round(img.naturalHeight*scale);const ctx=c.getContext("2d");if(!ctx||!c.width||!c.height)return false;
  ctx.drawImage(img,0,0,c.width,c.height);const pixels=ctx.getImageData(0,0,c.width,c.height);const {default:jsQR}=await import("jsqr");
  return Boolean(jsQR(pixels.data,c.width,c.height,{inversionAttempts:"attemptBoth"})?.data);
 }catch{return false}
}
