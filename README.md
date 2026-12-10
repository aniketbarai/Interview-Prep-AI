# 🚀 IntervyoPrep

An AI-driven technical interview preparation web application designed to simulate structured interviews, generate role-specific challenges, and facilitate deep concept retention through AI-powered explanations. 

Unlike generic question banks, this platform focuses on **depth, personalization, and revision efficiency.**

---

## 📑 Table of Contents
- [Product Overview](#-product-overview)
- [Core Capabilities](#-core-capabilities)
- [Tech Stack](#-tech-stack)
- [Project Architecture](#-project-architecture)
- [Data Model](#-data-model)
- [Installation & Setup](#-installation--setup)
- [Design Philosophy](#-design-philosophy)
- [Future Roadmap](#-future-roadmap)

---

## 🌟 Product Overview
The platform enables users to generate personalized interview sessions based on their **Target Role**, **Experience Level**, and **Specific Focus Areas**. 

The system is built for **serious interview preparation**, moving away from passive reading toward active recall and structured learning.

---

## 🛠 Core Capabilities

* **Secure Identity:** JWT-based authentication for session isolation and private data access.
* **Adaptive Generation:** Utilizes the OpenRouter API (OpenAI-compatible) to eliminate generic questions, focusing on role-specific technical depth.
* **On-Demand Explanations:** Deep-dive into complex concepts to prevent shallow memorization.
* **Structured UI:** Accordion-based interface separating questions, answers, explanations, and personal notes.
* **Revision System:** A "Pin" mechanism for bookmarking high-value questions for fast access.
* **Persistent History:** All sessions stored in MongoDB, allowing users to pause and resume anytime.

---

## 💻 Tech Stack

- **Frontend:** React.js, Vite, Tailwind CSS, Context API
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (Mongoose)
- **AI Engine:** OpenAI / OpenRouter API
- **Security:** JWT (JSON Web Tokens), Bcrypt

---

## 🏗 Project Architecture

### **Frontend (`frontend/interview-prep-ai`)**
```
src/
├── components/
│   ├── Cards/            # Interview & question cards
│   ├── Input/            # Reusable inputs
│   ├── layouts/          # Page wrappers
│   ├── Loader/           # Loading states
│   └── Modal.jsx         # Global modal system
├── context/              # State management (Auth/Session)
├── pages/
│   ├── Auth/             # Login & Register
│   ├── Home/             # Dashboard
│   ├── InterviewPrep/    # Interview flow
│   ├── CareerAssistant/  # AI Career Assistant hub
│   └── LandingPage.jsx   # Auth, Dashboard, Prep Flow
└── utils/                # API helpers & interceptors
```

### **Backend (`backend`)**
```
backend/
├── controllers/          # Business logic & AI orchestration
├── middlewares/          # Auth guards & validation
├── models/               # Mongoose schemas
├── routes/               # API endpoints
├── services/             # Email & AI assistant services
└── utils/                # Prompt engineering & AI helpers
```

## 📊 Data Model

The system architecture is built around three core entities:

- **User**
  - Secure profile data
  - Authentication credentials
  - Ownership of interview sessions

- **Interview Session**
  - Role and experience level
  - Session metadata and timestamps
  - Collection of generated questions

- **Interview Question**
  - AI-generated question
  - AI-generated answer
  - Detailed AI explanation
  - User-written notes
  - Pinned status for revision

---

## 🧠 AI Integration Strategy

The application uses **Centralized Prompt Management** to ensure consistent, high-quality AI output and long-term maintainability.

- **Generation Prompt**
  - Adapts question complexity based on role and seniority

- **Answer Prompt**
  - Produces industry-aligned, technically accurate answers

- **Explanation Prompt**
  - Breaks concepts down into *how* and *why*
  - Designed for first-principles understanding

---

## ⚙️ Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository_url>
cd Interview-Prep-AI
```
### 2. Backend Setup

Create a `.env` file inside the `backend` directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection
JWT_SECRET=your_jwt_secret
OPENROUTER_API_KEY=your_openrouter_api_key
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_CLIENT_EMAIL=your_firebase_client_email
FIREBASE_PRIVATE_KEY=your_firebase_private_key
ADMIN_EMAIL=admin@example.com
# Optional — welcome/admin emails (Brevo):
BREVO_API_KEY=your_brevo_api_key
FRONTEND_URL=http://localhost:5173
```

Run the backend:
```bash
cd backend
npm install
npm run dev    # or: npm start
```
### 3. Frontend Setup

Create a `.env` file inside `frontend/interview-prep-ai`:

```env
# Optional — overrides the API base URL. Defaults:
#   local dev (localhost/127.0.0.1) -> http://localhost:5000
#   production                     -> https://interview-prep-ai-1-8pyn.onrender.com
VITE_API_BASE_URL=http://localhost:5000

# Firebase (Google login):
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
```

Run the frontend:
```bash
cd frontend/interview-prep-ai
npm install
npm run dev
```

---

## 🎨 Design Philosophy

Our design choices are guided by the goal of transforming passive browsing into active learning.

* **Interview-First Thinking:** Every feature mirrors the flow and technical pressure of a real-world interview, ensuring users are mentally prepared for the actual event.
* **Minimal UI Noise:** We use a clean, distraction-free interface to reduce cognitive load, allowing users to focus entirely on the technical content.
* **Revision Efficiency:** Features like "Pinning" and "Structured Notes" are specifically optimized for fast recall during last-minute preparation and long-term retention.
* **AI as an Assistant:** The AI is designed to guide, explain, and probe—it serves as a mentor that encourages deep understanding rather than a tool for copy-pasting answers.

---

## 👨‍💻 Author

**Developed by Aniket Barai**

* **GitHub:** [@Aniket Barai](https://github.com/aniketbarai)
* **LinkedIn:** [Aniket Barai](https://www.linkedin.com/in/aniketbarai)

---

*Made with ❤️*
