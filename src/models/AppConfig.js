const mongoose = require('mongoose');

const DEFAULT_MESSAGE =
  'To continue using Sonix Music, download the latest version from our official website.';

const appConfigSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: 'sonix_app',
    },
    latestVersion: {
      type: String,
      required: true,
      trim: true,
    },
    updateUrl: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      default: DEFAULT_MESSAGE,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'app_config',
  }
);

const AppConfig = mongoose.model('AppConfig', appConfigSchema);

module.exports = { AppConfig, DEFAULT_MESSAGE };
