const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([expoConfig, { ignores: ["dist/*", ".agents/*", "_to_delete/*", "src/mascot/abii-art.ts"] }]);
