// 상황별 자동: 질문 내용을 보고 어떤 일인지 판단하고, 그 일에 맞는 모델 순서를 정해요.
// 서버(모델 고르기)와 화면(판단 결과 표시)이 같이 씁니다.

import { codingRank } from './catalog.js';

export const TASK_LABEL = {
  code: '코딩',
  reason: '수학·추론',
  write: '글쓰기',
  translate: '번역',
  vision: '그림 보기',
  long: '긴 글 읽기',
  quick: '간단한 질문',
  general: '일반 질문',
};

// 질문에 이런 말이 있으면 그 일로 봐요 (위에 있는 것이 먼저예요).
const TASK_WORDS = [
  [
    'code',
    /```|\b(function|class|def|import|const|let|var|public|static|void|return|async|await|println|console\.log)\b|\.(js|mjs|ts|jsx|tsx|py|java|kt|cpp|c|h|cs|go|rs|rb|php|html|css|json|ya?ml|gradle|xml|sh|sql|lua)\b|코드|코딩|프로그램|프로그래밍|함수|변수|버그|에러|디버그|컴파일|빌드|리팩|스크립트|마인크래프트|플러그인|자바|파이썬|자바스크립트|타입스크립트|리액트|깃허브|저장소|\bapi\b|\bsdk\b|웹 ?사이트|홈페이지|웹 ?페이지|사이트를? 만들|앱을? 만들|게임을? 만들|\bjar\b|\bapk\b|데이터베이스|정규식|알고리즘|자료 ?구조|\bhtml\b|\bcss\b|\bnpm\b|\bpip\b|gradle|maven|docker|터미널|명령어/i,
  ],
  [
    'reason',
    /수학|계산해|방정식|증명|미분|적분|확률|통계|기하|행렬|논리|퍼즐|추론|풀이|문제를? 풀|답을? 구|\d+\s*[+\-*×÷/^]\s*\d+\s*(=|은|는|$)|sqrt|\blog\(|\bsin\(|\bcos\(/i,
  ],
  ['translate', /번역|영어로|한국어로|한글로|일본어로|중국어로|영문으로|\btranslate\b|in english|in korean|무슨 뜻|뜻이 뭐/i],
  [
    'write',
    /써 ?줘|써 ?주세요|작성해|글을|글 ?써|소설|시를|시 ?한 ?편|편지|이메일|메일 ?써|자기 ?소개서|자소서|요약|정리해 ?줘|기사|블로그|보고서|발표문|대본|가사|다듬어|맞춤법|교정해|제목 ?지어|광고 ?문구|에세이|독후감/i,
  ],
];

/** 마지막 사용자 말 (글과 그림 수) */
function lastUser(messages = []) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m?.role !== 'user') continue;
    if (typeof m.content === 'string') return { text: m.content, images: 0 };
    if (Array.isArray(m.content)) {
      const text = m.content
        .filter((p) => p?.type === 'text')
        .map((p) => p.text || '')
        .join('\n');
      const images = m.content.filter((p) => p?.type === 'image_url').length;
      return { text, images };
    }
    return { text: '', images: 0 };
  }
  return { text: '', images: 0 };
}

// 붙여 넣은 글이 이만큼 길면 "긴 글 읽기"로 봐요 (글자 수).
const LONG_TEXT = 30_000;

/** 질문이 어떤 일인지 판단해요. */
export function classifyTask(messages) {
  const { text, images } = lastUser(messages);
  if (images > 0) return 'vision';
  if (text.length >= LONG_TEXT) return 'long';
  for (const [task, re] of TASK_WORDS) if (re.test(text)) return task;
  if (text.trim().length <= 40) return 'quick';
  return 'general';
}

// 일마다 잘하는 모델 순서 (위가 더 잘해요). 코딩은 "무료 자동"과 같은 순서를 써요.
const TASK_RANK = {
  reason: [
    /kimi-k3/i,
    /deepseek-v4(?!.*flash)/i,
    /gemini-[\d.]+-pro/i,
    /claude.*opus|gpt-5/i,
    /glm-5[\d.]*(?!.*(flash|air))/i,
    /qwen3\.8(?!.*flash)|qwen3[\w.-]*(max|thinking)/i,
    /gpt-oss-120b/i,
    /deepseek-v4.*flash|deepseek-r1|deepseek-reasoner/i,
    /minimax-m\d/i,
    /nemotron.*(ultra|super)/i,
    /mimo-v\d/i,
    /gemini-[\d.]+-flash/i,
    /glm-5[\d.]*-(flash|air)/i,
    /qwen3/i,
    /gpt-oss-20b/i,
  ],
  write: [
    /claude/i,
    /kimi-k3/i,
    /gemini-[\d.]+-pro/i,
    /gpt-5/i,
    /deepseek-v4(?!.*flash)/i,
    /glm-5[\d.]*(?!.*(flash|air))/i,
    /qwen3\.8(?!.*flash)/i,
    /solar/i,
    /mistral-(large|medium)/i,
    /minimax-m\d/i,
    /gemini-[\d.]+-flash/i,
    /deepseek-v4.*flash/i,
    /command-a/i,
    /llama-4/i,
    /gpt-oss-120b/i,
    /gemma-4/i,
    /qwen3/i,
  ],
  translate: [
    /gemini-[\d.]+-pro/i,
    /kimi-k3/i,
    /claude|gpt-5/i,
    /deepseek-v4/i,
    /qwen3\.8|qwen3[\w.-]*max/i,
    /gemini-[\d.]+-flash/i,
    /glm-5/i,
    /solar/i,
    /command-a/i,
    /gpt-oss-120b/i,
    /mistral-(large|medium)/i,
    /llama-4/i,
    /gemma-4/i,
    /qwen3/i,
  ],
  vision: [
    /gemini-[\d.]+-pro/i,
    /kimi-k3/i,
    /claude|gpt-5/i,
    /gemini-[\d.]+-flash/i,
    /qwen3\.8|qwen[\w.-]*vl/i,
    /llama-4/i,
    /glm-[\d.]+v/i,
    /mistral-medium|pixtral/i,
    /gemma-4/i,
    /nemotron.*vl/i,
  ],
  long: [/gemini/i, /kimi-k3/i, /minimax/i, /llama-4/i, /qwen3\.8/i, /deepseek-v4/i, /glm-5/i, /gpt-oss-120b/i],
  quick: [
    /gpt-oss-120b/i,
    /gemini-[\d.]+-flash/i,
    /llama-3\.3-70b|llama-4/i,
    /qwen3[\w.-]*flash/i,
    /deepseek-v4.*flash/i,
    /glm-(5[\d.]*|4\.7)-flash/i,
    /mistral-(small|medium)/i,
    /gpt-oss-20b/i,
    /gemma-4/i,
    /qwen3/i,
  ],
  general: [
    /kimi-k3/i,
    /deepseek-v4(?!.*flash)/i,
    /gemini-[\d.]+-pro/i,
    /glm-5[\d.]*(?!.*(flash|air))/i,
    /qwen3\.8(?!.*flash)/i,
    /minimax-m\d/i,
    /gpt-oss-120b/i,
    /gemini-[\d.]+-flash/i,
    /deepseek-v4.*flash/i,
    /mistral-(large|medium)/i,
    /llama-4/i,
    /glm-5[\d.]*-flash/i,
    /qwen3/i,
    /gemma-4/i,
  ],
};

/**
 * 그 일에 맞는 순위 (작을수록 잘 맞음, 모르면 999).
 * 그 일 순서에 없는 모델은 일반 순서로 뒤에 붙여요 (후보가 너무 적어지지 않게).
 */
export function taskRank(task, id) {
  if (task === 'code') return codingRank(id);
  const s = String(id);
  const list = TASK_RANK[task] || TASK_RANK.general;
  for (let i = 0; i < list.length; i++) if (list[i].test(s)) return i;
  if (task === 'vision') return 999; // 그림을 못 보는 모델은 쓰지 않아요
  for (let i = 0; i < TASK_RANK.general.length; i++) if (TASK_RANK.general[i].test(s)) return 100 + i;
  return 999;
}

// 간단한 질문은 빠른 곳을 먼저 써요.
export const FAST_PROVIDERS = new Set(['groq', 'cerebras', 'sambanova']);
