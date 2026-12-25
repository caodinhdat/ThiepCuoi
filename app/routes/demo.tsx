import { Link,useLoaderData } from "react-router";
import { demoWedding, isTemplate } from "../lib/wedding";
import { RsvpForm } from "../components/RsvpForm";
import { Invitation } from "../components/Invitation";
export async function loader({request}: {request: Request}) {
  const t = new URL(request.url).searchParams.get("template");
  return { template: isTemplate(t) ? t : "do-son" as const };
}
export function meta() { return [
  {title: "Minh Quân & Thanh Mai | Thiệp cưới minh hoạ"},
  {name:"description",content:"Trân trọng kính mời bạn đến chung vui trong ngày trọng đại. Đây là thiệp mẫu, dữ liệu hư cấu."},
  {property:"og:title",content:"Minh Quân & Thanh Mai · 14.03.2027"},
  {property:"og:description",content:"Trân trọng kính mời bạn chung vui · Thiệp mẫu"},
  {name:"robots",content:"noindex"}
]; }
export default function Demo() { const {template}=useLoaderData<typeof loader>(); return <main className="public-invitation"><div className="sample-actions"><Link className="outline-button" to="/templates">Kho mẫu</Link><Link className="primary-button" to={"/studio?template="+template}>Dùng mẫu này</Link></div><Invitation wedding={demoWedding} template={template} guestForm={<RsvpForm slug="demo" demo/>}/></main>; }
