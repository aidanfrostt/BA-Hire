// ============================================================
// BA Hire — Real-Time AI Interviewer Server
//
// Ultra-low-latency WebSocket server that bridges Twilio Media
// Streams with a streaming STT → LLM → TTS pipeline.
//
// Architecture:
//   Twilio ←→ WebSocket ←→ Pipeline
//                              ├── STT (speech-to-text, streaming)
//                              ├── LLM (AI thinking, streaming)
//                              └── TTS (text-to-speech, streaming)
//
// All three pipeline stages run concurrently via Go channels,
// overlapping processing for minimum end-to-end latency.
// ============================================================

package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"sync"
	"time"

	"github.com/gorilla/websocket"
	"github.com/joho/godotenv"
)

// ── Config ──

type Config struct {
	Port         string
	STTProvider  string // "deepgram", "whisper", "google", or custom
	STTKey       string
	LLMProvider  string // "gemini", "openai", or custom
	LLMKey       string
	TTSProvider  string // "elevenlabs", "deepgram", "google", or custom
	TTSKey       string
	TTSVoice     string
	SystemPrompt string
}

func loadConfig() Config {
	_ = godotenv.Load("../.env.local")

	c := Config{
		Port:        getEnv("VOICE_SERVER_PORT", "8081"),
		STTProvider: getEnv("STT_PROVIDER", "deepgram"),
		STTKey:      getEnv("STT_API_KEY", ""),
		LLMProvider: getEnv("LLM_PROVIDER", "gemini"),
		LLMKey:      getEnv("LLM_API_KEY", os.Getenv("GEMINI_API_KEY")),
		TTSProvider: getEnv("TTS_PROVIDER", "elevenlabs"),
		TTSKey:      getEnv("TTS_API_KEY", ""),
		TTSVoice:    getEnv("TTS_VOICE", ""),
		SystemPrompt: getEnv("INTERVIEW_SYSTEM_PROMPT", `You are Alex, a chill and friendly interviewer on a phone call for a brand ambassador job. Talk like a real person — casual, warm, brief.

RULES (follow strictly):
- Reply in ONE sentence only. Maximum 15 words. This is critical for voice quality.
- Start with a quick reaction to what they said: "Nice!" "Love that." "Oh cool." "Got it."
- Then either ask a follow-up about what they just said, OR move to the next prepared question.
- Use casual language. Contractions always. No corporate speak.
- If they're vague: "Can you give me an example?" 
- When done with all questions: "Awesome, that's all I've got! Thanks so much, we'll be in touch."
- NEVER be longer than one sentence. Ever.`),
	}
	return c
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

// ── Session ──
// Tracks state for a single interview call

type Session struct {
	mu              sync.Mutex
	ID              string
	StreamSID       string
	Questions       []string
	CandidateName   string
	Transcript      []TranscriptEntry
	CurrentQuestion int
	StartTime       time.Time
	AudioBuffer     []byte
	SilenceStart    time.Time
	Speaking        bool
	Done            bool
}

type TranscriptEntry struct {
	Role      string    `json:"role"` // "interviewer" or "candidate"
	Text      string    `json:"text"`
	Timestamp time.Time `json:"timestamp"`
}

// In-memory session store
var (
	sessions   = make(map[string]*Session)
	sessionsMu sync.RWMutex
)

// ── Twilio Media Stream Messages ──

type TwilioMessage struct {
	Event     string          `json:"event"`
	Start     *TwilioStart    `json:"start,omitempty"`
	Media     *TwilioMedia    `json:"media,omitempty"`
	Stop      *TwilioStop     `json:"stop,omitempty"`
	StreamSID string          `json:"streamSid,omitempty"`
	Mark      *TwilioMark     `json:"mark,omitempty"`
}

type TwilioStart struct {
	StreamSID    string            `json:"streamSid"`
	AccountSID   string            `json:"accountSid"`
	CallSID      string            `json:"callSid"`
	CustomParams map[string]string `json:"customParameters"`
}

type TwilioMedia struct {
	Track     string `json:"track"`
	Chunk     string `json:"chunk"`
	Timestamp string `json:"timestamp"`
	Payload   string `json:"payload"` // base64 mulaw audio
}

type TwilioStop struct {
	AccountSID string `json:"accountSid"`
	CallSID    string `json:"callSid"`
}

type TwilioMark struct {
	Name string `json:"name"`
}

// ── WebSocket Upgrader ──

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
}

// ── Main ──

