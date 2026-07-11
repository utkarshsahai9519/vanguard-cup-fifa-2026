import { Router, type IRouter } from "express";
import healthRouter from "./health";
import zonesRouter from "./zones";
import incidentsRouter from "./incidents";
import telemetryRouter from "./telemetry";
import usersRouter from "./users";
import dashboardRouter from "./dashboard";
import aiRouter from "./ai";
import bookingsRouter from "./bookings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(zonesRouter);
router.use(incidentsRouter);
router.use(telemetryRouter);
router.use(usersRouter);
router.use(dashboardRouter);
router.use(aiRouter);
router.use(bookingsRouter);

export default router;
