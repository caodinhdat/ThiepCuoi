import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const child=spawn(process.execPath,[root+"node_modules/@react-router/dev/bin.cjs","dev","--host","127.0.0.1",...process.argv.slice(2)],{cwd:root,stdio:"inherit",env:{...process.env,CLOUDFLARE_ENV:"pilot"}});
child.on("exit",code=>process.exit(code??1));
