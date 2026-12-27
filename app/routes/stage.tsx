import {ProductNav,ProductFooter} from "../components/ProductNav";
import {WeddingStage} from "../components/WeddingStage";
export function meta(){return [{title:"Trình chiếu LED & slide ảnh cưới | Hỷ Studio"}]}
export default function Stage(){return <div className="studio"><ProductNav/><main className="product-main"><WeddingStage/></main><ProductFooter/></div>}
