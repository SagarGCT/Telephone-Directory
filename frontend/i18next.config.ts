import { defineConfig } from 'i18next-cli';

export default defineConfig({
  locales: ["en", "hi"],
  extract: {
    input: [
      "src/**/*.{ts,tsx}",
      "!src/**/*.test.{ts,tsx}",
      "!src/**/__tests__/**"
    ],
    removeUnusedKeys: true,
    output: "locales/{{language}}/{{namespace}}.json",
    defaultNS: "telephone-directory",
    keySeparator: false,
    nsSeparator: false,
    sort: false,
    functions: ["t", "*.t"],
    transComponents: ["Trans"]
  },
  types: {
    input: ["locales/{{language}}/{{namespace}}.json"],
    output: "src/types/i18next.d.ts"
  }
});
