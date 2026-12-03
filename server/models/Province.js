import mongoose from 'mongoose';
import { CULTURAL_REGIONS, REGIONS, SOUNDSCAPE_TYPES } from './Destination.js';

const provinceImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    caption: { type: String, default: '', trim: true },
    credit: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const provinceSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    region: {
      type: String,
      enum: REGIONS,
      required: true,
    },
    culturalRegion: {
      type: String,
      enum: CULTURAL_REGIONS,
      required: true,
      index: true,
    },
    coordinates: { type: String, required: true, trim: true },
    mapPosition: {
      x: { type: Number, required: true },
      y: { type: Number, required: true },
    },
    soundscapeType: {
      type: String,
      enum: SOUNDSCAPE_TYPES,
      default: 'heritage',
    },
    overview: { type: String, default: '', trim: true },
    bestSeason: { type: String, default: '', trim: true },
    signatureCuisine: { type: String, default: '', trim: true },
    signatureExperience: { type: String, default: '', trim: true },
    goldenMoment: {
      time: { type: String, default: '', trim: true },
      description: { type: String, default: '', trim: true },
    },
    coverImage: { type: String, default: '', trim: true },
    coverDestinationSlug: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    imageStatus: {
      type: String,
      enum: ['verified', 'missing'],
      default: 'missing',
      index: true,
    },
    images: {
      type: [provinceImageSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Province = mongoose.models.Province || mongoose.model('Province', provinceSchema);

export default Province;
