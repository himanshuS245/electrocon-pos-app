module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./src'],
          extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
          alias: {
            '@app': './app',
            '@navigation': './src/navigation',
            '@screens': './src/screens',
            '@components': './src/components',
            '@store': './src/store',
            '@services': './src/services',
            '@hooks': './src/hooks',
            '@theme': './src/theme',
            '@constants': './src/constants',
            '@i18n': './src/i18n',
            '@utils': './src/utils',
            '@types': './src/types',
            '@assets': './assets',
            '@styles': './src/styles',
            '@helpers': './src/helpers',
          },
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};
