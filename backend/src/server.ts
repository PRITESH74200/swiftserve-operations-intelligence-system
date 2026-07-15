import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import workOrderRoutes from "./routes/work-order.routes";
import technicianRoutes from "./routes/technician.routes";
import equipmentRoutes from "./routes/equipment.routes";
import inventoryRoutes from "./routes/inventory.routes";
import invoiceRoutes from "./routes/invoice.routes";
import alertRoutes from "./routes/alert.routes";
import aiRoutes from "./routes/ai.routes";
import prisma from "./config/db";

// Load configuration
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security Middlewares
app.use(helmet());
app.use(cors({
  origin: "*", // Simple wildcard for dev/prod flexibility
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json());

// Rate Limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests from this IP, please try again later." },
});
app.use("/api", limiter);

// Route Registry
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/tickets", workOrderRoutes);
app.use("/api/technicians", technicianRoutes);
app.use("/api/equipment", equipmentRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/ai", aiRoutes);

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "Something went wrong! Internal server error." });
});

const startServer = async () => {
  try {
    // Verify DB Connection
    await prisma.$connect();
    console.log("Database connection established successfully.");

    app.listen(PORT, () => {
      console.log(`SwiftServe operations backend server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server due to database connection error:", error);
    process.exit(1);
  }
};

startServer();
