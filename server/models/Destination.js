import mongoose from 'mongoose';

export const REGIONS = ['Bắc', 'Trung', 'Nam'];

export const CULTURAL_REGIONS = [
  'tay-bac',
  'dong-bac',
  'dbsh',
  'mien-trung',
  'tay-nguyen',
  'nam-bo',
  'bien-dao',
];

export const DESTINATION_CATEGORIES = ['Di sản', 'Thiên nhiên', 'Văn hóa', 'Biển đảo'];

export const IMAGE_STATUSES = ['verified', 'pending_review', 'missing'];

export const MOODS = [
  'Kiến trúc cổ kính',
  'Sông nước & Thiên nhiên',
  'Tìm sự tĩnh lặng',
  'Săn hoàng hôn',
];

// Supports both original soundscape keys and 4 Noir Heritage regional keys transparently
export const SOUNDSCAPE_TYPES = [
  'waves',
  'wind',
  'temple',
  'forest',
  'mountain',
  'heritage',
  'island',
  'river',
];

const galleryItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    caption: { type: String, required: true, trim: true },
    cameraSpec: { type: String, default: '', trim: true },
    credit: { type: String, default: '', trim: true },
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

const landmarkSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    searchQuery: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const goldenMomentSchema = new mongoose.Schema(
  {
    time: { type: String, default: '', trim: true },
    title: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    climateNote: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const threeExperiencesSchema = new mongoose.Schema(
  {
    scenery: { type: String, default: '', trim: true },
    culture: { type: String, default: '', trim: true },
    cuisine: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const nearbyDestinationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, default: '', trim: true, lowercase: true },
    provinceCode: { type: String, default: '', trim: true },
    distanceKm: { type: Number, default: 0, min: 0 },
    travelNote: { type: String, default: '', trim: true },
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

    // Mandatory 1-N parent linkage to Province.slug
    provinceSlug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    provinceName: {
      type: String,
      required: true,
      trim: true,
    },
    provinceCode: { type: String, default: '', trim: true, index: true },

    category: {
      type: String,
      enum: DESTINATION_CATEGORIES,
      default: 'Di sản',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },

    location: { type: String, required: true, trim: true },
    region: {
      type: String,
      enum: REGIONS,
      required: true,
    },
    culturalRegion: {
      type: String,
      enum: ['', ...CULTURAL_REGIONS],
      default: '',
    },
    coordinates: { type: String, required: true, trim: true },
    mapPosition: {
      x: { type: Number, required: true, min: 0, max: 100 },
      y: { type: Number, required: true, min: 0, max: 100 },
    },
    accentColor: {
      type: String,
      required: true,
      default: '#C9A66B',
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
      default: 'heritage',
    },
    heroImage: { type: String, default: '', trim: true },
    dayImage: { type: String, default: '', trim: true },
    nightImage: { type: String, default: '', trim: true },
    imageStatus: {
      type: String,
      enum: IMAGE_STATUSES,
      default: 'missing',
      index: true,
    },
    imageSourceNote: {
      type: String,
      default: '',
      trim: true,
    },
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
    landmarks: {
      type: [landmarkSchema],
      default: [],
    },
    signatureExperience: {
      type: String,
      default: '',
      trim: true,
    },
    goldenMoment: {
      type: goldenMomentSchema,
      default: () => ({ time: '', title: '', description: '', climateNote: '' }),
    },
    threeExperiences: {
      type: threeExperiencesSchema,
      default: () => ({ scenery: '', culture: '', cuisine: '' }),
    },
    nearbyDestinations: {
      type: [nearbyDestinationSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Destination = mongoose.models.Destination || mongoose.model('Destination', destinationSchema);

export default Destination;
