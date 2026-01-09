const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname, {
  // [Web-only]: Enables CSS support in Metro.
  isCSSEnabled: true,
});

// Add additional configuration to handle file loading issues
config.resolver.assetExts = config.resolver.assetExts.filter((ext) => ext !== 'svg');
config.resolver.sourceExts = [...config.resolver.sourceExts, 'svg'];

// Add file system configuration to prevent path issues
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Configure transformer to handle large files better
config.transformer.minifierConfig = {
  mangle: {
    keep_fnames: true,
  },
};

// Add watchman configuration for Windows
config.watchFolders = [];
config.resolver.useWatchman = false; // Disable watchman on Windows to prevent file access issues

// Configure Metro cache to prevent bundling issues
config.resetCache = true;

module.exports = config;