# 📱 EchoChat — Full-Stack Real-Time Messaging & WebRTC Platform

![EchoChat Banner](https://github.com/user-attachments/assets/8494d55f-6ad6-4c10-89c6-0bd674f1aec9)

<p align="center">
  <strong>A modern, modular real-time messaging and WebRTC video calling platform built with React 19, TypeScript, Tailwind CSS, Socket.io, Agora SDK, Node.js, MongoDB, Docker, and Automated Integration Tests.</strong>
</p>

---

<div align="center">

### 🌐 [Click Here to Open Live Demo (echo-chat-navy.vercel.app)](https://echo-chat-navy.vercel.app/)

[![Live Demo](https://img.shields.io/badge/🚀_LAUNCH_LIVE_DEMO-echo--chat--navy.vercel.app-4f46e5?style=for-the-badge&logo=vercel&logoColor=white)](https://echo-chat-navy.vercel.app/)
[![Backend Status](https://img.shields.io/badge/Backend_API-Online_(Render)-339933?style=for-the-badge&logo=render&logoColor=white)](https://echochat-1-pa5a.onrender.com/)

#### ⚡ Instant Test Accounts (Pre-filled for Recruiters):
| Account | Username | Password | Details |
|---|---|---|---|
| **Lead User** | `armin` | `123` | Pre-seeded with team chats, groups & call history |
| **Team Contacts** | `lukas` / `lena` / `sofia` / `markus` | `123` | Active team contacts for 1:1 & group messaging |
| **Echo Bot** | `echo` | `123` | AI Testing Companion (Great for dual-browser live calls) |

> 💡 *Tip: Open a regular browser tab with **`armin`** and an Incognito tab with **`echo`** to test **real-time chat and live WebRTC video calling** between two active sessions!*

</div>

---

<p align="center">
  <img src="https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-7.2-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.1-38B2AC?logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Framer_Motion-Animations-0055FF?logo=framer&logoColor=white" alt="Framer Motion" />
  <img src="https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-4.18-000000?logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Socket.io-4.6-010101?logo=socket.io&logoColor=white" alt="Socket.io" />
  <img src="https://img.shields.io/badge/WebRTC-Agora_RTC-099CEC?logo=webrtc&logoColor=white" alt="Agora WebRTC" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/Security-bcrypt_%2B_JWT-critical" alt="Security" />
</p>

---

## 🚀 Key Features

### 1. 🧭 Full Workspace Navigation & Indigo & Slate UI
- **Left Vertical Navigation Rail**: Dedicated tabs for **All**, **Unread** (with live badge counts), **Groups**, **Saved Messages**, and **Call History**.
- **Original Indigo & Slate Design**: Custom Day/Night themes (`#4f46e5`), smooth **Framer Motion** micro-interactions, and customizable chat wallpapers & font sizes.

### 2. 💬 Real-Time 1:1, Group Chats & Saved Messages
- **Group Channels**: Create new groups (`+ New Group`), manage members, and chat in real time (`Berlin Engineering`, `Product & Design` pre-seeded).
- **Saved Messages**: Personal cloud notes & bookmarked messages synced to your account.
- **Rich Message Actions**: Reply-to threading, **Message Forwarding** across 1:1/groups/saved, emoji reactions, pinning, editing, and deletion for everyone.

### 3. 📹 Live Video & Audio Calls + Call History
- **WebRTC Integration**: High-definition, low-latency audio/video calling powered by **Agora RTC SDK**.
- **Call History Log**: Persistent audio/video call logs with one-click redial.
- **Interactive Echo Bot**: Automated responder for testing calls and messages solo.

### 4. 🔒 Modular Backend, Security & CI/CD
- **Clean Architecture (`server/src/`)**: Modular separation across `config/`, `models/` (`User`, `Message`, `Group`, `CallLog`), `middleware/auth.ts` (JWT), `routes/` (`auth`, `chat`), `socket/handlers.ts`, and `seed.ts`.
- **Bcrypt + JWT**: Salted password hashing and stateless Bearer token authentication.
- **Automated Integration Tests & Docker**: `node:test` + `mongodb-memory-server` test suite, GitHub Actions CI, and multi-stage `Dockerfile` + `docker-compose.yml`.

---

## 🛠 Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide Icons, Emoji Picker |
| **Backend** | Node.js, Express.js, TypeScript, Socket.io |
| **Real-Time & Calls** | WebSockets (Socket.io), WebRTC (Agora RTC SDK) |
| **Database** | MongoDB Atlas / Local MongoDB / Zero-Config `mongodb-memory-server` Fallback |
| **Auth & DevOps** | JWT (`jsonwebtoken`), Bcrypt (`bcryptjs`), Docker, GitHub Actions |

---

## ⚙️ Quick Start (Local)

```bash
# 1. Clone the repository
git clone https://github.com/armin96/EchoChat.git
cd EchoChat

# 2. Install dependencies
npm --prefix server install
npm --prefix client install

# 3. Run API integration tests
npm test

# 4. Build client & server
npm run build

# 5. Start development servers
npm run dev:server
npm run dev:client
```

Visit **`http://localhost:5173`** in your browser.

### Run with Docker

```bash
docker compose up --build
```

---

## 🔧 Environment Variables (Optional)

You can customize server settings by creating a `server/.env` file (see `.env.example` / `server/.env.example`):

```env
PORT=3000
JWT_SECRET=your_super_secret_jwt_key_here
MONGODB_URI=mongodb://127.0.0.1:27017/echochat
```

---

## 📡 REST API Documentation

| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `GET` | `/health` | No | Service health check |
| `POST` | `/register` | No | Register a new user and receive JWT token |
| `POST` | `/login` | No | Authenticate user and receive JWT token |
| `GET` | `/my-chats/:userId` | **Yes (Bearer JWT)** | Fetch contacts, unread counts, and last messages |
| `GET` | `/messages/:userId/:otherId` | **Yes (Bearer JWT)** | Retrieve 1:1 or Saved Messages history |
| `GET` | `/groups/:userId` | **Yes (Bearer JWT)** | Fetch user's group chats |
| `POST` | `/groups` | **Yes (Bearer JWT)** | Create a new group chat |
| `GET` | `/group-messages/:groupId` | **Yes (Bearer JWT)** | Retrieve group message history |
| `GET` | `/calls/:userId` | **Yes (Bearer JWT)** | Retrieve call history logs |
| `POST` | `/update-profile` | **Yes (Bearer JWT)** | Update profile avatar and display settings |
| `POST` | `/update-username` | **Yes (Bearer JWT)** | Change username with uniqueness check |

---

## 👥 Real-Time WebSocket Events

| Event | Direction | Description |
|---|---|---|
| `register_socket` | Client → Server | Registers active user socket session |
| `private_message` | Client → Server | Sends 1:1, Saved, or Forwarded message |
| `join_group` / `group_message` | Client → Server | Joins group room & broadcasts group messages |
| `receive_message` / `receive_group_message` | Server → Client | Delivers incoming 1:1 or group messages in real time |
| `typing` / `stop_typing` | Bidirectional | Live typing indicators |
| `react_message` / `pin_message` / `edit_message` / `delete_message` | Bidirectional | Message reactions, pins, edits, and deletions |
| `make_call` / `accept_call` / `end_call` | Bidirectional | WebRTC / Agora call signaling & CallLog persistence |

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
