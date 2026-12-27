--!strict
--[[
	게임 설정 파일
	숫자나 가격, 게임패스 ID를 바꾸고 싶을 때는 이 파일만 고치면 됩니다.
]]

export type Trail = {
	id: string,
	name: string,
	price: number, -- 코인 가격
	needWins: number?, -- 이 횟수만큼 완주해야 살 수 있음
	colors: { Color3 },
}

export type Pass = { key: string, id: number, name: string, desc: string, icon: string }
export type Product = {
	key: string,
	id: number,
	name: string,
	desc: string,
	icon: string,
	skips: number?,
	coins: number?,
}

local rgb = Color3.fromRGB

local Config = {}

Config.GameName = "하늘섬 점프맵"
Config.StageCount = 20
Config.StagesPerWorld = 5

-- ───────────── 로벅스 상품 ─────────────
-- 게임을 게시한 뒤 create.roblox.com 에서 상품을 만들고, id 의 0 을 실제 번호로 바꾸세요.
-- 0 인 동안에는 상점에 "준비 중"으로 표시되고 결제가 되지 않습니다.
-- 로벅스 가격은 여기가 아니라 create.roblox.com 에서 정합니다. (추천 가격은 README 참고)
Config.Passes = {
	{ key = "DoubleCoins", id = 0, name = "코인 2배", desc = "모든 코인을 영원히 2배로!", icon = "💰" },
	{ key = "SpeedCoil", id = 0, name = "스피드 코일", desc = "들고 있으면 1.5배 빨라져요", icon = "⚡" },
	{ key = "GravityCoil", id = 0, name = "점프 코일", desc = "들고 있으면 훨씬 높이 뛰어요", icon = "🌀" },
} :: { Pass }

Config.Products = {
	{ key = "Skip1", id = 0, name = "스킵권 1개", desc = "어려운 스테이지를 건너뛰어요", icon = "⏭️", skips = 1 },
	{ key = "Skip5", id = 0, name = "스킵권 5개", desc = "묶음으로 더 저렴하게!", icon = "🎟️", skips = 5 },
	{ key = "Coins1000", id = 0, name = "코인 1,000개", desc = "트레일을 바로 사 보세요", icon = "🪙", coins = 1000 },
} :: { Product }

-- ───────────── 코인 경제 ─────────────
Config.CoinValue = 5 -- 맵의 코인 하나
Config.StageReward = { 10, 15, 20, 25 } -- 월드별 스테이지 클리어 보상
Config.FinishReward = 300 -- 완주 보상
Config.SkipPrice = 200 -- 스킵권 코인 가격
Config.StartSkips = 1 -- 처음 온 사람에게 주는 스킵권
Config.DailyRewards = { 50, 75, 100, 150, 200, 300, 500 } -- 7일 출석 보상

-- ───────────── 캐릭터 ─────────────
Config.WalkSpeed = 16
Config.JumpHeight = 7.2
Config.SpeedCoilWalkSpeed = 24
Config.GravityCoilJumpHeight = 14
Config.RespawnTime = 1.2
Config.FallLimit = 45 -- 체크포인트보다 이만큼 아래로 떨어지면 다시 시작

-- ───────────── 트레일(꼬리 효과) ─────────────
Config.Trails = {
	{ id = "cloud", name = "구름", price = 100, colors = { rgb(255, 255, 255), rgb(190, 225, 255) } },
	{ id = "leaf", name = "새싹", price = 250, colors = { rgb(170, 240, 90), rgb(40, 170, 90) } },
	{ id = "candy", name = "솜사탕", price = 500, colors = { rgb(255, 150, 210), rgb(150, 210, 255) } },
	{ id = "ocean", name = "바다", price = 900, colors = { rgb(60, 220, 255), rgb(30, 80, 230) } },
	{ id = "fire", name = "불꽃", price = 1500, colors = { rgb(255, 230, 80), rgb(255, 60, 20) } },
	{ id = "galaxy", name = "은하수", price = 2500, colors = { rgb(120, 80, 255), rgb(255, 90, 220), rgb(40, 20, 110) } },
	{
		id = "rainbow",
		name = "무지개",
		price = 4000,
		colors = { rgb(255, 70, 70), rgb(255, 210, 60), rgb(70, 220, 110), rgb(60, 150, 255), rgb(190, 90, 255) },
	},
	{ id = "gold", name = "챔피언", price = 1000, needWins = 1, colors = { rgb(255, 245, 170), rgb(255, 180, 20) } },
} :: { Trail }

-- ───────────── 월드 분위기 ─────────────
Config.Worlds = {
	{
		name = "초원 섬",
		icon = "🌳",
		accent = rgb(106, 200, 80),
		clock = 14,
		ambient = rgb(140, 150, 140),
		haze = rgb(200, 228, 255),
		density = 0.24,
		particle = rgb(255, 190, 215),
	},
	{
		name = "사탕 나라",
		icon = "🍭",
		accent = rgb(255, 120, 185),
		clock = 16.6,
		ambient = rgb(165, 140, 160),
		haze = rgb(255, 205, 232),
		density = 0.27,
		particle = rgb(255, 240, 150),
	},
	{
		name = "얼음 왕국",
		icon = "❄️",
		accent = rgb(80, 185, 245),
		clock = 9,
		ambient = rgb(140, 155, 180),
		haze = rgb(215, 238, 255),
		density = 0.32,
		particle = rgb(255, 255, 255),
	},
	{
		name = "불꽃 화산",
		icon = "🌋",
		accent = rgb(255, 105, 50),
		clock = 18.1,
		ambient = rgb(150, 105, 100),
		haze = rgb(255, 150, 110),
		density = 0.34,
		particle = rgb(255, 130, 40),
	},
}

Config.StageNames = {
	"첫 발걸음", "통나무 건너기", "빨간색은 위험해", "하늘 계단", "움직이는 발판",
	"동글동글 사탕", "젤리 트램펄린", "바삭 과자", "초콜릿 컨베이어", "빙글빙글 막대사탕",
	"미끌미끌 빙판", "깜빡이는 오로라", "쿵쿵 얼음 기둥", "얼음 절벽 오르기", "눈보라 뗏목",
	"용암 징검다리", "레이저 동굴", "쌍둥이 회전 칼날", "무너지는 다리", "마지막 시험",
}

-- ───────────── 소리 ─────────────
-- 효과음은 로블록스에 기본으로 들어 있는 소리입니다.
-- 배경음악은 스튜디오의 도구상자 > 오디오에서 고른 뒤 "rbxassetid://번호" 로 넣으세요.
Config.Sounds = {
	Coin = "rbxasset://sounds/electronicpingshort.wav",
	Checkpoint = "rbxasset://sounds/victory.wav",
	Bounce = "rbxasset://sounds/Short spring sound.wav",
	Click = "rbxasset://sounds/clickfast.wav",
	Music = "",
}

function Config.worldOf(stage: number): number
	local world = math.ceil(stage / Config.StagesPerWorld)
	return math.clamp(world, 1, #Config.Worlds)
end

function Config.findTrail(id: string): Trail?
	for _, trail in Config.Trails do
		if trail.id == id then
			return trail
		end
	end
	return nil
end

return Config
