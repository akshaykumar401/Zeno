import mongoose, { Schema } from 'mongoose';

const pollOptionSchema = new Schema({
  text: {
    type: String,
    required: true,
    trim: true,
  },
  votes: [
    {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  ],
});

const postSchema = new Schema(
  {
    author: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Post content is required'],
      maxLength: 2000,
      trim: true,
    },
    contentHtml: {
      type: String,
      default: '',
    },
    media: [
      {
        url: { type: String, required: true },
        publicId: { type: String },
        mediaType: { type: String, enum: ['image', 'video', 'audio'], default: 'image' },
      },
    ],
    tags: [
      {
        type: String,
        lowercase: true,
        trim: true,
        index: true,
      },
    ],
    audience: {
      type: String,
      enum: ['Everyone', 'Followers', 'Mentioned'],
      default: 'Everyone',
    },
    poll: {
      question: { type: String, default: '' },
      options: [pollOptionSchema],
    },
    wave: {
      audioUrl: { type: String, default: '' },
      duration: { type: String, default: '' },
      waveform: [{ type: Number }],
    },
    likes: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    reposts: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    bookmarks: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    commentsCount: {
      type: Number,
      default: 0,
    },
    viewsCount: {
      type: Number,
      default: 0,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast timeline feed ordering
postSchema.index({ createdAt: -1 });
postSchema.index({ tags: 1, createdAt: -1 });

export const Post = mongoose.model('Post', postSchema);
