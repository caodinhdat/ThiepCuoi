// Produce a static, browser-local sandbox alongside the real locked demo.
// The review bundle uses the production UI, but never includes server loaders
// or the production API client. Client data routers provide simulated loaders.
import {build} from "esbuild";
import ts from "typescript";
import {readFile,readdir,writeFile} from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),".."),app=path.join(root,"app");
const output=path.join(root,"build/client");
const cssNames=(await readdir(path.join(output,"assets"))).filter(n=>n.endsWith(".css"));
if(!cssNames.length)throw new Error("Build the app before generating the review.");
const css=(await Promise.all(cssNames.map(n=>readFile(path.join(output,"assets",n),"utf8")))).join("\n")+"\n"+await readFile(path.join(app,"review/review.css"),"utf8");
const plugin={name:"isolated-review",setup(b){
 b.onResolve({filter:/client-api$/},args=>args.importer.startsWith(app+path.sep)?{path:path.join(app,"review/review-client-api.ts")}:undefined);
 b.onLoad({filter:/[\\/]app[\\/]lib[\\/](?:draft-transfer|google-draft-selection)\.ts$/},async args=>{
  const contents=(await readFile(args.path,"utf8")).replaceAll("hy-studio-editor-transfer","hy-studio-review-v36-editor-transfer").replaceAll("hy-studio-google-selection-v1","hy-studio-review-v36-google-selection");
  return {contents,loader:"ts"};
 });
 // Only browser route components are included; strip server loader and meta
 // definitions using TS AST instead of fragile source substring matches.
 b.onLoad({filter:/[\\/]app[\\/]routes[\\/].*\.tsx$/},async args=>{
  let code=await readFile(args.path,"utf8");
  const tree=ts.createSourceFile(args.path,code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const remove=[];
  for(const node of tree.statements){
   if(ts.isImportDeclaration(node)&&ts.isStringLiteral(node.moduleSpecifier)&&node.moduleSpecifier.text.includes("/server/"))remove.push([node.getStart(tree),node.end]);
   if(ts.isFunctionDeclaration(node)&&["loader","meta"].includes(node.name?.text))remove.push([node.getStart(tree),node.end]);
  }
  for(const [start,end] of remove.sort((a,b)=>b[0]-a[0]))code=code.slice(0,start)+code.slice(end);
  if(path.basename(args.path)==="studio.tsx"){
   // Keep the mock inside its hash router; never navigate to real account routes.
   code='const reviewNavigate=(path)=>{const target="#"+path;if(location.hash===target)location.reload();else location.hash=target;}\n'+code.replaceAll("window.location.assign(","reviewNavigate(").replaceAll("window.location.replace(","reviewNavigate(");
  }
  if(path.basename(args.path)==="studio-edit.tsx")code=code.replace('const pathname="/i/"+record.slug','const pathname="#/i/"+record.slug').replace('new URL(pathname,location.origin)','new URL(pathname,location.href)');
  if(path.basename(args.path)==="demo.tsx")code=code.replace('fullHref={demoViewPath(template)}','fullHref={"#"+demoViewPath(template)}').replace('href={demoViewPath(template,true)}','href={"#"+demoViewPath(template,true)}');
  if(path.basename(args.path)==="admin-operations.tsx")code=code.replace("Đã kết nối","Mô phỏng trên trình duyệt");
  return {contents:code,loader:"tsx"};
 });
 b.onLoad({filter:/[\\/]app[\\/]components[\\/](?:ShareManager|GuestPlanner)\.tsx$/},async args=>{
  let code=await readFile(args.path,"utf8");
  // Review-only nice URLs use hash links and cannot escape to the live backend.
  code=code.replaceAll("!isDemo&&guestWedding&&","guestWedding&&").replaceAll("!isDemo&&publishedWedding&&","publishedWedding&&").replaceAll("href={prettyInvitationPath(","href={\"#\"+prettyInvitationPath(");
  // Local-only RSVP records are safe to simulate; never contact an actual guest.
  if(path.basename(args.path)==="GuestPlanner.tsx")code=code.replaceAll("!isDemo&&!g.attendance","!g.attendance");
  return {contents:code,loader:"tsx"};
 });
 b.onLoad({filter:/[\\/]app[\\/]lib[\\/]invitation-share\.ts$/},async args=>{
  let code=await readFile(args.path,"utf8");code=code.replace("return new URL(prettyInvitationPath(slug,w,guestId),page.origin).href;","const url=new URL(page.pathname,page.origin);url.hash=prettyInvitationPath(slug,w,guestId);return url.href;");
  return {contents:code,loader:"ts"};
 });
}};
const result=await build({entryPoints:[path.join(app,"review/main.tsx")],bundle:true,write:false,format:"iife",platform:"browser",jsx:"automatic",minify:true,loader:{".css":"empty"},plugins:[plugin],define:{"process.env.NODE_ENV":'"production"'}});
const js=result.outputFiles[0].text;
// Version query avoids stale browsers when the worker changes asset content.
const sha=createHash("sha256").update(js).update(css).digest("hex").slice(0,12);
const html=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' data: blob: https:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none';"><meta name="referrer" content="no-referrer"><title>Hỷ Studio · Review V42</title><link rel="stylesheet" href="/review-v36.css?v=${sha}"></head><body><div id="root"></div><noscript>Bản review cần JavaScript để chạy dữ liệu giả lập.</noscript><script src="/review-v36.js?v=${sha}" defer></script></body></html>`;
await writeFile(path.join(output,"review-v36.html"),html);
await writeFile(path.join(output,"review-v37.html"),html);
await writeFile(path.join(output,"review-v38.html"),html);
await writeFile(path.join(output,"review-v39.html"),html);
await writeFile(path.join(output,"review-v40.html"),html);
await writeFile(path.join(output,"review-v41.html"),html);
await writeFile(path.join(output,"review-v42.html"),html);
await writeFile(path.join(output,"review-v36.css"),css);
await writeFile(path.join(output,"review-v36.js"),js);
console.log("Created isolated build/client/review-v36.html");
