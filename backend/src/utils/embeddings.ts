const FALLBACK_DIMENSIONS = 64;

function hashToken(token: string): number {
  let hash = 2166136261;
  for (let i = 0; i < token.length; i += 1) {
    hash ^= token.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function deterministicFallbackEmbedding(text: string): number[] {
  const vector = new Array<number>(FALLBACK_DIMENSIONS).fill(0);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 0);

  if (tokens.length === 0) {
    return vector;
  }

  for (const token of tokens) {
    const hash = hashToken(token);
    const index = hash % FALLBACK_DIMENSIONS;
    const sign = (hash & 1) === 0 ? 1 : -1;
    vector[index] += sign;

    if (token.length >= 3) {
      for (let i = 0; i <= token.length - 3; i += 1) {
        const gramHash = hashToken(token.slice(i, i + 3));
        const gramIndex = gramHash % FALLBACK_DIMENSIONS;
        const gramSign = (gramHash & 1) === 0 ? 0.25 : -0.25;
        vector[gramIndex] += gramSign;
      }
    }
  }

  const norm = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  if (norm === 0) {
    return vector;
  }
  return vector.map((val) => val / norm);
}

async function fetchGeminiEmbedding(text: string, apiKey: string): Promise<number[]> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'models/text-embedding-004',
      content: { parts: [{ text }] },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini embedding request failed with status ${response.status}`);
  }

  const data = (await response.json()) as { embedding?: { values?: number[] } };
  const values = data.embedding?.values;
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error('Gemini embedding response missing values');
  }
  return values;
}

async function fetchOpenAIEmbedding(text: string, apiKey: string): Promise<number[]> {
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: text,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI embedding request failed with status ${response.status}`);
  }

  const data = (await response.json()) as { data?: Array<{ embedding?: number[] }> };
  const values = data.data?.[0]?.embedding;
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error('OpenAI embedding response missing embedding');
  }
  return values;
}

export async function getEmbedding(text: string): Promise<number[]> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (geminiKey) {
    try {
      return await fetchGeminiEmbedding(text, geminiKey);
    } catch (err) {
      console.warn('Gemini embedding failed, using fallback vector:', err);
    }
  } else if (openaiKey) {
    try {
      return await fetchOpenAIEmbedding(text, openaiKey);
    } catch (err) {
      console.warn('OpenAI embedding failed, using fallback vector:', err);
    }
  }

  return deterministicFallbackEmbedding(text);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) {
    return 0;
  }

  return dot / denominator;
}
