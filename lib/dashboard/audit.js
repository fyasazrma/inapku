import { prisma } from "@/lib/prisma";

export async function writeDashboardAuditLog(
  {
    actorType = "USER",
    actorUserId = null,
    entityType,
    entityId,
    reservationId = null,
    paymentId = null,
    roomUnitId = null,
    action,
    oldValues = null,
    newValues = null,
    reason = null,
  },
  txClient = null
) {
  const db = txClient || prisma;
  await db.auditLog.create({
    data: {
      actorType,
      actorUserId,
      entityType,
      entityId: String(entityId),
      reservationId,
      paymentId,
      roomUnitId,
      action,
      oldValues,
      newValues,
      reason,
    },
  });
}
