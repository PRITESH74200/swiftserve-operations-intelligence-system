import { Request, Response } from "express";
import prisma from "../config/db";

export const getAlerts = async (req: Request, res: Response) => {
  try {
    const { status, type } = req.query;

    const whereClause: any = {};

    if (status) {
      whereClause.status = status as string;
    }
    if (type) {
      whereClause.type = type as string;
    }

    const alerts = await prisma.alert.findMany({
      where: whereClause,
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.json(alerts);
  } catch (error) {
    console.error("Get alerts error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const acknowledgeAlert = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const alert = await prisma.alert.findUnique({ where: { id } });
    if (!alert) {
      return res.status(404).json({ error: "Alert not found" });
    }

    const updated = await prisma.alert.update({
      where: { id },
      data: { status: "Acknowledged" },
    });

    return res.json(updated);
  } catch (error) {
    console.error("Acknowledge alert error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const resolveAlert = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const alert = await prisma.alert.findUnique({ where: { id } });
    if (!alert) {
      return res.status(404).json({ error: "Alert not found" });
    }

    const updated = await prisma.alert.update({
      where: { id },
      data: { status: "Resolved" },
    });

    return res.json(updated);
  } catch (error) {
    console.error("Resolve alert error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
