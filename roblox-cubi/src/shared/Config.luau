--!strict
--[[
	게임 설정. 숫자를 바꿀 때는 이 파일만 고치면 됩니다.
	고친 뒤에는 `lune run tests/balance.luau` 로 성장 속도를 확인하세요.
]]
export type Pass = {
	key: string, id: number, robux: number, name: string, desc: string, icon: string,
	cubi: string?, bonus: number?, color: { number }?, -- 전용 큐비일 때만
}
export type Product = {
	key: string, id: number, robux: number, name: string, desc: string, icon: string,
	minutes: number?, floor: number?, once: boolean?,
}

local Config = {}
Config.GameName = "큐비 알 열차"

-- ───────────── 로벅스 상품 ─────────────
-- id: create.roblox.com 에서 상품을 만든 뒤 받은 번호. 0이면 "준비 중"으로 표시됩니다.
-- robux: 추천 가격. 실제 가격은 create.roblox.com 에서 정하고, 여기 숫자는 화면 표시용입니다.
Config.Passes = {
	{ key = "Double", id = 0, robux = 199, name = "수입 2배", desc = "모든 큐비가 영원히 돈을 2배로 벌어요", icon = "💰" },
	{ key = "Vip", id = 0, robux = 299, name = "VIP", desc = "수입 +25%, 오프라인 수입 2배, 출석 보상 2배", icon = "👑" },
	{ key = "Collect", id = 0, robux = 149, name = "자동 수금", desc = "발판을 밟지 않아도 돈이 바로 들어와요", icon = "🧲" },
	{ key = "Slots", id = 0, robux = 199, name = "자리 +4칸", desc = "섬에 큐비를 4마리 더 놓을 수 있어요", icon = "🏝️" },
	{ key = "Hatch", id = 0, robux = 99, name = "빠른 부화", desc = "알이 2배 빨리 깨어나요", icon = "🥚" },
	-- 전용 큐비: 섬 뒤 "왕의 무대"에 서는 거대한 캐릭터. 자리를 차지하지 않고, 도둑맞거나 환생으로 사라지지 않는다.
	-- 뽑기 없이 원하는 것을 바로 산다. bonus = 섬 수입 보너스
	{ key = "Kitsune", id = 0, robux = 399, name = "벚꽃 구미호", desc = "아홉 꼬리가 살랑이는 봄의 여왕", icon = "🌸", cubi = "kitsune", bonus = 0.1, color = { 255, 120, 176 } },
	{ key = "Mecha", id = 0, robux = 699, name = "번개 메카", desc = "번개 대검을 든 거대 로봇", icon = "⚡", cubi = "mecha", bonus = 0.2, color = { 96, 244, 236 } },
	{ key = "Aurora", id = 0, robux = 1299, name = "오로라 용왕", desc = "하늘을 덮는 오로라 날개의 왕", icon = "🌌", cubi = "aurora", bonus = 0.3, color = { 164, 112, 255 } },
} :: { Pass }

-- 스튜디오에서 테스트할 때 전용 큐비를 공짜로 미리 본다. (진짜 게임에서는 항상 꺼져 있다)
Config.StudioPreview = true

-- 돈 묶음은 "지금 내 수입의 몇 분치"라서 초반에도 후반에도 값어치가 같습니다.
Config.Products = {
	{ key = "Starter", id = 0, robux = 99, name = "스타터 묶음", desc = "여우불 황금 변종 + 별조각 30개 (한 번만)", icon = "🎁", once = true },
	{ key = "HatchNow", id = 0, robux = 19, name = "모두 즉시 부화", desc = "지금 내 섬의 알이 전부 바로 깨어나요", icon = "🐣" },
	{ key = "CashS", id = 0, robux = 49, name = "돈 주머니", desc = "내 수입 20분치", icon = "👛", minutes = 20, floor = 2000 },
	{ key = "CashM", id = 0, robux = 149, name = "돈 상자", desc = "내 수입 80분치", icon = "🧰", minutes = 80, floor = 10000 },
	{ key = "CashL", id = 0, robux = 399, name = "돈 금고", desc = "내 수입 4시간치", icon = "🏦", minutes = 240, floor = 40000 },
	{ key = "ServerBoost", id = 0, robux = 79, name = "모두에게 2배!", desc = "서버의 모든 사람이 15분 동안 수입 2배", icon = "🎉", minutes = 15 },
} :: { Product }

-- ───────────── 등급과 변종 ─────────────
Config.Rarities = {
	{ name = "일반", hatch = 4, color = { 176, 190, 205 } },
	{ name = "고급", hatch = 10, color = { 92, 205, 110 } },
	{ name = "희귀", hatch = 25, color = { 70, 150, 255 } },
	{ name = "영웅", hatch = 60, color = { 176, 96, 255 } },
	{ name = "전설", hatch = 120, color = { 255, 176, 40 } },
	{ name = "신화", hatch = 240, color = { 255, 78, 110 } },
	{ name = "비밀", hatch = 420, color = { 40, 40, 58 } },
}
Config.Mutations = {
	{ name = "", mult = 1, chance = 0.905, color = { 255, 255, 255 } },
	{ name = "황금", mult = 2, chance = 0.06, color = { 255, 205, 50 } },
	{ name = "다이아", mult = 3.5, chance = 0.025, color = { 110, 230, 255 } },
	{ name = "무지개", mult = 7, chance = 0.01, color = { 255, 120, 220 } },
}
Config.StarMult = { 1, 4, 16 } -- 같은 큐비 3마리를 합체하면 별 +1

