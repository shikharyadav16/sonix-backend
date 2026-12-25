const mongoose = require('mongoose');

const ALLOWED_LANGUAGES = ['English', 'Hindi'];

const userSchema = new mongoose.Schema(
  {
    googleId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    picture: {
      type: String,
      default: '',
      trim: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    language: {
      type: String,
      enum: ALLOWED_LANGUAGES,
      default: 'English',
    },
    lastLoginAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    googleId: this.googleId,
    email: this.email,
    name: this.name,
    picture: this.picture,
    language: this.language,
    createdAt: this.createdAt,
    lastLoginAt: this.lastLoginAt,
  };
};

const User = mongoose.model('User', userSchema);

module.exports = { User, ALLOWED_LANGUAGES };
