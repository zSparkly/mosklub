import sharp from "sharp";
import { db } from "@/lib/db/client";
import { getMe } from "@/lib/db/me";
import { validProfilePatch } from "@/lib/profile-customization";
import { parseSocialLinks } from "@/lib/profile-socials";

const LIMIT = 6 * 1024 * 1024;
async function readBody(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) throw new Error("body");
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    length += part.value.length;
    if (length > LIMIT) { await reader.cancel(); throw new Error("large"); }
    chunks.push(part.value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
async function image(value: unknown, kind: "avatar" | "banner") {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string" || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) throw new Error("image");
  const bytes = Buffer.from(value.split(",")[1], "base64");
  if (bytes.length > 2 * 1024 * 1024) throw new Error("large");
  const source = sharp(bytes, {limitInputPixels: 16_000_000, animated: false});
  const meta = await source.metadata();
  if (!["png", "jpeg", "webp"].includes(meta.format ?? "")) throw new Error("image");
  return new Uint8Array(await source.rotate().resize(kind === "avatar" ? 400 : 1400, 400, {fit:"cover"}).webp({quality:85}).toBuffer());
}
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  try {
    if (!origin || new URL(origin).host !== req.headers.get("host")) return Response.json({error:"origin"}, {status:403});
  } catch { return Response.json({error:"origin"}, {status:403}); }
  const me = await getMe();
  if (!me) return Response.json({error:"unauthorized"}, {status:401});
  let body, avatar, banner;
  try {
    body = await readBody(req);
    avatar = await image(body.avatar, "avatar");
    banner = await image(body.banner, "banner");
    if (!validProfilePatch(body)) return Response.json({error:"invalid_profile"}, {status:400});
  } catch { return Response.json({error:"invalid_image_or_size"}, {status:400}); }
  await db.$transaction(async tx => {
    if (body.socialLinks !== undefined) await tx.player.update({where:{id:me.id},data:{socialLinks:parseSocialLinks(body.socialLinks)!}});
    if (body.bio !== undefined) await tx.player.update({where:{id:me.id},data:{bio:body.bio.trim() || null}});
    if (body.nickname !== undefined || body.favoriteHeroes !== undefined) await tx.player.update({where:{id:me.id}, data:{...(body.nickname!==undefined?{nickname:body.nickname.trim()}:{}),...(body.favoriteHeroes!==undefined?{favoriteHeroes:body.favoriteHeroes}:{})}});
    if (avatar !== undefined || banner !== undefined) await tx.profileMedia.upsert({
      where:{playerId:me.id}, create:{playerId:me.id, avatar, banner}, update:{avatar, banner},
    });
  });
  return Response.json({ok:true});
}
