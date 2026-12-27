import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useRouteLoaderData,useLoaderData } from "react-router";
import type { Route } from "./+types/root";
import "./app.css";
import { pilotContext } from "./server/context.server";
export const links: Route.LinksFunction = () => [{rel:"icon",href:"/favicon.svg",type:"image/svg+xml"}];
import {requestViewer} from "./server/access.server";
import {ViewerContext} from "./components/ViewerContext";
export async function loader({context,request}:Route.LoaderArgs){const {nonce,env}=context.get(pilotContext);return {nonce,viewer:await requestViewer(request,env)}}
export const shouldRevalidate=()=>false;
export function Layout({children}: {children: React.ReactNode}) {
  const nonce=useRouteLoaderData<typeof loader>("root")?.nonce;
  return <html lang="vi"><head><meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><Meta/><Links/></head><body>{children}<ScrollRestoration nonce={nonce}/><Scripts nonce={nonce}/></body></html>;
}
export default function App(){const {viewer}=useLoaderData<typeof loader>();return <ViewerContext.Provider value={viewer}><Outlet/></ViewerContext.Provider>;}
export function ErrorBoundary({error}: Route.ErrorBoundaryProps) {
  const status=isRouteErrorResponse(error)?error.status:500;
  const missing=status===404;
  return <main className="p-8"><h1>{missing?"Thiệp không khả dụng":status===403?"Bạn không có quyền truy cập":status===503?"Hệ thống tạm nghỉ":"Có lỗi xảy ra"}</h1><p><a href="/">Quay lại trang tạo thiệp</a></p></main>;
}

import "./components/ui-v42.css";
