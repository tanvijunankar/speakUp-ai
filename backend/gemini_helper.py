from google import genai
import os
from dotenv import load_dotenv

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

MODEL = "gemini-2.5-flash"


# ---------- Fallback questions per role (9 each, Q1 is always fixed) ----------
FALLBACK_QUESTIONS = {
    "sde": [
        "Can you explain object-oriented programming with a real-life example?",
        "What is the difference between an array and a linked list?",
        "What is time complexity and why does it matter?",
        "Explain the difference between stack and queue.",
        "What is an API and where are they used?",
        "What is debugging and how do you usually debug code?",
        "What is Git and why is version control important?",
        "What are the main principles of clean code?",
        "Explain the difference between frontend and backend development.",
    ],
    "aiml": [
        "What is machine learning and where is it used in real life?",
        "Explain supervised and unsupervised learning with examples.",
        "What is overfitting and how can it be prevented?",
        "Can you explain the difference between classification and regression?",
        "What is a neural network in simple terms?",
        "What is the difference between AI, ML, and Deep Learning?",
        "What is model accuracy and how is it measured?",
        "Can you explain the role of data preprocessing in ML?",
        "Describe a machine learning project you would like to build.",
    ],
    "data": [
        "What is data cleaning and why is it important?",
        "Explain mean, median, and mode with examples.",
        "What is SQL and where is it commonly used?",
        "What is data visualization and why is it useful?",
        "What tools are commonly used for data analysis?",
        "What is an outlier and how can it affect analysis?",
        "What is the difference between structured and unstructured data?",
        "What is the role of statistics in data science?",
        "What is the difference between data analysis and data science?",
    ],
    "hr": [
        "Why should we hire you for this role?",
        "What are your biggest strengths and how do they help you?",
        "Tell me about a challenge you faced and how you handled it.",
        "Where do you see yourself in the next five years?",
        "What motivates you to perform well?",
        "How do you handle stress and pressure?",
        "Describe a time when you worked successfully in a team.",
        "Tell me about a failure and what you learned from it.",
        "Why are communication skills important in the workplace?",
    ],
    "marketing": [
        "What is digital marketing and why is it important today?",
        "Can you explain the concept of SEO in simple words?",
        "What is social media marketing and how does it help brands?",
        "How would you promote a newly launched product online?",
        "What is branding and why does it matter?",
        "What is content marketing and how is it effective?",
        "How can companies measure the success of a marketing campaign?",
        "How would you market a product with a low budget?",
        "Why is customer feedback important in marketing?",
    ],
    "finance": [
        "What is budgeting and why is it important?",
        "Can you explain profit and loss in simple words?",
        "What is the difference between saving and investing?",
        "What is a balance sheet?",
        "Why is financial planning important?",
        "What is inflation and how does it affect the economy?",
        "What is the stock market and how does it work?",
        "What is the difference between assets and liabilities?",
        "What is the importance of financial analysis?",
    ],
}


def generate_all_questions(role):
    """Generate ALL 10 interview questions in ONE Gemini call.
    Q1 is always 'Tell me about yourself.' — Gemini generates Q2-Q10.
    Returns a list of 10 question strings."""

    first_question = "Tell me about yourself."

    try:
        prompt = f"""
Generate exactly 9 unique interview questions for a **{role}** role.

Rules:
- Suitable for students (beginner to intermediate level)
- Questions should be concise and clear
- Questions should be diverse — cover different aspects of the role
- Do NOT include "Tell me about yourself" (it is already the first question)
- Do NOT number the questions
- Do NOT add any extra text, explanations, or formatting
- Return EXACTLY 9 questions, one per line
"""

        response = client.models.generate_content(
            model=MODEL, contents=prompt
        )
        text = response.text.strip()

        # Parse: one question per line, filter empty lines
        lines = [
            line.strip().lstrip("0123456789.-) ").strip()
            for line in text.split("\n")
            if line.strip() and len(line.strip()) > 10
        ]

        # Deduplicate while preserving order
        seen = set()
        unique = []
        for q in lines:
            q_lower = q.lower()
            if q_lower not in seen and "tell me about yourself" not in q_lower:
                seen.add(q_lower)
                unique.append(q)

        if len(unique) >= 9:
            return [first_question] + unique[:9]

        # If Gemini returned fewer than 9, pad with fallbacks
        fallback = FALLBACK_QUESTIONS.get(role, FALLBACK_QUESTIONS["hr"])
        for q in fallback:
            if q.lower() not in seen and len(unique) < 9:
                seen.add(q.lower())
                unique.append(q)

        return [first_question] + unique[:9]

    except Exception as e:
        print(f"[Gemini] Batch question generation error: {e}")

    # ---- Full fallback ----
    fallback = FALLBACK_QUESTIONS.get(role, FALLBACK_QUESTIONS["hr"])
    return [first_question] + fallback[:9]


