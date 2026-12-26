import type {PortfolioBrandChange,PortfolioProject,PortfolioWorkflowChange} from "../lib/studio-portfolio";
const studioGuard="c.enabled=1 AND (c.role='admin' OR (c.paid_plan='studio' AND c.paid_until>?))";
type ProjectRow=Omit<PortfolioProject,"published">&{published:number};
const projectColumns="i.slug,json_extract(i.draft_json,'$.wedding.groom') AS groom,json_extract(i.draft_json,'$.wedding.bride') AS bride,json_extract(i.draft_json,'$.wedding.date') AS date,i.published_json IS NOT NULL AS published,COALESCE(p.workflow,'new') AS status,COALESCE(p.private_note,'') AS privateNote,COALESCE(p.public_brand,'') AS publicBrand,COALESCE(p.revision,0) AS revision";
const projectsSql="SELECT "+projectColumns+" FROM invitations i JOIN creators c ON c.id=i.owner_id LEFT JOIN invitation_studio_projects p ON i.slug=p.slug WHERE i.owner_id=? AND i.archived_at IS NULL AND "+studioGuard;
const project=(r:ProjectRow):PortfolioProject=>({...r,published:r.published===1});
export async function studioPortfolio(db:D1Database,owner:string){
 const rows=await db.prepare(projectsSql+" ORDER BY i.updated_at DESC,i.slug LIMIT 20").bind(owner,Date.now()).all<ProjectRow>();
 return rows.results.map(project);
}
export async function studioPortfolioProject(db:D1Database,owner:string,slug:string){
 const row=await db.prepare(projectsSql+" AND i.slug=?").bind(owner,Date.now(),slug).first<ProjectRow>();return row?project(row):null;
}
async function savePortfolio(db:D1Database,owner:string,slug:string,change:PortfolioWorkflowChange|PortfolioBrandChange,kind:"workflow"|"brand"){
 // One bounded row per already-existing invitation. Recheck ownership, active Studio plan and revision IN the upsert.
 // Different update actions never overwrite one another's fields. Revision 0 means no row yet.
 const workflow=kind==="workflow"?change as PortfolioWorkflowChange:null,brand=kind==="brand"?change as PortfolioBrandChange:null;
 const publicationGuard=workflow?.status==="delivered"?" AND (i.published_json IS NOT NULL OR EXISTS(SELECT 1 FROM invitation_studio_projects p WHERE p.slug=i.slug AND p.workflow='delivered'))":brand?.publicBrand?" AND i.published_json IS NOT NULL":"";
 const cols=workflow?"workflow,private_note":"public_brand";
 const values=workflow?[workflow.status,workflow.privateNote]:[brand!.publicBrand];
 const assignments=workflow?"workflow=excluded.workflow,private_note=excluded.private_note":"public_brand=excluded.public_brand";
 const sql="INSERT INTO invitation_studio_projects (slug,"+cols+",revision,updated_at) SELECT i.slug,"+values.map(()=>"?").join(",")+",1,? FROM invitations i JOIN creators c ON c.id=i.owner_id WHERE i.slug=? AND i.owner_id=? AND i.archived_at IS NULL AND "+studioGuard+publicationGuard+" AND (?=0 OR EXISTS(SELECT 1 FROM invitation_studio_projects p WHERE p.slug=i.slug AND p.revision=?)) ON CONFLICT(slug) DO UPDATE SET "+assignments+",revision=invitation_studio_projects.revision+1,updated_at=excluded.updated_at WHERE invitation_studio_projects.revision=?";
 const now=Date.now(),result=await db.prepare(sql).bind(...values,now,slug,owner,now,change.revision,change.revision,change.revision).run();
 return result.meta.changes===1;
}
export const savePortfolioWorkflow=(db:D1Database,owner:string,slug:string,v:PortfolioWorkflowChange)=>savePortfolio(db,owner,slug,v,"workflow");
export const publishPortfolioBrand=(db:D1Database,owner:string,slug:string,v:PortfolioBrandChange)=>savePortfolio(db,owner,slug,v,"brand");
export async function publicStudioBrand(db:D1Database,slug:string){
 // Read only the deliberately published text label, never notes, workflow or owner details.
 // Expiration or disabling creator hides credit but does not revoke a published invitation.
 const row=await db.prepare("SELECT p.public_brand AS brand FROM invitation_studio_projects p JOIN invitations i ON i.slug=p.slug JOIN creators c ON c.id=i.owner_id WHERE p.slug=? AND i.published_json IS NOT NULL AND p.public_brand<>'' AND "+studioGuard).bind(slug,Date.now()).first<{brand:string}>();
 return row?.brand??null;
}