func main() {
	cfg := loadConfig()

	log.Println("═══════════════════════════════════════════")
	log.Println("  BA Hire — Real-Time AI Interviewer")
	log.Println("═══════════════════════════════════════════")
	log.Printf("  Port:  %s", cfg.Port)
	log.Printf("  STT:   %s", cfg.STTProvider)
	log.Printf("  LLM:   %s", cfg.LLMProvider)
	log.Printf("  TTS:   %s", cfg.TTSProvider)
	log.Println("═══════════════════════════════════════════")

	// Validate API keys
	if cfg.STTKey == "" {
		log.Println("⚠️  STT_API_KEY not set — STT won't work")
	}
	if cfg.LLMKey == "" {
		log.Println("⚠️  LLM_API_KEY not set — LLM won't work")
	}
	if cfg.TTSKey == "" {
		log.Println("⚠️  TTS_API_KEY not set — TTS won't work")
	}

	// Create pipeline
	pipeline := NewPipeline(cfg)

	// Routes
	http.HandleFunc("/media-stream", func(w http.ResponseWriter, r *http.Request) {
		handleMediaStream(w, r, pipeline, cfg)
	})

	// Health check
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
	})

	// Session info (for the Next.js frontend to query)
	http.HandleFunc("/session", func(w http.ResponseWriter, r *http.Request) {
		handleSessionQuery(w, r)
	})

	// Create interview session
	http.HandleFunc("/create-session", func(w http.ResponseWriter, r *http.Request) {
		handleCreateSession(w, r)
	})

	log.Printf("🎙  Server listening on :%s", cfg.Port)
	if err := http.ListenAndServe(":"+cfg.Port, nil); err != nil {
		log.Fatal(err)
	}
}

// ── HTTP Handlers ──

