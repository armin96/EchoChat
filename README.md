# EchoChat — Real-Time Messaging & WebRTC Communication Platform

A modular, full-stack real-time chat and video-calling application built with **React 19, TypeScript, Tailwind CSS, Socket.io, Agora WebRTC, Node.js, Express, MongoDB (Mongoose), Docker, and Automated Integration Tests**.

## Architecture & Engineering Highlights

- **Modular Backend (`server/src/`)**: Clean separation of concerns across `config/`, `models/` (`User`, `Message`), `middleware/auth.ts` (JWT), `routes/` (`auth`, `chat`), `socket/handlers.ts` (Socket.io events), and `seed.ts`.
- **Real-Time Messaging & Presence**: Sub-50ms 1:1 messaging, typing indicators, online/last-seen presence, reply-to threading, emoji reactions, message editing, and deletion for everyone.
- **Audio & Video Calling**: Integrated Agora WebRTC signaling over Socket.io (including an interactive `Echo AI Bot` test responder).
- **Automated Testing & CI/CD**: Integration test suite using `node:test` + `mongodb-memory-server`, GitHub Actions CI, and multi-stage `Dockerfile` + `docker-compose.yml`.

## Quick Start (Local)

```bash
# Install dependencies
npm --prefix server install
npm --prefix client install

# Run API integration tests
npm test

# Build client & server
npm run build

# Start development servers
npm run dev:server
npm run dev:client
```

## Run with Docker

```bash
docker compose up --build
```

## Demo Credentials

- **Lead User:** `armin` / `123`
- **Team Contacts:** `lukas` / `123`, `lena` / `123`, `sofia` / `123`, `markus` / `123`, `echo` / `123`
