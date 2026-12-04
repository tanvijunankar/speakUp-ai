from gemini_helper import generate_feedback
import re


def analyze_speech(transcript, duration, question):

    words = transcript.split()
    word_count = len(words)

    wpm = (word_count / duration) * 60 if duration > 0 else 0

    if duration < 2:
        wpm = 0

    fillers = ["um", "uh", "like", "you know", "basically"]

    filler_count = sum(
        transcript.lower().count(f)
        for f in fillers
    )

    # --- Gemini feedback (with fallback) ---
    try:
        response = generate_feedback(
            question,
            transcript,
            duration
        )
    except Exception as e:
        print("[Analysis] generate_feedback crashed:", e)
        response = (
            "SCORE: 5\n"
            "CONFIDENCE: 50\n"
            "FLUENCY: 50\n"
            "PACE: 50\n"
            "FEEDBACK: AI feedback unavailable."
        )

    # default values
    score = 5
    confidence = 70
    fluency = 70
    pace = 70
    feedback = response

    try:

        score_match = re.search(
            r"SCORE:\s*(\d+)",
            response
        )

        confidence_match = re.search(
            r"CONFIDENCE:\s*(\d+)",
            response
        )

        fluency_match = re.search(
            r"FLUENCY:\s*(\d+)",
            response
        )

        pace_match = re.search(
            r"PACE:\s*(\d+)",
            response
        )

        feedback_match = re.search(
            r"FEEDBACK:\s*(.*)",
            response,
            re.DOTALL
        )

        if score_match:
            score = int(score_match.group(1))

        if confidence_match:
            confidence = int(
                confidence_match.group(1)
            )

        if fluency_match:
            fluency = int(
                fluency_match.group(1)
            )

        if pace_match:
            pace = int(
                pace_match.group(1)
            )

        if feedback_match:
            feedback = feedback_match.group(1).strip()

    except Exception as e:
        print("Gemini parsing error:", e)

    return {
        "word_count": word_count,
        "filler_count": filler_count,
        "wpm": round(wpm, 2),
        "feedback": feedback,
        "score": score,
        "confidence": confidence,
        "fluency": fluency,
        "pace": pace
    }


def analyze_speech_fast(transcript, duration):
    """Lightweight analysis — word count, WPM, fillers only.
    No Gemini call.  Used during interview for instant response."""

    words = transcript.split()
    word_count = len(words)

    wpm = (word_count / duration) * 60 if duration > 0 else 0
    if duration < 2:
        wpm = 0

    fillers = ["um", "uh", "like", "you know", "basically"]
    filler_count = sum(
        transcript.lower().count(f)
        for f in fillers
    )

    return {
        "word_count": word_count,
        "filler_count": filler_count,
        "wpm": round(wpm, 2),
    }