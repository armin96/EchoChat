import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { server } from '../src/app.js';
import { seedDemoData } from '../src/seed.js';

let mongod: MongoMemoryServer;
let baseUrl = '';

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedDemoData();
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
  await mongoose.disconnect();
  await mongod.stop();
});

test('GET /health returns ok', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const data = (await res.json()) as { status: string; service: string };
  assert.equal(data.status, 'ok');
  assert.equal(data.service, 'echochat');
});

test('POST /login works with seeded demo account armin / 123', async () => {
  const res = await fetch(`${baseUrl}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'armin', password: '123' }),
  });
  assert.equal(res.status, 200);
  const data = (await res.json()) as { token: string; user: { _id: string; username: string } };
  assert.ok(data.token);
  assert.equal(data.user.username, 'armin');

  // Protected route requires token
  const unauth = await fetch(`${baseUrl}/my-chats/${data.user._id}`);
  assert.equal(unauth.status, 401);

  const chatsRes = await fetch(`${baseUrl}/my-chats/${data.user._id}`, {
    headers: { Authorization: `Bearer ${data.token}` },
  });
  assert.equal(chatsRes.status, 200);
  const contacts = (await chatsRes.json()) as { username: string }[];
  assert.ok(contacts.length >= 4);
});

test('POST /register creates a new user and rejects duplicates', async () => {
  const regRes = await fetch(`${baseUrl}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'berlin_dev', password: 'secret', displayName: 'Berlin Dev' }),
  });
  assert.equal(regRes.status, 201);

  const dupRes = await fetch(`${baseUrl}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'berlin_dev', password: 'secret' }),
  });
  assert.equal(dupRes.status, 400);
});
