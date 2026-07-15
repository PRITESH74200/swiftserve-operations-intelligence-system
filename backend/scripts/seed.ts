import { PrismaClient } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";
import csvParser from "csv-parser";
import bcrypt from "bcryptjs";
import { checkAtRiskWorkOrders } from "../src/services/sla.service";

const prisma = new PrismaClient();

function parseCSV<T>(filePath: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const results: T[] = [];
    fs.createReadStream(filePath)
      .pipe(csvParser())
      .on("data", (data) => results.push(data))
      .on("end", () => resolve(results))
      .on("error", (error) => reject(error));
  });
}

function parseDate(dateStr: string | undefined): Date | null {
  if (!dateStr || dateStr.trim() === "" || dateStr.toUpperCase() === "NULL") {
    return null;
  }
  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? null : date;
}

function parseFloatOrNull(val: string | undefined): number | null {
  if (!val || val.trim() === "" || val.toUpperCase() === "NULL") {
    return null;
  }
  const parsed = parseFloat(val);
  return isNaN(parsed) ? null : parsed;
}

function parseIntOrNull(val: string | undefined): number | null {
  if (!val || val.trim() === "" || val.toUpperCase() === "NULL") {
    return null;
  }
  const parsed = parseInt(val, 10);
  return isNaN(parsed) ? null : parsed;
}

interface RawTechnician {
  technician_id: string;
  name: string;
  location: string;
  status: string;
  skills: string;
  total_assignments: string;
  completed_assignments: string;
  avg_response_time_hours: string;
}

interface RawSlaMetric {
  metric_id: string;
  customer_id: string;
  customer_name: string;
  sla_tier: string;
  response_time_target_hours: string;
  resolution_time_target_hours: string;
  monthly_uptime_target_percent: string;
  avg_response_time_actual: string;
  avg_resolution_time_actual: string;
  actual_uptime_percent: string;
  sla_breaches_this_month: string;
  sla_compliance_percent: string;
}

interface RawEquipment {
  equipment_id: string;
  customer_id: string;
  equipment_name: string;
  equipment_type: string;
  status: string;
  location: string;
  install_date: string;
  last_maintenance: string;
  next_maintenance_due: string;
  uptime_percent: string;
  critical_alerts: string;
}

interface RawWorkOrder {
  work_order_id: string;
  customer_name: string;
  location: string;
  issue_type: string;
  priority: string;
  status: string;
  assigned_technician: string;
  created_date: string;
  due_date: string;
  completed_date: string;
  resolution_time_hours: string;
  estimated_cost_inr: string;
}

interface RawDispatchLog {
  dispatch_id: string;
  work_order_id: string;
  technician_id: string;
  dispatch_time: string;
  arrival_time: string;
  departure_time: string;
  status: string;
  notes: string;
  customer_feedback_rating: string;
}

