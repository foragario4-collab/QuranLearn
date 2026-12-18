const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// Mitgelieferte Koran-Datenbank als Asset einbinden
config.resolver.assetExts.push("db");

module.exports = config;
