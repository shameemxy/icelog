import { HttpError } from './http.js';

export const MODEL = 'gemini-3.5-flash-lite';

export async function generate({ system, prompt, json = false }) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: 2048,
          ...(json && { responseMimeType: 'application/json' }),
        },
      }),
      signal: AbortSignal.timeout(30_000),
    },
  );

  const data = await response.json().catch(() => null);
  const text = data?.candidates?.[0]?.content?.parts
    ?.filter((part) => !part.thought)
    .map((part) => part.text || '')
    .join('')
    .trim();

  if (!response.ok || !text) {
    console.error('Gemini request failed with status', response.status);
    throw new HttpError(502, 'The AI service could not answer. Please try again.');
  }
  return text;
}
