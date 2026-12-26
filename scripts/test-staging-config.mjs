import {test} from "node:test";
import assert from "node:assert/strict";
import {stagingConfig} from "./prepare-staging.mjs";
const base={main:"index.js",assets:{directory:"../client"},compatibility_date:"2026-12-17",rules:[],compatibility_flags:[]};
const opts={databaseId:"aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",subdomain:"example"};
const active={...opts,phase:"active",accessProtected:true,accessVerified:true,siteKey:"0x0123456789012345678901",googleClientId:"12345-abcdef.apps.googleusercontent.com"};
test("locked stage has no public route, pilot, preview or R2 and logs disabled",()=>{const x=stagingConfig(base,opts);assert.equal(x.workers_dev,false);assert.equal(x.preview_urls,false);assert.equal(x.vars.PILOT_ENABLED,"0");assert.equal(x.vars.MEDIA_ENABLED,"0");assert.equal(x.vars.LOCAL_PILOT,"0");assert.equal(x.vars.GOOGLE_OAUTH_ENABLED,"0");assert.equal(x.observability.enabled,false);assert.equal(x.r2_buckets,undefined);assert.equal(x.d1_databases[0].database_id,opts.databaseId);assert.equal(x.d1_databases[0].database_name,"thiepcuoi-db")});
test("access probe opens only route and requires explicit gate",()=>{assert.throws(()=>stagingConfig(base,{...opts,phase:"access"}));let x=stagingConfig(base,{...opts,phase:"access",accessProtected:true});assert.equal(x.workers_dev,true);assert.equal(x.vars.PILOT_ENABLED,"0");assert.equal(x.preview_urls,false)});
test("active phase requires all inputs and both Access attestations",()=>{for(const patch of [{accessProtected:false},{accessVerified:false},{siteKey:"1x00000000000000000000AA"},{googleClientId:"https://example.com"},{databaseId:"00000000-0000-0000-0000-000000000000"},{subdomain:"bad.example.com"}])assert.throws(()=>stagingConfig(base,{...active,...patch}));const x=stagingConfig(base,active);assert.equal(x.vars.PILOT_ENABLED,"1");assert.equal(x.vars.GOOGLE_OAUTH_ENABLED,"1");assert.equal(x.vars.ALLOWED_HOST,"thiepcuoi-staging.example.workers.dev");assert.ok(x.secrets.required.includes("GOOGLE_CLIENT_SECRET"));assert.ok(x.secrets.required.includes("GOOGLE_TEST_EMAILS"));assert.equal(x.vars.GOOGLE_CLIENT_SECRET,undefined);assert.equal(x.vars.GOOGLE_TEST_EMAILS,undefined);assert.equal(x.preview_urls,false)});
test("public demo keeps the user URL but never enables the pilot",async()=>{
 const {readFileSync}=await import("node:fs");
 // Wrangler config is JSONC; strip full-line comments and multiline comments.
 const raw=readFileSync("wrangler.jsonc","utf8").replace(/\/\*[\s\S]*?\*\//g,"").replace(/^\s*\/\/.*$/gm,"");
 const x=JSON.parse(raw);
 assert.equal(x.name,"thiepcuoi");assert.equal(x.workers_dev,true);assert.equal(x.preview_urls,false);
 assert.equal(x.vars.PILOT_ENABLED,"0");assert.equal(x.d1_databases,undefined);assert.equal(x.r2_buckets,undefined);
 assert.equal(x.env.pilot.workers_dev,false);assert.equal(x.env.pilot.vars.PILOT_ENABLED,"0");
});

test("explicit D1 name preserves same UUID, binding and stage safeguards",()=>{const x=stagingConfig(base,{...opts,databaseName:"another-staging-db"});assert.equal(x.d1_databases[0].database_name,"another-staging-db");assert.equal(x.d1_databases[0].database_id,opts.databaseId);assert.equal(x.d1_databases[0].binding,"DB");assert.equal(x.workers_dev,false);for(const databaseName of ["","bad name","https://example.test","-bad"])assert.throws(()=>stagingConfig(base,{...opts,databaseName}));});

test("media is opt-in, access gated, budget approved and verified private",()=>{
 assert.equal(stagingConfig(base,active).vars.MEDIA_ENABLED,"0");
 const media={...active,mediaBucket:"thiepcuoi-staging-media",mediaBudgetApproved:true,mediaPrivateVerified:true};
 for(const patch of [{phase:"locked"},{phase:"access"},{mediaBudgetApproved:false},{mediaPrivateVerified:false},{mediaBucket:"production-media"},{mediaBucket:"thiepcuoi-staging-"}])assert.throws(()=>stagingConfig(base,{...media,...patch}));
 const x=stagingConfig(base,media);assert.deepEqual(x.r2_buckets,[{binding:"PHOTOS",bucket_name:"thiepcuoi-staging-media"}]);assert.equal(x.vars.MEDIA_ENABLED,"1");assert.equal(x.preview_urls,false);assert.equal(x.observability.enabled,false);
});
