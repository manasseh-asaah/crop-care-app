// Bundle .tflite model files as assets so react-native-fast-tflite can require() them.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('tflite');

module.exports = config;