async function main() {
  console.log("Starting seed process...");

  // 1. Clear database
  await prisma.alert.deleteMany();
  await prisma.dispatchLog.deleteMany();
  await prisma.workOrder.deleteMany();
  await prisma.equipment.deleteMany();
  await prisma.slaMetric.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.technician.deleteMany();
  await prisma.user.deleteMany();

  console.log("Database cleared.");

  // 2. Create default Admin user
  const hashedPassword = await bcrypt.hash("password", 10);
  const admin = await prisma.user.create({
    data: {
      email: "admin@swiftserve.com",
      password: hashedPassword,
      name: "Operations Admin",
      theme: "dark",
      notifications: true,
    },
  });
  console.log("Admin user created:", admin.email);

  // Paths to CSVs
  const dataDir = path.join(__dirname, "../data");
  const techniciansPath = path.join(dataDir, "swiftserve_technicians.csv");
  const slaMetricsPath = path.join(dataDir, "swiftserve_sla_metrics.csv");
  const equipmentPath = path.join(dataDir, "swiftserve_equipment.csv");
  const workOrdersPath = path.join(dataDir, "swiftserve_work_orders.csv");
  const dispatchLogsPath = path.join(dataDir, "swiftserve_dispatch_logs.csv");

  // Load CSV data
  const rawTechnicians = await parseCSV<RawTechnician>(techniciansPath);
  const rawSlaMetrics = await parseCSV<RawSlaMetric>(slaMetricsPath);
  const rawEquipment = await parseCSV<RawEquipment>(equipmentPath);
  const rawWorkOrders = await parseCSV<RawWorkOrder>(workOrdersPath);
  const rawDispatchLogs = await parseCSV<RawDispatchLog>(dispatchLogsPath);

  // 3. Seed Customers (derived from SLA Metrics first)
  const customerMap = new Map<string, { id: string; name: string }>();
  for (const raw of rawSlaMetrics) {
    if (!customerMap.has(raw.customer_id)) {
      customerMap.set(raw.customer_id, {
        id: raw.customer_id,
        name: raw.customer_name,
      });
      await prisma.customer.create({
        data: {
          id: raw.customer_id,
          name: raw.customer_name,
        },
      });
    }
  }

  // Double check if there are other customers in Work Orders that aren't in SLA metrics
  let custIndex = 9;
  for (const raw of rawWorkOrders) {
    let customerId: string | null = null;
    // Try to find by name match
    for (const [id, cust] of customerMap.entries()) {
      if (cust.name.toLowerCase() === raw.customer_name.toLowerCase()) {
        customerId = id;
        break;
      }
    }
    if (!customerId) {
      const newId = `CUST0${custIndex++}`;
      customerMap.set(newId, { id: newId, name: raw.customer_name });
      await prisma.customer.create({
        data: {
          id: newId,
          name: raw.customer_name,
        },
      });
      console.log(`Created customer record for missing customer: ${raw.customer_name} (${newId})`);
    }
  }
  console.log("Customers seeded successfully.");

  // 4. Seed Technicians
  for (const raw of rawTechnicians) {
    await prisma.technician.create({
      data: {
        id: raw.technician_id,
        name: raw.name,
        location: raw.location,
        status: raw.status,
        skills: raw.skills,
        totalAssignments: parseInt(raw.total_assignments, 10),
        completedAssignments: parseInt(raw.completed_assignments, 10),
        avgResponseTimeHours: parseFloat(raw.avg_response_time_hours),
      },
    });
  }
  console.log("Technicians seeded successfully.");

  // 5. Seed SLA Metrics
  for (const raw of rawSlaMetrics) {
    await prisma.slaMetric.create({
      data: {
        id: raw.metric_id,
        customerId: raw.customer_id,
        slaTier: raw.sla_tier,
        responseTimeTargetHours: parseFloat(raw.response_time_target_hours),
        resolutionTimeTargetHours: parseFloat(raw.resolution_time_target_hours),
        monthlyUptimeTargetPercent: parseFloat(raw.monthly_uptime_target_percent),
        avgResponseTimeActual: parseFloat(raw.avg_response_time_actual),
        avgResolutionTimeActual: parseFloat(raw.avg_resolution_time_actual),
        actualUptimePercent: parseFloat(raw.actual_uptime_percent),
        slaBreachesThisMonth: parseInt(raw.sla_breaches_this_month, 10),
        slaCompliancePercent: parseFloat(raw.sla_compliance_percent),
      },
    });
  }
  console.log("SLA Metrics seeded successfully.");

  // 6. Seed Equipment
  for (const raw of rawEquipment) {
    await prisma.equipment.create({
      data: {
        id: raw.equipment_id,
        customerId: raw.customer_id,
        equipmentName: raw.equipment_name,
        equipmentType: raw.equipment_type,
        status: raw.status,
        location: raw.location,
        installDate: new Date(raw.install_date),
        lastMaintenance: new Date(raw.last_maintenance),
        nextMaintenanceDue: new Date(raw.next_maintenance_due),
        uptimePercent: parseFloat(raw.uptime_percent),
        criticalAlerts: parseInt(raw.critical_alerts, 10),
      },
    });
  }
  console.log("Equipment seeded successfully.");

  // 7. Seed Work Orders
  for (const raw of rawWorkOrders) {
    // Find customer ID
    let customerId: string | null = null;
    for (const [id, cust] of customerMap.entries()) {
      if (cust.name.toLowerCase() === raw.customer_name.toLowerCase()) {
        customerId = id;
        break;
      }
    }

    await prisma.workOrder.create({
      data: {
        id: raw.work_order_id,
        customerName: raw.customer_name,
        customerId: customerId,
        location: raw.location,
        issueType: raw.issue_type,
        priority: raw.priority,
        status: raw.status,
        assignedTechnicianId: raw.assigned_technician,
        createdDate: new Date(raw.created_date),
        dueDate: new Date(raw.due_date),
        completedDate: parseDate(raw.completed_date),
        resolutionTimeHours: parseFloatOrNull(raw.resolution_time_hours),
        estimatedCostInr: parseFloat(raw.estimated_cost_inr),
      },
    });
  }
  console.log("Work Orders seeded successfully.");

  // 8. Seed Dispatch Logs
  for (const raw of rawDispatchLogs) {
    await prisma.dispatchLog.create({
      data: {
        id: raw.dispatch_id,
        workOrderId: raw.work_order_id,
        technicianId: raw.technician_id,
        dispatchTime: new Date(raw.dispatch_time),
        arrivalTime: parseDate(raw.arrival_time),
        departureTime: parseDate(raw.departure_time),
        status: raw.status,
        notes: raw.notes || null,
        customerFeedbackRating: parseIntOrNull(raw.customer_feedback_rating),
      },
    });
  }
  console.log("Dispatch Logs seeded successfully.");

  // No official inventory.csv / invoices.csv was provided in the CSV Guide dataset.
  // Representative mock data used here to satisfy Deliverable 1's KPI requirements
  // (parts at critical level, overdue invoice value).
  // 9. Seed Inventory (Realistic Mock Data)
  const inventoryItems = [
    { partName: "Power Module PM1", partNumber: "PN-PM1", category: "Electrical", stockLevel: 15, reorderLevel: 5, unitCost: 12000.0, location: "Mumbai Central Warehouse" },
    { partName: "Backup Battery BB2", partNumber: "PN-BB2", category: "Power System", stockLevel: 2, reorderLevel: 5, unitCost: 8500.0, location: "Mumbai West Hub" },
    { partName: "Router Board RB3", partNumber: "PN-RB3", category: "Networking", stockLevel: 8, reorderLevel: 3, unitCost: 4500.0, location: "Pune North Center" },
    { partName: "Hard Drive Array HD4", partNumber: "PN-HD4", category: "Storage", stockLevel: 12, reorderLevel: 4, unitCost: 9500.0, location: "Bangalore Depot" },
    { partName: "Cooling Fan Assembly CF5", partNumber: "PN-CF5", category: "HVAC", stockLevel: 0, reorderLevel: 5, unitCost: 1500.0, location: "Hyderabad Depot" },
    { partName: "UPS Fuse F6", partNumber: "PN-F6", category: "Electrical", stockLevel: 50, reorderLevel: 10, unitCost: 500.0, location: "Pune South Hub" },
    { partName: "Wall Mount Cabinet WC7", partNumber: "PN-WC7", category: "Hardware", stockLevel: 1, reorderLevel: 2, unitCost: 6000.0, location: "Chennai Hub" },
    { partName: "HVAC Thermostat HT8", partNumber: "PN-HT8", category: "HVAC", stockLevel: 14, reorderLevel: 3, unitCost: 3200.0, location: "Mumbai Central Warehouse" },
  ];

  for (const item of inventoryItems) {
    await prisma.inventory.create({ data: item });
  }
  console.log("Inventory seeded successfully.");

  // 10. Seed Invoices (Realistic Mock Data)
  const invoices = [
    { invoiceNumber: "INV-2024-001", customerName: "ABC Manufacturing", amount: 8500.0, status: "Paid", issuedDate: new Date("2024-11-02"), dueDate: new Date("2024-12-02"), paidDate: new Date("2024-11-15") },
    { invoiceNumber: "INV-2024-002", customerName: "XYZ Logistics", amount: 3200.0, status: "Paid", issuedDate: new Date("2024-11-01"), dueDate: new Date("2024-12-01"), paidDate: new Date("2024-11-10") },
    { invoiceNumber: "INV-2024-003", customerName: "PQR Services", amount: 15000.0, status: "Pending", issuedDate: new Date("2024-11-02"), dueDate: new Date("2024-12-02") },
    { invoiceNumber: "INV-2024-004", customerName: "LMN Retail", amount: 5800.0, status: "Paid", issuedDate: new Date("2024-11-02"), dueDate: new Date("2024-12-02"), paidDate: new Date("2024-11-03") },
    { invoiceNumber: "INV-2024-005", customerName: "DEF Hospitals", amount: 4500.0, status: "Overdue", issuedDate: new Date("2024-09-01"), dueDate: new Date("2024-10-01") },
    { invoiceNumber: "INV-2024-006", customerName: "GHI Finance", amount: 12000.0, status: "Paid", issuedDate: new Date("2024-11-03"), dueDate: new Date("2024-12-03"), paidDate: new Date("2024-11-05") },
    { invoiceNumber: "INV-2024-007", customerName: "JKL Transport", amount: 6700.0, status: "Pending", issuedDate: new Date("2024-11-04"), dueDate: new Date("2024-12-04") },
    { invoiceNumber: "INV-2024-008", customerName: "MNO Education", amount: 2500.0, status: "Paid", issuedDate: new Date("2024-11-04"), dueDate: new Date("2024-12-04"), paidDate: new Date("2024-11-08") },
    { invoiceNumber: "INV-2024-009", customerName: "STU Energy", amount: 18000.0, status: "Overdue", issuedDate: new Date("2024-09-15"), dueDate: new Date("2024-10-15") },
  ];

  for (const inv of invoices) {
    let customerId: string | null = null;
    for (const [id, cust] of customerMap.entries()) {
      if (cust.name.toLowerCase() === inv.customerName.toLowerCase()) {
        customerId = id;
        break;
      }
    }
    await prisma.invoice.create({
      data: {
        ...inv,
        customerId: customerId,
      },
    });
  }
  console.log("Invoices seeded successfully.");

  // 11. Evaluate Business Rules and Seed Alerts
  console.log("Evaluating business rules to generate alerts...");

  // Rule 1: If SLA exceeded (SLA compliance < 95%), generate a Critical SLA Alert
  const slaMetrics = await prisma.slaMetric.findMany({ include: { customer: true } });
  for (const sla of slaMetrics) {
    if (sla.slaCompliancePercent < 95) {
      await prisma.alert.create({
        data: {
          type: "SLA",
          severity: "Critical",
          message: `SLA breach detected for ${sla.customer.name}! Monthly compliance is at ${sla.slaCompliancePercent}%, below the 95% threshold.`,
          status: "Active",
          relatedId: sla.id,
        },
      });
    }
  }

  // Rule 2: If stock below reorder level, generate an Inventory Alert
  const lowStockItems = await prisma.inventory.findMany();
  for (const item of lowStockItems) {
    if (item.stockLevel < item.reorderLevel) {
      await prisma.alert.create({
        data: {
          type: "Inventory",
          severity: "High",
          message: `Inventory stock low: ${item.partName} (${item.partNumber}) has ${item.stockLevel} units remaining (reorder level: ${item.reorderLevel}).`,
          status: "Active",
          relatedId: item.id,
        },
      });
    }
  }

  // Rule 3: Invoice overdue more than 30 days, generate a Finance Alert
  const now = new Date("2026-07-14"); // Let's use current local system date as relative point
  const overdueInvoices = await prisma.invoice.findMany({ where: { status: "Overdue" } });
  for (const inv of overdueInvoices) {
    const diffTime = Math.abs(now.getTime() - inv.dueDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays > 30) {
      await prisma.alert.create({
        data: {
          type: "Finance",
          severity: "High",
          message: `Invoice ${inv.invoiceNumber} for ${inv.customerName} is overdue by ${diffDays} days. Amount: ₹${inv.amount.toLocaleString()}.`,
          status: "Active",
          relatedId: inv.id,
        },
      });
    }
  }

  // Rule 4: Technician inactive, generate a Dispatch Alert
  const technicians = await prisma.technician.findMany();
  for (const tech of technicians) {
    if (tech.status.toLowerCase() === "inactive") {
      await prisma.alert.create({
        data: {
          type: "Dispatch",
          severity: "Medium",
          message: `Technician ${tech.name} is currently Inactive. Please check availability before assigning tickets.`,
          status: "Active",
          relatedId: tech.id,
        },
      });
    }
  }

  // Rule 5: Equipment repeatedly failing (critical alerts > 2), generate a Maintenance Alert
  const failingEquipments = await prisma.equipment.findMany();
  for (const eq of failingEquipments) {
    if (eq.criticalAlerts > 2) {
      await prisma.alert.create({
        data: {
          type: "Maintenance",
          severity: "High",
          message: `Equipment failure risk: ${eq.equipmentName} at ${eq.location} has ${eq.criticalAlerts} critical alerts. Status: ${eq.status}.`,
          status: "Active",
          relatedId: eq.id,
        },
      });
    }
  }

  console.log("Alerts seeded successfully based on business rules.");
  
  // Create secondary At Risk warnings
  await checkAtRiskWorkOrders();

  console.log("Seeding process completed!");
}

main()
  .catch((e) => {
    console.error("Error seeding data:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
