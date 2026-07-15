import { Response } from "express";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import { generateMorningBriefService, askOperationsAiService } from "../services/ai.service";
import prisma from "../config/db";

export const generateMorningBrief = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const briefMarkdown = await generateMorningBriefService();

    // Save report in database
    const report = await prisma.aiReport.create({
      data: {
        type: "MorningBrief",
        content: briefMarkdown,
      },
    });

    return res.json(report);
  } catch (error) {
    console.error("Generate brief controller error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const askOperationsAi = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { question } = req.body;
    if (!question || question.trim() === "") {
      return res.status(400).json({ error: "Question is required" });
    }

    const answer = await askOperationsAiService(question);

    return res.json({ answer });
  } catch (error) {
    console.error("Ask AI controller error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getLatestReports = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const reports = await prisma.aiReport.findMany({
      where: { type: "MorningBrief" },
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    return res.json(reports);
  } catch (error) {
    console.error("Get reports error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
