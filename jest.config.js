module.exports = {
  preset: 'react-native',
  setupFiles: ['./jest.setup.js'],
  moduleNameMapper: {
    '^.+\\.css$': '<rootDir>/__mocks__/styleMock.js',
  },
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(\\.pnpm|react-native|react-native-size-matters|react-native-safe-area-context|react-native-vector-icons|@react-native|@react-navigation|@gluestack-ui|@legendapp|nativewind|react-native-css-interop|react-native-reanimated|react-redux|@reduxjs|immer|@rneui|@expo)/)',
  ],
};
