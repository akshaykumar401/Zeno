<div align="center">
  <img src="frontend/public/zeno-logo.png" alt="Zeno Logo" width="88" height="88" />
  <h1>Zeno</h1>
  <p><strong>A modern full-stack social platform built with a dark obsidian aesthetic, real creator graphs, rich-text posts, polls, 24-hour moments, and direct messaging.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Redux_Toolkit-2-764ABC?style=flat-square&logo=redux&logoColor=white" alt="Redux Toolkit" />
    <img src="https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Auth-Clerk-6C47FF?style=flat-square&logo=clerk&logoColor=white" alt="Clerk" />
    <img src="https://img.shields.io/badge/Media-Cloudinary-3448C5?style=flat-square&logo=cloudinary&logoColor=white" alt="Cloudinary" />
  </p>

  <p>
    <a href="#-features">Features</a> •
    <a href="#-architecture">Architecture</a> •
    <a href="#-getting-started">Getting Started</a> •
    <a href="#-api-reference">API Reference</a> •
    <a href="#-deployment">Deployment</a>
  </p>
</div>

---

## ✨ Features

- **Authentication & User Sync**: Seamless sign-in and sign-up powered by **Clerk** on the frontend and verified via `@clerk/backend` middleware on the backend, with automatic user syncing to MongoDB.
- **Obsidian Social Feed**: Browse `For You`, `Following`, and `Communities` feeds with likes, reposts, bookmarks, comments, and live poll voting.
- **Rich-Text Post Composer**: Create posts using a **Tiptap** rich-text editor with media uploads (Cloudinary + Multer), polls, tags, and audience settings (`Everyone`, `Followers`, `Mentioned`).
- **24-Hour Moments (Stories)**: Post image/video moments with captions and live badges, view active stories, and track viewers. Automatically cleaned up by a MongoDB **24-hour TTL index** on `expiresAt`.
- **Dynamic Explore & Discovery**:
  - Real hashtag/topic trending aggregation from MongoDB posts.
  - Featured creators with real-time follow status.
  - Category-filtered Explore feed (`All`, `Trending`, `Design & UX`, `AI Swarms`, `Spatial Web`, `Hardware`, `Audio Labs`).
  - Hot Discussions spotlight featuring top engaging posts and interactive polls.
  - Live Zeno Spaces rooms.
- **Global Search**: Search across users, posts, and hashtags via `/api/v1/search`.
- **Direct Messaging**: Start conversations strictly with real users you follow, view message threads, and send messages backed by MongoDB (`Conversation` & `Message` models).
- **Notifications**: Fetch activity notifications and mark individual items or all notifications as read.
- **Creator Profiles**: View and edit your profile (`fullName`, `username`, `bio`, `avatar`), browse public profiles, and manage followers/following.

---

## 🛠 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), Redux Toolkit 2, React Router 7, Tiptap 3, Clerk (`@clerk/react`) |
| **Backend** | Node.js (ES Modules), Express 5, Mongoose 9, `@clerk/backend`, Multer 2, Cloudinary, `cors`, `cookie-parser`, `dotenv` |
| **Database** | MongoDB (database name: `Zeno`) |
| **Deployment** | Vercel (Frontend + `/api` reverse-proxy rewrite), Render (Backend API) |

---

## 🏗 Architecture

```mermaid
flowchart LR
  User["Browser (React 19 SPA)"] --> Vercel["Vercel Hosting"]
  Vercel -->|"/api/:path* rewrite"| API["Express 5 API (Render)"]
  API --> Clerk["Clerk Auth Verification"]
  API --> DB[("MongoDB (Zeno)")]
  API --> Cloud["Cloudinary Media Storage"]
```

In development, Vite proxies `/api` requests directly to the backend target configured in `frontend/vite.config.js`. In production, `frontend/vercel.json` rewrites `/api/:path*` to `https://zeno-backend-2vx3.onrender.com/api/:path*` so requests remain same-origin (avoiding browser CORS issues) and forwards all non-asset routes to `/index.html` for SPA routing.

---

## 📁 Project Structure

