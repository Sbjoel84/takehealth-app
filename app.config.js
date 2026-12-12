const fs = require("node:fs");
const path = require("node:path");

// Expo Go draws its own loading screen from the app's icon and name, not from
// the splash settings. Under `expo start`, give it the logo and no name so only
// the logo shows. The logo is embedded rather than linked because some phones
// fail to download it at that moment, which leaves the screen blank.
// Builds keep the real name and icon from app.json.
const loadingLogo = () =>
  "data:image/png;base64," +
  fs.readFileSync(path.join(__dirname, "assets/loading-logo.png"), "base64");

module.exports = ({ config }) =>
  process.argv.includes("start") ? { ...config, name: " ", icon: loadingLogo() } : config;
