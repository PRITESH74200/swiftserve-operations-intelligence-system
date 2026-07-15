import { Request, Response } from "express";
import prisma from "../config/db";

export const getWorkOrders = async (req: Request, res: Response) => {
  try {
    const { status, priority, technicianId, search, location } = req.query;

    const whereClause: any = {};

    if (status) {
      whereClause.status = status as string;
    }
    if (priority) {
      whereClause.priority = priority as string;
    }
    if (technicianId) {
      whereClause.assignedTechnicianId = technicianId as string;
    }
    if (location) {
      whereClause.location = location as string;
    }

    if (search) {
      const searchStr = search as string;
      whereClause.OR = [
        { id: { contains: searchStr, mode: "insensitive" } },
        { customerName: { contains: searchStr, mode: "insensitive" } },
        { issueType: { contains: searchStr, mode: "insensitive" } },
        { location: { contains: searchStr, mode: "insensitive" } },
      ];
    }

    const workOrders = await prisma.workOrder.findMany({
      where: whereClause,
      include: {
        assignedTechnician: true,
      },
      orderBy: {
        createdDate: "desc",
      },
    });

    return res.json(workOrders);
  } catch (error) {
    console.error("Get work orders error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getWorkOrderById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const workOrder = await prisma.workOrder.findUnique({
      where: { id },
      include: {
        assignedTechnician: true,
        dispatchLogs: {
          orderBy: { dispatchTime: "desc" },
        },
      },
    });

    if (!workOrder) {
      return res.status(404).json({ error: "Work order not found" });
    }

    return res.json(workOrder);
  } catch (error) {
    console.error("Get work order by ID error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const createWorkOrder = async (req: Request, res: Response) => {
  try {
    const {
      id,
      customerName,
      location,
      issueType,
      priority,
      status,
      assignedTechnicianId,
      createdDate,
      dueDate,
      estimatedCostInr,
    } = req.body;

    // Validate if tech exists
    const tech = await prisma.technician.findUnique({ where: { id: assignedTechnicianId } });
    if (!tech) {
      return res.status(400).json({ error: "Assigned technician not found" });
    }

    const newWO = await prisma.workOrder.create({
      data: {
        id,
        customerName,
        location,
        issueType,
        priority,
        status: status || "In Progress",
        assignedTechnicianId,
        createdDate: new Date(createdDate || Date.now()),
        dueDate: new Date(dueDate),
        estimatedCostInr: parseFloat(estimatedCostInr),
      },
    });

    // Check Rule 4: If technician is inactive, raise alert
    if (tech.status.toLowerCase() === "inactive") {
      await prisma.alert.create({
        data: {
          type: "Dispatch",
          severity: "Medium",
          message: `Work Order ${newWO.id} assigned to Inactive Technician ${tech.name}.`,
          status: "Active",
          relatedId: tech.id,
        },
      });
    }

    return res.status(201).json(newWO);
  } catch (error) {
    console.error("Create work order error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const updateWorkOrder = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, completedDate, resolutionTimeHours, estimatedCostInr } = req.body;

    const dataToUpdate: any = {};
    if (status) dataToUpdate.status = status;
    if (completedDate) dataToUpdate.completedDate = new Date(completedDate);
    if (resolutionTimeHours !== undefined) dataToUpdate.resolutionTimeHours = parseFloat(resolutionTimeHours);
    if (estimatedCostInr !== undefined) dataToUpdate.estimatedCostInr = parseFloat(estimatedCostInr);

    const updated = await prisma.workOrder.update({
      where: { id },
      data: dataToUpdate,
    });

    // If completed, verify if SLA resolved target hours was met
    if (status === "Completed" && completedDate) {
      // Find customer SLA metrics
      const wo = await prisma.workOrder.findUnique({ where: { id }, include: { customer: true } });
      if (wo && wo.customerId) {
        const sla = await prisma.slaMetric.findFirst({ where: { customerId: wo.customerId } });
        if (sla && resolutionTimeHours) {
          if (resolutionTimeHours > sla.resolutionTimeTargetHours) {
            // SLA exceeded! Generate Critical Alert
            await prisma.alert.create({
              data: {
                type: "SLA",
                severity: "Critical",
                message: `SLA breach resolved late! Work Order ${wo.id} took ${resolutionTimeHours}h, exceeding target of ${sla.resolutionTimeTargetHours}h for ${wo.customerName}.`,
                status: "Active",
                relatedId: wo.id,
              },
            });
          }
        }
      }
    }

    return res.json(updated);
  } catch (error) {
    console.error("Update work order error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
