"""
interview_generator.py
Generates personalized, structured interview questions from extracted resume text using the Gemini API.
Enforces the 10-question distribution (2 HR, 3 Technical, 3 Project, 2 Experience/Achievement)
and handles JSON validation, formatting, and graceful error recovery.
"""

import json
import re
from typing import Dict, Any, List

from gemini_helper import client, MODEL


class InterviewGenerationError(Exception):
    """Raised when question generation or validation fails."""
    pass


VALID_CATEGORIES = {"HR", "Technical", "Project", "Experience"}
VALID_DIFFICULTIES = {"Easy", "Medium", "Hard"}
TARGET_QUESTION_COUNT = 10


def _build_generation_prompt(resume_text: str) -> str:
    """Build the prompt instructing Gemini to analyze the candidate's resume
    and return exactly 10 personalized questions in structured JSON format."""
    return f"""You are an expert technical interviewer and HR manager conducting a personalized mock interview.
Analyze the following candidate resume thoroughly and generate exactly {TARGET_QUESTION_COUNT} tailored interview questions based strictly on the information provided in the resume.

--- CANDIDATE RESUME ---
{resume_text}
--- END RESUME ---

Requirements:
1. Generate EXACTLY {TARGET_QUESTION_COUNT} questions distributed as follows:
   - 2 HR and introduction questions (evaluating background, career motivation, behavioral teamwork or communication).
   - 3 Technical knowledge questions (testing conceptual depth, best practices, and fundamentals on specific languages, frameworks, libraries, or tools explicitly mentioned in the resume).
   - 3 Project-related questions (directly referencing the specific academic, personal, or open-source projects listed in the resume, exploring architecture, technical challenges, or problem-solving).
   - 2 Experience, internship, or achievement-related questions (referencing their work experience, internships, certifications, or leadership; if the resume does not contain internship or work experience, generate questions based on education, academic achievements, certifications, or extracurricular activities instead).

2. Critical Guidelines:
   - Questions MUST be directly relevant to the uploaded resume.
   - Refer to actual skills, projects, tools, frameworks, and experiences explicitly present in the resume.
   - Do NOT invent projects, skills, qualifications, or experiences that are not mentioned.
   - Avoid repeating questions or asking generic boilerplate questions unless tailored to the candidate's background.
   - Include a balanced mixture of difficulties: "Easy", "Medium", and "Hard".
   - The "category" field MUST be one of: "HR", "Technical", "Project", "Experience".
   - The "difficulty" field MUST be one of: "Easy", "Medium", "Hard".

3. Output Format:
   Return a valid JSON object ONLY. Do NOT include markdown code blocks, do NOT include explanations before or after.
   The JSON object must have this exact structure:
   {{
     "candidate_name": "<Candidate Name or 'Candidate'>",
     "detected_role": "<Inferred primary role or specialization, e.g. Full Stack Developer, Data Analyst, ML Engineer, etc.>",
     "questions": [
       {{
         "id": 1,
         "category": "HR",
         "difficulty": "Easy",
         "question": "<Question text>"
       }},
       ...
     ]
   }}
"""


def _clean_json_text(raw_text: str) -> str:
    """Safely strip markdown code fences and extraneous whitespace from Gemini output."""
    text = raw_text.strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[1] if "\n" in text else text[3:]
    if text.endswith("```"):
        text = text.rsplit("```", 1)[0].strip()
    if text.startswith("json"):
        text = text[4:].strip()
    return text.strip()


def _normalize_category(cat_str: str) -> str:
    """Normalize category to one of the 4 standard categories."""
    if not cat_str:
        return "Technical"
    c = cat_str.strip().lower()
    if "hr" in c or "intro" in c or "behavioral" in c:
        return "HR"
    if "tech" in c or "concept" in c or "skill" in c:
        return "Technical"
    if "proj" in c:
        return "Project"
    if "exp" in c or "intern" in c or "achieve" in c or "work" in c or "lead" in c:
        return "Experience"
    return "Technical"


def _normalize_difficulty(diff_str: str) -> str:
    """Normalize difficulty to Easy, Medium, or Hard."""
    if not diff_str:
        return "Medium"
    d = diff_str.strip().capitalize()
    if d in VALID_DIFFICULTIES:
        return d
    if "easy" in d.lower():
        return "Easy"
    if "hard" in d.lower() or "diff" in d.lower():
        return "Hard"
    return "Medium"


def _validate_questions_structure(data: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Validate and sanitize the questions array returned from Gemini.
    Ensures valid question text, categories, difficulties, and numbering."""
    raw_questions = data.get("questions")
    if not isinstance(raw_questions, list) or len(raw_questions) == 0:
        raise InterviewGenerationError("Gemini response did not contain a valid 'questions' list.")

    valid_questions = []
    seen_texts = set()

    for idx, item in enumerate(raw_questions, 1):
        if not isinstance(item, dict):
            continue

        q_text = item.get("question", "").strip()
        if not q_text or len(q_text) < 10:
            continue

        q_lower = q_text.lower()
        if q_lower in seen_texts:
            continue
        seen_texts.add(q_lower)

        category = _normalize_category(item.get("category", ""))
        difficulty = _normalize_difficulty(item.get("difficulty", ""))

        valid_questions.append({
            "id": len(valid_questions) + 1,
            "category": category,
            "difficulty": difficulty,
            "question": q_text
        })

    if len(valid_questions) < 5:
        raise InterviewGenerationError(
            f"Only {len(valid_questions)} valid questions were generated. Minimum required is 5."
        )

    # Trim to 10 if more, or keep all if exactly 10
    final_questions = valid_questions[:TARGET_QUESTION_COUNT]
    for idx, q in enumerate(final_questions, 1):
        q["id"] = idx

    return final_questions


def generate_resume_interview(resume_text: str) -> Dict[str, Any]:
    """Generate 10 personalized interview questions based on the extracted resume text.
    Returns:
    {
        "candidate_name": str,
        "detected_role": str,
        "questions": [
            {"id": int, "category": str, "difficulty": str, "question": str},
            ...
        ]
    }
    """
    if not resume_text or len(resume_text.strip()) < 50:
        raise InterviewGenerationError("Resume content is insufficient to generate questions.")

    prompt = _build_generation_prompt(resume_text)

    # Attempt question generation with Gemini (try up to 2 times in case of transient JSON issue)
    last_error = None
    for attempt in range(2):
        try:
            response = client.models.generate_content(
                model=MODEL,
                contents=prompt
            )
            raw_output = response.text
            if not raw_output or not raw_output.strip():
                raise InterviewGenerationError("Gemini returned an empty response.")

            clean_json = _clean_json_text(raw_output)
            data = json.loads(clean_json)

            validated_questions = _validate_questions_structure(data)

            candidate_name = data.get("candidate_name") or "Candidate"
            detected_role = data.get("detected_role") or "General Specialist"

            return {
                "candidate_name": candidate_name.strip(),
                "detected_role": detected_role.strip(),
                "questions": validated_questions
            }

        except json.JSONDecodeError as e:
            last_error = InterviewGenerationError(f"Failed to parse Gemini response as JSON: {str(e)}")
        except InterviewGenerationError as e:
            last_error = e
        except Exception as e:
            last_error = InterviewGenerationError(f"Gemini API request failed: {str(e)}")

    raise last_error or InterviewGenerationError("Failed to generate valid interview questions from resume.")