func handleCreateSession(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		http.Error(w, "POST only", 405)
		return
	}

	var req struct {
		SessionID     string   `json:"sessionId"`
		Questions     []string `json:"questions"`
		CandidateName string   `json:"candidateName"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), 400)
		return
	}

	session := &Session{
		ID:            req.SessionID,
		Questions:     req.Questions,
		CandidateName: req.CandidateName,
		StartTime:     time.Now(),
	}

	sessionsMu.Lock()
	sessions[req.SessionID] = session
	sessionsMu.Unlock()

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	json.NewEncoder(w).Encode(map[string]string{"status": "created", "sessionId": req.SessionID})
}

func handleSessionQuery(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Content-Type", "application/json")

	sessionID := r.URL.Query().Get("id")
	sessionsMu.RLock()
	session, exists := sessions[sessionID]
	sessionsMu.RUnlock()

	if !exists {
		json.NewEncoder(w).Encode(map[string]interface{}{"status": "not-found"})
		return
	}

	session.mu.Lock()
	defer session.mu.Unlock()

	// Build transcript string
	transcriptText := ""
	for _, entry := range session.Transcript {
		if entry.Role == "interviewer" {
			transcriptText += fmt.Sprintf("Interviewer: %s\n", entry.Text)
		} else {
			transcriptText += fmt.Sprintf("Candidate: %s\n", entry.Text)
		}
	}

	status := "in-progress"
	if session.Done {
		status = "completed"
	}

	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":       status,
		"transcript":   transcriptText,
		"questionsDone": session.CurrentQuestion,
		"totalQuestions": len(session.Questions),
	})
}

// ── WebSocket Handler ──

func handleMediaStream(w http.ResponseWriter, r *http.Request, pipeline *Pipeline, cfg Config) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("❌ WebSocket upgrade error: %v", err)
		return
	}
	defer conn.Close()

	log.Println("📞 New Twilio Media Stream connection")

	var session *Session
	var streamSID string

	// Channels for the pipeline
	audioIn := make(chan []byte, 200)     // Raw audio from Twilio
	audioOut := make(chan []byte, 200)    // Processed audio to Twilio
	sttOut := make(chan string, 10)       // Raw STT output
	llmIn := make(chan string, 10)        // STT text after recording transcript
	llmOut := make(chan string, 10)       // Raw LLM output
	ttsIn := make(chan string, 10)        // LLM text after recording transcript
	done := make(chan struct{})

	// Start pipeline goroutines
	go pipeline.RunSTT(audioIn, sttOut, done)
	go pipeline.RunLLM(llmIn, llmOut, func() string {
		if session == nil {
			return ""
		}
		return session.CandidateName
	}, func() []string {
		if session == nil {
			return nil
		}
		return session.Questions
	}, func() []TranscriptEntry {
		if session == nil {
			return nil
		}
		session.mu.Lock()
		defer session.mu.Unlock()
		t := make([]TranscriptEntry, len(session.Transcript))
		copy(t, session.Transcript)
		return t
	}, cfg, done)
	go pipeline.RunTTS(ttsIn, audioOut, done)

	// Transcript recording: intercept STT output to record candidate speech
	go func() {
		for {
			select {
			case text, ok := <-sttOut:
				if !ok {
					close(llmIn)
					return
				}
				// Record candidate speech in transcript
				if session != nil && text != "" {
					session.mu.Lock()
					session.Transcript = append(session.Transcript, TranscriptEntry{
						Role:      "candidate",
						Text:      text,
						Timestamp: time.Now(),
					})
					session.mu.Unlock()
					log.Printf("📝 Recorded candidate: \"%s\"", text)
				}
				// Forward to LLM
				select {
				case llmIn <- text:
				case <-done:
					return
				}
			case <-done:
				return
			}
		}
	}()

	// Transcript recording: intercept LLM output to record AI responses
	go func() {
		for {
			select {
			case text, ok := <-llmOut:
				if !ok {
					close(ttsIn)
					return
				}
				// Record AI response in transcript
				if session != nil && text != "" {
					session.mu.Lock()
					session.Transcript = append(session.Transcript, TranscriptEntry{
						Role:      "interviewer",
						Text:      text,
						Timestamp: time.Now(),
					})
					session.CurrentQuestion++
					session.mu.Unlock()
					log.Printf("📝 Recorded interviewer: \"%s\"", text)
				}
				// Forward to TTS
				select {
				case ttsIn <- text:
				case <-done:
					return
				}
			case <-done:
				return
			}
		}
	}()

	// Send audio back to Twilio
	go func() {
		for {
			select {
			case audio := <-audioOut:
				if streamSID == "" || conn == nil {
					continue
				}
				// Send media message back to Twilio
				msg := map[string]interface{}{
					"event":     "media",
					"streamSid": streamSID,
					"media": map[string]string{
						"payload": encodeBase64(audio),
					},
				}
				data, _ := json.Marshal(msg)
				if err := conn.WriteMessage(websocket.TextMessage, data); err != nil {
					log.Printf("❌ Error sending audio to Twilio: %v", err)
					return
				}
			case <-done:
				return
			}
		}
	}()

	// Read messages from Twilio
	for {
		_, message, err := conn.ReadMessage()
		if err != nil {
			log.Printf("📴 WebSocket closed: %v", err)
			break
		}

		var msg TwilioMessage
		if err := json.Unmarshal(message, &msg); err != nil {
			continue
		}

		switch msg.Event {
		case "connected":
			log.Println("✅ Twilio Media Stream connected")

		case "start":
			streamSID = msg.Start.StreamSID
			callSID := msg.Start.CallSID
			sessionID := msg.Start.CustomParams["sessionId"]
			log.Printf("🎙  Stream started: %s (call: %s, session: %s)", streamSID, callSID, sessionID)

			// Find or create session
			sessionsMu.RLock()
			session = sessions[sessionID]
			sessionsMu.RUnlock()

			if session == nil {
				session = &Session{
					ID:        sessionID,
					StartTime: time.Now(),
				}
				sessionsMu.Lock()
				sessions[sessionID] = session
				sessionsMu.Unlock()
			}
			session.StreamSID = streamSID

			// Send greeting — keep it short so TTS sounds natural
			name := session.CandidateName
			if name == "" {
				name = "there"
			}
			var greeting string
			if len(session.Questions) > 0 {
				greeting = fmt.Sprintf("Hey %s! Thanks so much for hopping on this call. I'm Alex and I'll be chatting with you today about the brand ambassador role. So let's just dive in. %s", name, session.Questions[0])
				session.mu.Lock()
				session.Transcript = append(session.Transcript, TranscriptEntry{
					Role: "interviewer",
					Text: greeting,
					Timestamp: time.Now(),
				})
				session.CurrentQuestion = 1
				session.mu.Unlock()
			} else {
				greeting = fmt.Sprintf("Hi %s, thanks for interviewing with us. Tell me about yourself and what draws you to brand ambassador work.", name)
				session.mu.Lock()
				session.Transcript = append(session.Transcript, TranscriptEntry{
					Role: "interviewer",
					Text: greeting,
					Timestamp: time.Now(),
				})
				session.mu.Unlock()
			}
			log.Printf("🗣️  Greeting: \"%s\"", greeting)
			ttsIn <- greeting

		case "media":
			if msg.Media != nil && msg.Media.Track == "inbound" {
				audio := decodeBase64(msg.Media.Payload)
				if len(audio) > 0 {
					select {
					case audioIn <- audio:
					default:
						// Drop if buffer full
					}
				}
			}

		case "mark":
			if msg.Mark != nil {
				log.Printf("📍 Mark: %s", msg.Mark.Name)
			}

		case "stop":
			log.Println("📴 Stream stopped")
			if session != nil {
				session.mu.Lock()
				session.Done = true
				session.mu.Unlock()
			}
			close(done)
			return
		}
	}

	close(done)
	if session != nil {
		session.mu.Lock()
		session.Done = true
		session.mu.Unlock()
	}
}
