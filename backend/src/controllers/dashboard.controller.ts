import { Request, Response } from "express";
import prisma from "../config/db";
import { checkAtRiskWorkOrders } from "../services/sla.service";

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    // Run background At Risk check dynamically
    await checkAtRiskWorkOrders();
    // 1. Core KPIs
    const workOrders = await prisma.workOrder.findMany();
    const openWOs = workOrders.filter(w => w.status !== "Completed");
    const completedWOs = workOrders.filter(w => w.status === "Completed");

    // Average resolution time for completed WOs
    const resolvedWOsWithTime = workOrders.filter(w => w.status === "Completed" && w.resolutionTimeHours !== null);
    const avgResolutionTime = resolvedWOsWithTime.length > 0
      ? resolvedWOsWithTime.reduce((sum, w) => sum + (w.resolutionTimeHours || 0), 0) / resolvedWOsWithTime.length
      : 0;

    // SLA Metrics compliance
    const slaMetrics = await prisma.slaMetric.findMany();
    const avgSlaCompliance = slaMetrics.length > 0
      ? slaMetrics.reduce((sum, s) => sum + s.slaCompliancePercent, 0) / slaMetrics.length
      : 100;

    // Critical inventory items (stock < reorder level)
    const inventory = await prisma.inventory.findMany();
    const criticalInventoryCount = inventory.filter(i => i.stockLevel < i.reorderLevel).length;

    // Overdue invoices
    const overdueInvoices = await prisma.invoice.findMany({ where: { status: "Overdue" } });
    const overdueInvoicesSum = overdueInvoices.reduce((sum, inv) => sum + inv.amount, 0);

    // Active technicians
    const technicians = await prisma.technician.findMany();
    const activeTechs = technicians.filter(t => t.status === "Active").length;

    // Customer satisfaction (average feedback score from completed dispatch logs)
    const dispatchLogs = await prisma.dispatchLog.findMany({
      where: {
        customerFeedbackRating: { not: null },
      },
    });
    const avgCustomerFeedback = dispatchLogs.length > 0
      ? dispatchLogs.reduce((sum, log) => sum + (log.customerFeedbackRating || 0), 0) / dispatchLogs.length
      : 0;

    // Active Alerts count
    const activeAlertsCount = await prisma.alert.count({ where: { status: "Active" } });

    // 2. Charts Data
    // A. Work orders per day
    const woPerDayMap: { [key: string]: number } = {};
    workOrders.forEach((wo) => {
      const dateStr = wo.createdDate.toISOString().split("T")[0];
      woPerDayMap[dateStr] = (woPerDayMap[dateStr] || 0) + 1;
    });
    const woPerDay = Object.keys(woPerDayMap).map(date => ({
      date,
      count: woPerDayMap[date],
    })).sort((a, b) => a.date.localeCompare(b.date));

    // B. Work orders per Location
    const woPerZoneMap: { [key: string]: number } = {};
    workOrders.forEach((wo) => {
      woPerZoneMap[wo.location] = (woPerZoneMap[wo.location] || 0) + 1;
    });
    const woPerZone = Object.keys(woPerZoneMap).map(zone => ({
      zone,
      count: woPerZoneMap[zone],
    }));

    // C. Priority distribution
    const priorityMap: { [key: string]: number } = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    workOrders.forEach((wo) => {
      priorityMap[wo.priority] = (priorityMap[wo.priority] || 0) + 1;
    });
    const priorityDistribution = Object.keys(priorityMap).map(priority => ({
      priority,
      count: priorityMap[priority],
    }));

    // D. Monthly SLA Compliance (for SLA metrics)
    const monthlySla = slaMetrics.map(s => ({
      name: s.id, // metric_id or customer_id representation
      target: s.monthlyUptimeTargetPercent,
      actual: s.actualUptimePercent,
      compliance: s.slaCompliancePercent,
    }));

    // E. Technician Performance Ranking (completed / total assigned)
    const technicianPerformance = technicians.map(t => ({
      name: t.name,
      assigned: t.totalAssignments,
      completed: t.completedAssignments,
      successRate: t.totalAssignments > 0 ? (t.completedAssignments / t.totalAssignments) * 100 : 0,
      avgResponse: t.avgResponseTimeHours,
    })).sort((a, b) => b.successRate - a.successRate);

    // F. Invoice Status
    const invoices = await prisma.invoice.findMany();
    const invoiceStatusMap: { [key: string]: number } = { Paid: 0, Pending: 0, Overdue: 0 };
    invoices.forEach((inv) => {
      invoiceStatusMap[inv.status] = (invoiceStatusMap[inv.status] || 0) + 1;
    });
    const invoiceStatus = Object.keys(invoiceStatusMap).map(status => ({
      status,
      count: invoiceStatusMap[status],
      amount: invoices.filter(i => i.status === status).reduce((sum, i) => sum + i.amount, 0),
    }));

    // G. Inventory Stock
    const inventoryStock = inventory.map(i => ({
      name: i.partName,
      stock: i.stockLevel,
      reorder: i.reorderLevel,
      status: i.stockLevel < i.reorderLevel ? "Low Stock" : "OK",
    }));

    // H. Data Import Summary counts
    const equipmentCount = await prisma.equipment.count();
    const technicianCount = await prisma.technician.count();
    const workOrderCount = await prisma.workOrder.count();
    const dispatchLogCount = await prisma.dispatchLog.count();
    const inventoryCount = await prisma.inventory.count();
    const invoiceCount = await prisma.invoice.count();
    const alertCount = await prisma.alert.count();

    return res.json({
      kpis: {
        openTickets: openWOs.length,
        closedTickets: completedWOs.length,
        avgResolutionTimeHours: parseFloat(avgResolutionTime.toFixed(1)),
        slaCompliancePercent: parseFloat(avgSlaCompliance.toFixed(1)),
        criticalInventoryCount,
        overdueInvoicesAmount: overdueInvoicesSum,
        activeEngineers: activeTechs,
        customerSatisfaction: parseFloat(avgCustomerFeedback.toFixed(1)),
        activeAlerts: activeAlertsCount,
      },
      charts: {
        woPerDay,
        woPerZone,
        priorityDistribution,
        monthlySla,
        technicianPerformance,
        invoiceStatus,
        inventoryStock,
      },
      dataImportSummary: {
        csvFilesLoaded: 5,
        equipmentRecords: equipmentCount,
        technicians: technicianCount,
        workOrders: workOrderCount,
        dispatchLogs: dispatchLogCount,
        generatedInventory: inventoryCount,
        generatedInvoices: invoiceCount,
        generatedAlerts: alertCount,
      }
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
