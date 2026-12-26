import {parseDraft} from "../lib/lifecycle";
import {type FamilyPair,type FamilySide,type ReviewSummary,type ReviewSubmission,REVIEW_LIFETIME_MS,reviewView,parseReviewSubmission,emptyNotes} from "../lib/family";
import {digest,randomToken} from "./security.server";
export async function familyPair(db:D1Database,owner:string,slug:string){return db.prepare("SELECT groom_slug AS groomSlug,bride_slug AS brideSlug FROM family_weddings WHERE owner_id=? AND (groom_slug=? OR bride_slug=?)").bind(owner,slug,slug).first<FamilyPair>()}
export async function linkFamily(db:D1Database,owner:string,groom:string,bride:string){
 if(groom===bride)return false;
 // Atomic duplicate guard covers opposite columns too. Both invitations must belong to this enabled owner.
 const result=await db.prepare("INSERT INTO family_weddings(groom_slug,bride_slug,owner_id,created_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1) AND (SELECT COUNT(*) FROM invitations WHERE owner_id=? AND archived_at IS NULL AND slug IN (?,?))=2 AND NOT EXISTS(SELECT 1 FROM family_weddings WHERE groom_slug IN (?,?) OR bride_slug IN (?,?))").bind(groom,bride,owner,Date.now(),owner,owner,groom,bride,groom,bride,groom,bride).run();
 return result.meta.changes===1;
}
export async function unlinkFamily(db:D1Database,owner:string,slug:string,groom:string,bride:string){const result=await db.prepare("DELETE FROM family_weddings WHERE owner_id=? AND groom_slug=? AND bride_slug=? AND (groom_slug=? OR bride_slug=?) AND EXISTS(SELECT 1 FROM creators WHERE id=? AND enabled=1)").bind(owner,groom,bride,slug,slug,owner).run();return result.meta.changes===1}
interface ReviewRow {side:FamilySide;revision:number;expiresAt:number;revoked:number;decision:ReviewSubmission["decision"]|null;notesJson:string;repliedAt:number|null}
export async function ownerReviews(db:D1Database,owner:string,slug:string):Promise<ReviewSummary[]>{
 const {results}=await db.prepare("SELECT r.family_side AS side,r.revision,r.expires_at AS expiresAt,r.revoked,r.decision,r.notes_json AS notesJson,r.replied_at AS repliedAt FROM invitation_reviews r JOIN invitations i ON i.slug=r.slug WHERE r.slug=? AND i.owner_id=? ORDER BY r.family_side LIMIT 2").bind(slug,owner).all<ReviewRow>();
 return results.map(({notesJson,revoked,...r})=>({...r,revoked:revoked===1,notes:r.decision?parseReviewSubmission({decision:r.decision,notes:JSON.parse(notesJson)})?.notes??emptyNotes():emptyNotes()}));
}
export async function issueReview(db:D1Database,owner:string,slug:string,side:FamilySide,revision:number){
 const token=randomToken(),hash=await digest(token),expiresAt=Date.now()+REVIEW_LIFETIME_MS;
 // Only two rows per invitation; rotation atomically invalidates the old link and old feedback.
 const result=await db.prepare("INSERT INTO invitation_reviews(slug,family_side,token_hash,revision,expires_at) SELECT i.slug,?,?,i.revision,? FROM invitations i JOIN creators c ON c.id=i.owner_id WHERE i.slug=? AND i.owner_id=? AND i.revision=? AND i.archived_at IS NULL AND c.enabled=1 ON CONFLICT(slug,family_side) DO UPDATE SET token_hash=excluded.token_hash,revision=excluded.revision,expires_at=excluded.expires_at,revoked=0,decision=NULL,notes_json='{}',replied_at=NULL").bind(side,hash,expiresAt,slug,owner,revision).run();
 return result.meta.changes===1?{token,expiresAt}:null;
}
export async function revokeReview(db:D1Database,owner:string,slug:string,side:FamilySide){const result=await db.prepare("UPDATE invitation_reviews SET revoked=1 WHERE slug=? AND family_side=? AND revoked=0 AND EXISTS(SELECT 1 FROM invitations i JOIN creators c ON c.id=i.owner_id WHERE i.slug=invitation_reviews.slug AND i.owner_id=? AND c.enabled=1)").bind(slug,side,owner).run();return result.meta.changes===1}
// The draft itself is intentionally never returned: only the selected review fields, excluding banking/photos/guests/tokens.
export async function readReview(db:D1Database,hash:string){
 const row=await db.prepare("SELECT r.family_side AS side,r.revision,r.expires_at AS expiresAt,r.decision,i.draft_json AS draftJson FROM invitation_reviews r JOIN invitations i ON i.slug=r.slug JOIN creators c ON c.id=i.owner_id WHERE r.token_hash=? AND r.revoked=0 AND r.expires_at>? AND r.revision=i.revision AND c.enabled=1").bind(hash,Date.now()).first<{side:FamilySide;revision:number;expiresAt:number;decision:ReviewSubmission["decision"]|null;draftJson:string}>();
 if(!row)return null;const draft=parseDraft(JSON.parse(row.draftJson));if(!draft)return null;
 const {draftJson,...status}=row;return {...status,content:reviewView(draft)};
}
export async function submitReview(db:D1Database,hash:string,submission:ReviewSubmission){
 const result=await db.prepare("UPDATE invitation_reviews SET decision=?,notes_json=?,replied_at=? WHERE token_hash=? AND revoked=0 AND expires_at>? AND decision IS NULL AND EXISTS(SELECT 1 FROM invitations i JOIN creators c ON c.id=i.owner_id WHERE i.slug=invitation_reviews.slug AND i.revision=invitation_reviews.revision AND c.enabled=1)").bind(submission.decision,JSON.stringify(submission.notes),Date.now(),hash,Date.now()).run();
 return result.meta.changes===1;
}
