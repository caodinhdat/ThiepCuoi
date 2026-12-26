/** Only these crop ratios are supported. No user-supplied CSS/coordinates are stored. */
export const cropFormats=[
 {id:"original",label:"Giữ nguyên / QR",ratio:null},
 {id:"portrait",label:"Dọc 2:3 (bìa)",ratio:2/3},
 {id:"landscape",label:"Ngang 4:3 (bìa)",ratio:4/3},
 {id:"square",label:"Vuông 1:1",ratio:1}
] as const;
export type CropFormat=typeof cropFormats[number]["id"];
export type PhotoCrop={format:CropFormat;x:number;y:number;zoom:number};
export type CropRect={x:number;y:number;width:number;height:number};
export const originalCrop:PhotoCrop={format:"original",x:50,y:50,zoom:100};
const bounded=(value:number,min:number,max:number,fallback:number)=>Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
export function photoCropRect(width:number,height:number,crop:PhotoCrop=originalCrop):CropRect{
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)throw Error("Kích thước ảnh không hợp lệ.");
 const ratio=cropFormats.find(f=>f.id===crop.format)?.ratio;
 if(!ratio)return {x:0,y:0,width,height};
 // The zoom applies to the maximal crop, and positions slide within the remaining image.
 const zoom=bounded(crop.zoom,100,200,100)/100;
 const w=Math.min(width,height*ratio)/zoom,h=Math.min(height,width/ratio)/zoom;
 return {x:(width-w)*bounded(crop.x,0,100,50)/100,y:(height-h)*bounded(crop.y,0,100,50)/100,width:w,height:h};
}
export function cropOutputSize(rect:CropRect,maxDimension:number){
 const scale=Math.min(1,maxDimension/Math.max(rect.width,rect.height));
 return {width:Math.max(1,Math.round(rect.width*scale)),height:Math.max(1,Math.round(rect.height*scale))};
}
/** The same paint routine is used for local preview and JPEG export. */
export function paintCrop(canvas:HTMLCanvasElement,image:ImageBitmap,crop:PhotoCrop,maxDimension:number){
 const rect=photoCropRect(image.width,image.height,crop),size=cropOutputSize(rect,maxDimension);
 canvas.width=size.width;canvas.height=size.height;
 const context=canvas.getContext("2d");
 if(!context)throw Error("Trình duyệt không hỗ trợ chỉnh ảnh.");
 context.fillStyle="#fff";context.fillRect(0,0,size.width,size.height);
 context.drawImage(image,rect.x,rect.y,rect.width,rect.height,0,0,size.width,size.height);
 return size;
}
