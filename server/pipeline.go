// ============================================================
// Pipeline — Concurrent STT → LLM → TTS processing
//
// Each stage runs in its own goroutine, connected via Go channels.
// This means STT can be transcribing while LLM is generating
// while TTS is speaking — maximum overlap, minimum latency.
// ============================================================

package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"math"
	"net/http"
	"strings"
	"time"
)

// Pipeline holds the initialized API clients
type Pipeline struct {
	cfg Config
}

func NewPipeline(cfg Config) *Pipeline {
	return &Pipeline{cfg: cfg}
}

// ── STT Stage ──
// Uses energy-based Voice Activity Detection (VAD) to detect
// when the user is speaking vs silent. Only sends audio for
// transcription once a speech segment ends.

func (p *Pipeline) RunSTT(audioIn <-chan []byte, textOut chan<- string, done <-chan struct{}) {
	defer close(textOut)

	var buffer []byte
	speaking := false
	silenceFrames := 0
	speechFrames := 0

	// Tuning parameters
	energyThreshold := 50.0    // mulaw energy threshold for speech detection
	silenceRequired := 12      // ~1.2s of silence to end utterance (at 100ms frames)
	speechRequired := 3        // ~300ms of speech to start utterance
	minUtteranceBytes := 4000  // ~500ms minimum utterance to transcribe

	ticker := time.NewTicker(100 * time.Millisecond)
	defer ticker.Stop()

	// Collect audio data between ticks
	var frameBuf []byte

	for {
		select {
		case audio, ok := <-audioIn:
			if !ok {
				// Channel closed, transcribe remaining
				if len(buffer) > minUtteranceBytes {
					log.Printf("🎤 STT: transcribing final buffer (%d bytes)", len(buffer))
					text := p.transcribe(buffer)
					if text != "" {
						textOut <- text
					}
				}
				return
			}
			frameBuf = append(frameBuf, audio...)

		case <-ticker.C:
			if len(frameBuf) == 0 {
				continue
			}

			// Calculate energy of this frame
			energy := calculateMulawEnergy(frameBuf)
			isSpeech := energy > energyThreshold

			if isSpeech {
				speechFrames++
				silenceFrames = 0
			} else {
				silenceFrames++
				speechFrames = 0
			}

			if !speaking {
				// Not yet speaking — wait for enough speech frames
				if speechFrames >= speechRequired {
					speaking = true
					log.Printf("🎤 VAD: speech detected (energy: %.1f)", energy)
					buffer = append(buffer, frameBuf...)
				}
			} else {
				// Currently speaking — accumulate audio
				buffer = append(buffer, frameBuf...)

				// Check if silence has been long enough to end utterance
				if silenceFrames >= silenceRequired && len(buffer) > minUtteranceBytes {
					speaking = false
					log.Printf("🎤 VAD: silence detected, transcribing %d bytes", len(buffer))

					text := p.transcribe(buffer)
					buffer = nil
					speechFrames = 0
					silenceFrames = 0

					if text != "" {
						log.Printf("🎤 STT: \"%s\"", text)
						textOut <- text
					}
				}
			}

			frameBuf = nil

		case <-done:
			return
		}
	}
}

// calculateMulawEnergy computes the RMS energy of mulaw-encoded audio
func calculateMulawEnergy(data []byte) float64 {
	if len(data) == 0 {
		return 0
	}
	var sum float64
	for _, b := range data {
		sample := float64(mulawDecode(b))
		sum += sample * sample
	}
	return math.Sqrt(sum / float64(len(data)))
}

// transcribe sends audio to the configured STT provider
func (p *Pipeline) transcribe(audio []byte) string {
	if p.cfg.STTKey == "" {
		return "[STT not configured — add STT_API_KEY to .env.local]"
	}

	// Convert mulaw to linear PCM for the STT API
	pcm := mulawToLinear16(audio)

	switch p.cfg.STTProvider {
	case "deepgram":
		return p.transcribeDeepgram(pcm)
	default:
		return p.transcribeGeneric(pcm)
	}
}

