// 모델 설명표: 연결처에서 불러온 모델 이름을 보고 한국어 설명을 붙입니다.
// 모델 번호 모양: "<연결처>::<그곳의 모델 이름>" (예: nvidia::deepseek-ai/deepseek-v4-pro)

import { PROVIDER_BY_ID } from './providers.js';

export const SEP = '::';

export function parseModelId(id) {
  const s = String(id || '');
  const i = s.indexOf(SEP);
  if (i <= 0) return null;
  const provider = s.slice(0, i);
  const model = s.slice(i + SEP.length);
  if (!PROVIDER_BY_ID[provider] || !model) return null;
  return { provider, model };
}

// 채팅이 아닌 모델 (임베딩, 음성, 그림 만들기, 안전 검사 등)은 뺍니다.
const NOT_CHAT =
  /(embed|rerank|guard|safety|reward|moderation|\btts\b|whisper|transcri|speech|audio|realtime|dall-e|gpt-image|imagen|image-gen|veo|sora|lyria|\bclip\b|ocr|parse|retriev|\bbge\b|\be5-|nv-embed|nemoretriever|cosmos|flux|stable-diffusion|sdxl|segment|detector|\baqa\b|babbage|davinci-00|computer-use|search-preview|deplot|paligemma|kosmos|fuyu|riva|lora|content-safety|topic-control|jailbreak|\bpii\b|calibration|dinov|grounding|depth|tokenizer|vista|-tts|native-audio|live-|robotics|nano-banana|playai|orpheus|distil-whisper|prompt-guard|llama-guard|clef|clairic)/i;

export const isChatModel = (id) => !NOT_CHAT.test(String(id));

// 만든 곳
const MAKERS = [
  [/moonshot|kimi/i, '문샷'],
  [/deepseek/i, '딥시크'],
  [/qwen|qwq|alibaba/i, '알리바바'],
  [/z-ai|zai-org|thudm|glm/i, '지푸'],
  [/meta|llama/i, '메타'],
  [/google|gemini|gemma/i, '구글'],
  [/mistral|codestral|devstral|magistral|pixtral|ministral/i, '미스트랄'],
  [/nvidia|nemotron/i, '엔비디아'],
  [/openai|gpt|\bo[134]\b|\bo[134]-/i, '오픈AI'],
  [/anthropic|claude/i, '앤트로픽'],
  [/minimax/i, '미니맥스'],
  [/\bx-?ai\b|grok/i, 'xAI'],
  [/microsoft|phi-/i, '마이크로소프트'],
  [/ibm|granite/i, 'IBM'],
  [/bytedance|seed/i, '바이트댄스'],
  [/baidu|ernie/i, '바이두'],
  [/tencent|hunyuan/i, '텐센트'],
  [/stepfun|step-/i, '스텝펀'],
  [/upstage|solar/i, '업스테이지'],
  [/lgai|exaone/i, 'LG'],
  [/naver|hyperclova/i, '네이버'],
  [/cohere|command/i, '코히어'],
  [/ai21|jamba/i, 'AI21'],
  [/nous|hermes/i, '노스 리서치'],
  [/thinkingmachines|inkling/i, '싱킹 머신즈'],
  [/xiaomi|mimo/i, '샤오미'],
  [/meituan|longcat/i, '메이투안'],
  [/cloudflare/i, '클라우드플레어'],
];

export function makerOf(id) {
  for (const [re, name] of MAKERS) if (re.test(id)) return name;
  const owner = String(id).split('/')[0];
  return owner && owner !== id ? owner : '';
}

