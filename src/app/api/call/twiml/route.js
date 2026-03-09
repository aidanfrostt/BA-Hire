// ============================================================
// POST /api/call/twiml
// Returns TwiML instructions for the phone interview.
// Asks questions one at a time, gathers speech responses,
// and loops through all questions.
// ============================================================

import { NextResponse } from "next/server";

export async function POST(request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("sessionId");
  const questionIndex = parseInt(url.searchParams.get("questionIndex") || "0");
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

  // Get form data (Twilio sends responses as form data)
  let speechResult = null;
  try {
    const formData = await request.formData();
    speechResult = formData.get("SpeechResult");
  } catch (e) {
    // No speech result on first call
  }

  const session = global.activeInterviews?.[sessionId];

  if (!session) {
    // Session not found — say goodbye
    return new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?>
      <Response>
        <Say voice="Polly.Joanna">I'm sorry, there was a technical issue. Please try again later. Goodbye.</Say>
        <Hangup/>
      </Response>`,
      { headers: { "Content-Type": "text/xml" } }
    );
  }

  // Store the speech result from previous question
  if (speechResult && questionIndex > 0) {
    session.responses.push({
      questionIndex: questionIndex - 1,
      question: session.questions[questionIndex - 1],
      answer: speechResult,
    });
    session.transcript += `\nQ${questionIndex}: ${session.questions[questionIndex - 1]}\nCandidate: ${speechResult}\n`;
  }

  session.status = "in-progress";

  // Check if we have more questions
  if (questionIndex >= session.questions.length) {
    // All questions done — wrap up
    session.status = "call-complete";
    session.transcript += "\n--- Interview Complete ---\n";

    return new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?>
      <Response>
        <Say voice="Polly.Joanna">Thank you so much for your responses, ${session.candidateName}. That concludes our interview. We'll analyze your responses and you'll see your results on screen shortly. Have a great day!</Say>
        <Hangup/>
      </Response>`,
      { headers: { "Content-Type": "text/xml" } }
    );
  }

  // Ask the next question
  const question = session.questions[questionIndex];
  const intro = questionIndex === 0
    ? `Hi ${session.candidateName}! This is the BA Hire AI interviewer. I'll ask you ${session.questions.length} quick questions about your brand ambassador experience. Please answer naturally and conversationally. Let's begin. `
    : "Great, thank you. Next question. ";

  const nextUrl = `${baseUrl}/api/call/twiml?sessionId=${sessionId}&questionIndex=${questionIndex + 1}`;

  return new NextResponse(
    `<?xml version="1.0" encoding="UTF-8"?>
    <Response>
      <Say voice="Polly.Joanna">${intro}${question}</Say>
      <Gather input="speech" timeout="15" speechTimeout="3" action="${nextUrl}" method="POST">
        <Say voice="Polly.Joanna">Please go ahead.</Say>
      </Gather>
      <Say voice="Polly.Joanna">I didn't catch that. Let me repeat the question.</Say>
      <Redirect method="POST">${baseUrl}/api/call/twiml?sessionId=${sessionId}&amp;questionIndex=${questionIndex}</Redirect>
    </Response>`,
    { headers: { "Content-Type": "text/xml" } }
  );
}

// Also handle GET for Twilio initial request
export async function GET(request) {
  return POST(request);
}
