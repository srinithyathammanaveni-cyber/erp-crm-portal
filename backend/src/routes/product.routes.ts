import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
  createProductSchema,
  updateProductSchema,
  stockMovementSchema,
  listProductsQuerySchema,
} from "../validators/product.validator";
import {
  createProduct,
  listProducts,
  getProduct,
  updateProduct,
  recordStockMovement,
} from "../controllers/product.controller";

const router = Router();

router.use(authenticate);

router.get("/", validate(listProductsQuerySchema), listProducts);
router.get("/:id", getProduct);
router.post("/", authorize("ADMIN", "WAREHOUSE"), validate(createProductSchema), createProduct);
router.patch("/:id", authorize("ADMIN", "WAREHOUSE"), validate(updateProductSchema), updateProduct);
router.post(
  "/:id/stock-movements",
  authorize("ADMIN", "WAREHOUSE"),
  validate(stockMovementSchema),
  recordStockMovement
);

export default router;
