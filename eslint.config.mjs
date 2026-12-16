// Flat config for ESLint 9. Mirrors the old .eslintrc.json ({ "extends": "next" }
// plus two rule overrides), which ESLint 9 and Next 16 no longer read.
import next from "eslint-config-next";

const config = [
  {
    ignores: [".next/**", "node_modules/**", "next-env.d.ts", "coverage/**"],
  },
  ...next,
  {
    rules: {
      "react/no-unescaped-entities": "off",
      "@next/next/no-page-custom-font": "off",
    },
  },
];

export default config;
