import coreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

// Build output is not source: the default .next and the other directories next.config.ts or the scripts write (distDir,
// .next-gate, .next-precheck).
const eslintConfig = [{ ignores: [".next*/**"] }, ...coreWebVitals, ...nextTypescript];

export default eslintConfig;
