// React Aria's test viewport polyfill expects a screen, unlike the native Jest preset.
global.screen = global.screen || {width: 1024, height: 768};
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock'),
);
