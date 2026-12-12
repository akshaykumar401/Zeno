import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { errorHandler } from './middlewares/error.middleware.js';

// Route imports
import userRouter from './routes/user.routes.js';
import postRouter from './routes/post.routes.js';
import followRouter from './routes/follow.routes.js';
import exploreRouter from './routes/explore.routes.js';
import searchRouter from './routes/search.routes.js';
import notificationRouter from './routes/notification.routes.js';
import messageRouter from './routes/message.routes.js';
import momentRouter from './routes/moment.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '../public');

const app = express();

const corsOrigin = process.env.CORS_ORIGIN?.trim();
app.use(
  cors({
    origin: !corsOrigin || corsOrigin === '*' ? true : corsOrigin.split(','),
    credentials: true,
  })
);

app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));
app.use(express.static(PUBLIC_DIR));
app.use(cookieParser());

// Health check endpoint
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'Zeno-api', timestamp: new Date() });
});

// Primary API Routes
app.use('/api/v1/users', userRouter);
app.use('/api/v1/posts', postRouter);
app.use('/api/v1/follows', followRouter);
app.use('/api/v1/explore', exploreRouter);
app.use('/api/v1/search', searchRouter);
app.use('/api/v1/notifications', notificationRouter);
app.use('/api/v1/messages', messageRouter);
app.use('/api/v1/moments', momentRouter);

// Global Error Handler
app.use(errorHandler);

export { app };