-- ───────────── 경제 ─────────────
Config.BaseIncome = 1
Config.IncomeGrowth = 1.34 -- 다음 순서의 큐비가 이만큼 더 번다
Config.BasePayback = 35 -- 첫 큐비 값을 버는 데 걸리는 초
Config.PaybackGrowth = 1.1
Config.StartCash = 60
Config.SellRate = 0.4
Config.BaseSlots = 10
Config.MaxBonusSlots = 6 -- 환생으로 늘어나는 자리
Config.PassSlots = 4
Config.StartSpecies = 16 -- 처음부터 만날 수 있는 종 수
Config.SpeciesPerRebirth = 3
Config.RebirthBonus = 0.5 -- 환생 한 번마다 수입 +50%
Config.RebirthCosts = { 8e6, 170e6, 1e9, 5e9, 22e9, 90e9, 350e9, 1.1e12 } -- 시뮬레이션으로 맞춘 값
Config.RebirthCostGrowth = 3 -- 8번 이후
Config.OfflineRate = 0.5
Config.OfflineHours = 4

-- ───────────── 알 열차 ─────────────
Config.EggInterval = 2.2
Config.TrainSpeed = 9
Config.EggOffsets = { -- 내 수준보다 몇 단계 위/아래 알이 오는지 (가중치)
	{ -3, 10 }, { -2, 20 }, { -1, 26 }, { 0, 22 }, { 1, 12 }, { 2, 6 }, { 3, 2.6 }, { 4, 1 }, { 6, 0.4 },
}

-- ───────────── 훔치기 ─────────────
Config.WalkSpeed = 20
Config.CarryRate = 0.8
Config.StealHold = 2
Config.StealBonusSeconds = 45 -- 훔치기 성공 보너스: 내 수입의 이만큼(초)
Config.LockTime = 40
Config.LockCooldown = 45
Config.StealTimeout = 60
Config.VictimGrace = 45 -- 한 번 털리면 이만큼은 다시 못 훔침
Config.NewbieSeconds = 600 -- 환생 전 초보자를 보호하는 시간
Config.BotGuardSpeed = 14
Config.BotSlots = 6
Config.BotRefill = 25
Config.HammerRange = 9
Config.HammerCooldown = 0.6

-- ───────────── 이벤트 ─────────────
Config.EventGap = 420
Config.Events = {
	{ key = "meteor", name = "유성우", desc = "변종 알이 6배 자주 와요!", icon = "☄️", time = 90 },
	{ key = "gold", name = "황금 시간", desc = "모두의 수입이 2배!", icon = "🌟", time = 120 },
	{ key = "boss", name = "보스 등장", desc = "동쪽 광장에서 망치로 때려요!", icon = "👹", time = 120 },
}

-- ───────────── 별조각 강화 (환생해도 남음) ─────────────
Config.Upgrades = {
	{ key = "income", name = "수입", desc = "수입 +5%", icon = "💰", max = 20, step = 0.05 },
	{ key = "hatch", name = "부화 속도", desc = "부화 시간 -4%", icon = "🥚", max = 10, step = 0.04 },
	{ key = "speed", name = "이동 속도", desc = "속도 +2%", icon = "👟", max = 10, step = 0.02 },
	{ key = "steal", name = "손놀림", desc = "훔치는 시간 -5%", icon = "🧤", max = 10, step = 0.05 },
	{ key = "lock", name = "튼튼한 문", desc = "잠금 시간 +5초", icon = "🔒", max = 10, step = 5 },
	{ key = "offline", name = "꿀잠", desc = "오프라인 수입 +1시간", icon = "💤", max = 8, step = 1 },
}

Config.DailyShards = { 5, 8, 10, 12, 15, 20, 40 }
Config.Quests = {
	{ key = "buy", text = "알 %d개 사기", goals = { 8, 15, 25 } },
	{ key = "hatch", text = "알 %d개 부화시키기", goals = { 6, 12, 20 } },
	{ key = "steal", text = "큐비 %d마리 훔치기", goals = { 3, 6, 10 } },
	{ key = "merge", text = "합체 %d번 하기", goals = { 1, 3, 5 } },
	{ key = "nest", text = "탐험 섬 둥지 알 %d개 찾기", goals = { 1, 2, 3 } },
	{ key = "boss", text = "보스 %d번 때리기", goals = { 10, 20, 40 } },
}
Config.QuestShards = { 6, 10, 16 }
Config.IndexGoals = { 5, 10, 20, 30, 40, 60, 80, 100, 130, 160 } -- 도감 칸 수
Config.IndexBonus = 0.04 -- 목표 하나마다 수입 +4%
Config.IndexShards = 10

-- ───────────── 탐험 섬 ─────────────
Config.Zones = {
	{ name = "모래 언덕", icon = "🏜️", rebirths = 0 },
	{ name = "얼음 동굴", icon = "🧊", rebirths = 2 },
	{ name = "용암 심장", icon = "🌋", rebirths = 5 },
}
Config.NestCooldown = 300

-- 효과음은 로블록스 기본 소리. 음악은 "rbxassetid://번호"로 넣으세요.
Config.Sounds = {
	Cash = "rbxasset://sounds/electronicpingshort.wav",
	Hatch = "rbxasset://sounds/victory.wav",
	Hit = "rbxasset://sounds/swordslash.wav",
	Click = "rbxasset://sounds/clickfast.wav",
	Alarm = "rbxasset://sounds/bass.wav",
	Music = "",
}
Config.HomeLimit = 90 -- 봇 경비가 섬에서 쫓아오는 거리

return Config
