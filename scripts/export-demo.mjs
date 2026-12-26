import { build } from "esbuild";
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const cssNames=(await readdir(path.join(root,"build/client/assets"))).filter(n=>n.endsWith(".css"));
if(!cssNames.length)throw new Error("Run npm run build first");
let css=(await Promise.all(cssNames.map(n=>readFile(path.join(root,"build/client/assets",n),"utf8")))).join("\n");
for(const name of ["Regular","Bold","Italic","BoldItalic"]){const file="LiberationSerif-"+name+".ttf";const encoded=(await readFile(path.join(root,"public/fonts",file))).toString("base64");css=css.replaceAll("/fonts/"+file,"data:font/ttf;base64,"+encoded)}
const art=Object.fromEntries(await Promise.all(["couple","lotus"].map(async name=>[name,"data:image/svg+xml;base64,"+(await readFile(path.join(root,"public/art",name+".svg"))).toString("base64")])));
const covers=Object.fromEntries(await Promise.all((await readdir(path.join(root,"public/art/covers"))).filter(n=>n.endsWith(".webp")).map(async name=>[name,"data:image/webp;base64,"+(await readFile(path.join(root,"public/art/covers",name))).toString("base64")])));
const extraAssets={};
for(const group of ["cartoon","modern"])for(const name of await readdir(path.join(root,"public/art",group))){
 if(!/\.(webp|svg)$/.test(name))continue;
 const url="/art/"+group+"/"+name,type=name.endsWith(".svg")?"image/svg+xml":"image/webp";
 extraAssets[url]="data:"+type+";base64,"+(await readFile(path.join(root,"public"+url))).toString("base64");
}
for(const name of await readdir(path.join(root,"public/music"))){if(name.endsWith(".mp3"))extraAssets["/music/"+name]="data:audio/mpeg;base64,"+(await readFile(path.join(root,"public/music",name))).toString("base64")}
for(const [url,data] of Object.entries(extraAssets))css=css.replaceAll(url,data);
const result=await build({
 stdin:{contents:`import React from "react"; import {createRoot} from "react-dom/client"; import {HashRouter,Routes,Route,useSearchParams} from "react-router"; import {WeddingEditor} from "./app/routes/home"; import {Invitation} from "./app/components/Invitation"; import {LiteInvitation,LiteViewLink} from "./app/components/LiteInvitation"; import {demoViewPath,wantsLite} from "./app/lib/guest-lite"; import {RsvpForm} from "./app/components/RsvpForm"; import {demoWedding,isTemplate} from "./app/lib/wedding"; import {demoCoupleNotes} from "./app/lib/couple-notes"; function Demo(){const [params]=useSearchParams(); const t=params.get("template"),template=isTemplate(t)?t:"do-son";if(wantsLite(params))return <LiteInvitation wedding={demoWedding} demo fullHref={"#"+demoViewPath(template)} rsvpForm={<RsvpForm slug="demo" demo/>}/>;return <main className="public-invitation"><LiteViewLink href={"#"+demoViewPath(template,true)}/><Invitation wedding={{...demoWedding,details:{...demoWedding.details,coupleNotes:demoCoupleNotes}}} template={template} guestForm={<RsvpForm slug="demo" demo/>}/></main>} createRoot(document.getElementById("root")).render(<HashRouter><Routes><Route path="/" element={<WeddingEditor offline/>}/><Route path="/demo" element={<Demo/>}/><Route path="/templates" element={<WeddingEditor offline/>}/><Route path="*" element={<WeddingEditor offline/>}/></Routes></HashRouter>);`,resolveDir:root,sourcefile:"standalone.tsx",loader:"tsx"},
 plugins:[{name:"inline-fixture-images",setup(b){b.onLoad({filter:/(?:Invitation\.tsx|wedding\.ts|music\.ts)$/},async args=>{let contents=await readFile(args.path,"utf8");for(const [name,url] of Object.entries(art))contents=contents.replaceAll("/art/"+name+".svg",url);for(const [name,url] of Object.entries(covers))contents=contents.replaceAll("/art/covers/"+name,url);for(const [url,data] of Object.entries(extraAssets))contents=contents.replaceAll(url,data);return {contents,loader:args.path.endsWith(".tsx")?"tsx":"ts"};})}}],
 bundle:true,write:false,format:"iife",platform:"browser",jsx:"automatic",minify:true,loader:{".css":"empty"},define:{"process.env.NODE_ENV":'"production"'}
});
const js=result.outputFiles[0].text.replaceAll("</script","<\\/script");
const html=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Hỷ Studio — Demo offline</title><style>${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`;
const dir=path.join(root,"build/offline");await mkdir(dir,{recursive:true});await writeFile(path.join(dir,"ThiepCuoi-demo.html"),html);
console.log("Created build/offline/ThiepCuoi-demo.html");
