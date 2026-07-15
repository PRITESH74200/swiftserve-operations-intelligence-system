import { Request, Response } from "express";
import prisma from "../config/db";

export const getTechnicians = async (req: Request, res: Response) => {
  try {
    const { status, skill, search } = req.query;

    const whereClause: any = {};

    if (status) {
      whereClause.status = status as string;
    }

    if (skill) {
      whereClause.skills = { contains: skill as string, mode: "insensitive" };
    }

    if (search) {
      const searchStr = search as string;
      whereClause.OR = [
        { id: { contains: searchStr, mode: "insensitive" } },
        { name: { contains: searchStr, mode: "insensitive" } },
        { location: { contains: searchStr, mode: "insensitive" } },
      ];
    }

    const technicians = await prisma.technician.findMany({
      where: whereClause,
      include: {
        workOrders: {
          take: 5,
          orderBy: { createdDate: "desc" },
        },
      },
      orderBy: {
        id: "asc",
      },
    });

    return res.json(technicians);
  } catch (error) {
    console.error("Get technicians error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getTechnicianById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const technician = await prisma.technician.findUnique({
      where: { id },
      include: {
        workOrders: {
          orderBy: { createdDate: "desc" },
        },
        dispatchLogs: {
          orderBy: { dispatchTime: "desc" },
        },
      },
    });

    if (!technician) {
      return res.status(404).json({ error: "Technician not found" });
    }

    return res.json(technician);
  } catch (error) {
    console.error("Get technician by ID error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
