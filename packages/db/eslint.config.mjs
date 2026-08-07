import base from "@saas/eslint-config/base";
import { globalIgnores } from "eslint/config";

export default [...base, globalIgnores(["prisma/**/*.ts"])];
