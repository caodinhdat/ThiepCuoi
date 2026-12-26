import {redirect,useLoaderData} from "react-router";
import type {Route} from "./+types/workspace-portfolio";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {readViewer} from "../server/access.server";
import {canManagePortfolio} from "../lib/studio-portfolio";
import {studioPortfolio} from "../server/studio-portfolio.server";
import {WorkspaceFrame} from "../components/WorkspaceNav";
import {StudioPortfolio} from "../components/StudioPortfolio";
export async function loader({request,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);
 if(!ready(request,env))throw new Response("Không khả dụng",{status:404});
 const owner=await sessionOwner(request,env);
 if(!owner)return redirect("/studio");
 if(!canManagePortfolio(await readViewer(env.DB!,owner)))throw new Response("Cần quyền Studio",{status:403});
 return {projects:await studioPortfolio(env.DB!,owner)};
}
export function meta(){return [{title:"Dự án khách hàng | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
export default function WorkspacePortfolio(){const {projects}=useLoaderData<typeof loader>();return <WorkspaceFrame title="Dự án khách hàng" subtitle="Theo dõi từng hồ sơ thiệp, tiến độ duyệt và bàn giao."><StudioPortfolio initial={projects}/></WorkspaceFrame>}
