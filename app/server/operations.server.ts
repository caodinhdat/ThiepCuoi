// Bounded pilot aggregates; never return creator IDs, invitation JSON, guest
// rows, media keys, access codes or secrets. Cloudflare account usage is not
// available via these bindings and must not be inferred from these counts.
export type OperationCounts={creators:number;enabled:number;invitations:number;published:number;responses:number;photos:number;photoBytes:number;pendingMedia:number;todayUploads:number;dailyOwnerRows:number};
export async function operationCounts(db:D1Database,actor:string,now=Date.now()){
 const day=new Date(now).toISOString().slice(0,10);
 return db.prepare(`WITH
   c AS (SELECT enabled FROM creators LIMIT 21),
   i AS (SELECT CASE WHEN published_json IS NULL THEN 0 ELSE 1 END AS published,response_count FROM invitations LIMIT 401),
   m AS (SELECT bytes,state FROM invitation_media LIMIT 801),
   p AS (SELECT bytes,state FROM memory_photos LIMIT 401),
   d AS (SELECT attempts FROM media_daily WHERE day=? LIMIT 21)
 SELECT (SELECT COUNT(*) FROM c) AS creators,(SELECT COALESCE(SUM(enabled),0) FROM c) AS enabled,
   (SELECT COUNT(*) FROM i) AS invitations,(SELECT COALESCE(SUM(published),0) FROM i) AS published,
   (SELECT COALESCE(SUM(response_count),0) FROM i) AS responses,
   (SELECT COUNT(*) FROM m)+(SELECT COUNT(*) FROM p) AS photos,
   (SELECT COALESCE(SUM(bytes),0) FROM m)+(SELECT COALESCE(SUM(bytes),0) FROM p) AS photoBytes,
   (SELECT COUNT(*) FROM m WHERE state IN ('pending','deleting'))+(SELECT COUNT(*) FROM p WHERE state IN ('uploading','deleting')) AS pendingMedia,
   (SELECT COALESCE(SUM(attempts),0) FROM d) AS todayUploads,(SELECT COUNT(*) FROM d) AS dailyOwnerRows
 WHERE EXISTS(SELECT 1 FROM creators WHERE id=? AND role='admin' AND enabled=1)`).bind(day,actor).first<OperationCounts>();
}
