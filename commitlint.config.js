/** @type {import('@commitlint/types').UserConfig} */
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    // Monorepo scopes matching apps/* and packages/*
    "scope-enum": [
      2,
      "always",
      [
        "web", // apps/web
        "backend", // packages/backend
        "core", // packages/core
        "email", // packages/email
        "testing", // packages/testing
        "e2e", // e2e/
        "deps", // dependency updates
        "ci", // CI/CD changes
        "config", // configuration changes
        "release", // release-related changes
      ],
    ],
    // Allow longer headers for descriptive AI-generated messages
    "header-max-length": [2, "always", 100],
    // Relax body line length for AI-generated content
    "body-max-line-length": [0],
  },
}
