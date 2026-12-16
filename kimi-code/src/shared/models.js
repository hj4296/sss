// 고를 수 있는 모델
// price: 100만 토큰당 달러 (입력/출력). 무료 모델은 클라우드플레어 하루 무료량 안에서 공짜.
// 여기 있는 건 기본으로 늘 보이는 모델이고, 나머지는 연결처에서 불러와요 (catalog.js).

import { codingRank, describeModel, familyOf, makerOf, parseModelId, prettyName, sizeOf } from './catalog.js';

export const AUTO_FREE = 'auto-free';
// 상황별 자동: 질문 내용(코딩·수학·글쓰기·번역·그림·긴 글·간단한 질문)을 보고 맞는 무료 모델을 골라요.
export const AUTO_SMART = 'auto-smart';
export const AUTO_ALL = 'auto-all';

export const MODELS = [
  {
    id: AUTO_FREE,
    name: '무료 자동 (코딩)',
    maker: '여러 곳',
    desc: '열쇠를 넣은 무료 연결처 가운데 코딩을 가장 잘하는 모델부터 차례로 써요. 한 곳이 한도에 걸리거나 붐비면 바로 다음 곳으로 넘어가요.',
    auto: true,
    free: true,
    ctx: 131_072,
    maxOut: 16384,
    reasoning: ['auto', 'low', 'high'],
    defaultReasoning: 'auto',
    badge: '끊김 적음',
  },
  {
    id: AUTO_SMART,
    name: '상황별 자동',
    maker: '여러 곳',
    desc: '질문을 보고 코딩·수학·글쓰기·번역·그림 보기·긴 글 읽기·간단한 질문 중 무엇인지 판단해서, 열쇠를 넣은 무료 연결처 가운데 그 일을 가장 잘하는 모델을 골라 써요. 막히면 다음으로 잘 맞는 모델로 넘어가요.',
    auto: true,
    free: true,
    vision: true,
    ctx: 131_072,
    maxOut: 16384,
    reasoning: ['auto', 'low', 'high'],
    defaultReasoning: 'auto',
    badge: '질문에 맞게',
  },
  {
    id: AUTO_ALL,
    name: '내 모델 자동 (코딩)',
    maker: '여러 곳',
    desc: '열쇠를 넣은 모든 연결처(무료·체험 크레딧·유료)의 모델 가운데 코딩을 가장 잘하는 모델부터 차례로 써요. 같은 모델이 여러 곳에 있으면 무료인 곳을 먼저 써요. 무료 연결처에서는 무료 모델만 쓰고, 충전해 둔 유료 연결처가 있으면 그 돈도 써요.',
    auto: true,
    ctx: 131_072,
    maxOut: 16384,
    reasoning: ['auto', 'low', 'high'],
    defaultReasoning: 'auto',
    badge: '가진 모델 전부',
  },
  {
    id: 'kimi-k3.1-pro',
    name: '키미 K3.1 프로',
    maker: '문샷',
    desc: '코딩·에이전트 작업에 가장 강해요. 문맥 100만 토큰, 그림 이해.',
    kimi: true,
    vision: true,
    ctx: 1_000_000,
    maxOut: 32768,
    reasoning: ['off', 'low', 'high', 'max'],
    defaultReasoning: 'max',
    price: { in: 2, out: 10 },
    badge: '기본',
  },
  {
    id: 'kimi-k3.1-pro-highspeed',
    name: '키미 K3.1 프로 고속',
    maker: '문샷',
    desc: '같은 모델을 더 빠르게. 값은 조금 더 비싸요.',
    kimi: true,
    vision: true,
    ctx: 1_000_000,
    maxOut: 32768,
    reasoning: ['off', 'low', 'high', 'max'],
    defaultReasoning: 'high',
    price: null,
  },
  {
    id: '@cf/qwen/qwen3.8-27b',
    name: '큐웬 3.8 27B',
    maker: '알리바바',
    desc: '무료. 도구를 잘 쓰고 빨라요. 키미를 못 쓸 때 대신 쓰기 좋아요.',
    free: true,
    ctx: 262_144,
    maxOut: 16384,
    reasoning: ['off', 'low', 'medium', 'high'],
    defaultReasoning: 'medium',
  },
  {
    id: '@cf/openai/gpt-oss-120b',
    name: 'GPT-OSS 120B',
    maker: '오픈에이아이',
    desc: '무료. 항상 생각하고 답해요.',
    free: true,
    ctx: 128_000,
    maxOut: 16384,
    reasoning: ['low', 'medium', 'high'],
    defaultReasoning: 'medium',
  },
  {
    id: '@cf/google/gemma-4-26b-a4b-it',
    name: '젬마 4 26B',
    maker: '구글',
    desc: '무료. 가볍고 그림도 이해해요.',
    free: true,
    vision: true,
    ctx: 256_000,
    maxOut: 8192,
    reasoning: ['off', 'medium'],
    defaultReasoning: 'off',
  },
  {
    id: '@cf/zai-org/glm-4.7-flash',
    name: 'GLM 4.7 플래시',
    maker: '지푸',
    desc: '무료. 조금 느리지만 코딩을 꽤 해요.',
    free: true,
    ctx: 131_072,
    maxOut: 16384,
    reasoning: ['off', 'medium'],
    defaultReasoning: 'medium',
  },
  {
    id: '@cf/zai-org/glm-5.3',
    name: 'GLM 5.3',
    maker: '지푸',
    desc: '클라우드플레어 유료 요금제에서만 돼요.',
    paidPlan: true,
    ctx: 1_048_576,
    maxOut: 16384,
    reasoning: ['off', 'low', 'medium', 'high'],
    defaultReasoning: 'high',
  },
  {
    id: '@cf/deepseek-ai/deepseek-v4.1-flash-1017',
    name: '딥시크 V4.1 플래시',
    maker: '딥시크',
    desc: '클라우드플레어 유료 요금제에서만 돼요.',
    paidPlan: true,
    ctx: 1_048_576,
    maxOut: 16384,
    reasoning: ['off', 'low', 'medium', 'high'],
    defaultReasoning: 'high',
  },
];

