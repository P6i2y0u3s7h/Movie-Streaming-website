<<<<<<< HEAD
# CineVault — Premium Netflix-Inspired Streaming Platform (Frontend)

CineVault is a pixel-perfect, premium OTT streaming platform designed with a stunning cinematic dark interface, custom animations, lazy-loaded components, and real movie/TV data.

## 🚀 Tech Stack

- **React 19 + TypeScript** for solid type-safety and modern React features.
- **Vite** for ultra-fast builds and hot reloading.
- **Tailwind CSS** with a curated dark color palette, glassmorphism UI, and custom typography (Inter & Outfit).
- **Framer Motion** for smooth transitions and hover-expanding movie cards.
- **React Router v6** for clean client-side routing.
- **Firebase Authentication & Firestore** for auth and data synchronization.
- **Axios** with TMDB API integration.
- **Swiper.js** for touch-friendly horizontal carousels.
- **React Player** for smooth YouTube trailer playback.
- **React Hot Toast** for beautiful micro-notifications.

---

## 🎨 Key Features

1. **Elegant Navigation**: Sticky transparent navbar that blurs/solidifies on scroll with responsive mobile toggle menu.
2. **Dynamic Hero Banner**: Auto-rotating slideshow of trending media, showcasing ratings, runtime, description, and genres.
3. **Card Expand Animations**: Movie cards scale up and reveal action buttons (Play, Add to List, Info) smoothly using Framer Motion.
4. **Infinite Scrolling**: Grid lists automatically fetch more content as you scroll down.
5. **Debounced Search**: Instantly searches movies, TV shows, or people as you type with tabs.
6. **Detailed Overviews**: View cast lists, runtime, revenue, trailers, recommendations, and similar content on a beautiful media page.
7. **Custom Player UI**: Immersive, full-screen player with seek progress, play/pause state saving, and volume controls.
8. **Watch Progress Integration**: Watches are tracked and synced to Firestore for "Continue Watching" and "Watch History" shelves.

---

## 📁 Folder Structure

```
src/
├── assets/           # Static assets (logos, fallback graphics)
├── components/       # Reusable components
│   ├── common/       # Skeletons, Modal, ProtectedRoute, BackToTop
│   ├── layout/       # Navbar, Footer
│   ├── cards/        # MovieCard
│   ├── hero/         # HeroBanner
│   ├── rows/         # MovieRow (carousels)
├── contexts/         # AuthContext, FavoritesContext
├── firebase/         # Config, Auth & Firestore modules
├── layouts/          # MainLayout, AuthLayout
├── pages/            # 16 complete page views
├── services/         # TMDB API Axios integration
├── types/            # TypeScript schemas & interfaces
├── utils/            # Time formatters, helpers, constants
```

---

## ⚙️ Environment Variables

Create a `.env` file in the root folder with the following configuration:

```env
VITE_TMDB_API_KEY=your_tmdb_api_key
VITE_TMDB_BASE_URL=https://api.themoviedb.org/3
VITE_TMDB_IMAGE_BASE=https://image.tmdb.org/t/p

VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

---

## 🛠️ Installation & Run

1. Clone or extract the project.
2. Run `npm install` to install all dependencies.
3. Add your TMDB and Firebase credentials to the `.env` file.
4. Run `npm run dev` to start the local development server.
5. Open your browser at `http://localhost:5173`.
=======
# Movie-Streaming-website
🚀 Premium Netflix-inspired streaming platform built with React 19, TypeScript, Tailwind CSS, Firebase Authentication, TMDB API, Framer Motion, and Swiper.js.
>>>>>>> f1401d377985eb0e8a77ee6a1f4ec924ee52879e
