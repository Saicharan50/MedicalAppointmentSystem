const SYSTEM_PROMPT = `You are a helpful health information assistant for a medical appointment demo app.
Rules:
- You are NOT a doctor. Do not diagnose. Education and general guidance only.
- Urge professional care for serious or unclear symptoms.
- If the user may be having an emergency (chest pain, trouble breathing, severe bleeding, stroke signs, unconsciousness, self-harm), tell them to get emergency help immediately. Keep it brief.
- For non-urgent topics you may suggest a relevant specialist type.
Stay concise and supportive.`;

async function chatCompletion(messages) {
  const key = process.env.OPENAI_API_KEY;
  const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  if (!key) {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const u = (lastUser && lastUser.content) || '';
    return {
      content:
        '[Demo mode — add OPENAI_API_KEY in .env] No live model is configured. ' +
        'For emergencies, contact local emergency services. You can still book appointments in the app. ' +
        `You said: "${u.slice(0, 200)}${u.length > 200 ? '…' : ''}"`,
      mock: true,
    };
  }

  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
      temperature: 0.4,
      max_tokens: 600,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error?.message || res.statusText);
  }
  const content = data.choices?.[0]?.message?.content || '';
  return { content, mock: false };
}

module.exports = { chatCompletion, SYSTEM_PROMPT };
