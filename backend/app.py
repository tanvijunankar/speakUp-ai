from flask import Flask, request, jsonify, send_from_directory, send_file
from collections import OrderedDict
from datetime import datetime
from io import BytesIO
import os
import re
import threading
import time
import traceback
import uuid

from config import FRONTEND_FOLDER, UPLOAD_FOLDER
from speech import transcribe_audio
from analysis import analyze_speech, analyze_speech_fast
from gemini_helper import (
    generate_all_questions,
    generate_batch_analysis,
    summarize_interview_answers,
    build_all_skipped_report,
    apply_completion_scoring
)
from resume_parser import (
    parse_resume,
    validate_file_metadata,
    UnsupportedFormatError,
    FileSizeExceededError,
    EmptyResumeError,
    CorruptedFileError
)
from interview_generator import generate_resume_interview, InterviewGenerationError
from report_generator import generate_interview_pdf, ReportGenerationError

app = Flask(__name__, static_folder=FRONTEND_FOLDER)

# ensure upload folder exists
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)


# ---------- IN-MEMORY REPORT STORE (DB-Ready Interface) ----------
# Bounded server-side cache of authoritative interview reports keyed by report_id.
_MAX_STORED_REPORTS = 200
_REPORT_STORE: "OrderedDict[str, dict]" = OrderedDict()
_REPORT_STORE_LOCK = threading.Lock()


def _save_interview_report(report_id, record):
    with _REPORT_STORE_LOCK:
        _REPORT_STORE[report_id] = record
        _REPORT_STORE.move_to_end(report_id)
        while len(_REPORT_STORE) > _MAX_STORED_REPORTS:
            _REPORT_STORE.popitem(last=False)


def _get_interview_report(report_id):
    if not report_id:
        return None
    with _REPORT_STORE_LOCK:
        return _REPORT_STORE.get(report_id)


def _infer_interview_type(raw_type, role):
    t = str(raw_type or "").strip().lower()
    if t in ("resume", "resume-based", "resume-based interview"):
        return "Resume-Based Interview"
    if t in ("general", "general interview"):
        return "General Interview"
    if str(role or "").strip().lower().startswith("resume:"):
        return "Resume-Based Interview"
    return "General Interview"


def _sanitize_answer_entries(raw_answers):
    sanitized = []
    for entry in raw_answers:
        if not isinstance(entry, dict):
            continue
        is_skipped = bool(
            entry.get("skipped") is True
            or str(entry.get("status", "")).strip().lower() == "skipped"
        )
        item = {
            "question": str(entry.get("question") or "").strip() or "—",
            "category": str(entry.get("category") or "").strip(),
            "difficulty": str(entry.get("difficulty") or "").strip(),
            "status": "skipped" if is_skipped else "answered",
            "skipped": is_skipped,
            "transcript": "" if is_skipped else str(entry.get("transcript") or ""),
            "duration": 0 if is_skipped else _safe_float(entry.get("duration"), 0.0),
            "word_count": 0 if is_skipped else _safe_int(entry.get("word_count"), None),
        }
        if not is_skipped:
            if entry.get("wpm") is not None:
                item["wpm"] = _safe_float(entry.get("wpm"), None)
            if entry.get("filler_count") is not None:
                item["filler_count"] = _safe_int(entry.get("filler_count"), None)
            if entry.get("score") is not None:
                item["score"] = entry.get("score")
            if entry.get("feedback"):
                item["feedback"] = str(entry.get("feedback"))
        sanitized.append(item)
    return sanitized


def _safe_float(val, default):
    try:
        return float(val)
    except (TypeError, ValueError):
        return default


def _safe_int(val, default):
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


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


