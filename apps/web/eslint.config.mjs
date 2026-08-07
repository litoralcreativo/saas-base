import next from "@saas/eslint-config/next";
import { globalIgnores } from "eslint/config";

export default [...next, globalIgnores(["next-env.d.ts", ".next/**", "out/**", "build/**"])];
