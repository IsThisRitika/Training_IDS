
export default {
  testEnvironment: "node",

  testMatch: [
    "**/tests/**/*.test.js",
  ],

  transform: {},

  collectCoverageFrom: [
    "controllers/**/*.js",
    "middleware/**/*.js",
    "routes/**/*.js",
    "!server.js",
  ],

  coverageDirectory: "coverage",

  clearMocks: true,
};