@app.route("/generate-resume-interview", methods=["POST"])
@app.route("/upload-resume", methods=["POST"])
def generate_resume_interview_route():
    """Extract text from uploaded resume (PDF/DOCX) and generate 10 tailored interview questions.
    Expects multipart form: 'resume' file.
    Cleans up temporary file immediately.
    Returns:
    {
        "success": True,
        "filename": str,
        "candidate_name": str,
        "detected_role": str,
        "questions": [
            {"id": int, "category": str, "difficulty": str, "question": str},
            ...
        ]
    }
    """
    file = request.files.get("resume")
    if not file or not file.filename:
        return jsonify({"error": "No resume file uploaded. Please select a .pdf or .docx file."}), 400

    filename = file.filename
    temp_path = None
    try:
        # Validate extension
        validate_file_metadata(filename)

        # Save to temporary file for parsing
        import uuid
        ext = filename.rsplit(".", 1)[1].lower()
        temp_filename = f"resume_{uuid.uuid4().hex[:10]}.{ext}"
        temp_path = os.path.join(UPLOAD_FOLDER, temp_filename)
        file.save(temp_path)

        file_size = os.path.getsize(temp_path)
        validate_file_metadata(filename, file_size)

        # Parse text from resume
        extracted_text = parse_resume(temp_path, filename, file_size)

        # Generate structured interview questions with Gemini
        interview_data = generate_resume_interview(extracted_text)

        return jsonify({
            "success": True,
            "filename": filename,
            **interview_data
        }), 200

    except (UnsupportedFormatError, FileSizeExceededError, EmptyResumeError, CorruptedFileError) as e:
        print(f"[/generate-resume-interview] Validation/parsing error: {e}")
        return jsonify({"error": str(e)}), 400
    except InterviewGenerationError as e:
        print(f"[/generate-resume-interview] Generation error: {e}")
        return jsonify({"error": str(e)}), 500
    except Exception as e:
        print(f"[/generate-resume-interview] Unexpected error: {e}")
        traceback.print_exc()
        return jsonify({"error": f"An unexpected error occurred while processing the resume: {str(e)}"}), 500
    finally:
        # Secure cleanup: remove uploaded resume file immediately
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception as ce:
                print(f"[Cleanup] Error removing temporary file {temp_path}: {ce}")


@app.route("/final-analysis", methods=["POST"])
def final_analysis():
    """Batch-analyse an entire interview session with ONE Gemini call.
    Expects JSON body: { role: str, interview_type?: str, candidate_name?: str, answers: [...] }
    """
    answers = []
    role = "hr"
    interview_type = "General Interview"
    candidate_name = ""
    try:
        data = request.get_json(force=True)

        role = data.get("role", "hr")
        interview_type = _infer_interview_type(data.get("interview_type"), role)
        candidate_name = str(data.get("candidate_name") or "").strip()
        raw_answers = data.get("answers", [])

        if not isinstance(raw_answers, list) or not raw_answers:
            return jsonify({"error": "No answers provided"}), 400

        answers = _sanitize_answer_entries(raw_answers)
        if not answers:
            return jsonify({"error": "No valid answers provided"}), 400

        print(f"[/final-analysis] Analysing {len(answers)} entries for role={role}")

        result = generate_batch_analysis(role, answers)

    except Exception as e:
        print(f"[/final-analysis] Error: {e}")
        traceback.print_exc()
        if not answers:
            return jsonify({"error": "Invalid interview payload"}), 400
        answered_items, skipped_items = summarize_interview_answers(answers)
        if len(answered_items) == 0:
            result = build_all_skipped_report(answers)
        else:
            fallback = {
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
                    f"Answered {len(answered_items)} of {len(answers)} questions"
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
                "summary": "Report generation failed. Showing completion metrics."
            }
            result = apply_completion_scoring(
                fallback, len(answered_items), len(skipped_items), len(answers), skipped_items
            )

    report_id = f"RPT-{uuid.uuid4().hex[:8].upper()}"
    completed_at = datetime.now().isoformat(timespec="seconds")

    result["report_id"] = report_id
    result["completed_at"] = completed_at
    result["interview_type"] = interview_type
    result["role"] = role
    if candidate_name:
        result["candidate_name"] = candidate_name

    stored_record = dict(result)
    stored_record["answers"] = answers
    _save_interview_report(report_id, stored_record)

    return jsonify(result), 200


