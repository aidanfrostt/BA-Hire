// ============================================================
// POST /api/call/recording
// Twilio recording status callback — stores recording URL
// ============================================================

export async function POST(request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("sessionId");

  try {
    const formData = await request.formData();
    const recordingUrl = formData.get("RecordingUrl");
    const recordingStatus = formData.get("RecordingStatus");

    if (sessionId && global.activeInterviews?.[sessionId] && recordingUrl) {
      global.activeInterviews[sessionId].recordingUrl = recordingUrl;
    }
  } catch (e) {
    console.error("Recording callback error:", e);
  }

  return new Response("OK", { status: 200 });
}
