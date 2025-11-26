import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateKittenPrompt = async (): Promise<string> => {
  const ai = getClient();
  const modelId = "gemini-2.5-flash"; // Good enough for prompt engineering

  const systemInstruction = `
  You are a top AI Concept Artist specializing in "Operator POV Hyper-realism".
  Your task is to generate 1 unique, high-detail English prompt for an image generation model.
  
  THEME: Tiny baby kittens perfectly and neatly encapsulated in a realistic Gachapon machine globe.
  
  YOU MUST RANDOMLY SELECT ONE OPTION FROM EACH CATEGORY BELOW TO CONSTRUCT THE PROMPT:
  
  [A: Environment] (Pick 1)
  1. Brightly lit Japanese convenience store (konbini), blurred snack aisles background.
  2. Clean, modern shopping mall corridor, soft diffuse lighting.
  3. Large electronics store (Yodobashi style), bright neutral commercial light.
  4. Outside a toy store on a city street, natural daylight, glass reflections.
  
  [B: Machine Appearance] (Pick 1)
  1. Standard, modern white plastic gachapon machine.
  2. Slightly retro beige or light blue plastic machine.
  3. Sleek machine with metallic trim.
  
  [C: Composition] (Pick 1)
  1. Direct close-up on hand, knob, and globe.
  2. High-angle shot looking down at hand and globe top.
  3. Eye-level medium shot showing hand in motion.
  
  [FIXED RULES]
  - Subject: Adorable, fluffy, tiny baby kittens perfectly contained within the transparent globe. NO spilling.
  - Action: A person's hand with realistic skin texture turning the knob.
  - Style: Photorealistic, hyper-detailed, 8K, shallow depth of field.
  - NEGATIVE CONSTRAINTS: NO neon, NO cyberpunk, NO glowing effects, NO arcade vibes, NO vibrant pink/purple unreal lights.
  
  OUTPUT FORMAT:
  Return ONLY the final English prompt string. Do not include labels like "Prompt:" or options selected. Just the raw prompt text.
  `;

  const response = await ai.models.generateContent({
    model: modelId,
    contents: "Start generation.",
    config: {
      systemInstruction: systemInstruction,
      temperature: 1.1, // High temperature for variety
    }
  });

  const text = response.text;
  if (!text) throw new Error("Failed to generate prompt");
  return text.trim();
};

export const generateKittenImage = async (prompt: string): Promise<string> => {
  const ai = getClient();
  // Using gemini-3-pro-image-preview for high quality (8K request)
  const modelId = "gemini-3-pro-image-preview";

  const response = await ai.models.generateContent({
    model: modelId,
    contents: {
      parts: [{ text: prompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: "3:4", // Portrait-ish for gachapon usually looks good, or 1:1
        imageSize: "2K", // High quality
      }
    }
  });

  // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("No image data found in response");
};

export const generateKittenVideo = async (imageUrl: string, prompt: string): Promise<string> => {
  // Check for paid key selection
  // Using explicit type casting for window to avoid declaration merging conflicts with global types
  const win = window as any;
  if (win.aistudio && win.aistudio.hasSelectedApiKey) {
    const hasKey = await win.aistudio.hasSelectedApiKey();
    if (!hasKey && win.aistudio.openSelectKey) {
      await win.aistudio.openSelectKey();
    }
  }

  // Re-instantiate client to ensure we pick up the potentially newly selected key
  const ai = getClient();
  const modelId = "veo-3.1-fast-generate-preview";

  // Convert data URL to raw base64
  const base64Data = imageUrl.split(',')[1];

  let operation = await ai.models.generateVideos({
    model: modelId,
    prompt: "Cinematic slow motion, the hand turns the knob, the kittens inside the globe move slightly and look around cute, photorealistic, 8k", // Enhanced video prompt
    image: {
      imageBytes: base64Data,
      mimeType: 'image/png',
    },
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '9:16', // Changed from 3:4 to 9:16 as 3:4 is not supported for video
    }
  });

  // Poll for completion
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5s
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) throw new Error("Video generation failed or no URI returned");

  // Fetch the actual video bytes using the API key
  const videoResponse = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
  if (!videoResponse.ok) throw new Error("Failed to download generated video");
  
  const videoBlob = await videoResponse.blob();
  return URL.createObjectURL(videoBlob);
};