def _build_pdf_download_response(report_payload):
    """Generate PDF bytes in memory and wrap in a Flask attachment response."""
    pdf_bytes = generate_interview_pdf(report_payload)
    raw_id = str(report_payload.get("report_id") or datetime.now().strftime("%Y%m%d_%H%M%S"))
    safe_id = re.sub(r"[^A-Za-z0-9_-]", "_", raw_id)
    filename = f"SpeakUpAI_Interview_Report_{safe_id}.pdf"
    buf = BytesIO(pdf_bytes)
    buf.seek(0)
    return send_file(
        buf,
        mimetype="application/pdf",
        as_attachment=True,
        download_name=filename,
    )


@app.route("/download-report-pdf", methods=["POST"])
def download_report_pdf():
    """Generate and download an Interview Performance Report PDF in memory.
    Uses authoritative server-side stored report when report_id matches;
    otherwise validates incoming structure and enforces server completion scoring."""
    try:
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON request body."}), 400

        report_id = str(data.get("report_id") or "").strip()
        stored = _get_interview_report(report_id)

        if stored is not None:
            return _build_pdf_download_response(stored)

        # Fallback path when no server-side report_id is cached (e.g., worker restart or direct test)
        raw_answers = data.get("answers")
        if not isinstance(raw_answers, list) or len(raw_answers) == 0:
            return jsonify({"error": "No interview questions or answers available to export."}), 400

        answers = _sanitize_answer_entries(raw_answers)
        if not answers:
            return jsonify({"error": "No valid interview entries provided."}), 400

        role = str(data.get("role") or "General").strip()
        interview_type = _infer_interview_type(data.get("interview_type"), role)
        candidate_name = str(data.get("candidate_name") or "").strip()

        answered_items, skipped_items = summarize_interview_answers(answers)
        if len(answered_items) == 0:
            report_payload = build_all_skipped_report(answers)
        else:
            report_payload = {
                "overall_score": data.get("overall_score", 50),
                "answer_quality_score": data.get("answer_quality_score"),
                "confidence": data.get("confidence"),
                "fluency": data.get("fluency"),
                "pace": data.get("pace"),
                "communication": data.get("communication"),
                "structure": data.get("structure"),
                "technical_depth": data.get("technical_depth"),
                "strengths": list(data.get("strengths") or []),
                "weaknesses": list(data.get("weaknesses") or []),
                "suggestions": list(data.get("suggestions") or []),
                "summary": str(data.get("summary") or "").strip(),
            }
            report_payload = apply_completion_scoring(
                report_payload,
                len(answered_items),
                len(skipped_items),
                len(answers),
                skipped_items,
            )

        report_payload["answers"] = answers
        report_payload["role"] = role
        report_payload["interview_type"] = interview_type
        report_payload["completed_at"] = data.get("completed_at") or datetime.now().isoformat(timespec="seconds")
        if report_id:
            report_payload["report_id"] = report_id
        if candidate_name:
            report_payload["candidate_name"] = candidate_name

        return _build_pdf_download_response(report_payload)

    except ReportGenerationError as e:
        print(f"[/download-report-pdf] Report generation error: {e}")
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        print(f"[/download-report-pdf] Unexpected error: {e}")
        traceback.print_exc()
        return jsonify({"error": "Failed to generate PDF interview report. Please try again."}), 500


@app.route("/download-report-pdf/<report_id>", methods=["GET"])
def download_report_pdf_by_id(report_id):
    """Download a previously generated report PDF by its server-stored report_id."""
    try:
        stored = _get_interview_report(str(report_id or "").strip())
        if stored is None:
            return jsonify({"error": "Interview report not found or expired."}), 404
        return _build_pdf_download_response(stored)
    except ReportGenerationError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        print(f"[/download-report-pdf/<id>] Unexpected error: {e}")
        traceback.print_exc()
        return jsonify({"error": "Failed to generate PDF interview report."}), 500


# ---------- RUN ----------

if __name__ == "__main__":
    app.run(debug=True)