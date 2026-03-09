// ============================================================
// POST /api/call
// Initiates a Twilio outbound call that connects to the
// Go WebSocket server via Media Streams for real-time AI interview.
// ============================================================

import twilio from "twilio";

export async function POST(request) {
  try {
    const { phone, questions, candidateName } = await request.json();

    if (!phone) {
      return Response.json({ error: "Phone number is required" }, { status: 400 });
    }

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
    const voiceServerUrl = process.env.VOICE_SERVER_URL || "ws://localhost:8081";

    if (!accountSid || accountSid === "your_account_sid_here") {
      return Response.json(
        { error: "Twilio credentials not configured. Add your Account SID, Auth Token, and phone number to .env.local" },
        { status: 500 }
      );
    }

    // Generate a unique session ID
    const sessionId = Date.now().toString(36) + Math.random().toString(36).slice(2);

    // Register the session with the Go voice server
    try {
      const voiceHttpUrl = voiceServerUrl.replace("ws://", "http://").replace("wss://", "https://");
      await fetch(`${voiceHttpUrl}/create-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          questions: questions || [],
          candidateName: candidateName || "Candidate",
        }),
      });
    } catch (e) {
      return Response.json(
        { error: "Voice server not running. Start the Go server: cd server && go run ." },
        { status: 500 }
      );
    }

    const client = twilio(accountSid, authToken);

    // Create the call — TwiML connects to the Go WebSocket via Media Streams
    const call = await client.calls.create({
      to: phone,
      from: fromNumber,
      twiml: `<Response>
        <Connect>
          <Stream url="${voiceServerUrl}/media-stream">
            <Parameter name="sessionId" value="${sessionId}" />
          </Stream>
        </Connect>
      </Response>`,
      statusCallback: `${baseUrl}/api/call/status?sessionId=${sessionId}`,
      statusCallbackEvent: ["completed", "failed", "no-answer"],
    });

    return Response.json({
      callSid: call.sid,
      sessionId,
      questionsCount: questions?.length || 0,
    });
  } catch (error) {
    console.error("Call initiation error:", error);
    return Response.json(
      { error: "Failed to initiate call: " + error.message },
      { status: 500 }
    );
  }
}