def generate_feedback(question, transcript, duration):
    """Analyse an interview answer via Gemini and return the raw text.
    Returns a pre-formatted fallback string on any failure so that
    analysis.py regex parsing always succeeds."""

    try:
        prompt = f"""
        Analyze this interview answer.

        Question:
        {question}

        Candidate Answer:
        {transcript}

        Duration:
        {duration} seconds

        Evaluate the candidate on:

        1. Overall score (0-10)
        2. Confidence (0-100)
        3. Fluency (0-100)
        4. Pace (0-100)

        Consider:
        - clarity
        - communication
        - hesitation
        - completeness
        - professionalism
        - speaking quality

        Then provide concise improvement feedback.

        Return ONLY in this exact format:

        SCORE: number
        CONFIDENCE: number
        FLUENCY: number
        PACE: number
        FEEDBACK: text
        """

        response = client.models.generate_content(
            model=MODEL, contents=prompt
        )
        text = response.text.strip()

        if text:
            return text

    except Exception as e:
        print(f"[Gemini] Feedback generation error: {e}")

    # ---- Fallback ----
    return (
        "SCORE: 5\n"
        "CONFIDENCE: 50\n"
        "FLUENCY: 50\n"
        "PACE: 50\n"
        "FEEDBACK: Could not generate AI feedback at this time. "
        "Please try again."
    )


def generate_batch_analysis(role, answers):
    """Analyse an entire interview session (all Q&A pairs) in ONE Gemini
    call. Returns a dict with structured report data."""

    import json as _json

    # Build Q&A block for the prompt
    qa_block = ""
    for i, a in enumerate(answers, 1):
        qa_block += (
            f"Q{i}: {a.get('question', '—')}\n"
            f"Answer: {a.get('transcript', '(no response)')}\n"
            f"Duration: {a.get('duration', 0)}s\n\n"
        )

    try:
        prompt = f"""
You are an expert interview coach. A candidate just completed a mock
interview for a **{role}** role. Below are all their questions and
answers.

{qa_block}

Evaluate the ENTIRE interview and return a JSON object (no markdown
fences, no extra text) with EXACTLY this structure:

{{
  "overall_score": <0-100>,
  "confidence": <0-100>,
  "fluency": <0-100>,
  "pace": <0-100>,
  "communication": <0-100>,
  "structure": <0-100>,
  "technical_depth": <0-100>,
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "weaknesses": ["weakness 1", "weakness 2", "weakness 3"],
  "suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"],
  "summary": "2-3 sentence overall assessment"
}}

Rules:
- Be fair but constructive
- If an answer is empty or "(no response)", score it as 0 for that question
- strengths, weaknesses, suggestions must each have exactly 3 items
- Return ONLY the JSON object, nothing else
"""

        response = client.models.generate_content(
            model=MODEL, contents=prompt
        )
        text = response.text.strip()

        # Strip markdown code fences if Gemini wraps the JSON
        if text.startswith("```"):
            text = text.split("\n", 1)[1]  # remove first line
        if text.endswith("```"):
            text = text.rsplit("```", 1)[0].strip()
        # Also handle ```json prefix
        if text.startswith("json"):
            text = text[4:].strip()

        result = _json.loads(text)

        # Ensure all required keys exist
        defaults = {
            "overall_score": 50, "confidence": 50, "fluency": 50,
            "pace": 50, "communication": 50, "structure": 50,
            "technical_depth": 50,
            "strengths": ["Shows willingness to participate"],
            "weaknesses": ["Needs more practice"],
            "suggestions": ["Practice answering aloud regularly"],
            "summary": "Interview completed. Keep practicing!"
        }
        for key, val in defaults.items():
            if key not in result:
                result[key] = val

        return result

    except Exception as e:
        print(f"[Gemini] Batch analysis error: {e}")

    # ---- Fallback ----
    return {
        "overall_score": 50,
        "confidence": 50,
        "fluency": 50,
        "pace": 50,
        "communication": 50,
        "structure": 50,
        "technical_depth": 50,
        "strengths": [
            "Completed the interview",
            "Shows willingness to participate",
            "Attempted to answer questions"
        ],
        "weaknesses": [
            "Needs more detailed responses",
            "Could improve confidence",
            "Practice structured answers"
        ],
        "suggestions": [
            "Practice answering common interview questions aloud",
            "Use the STAR method for behavioral questions",
            "Record yourself and review your answers"
        ],
        "summary": "AI analysis unavailable. Please try again."
    }