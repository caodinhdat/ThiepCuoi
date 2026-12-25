import {useLoaderData} from "react-router";
import type {Route} from "./+types/workspace-billing";
import {workspaceLoader} from "../server/workspace-loader.server";
import {WorkspacePanel} from "../components/WorkspacePanel";
export function loader(args:Route.LoaderArgs){return workspaceLoader(args,"billing")}
export function meta(){return [{title:"Không gian làm việc | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
export default function Workspace(){const data=useLoaderData<typeof loader>();return <WorkspacePanel {...data}/>}
