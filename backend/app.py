from flask import Flask, request, jsonify, send_from_directory
import os
import time
import traceback

from config import FRONTEND_FOLDER, UPLOAD_FOLDER
from speech import transcribe_audio
from analysis import analyze_speech, analyze_speech_fast
from gemini_helper import generate_all_questions, generate_batch_analysis

app = Flask(__name__, static_folder=FRONTEND_FOLDER)

# ensure upload folder exists
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)


# ---------- GLOBAL ERROR HANDLER ----------
# Ensures Flask NEVER returns an HTML error page to API consumers.

@app.errorhandler(Exception)
def handle_exception(e):
    print(f"[Flask] Unhandled error: {e}")
    traceback.print_exc()
    return jsonify({"error": str(e)}), 500


@app.errorhandler(404)
def not_found(e):
    return jsonify({"error": "Not found"}), 404


# ---------- ROUTES ----------

@app.route("/")
def home():
    return send_from_directory(FRONTEND_FOLDER, "index.html")


@app.route("/<path:filename>")
def serve_static(filename):
    return send_from_directory(FRONTEND_FOLDER, filename)


@app.route("/upload", methods=["POST"])
def upload_audio():
    """Transcribe uploaded audio.
    - mode=interview  → fast path (Whisper only, no Gemini)
    - mode=practice   → full path (Whisper + Gemini feedback)
    - no mode         → full path (backward-compatible)
    """
    try:
        file = request.files.get("audio")

        if not file:
            return jsonify({"error": "No file"}), 400

        filename = f"recording_{int(time.time())}.wav"
        filepath = os.path.join(UPLOAD_FOLDER, filename)

        file.save(filepath)

        print("Transcribing...")

        transcript = transcribe_audio(filepath)

        duration = float(
            request.form.get("duration", 1)
        )

        mode = request.form.get("mode", "practice")

        print(f"Transcript: {transcript}")

        if mode == "interview":
            # Fast path — Whisper only, no Gemini
            stats = analyze_speech_fast(transcript, duration)
            return jsonify({
                "transcript": transcript,
                **stats
            })
        else:
            # Full path — Whisper + Gemini feedback (practice page)
            question = request.form.get("question", "")
            analysis = analyze_speech(
                transcript,
                duration,
                question
            )
            return jsonify({
                "transcript": transcript,
                **analysis
            })

    except Exception as e:
        print(f"[/upload] Error: {e}")
        traceback.print_exc()
        return jsonify({
            "error": str(e),
            "transcript": "",
            "word_count": 0,
            "filler_count": 0,
            "wpm": 0,
            "feedback": "Processing failed. Please try again.",
            "score": 0,
            "confidence": 0,
            "fluency": 0,
            "pace": 0
        }), 500


@app.route("/start-session", methods=["POST"])
def start_session():
    """Generate ALL 10 interview questions in ONE Gemini call.
    Expects form data: role=<string>
    Returns: { questions: [str, str, ...] }  (list of 10)
    """
    try:
        role = request.form.get("role", "hr")

        print(f"[/start-session] Generating 10 questions for role={role}")

        questions = generate_all_questions(role)

        return jsonify({
            "questions": questions
        })

    except Exception as e:
        print(f"[/start-session] Error: {e}")
        traceback.print_exc()
        # Return fallback set so interview can proceed
        return jsonify({
            "questions": [
                "Tell me about yourself.",
                "Why are you interested in this role?",
                "What are your key strengths?",
                "Describe a challenge you overcame.",
                "Where do you see yourself in five years?",
                "What motivates you to work hard?",
                "How do you handle pressure?",
                "Tell me about a team project you worked on.",
                "What is your biggest weakness and how are you improving it?",
                "Do you have any questions for us?"
            ]
        }), 200


@app.route("/final-analysis", methods=["POST"])
def final_analysis():
    """Batch-analyse an entire interview session with ONE Gemini call.
    Expects JSON body: { role: str, answers: [{question, transcript, duration}, …] }
    """
    try:
        data = request.get_json(force=True)

        role = data.get("role", "hr")
        answers = data.get("answers", [])

        if not answers:
            return jsonify({"error": "No answers provided"}), 400

        print(f"[/final-analysis] Analysing {len(answers)} answers for role={role}")

        result = generate_batch_analysis(role, answers)

        return jsonify(result)

    except Exception as e:
        print(f"[/final-analysis] Error: {e}")
        traceback.print_exc()
        return jsonify({
            "overall_score": 50,
            "confidence": 50,
            "fluency": 50,
            "pace": 50,
            "communication": 50,
            "structure": 50,
            "technical_depth": 50,
            "strengths": [
                "Completed the interview",
                "Showed up and tried",
                "Attempted all questions"
            ],
            "weaknesses": [
                "Analysis could not be generated",
                "Try again for detailed feedback",
                "Keep practicing"
            ],
            "suggestions": [
                "Practice answering common interview questions",
                "Use the STAR method",
                "Record and review your answers"
            ],
            "summary": "Report generation failed. Please try again."
        }), 200  # return 200 with fallback so frontend still works


# ---------- RUN ----------

if __name__ == "__main__":
    app.run(debug=True)