import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";
import base from "./base.mjs";

export default tseslint.config(...base, {
  files: ["**/*.{jsx,tsx}"],
  plugins: {
    react,
    "react-hooks": reactHooks,
  },
  settings: {
    react: { version: "detect" },
  },
  rules: {
    ...react.configs.recommended.rules,
    ...reactHooks.configs.recommended.rules,
    "react/react-in-jsx-scope": "off",
    "react/prop-types": "off",
  },
});
