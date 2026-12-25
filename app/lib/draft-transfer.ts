import {parseDraft,type InvitationDraft} from "./lifecycle";
const KEY="hy-studio-editor-transfer";
export function transferDraft(draft:InvitationDraft){const safe=parseDraft(draft);if(!safe)throw Error("Kiểm tra tên, ngày cưới, lời mời và lịch lễ trước khi tạo thiệp.");sessionStorage.setItem(KEY,JSON.stringify(safe))}
export function transferredDraft(){try{return parseDraft(JSON.parse(sessionStorage.getItem(KEY)||"null"))}catch{return null}}
export function clearTransferredDraft(){try{sessionStorage.removeItem(KEY)}catch{}}
