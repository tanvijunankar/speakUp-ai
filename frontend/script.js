import { topics, spinTheme } from "./topics.js";
import { setupRecorder } from "./recorder.js";
import "./interview.js";

window.onload = () => {

    const themeEl = document.getElementById("theme");
    const topicEl = document.getElementById("topic");
    const spinBtn = document.getElementById("spinBtn");

    const timeSelect = document.getElementById("timeSelect");
    const startBtn = document.getElementById("start");
    const stopBtn = document.getElementById("stop");
    const statusText = document.getElementById("status");
    const transcriptEl = document.getElementById("transcript");
    const analysisEl = document.getElementById("analysis");
    const resetBtn = document.getElementById("reset");

    spinBtn.addEventListener("click", () => {
        spinTheme(topics, themeEl, topicEl);
    });

    setupRecorder({
        startBtn,
        stopBtn,
        statusText,
        transcriptEl,
        analysisEl,
        timeSelect,
        topicEl
    });

    resetBtn.addEventListener("click", () => {
        transcriptEl.innerText = "Transcript will appear here...";
        analysisEl.innerText = "";
        statusText.innerText = "Status: Idle";
    });
};