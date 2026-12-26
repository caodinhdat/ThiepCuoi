import {useLoaderData} from "react-router";
import type {Route} from "./+types/pricing";
import {pilotContext} from "../server/context.server";
import {ready} from "../server/security.server";
import {productSettings} from "../server/access.server";
import {defaultSettings} from "../lib/access";
import {ProductNav,ProductFooter} from "../components/ProductNav";
import {PlanChooser} from "../components/PlanChooser";
export async function loader({request,context}:Route.LoaderArgs){const {env}=context.get(pilotContext);return {settings:ready(request,env)?await productSettings(env.DB!):defaultSettings}}
export default function Pricing(){const {settings}=useLoaderData<typeof loader>();return <div className="studio"><ProductNav/><main className="product-main"><section className="product-title"><p className="label">GÓI DỊCH VỤ</p><h1>Chọn trải nghiệm phù hợp</h1><p>Từ một thiệp cho ngày vui của bạn đến không gian quản lý nhiều dự án cưới.</p></section><PlanChooser settings={settings}/><section className="product-section"><h2>Giải đáp trước khi chọn gói</h2><details className="faq"><summary>Hỷ Studio đã thu phí chưa?</summary><p>Chưa. Đây là bảng gói dự kiến và công cụ tính thử, không tạo đơn hàng hoặc đăng ký định kỳ.</p></details><details className="faq"><summary>Thời hạn lưu thiệp và album là bao lâu?</summary><p>Chưa chốt chính sách thời hạn lưu ảnh, gia hạn hoặc xoá dữ liệu. Pilot hiện có giới hạn riêng.</p></details><details className="faq"><summary>Studio nhiều nhân viên có thể dùng chung không?</summary><p>Pilot chỉ có chủ không gian. Tài khoản được cấp quyền Studio có màn tiến độ dự án và tùy chọn công khai tên studio trên từng thiệp. Chưa hỗ trợ chia sẻ tài khoản hoặc phân quyền nhân viên.</p></details></section></main><ProductFooter/></div>}
