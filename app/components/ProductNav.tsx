import {Link,NavLink} from "react-router";
export function ProductNav({studio=false}:{studio?:boolean}) {
 return <header className="product-nav"><Link className="wordmark" to="/"><span aria-hidden="true">Hỷ</span><div>HỶ <b>STUDIO</b><small>THIỆP CƯỚI ONLINE</small></div></Link>
 <nav aria-label="Điều hướng chính"><NavLink to="/" end>Trang chủ</NavLink><NavLink to="/templates">Kho mẫu</NavLink><NavLink to="/guide">Hướng dẫn</NavLink><NavLink to="/pricing">Gói dịch vụ</NavLink></nav>
 <Link className="primary-button" to={studio?"/templates":"/studio"}>{studio?"Tạo thiệp":"Quản lý thiệp"}</Link></header>
}
export function ProductFooter(){return <footer className="product-footer"><strong>Hỷ Studio</strong><p>Gửi yêu thương, lưu giữ ngày chung đôi.</p><div><Link to="/templates">Kho mẫu</Link><Link to="/guide">Hướng dẫn</Link><Link to="/pricing">Gói dịch vụ</Link><Link to="/studio">Quản lý thiệp</Link></div><small>Phiên bản thử nghiệm · Chưa thu phí</small></footer>}
