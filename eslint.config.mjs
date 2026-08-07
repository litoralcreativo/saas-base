import base from "@saas/eslint-config/base";
import globals from "globals";

export default [
  ...base,
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
];
