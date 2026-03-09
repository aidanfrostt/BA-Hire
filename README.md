# BA Hire — Brand Ambassador AI Hiring Platform

BA Hire is a modern, proof-of-concept web application for hiring brand ambassadors. It features a complete sign-up flow, resume parsing (mocked), behavioral assessment, and a **real-time AI voice interviewer** that physically calls the candidate's phone to conduct conversational interviews.

## System Architecture

The project consists of two distinct components that work together securely:

1. **Frontend Application (Next.js)**
   - Modern React framework with App Router
   - Premium glassmorphic UI, responsive design
   - Handles the candidate onboarding flow, mock data collection, and scoring display

2. **Real-Time Voice Server (Go)**
   - Ultra low-latency WebSocket server managing Twilio Media Streams
   - Concurrent pipeline processing for Speech-to-Text (STT), Large Language Models (LLM), and Text-to-Speech (TTS)
   - Handles the actual conversational AI during the phone call

---

## Deployment Guide

Because the architecture requires a long-running WebSocket connection for the real-time audio pipeline, **you cannot deploy the entire system to a single serverless platform like Netlify.** 

Serverless platforms (Vercel, Netlify) enforce execution timeouts (e.g., 10-60 seconds) and drop long-running WebSockets, which will instantly disconnect the phone interview.

### Step 1: Deploying the Frontend (Netlify or Vercel)

The Next.js application is fully compatible with Netlify and Vercel.

1. Push this repository to GitHub.
2. Connect the repository to Netlify or Vercel.
3. Configure the following **Environment Variables** in the Netlify/Vercel dashboard:
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_PHONE_NUMBER` (must include country code, e.g., +1234567890)
   - `NEXT_PUBLIC_BASE_URL` (the production URL of your Netlify site)
   - `VOICE_SERVER_URL` (the `wss://...` URL of your deployed Go backend — see below)
4. Deploy the frontend.

### Step 2: Deploying the Voice Server (VPS or Persistent PaaS)

The Go voice server (`/server`) must be deployed to a platform that supports persistent processes and WebSockets, such as **Render (Web Service)**, **Fly.io**, **DigitalOcean App Platform**, or an **AWS / EC2 VPS**.

1. Create a new service on your chosen platform pointing to the `/server` directory.
2. Build command: `go build -o bahire-voice .`
3. Run command: `./bahire-voice`
4. Configure the following **Environment Variables** on the backend platform:
   - `STT_PROVIDER=deepgram`
   - `STT_API_KEY` (Your Deepgram API key)
   - `LLM_PROVIDER=gemini`
   - `GEMINI_API_KEY` (Your Google Gemini API key)
   - `TTS_PROVIDER=deepgram`
   - `TTS_API_KEY` (Your Deepgram API key)
   - `VOICE_SERVER_PORT=8080` (or whichever port your platform binds to)
5. Once deployed, take the secure WebSocket URL (e.g., `wss://your-backend-app.onrender.com`) and add it as the `VOICE_SERVER_URL` environment variable in your **Frontend** (Netlify/Vercel) deployment.

---

## Local Development

If you wish to run the full stack locally:

1. Copy `.env.example` (or the provided `.env`) to `.env.local` globally, and `.env` inside `/server`.
2. Populate the keys with actual credentials.

**Start the Next.js Frontend:**
```bash
npm install
npm run dev
```
*(Runs on http://localhost:3000)*

**Start the Go Voice Server:**
```bash
cd server
go run .
```
*(Runs on port 8081)*

**Expose the local server to the internet for Twilio:**
Twilio requires a public URL to connect the call. Use `ngrok` (or a similar tunneling service) to expose port 8081:
```bash
ngrok http 8081
```

Take the `https://...ngrok.app` URL, convert it to `wss://...ngrok.app`, and set it as your `VOICE_SERVER_URL` in `.env.local`. Restart Next.js.
