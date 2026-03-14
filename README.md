# 🧠 MoodiFy: AI-Powered Mood Recognition & Recommendation System

MoodiFy is a sophisticated web application designed to enhance your emotional well-being using Artificial Intelligence. By analyzing your facial expressions in real-time, MoodiFy understands how you feel and curates a personalized selection of content to match or improve your mood.

---

## ✨ Key Features

- **🎯 Real-Time Mood Detection**: Uses advanced computer vision to analyze facial expressions and identify emotions (Happy, Sad, Angry, Neutral, etc.).
- **🎵 Personalized Recommendations**: Curated content across four main categories:
  - **Music**: Songs to vibe with or uplift you.
  - **Books**: Literature that resonates with your current state.
  - **Videos**: Engaging visual content.
  - **Meditation**: Guided sessions and wellness content for mindfulness.
- **💎 Glassmorphic Design**: A premium, modern UI with vibrant colors, smooth gradients, and micro-animations.
- **🔐 Secure Authentication**: User profiles and authentication powered by Firebase.
- **🛡️ Privacy First**: Facial analysis is designed to be privacy-conscious and secure.

---

## 🛠️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Authentication**: [Firebase Auth](https://firebase.google.com/products/auth)
- **Icons**: [Lucide React](https://lucide.dev/)
- **ML**: TensorFlow.js (for face detection and emotion recognition)

---

## 🚀 Getting Started

### Prerequisites

- Node.js (Latest LTS recommended)
- npm, yarn, or pnpm

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/HasaraR/MoodiFy.git
   cd MoodiFy
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up Environment Variables**:
   Create a `.env.local` file in the root directory and add your Firebase and API keys:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   # Add other required API keys here
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

---

## 🎨 Design Principles

MoodiFy follows a **Premium Glassmorphic** design language:
- **Depth**: Translucent layers with backdrop blurs.
- **Vibrancy**: Curated HSL color palettes (Indigo, Purple, Pink).
- **Motion**: Subtle floating animations and entrance transitions.
- **Standardized Layouts**: Consistent fixed backgrounds and scaled content areas across all pages.

---

## 📜 License

This project is licensed under the MIT License - see the LICENSE file for details.
