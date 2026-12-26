import type {MealStats} from "../lib/meal-plan";

// All counts use a single SQL read over bounded rows (500 responses, 200 planned guests).
// Responses against generic links or removed guest rows are not silently matched by name.
export async function mealStats(db:D1Database,owner:string,slug:string):Promise<MealStats|null>{
 return db.prepare(`SELECT
 (SELECT COUNT(*) FROM responses r WHERE r.slug=i.slug AND r.attendance='yes') AS yes,
 (SELECT COUNT(*) FROM responses r WHERE r.slug=i.slug AND r.attendance='no') AS no,
 (SELECT COALESCE(SUM(r.guests),0) FROM responses r WHERE r.slug=i.slug AND r.attendance='yes') AS headcount,
 (SELECT COALESCE(SUM(r.guests-r.children),0) FROM responses r WHERE r.slug=i.slug AND r.attendance='yes' AND r.children IS NOT NULL) AS knownAdults,
 (SELECT COALESCE(SUM(r.children),0) FROM responses r WHERE r.slug=i.slug AND r.attendance='yes') AS knownChildren,
 (SELECT COALESCE(SUM(r.guests),0) FROM responses r WHERE r.slug=i.slug AND r.attendance='yes' AND r.children IS NULL) AS unknownAges,
 (SELECT COUNT(*) FROM invitation_guests g WHERE g.slug=i.slug AND g.invited=1 AND NOT EXISTS(SELECT 1 FROM responses r WHERE r.slug=g.slug AND r.guest_id=g.id)) AS unanswered,
 (SELECT COUNT(*) FROM invitation_guests g WHERE g.slug=i.slug AND g.invited=0 AND NOT EXISTS(SELECT 1 FROM responses r WHERE r.slug=g.slug AND r.guest_id=g.id)) AS notInvited,
 (SELECT COUNT(*) FROM responses r WHERE r.slug=i.slug AND r.attendance='yes' AND NOT EXISTS(SELECT 1 FROM invitation_guests g WHERE g.slug=r.slug AND g.id=r.guest_id)) AS unmatchedYes,
 (SELECT COUNT(*) FROM responses r WHERE r.slug=i.slug AND r.source='phone') AS phone
 FROM invitations i JOIN creators c ON c.id=i.owner_id WHERE i.slug=? AND i.owner_id=? AND c.enabled=1`).bind(slug,owner).first<MealStats>()
}
export async function recordPhoneResponse(db:D1Database,owner:string,slug:string,id:string,attendance:"yes"|"no",guests:number,children:number|null){
 // Same durable 500-response limit, trigger and per-guest unique index as online RSVP;
 // does not overwrite an existing response. Owner can use audited response correction.
 const result=await db.prepare(`INSERT INTO responses(slug,request_id,name,attendance,guests,wish,created_at,guest_id,source,children)
 SELECT i.slug,?,g.name,?,?,'',?,g.id,'phone',?
 FROM invitations i JOIN invitation_guests g ON i.slug=g.slug JOIN creators c ON c.id=i.owner_id
 WHERE i.slug=? AND i.owner_id=? AND c.enabled=1 AND g.id=? AND i.response_count<500 ON CONFLICT DO NOTHING RETURNING request_id`)
 .bind(crypto.randomUUID(),attendance,guests,Date.now(),children,slug,owner,id).first<{request_id:string}>();
 // D1 counts the response_count trigger write in meta.changes, unlike Node SQLite.
 // RETURNING detects exactly the successful insertion without a second query.
 return !!result;
}
