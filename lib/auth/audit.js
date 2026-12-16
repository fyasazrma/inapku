import { prisma } from "@/lib/prisma";

export async function writeAuthAuditLog({
  actorType = "USER",
  actorUserId = null,
  entityId,
  action,
  oldValues = null,
  newValues = null,
  reason = null,
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorType,
        actorUserId,
        entityType: "USER",
        entityId: String(entityId),
        action,
        oldValues,
        newValues,
        reason,
      },
    });
  } catch (err) {
    // Jangan membocorkan detail DB internal ke client; catat di server log.
    console.error("[InapKu Auth AuditLog Error]", action, err?.message || err);
  }
}
