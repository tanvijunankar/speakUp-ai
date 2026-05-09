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
        "Tell me about yourself and your interest in software development.",
        "Can you explain object-oriented programming with a real-life example?",
        "What is the difference between an array and a linked list?",
        "What is time complexity and why is it important?",
        "Explain recursion with a simple example.",
        "What is the difference between stack and queue?",
        "Can you explain the concept of APIs and where they are used?",
        "What is debugging and how do you usually debug code?",
        "What is the difference between Java and Python?",
        "Can you explain database normalization in simple words?",
        "What is Git and why is version control important?",
        "Describe a challenging coding problem you solved recently.",
        "What are the main principles of clean code?",
        "How would you optimize a slow-running program?",
        "Explain the difference between frontend and backend development."
    ],

    "aiml": [
        "Tell me about yourself and your interest in Artificial Intelligence and Machine Learning.",
        "What is machine learning and where is it used in real life?",
        "Explain supervised and unsupervised learning with examples.",
        "What is overfitting and how can it be prevented?",
        "What is the purpose of training data in machine learning?",
        "Can you explain the difference between classification and regression?",
        "What is a neural network in simple words?",
        "What is feature selection and why is it important?",
        "What is the difference between AI, ML, and Deep Learning?",
        "What is model accuracy and how is it measured?",
        "What is a dataset and what makes a good dataset?",
        "Can you explain the role of data preprocessing in ML?",
        "What are some real-world applications of machine learning?",
        "Explain bias and variance in machine learning.",
        "Describe a machine learning project you would like to build."
    ],

    "data": [
        "Introduce yourself.",
        "What is data cleaning and why is it important?",
        "Explain mean, median, and mode with examples.",
        "What is SQL and where is it commonly used?",
        "Can you explain database normalization?",
        "What is data visualization and why is it useful?",
        "What tools are commonly used for data analysis?",
        "What is correlation in data analysis?",
        "What is an outlier and how can it affect analysis?",
        "Explain the importance of Excel in data analysis.",
        "What is the difference between structured and unstructured data?",
        "Can you explain the process of analyzing a dataset?",
        "What is the role of statistics in data science?",
        "Describe a situation where data can help in decision-making.",
        "What is the difference between data analysis and data science?"
    ],

    "hr": [
        "Tell me about yourself, your background, and your strengths.",
        "Why should we hire you for this role?",
        "What are your biggest strengths and how do they help you?",
        "Tell me about a challenge you faced and how you handled it.",
        "Where do you see yourself in the next five years?",
        "Why do you want to work with our company?",
        "What motivates you to perform well?",
        "Tell me about one of your weaknesses and how you are improving it.",
        "How do you handle stress and pressure during difficult situations?",
        "Describe a time when you worked successfully in a team.",
        "How do you manage your time and prioritize tasks?",
        "Tell me about a failure and what you learned from it.",
        "What are your short-term and long-term career goals?",
        "How would your friends or teammates describe you?",
        "Why are communication skills important in the workplace?"
    ],

    "marketing": [
        "Introduce yourself and tell me about your interest in marketing.",
        "What is digital marketing and why is it important today?",
        "Can you explain the concept of SEO in simple words?",
        "What is social media marketing and how does it help brands?",
        "How would you promote a newly launched product online?",
        "What is branding and why does it matter?",
        "Who is a target audience and how do marketers identify it?",
        "What is content marketing and how is it effective?",
        "How do online advertisements work?",
        "What is influencer marketing and when should brands use it?",
        "How can companies measure the success of a marketing campaign?",
        "What makes a marketing campaign successful?",
        "How would you market a product with a low budget?",
        "Describe a brand whose marketing strategy you admire.",
        "Why is customer feedback important in marketing?"
    ],

    "finance": [
        "Tell me about yourself and your interest in finance.",
        "What is budgeting and why is it important?",
        "Can you explain profit and loss in simple words?",
        "What is the difference between saving and investing?",
        "What is a balance sheet?",
        "Why is financial planning important?",
        "What is inflation and how does it affect the economy?",
        "What is the role of banks in the financial system?",
        "Can you explain the concept of taxation?",
        "What is the stock market and how does it work?",
        "Why is risk management important in finance?",
        "What is the difference between assets and liabilities?",
        "How do companies manage their finances effectively?",
        "What is the importance of financial analysis?",
        "Describe a real-world financial problem and how it can be solved."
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

@app.route("/get-question", methods=["POST"])   #after first question randomize questions 
def get_question():
    import random

    global asked

    role = request.form.get("role")
    is_first = request.form.get("first") == "true"

    role_questions = questions.get(role, questions["hr"])

    # initialize tracking
    if 'asked' not in globals():
        asked = {}

    if role not in asked:
        asked[role] = []

    # Reset for a fresh session
    if is_first:
        asked[role] = []

    # FIRST QUESTION ALWAYS
    if len(asked[role]) == 0:
        first_question = role_questions[0]
        asked[role].append(first_question)
        return jsonify({"question": first_question})

    # remaining questions except first one
    remaining = [
        q for q in role_questions[1:]
        if q not in asked[role]
    ]

    # reset when all used
    if not remaining:
        asked[role] = [role_questions[0]]
        remaining = role_questions[1:]

    question = random.choice(remaining)

    asked[role].append(question)

    return jsonify({
        "question": question
    })


# ---------- RUN ----------

if __name__ == "__main__":
    app.run(debug=True)