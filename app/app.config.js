// Ergänzt app.json: Unterpfad für GitHub Pages (EXPO_PUBLIC_BASE_URL=/audio-bibel beim Web-Export).
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...(config.experiments ?? {}), baseUrl: process.env.EXPO_PUBLIC_BASE_URL || '' },
});
