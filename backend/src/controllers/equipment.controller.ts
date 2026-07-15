import { Request, Response } from "express";
import prisma from "../config/db";

export const getEquipment = async (req: Request, res: Response) => {
  try {
    const { status, type, search } = req.query;

    const whereClause: any = {};

    if (status) {
      whereClause.status = status as string;
    }

    if (type) {
      whereClause.equipmentType = type as string;
    }

    if (search) {
      const searchStr = search as string;
      whereClause.OR = [
        { id: { contains: searchStr, mode: "insensitive" } },
        { equipmentName: { contains: searchStr, mode: "insensitive" } },
        { location: { contains: searchStr, mode: "insensitive" } },
      ];
    }

    const equipment = await prisma.equipment.findMany({
      where: whereClause,
      include: {
        customer: true,
      },
      orderBy: {
        id: "asc",
      },
    });

    return res.json(equipment);
  } catch (error) {
    console.error("Get equipment error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getEquipmentById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const equipment = await prisma.equipment.findUnique({
      where: { id },
      include: {
        customer: true,
      },
    });

    if (!equipment) {
      return res.status(404).json({ error: "Equipment not found" });
    }

    return res.json(equipment);
  } catch (error) {
    console.error("Get equipment by ID error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
