import { Router } from "express";
import { authenticate, requireRole } from "../../middlewares/auth.js";
import dashboardRoutes from "./dashboard.routes.js";
import enquiryRoutes from "./enquiries.routes.js";
import customerRoutes from "./customers.routes.js";
import quotationRoutes from "./quotations.routes.js";
import inspectionRoutes from "./inspections.routes.js";
import projectRoutes from "./projects.routes.js";
import billingRoutes from "./billing.routes.js";
import catalogRoutes from "./catalog.routes.js";
import orderRoutes from "./orders.routes.js";
import supportRoutes from "./support.routes.js";
import settingsRoutes from "./settings.routes.js";

const router = Router();
router.use(authenticate, requireRole("ADMIN", "STAFF"));

router.use("/dashboard", dashboardRoutes);
router.use("/enquiries", enquiryRoutes);
router.use("/customers", customerRoutes);
router.use("/quotations", quotationRoutes);
router.use("/inspections", inspectionRoutes);
router.use("/projects", projectRoutes);
router.use("/", billingRoutes);
router.use("/", orderRoutes);
router.use("/", catalogRoutes);
router.use("/", supportRoutes);
router.use("/settings", settingsRoutes);

export default router;
