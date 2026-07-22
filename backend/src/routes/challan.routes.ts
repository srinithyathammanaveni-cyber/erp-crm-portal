import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { createChallanSchema, updateChallanSchema, listChallansQuerySchema } from "../validators/challan.validator";
import {
  createChallan,
  listChallans,
  getChallan,
  updateChallan,
  confirmChallan,
  cancelChallan,
} from "../controllers/challan.controller";

const router = Router();

router.use(authenticate);

router.get("/", validate(listChallansQuerySchema), listChallans);
router.get("/:id", getChallan);
router.post("/", authorize("ADMIN", "SALES"), validate(createChallanSchema), createChallan);
router.patch("/:id", authorize("ADMIN", "SALES"), validate(updateChallanSchema), updateChallan);
router.post("/:id/confirm", authorize("ADMIN", "SALES"), confirmChallan);
router.post("/:id/cancel", authorize("ADMIN", "SALES"), cancelChallan);

export default router;
