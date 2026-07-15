import { Request, Response } from "express";
import prisma from "../config/db";

export const getInventory = async (req: Request, res: Response) => {
  try {
    const { category, lowStock, search } = req.query;

    const whereClause: any = {};

    if (category) {
      whereClause.category = category as string;
    }

    if (lowStock === "true") {
      // In prisma, we can use filter by stockLevel < reorderLevel but doing it in memory or query
      // For PostgreSQL we can use prisma raw or simply filter after fetching,
      // but we can also write it using prisma where:
      // Since it's a dynamic check, we can fetch all and filter or query directly.
      // Let's fetch all and filter, as database is small, or write a raw query.
      // Let's filter in JS to keep it simple and clean.
    }

    if (search) {
      const searchStr = search as string;
      whereClause.OR = [
        { partName: { contains: searchStr, mode: "insensitive" } },
        { partNumber: { contains: searchStr, mode: "insensitive" } },
        { location: { contains: searchStr, mode: "insensitive" } },
      ];
    }

    let items = await prisma.inventory.findMany({
      where: whereClause,
      orderBy: {
        partName: "asc",
      },
    });

    if (lowStock === "true") {
      items = items.filter(item => item.stockLevel < item.reorderLevel);
    }

    return res.json(items);
  } catch (error) {
    console.error("Get inventory error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const updateStock = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { stockLevel } = req.body;

    if (stockLevel === undefined || isNaN(parseInt(stockLevel, 10))) {
      return res.status(400).json({ error: "Valid stockLevel is required" });
    }

    const newStock = parseInt(stockLevel, 10);

    const item = await prisma.inventory.findUnique({ where: { id } });
    if (!item) {
      return res.status(404).json({ error: "Inventory item not found" });
    }

    const updated = await prisma.inventory.update({
      where: { id },
      data: { stockLevel: newStock },
    });

    // Rule 2: If stock below reorder level -> Generate Inventory Alert
    if (newStock < item.reorderLevel) {
      // Check if active alert already exists
      const existingAlert = await prisma.alert.findFirst({
        where: {
          relatedId: item.id,
          type: "Inventory",
          status: "Active",
        },
      });

      if (!existingAlert) {
        await prisma.alert.create({
          data: {
            type: "Inventory",
            severity: "High",
            message: `Inventory stock low: ${item.partName} (${item.partNumber}) has ${newStock} units remaining (reorder level: ${item.reorderLevel}).`,
            status: "Active",
            relatedId: item.id,
          },
        });
      }
    } else {
      // If stock goes back above reorder level, resolve existing active alerts
      await prisma.alert.updateMany({
        where: {
          relatedId: item.id,
          type: "Inventory",
          status: "Active",
        },
        data: {
          status: "Resolved",
        },
      });
    }

    return res.json(updated);
  } catch (error) {
    console.error("Update stock error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