```text
Zeno/
├── backend/
│   ├── src/
│   │   ├── app.js                    # Express app, CORS, middleware & route mounts
│   │   ├── index.js                  # Entry point: loads .env, connects DB & starts server
│   │   ├── constants.js              # DB_NAME ("Zeno")
│   │   ├── db/
│   │   │   └── index.js              # MongoDB connection setup
│   │   ├── controllers/              # Route handlers (8 modules)
│   │   │   ├── explore.controller.js
│   │   │   ├── follow.controller.js
│   │   │   ├── message.controller.js
│   │   │   ├── moment.controller.js
│   │   │   ├── notification.controller.js
│   │   │   ├── post.controller.js
│   │   │   ├── search.controller.js
│   │   │   └── user.controller.js
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.js    # verifyClerkAuth & optionalClerkAuth
│   │   │   ├── error.middleware.js   # Global error handler
│   │   │   └── multer.middleware.js  # Multipart media upload handling
│   │   ├── models/                   # Mongoose schemas (8 models)
│   │   │   ├── comment.model.js
│   │   │   ├── conversation.model.js
│   │   │   ├── follow.model.js
│   │   │   ├── message.model.js
│   │   │   ├── moment.model.js       # Includes 24h TTL index
│   │   │   ├── notification.model.js
│   │   │   ├── post.model.js
│   │   │   └── user.model.js
│   │   ├── routes/                   # Express routers mounted under /api/v1/*
│   │   └── utils/
│   │       ├── ApiError.js
│   │       ├── ApiResponse.js
│   │       ├── asyncHandler.js
│   │       └── cloudinary.js
│   ├── .env.sample
│   └── package.json
├── frontend/
│   ├── public/
│   │   ├── ICON.png
│   │   └── zeno-logo.png
│   ├── src/
│   │   ├── components/
│   │   │   ├── editor/TiptapEditor.jsx
│   │   │   ├── sections/             # Header, Sidebar, Footer
│   │   │   └── ui/Icons.jsx
│   │   ├── features/                 # Redux Toolkit slices (6 modules)
│   │   │   ├── explore/exploreSlice.js
│   │   │   ├── message/messageSlice.js
│   │   │   ├── notification/notificationSlice.js
│   │   │   ├── post/postSlice.js
│   │   │   ├── search/searchSlice.js
│   │   │   └── user/userSlice.js
│   │   ├── hooks/
│   │   │   └── CustomLoginHook.jsx
│   │   ├── pages/
│   │   │   ├── App/                  # Home, Explore, Search, Notification, Message, Profile, CreatePost
│   │   │   └── Auth/                 # AuthController, Login, SignUp
│   │   ├── store/
│   │   │   └── index.js              # Redux store configuration
│   │   ├── styles/
│   │   │   └── index.css
│   │   ├── App.jsx
│   │   └── main.jsx                  # Router, Redux Provider & ClerkProvider
│   ├── .env.sample
│   ├── vercel.json                   # API proxy & SPA fallback rewrites
│   ├── vite.config.js
│   └── package.json
└── Readme.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+ (recommended v20+)
- **npm**
- **MongoDB** (local instance or MongoDB Atlas)
- **Clerk** account (Publishable Key & Secret Key)
- **Cloudinary** account (for media uploads)

### 1. Clone the repository

```bash
git clone https://github.com/akshaykumar401/Zeno.git
cd Zeno
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in `backend/` (based on `backend/.env.sample`):

```env
PORT=8000
CORS_ORIGIN=*
MONGODB_URL="mongodb://localhost:27017"

ACCESS_TOKEN_SECRET=your_access_token_secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=your_refresh_token_secret
REFRESH_TOKEN_EXPIRY=30d

CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

MAIL_SERVICE_URL=
```

Start the backend development server:

```bash
npm run dev
```

The API will run at `http://localhost:8000` (health check: `GET /api/v1/health`).

### 3. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
```

Create a `.env` file in `frontend/` (based on `frontend/.env.sample`):

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
# Optional: leave empty to use the Vite/Vercel /api proxy
VITE_API_BASE_URL=
```

> **Note:** `frontend/vite.config.js` currently proxies `/api` to `https://zeno-backend-2vx3.onrender.com`. To point local development at your local backend instead, change `target` in `frontend/vite.config.js` to `http://localhost:8000` (or set `VITE_API_BASE_URL=http://localhost:8000` in `frontend/.env`).

Start the frontend development server:

```bash
npm run dev
```

---

## 📡 API Reference

All routes are prefixed with `/api/v1`.

**Auth legend:** `Public` = no token required • `Optional` = uses Clerk Bearer token if provided • `Protected` = requires `Authorization: Bearer <clerk_token>`

### Health
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | API health check |

### Users (`/users`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/users/signup` | Optional | Register/sync a new user |
| `POST` | `/users/signin` | Optional | Sign in and sync user |
| `GET` | `/users/profile` | Protected | Get authenticated user's profile |
| `PATCH` / `PUT` | `/users/profile` | Protected | Update authenticated user's profile |
| `GET` | `/users/profile/:username` | Public | Get public profile by username or ID |