// 모델 집안별 설명 (위에서부터 처음 맞는 것)
const FAMILIES = [
  [/kimi/i, '문샷 키미. 코딩·에이전트 작업에 강하고 긴 문맥을 다뤄요.', ['code', 'agent']],
  [/deepseek.*(r1|reason)/i, '딥시크 추론 모델. 수학·논리·어려운 코딩에 강해요. 생각이 길어 느릴 수 있어요.', ['think']],
  [/deepseek/i, '딥시크. 코딩과 일반 질문 모두 잘하는 큰 공개 모델이에요.', ['code']],
  [/glm.*flash/i, '지푸 GLM 가벼운 판. 빠르고 코딩도 꽤 해요.', ['code', 'fast']],
  [/glm/i, '지푸 GLM. 코딩·도구 사용·에이전트 작업이 좋아요.', ['code', 'agent']],
  [/qwen.*coder/i, '알리바바 큐웬 코더. 코드 작성·고치기에 특화돼 있어요.', ['code']],
  [/qwq|qwen.*think/i, '알리바바 큐웬 추론 모델. 오래 생각하고 답해요.', ['think']],
  [/qwen/i, '알리바바 큐웬. 다국어(한국어 포함)와 도구 사용이 좋아요.', ['agent']],
  [/gpt-oss/i, '오픈AI 공개 모델. 빠르고 도구 사용이 안정적이에요.', ['agent', 'fast']],
  [/gpt-5.*(mini|nano)|gpt-4.*mini|o[34]-mini/i, '오픈AI 가벼운 판. 빠르고 싸요.', ['fast']],
  [/codex/i, '오픈AI 코딩 전용 모델이에요.', ['code']],
  [/gpt-|\bo[134]\b|\bo[134]-/i, '오픈AI 모델. 코딩·글쓰기 모두 잘해요.', ['code']],
  [/claude.*haiku/i, '클로드 가벼운 판. 빠르고 싸요.', ['fast']],
  [/claude.*opus/i, '클로드 가장 똑똑한 판. 어려운 코딩·긴 작업에 강해요.', ['code', 'agent']],
  [/claude/i, '클로드. 코딩·긴 글·에이전트 작업에 강해요.', ['code', 'agent']],
  [/gemini.*flash-lite|gemini.*lite/i, '구글 제미나이 가장 가볍고 빠른 판. 무료 한도가 넉넉해요.', ['fast']],
  [/gemini.*flash/i, '구글 제미나이 빠른 판. 문맥이 길고 그림도 잘 봐요.', ['fast']],
  [/gemini/i, '구글 제미나이. 문맥이 아주 길고 그림·문서도 잘 봐요.', ['code']],
  [/gemma/i, '구글 젬마 공개 모델. 가볍고 빨라요.', ['fast']],
  [/llama-?4/i, '메타 라마 4. 그림도 보는 범용 모델이에요.', []],
  [/llama.*(70b|405b)/i, '메타 라마 큰 판. 범용으로 무난해요.', []],
  [/llama/i, '메타 라마. 범용 공개 모델이에요.', []],
  [/devstral|codestral/i, '미스트랄 코딩 전용 모델이에요.', ['code']],
  [/magistral/i, '미스트랄 추론 모델이에요.', ['think']],
  [/mistral.*(large|medium)/i, '미스트랄 큰 판. 범용으로 좋아요.', []],
  [/mistral|ministral|pixtral/i, '미스트랄. 가볍고 빨라요.', ['fast']],
  [/nemotron.*(ultra|super)/i, '엔비디아 네모트론 큰 판. 추론·도구 사용이 좋아요.', ['agent']],
  [/nemotron/i, '엔비디아 네모트론. 가볍고 빨라요.', ['fast']],
  [/minimax/i, '미니맥스. 긴 문맥과 에이전트 작업에 강해요.', ['agent']],
  [/grok.*code/i, 'xAI 그록 코딩 전용 모델이에요.', ['code']],
  [/grok/i, 'xAI 그록. 범용 모델이에요.', []],
  [/phi-/i, '마이크로소프트 파이. 작고 빨라요.', ['fast']],
  [/granite/i, 'IBM 그래나이트. 작고 빨라요.', ['fast']],
  [/exaone/i, 'LG 엑사원. 한국어를 잘해요.', ['korean']],
  [/solar/i, '업스테이지 솔라. 한국어를 잘해요.', ['korean']],
  [/hermes/i, '노스 리서치 헤르메스. 라마를 다듬은 범용 모델이에요.', []],
  [/command/i, '코히어 커맨드. 문서 요약·검색에 좋아요.', []],
  [/seed|doubao/i, '바이트댄스 시드. 코딩·추론이 좋아요.', ['code']],
  [/ernie/i, '바이두 어니. 범용 모델이에요.', []],
  [/hunyuan/i, '텐센트 훈위안. 범용 모델이에요.', []],
  [/step-/i, '스텝펀. 추론 모델이에요.', ['think']],
  [/inkling/i, '싱킹 머신즈 잉클링. 도구 사용·그림 이해가 좋아요.', ['agent']],
  [/mimo/i, '샤오미 미모. 코딩·추론이 좋은 공개 모델이에요.', ['code']],
  [/longcat/i, '메이투안 롱캣. 빠르고 에이전트 작업을 잘해요.', ['agent']],
];

