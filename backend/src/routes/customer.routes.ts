import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
  createCustomerSchema,
  updateCustomerSchema,
  addFollowUpNoteSchema,
  listCustomersQuerySchema,
} from "../validators/customer.validator";
import {
  createCustomer,
  listCustomers,
  getCustomer,
  updateCustomer,
  addFollowUpNote,
} from "../controllers/customer.controller";

const router = Router();

// All customer routes require authentication.
// Sales & Admin can create/edit; everyone authenticated can view (Accounts/Warehouse often need customer info too).
router.use(authenticate);

router.get("/", validate(listCustomersQuerySchema), listCustomers);
router.get("/:id", getCustomer);
router.post("/", authorize("ADMIN", "SALES"), validate(createCustomerSchema), createCustomer);
router.patch("/:id", authorize("ADMIN", "SALES"), validate(updateCustomerSchema), updateCustomer);
router.post(
  "/:id/follow-up-notes",
  authorize("ADMIN", "SALES"),
  validate(addFollowUpNoteSchema),
  addFollowUpNote
);

export default router;
