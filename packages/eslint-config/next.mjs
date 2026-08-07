import nextPlugin from "@next/eslint-plugin-next";
import tseslint from "typescript-eslint";
import base from "./base.mjs";

export default tseslint.config(...base, {
  files: ["**/*.{jsx,tsx}"],
  plugins: {
    "@next/next": nextPlugin,
  },
  rules: {
    ...nextPlugin.configs.recommended.rules,
    ...nextPlugin.configs["core-web-vitals"].rules,
  },
});
