import {createContext,useContext} from "react";
import {guestViewer} from "../lib/access";
export const ViewerContext=createContext(guestViewer);
export const useViewer=()=>useContext(ViewerContext);
