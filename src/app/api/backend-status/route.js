import { NextResponse } from "next/server";

export async function GET() {
  const voiceUrl = process.env.VOICE_SERVER_URL;
  
  if (!voiceUrl) {
    return NextResponse.json({ running: false });
  }

  // Convert WebSocket URL to HTTP URL for the health check
  // wss://... -> https://.../health
  // ws://... -> http://.../health
  const httpUrl = voiceUrl.replace(/^ws/, "http") + "/health";

  try {
    // 2-second timeout so the UI doesn't hang
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    
    const res = await fetch(httpUrl, { signal: controller.signal });
    clearTimeout(timeoutId);
    
    if (res.ok) {
      return NextResponse.json({ running: true });
    }
    return NextResponse.json({ running: false });
  } catch (err) {
    // Network error, connection refused, or timeout
    return NextResponse.json({ running: false });
  }
}
