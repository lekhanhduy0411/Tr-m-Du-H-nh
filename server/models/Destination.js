import mongoose from 'mongoose';

export const REGIONS = ['Bắc', 'Trung', 'Nam'];

export const MOODS = [
  'Kiến trúc cổ kính',
  'Sông nước & Thiên nhiên',
  'Tìm sự tĩnh lặng',
  'Săn hoàng hôn',
];

export const SOUNDSCAPE_TYPES = ['waves', 'wind', 'temple', 'forest'];

const galleryItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    caption: { type: String, required: true, trim: true },
    cameraSpec: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const localTipSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    detail: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const destinationSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    region: {
      type: String,
      enum: REGIONS,
      required: true,
    },
    coordinates: { type: String, required: true, trim: true },
    mapPosition: {
      x: { type: Number, required: true, min: 0, max: 100 },
      y: { type: Number, required: true, min: 0, max: 100 },
    },
    accentColor: {
      type: String,
      required: true,
      default: '#2D6A4F',
      match: /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/,
    },
    bestSeason: { type: String, required: true, trim: true },
    bestMonths: {
      type: [Number],
      default: [],
      validate: {
        validator: (months) =>
          Array.isArray(months) &&
          months.every((m) => Number.isInteger(m) && m >= 1 && m <= 12),
        message: 'bestMonths phải chứa các số nguyên từ 1 đến 12.',
      },
    },
    moods: {
      type: [
        {
          type: String,
          enum: MOODS,
        },
      ],
      default: [],
    },
    soundscapeType: {
      type: String,
      enum: SOUNDSCAPE_TYPES,
      required: true,
      default: 'forest',
    },
    heroImage: { type: String, required: true, trim: true },
    dayImage: { type: String, required: true, trim: true },
    nightImage: { type: String, required: true, trim: true },
    quote: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true },
    story: {
      type: [String],
      default: [],
    },
    gallery: {
      type: [galleryItemSchema],
      default: [],
    },
    localTips: {
      type: [localTipSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Destination = mongoose.model('Destination', destinationSchema);

export default Destination;
