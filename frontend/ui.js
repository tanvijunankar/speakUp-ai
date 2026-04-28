export function updateUI(data, transcriptEl, analysisEl, statusText) {
    transcriptEl.innerText = data.transcript || "No transcript";

    analysisEl.innerText =
`Words: ${data.word_count || 0}
Fillers: ${data.filler_count || 0}
Words per minute: ${data.wpm || 0}
Score: ${data.score || 0}/10

Feedback: ${data.feedback || ""}`;

    statusText.innerText = "Done ✅";
}