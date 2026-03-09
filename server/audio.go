package main

import (
	"encoding/base64"
)

// decodeBase64 decodes a base64-encoded string to bytes
func decodeBase64(s string) []byte {
	data, err := base64.StdEncoding.DecodeString(s)
	if err != nil {
		return nil
	}
	return data
}

// encodeBase64 encodes bytes to a base64 string
func encodeBase64(data []byte) string {
	return base64.StdEncoding.EncodeToString(data)
}

// mulawToLinear16 converts 8-bit mu-law audio to 16-bit linear PCM
// This is needed because Twilio sends mulaw and most STT APIs want linear PCM
func mulawToLinear16(mulaw []byte) []byte {
	linear := make([]byte, len(mulaw)*2)
	for i, b := range mulaw {
		sample := mulawDecode(b)
		linear[i*2] = byte(sample & 0xff)
		linear[i*2+1] = byte((sample >> 8) & 0xff)
	}
	return linear
}

// linear16ToMulaw converts 16-bit linear PCM to 8-bit mu-law
func linear16ToMulaw(linear []byte) []byte {
	mulaw := make([]byte, len(linear)/2)
	for i := 0; i < len(linear)/2; i++ {
		sample := int16(linear[i*2]) | int16(linear[i*2+1])<<8
		mulaw[i] = mulawEncode(sample)
	}
	return mulaw
}

// mu-law decoding table (ITU-T G.711)
func mulawDecode(b byte) int16 {
	b = ^b
	sign := int16(b & 0x80)
	exponent := int16((b >> 4) & 0x07)
	mantissa := int16(b & 0x0f)

	sample := (mantissa << (exponent + 3)) + (1 << (exponent + 3)) - (1 << 3)

	if sign != 0 {
		return -sample
	}
	return sample
}

// mu-law encoding
func mulawEncode(sample int16) byte {
	const bias = 0x84
	const clip = 32635

	sign := byte(0)
	if sample < 0 {
		sign = 0x80
		sample = -sample
	}
	if sample > clip {
		sample = clip
	}
	sample += bias

	exponent := byte(7)
	for expMask := int16(0x4000); (sample&expMask) == 0 && exponent > 0; expMask >>= 1 {
		exponent--
	}

	mantissa := byte((sample >> (exponent + 3)) & 0x0f)
	return ^(sign | (exponent << 4) | mantissa)
}
