def analyze_speech(transcript, duration):
    words = transcript.split()
    word_count = len(words)

    wpm = (word_count / duration) * 60 if duration > 0 else 0
    if duration < 2:
        wpm = 0

    fillers = ["um", "uh", "like", "you know", "basically"]
    filler_count = sum(transcript.lower().count(f) for f in fillers)

    # feedback
    if word_count < 5:
        feedback = "Try speaking for a longer duration for better analysis"
    elif filler_count > 5:
        feedback = "Reduce filler words to sound more confident"
    elif wpm < 100:
        feedback = "Try speaking a bit faster"
    elif wpm > 180:
        feedback = "Try slowing down for clarity"
    else:
        feedback = "Good speaking overall"

    # scoring
    score = 10

    if filler_count > 5:
        score -= 2

    if word_count < 15:
        score -= 2

    if wpm < 100:
        score -= 1
    elif wpm > 180:
        score -= 1

    score = max(score, 0)

    return {
        "word_count": word_count,
        "filler_count": filler_count,
        "wpm": round(wpm, 2),
        "feedback": feedback,
        "score": score
    }