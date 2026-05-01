# 🧠 MoodiFy: AI-Powered Mood Recognition & Recommendation System

MoodiFy is a sophisticated web application designed to enhance your emotional well-being using Artificial Intelligence. By analyzing your facial expressions in real-time, MoodiFy understands how you feel and curates a personalized selection of content to match or improve your mood.

---

## ✨ Key Features

- **🎯 Real-Time Mood Detection**: Uses advanced computer vision (Python + TensorFlow) to analyze facial expressions and identify emotions (Happy, Sad, Angry, Neutral, etc.) with high accuracy.
- **🎵 Personalized Recommendations**: Curated content across multiple categories, powered by the **Google Gemini API**:
  - **Music**: Songs to vibe with or uplift you (via Spotify & YouTube).
  - **Books**: Literature that resonates with your current state (via Google Books).
  - **Videos**: Engaging visual content (via YouTube).
  - **Meditation**: Guided sessions and wellness content for mindfulness.
- **🤖 Intelligent AI Chatbot**: A personalized companion powered by Gemini to help you navigate your feelings, provide support, and offer mindfulness tips.
- **📈 Mood History & Analytics**: Visualize your emotional journey over time with interactive charts powered by **Recharts** and data persisted in **Firestore**.
- **💎 Glassmorphic Design**: A premium, modern UI with vibrant colors, smooth gradients, and micro-animations for a first-class user experience.
- **🔐 Secure Authentication**: User profiles and authentication powered by **Firebase Auth**, ensuring your data is safe and private.
- **🛡️ Privacy First**: Facial analysis is performed securely, focusing only on emotion detection without storing personal images.

---

## 🛠️ Tech Stack

- **Frontend Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/)
- **Authentication & Database**: [Firebase](https://firebase.google.com/) (Auth & Firestore)
- **AI Ecosystem**:
  - [Google Gemini API](https://ai.google.dev/) (Recommendations & Intelligent Chat)
  - [TensorFlow & Keras](https://www.tensorflow.org/) (Custom trained model for emotion recognition)
  - [OpenCV](https://opencv.org/) (Image preprocessing)
- **Data Visualization**: [Recharts](https://recharts.org/)
- **Icons**: [Lucide React](https://lucide.dev/)

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v18.0.0 or higher
- **Python**: v3.10 or higher (for the emotion detection backend)
- **Package Manager**: npm, yarn, or pnpm

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/HasaraR/MoodiFy.git
   cd MoodiFy
   ```

2. **Install Node.js dependencies**:
   ```bash
   npm install
   ```

3. **Set up the Python Environment**:
   The emotion detection engine requires a Python environment.
   ```bash
   cd python_model
   python -m venv venv
   # Activate environment (Windows)
   .\venv\Scripts\activate
   # Activate environment (macOS/Linux)
   source venv/bin/activate
   # Install requirements
   pip install numpy tensorflow opencv-python
   cd ..
   ```

4. **Environment Variables**:
   Create a `.env.local` file in the root directory. You can use `.env.example` as a template:
   ```env
   # Firebase
   NEXT_PUBLIC_FIREBASE_API_KEY=...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=...

   # AI Keys
   GEMINI_API_KEY=your_google_gemini_key

   # External Content APIs
   SPOTIFY_CLIENT_ID=...
   SPOTIFY_CLIENT_SECRET=...
   NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY=...
   NEXT_PUBLIC_YOUTUBE_API_KEY=...

   # Performance/Logging (Optional)
   TF_ENABLE_ONEDNN_OPTS=0
   ```

5. **Run the development server**:
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

---

## 🎨 Design Principles

MoodiFy follows a **Premium Glassmorphic** design language:
- **Glassmorphism**: Translucent layers with sophisticated backdrop blurs.
- **Dynamic Palettes**: Curated HSL color schemes that adapt to the user's detected mood.
- **Fluid Motion**: Subtle micro-animations and transitions using CSS and Framer Motion.
- **Responsiveness**: A mobile-first approach ensuring a premium experience on all devices.

---

## 📜 License

This project is licensed under the MIT License - see the LICENSE file for details.

