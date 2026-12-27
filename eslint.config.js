import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

/**
 * Flat ESLint config.
 *
 * Three tiers of rules:
 * 1. Everything — base JS + TypeScript recommended.
 * 2. `client/**` — React hooks correctness and fast-refresh safety.
 * 3. `server/**` — Node globals, no browser APIs.
 *
 * `server/_core/**` and `client/src/_core/**` hold platform-generated code that
 * we do not own; they are linted with warnings only so upstream regenerations
 * never break CI.
 */
export default tseslint.config(
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      "drizzle/meta/**",
      "patches/**",
      ".manus/**",
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
    },
    rules: {
      // Unused code is the single largest source of rot in this repo — make it an error.
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "no-console": ["warn", { allow: ["warn", "error", "info"] }],
      eqeqeq: ["error", "smart"],
      "no-var": "error",
      "prefer-const": "error",
      "object-shorthand": "warn",
    },
  },

  {
    files: ["client/**/*.{ts,tsx}"],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      // The React Compiler rule set flags patterns that are worth cleaning up
      // but are not defects on their own (staged animation state, deps arrays
      // deliberately narrowed to run-once effects). Kept visible as warnings so
      // they get paid down incrementally instead of blocking every commit.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/exhaustive-deps": "warn",
      // Impure calls during render are genuine bugs — keep this one fatal.
      "react-hooks/purity": "error",
    },
  },

  {
    files: [
      "server/**/*.ts",
      "drizzle/**/*.ts",
      "scripts/**/*.mjs",
      "*.config.ts",
      "*.config.js",
      "vitest.setup.ts",
    ],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      // Server and build scripts legitimately log progress to stdout.
      "no-console": "off",
    },
  },

  {
    files: ["**/*.test.ts", "**/*.spec.ts"],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "no-console": "off",
    },
  },

  {
    // Platform-generated code we do not own.
    files: [
      "server/_core/**",
      "client/src/_core/**",
      "client/src/components/ui/**",
    ],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": "warn",
      "react-refresh/only-export-components": "off",
      "no-empty": "off",
    },
  }
);
