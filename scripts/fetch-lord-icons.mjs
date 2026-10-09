// Source supplied by the project owner. Keep the gallery local to avoid hotlinking.
import {mkdir, writeFile} from "node:fs/promises";
import sharp from "sharp";
const page = await (await fetch("https://rivalskins.com/assets/lord-icons/")).text();
const urls = [...new Set(page.replaceAll("&#038;", "&").replaceAll("&amp;", "&").match(/https:\/\/rivalskins.com\/wp-content\/uploads\/marvel-assets\/assets\/lord-icons\/[^"<>\s]+/g))]
  .filter(url => decodeURIComponent(url).includes("Deluxe Avatar"));
await mkdir("public/lord-icons",{recursive:true});
const catalog = [];
for (const url of urls) {
  const name = decodeURIComponent(url.split("/").pop()).replace(/ Deluxe Avatar.*$/, "");
  const slug = name.toLowerCase().replace(/&/g, "").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  if (catalog.some(item => item.slug === slug)) continue;
  const response = await fetch(url.replaceAll("&amp;","&"));
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  const image = await sharp(Buffer.from(await response.arrayBuffer())).resize(240,240,{fit:"contain",background:{r:0,g:0,b:0,alpha:0}}).webp({quality:90}).toBuffer();
  await writeFile(`public/lord-icons/${slug}.webp`,image);
  catalog.push({slug,name,image:`/lord-icons/${slug}.webp`});
}
// This JSON is generated metadata, not handwritten application source.
await writeFile("public/lord-icons/catalog.json",JSON.stringify(catalog,null,2));
console.log(`Downloaded ${catalog.length} named Lord icons.`);