for (const m of MODELS) if (!m.auto) m.rank = codingRank(m.id);

export const REASONING_LABEL = { auto: '생각 기본', off: '생각 끔', low: '낮음', medium: '보통', high: '높음', max: '최대' };

// 불러온 모델 (화면에서 목록을 받으면 채워요)
const known = new Map();
export function registerModels(list) {
  for (const m of list || []) if (m?.id) known.set(m.id, m);
}

/** 클라우드플레어 모델 (기본 목록에 없는 것) */
export function describeWorkersModel(id, props = {}) {
  const fam = familyOf(id);
  const efforts = props.efforts || [];
  const reasoning = efforts.length
    ? ['auto', ...['off', 'low', 'medium', 'high'].filter((r) => (r === 'off' ? efforts.includes('none') : efforts.includes(r)))]
    : ['auto'];
  const size = sizeOf(id);
  return {
    id,
    name: prettyName(id),
    maker: makerOf(id),
    desc: [props.paidPlan ? '클라우드플레어 유료 요금제에서만 돼요.' : '무료 (클라우드플레어 하루 무료량 안에서).', fam.desc, size ? `크기: ${size}.` : '']
      .filter(Boolean)
      .join(' '),
    tags: fam.tags,
    free: !props.paidPlan,
    paidPlan: !!props.paidPlan,
    provider: 'workers',
    vision: !!props.vision,
    tools: props.tools ?? false,
    ctx: props.ctx || 32_768,
    maxOut: Math.min(16384, Math.max(2048, Math.floor((props.ctx || 32768) / 4))),
    reasoning,
    defaultReasoning: 'auto',
    rank: codingRank(id),
    recommended: !props.paidPlan && codingRank(id) < 18,
    dynamic: true,
  };
}

export function findModel(id) {
  id = String(id || '');
  const m = MODELS.find((x) => x.id === id) || known.get(id);
  if (m) return m;
  const parsed = parseModelId(id);
  if (parsed) return describeModel(parsed.provider, parsed.model);
  if (/^@cf\/[\w.-]+\/[\w.:-]+$/.test(id)) return describeWorkersModel(id);
  return MODELS.find((x) => x.id === 'kimi-k3.1-pro');
}

/** 대략 값 (원). 환율은 대충 1달러 = 1450원으로 셈합니다. */
/** 비용을 셀 모델: 자동 모델이 문샷(유료)의 키미를 썼으면 키미 가격으로 세요. */
export function priceModel(model, provider, providerModel) {
  return model?.auto && provider === 'moonshot' && providerModel ? findModel(providerModel) : model;
}

export function estimateCost(model, usage, provider) {
  // 엔비디아 무료 연결과 클라우드플레어 무료 모델은 돈이 들지 않아요.
  if (!usage || !model?.price || provider === 'nvidia') return null;
  const usd = (usage.prompt_tokens * model.price.in + usage.completion_tokens * model.price.out) / 1_000_000;
  return { usd, krw: Math.round(usd * 1450) };
}
