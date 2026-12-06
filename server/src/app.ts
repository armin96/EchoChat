import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import mongoose from 'mongoose';
import cors from 'cors';
import { Server } from 'socket.io';
import { ENV } from './config/env.js';
import { createAuthRouter } from './routes/auth.js';
import { createChatRouter } from './routes/chat.js';
import { registerSocketHandlers } from './socket/handlers.js';
import { seedDemoData } from './seed.js';

export const app = express();
export const server = http.createServer(app);
export const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.use('/', createAuthRouter(io));
app.use('/', createChatRouter());

registerSocketHandlers(io);

const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

export async function connectDatabase(): Promise<void> {
  try {
    await mongoose.connect(ENV.MONGODB_URI, { serverSelectionTimeoutMS: 2500 });
    console.log('✅ Connected to Local MongoDB');
  } catch {
    console.warn('⚠️ Local MongoDB unavailable. Falling back to In-Memory MongoDB...');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    console.log('✅ Connected to In-Memory MongoDB');
  }
  await seedDemoData();
}
