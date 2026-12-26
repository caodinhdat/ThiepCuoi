// Explicit one-way bridge for the locked public demo only. Never read or send
// an owner session, auth token, server record or private media to the review.
import {transferredDraft} from "./draft-transfer";
import {mediaReferences} from "./invitation-media";
const REVIEW_TRANSFER="hy-studio-review-v36-editor-transfer";
export function bridgeDraftToReview(){
 const draft=transferredDraft();
 if(!draft||mediaReferences(draft.wedding.details).length)throw Error("Không còn bản chỉnh thử hợp lệ trong tab này.");
 // Source draft remains available if browser navigation is interrupted. The
 // review consumes its own copy when the user explicitly creates a mock card.
 sessionStorage.setItem(REVIEW_TRANSFER,JSON.stringify(draft));
 return draft;
}
