import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const commonJsFiles = [
  "hardhat.config.js",
  "scripts/**/*.js",
  "test/**/*.js",
  "tests/**/*.js",
  "lib/server/database.js",
  "lib/server/validation.js",
  "lib/server/order-state.js",
  "lib/server/rate-limit.js",
];

const nodeGlobals = {
  require: "readonly",
  module: "readonly",
  exports: "readonly",
  process: "readonly",
  Buffer: "readonly",
  __dirname: "readonly",
  console: "readonly",
  fetch: "readonly",
  Response: "readonly",
  Request: "readonly",
  URL: "readonly",
  AbortSignal: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  describe: "readonly",
  it: "readonly",
  beforeEach: "readonly",
  afterEach: "readonly",
  before: "readonly",
  after: "readonly",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  {
    files: commonJsFiles,
    languageOptions: { sourceType: "commonjs", globals: nodeGlobals },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "artifacts/**", "cache/**", "coverage/**"]),
]);

export default eslintConfig;
