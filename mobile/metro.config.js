const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

// Run a module when it is first used, not at launch: the battle, scanner and wallpaper screens cost nothing until opened.
config.transformer.getTransformOptions = async () => ({
  transform: { experimentalImportSupport: true, inlineRequires: true },
})

module.exports = config
