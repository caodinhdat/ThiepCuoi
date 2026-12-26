// Bounded opening art presets independent from the invitation's body and palette.
export const openingArts=[
 {id:"template",name:"Theo mẫu thiệp",description:"Giữ phong bì của mẫu đang chọn."},
 {id:"ivory-folds",name:"Lụa Ngà",description:"Nền vải mờ, ánh hồng đất, bìa sáng thanh lịch."},
 {id:"olive-paper",name:"Nhánh Ô-liu",description:"Giấy mỹ thuật ngà, xanh ô-liu và khung hoa lá."},
] as const;
export type OpeningArt=typeof openingArts[number]["id"];
export const isOpeningArt=(value:unknown):value is OpeningArt=>openingArts.some(art=>art.id===value);
export const openingArt=(value:unknown):OpeningArt=>isOpeningArt(value)?value:"template";
