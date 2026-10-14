import type { PrismaClient } from "@prisma/client";
import { ACTIVE_STATUSES } from "@/lib/game/types";

export async function resetVerification(db: PrismaClient, modId: string, playerId: string, reason: string, now: number) {
  if (typeof reason !== "string" || reason.trim().length < 5 || reason.trim().length > 500) return "reason_required";
  return db.$transaction(async tx => {
    const mod = await tx.player.findUnique({where:{id:modId},select:{role:true}});
    if (!mod || !["MOD","ADMIN","OWNER"].includes(mod.role)) return "forbidden";
    await tx.$queryRaw`SELECT "id" FROM "Player" WHERE "id"=${playerId} FOR UPDATE`;
    const p = await tx.player.findUnique({where:{id:playerId},select:{id:true,role:true,isBot:true,name:true,mrId:true,rank:true,rankScore:true,rankSource:true,rankSeason:true,verificationStatus:true,verifiedAt:true,verifiedById:true,verificationRejectionReason:true,guardianReviewedAt:true,guardianReviewedById:true}});
    if (!p) return "not_found";
    if (p.role !== "PLAYER" || p.isBot) return "protected";
    if (!["APPROVED","REJECTED"].includes(p.verificationStatus)) return "already_pending";
    if (await tx.matchPlayer.count({where:{playerId,match:{status:{in:ACTIVE_STATUSES}}}})) return "busy";
    const previous = JSON.stringify(p);
    await tx.$executeRaw`INSERT INTO "VerificationResetAudit" ("playerId","moderatorId","reason","previous","createdAt") VALUES (${playerId},${modId},${reason.trim()},${previous}::jsonb,${new Date(now)})`;
    await tx.player.update({where:{id:playerId},data:{name:null,mrId:null,rank:"UNVERIFIED",rankScore:1000,rankSource:"unverified",rankSeason:null,verificationStatus:"PENDING",verificationRequestedAt:new Date(now),verifiedAt:null,verifiedById:null,verificationRejectionReason:null,guardianReviewedAt:null,guardianReviewedById:null}});
    return null;
  });
}
