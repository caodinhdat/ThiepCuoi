/** Album presentation choices are bounded identifiers. No arbitrary styles,
 * remote image URLs, or markup are accepted. Existing snapshots default to
 * the original template album layout. */
export const galleryLayouts = [
  {id:"template",label:"Mặc định của mẫu",description:"Khung ảnh gốc, nhẹ nhàng"},
  {id:"editorial",label:"Tạp chí",description:"Ảnh chủ đạo cùng lưới ảnh phụ"},
  {id:"polaroid",label:"Ảnh lưu niệm",description:"Ảnh in viền trắng, nét hoài cổ"},
  {id:"arch",label:"Khung vòm",description:"Vòm thanh lịch, hai đường viền"},
  {id:"cinema",label:"Điện ảnh",description:"Khung lớn, lật ảnh theo ý bạn"},
  {id:"mosaic",label:"Ghép ảnh nghệ thuật",description:"Nhịp ảnh cao thấp, đầy cảm xúc"},
] as const;
export type GalleryLayout = typeof galleryLayouts[number]["id"];
export function isGalleryLayout(value:unknown):value is GalleryLayout{
  return typeof value==="string"&&galleryLayouts.some(layout=>layout.id===value);
}
export function galleryLayout(value:unknown):GalleryLayout{
  return isGalleryLayout(value)?value:"template";
}
