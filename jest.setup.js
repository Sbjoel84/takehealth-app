/* eslint-env jest */
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("@react-native-community/netinfo", () =>
  require("@react-native-community/netinfo/jest/netinfo-mock.js"),
);
jest.mock("react-native-worklets", () => require("react-native-worklets/src/mock"));
jest.mock("expo-secure-store", () => {
  const values = new Map();
  return {
    getItemAsync: async (key) => values.get(key) ?? null,
    setItemAsync: async (key, value) => void values.set(key, value),
    deleteItemAsync: async (key) => void values.delete(key),
  };
});
jest.mock("expo-location", () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: 6.45678, longitude: 3.39456 },
  })),
}));
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock("react-native-webview", () => ({ WebView: "WebView" }));
jest.mock("expo-haptics", () => ({ selectionAsync: jest.fn(() => Promise.resolve()) }));
jest.mock("expo-document-picker", () => ({
  getDocumentAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ name: "file.pdf", mimeType: "application/pdf", size: 4, uri: "file:///file.pdf" }],
  })),
}));
jest.mock("expo-file-system", () => {
  class Item {
    constructor(...parts) {
      this.uri = parts.map((p) => p.uri ?? p).join("/");
      this.exists = true;
      this.delete = jest.fn();
      this.create = jest.fn();
      this.base64 = async () => "JVBERg==";
    }
  }
  class File extends Item {}
  File.downloadFileAsync = jest.fn(async (_url, file) => file);
  return { File, Directory: Item, Paths: { cache: { uri: "file:///cache" } } };
});
jest.mock("expo-sharing", () => ({ shareAsync: jest.fn(async () => {}) }));
