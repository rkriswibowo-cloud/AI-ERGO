import { DEFAULT_MODELS, type AiProvider } from './settingsStorage';

export type KeyCheckResult = {
  valid: boolean;
  message: string;
  latencyMs: number;
};

export async function testAiApiKey(
  provider: AiProvider,
  apiKey: string,
  model?: string,
): Promise<KeyCheckResult> {
  const cleanKey = apiKey.trim();
  const targetModel = (model || DEFAULT_MODELS[provider]).trim();
  if (!cleanKey) {
    return { valid: false, message: 'API Key belum diisi.', latencyMs: 0 };
  }

  const startedAt = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(cleanKey)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Balas dengan satu kata: OK' }] }],
          generationConfig: { maxOutputTokens: 8 },
        }),
        signal: controller.signal,
      });
      const json = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      const latencyMs = Date.now() - startedAt;
      if (!response.ok) {
        return {
          valid: false,
          message: json?.error?.message ?? `Gemini HTTP ${response.status}`,
          latencyMs,
        };
      }
      return {
        valid: true,
        message: `API Key Gemini valid (${targetModel}, ${latencyMs} ms).`,
        latencyMs,
      };
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cleanKey}`,
      },
      body: JSON.stringify({
        model: targetModel,
        messages: [{ role: 'user', content: 'Balas dengan satu kata: OK' }],
        max_tokens: 8,
      }),
      signal: controller.signal,
    });
    const json = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    const latencyMs = Date.now() - startedAt;
    if (!response.ok) {
      return {
        valid: false,
        message: json?.error?.message ?? `Groq HTTP ${response.status}`,
        latencyMs,
      };
    }
    return {
      valid: true,
      message: `API Key Groq valid (${targetModel}, ${latencyMs} ms).`,
      latencyMs,
    };
  } catch {
    return {
      valid: false,
      message: 'Gagal menghubungi server AI (periksa koneksi internet).',
      latencyMs: Date.now() - startedAt,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateErgonomicRecommendation(params: {
  provider: AiProvider;
  apiKey: string;
  model?: string;
  employeeName: string;
  positionName: string;
  totalScore: number;
  riskLevel: string;
  dominantAreas: string;
}): Promise<{ text: string; source: 'ai' | 'fallback' }> {
  const cleanKey = params.apiKey.trim();
  const targetModel = (params.model || DEFAULT_MODELS[params.provider]).trim();
  if (!cleanKey) {
    return { text: buildRuleBasedRecommendation(params), source: 'fallback' };
  }

  const prompt = [
    'Anda adalah ahli K3 dan Ergonomi industri.',
    'Berikan rekomendasi perbaikan postur kerja yang ringkas, praktis, dan terstruktur dalam Bahasa Indonesia:',
    `- Nama Pekerja: ${params.employeeName}`,
    `- Jabatan: ${params.positionName || '-'}`,
    `- Total Skor Nordic Body Map: ${params.totalScore}/84`,
    `- Tingkat Risiko: ${params.riskLevel}`,
    `- Area Keluhan Dominan: ${params.dominantAreas}`,
    'Buat 3 poin: (1) Analisis Risiko Singkat, (2) Tindakan Perbaikan Segera, (3) Latihan Peregangan/Istirahat Mikro.',
  ].join('\n');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    if (params.provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(cleanKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: controller.signal,
      });
      const json = (await res.json().catch(() => null)) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      } | null;
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (res.ok && text) return { text, source: 'ai' };
    } else {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cleanKey}`,
        },
        body: JSON.stringify({
          model: targetModel,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.5,
        }),
        signal: controller.signal,
      });
      const json = (await res.json().catch(() => null)) as {
        choices?: { message?: { content?: string } }[];
      } | null;
      const text = json?.choices?.[0]?.message?.content?.trim();
      if (res.ok && text) return { text, source: 'ai' };
    }
  } catch {
    // Fall back to deterministic guidance when AI request fails.
  } finally {
    clearTimeout(timeout);
  }
  return { text: buildRuleBasedRecommendation(params), source: 'fallback' };
}

function buildRuleBasedRecommendation(params: {
  totalScore: number;
  riskLevel: string;
  dominantAreas: string;
}): string {
  return [
    `1. Analisis Risiko: Tingkat risiko ${params.riskLevel} (skor ${params.totalScore}/84). Fokus keluhan: ${params.dominantAreas}.`,
    '2. Tindakan Perbaikan: Sesuaikan tinggi meja/kursi agar tulang belakang tetap netral, kurangi gerakan membungkuk atau menjangkau berlebih, dan posisikan benda kerja sedekat mungkin dengan tubuh.',
    '3. Istirahat Mikro: Lakukan peregangan leher, bahu, dan pinggang selama 2–3 menit setiap 45–60 menit kerja.',
  ].join('\n\n');
}
