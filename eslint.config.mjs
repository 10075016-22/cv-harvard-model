import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    // Los que ya ignora eslint-config-next por defecto:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Caché local de herramientas, no es código del proyecto:
    "graft/**",
  ]),
]);

export default eslintConfig;
