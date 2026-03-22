// Vercel Serverless Function: /api/analyze
// Gemini API 키를 서버에서 안전하게 관리

const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const IMAGE_PROMPT = `이 음식 사진을 분석해주세요. 한국 일반 식당 1인분 기준으로 음식 이름, 예상 칼로리, 영양소(단백질/탄수화물/지방)를 추정하고, "손바닥 크기 단백질 섭취" 습관과 관련된 한줄 코칭을 해주세요.

반드시 아래 JSON만 응답하세요. 다른 텍스트 없이 JSON만:
{"name":"음식이름","calories":숫자,"protein":숫자,"carbs":숫자,"fat":숫자,"feedback":"한줄 코칭"}`;

const TEXT_PROMPT = (foodName) => `"${foodName}" 한국 일반 식당 1인분 기준으로 예상 칼로리, 영양소(단백질/탄수화물/지방)를 추정하고, "손바닥 크기 단백질 섭취" 습관과 관련된 한줄 코칭을 해주세요.

반드시 아래 JSON만 응답하세요. 다른 텍스트 없이 JSON만:
{"name":"음식이름","calories":숫자,"protein":숫자,"carbs":숫자,"fat":숫자,"feedback":"한줄 코칭"}`;

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY 환경변수가 설정되지 않았습니다' });

  try {
    const { image, mimeType, foodName } = req.body;

    let parts;
    if (image && mimeType) {
      // 이미지 분석
      parts = [
        { inlineData: { mimeType, data: image } },
        { text: IMAGE_PROMPT }
      ];
    } else if (foodName) {
      // 텍스트 분석
      parts = [{ text: TEXT_PROMPT(foodName) }];
    } else {
      return res.status(400).json({ error: 'image 또는 foodName이 필요합니다' });
    }

    const geminiRes = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { temperature: 0.3 }
      })
    });

    if (!geminiRes.ok) {
      const err = await geminiRes.json().catch(() => ({}));
      return res.status(geminiRes.status).json({ 
        error: err?.error?.message || `Gemini API 오류 (${geminiRes.status})` 
      });
    }

    const data = await geminiRes.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = text.replace(/```json|```/g, '').trim();
    const result = JSON.parse(cleaned);

    return res.status(200).json(result);
  } catch (err) {
    console.error('Analysis error:', err);
    return res.status(500).json({ error: err.message || '분석 중 오류가 발생했습니다' });
  }
}
