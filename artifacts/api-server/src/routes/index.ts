import { Router, type IRouter } from "express";
import healthRouter from "./health";
import parseTasksRouter from "./parse-tasks";
import claritySyncRouter from "./clarity-sync";

const router: IRouter = Router();

router.use(healthRouter);
router.use(parseTasksRouter);

// Retired: current clients sync through Firebase and no longer call these routes.
// Off unless they are needed to recover old data.
if (process.env["LEGACY_SUPABASE_SYNC"] === "true") {
  router.use(claritySyncRouter);
}

export default router;
