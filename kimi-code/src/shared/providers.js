// 연결처 목록 (서버와 화면이 같이 씁니다)
//
// 모두 오픈AI 방식(/chat/completions, /models)으로 부릅니다.
// free: 'free'(무료) | 'tier'(무료 한도 있음) | 'credit'(체험 크레딧) | 'paid'(유료)
// think: 생각 글을 다음 요청에 돌려보낼 때 쓰는 이름 (모르면 null)

export const PROVIDERS = [
  {
    id: 'nvidia',
    name: '엔비디아',
    free: 'free',
    badge: '무료',
    base: 'https://integrate.api.nvidia.com/v1',
    keyHint: 'nvapi-…',
    think: 'reasoning_content',
    intro: '엔비디아가 여러 공개 모델(키미, 딥시크, GLM, 큐웬, 라마, 네모트론 등)을 무료로 열어 둔 곳이에요. 분당 약 40번까지 부를 수 있어요. 시험·개발용이라 가끔 붐벼요.',
    steps: [
      ['build.nvidia.com', ' 에 들어가 가입하거나 로그인해요.'],
      ['오른쪽 위 프로필 → ', 'API 키', ' → ', 'API 키 생성', ' 을 눌러요.'],
      ['나온 ', 'nvapi-', ' 로 시작하는 값을 바로 복사해요 (창을 닫으면 다시 못 봐요).'],
      ['아래 칸에 붙여 넣고 저장해요.'],
    ],
  },
  {
    id: 'google',
    name: '구글 제미나이',
    free: 'tier',
    badge: '무료 한도',
    base: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keyHint: 'AIza…',
    think: null,
    intro: '구글 인공지능 스튜디오의 열쇠로 제미나이와 젬마를 써요. 플래시 계열은 하루 정해진 횟수까지 무료예요. 문맥이 길고 그림도 잘 봐요.',
    steps: [
      ['aistudio.google.com', ' 에 구글 계정으로 들어가요.'],
      ['왼쪽 아래 ', 'Get API key', ' → ', 'Create API key', ' 를 눌러요.'],
      ['AIza', ' 로 시작하는 열쇠를 복사해 아래 칸에 넣어요.'],
    ],
  },
  {
    id: 'groq',
    name: '그로크(Groq)',
    free: 'tier',
    badge: '무료 한도 · 아주 빠름',
    base: 'https://api.groq.com/openai/v1',
    keyHint: 'gsk_…',
    think: null,
    intro: '전용 칩으로 답을 아주 빠르게 내는 곳이에요. 카드 없이 무료로 쓰고, 모델마다 분·하루 횟수 제한이 있어요.',
    steps: [
      ['console.groq.com', ' 에 가입해요.'],
      ['API Keys', ' → ', 'Create API Key', ' 를 눌러요.'],
      ['gsk_', ' 로 시작하는 열쇠를 복사해 아래 칸에 넣어요.'],
    ],
  },
  {
    id: 'openrouter',
    name: '오픈라우터',
    free: 'tier',
    badge: '무료 모델 있음',
    base: 'https://openrouter.ai/api/v1',
    keyHint: 'sk-or-…',
    think: 'reasoning',
    intro: '수백 개 모델을 한 열쇠로 쓰는 곳이에요. 이름 끝이 ":free" 인 모델은 무료예요 (하루 횟수 제한). 충전하면 유료 모델도 써요.',
    steps: [
      ['openrouter.ai', ' 에 가입해요.'],
      ['오른쪽 위 메뉴 → ', 'Keys', ' → ', 'Create Key', ' 를 눌러요.'],
      ['sk-or-', ' 로 시작하는 열쇠를 복사해 아래 칸에 넣어요.'],
    ],
  },
  {
    id: 'mistral',
    name: '미스트랄',
    free: 'tier',
    badge: '무료 체험 등급',
    base: 'https://api.mistral.ai/v1',
    keyHint: '',
    think: null,
    intro: '프랑스 미스트랄의 모델(코딩용 데브스트랄·코드스트랄 포함)을 써요. "Experiment" 등급은 카드 없이 무료예요 (휴대폰 인증 필요).',
    steps: [
      ['console.mistral.ai', ' 에 가입하고 ', 'Experiment', ' 등급을 골라요.'],
      ['API Keys', ' → ', 'Create new key', ' 를 눌러요.'],
      ['열쇠를 복사해 아래 칸에 넣어요.'],
    ],
  },
  {
    id: 'cerebras',
    name: '세레브라스',
    free: 'credit',
    badge: '체험 크레딧',
    base: 'https://api.cerebras.ai/v1',
    keyHint: 'csk-…',
    think: null,
    intro: '아주 빠른 전용 칩 회사예요. 가입하면 체험 크레딧을 줘요 (카드 등록 필요).',
    steps: [
      ['cloud.cerebras.ai', ' 에 가입해요.'],
      ['API Keys', ' 에서 열쇠를 만들어 아래 칸에 넣어요.'],
    ],
  },
  {
    id: 'moonshot',
    name: '문샷 (키미 공식)',
    free: 'paid',
    badge: '유료 · 키미 가장 빠름',
    base: 'https://api.moonshot.ai/v1',
    keyHint: 'sk-…',
    think: 'reasoning_content',
    intro: '키미를 만든 곳의 공식 연결이에요. 키미가 가장 빠르고 안정적이에요. 100만 토큰당 입력 2달러, 출력 10달러예요.',
    steps: [
      ['platform.kimi.ai', ' 에 가입하고 결제(Billing)에서 충전해요 (최소 1달러).'],
      ['API Keys', ' 에서 새 열쇠를 만들어 ', 'sk-', ' 로 시작하는 값을 복사해요.'],
      ['아래 칸에 붙여 넣어요.'],
    ],
  },
  {
    id: 'deepseek',
    name: '딥시크',
    free: 'paid',
    badge: '유료 · 아주 쌈',
    base: 'https://api.deepseek.com/v1',
    keyHint: 'sk-…',
    think: null,
    intro: '딥시크 공식 연결이에요. 값이 아주 싸고 코딩을 잘해요.',
    steps: [
      ['platform.deepseek.com', ' 에 가입하고 충전해요.'],
      ['API Keys', ' 에서 열쇠를 만들어 아래 칸에 넣어요.'],
    ],
  },
  {
    id: 'openai',
    name: '오픈AI',
    free: 'paid',
    badge: '유료',
    base: 'https://api.openai.com/v1',
    keyHint: 'sk-…',
    think: null,
    intro: '챗GPT를 만든 오픈AI의 모델을 써요.',
    steps: [
      ['platform.openai.com', ' 에 가입하고 결제 수단을 넣어요.'],
      ['API keys', ' 에서 열쇠를 만들어 아래 칸에 넣어요.'],
    ],
  },
  {
    id: 'anthropic',
    name: '앤트로픽 (클로드)',
    free: 'paid',
    badge: '유료',
    base: 'https://api.anthropic.com/v1',
    keyHint: 'sk-ant-…',
    think: null,
    headers: (key) => ({ 'x-api-key': key, 'anthropic-version': '2023-06-01' }),
    intro: '클로드 모델을 써요. 코딩과 긴 작업에 강해요.',
    steps: [
      ['console.anthropic.com', ' 에 가입하고 충전해요.'],
      ['API Keys', ' 에서 열쇠를 만들어 아래 칸에 넣어요.'],
    ],
  },
  {
    id: 'xai',
    name: 'xAI (그록)',
    free: 'paid',
    badge: '유료',
    base: 'https://api.x.ai/v1',
    keyHint: 'xai-…',
    think: null,
    intro: 'xAI의 그록 모델을 써요.',
    steps: [
      ['console.x.ai', ' 에 가입하고 충전해요.'],
      ['API Keys', ' 에서 열쇠를 만들어 아래 칸에 넣어요.'],
    ],
  },
  {
    id: 'custom',
    name: '직접 연결',
    free: 'paid',
    badge: '오픈AI 방식이면 아무 곳이나',
    base: '',
    keyHint: '',
    think: null,
    custom: true,
    intro: '여기에 없는 곳도 "오픈AI 방식" 주소를 주면 연결할 수 있어요 (예: 다른 회사, 내 컴퓨터의 서버를 인터넷에 연 주소).',
    steps: [['연결 주소(예: https://api.example.com/v1)와 열쇠를 넣어요.']],
  },
];

export const PROVIDER_BY_ID = Object.fromEntries(PROVIDERS.map((p) => [p.id, p]));

export const FREE_LABEL = { free: '무료', tier: '무료 한도', credit: '체험 크레딧', paid: '유료' };

/** 비밀값 이름 */
export const keyName = (id) => `${id}_key`;
