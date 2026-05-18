console.log("Interview JS Loaded");
document.addEventListener("DOMContentLoaded", () => {

let currentIndex = 0;
const MAX_QUESTIONS = 10;                        //#que limit increased to 10 from 6
let delayPenalty = 0;
let warningTimer;
let penaltyTimer;
let autoSkipTimer;                             //#Auto skip timer
let results = [];
let answered = false;
let interviewStarted = false;

const questionEl = document.getElementById("question");
const statusEl = document.getElementById("statusInterview");
const analysisEl = document.getElementById("analysisInterview");

const startInterviewBtn = document.getElementById("startInterview");
const startAnswerBtn = document.getElementById("startAnswer");
const stopAnswerBtn = document.getElementById("stopAnswer");
const nextBtn = document.getElementById("nextQuestion");

let mediaRecorder;
let audioChunks = [];
let startTime;

//SHOW + SPEAK QUESTIONS                          # REPLACE SHOW QUE
async function showQuestion() {                                  
    clearDelayTracking();

    const role = document.getElementById("role")?.value || "hr";

    let formData = new FormData();
    formData.append("role", role);
    formData.append(
    "first",
    currentIndex === 0
    );

    try {
        const res = await fetch("/get-question", {
            method: "POST",
            body: formData
        });

        const data = await res.json();

        let q = data.question;

        questionEl.innerText = q;

        // current question save kar rahe hain
        window.currentQuestion = q;

        speakQuestion(q);

    } catch (err) {
        console.error("Error fetching question:", err);
    }
}

function speakQuestion(text) {
    speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.onend = () => {
    startDelayTracking();
    startAutoSkip();                       // AUTO SKIP YAHA call karo
};

    speechSynthesis.speak(utterance);
}

//delay tracking .
function startDelayTracking() {
    clearDelayTracking();
    delayPenalty = 0;

    penaltyTimer = setTimeout(() => {
        alert("Late response. Score will be affected.");
        delayPenalty = 2;
    }, 8000);
}

function clearDelayTracking() {
    clearTimeout(warningTimer);
    clearTimeout(penaltyTimer);
}

// #AUTO SKIP FUNCTION
function startAutoSkip() {
    clearTimeout(autoSkipTimer);

    autoSkipTimer = setTimeout(() => {
        if (!answered && interviewStarted) {

            alert("No response detected. Moving to next question.");

            results.push({
                score: 0,
                feedback: "No response",
                question: window.currentQuestion
            });

            currentIndex++;

            if (currentIndex < MAX_QUESTIONS) {
                showQuestion();
            } else {
                showFinalResult();
            }
        }
    }, 15000); // ✅ 15 sec
}  //

stopAnswerBtn.onclick = () => {
    clearTimeout(autoSkipTimer);   // #
    if (!mediaRecorder || mediaRecorder.state !== "recording") {
        alert("No active recording");
        return;
    }

    mediaRecorder.stop();
    statusEl.innerText = "Processing...";
};

//recording 
startAnswerBtn.onclick = async () => {
    
    if (mediaRecorder && mediaRecorder.state === "recording") {
    return;
}
    clearDelayTracking();
    clearTimeout(autoSkipTimer);   // #

    if (!interviewStarted) {
    alert("Start interview first");
    return;
}

    startTime = Date.now();

    let stream;

    try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
        alert("Microphone access denied");
        statusEl.innerText = "Mic permission required";
        return;
    }

    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];

    mediaRecorder.ondataavailable = e => {
        audioChunks.push(e.data);
    };

    mediaRecorder.onstop = async () => {
        let duration = (Date.now() - startTime) / 1000;

        const blob = new Blob(audioChunks, { type: "audio/wav" });

        let formData = new FormData();
        formData.append("audio", blob, "recording.wav");
        formData.append("duration", duration);

        formData.append(
            "question",
            currentQuestion
            );

        const res = await fetch("/upload", {
            method: "POST",
            body: formData
        });

        const data = await res.json();

        let finalScore = Math.max((data.score || 0) - delayPenalty, 0);


        // #CHANGE 
        results.push({                                      
            score: finalScore,
            feedback: data.feedback,
            question: window.currentQuestion
        });

        analysisEl.innerText = "Answer recorded";

        answered = true;
        nextBtn.disabled = false;

        statusEl.innerText = "Answer recorded";
    };

    mediaRecorder.start();
    statusEl.innerText = "Recording...";
};

//next question 
nextBtn.onclick = () => {

    clearTimeout(autoSkipTimer);      //#

    if (!answered) {
        alert("Please answer before moving to next question");
        return;
    }

    answered = false;
    currentIndex++;                                //#changed

    if (currentIndex < MAX_QUESTIONS) {
        showQuestion();
        nextBtn.disabled = true;
    } else {
        showFinalResult();
    }
};

//SHOW FINAL RESULTS 
function showFinalResult() {

    if (results.length === 0) {
        analysisEl.innerText = "No responses recorded";
        return;
    }

    let total = 0;
    let report = "Interview Completed\n\n";

    results.forEach((res, index) => {
        total += res.score;

        report += `Q${index + 1}: ${res.question}\n`;
        report += `Score: ${res.score}/10\n`;
        report += `Feedback: ${res.feedback}\n\n`;
    });

    let avg = total / results.length;

    report += `Final Average Score: ${avg.toFixed(1)}/10`;

    questionEl.innerText = "Interview Completed";
    analysisEl.innerText = report;
}

//START INTERVIEW BUTTON

startInterviewBtn.onclick = () => {

    clearTimeout(autoSkipTimer);           //#

    if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
}
    clearDelayTracking();
    speechSynthesis.cancel();

    startAnswerBtn.disabled = false;
    nextBtn.disabled = true;

    currentIndex = 0;
    results = [];
    interviewStarted = true;

    showQuestion();
};
});