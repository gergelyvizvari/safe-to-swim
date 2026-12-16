// The app reuses the web app's platform-neutral logic from ../shared (safety assessment,
// forecasts, translations), so Metro must watch and resolve files outside mobile/.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const shared = path.resolve(__dirname, '../shared');

config.watchFolders = [shared];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];

module.exports = config;
