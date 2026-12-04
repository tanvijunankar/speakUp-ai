from google import genai
import os
from dotenv import load_dotenv

load_dotenv()

import ssl
import certifi

def _ensure_windows_certs():
    """Ensure Windows Root CA certificates (e.g. Avast/proxy) are added to certifi."""
    try:
        cacert = certifi.where()
        with open(cacert, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()
        certs_to_append = []
        for cert, encoding, trust in ssl.enum_certificates("ROOT"):
            if encoding == "x509_asn":
                pem = ssl.DER_cert_to_PEM_cert(cert)
                lines = pem.strip().split("\n")
                if len(lines) > 2 and lines[1] not in content:
                    certs_to_append.append(pem)
        if certs_to_append:
            with open(cacert, "a", encoding="utf-8") as f:
                f.write("\n" + "\n".join(certs_to_append))
    except Exception:
        pass

_ensure_windows_certs()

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


def _is_skipped_answer(item):
    """Return True if an interview answer entry represents a skipped question."""
    if not isinstance(item, dict):
        return True
    if item.get("skipped") is True:
        return True
    status = str(item.get("status", "")).strip().lower()
    if status == "skipped":
        return True
    if status == "answered":
        return False
    transcript = str(item.get("transcript") or "").strip()
    try:
        duration = float(item.get("duration") or 0)
    except (TypeError, ValueError):
        duration = 0.0
    return not transcript and duration <= 0


def summarize_interview_answers(answers):
    """Partition interview entries into answered and skipped lists with 1-based indices."""
    answered_items = []
    skipped_items = []
    for idx, item in enumerate(answers or [], 1):
        entry = dict(item) if isinstance(item, dict) else {"question": str(item)}
        entry["q_num"] = idx
        if _is_skipped_answer(entry):
            skipped_items.append(entry)
        else:
            answered_items.append(entry)
    return answered_items, skipped_items


def _format_completion_rate(answered_count, total_questions):
    if total_questions <= 0:
        return 0
    pct = (answered_count / total_questions) * 100
    rounded = round(pct, 1)
    return int(rounded) if rounded == int(rounded) else rounded


def _describe_skipped_metadata(skipped_items):
    """Summarize factual category/difficulty counts for skipped questions without inventing reasons."""
    categories = {}
    difficulties = {}
    for item in skipped_items:
        cat = (item.get("category") or "").strip()
        diff = (item.get("difficulty") or "").strip()
        if cat:
            categories[cat] = categories.get(cat, 0) + 1
        if diff:
            difficulties[diff] = difficulties.get(diff, 0) + 1

    parts = []
    if categories:
        cat_str = ", ".join(f"{count} {cat}" for cat, count in categories.items())
        parts.append(f"categories: {cat_str}")
    if difficulties:
        diff_str = ", ".join(f"{count} {diff}" for diff, count in difficulties.items())
        parts.append(f"difficulty levels: {diff_str}")
    return "; ".join(parts)


def build_all_skipped_report(answers):
    """Build deterministic report payload when every question was skipped."""
    total_questions = len(answers or [])
    _, skipped_items = summarize_interview_answers(answers)
    meta_summary = _describe_skipped_metadata(skipped_items)
    skip_note = (
        f"All {total_questions} questions were skipped"
        + (f" ({meta_summary})" if meta_summary else "")
        + ", so no spoken answers were available to evaluate."
    )
    return {
        "all_skipped": True,
        "total_questions": total_questions,
        "answered_count": 0,
        "skipped_count": len(skipped_items),
        "completion_rate": 0,
        "answer_quality_score": None,
        "overall_score": 0,
        "confidence": None,
        "fluency": None,
        "pace": None,
        "communication": None,
        "structure": None,
        "technical_depth": None,
        "strengths": [],
        "weaknesses": [
            skip_note,
            "Skipping every question prevented assessment of communication, structure, and topic depth.",
            "No completed responses were recorded for speech or content evaluation."
        ],
        "suggestions": [
            "Attempt at least a few questions in your next session to generate an Answer Quality Score.",
            "Start with easier or familiar questions to build momentum before tackling harder ones."
            + (f" Focus on practicing {meta_summary}." if meta_summary else ""),
            "Use brief structured points if you are unsure of a full answer rather than skipping every prompt."
        ],
        "summary": (
            f"All {total_questions} questions were skipped. An Answer Quality Score and speech analysis "
            "cannot be calculated without at least one answered question."
        )
    }


def apply_completion_scoring(result, answered_count, skipped_count, total_questions, skipped_items):
    """Apply completion rate and overall score math while keeping answer quality isolated to answered questions."""
    raw_quality = result.get("answer_quality_score")
    if raw_quality is None:
        raw_quality = result.get("overall_score", 50)
    try:
        answer_quality_score = max(0, min(100, int(round(float(raw_quality)))))
    except (TypeError, ValueError):
        answer_quality_score = 50

    completion_ratio = (answered_count / total_questions) if total_questions > 0 else 0
    completion_rate = _format_completion_rate(answered_count, total_questions)
    overall_score = max(0, min(100, int(round(answer_quality_score * completion_ratio))))

    result["all_skipped"] = False
    result["total_questions"] = total_questions
    result["answered_count"] = answered_count
    result["skipped_count"] = skipped_count
    result["completion_rate"] = completion_rate
    result["answer_quality_score"] = answer_quality_score
    result["overall_score"] = overall_score

    # Ensure multiple skipped questions are flagged in qualitative feedback without inventing reasons
    if skipped_count >= 2:
        weaknesses = list(result.get("weaknesses") or [])
        suggestions = list(result.get("suggestions") or [])
        meta_summary = _describe_skipped_metadata(skipped_items)
        has_skip_weakness = any("skip" in str(w).lower() or "completion" in str(w).lower() for w in weaknesses)
        if not has_skip_weakness:
            skip_weakness = f"Skipped {skipped_count} of {total_questions} questions ({completion_rate}% completion)"
            if meta_summary:
                skip_weakness += f" across {meta_summary}"
            skip_weakness += "."
            if len(weaknesses) >= 3:
                weaknesses[-1] = skip_weakness
            else:
                weaknesses.append(skip_weakness)
        has_skip_suggestion = any("skip" in str(s).lower() or "attempt" in str(s).lower() for s in suggestions)
        if not has_skip_suggestion:
            skip_suggestion = (
                f"Aim to attempt more questions to raise your {completion_rate}% completion rate"
                + (f", especially covering {meta_summary}." if meta_summary else ".")
            )
            if len(suggestions) >= 3:
                suggestions[-1] = skip_suggestion
            else:
                suggestions.append(skip_suggestion)
        result["weaknesses"] = weaknesses
        result["suggestions"] = suggestions

    return result


def generate_batch_analysis(role, answers):
    """Analyse answered questions in ONE Gemini call and aggregate completion & overall score.
    Skipped questions are excluded from answer-quality evaluation and never sent for answer analysis."""

    import json as _json

    total_questions = len(answers or [])
    answered_items, skipped_items = summarize_interview_answers(answers)
    answered_count = len(answered_items)
    skipped_count = len(skipped_items)

    if answered_count == 0:
        return build_all_skipped_report(answers)

    # Build Q&A block ONLY from answered questions
    qa_block = ""
    for item in answered_items:
        meta = []
        if item.get("category"):
            meta.append(f"Category: {item['category']}")
        if item.get("difficulty"):
            meta.append(f"Difficulty: {item['difficulty']}")
        meta_str = f" ({', '.join(meta)})" if meta else ""
        transcript_text = str(item.get("transcript") or "").strip() or "(no speech detected)"
        qa_block += (
            f"Q{item['q_num']}{meta_str}: {item.get('question', '—')}\n"
            f"Answer: {transcript_text}\n"
            f"Duration: {item.get('duration', 0)}s\n\n"
        )

    if skipped_items:
        skipped_lines = []
        for item in skipped_items:
            parts = [f"Q{item['q_num']}"]
            if item.get("category"):
                parts.append(f"Category: {item['category']}")
            if item.get("difficulty"):
                parts.append(f"Difficulty: {item['difficulty']}")
            skipped_lines.append("- " + " | ".join(parts))
        skipped_meta_block = (
            f"Completion & Skipped Questions Metadata ({answered_count}/{total_questions} answered, "
            f"{skipped_count} skipped):\n"
            + "\n".join(skipped_lines)
        )
    else:
        skipped_meta_block = f"Completion Metadata: Candidate answered all {total_questions} questions (0 skipped)."

    try:
        prompt = f"""
You are an expert interview coach. A candidate just completed a mock
interview for a **{role}** role. Below are ONLY the questions the candidate answered
({answered_count} out of {total_questions} total questions).

{qa_block}
{skipped_meta_block}

Evaluate the ANSWERED questions and return a JSON object (no markdown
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
- Score "overall_score" as the average Answer Quality Score (0-100) using ONLY the answered questions above. Do NOT treat skipped questions as 0-point answers or penalize Answer Quality for skipped questions (completion rate adjustment is computed separately).
- Be fair and constructive on the answered questions.
- If 2 or more questions were skipped, explicitly identify skipping multiple questions as an area for improvement in "weaknesses" and "suggestions".
- When skipped questions include category or difficulty metadata, consider those categories and difficulties in your qualitative feedback ("weaknesses", "suggestions", "summary"), WITHOUT inventing or guessing reasons why the candidate skipped them.
- strengths, weaknesses, suggestions must each have exactly 3 items.
- Return ONLY the JSON object, nothing else.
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

        return apply_completion_scoring(
            result, answered_count, skipped_count, total_questions, skipped_items
        )

    except Exception as e:
        print(f"[Gemini] Batch analysis error: {e}")

    # ---- Fallback ----
    fallback_result = {
        "overall_score": 50,
        "confidence": 50,
        "fluency": 50,
        "pace": 50,
        "communication": 50,
        "structure": 50,
        "technical_depth": 50,
        "strengths": [
            f"Answered {answered_count} of {total_questions} questions",
            "Shows willingness to participate",
            "Completed the interview session"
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
        "summary": "AI analysis unavailable. Showing completion summary."
    }
    return apply_completion_scoring(
        fallback_result, answered_count, skipped_count, total_questions, skipped_items
    )