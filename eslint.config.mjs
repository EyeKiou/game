import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default [
  { ignores: ["**/.next/**", "**/dist/**", "**/node_modules/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { rules: { "no-unused-vars": "off", "@typescript-eslint/no-unused-vars": "off", "no-undef": "off", "react/no-unescaped-entities": "off" } }
];
