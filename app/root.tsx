import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import type { Route } from "./+types/root";
import "./app.css";
export const links: Route.LinksFunction = () => [{rel:"icon",href:"/favicon.svg",type:"image/svg+xml"}];
export function Layout({children}: {children: React.ReactNode}) {
  return <html lang="vi"><head><meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><Meta/><Links/></head><body>{children}<ScrollRestoration/><Scripts/></body></html>;
}
export default function App(){return <Outlet/>;}
export function ErrorBoundary({error}: Route.ErrorBoundaryProps) {
  const missing = isRouteErrorResponse(error) && error.status===404;
  return <main className="p-8"><h1>{missing?"Không tìm thấy trang":"Có lỗi xảy ra"}</h1><p><a href="/">Quay lại trang tạo thiệp</a></p></main>;
}
