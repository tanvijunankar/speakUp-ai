# 🎙️ SpeakUp AI

**SpeakUp AI** is an AI-powered communication training platform designed to help students, job seekers, and professionals improve their speaking skills and prepare for interviews through intelligent speech analysis and AI-driven evaluation.

The platform combines **speech-to-text processing, AI-based feedback, and interactive interview simulations** to help users identify their communication strengths, understand their weaknesses, and improve their interview performance.

---

## 🚀 Features

### 🎤 Speaking Practice Module

- Practice speaking on randomly generated topics.
- Choose from different speaking durations.
- Convert speech to text using speech-to-text technology.
- Analyze communication patterns, including:
  - Speaking pace (Words Per Minute)
  - Filler word usage
  - Fluency
  - Speech delivery

### 💼 Interview Simulation

- Practice HR and behavioral interview rounds.
- Answer structured, role-based interview questions.
- Simulate interviews for multiple professional roles.
- Record and evaluate individual responses.
- Skip questions when needed, with skipped questions reflected in the final feedback.

### 📄 Resume-Based Interview

- Upload your resume to generate relevant interview questions.
- Practice questions based on your skills, experience, and projects.
- Simulate personalized interviews based on your resume.

### 🤖 AI-Powered Evaluation

Uses **Google Gemini API** to generate AI-powered feedback and evaluate responses based on:

- Answer quality and relevance
- Communication effectiveness
- Content structure
- Fluency and confidence
- Areas requiring improvement

### 📊 Performance Insights & PDF Reports

- Get detailed feedback after each practice or interview session.
- View overall performance scores.
- Analyze question-wise feedback.
- Review speech analytics and skipped questions.
- Identify strengths and areas for improvement.
- Generate and download professional PDF interview reports.

---

## 🛠️ Tech Stack

### Backend
- Python
- Flask

### Frontend
- HTML
- CSS
- JavaScript

### Speech Processing
- Whisper
- SpeechRecognition
- Python Speech Processing Libraries

### AI & Natural Language Processing
- Google Gemini API
- Natural Language Processing (NLP)
- Text Analysis

### Speech Analytics
- Word Count Analysis
- Words Per Minute (WPM)
- Filler Word Detection

### Additional Tools & Libraries
- Pytesseract
- OpenCV
- NumPy
- Git & GitHub

---

## 🏗️ System Architecture

```text
              User Input
                  |
          -------------------
          |                 |
      Speech Input      Resume Upload
          |                 |
          ▼                 ▼
    Speech-to-Text    Resume Processing
          |                 |
          ▼                 ▼
     Text Analysis    Question Generation
          |                 |
          ---------+---------
                   |
                   ▼
            AI Evaluation
            (Gemini API)
                   |
                   ▼
           Performance Analysis
                   |
                   ▼
             PDF Report
```

---

## 📂 Project Structure

```text
speakUp-ai/
│
├── backend/
│   ├── app.py
│   ├── analysis.py
│   ├── gemini_helper.py
│   ├── speech.py
│   ├── config.py
│   ├── requirements.txt
│   ├── .env.example
│   └── uploads/
│
├── frontend/
│   ├── interview.html
│   ├── interview.js
│   ├── practice.html
│   ├── recorder.js
│   └── topics.js
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have the following installed:

- Python 3.9 or above
- Git
- Google Gemini API Key

### 1. Clone the Repository

```bash
git clone https://github.com/tanvijunankar/speakUp-ai.git
```

### 2. Navigate to the Backend Directory

```bash
cd speakUp-ai/backend
```

### 3. Create a Virtual Environment

```bash
python -m venv venv
```

### 4. Activate the Virtual Environment

**Windows:**

```bash
venv\Scripts\activate
```

**Linux / macOS:**

```bash
source venv/bin/activate
```

### 5. Install Dependencies

```bash
pip install -r requirements.txt
```

### 6. Configure Gemini API Key

SpeakUp AI uses the Google Gemini API to generate AI-powered feedback and interview evaluations.

Each developer must configure their own Gemini API key.

**Step 1:** Generate your API key from [Google AI Studio](https://aistudio.google.com/apikey).

**Step 2:** Create a `.env` file inside the `backend` directory.

**Step 3:** Add the following configuration:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
```

Replace `your_actual_gemini_api_key` with your own API key.

**Note:**
- Never share your API key publicly.
- Do not upload your `.env` file to GitHub.
- The repository includes `.env.example` as a configuration template.
- Each developer must use their own API key.

### 7. Run the Application

From the backend directory, execute:

```bash
python app.py
```

Open the frontend using the local server or setup configured in the project.

---

## 🔮 Future Improvements

- Real-time feedback during speech delivery.
- Advanced semantic analysis and scoring.
- User authentication and profile management.
- Database integration for storing interview history and performance reports.
- Progress tracking dashboard.
- Historical performance analytics.
- Personalized learning recommendations.
- Cloud deployment for broader accessibility.

---
