import mongoose, { Schema } from 'mongoose';

const momentSchema = new Schema(
  {
    author: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    mediaUrl: {
      type: String,
      required: [true, 'Media URL is required for moments'],
    },
    mediaType: {
      type: String,
      enum: ['image', 'video'],
      default: 'image',
    },
    caption: {
      type: String,
      default: '',
      maxLength: 280,
    },
    isLive: {
      type: Boolean,
      default: false,
    },
    viewers: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24-hour expiration
      index: { expires: 0 }, // Automatic TTL cleanup index
    },
  },
  {
    timestamps: true,
  }
);

momentSchema.index({ createdAt: -1 });
momentSchema.index({ author: 1, createdAt: -1 });

export const Moment = mongoose.model('Moment', momentSchema);
