const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  resolver: {
    alias: {
      '@': './src',
      '@/components': './src/components',
      '@/screens': './src/screens',
      '@/context': './src/context',
      '@/services': './src/services',
      '@/utils': './src/utils',
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);