// Builds one small stylesheet per page from src/css, keeping only the rules that page uses.
// Run `npm install` once, then `npm run build` after changing any CSS, HTML or script.
import {readFileSync as rd,writeFileSync as wr,readdirSync,rmSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import postcss from "postcss"; import sel from "postcss-selector-parser"; import {transform} from "lightningcss";
const extra={index:["audit-service","talk-case"],design:["audit-service"],"ux-audits":["audit-service"],books:["reader-lab"],"language-passports":["passport-play"],talk:["talk-case"]};
const pub="public/"; rmSync(pub+"css",{recursive:true,force:true}); mkdirSync(pub+"css");
const src=n=>rd(`src/css/${n}.css`,"utf8");
// Layered over time, the sources repeat themselves: drop a declaration when the same selector sets it again later.
function dedupe(root){const seen=new Map(),ctx=r=>{let c="",p=r.parent;while(p&&p.type!="root"){c=p.name+p.params+c;p=p.parent}return c};const rules=[];root.walkRules(r=>{if(!/keyframes/.test(r.parent.name||""))rules.push(r)});
 for(const r of rules.reverse()){const k=ctx(r)+"|"+r.selector.replace(/\s+/g," ");const have=seen.get(k)||seen.set(k,new Map()).get(k);
  const ds=[];r.each(d=>{if(d.type=="decl")ds.push(d)});for(const d of ds.reverse()){const h=have.get(d.prop);if(h!==undefined&&(h||!d.important)&&!d.value.startsWith("-webkit"))d.remove();else if(h===undefined||d.important)have.set(d.prop,!!d.important)}}}
for(const f of readdirSync(pub).filter(f=>f.endsWith(".html"))){const page=f.slice(0,-5);let html=rd(pub+f,"utf8");
 const js=[...html.matchAll(/<script[^>]*src="([\w.-]+\.js)/g)].map(m=>rd(pub+m[1],"utf8")).join(" ")+[...html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join(" ");
 const words=new Set(js.match(/[A-Za-z_][\w-]*/g)||[]),cls=new Set(words),ids=new Set(words),tags=new Set(["html","body","head","*",...words].map(x=>x.toLowerCase()));
 for(const m of html.matchAll(/<([a-zA-Z][\w-]*)/g))tags.add(m[1].toLowerCase());
 for(const m of html.matchAll(/class="([^"]*)"/g))m[1].split(/\s+/).forEach(c=>cls.add(c)); for(const m of html.matchAll(/\bid="([^"]*)"/g))ids.add(m[1]);
 // Negated and alternative parts (:not, :is, :where, :has) never rule a selector out on their own.
 const used=n=>{let ok=true;n.each(x=>{if(x.type=="class"&&!cls.has(x.value))ok=false;if(x.type=="id"&&!ids.has(x.value))ok=false;if(x.type=="tag"&&!tags.has(x.value.toLowerCase()))ok=false;
  if(x.type=="attribute"&&!html.includes(x.attribute)&&!js.includes(x.attribute))ok=false;
  if(x.type=="pseudo"&&/^:(is|where|has)$/.test(x.value)&&x.nodes.length&&!x.nodes.some(used))ok=false});return ok};
 const root=postcss.parse(["fonts",page=="matchpoint"?"matchpoint":"site",...(extra[page]||[]),"site-fixes"].map(src).join("\n"));
 root.walkRules(r=>{if(/keyframes/.test(r.parent.name||""))return;const a=sel().astSync(r.selector);const keep=a.nodes.filter(used);if(!keep.length)r.remove();else r.selector=keep.map(String).join(",").trim()});
 dedupe(root);
 for(let i=0;i<3;i++)root.walk(n=>{if((n.type=="rule"||(n.type=="atrule"&&n.nodes))&&!n.nodes.some(c=>c.type!="comment"))n.remove()});
 const text=()=>root.toString();let t=text();root.walkAtRules(/keyframes$/,k=>{if(!new RegExp("animation[^;}]*\\b"+k.params.trim()+"\\b").test(t))k.remove()});
 t=text();const vars=new Set([...(t+html+js).matchAll(/var\((--[\w-]+)/g)].map(m=>m[1]));root.walkDecls(/^--/,d=>{if(!vars.has(d.prop))d.remove()});
 const {code}=transform({filename:page+".css",code:Buffer.from(root.toString()),minify:true});
 wr(`${pub}css/${page}.css`,code);const v=createHash("sha256").update(code).digest("hex").slice(0,8);
 html=html.replace(/css\/[\w-]+\.css(\?v=\w+)?/,`css/${page}.css?v=${v}`);wr(pub+f,html);console.log(page,code.length)}