### Posts (`/posts`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/posts` | Optional | Get feed posts (`tab`, `tag`, `page`) |
| `POST` | `/posts` | Protected | Create a post (supports `media` file upload) |
| `GET` | `/posts/:id` | Public | Get a single post by ID |
| `DELETE` | `/posts/:id` | Protected | Delete a post |
| `GET` | `/posts/user/:username` | Public | Get posts by a specific user |
| `POST` | `/posts/:id/like` | Protected | Toggle like on a post |
| `POST` | `/posts/:id/repost` | Protected | Toggle repost on a post |
| `POST` | `/posts/:id/bookmark` | Protected | Toggle bookmark on a post |
| `POST` | `/posts/:id/poll` | Protected | Vote on a post poll option |
| `GET` | `/posts/:id/comments` | Public | Get comments on a post |
| `POST` | `/posts/:id/comments` | Protected | Add a comment to a post |

### Follows (`/follows`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/follows/who-to-follow` | Optional | Get suggested real creators to follow |
| `GET` | `/follows/my/following` | Protected | Get accounts the logged-in user follows |
| `POST` | `/follows/:targetId` | Protected | Follow or unfollow a user |
| `GET` | `/follows/:targetId/followers` | Public | Get a user's followers |
| `GET` | `/follows/:targetId/following` | Public | Get accounts a user is following |

### Explore (`/explore`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/explore/trending` | Public | Aggregated trending hashtags from recent posts |
| `GET` | `/explore/creators` | Optional | Featured creators with live follow status |
| `GET` | `/explore/posts` | Optional | Explore posts filtered by `category` / `tag` |
| `GET` | `/explore/hot-discussions` | Optional | Spotlight top engaging post / active poll |
| `GET` | `/explore/spaces` | Public | Live Zeno spaces |
| `GET` | `/explore/moments` | Public | Explore moments endpoint |

### Moments (`/moments`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/moments` | Optional | Get active (non-expired) 24-hour moments |
| `POST` | `/moments` | Protected | Create a new moment (`media` upload or URL) |
| `GET` | `/moments/author/:authorId` | Public | Get moments by author |
| `POST` | `/moments/:id/view` | Protected | Record a moment view |
| `DELETE` | `/moments/:id` | Protected | Delete a moment |

### Messages (`/messages`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/messages/conversations` | Protected | Get authenticated user's conversations |
| `GET` | `/messages/:conversationId` | Protected | Get messages in a conversation (marks read) |
| `POST` | `/messages` | Protected | Send a message (`conversationId` or `recipientId`) |

### Notifications (`/notifications`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/notifications` | Protected | Get authenticated user's notifications |
| `PATCH` | `/notifications/read-all` | Protected | Mark all notifications as read |
| `PATCH` | `/notifications/:id/read` | Protected | Mark a single notification as read |

### Search (`/search`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/search` | Public | Search across posts, users, and topics |

---

## 🗄 Data Models

- **User**: Clerk identity (`clerkId`), profile details, avatar, bio, verification badge, follower/following counts.
- **Post**: Author ref, content, rich-text HTML, media array, tags, audience, embedded poll (`options` with voter refs), audio wave metadata, likes, reposts, bookmarks, comments & view counts, pin flag.
- **Comment**: Linked post, author, text content.
- **Follow**: Directed relationship (`follower` → `following`).
- **Moment**: Author, image/video URL, caption, live flag, viewers, and `expiresAt` with a MongoDB TTL index (`expires: 0`) for automatic 24-hour cleanup.
- **Conversation & Message**: Participant arrays, last message preview, read tracking, and message sender/text/media.
- **Notification**: Recipient, actor, notification type, target reference, and read state.

---

## ☁️ Deployment

### Frontend (Vercel)
1. Set the Vercel project **Root Directory** to `frontend`.
2. Add Environment Variable: `VITE_CLERK_PUBLISHABLE_KEY`.
3. Keep `VITE_API_BASE_URL` **unset/empty** so requests use the same-origin proxy in `frontend/vercel.json`:
   ```json
   {
     "rewrites": [
       {
         "source": "/api/:path*",
         "destination": "https://zeno-backend-2vx3.onrender.com/api/:path*"
       },
       {
         "source": "/((?!api/|assets/).*)",
         "destination": "/index.html"
       }
     ]
   }
   ```
   *(If you host the backend at a different URL, update the `destination` host accordingly.)*
4. Add your Vercel production domain to your **Clerk** dashboard allowed origins / redirect URLs.

### Backend (Render)
1. Set the Render service **Root Directory** to `backend`.
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Configure all environment variables from `backend/.env.sample` (set `CORS_ORIGIN` to your Vercel URL or `*`).

---

## 📜 Available Scripts

### Backend (`backend/`)
| Command | Description |
| :--- | :--- |
| `npm run dev` | Start server with Nodemon auto-reload |
| `npm start` | Start production server (`node src/index.js`) |

### Frontend (`frontend/`)
| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the frontend |

---

## 👤 Author

**Akshay Kumar** — [@akshaykumar401](https://github.com/akshaykumar401)

---

## 📄 License

Backend package metadata specifies the **ISC** license.
