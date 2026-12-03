import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import destinationsRouter from './routes/destinations.js';
import provincesRouter from './routes/provinces.js';
import { seedIfEmpty } from './seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...(process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean)
    : []),
];

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(compression());
const isLocalDevOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(origin);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (e.g., server-to-server, curl, health checks)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Allow local/LAN dev origins when not in production
      if (process.env.NODE_ENV !== 'production' && isLocalDevOrigin(origin)) {
        return callback(null, true);
      }
      // Allow Vercel preview deployments if CLIENT_URL is a vercel.app domain
      if (
        process.env.CLIENT_URL &&
        origin.endsWith('.vercel.app') &&
        process.env.CLIENT_URL.includes('.vercel.app')
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin không được phép bởi CORS: ${origin}`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-admin-pin'],
  })
);

app.use(express.json({ limit: '5mb' }));
app.use('/images', express.static(path.resolve(__dirname, '../client/public/images')));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'mongodb' : 'memory-fallback',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/provinces', provincesRouter);
app.use('/api/destinations', destinationsRouter);

// Global error handler
app.use((err, _req, res, _next) => {
  if (err?.name === 'MulterError') {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Tệp ảnh vượt quá giới hạn tối đa 15MB.'
        : `Lỗi tải ảnh lên: ${err.message}`;
    return res.status(400).json({ error: msg });
  }
  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: 'Dữ liệu không hợp lệ.', details });
  }
  const status = err.status || 500;
  return res.status(status).json({
    error: err.message || 'Đã xảy ra lỗi hệ thống trên máy chủ.',
  });
});

async function startServer() {
  const mongoUri = process.env.MONGODB_URI;

  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 8000,
      });
      console.log('[Server] Đã kết nối MongoDB Atlas.');
      await seedIfEmpty();
    } catch (err) {
      console.error('[Server] Không thể kết nối MongoDB, chuyển sang chế độ dữ liệu bộ nhớ tạm:', err.message);
    }
  } else {
    console.warn('[Server] Chưa cấu hình MONGODB_URI. Đang chạy với dữ liệu mẫu trong bộ nhớ cục bộ.');
  }

  app.listen(PORT, () => {
    console.log(`[Server] API sẵn sàng tại http://localhost:${PORT}`);
  });
}

startServer();
