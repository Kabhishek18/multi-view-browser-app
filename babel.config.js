module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        root: ['./src'],
        alias: {
          '@': './src',
          '@/components': './src/components',
          '@/screens': './src/screens',
          '@/context': './src/context',
          '@/services': './src/services',
          '@/utils': './src/utils',
        },
      },
    ],
  ],
};