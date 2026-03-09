// ============================================================
// POST /api/interview/generate
// Uses Gemini to generate personalized interview questions
// based on the candidate's resume and quiz answers.
// ============================================================

import { GoogleGenerativeAI } from "@google/generative-ai";
import { behavioralQuestions } from "../../../lib/mockData";

export async function POST(request) {
  try {
    const { resume, quizAnswers, quizSkipped, name } = await request.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      // Fallback: return generic questions if no API key
      return Response.json({
        questions: [
          `Hi ${name}, tell me about yourself and what draws you to brand ambassador work.`,
          "Describe a time you had to represent something you weren't initially familiar with. How did you handle it?",
          "How would you engage a crowd that seems uninterested at your booth?",
          "What's your approach to learning about a new product before an event?",
          "Tell me about a time you turned a negative customer interaction into a positive one.",
        ],
        source: "fallback",
      });
    }

    // Build context from resume & quiz
    let context = `Candidate name: ${name}\n\n`;

    if (resume?.experiences?.length) {
      context += "WORK EXPERIENCE:\n";
      resume.experiences.forEach((exp) => {
        if (exp.title || exp.company) {
          context += `- ${exp.title || "Unknown role"} at ${exp.company || "Unknown company"} (${exp.years || "?"} years): ${exp.description || "No description"}\n`;
        }
      });
      context += "\n";
    }

    if (resume?.skills) context += `SKILLS: ${resume.skills}\n`;
    if (resume?.education) context += `EDUCATION: ${resume.education}\n\n`;

    if (!quizSkipped && quizAnswers) {
      context += "BEHAVIORAL QUIZ RESPONSES:\n";
      quizAnswers.forEach((weight, i) => {
        if (weight !== null && behavioralQuestions[i]) {
          const q = behavioralQuestions[i];
          const selected = q.options.find((o) => o.weight === weight);
          if (selected) {
            context += `Q: ${q.question}\nA: ${selected.text} (confidence: ${weight}/5)\n`;
          }
        }
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `You are an AI interviewer for a brand ambassador hiring platform. Generate exactly 5 conversational interview questions for a phone interview. The questions should:

1. Be warm, professional, and conversational (not robotic)
2. Probe the candidate's suitability for brand ambassador roles
3. Reference specific details from their resume and quiz answers when available
4. Test their communication skills, enthusiasm, and ability to think on their feet
5. Include at least one question that challenges them or asks about potential weaknesses
6. Be designed for a phone conversation — natural-sounding, not like a written test

${quizSkipped ? "NOTE: The candidate skipped the behavioral quiz, so ask more general brand ambassador questions." : ""}

CANDIDATE PROFILE:
${context}

Return ONLY a JSON array of 5 question strings, no other text. Example format:
["Question 1?", "Question 2?", "Question 3?", "Question 4?", "Question 5?"]`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();

    // Parse the JSON array from the response
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error("Failed to parse Gemini response");
    }

    const questions = JSON.parse(jsonMatch[0]);

    return Response.json({ questions, source: "gemini" });
  } catch (error) {
    console.error("Interview generation error:", error);
    return Response.json(
      { error: "Failed to generate interview questions: " + error.message },
      { status: 500 }
    );
  }
}
