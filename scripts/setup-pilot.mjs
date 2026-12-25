// Creates ONLY local D1 migrations + one local owner. Never runs --remote.
import {randomBytes,createHash} from "node:crypto";
import {existsSync,readFileSync,writeFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const file=root+".pilot-owner.txt",vars=root+".dev.vars.pilot";
const code=existsSync(file)?readFileSync(file,"utf8").trim():randomBytes(32).toString("base64url");
if(!/^[A-Za-z0-9_-]{43}$/.test(code))throw Error("Invalid local access code file.");
if(!existsSync(file))writeFileSync(file,code+"\n",{flag:"wx",mode:0o600});
if(!existsSync(vars))writeFileSync(vars,`PILOT_ENABLED="1"\nLOCAL_PILOT="1"\nMEDIA_ENABLED="1"\nSESSION_SECRET="${randomBytes(32).toString("base64url")}"\n`,{flag:"wx",mode:0o600});
if(existsSync(vars)){const existing=readFileSync(vars,"utf8");if(!/^MEDIA_ENABLED=/m.test(existing))writeFileSync(vars,existing.trimEnd()+'\nMEDIA_ENABLED="1"\n',{mode:0o600})}
const cli=root+"node_modules/wrangler/bin/wrangler.js";
function run(args){const result=spawnSync(process.execPath,[cli,...args],{cwd:root,stdio:"inherit"});if(result.status!==0)process.exit(result.status||1)}
run(["d1","migrations","apply","DB","--env","pilot","--local"]);
const hash=createHash("sha256").update(code).digest("hex"),id=randomBytes(16).toString("base64url");
run(["d1","execute","DB","--env","pilot","--local","--command",`INSERT INTO creators(id,access_hash) VALUES ('${id}','${hash}') ON CONFLICT(access_hash) DO NOTHING`]);
console.log("Local D1 ready. Read your private access code from .pilot-owner.txt; keep it local.");
