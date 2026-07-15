import prisma from "../config/db";

export const checkAtRiskWorkOrders = async () => {
  const now = new Date("2026-07-14"); // relative now used in system dashboard
  const openWOs = await prisma.workOrder.findMany({
    where: {
      status: { not: "Completed" },
    },
    include: {
      customer: {
        include: {
          slaMetrics: true,
        },
      },
    },
  });

  for (const wo of openWOs) {
    const target = wo.customer?.slaMetrics?.[0]?.resolutionTimeTargetHours;
    if (target) {
      const elapsedHours = (now.getTime() - wo.createdDate.getTime()) / (1000 * 60 * 60);

      if (elapsedHours > target) {
        // Create a secondary "At Risk" alert warning if not already existing
        const existingAlert = await prisma.alert.findFirst({
          where: {
            type: "SLA",
            relatedId: wo.id,
            message: { contains: "At Risk" },
          },
        });

        if (!existingAlert) {
          await prisma.alert.create({
            data: {
              type: "SLA",
              severity: "High", // "At Risk" secondary warning (High severity, not Critical)
              message: `Work Order ${wo.id} is At Risk! Elapsed time (${elapsedHours.toFixed(1)}h) exceeds target of ${target}h for ${wo.customerName}.`,
              status: "Active",
              relatedId: wo.id,
            },
          });
        }
      }
    }
  }
};
