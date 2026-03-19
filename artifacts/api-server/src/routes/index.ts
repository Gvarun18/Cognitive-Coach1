import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import tasksRouter from "./tasks";
import remindersRouter from "./reminders";
import pomodoroRouter from "./pomodoro";
import subjectsRouter from "./subjects";
import chatRouter from "./chat";
import productivityRouter from "./productivity";
import wellnessRouter from "./wellness";
import teamRouter from "./team";
import briefingsRouter from "./briefings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use("/tasks", tasksRouter);
router.use("/reminders", remindersRouter);
router.use("/pomodoro", pomodoroRouter);
router.use("/subjects", subjectsRouter);
router.use("/chat", chatRouter);
router.use("/productivity", productivityRouter);
router.use("/wellness", wellnessRouter);
router.use("/team", teamRouter);
router.use("/briefings", briefingsRouter);

export default router;
