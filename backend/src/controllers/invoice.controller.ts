import { Request, Response } from "express";
import prisma from "../config/db";

export const getInvoices = async (req: Request, res: Response) => {
  try {
    const { status, search } = req.query;

    const whereClause: any = {};

    if (status) {
      whereClause.status = status as string;
    }

    if (search) {
      const searchStr = search as string;
      whereClause.OR = [
        { invoiceNumber: { contains: searchStr, mode: "insensitive" } },
        { customerName: { contains: searchStr, mode: "insensitive" } },
      ];
    }

    const invoices = await prisma.invoice.findMany({
      where: whereClause,
      include: {
        customer: true,
      },
      orderBy: {
        issuedDate: "desc",
      },
    });

    return res.json(invoices);
  } catch (error) {
    console.error("Get invoices error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getInvoiceById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        customer: true,
      },
    });

    if (!invoice) {
      return res.status(404).json({ error: "Invoice not found" });
    }

    return res.json(invoice);
  } catch (error) {
    console.error("Get invoice by ID error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