func (p *Pipeline) transcribeDeepgram(pcm []byte) string {
	req, err := http.NewRequest("POST",
		"https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true&encoding=linear16&sample_rate=8000",
		bytes.NewReader(pcm))
	if err != nil {
		log.Printf("❌ Deepgram STT request error: %v", err)
		return ""
	}
	req.Header.Set("Authorization", "Token "+p.cfg.STTKey)
	req.Header.Set("Content-Type", "audio/raw")

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		log.Printf("❌ Deepgram STT error: %v", err)
		return ""
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		errBody, _ := io.ReadAll(resp.Body)
		log.Printf("❌ Deepgram STT status %d: %s", resp.StatusCode, string(errBody))
		return ""
	}

	var result struct {
		Results struct {
			Channels []struct {
				Alternatives []struct {
					Transcript string `json:"transcript"`
				} `json:"alternatives"`
			} `json:"channels"`
		} `json:"results"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		log.Printf("❌ Deepgram STT decode error: %v", err)
		return ""
	}

	if len(result.Results.Channels) > 0 && len(result.Results.Channels[0].Alternatives) > 0 {
		return strings.TrimSpace(result.Results.Channels[0].Alternatives[0].Transcript)
	}
	return ""
}

func (p *Pipeline) transcribeGeneric(pcm []byte) string {
	url := getEnv("STT_API_URL", "")
	if url == "" {
		return "[STT_API_URL not configured]"
	}

	req, err := http.NewRequest("POST", url, bytes.NewReader(pcm))
	if err != nil {
		return ""
	}
	req.Header.Set("Authorization", "Bearer "+p.cfg.STTKey)
	req.Header.Set("Content-Type", "audio/raw")

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return ""
	}
	defer resp.Body.Close()

	var result struct {
		Text string `json:"text"`
	}
	json.NewDecoder(resp.Body).Decode(&result)
	return result.Text
}

// ── LLM Stage ──
// Reads transcribed text, builds conversation context, generates AI response.

func (p *Pipeline) RunLLM(
	textIn <-chan string,
	textOut chan<- string,
	getName func() string,
	getQuestions func() []string,
	getTranscript func() []TranscriptEntry,
	cfg Config,
	done <-chan struct{},
) {
	for {
		select {
		case text, ok := <-textIn:
			if !ok {
				return
			}
			if text == "" || strings.HasPrefix(text, "[") {
				continue
			}

			log.Printf("🤖 LLM: generating response to \"%s\"", text)
			response := p.generateResponse(text, getName(), getQuestions(), getTranscript(), cfg)
			if response != "" {
				log.Printf("🤖 LLM: \"%s\"", response)
				textOut <- response
			} else {
				log.Println("⚠️  LLM: empty response")
			}

		case <-done:
			return
		}
	}
}

func (p *Pipeline) generateResponse(candidateText, name string, questions []string, transcript []TranscriptEntry, cfg Config) string {
	if p.cfg.LLMKey == "" {
		return "That's a great answer. Can you tell me more?"
	}

	var history []map[string]string
	history = append(history, map[string]string{
		"role":    "system",
		"content": cfg.SystemPrompt + fmt.Sprintf("\n\nCandidate name: %s\nInterview questions to cover: %s", name, strings.Join(questions, " | ")),
	})

	for _, entry := range transcript {
		role := "assistant"
		if entry.Role == "candidate" {
			role = "user"
		}
		history = append(history, map[string]string{
			"role":    role,
			"content": entry.Text,
		})
	}

	history = append(history, map[string]string{
		"role":    "user",
		"content": candidateText,
	})

	switch p.cfg.LLMProvider {
	case "gemini":
		return p.generateGemini(history)
	case "openai":
		return p.generateOpenAI(history)
	default:
		return p.generateGenericLLM(history)
	}
}

func (p *Pipeline) generateGemini(history []map[string]string) string {
	var contents []map[string]interface{}

	systemText := ""
	var chatHistory []map[string]string
	for _, h := range history {
		if h["role"] == "system" {
			systemText = h["content"]
		} else {
			chatHistory = append(chatHistory, h)
		}
	}

	for _, h := range chatHistory {
		role := "user"
		if h["role"] == "assistant" {
			role = "model"
		}
		contents = append(contents, map[string]interface{}{
			"role":  role,
			"parts": []map[string]string{{"text": h["content"]}},
		})
	}

	body := map[string]interface{}{
		"contents": contents,
		"systemInstruction": map[string]interface{}{
			"parts": []map[string]string{{"text": systemText}},
		},
		"generationConfig": map[string]interface{}{
			"maxOutputTokens": 40, // Very short for smooth phone audio
			"temperature":     0.9,
		},
	}

	jsonBody, _ := json.Marshal(body)
	url := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=%s", p.cfg.LLMKey)

	req, err := http.NewRequest("POST", url, bytes.NewReader(jsonBody))
	if err != nil {
		log.Printf("❌ Gemini request error: %v", err)
		return ""
	}
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		log.Printf("❌ Gemini error: %v", err)
		return ""
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		errBody, _ := io.ReadAll(resp.Body)
		log.Printf("❌ Gemini status %d: %s", resp.StatusCode, string(errBody))
		return ""
	}

	var result struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		log.Printf("❌ Gemini decode error: %v", err)
		return ""
	}

	if len(result.Candidates) > 0 && len(result.Candidates[0].Content.Parts) > 0 {
		return strings.TrimSpace(result.Candidates[0].Content.Parts[0].Text)
	}
	return ""
}

func (p *Pipeline) generateOpenAI(history []map[string]string) string {
	var messages []map[string]string
	for _, h := range history {
		messages = append(messages, h)
	}

	body := map[string]interface{}{
		"model":       "gpt-4o-mini",
		"messages":    messages,
		"max_tokens":  100,
		"temperature": 0.7,
	}

	jsonBody, _ := json.Marshal(body)
	req, err := http.NewRequest("POST", "https://api.openai.com/v1/chat/completions", bytes.NewReader(jsonBody))
	if err != nil {
		return ""
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+p.cfg.LLMKey)

	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return ""
	}
	defer resp.Body.Close()

	var result struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}

	json.NewDecoder(resp.Body).Decode(&result)
	if len(result.Choices) > 0 {
		return strings.TrimSpace(result.Choices[0].Message.Content)
	}
	return ""
}

func (p *Pipeline) generateGenericLLM(history []map[string]string) string {
	url := getEnv("LLM_API_URL", "")
	if url == "" {
		return "That's interesting, tell me more about that."
	}

	body := map[string]interface{}{
		"messages": history,
	}
	jsonBody, _ := json.Marshal(body)

	req, err := http.NewRequest("POST", url, bytes.NewReader(jsonBody))
	if err != nil {
		return ""
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+p.cfg.LLMKey)

	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return ""
	}
	defer resp.Body.Close()

	var result struct {
		Text string `json:"text"`
	}
	json.NewDecoder(resp.Body).Decode(&result)
	return result.Text
}

// ── TTS Stage ──
// Reads AI response text, converts to audio, sends back to Twilio.
// Audio is paced at real-time playback speed to prevent choppy output.

func (p *Pipeline) RunTTS(textIn <-chan string, audioOut chan<- []byte, done <-chan struct{}) {
	for {
		select {
		case text, ok := <-textIn:
			if !ok {
				return
			}
			if text == "" {
				continue
			}

			log.Printf("🔊 TTS: synthesizing %d chars...", len(text))
			audio := p.synthesize(text)
			if len(audio) > 0 {
				log.Printf("🔊 TTS: got %d bytes, pacing output at real-time speed", len(audio))

				// Send audio in 20ms chunks (160 bytes at 8kHz mulaw)
				// Paced at real-time speed to prevent choppy audio
				chunkSize := 160 // 20ms of 8kHz mulaw = 160 bytes
				chunksSent := 0
				for i := 0; i < len(audio); i += chunkSize {
					end := i + chunkSize
					if end > len(audio) {
						end = len(audio)
					}
					select {
					case audioOut <- audio[i:end]:
						chunksSent++
					case <-done:
						return
					}
					// Pace at real-time: 20ms per chunk
					time.Sleep(18 * time.Millisecond)
				}
				log.Printf("🔊 TTS: sent %d chunks (paced)", chunksSent)
			} else {
				log.Println("⚠️  TTS: no audio returned from synthesize")
			}

		case <-done:
			return
		}
	}
}

func (p *Pipeline) synthesize(text string) []byte {
	if p.cfg.TTSKey == "" {
		log.Println("⚠️  TTS_API_KEY not set, cannot synthesize speech")
		return nil
	}

	switch p.cfg.TTSProvider {
	case "elevenlabs":
		return p.synthesizeElevenLabs(text)
	case "deepgram":
		return p.synthesizeDeepgram(text)
	default:
		return p.synthesizeGeneric(text)
	}
}

func (p *Pipeline) synthesizeElevenLabs(text string) []byte {
	voiceID := p.cfg.TTSVoice
	if voiceID == "" {
		voiceID = "21m00Tcm4TlvDq8ikWAM"
	}

	body := map[string]interface{}{
		"text":     text,
		"model_id": "eleven_turbo_v2_5",
		"voice_settings": map[string]interface{}{
			"stability":        0.5,
			"similarity_boost": 0.8,
		},
		"output_format": "ulaw_8000",
	}

	jsonBody, _ := json.Marshal(body)
	url := fmt.Sprintf("https://api.elevenlabs.io/v1/text-to-speech/%s?output_format=ulaw_8000", voiceID)

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	req, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewReader(jsonBody))
	if err != nil {
		log.Printf("❌ ElevenLabs request error: %v", err)
		return nil
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("xi-api-key", p.cfg.TTSKey)

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		log.Printf("❌ ElevenLabs error: %v", err)
		return nil
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		errBody, _ := io.ReadAll(resp.Body)
		log.Printf("❌ ElevenLabs status %d: %s", resp.StatusCode, string(errBody))
		return nil
	}

	audio, _ := io.ReadAll(resp.Body)
	return audio
}

func (p *Pipeline) synthesizeDeepgram(text string) []byte {
	body := map[string]interface{}{
		"text": text,
	}
	jsonBody, _ := json.Marshal(body)

	url := "https://api.deepgram.com/v1/speak?model=aura-asteria-en&encoding=mulaw&sample_rate=8000"
	req, err := http.NewRequest("POST", url, bytes.NewReader(jsonBody))
	if err != nil {
		log.Printf("❌ Deepgram TTS request error: %v", err)
		return nil
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Token "+p.cfg.TTSKey)

	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		log.Printf("❌ Deepgram TTS error: %v", err)
		return nil
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		errBody, _ := io.ReadAll(resp.Body)
		log.Printf("❌ Deepgram TTS status %d: %s", resp.StatusCode, string(errBody))
		return nil
	}

	audio, _ := io.ReadAll(resp.Body)
	log.Printf("✅ Deepgram TTS: got %d bytes of mulaw audio", len(audio))
	return audio
}

func (p *Pipeline) synthesizeGeneric(text string) []byte {
	url := getEnv("TTS_API_URL", "")
	if url == "" {
		return nil
	}

	body := map[string]interface{}{"text": text}
	jsonBody, _ := json.Marshal(body)

	req, err := http.NewRequest("POST", url, bytes.NewReader(jsonBody))
	if err != nil {
		return nil
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+p.cfg.TTSKey)

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil
	}
	defer resp.Body.Close()

	audio, _ := io.ReadAll(resp.Body)
	return audio
}
