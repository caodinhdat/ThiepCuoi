// Render the original SVG backgrounds, for JPEG social cards only. No external requests.
import {chromium} from "playwright";
import {readdirSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{})});
try{
 const page=await browser.newPage({viewport:{width:900,height:1200}});
 for(const file of readdirSync("public/art/atelier").filter(p=>p.endsWith(".svg"))){
  await page.goto(pathToFileURL(resolve("public/art/atelier",file)).href);
  await page.screenshot({path:"/tmp/hy-atelier-"+file.replace(".svg",".png")});
 }
}finally{await browser.close()}
