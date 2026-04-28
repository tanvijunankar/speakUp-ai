import { uploadAudio } from "./api.js";
import { updateUI } from "./ui.js";

export function setupRecorder(elements) {
    let mediaRecorder;
    let audioChunks = [];
    let startTime;
    let timer;

    const { startBtn, stopBtn, statusText, transcriptEl, analysisEl, timeSelect, topicEl } = elements;

    startBtn.addEventListener("click", async () => {

        if (topicEl.innerText === "Click spin to get topic") {
            alert("Please select a topic first");
            return;
        }

        startTime = Date.now();
        let selectedTime = parseInt(timeSelect.value) * 1000;

        if (mediaRecorder && mediaRecorder.state === "recording") return;

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            mediaRecorder = new MediaRecorder(stream);
            audioChunks = [];

            mediaRecorder.ondataavailable = (e) => {
                audioChunks.push(e.data);
            };

            mediaRecorder.onstop = async () => {
                const duration = (Date.now() - startTime) / 1000;

                const audioBlob = new Blob(audioChunks, { type: "audio/wav" });

                let formData = new FormData();
                formData.append("audio", audioBlob, "recording.wav");
                formData.append("duration", duration);

                try {
                    const data = await uploadAudio(formData);
                    updateUI(data, transcriptEl, analysisEl, statusText);
                } catch (err) {
                    statusText.innerText = "Upload failed ❌";
                    transcriptEl.innerText = "Error: " + err.message;
                }
            };

            mediaRecorder.start();
            statusText.innerText = "🎙️ Recording...";

            clearTimeout(timer);

            timer = setTimeout(() => {
                if (mediaRecorder && mediaRecorder.state === "recording") {
                    stopBtn.click();
                }
            }, selectedTime);

        } catch {
            alert("Microphone access failed");
        }
    });

    stopBtn.addEventListener("click", () => {
        clearTimeout(timer);

        if (!mediaRecorder || mediaRecorder.state !== "recording") {
            alert("No active recording");
            return;
        }

        statusText.innerText = "⏳ Processing...";
        mediaRecorder.stop();
    });
}