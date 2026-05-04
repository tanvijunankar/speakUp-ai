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

# ---------- QUESTIONS ----------            #NEW QUE ROLE VICE
questions = {
    "sde": [
        "What is OOP?",
        "Explain array vs linked list",
        "What is time complexity?",
        "What is a stack and queue?",
        "Difference between Java and Python?",
        "Explain recursion",
        "What is a database?",
        "What is API?",
        "What is Git?",
        "What is debugging?"
    ],
    "aiml": [
        "What is machine learning?",
        "What is overfitting?",
        "Supervised vs unsupervised learning?",
        "What is dataset?",
        "What is training data?",
        "What is model accuracy?",
        "What is classification?",
        "What is regression?",
        "What is neural network?",
        "What is feature selection?"
    ],
    "data": [
        "What is data cleaning?",
        "Explain mean, median, mode",
        "What is SQL?",
        "What is normalization?",
        "What is data visualization?",
        "What is Excel used for?",
        "What is data analysis?",
        "What is correlation?",
        "What is dataset?",
        "What is outlier?"
    ],
    "hr": [
        "Tell me about yourself",
        "What are your strengths?",
        "Why should we hire you?",
        "Where do you see yourself in 5 years?",
        "Describe a challenge you faced",
        "Why do you want this job?",
        "What motivates you?",
        "Tell me about your weaknesses",
        "How do you handle stress?",
        "What are your goals?"
    ]
}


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

@app.route("/get-question", methods=["POST"])          #ROUTE FOR ROLE BASED QUE WITHOUT REPEATING
def get_question():
    import random

    global asked

    role = request.form.get("role")

    role_questions = questions.get(role, questions["hr"])

    # initialize tracking
    if 'asked' not in globals():
        asked = {}

    if role not in asked:
        asked[role] = []

    # filter remaining questions
    remaining = [q for q in role_questions if q not in asked[role]]

    # if all used → reset
    if not remaining:
        asked[role] = []
        remaining = role_questions

    question = random.choice(remaining)

    asked[role].append(question)

    return jsonify({
        "question": question
    })


# ---------- RUN ----------

if __name__ == "__main__":
    app.run(debug=True)