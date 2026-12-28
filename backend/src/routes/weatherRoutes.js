import { getCityWeather } from "../controllers/weatherController.js";
import { createProtectedRouter } from "../utils/createProtectedRouter.js";

const router = createProtectedRouter({
  requireAuth: false,
  defaultTier: "standardCrud",
});

router.addRoute("get", "/", {
  handler: getCityWeather,
});

export default router;