// 코딩 실력 순서 (2026년 말 공개 자료 기준, 위가 더 잘함). "무료 자동"과 "코딩 추천"이 이 순서를 써요.
const CODING_RANK = [
  /claude.*opus/i,
  /kimi-k3/i,
  /gpt-5[\d.]*-?codex|gpt-5[\d.]*(?!.*(mini|nano))/i,
  /claude.*sonnet/i,
  /gemini-[\d.]+-pro/i,
  /deepseek-v4(?!.*flash)/i,
  /glm-5[\d.]*(?!.*(flash|air))/i,
  /qwen3[\w.-]*coder[\w.-]*(480|plus)|qwen3-coder(?!.*(flash|30b|small))/i,
  /minimax-m\d/i,
  /deepseek-v4.*flash|deepseek-v3|deepseek-chat|deepseek-reasoner/i,
  /qwen3\.8(?!.*flash)|qwen3\.\d-?(max|plus)/i,
  /grok-code|grok-[45]/i,
  /mimo-v\d/i,
  /glm-5[\d.]*-(flash|air)/i,
  /devstral|codestral/i,
  /gpt-oss-120b/i,
  /nemotron.*(ultra|super)/i,
  /gemini-[\d.]+-flash(?!-lite)/i,
  /qwen3[\w.-]*(flash|coder)/i,
  /claude.*haiku|gpt-5[\d.]*-mini/i,
  /llama-4-maverick/i,
  /qwen3\.\d/i,
  /glm-4\.[67]/i,
  /gemma-4/i,
  /gpt-oss-20b/i,
];

/** 코딩 실력 순위 (작을수록 잘함, 모르면 999) */
export function codingRank(id) {
  const s = String(id);
  for (let i = 0; i < CODING_RANK.length; i++) if (CODING_RANK[i].test(s)) return i;
  return 999;
}

// 코딩 추천: 순위 앞쪽 (모델 고르기 맨 위 "추천"에 나와요)
const RECOMMEND_CUTOFF = 18;

export function familyOf(id) {
  for (const [re, desc, tags] of FAMILIES) if (re.test(id)) return { desc, tags };
  return { desc: '', tags: [] };
}

/** 모델 크기 (매개변수 개수) 를 이름에서 읽어 한국어로 */
export function sizeOf(id) {
  const m = /(\d+(?:\.\d+)?)b(?:\b|-|_)/i.exec(String(id).split('/').pop());
  if (!m) return '';
  const b = Number(m[1]);
  if (!b) return '';
  return b >= 100 ? '아주 큼' : b >= 30 ? '큼' : b >= 10 ? '중간' : '작음';
}

const ACRONYMS = /^(glm|gpt|oss|vl|moe|r1|qwq|ai|api|xl|it)$/i;

export function prettyName(model) {
  let n = String(model).replace(/^models\//, '').split('/').pop();
  n = n.replace(/:free$/, '').replace(/[-_]+/g, ' ').replace(/\b(instruct|it|chat|hf)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  return n
    .split(' ')
    .map((w) => {
      if (ACRONYMS.test(w)) return w.toUpperCase();
      if (/^a?\d+(\.\d+)?[bmk]$/i.test(w)) return w.toUpperCase(); // 크기: 120b → 120B, a35b → A35B
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

/**
 * 연결처 모델 하나를 화면·서버가 쓰는 모양으로 만듭니다.
 * extra: 연결처가 알려 준 것 { ctx, maxOut, free, vision, tools, name, paid }
 */
export function describeModel(provider, model, extra = {}) {
  const p = PROVIDER_BY_ID[provider] || { name: provider, free: 'paid' };
  const fam = familyOf(model);
  const maker = makerOf(model) || p.name;
  const size = sizeOf(model);
  const free = extra.free ?? (p.freeModel ? p.freeModel.test(model) : p.free === 'free' || p.free === 'tier');
  const desc = [fam.desc || `${maker} 모델이에요.`, size ? `크기: ${size}.` : ''].filter(Boolean).join(' ');
  return {
    id: provider + SEP + model,
    provider,
    providerModel: model,
    name: extra.name || prettyName(model),
    maker,
    desc,
    tags: fam.tags,
    free,
    tier: p.free,
    vision: extra.vision ?? /vision|vl\b|-vl-|gemini|gemma-[34]|llama-4|pixtral|claude|gpt-4o|gpt-5|grok-[34]|kimi-k3|qwen3\.8|omni/i.test(model),
    tools: extra.tools ?? true,
    ctx: extra.ctx || 131_072,
    maxOut: extra.maxOut ? Math.min(extra.maxOut, 32768) : 16384,
    reasoning: ['auto', 'low', 'high'],
    defaultReasoning: 'auto',
    rank: codingRank(model),
    recommended: codingRank(model) < RECOMMEND_CUTOFF,
    dynamic: true,
  };
}
