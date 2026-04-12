# ✈ TRAVELLOG

**TravelLog** is a modern, responsive web application for passionate travelers to meticulously document their journeys, share experiences with a community, and visualize their travel history through beautiful, interactive features.

The application boasts a premium dark-themed UI featuring modern glassmorphism aesthetics, fluid hover micro-animations, and dynamic visual widgets.

## ✨ Key Features

- **Supabase Authentication**: Secure user login/signup flow with dynamic UI updates. Users get automatically generated gradient avatars based on their names.
- **Interactive Travel Mind Map**: A forced-directed visual graph connecting your travel locations chronologically, turning your journal entries into a beautiful web of memories.
- **GitHub-Style Heatmap Calendar**: See how frequently you travel and journal with a customized activity heatmap for your dashboard.
- **Dynamic User Dashboard**: Tracks key travel stats including total journals documented and unique cities visited globally.
- **Profile Management**: Customize and edit profile details via a sleek glassmorphic modal system.
- **Modern UI/UX**: Built entirely without heavy frontend frameworks—relying on pure, highly-optimized Vanilla CSS and JavaScript for a responsive, fast, and stunning frontend experience.

## 🛠️ Tech Stack

### Frontend

- **HTML5 & CSS3**: Custom modern styling, CSS variables, flex/grid layouts, and glassmorphism components. No Tailwind or Bootstrap—pure custom CSS for maximum design control.
- **Vanilla JavaScript**: Pure JS for DOM manipulation, dynamic page routing (Dashboard vs. Public pages), and state mapping across the app.
- **Supabase JS Client**: For fast and secure client-side authentication.

### Backend

- **Node.js & Express**: A lightweight backend web framework to handle RESTful operations for journals, user profiles, and mapping.
- **MongoDB**: Used for persistent storage of journal data, locations, and application statistics.
- **Dotenv**: Environment variable management for managing backend secrets and database connection URIs.

## 🚀 How to Run Locally

### Prerequisites

- [Node.js](https://nodejs.org/en) installed on your machine.
- A running instance of **MongoDB** (Local or Atlas).
- A **Supabase** project configured for Authentication.

### 1. Start the Backend

Navigate to the backend directory, install the required packages, and run the server.

```bash
cd backend
npm install
# Make sure your .env file is properly configured with your MongoDB URI
node server.js
```

_The backend server should start successfully on `http://localhost:5000`._

### 2. Run the Frontend

The frontend consists of static files. You can serve them using any standard local web server. For example, using VS Code's **Live Server** extension, or using Node.js `serve` or Python's `http.server` in the `Frontend` folder.

```bash
cd Frontend
# If you have Python installed:
python -m http.server 8000
# Alternatively, use VS Code "Live Server" at port 5500
```

Open `http://localhost:8000` (or your respective port) in your browser.

## 🎨 Architecture & Styling Notes

- **`auth.js`**: Centrally handles all Supabase logic, dynamically swapping out Login buttons for user avatars, and controlling user navigation logic seamlessly.
- **`dashboard.css`**: Features complex CSS for the interactive GitHub-style calendar and mind map component using raw UI tokens.

## 📄 License

This project is for personal tracking and community sharing.
