import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { text } = await req.json();

    if (!text) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    const apiKey = process.env.SARVAM_API_KEY;
    if (!apiKey) {
      console.error("Missing SARVAM_API_KEY environment variable");
      return NextResponse.json({ error: "TTS configuration is missing" }, { status: 500 });
    }

    const cleanText = text.replace(/(\*\*|\*)/g, "");

    const payload = {
      text: cleanText,
      target_language_code: "en-IN",
      speaker: "pooja",
      model: "bulbul:v3",
      pace: 1.05,
      speech_sample_rate: 22050,
      output_audio_codec: "mp3",
      enable_preprocessing: true,
    };

    const response = await fetch("https://api.sarvam.ai/text-to-speech/stream", {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("Sarvam API error:", err);
      return NextResponse.json({ error: "Failed to fetch speech audio" }, { status: response.status });
    }

    return new Response(response.body, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    console.error("Error in TTS route:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
