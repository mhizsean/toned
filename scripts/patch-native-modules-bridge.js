#!/usr/bin/env node
/**
 * Keep the legacy BatchedBridge require lazy.
 *
 * On the New Architecture dev client, NativeModules.js used to import
 * BatchedBridge at module scope. That loads MessageQueue while React Native
 * is still starting and crashes with:
 *   [runtime not ready]: ReferenceError: Property 'MessageQueue' doesn't exist
 */
const fs = require("fs");
const path = require("path");

const file = path.join(
  __dirname,
  "../node_modules/react-native/Libraries/BatchedBridge/NativeModules.js",
);

if (!fs.existsSync(file)) {
  process.exit(0);
}

let src = fs.readFileSync(file, "utf8");
if (src.includes("function getBatchedBridge()")) {
  process.exit(0);
}

const needle = "const BatchedBridge = require('./BatchedBridge').default;\n";
if (!src.includes(needle)) {
  console.warn(
    "patch-native-modules-bridge: NativeModules.js did not match, skipped",
  );
  process.exit(0);
}

const replacement = `// Require the legacy bridge lazily. Loading it here pulls MessageQueue in
// during New Architecture startup and crashes the dev client with
// "Property 'MessageQueue' doesn't exist" before the runtime is ready.
function getBatchedBridge() {
  return require('./BatchedBridge').default;
}
`;

src = src.replace(needle, replacement);
src = src.replaceAll("BatchedBridge.", "getBatchedBridge().");
fs.writeFileSync(file, src);
console.log("patch-native-modules-bridge: patched NativeModules.js");
