// Expo Go draws its own loading screen from the app's icon and name, not from
// the splash settings. Under `expo start`, give it the logo and no name so only
// the logo shows. Builds keep the real name and icon from app.json.
module.exports = ({ config }) =>
  process.argv.includes("start")
    ? { ...config, name: " ", icon: "./assets/splash-icon.png" }
    : config;
