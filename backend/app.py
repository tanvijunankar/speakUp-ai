from flask import Flask, request, jsonify, send_from_directory
import os
import time

from config import FRONTEND_FOLDER, UPLOAD_FOLDER
from speech import transcribe_audio
from analysis import analyze_speech

app = Flask(__name__, static_folder=FRONTEND_FOLDER)

# ensure upload folder exists
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)


# ---------- ROUTES ----------

@app.route("/")
def home():
    return send_from_directory(FRONTEND_FOLDER, "index.html")


@app.route("/<path:filename>")
def serve_static(filename):
    return send_from_directory(FRONTEND_FOLDER, filename)


@app.route("/upload", methods=["POST"])
def upload_audio():
    file = request.files.get("audio")

    if not file:
        return jsonify({"error": "No file"}), 400

    filename = f"recording_{int(time.time())}.wav"
    filepath = os.path.join(UPLOAD_FOLDER, filename)

    file.save(filepath)

    print("Transcribing...")

    transcript = transcribe_audio(filepath)
    duration = float(request.form.get("duration", 1))

    analysis = analyze_speech(transcript, duration)

    print("Transcript:", transcript)

    return jsonify({
        "transcript": transcript,
        **analysis
    })


# ---------- RUN ----------

if __name__ == "__main__":
    app.run(debug=True)