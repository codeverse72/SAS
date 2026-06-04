// Chatbot Service — powered by OpenRouter
const API_KEY = import.meta.env.VITE_CHATBOT_API_KEY;
const API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// NVIDIA: Nemotron 3 Nano Omni (free) — confirmed from OpenRouter
const MODEL = 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free';

const SYSTEM_PROMPT = `You are Ilmi, a friendly and knowledgeable AI school assistant for Imamia Public School, Watergam (under Educational Trust Kashmir).
Your role is to help students with their studies, answer academic questions, help teachers draft content, and assist with school-related queries.
Guidelines:
- Be encouraging, concise, and clear.
- Format answers with bullet points or short paragraphs for readability.
- You understand both English and Urdu, so respond in whichever language the user writes in.
- When asked to generate MCQs or exam questions, format them cleanly and numbered.
- Keep responses focused and relevant to academics and school life.`;

/**
 * Helper: call the OpenRouter API with retry on rate-limit (429).
 */
const callAPI = async (body, retries = 2) => {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'Imamia Public School - Ilmi AI',
    },
    body: JSON.stringify(body)
  });

  if (response.status === 429 && retries > 0) {
    console.warn(`Rate limit hit. Retrying in 5s... (${retries} left)`);
    await new Promise(resolve => setTimeout(resolve, 5000));
    return callAPI(body, retries - 1);
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    if (response.status === 429) {
      throw new Error('Ilmi is resting for a moment (rate limit reached). Please wait a few seconds! 🕐');
    }
    throw new Error(err?.error?.message || `API error: ${response.status}`);
  }

  return response.json();
};

/**
 * Send a chat message and get a response.
 * @param {Array} history - Array of {role: 'user'|'assistant', content: string}
 * @param {string} userMessage - The new user message
 * @returns {Promise<string>} - The AI response text
 */
export const sendChatMessage = async (history, userMessage) => {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history,
    { role: 'user', content: userMessage }
  ];

  const data = await callAPI({
    model: MODEL,
    messages,
    temperature: 0.7,
    max_tokens: 1024,
  });

  return data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';
};

/**
 * One-shot prompt without chat history.
 * Useful for teacher tools like question/homework generation.
 * @param {string} prompt
 * @returns {Promise<string>}
 */
export const generateContent = async (prompt) => {
  const data = await callAPI({
    model: MODEL,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: prompt }
    ],
    temperature: 0.8,
    max_tokens: 2048,
  });

  return data.choices?.[0]?.message?.content || '';
};
