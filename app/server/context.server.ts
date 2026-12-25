import { createContext } from "react-router";
import type { PilotEnv } from "./security.server";
export const pilotContext=createContext<{env:PilotEnv;nonce:string}>();
