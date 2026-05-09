def analyze_speech(transcript, duration):

    words = transcript.split()
    word_count = len(words)

    wpm = (word_count / duration) * 60 if duration > 0 else 0

    if duration < 2:
        wpm = 0

    fillers = ["um", "uh", "like", "you know", "basically"]

    filler_count = sum(transcript.lower().count(f) for f in fillers)

    feedback = []

    # ---------- SPEAKING SPEED ----------

    if wpm < 100:
        feedback.append("Try speaking slightly faster.")
    elif wpm > 180:
        feedback.append("Try slowing down for better clarity.")
    else:
        feedback.append("Good speaking speed.")

    # ---------- ANSWER LENGTH ----------

    if word_count < 5:
        feedback.append("Try speaking for a longer duration.")
    elif word_count < 15:
        feedback.append("Your response was decent but could be more detailed.")
    else:
        feedback.append("Your response was detailed and meaningful.")

    # ---------- FILLERS ----------

    if filler_count > 5:
        feedback.append("Reduce filler words to sound more confident.")
    else:
        feedback.append("Good fluency and confidence.")

    # ---------- SCORE ----------

    score = 10

    if filler_count > 5:
        score -= 2

    if word_count < 15:
        score -= 2

    if wpm < 100 or wpm > 180:
        score -= 1

    score = max(score, 0)

    return {
        "word_count": word_count,
        "filler_count": filler_count,
        "wpm": round(wpm, 2),
        "feedback": " ".join(feedback),
        "score": score
    }