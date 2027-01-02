--!strict
-- ============================================================
--  게임 설정 파일: 숫자를 바꾸고 싶으면 여기만 고치면 됩니다.
-- ============================================================

local function rgb(r: number, g: number, b: number): Color3
	return Color3.fromRGB(r, g, b)
end

local Config = {}

Config.GameName = "땅속에 알 던지기"
Config.MaxPlayers = 6

-- ------------------------------------------------------------
--  로벅스 상품 ID  (★ 게임을 게시한 뒤 꼭 채워주세요)
--  0 이면 스튜디오에서는 무료 테스트 구매로 동작하고,
--  실제 게임에서는 "준비 중"으로 표시됩니다.
-- ------------------------------------------------------------
Config.Robux = {
	MoneyPassId = 0, -- 게임패스: 초당 돈 2배
	LuckPassId = 0, -- 게임패스: 행운 2배
	Egg1ProductId = 0, -- 개발자 상품: 프리미엄 랜덤알 1개
	Egg5ProductId = 0, -- 개발자 상품: 프리미엄 랜덤알 5개
	-- 화면에 보여줄 가격 (실제 가격은 로블록스 사이트에서 정합니다)
	MoneyPassPrice = 199,
	LuckPassPrice = 249,
	Egg1Price = 79,
	Egg5Price = 349,
}

Config.DataStoreName = "EggDig_v1"
Config.AutoSaveSeconds = 90

-- ------------------------------------------------------------
--  등급
--  base = 행운이 1배일 때의 확률, cap = 행운이 아무리 높아도 넘지 못하는 확률
-- ------------------------------------------------------------
export type Rarity = {
	id: number,
	name: string,
	color: Color3,
	dark: Color3,
	base: number,
	cap: number,
	scale: number,
	income: { number },
}

Config.Rarities = {
	{ id = 1, name = "일반", color = rgb(196, 203, 212), dark = rgb(92, 99, 110), base = 1, cap = 1, scale = 0.85, income = { 1, 3 } },
	{ id = 2, name = "희귀", color = rgb(72, 168, 255), dark = rgb(21, 78, 148), base = 1 / 5, cap = 0.92, scale = 1.0, income = { 4, 10 } },
	{ id = 3, name = "에픽", color = rgb(186, 92, 255), dark = rgb(86, 28, 140), base = 1 / 35, cap = 0.82, scale = 1.15, income = { 14, 32 } },
	{ id = 4, name = "레전더리", color = rgb(255, 190, 40), dark = rgb(150, 88, 0), base = 1 / 260, cap = 0.62, scale = 1.3, income = { 45, 110 } },
	{ id = 5, name = "신화", color = rgb(255, 72, 88), dark = rgb(138, 10, 30), base = 1 / 2400, cap = 0.42, scale = 1.45, income = { 150, 380 } },
	{ id = 6, name = "시크릿", color = rgb(64, 66, 84), dark = rgb(10, 10, 18), base = 1 / 26000, cap = 0.24, scale = 1.6, income = { 550, 1400 } },
	{ id = 7, name = "이터널", color = rgb(62, 245, 205), dark = rgb(0, 100, 88), base = 1 / 260000, cap = 0.12, scale = 1.8, income = { 2200, 5500 } },
	{ id = 8, name = "디바인", color = rgb(255, 244, 170), dark = rgb(178, 120, 20), base = 1 / 2600000, cap = 0.05, scale = 2.05, income = { 9000, 24000 } },
} :: { Rarity }

-- ------------------------------------------------------------
--  변이 (알이 다시 올라올 때 붙습니다)
-- ------------------------------------------------------------
export type Mutation = { key: string, name: string, mult: number, chance: number, color: Color3 }
Config.Mutations = {
	{ key = "toxic", name = "오염", mult = 1.5, chance = 0.10, color = rgb(132, 224, 60) },
	{ key = "galaxy", name = "갤럭시", mult = 2, chance = 0.045, color = rgb(150, 96, 255) },
	{ key = "gold", name = "금", mult = 3, chance = 0.015, color = rgb(255, 208, 56) },
} :: { Mutation }

-- ------------------------------------------------------------
--  덤벨 (순서대로, 업그레이드마다 가격 1.5배)
-- ------------------------------------------------------------
Config.DumbbellFirstCost = 400
Config.DumbbellCostMult = 1.5

export type Dumbbell = { name: string, xp: number, color: Color3, dark: Color3, material: string?, glow: boolean? }
Config.Dumbbells = {
	{ name = "일반", xp = 1, color = rgb(150, 156, 166), dark = rgb(84, 88, 98) },
	{ name = "흙", xp = 1.5, color = rgb(134, 90, 54), dark = rgb(84, 54, 32) },
	{ name = "비닐", xp = 2.2, color = rgb(214, 236, 244), dark = rgb(140, 190, 210) },
	{ name = "나무", xp = 3.2, color = rgb(190, 132, 74), dark = rgb(120, 76, 38) },
	{ name = "돌", xp = 4.6, color = rgb(128, 130, 134), dark = rgb(80, 82, 88) },
	{ name = "플라스틱", xp = 6.5, color = rgb(255, 88, 88), dark = rgb(40, 120, 255) },
	{ name = "구리", xp = 9, color = rgb(216, 122, 68), dark = rgb(140, 70, 34) },
	{ name = "철", xp = 12.5, color = rgb(206, 212, 220), dark = rgb(112, 120, 132) },
	{ name = "금", xp = 17, color = rgb(255, 204, 48), dark = rgb(190, 130, 10) },
	{ name = "자수정", xp = 23, color = rgb(170, 92, 240), dark = rgb(96, 40, 160), glow = true },
	{ name = "에메랄드", xp = 31, color = rgb(38, 206, 110), dark = rgb(10, 120, 60), glow = true },
	{ name = "루비", xp = 42, color = rgb(240, 40, 72), dark = rgb(140, 10, 36), glow = true },
	{ name = "청금석", xp = 56, color = rgb(44, 84, 220), dark = rgb(222, 180, 60), glow = true },
	{ name = "다이아몬드", xp = 75, color = rgb(120, 236, 255), dark = rgb(40, 150, 200), glow = true },
	{ name = "코발트", xp = 100, color = rgb(20, 70, 190), dark = rgb(8, 28, 92), glow = true },
	{ name = "로듐", xp = 132, color = rgb(244, 232, 240), dark = rgb(196, 150, 184), glow = true },
	{ name = "트리튬", xp = 175, color = rgb(120, 255, 150), dark = rgb(20, 60, 40), glow = true },
	{ name = "울트라", xp = 235, color = rgb(255, 70, 220), dark = rgb(60, 240, 255), glow = true },
} :: { Dumbbell }

-- ------------------------------------------------------------
--  훈련
-- ------------------------------------------------------------
Config.RepSeconds = 1.4 -- 한 번 들었다 내리는 시간
Config.BoostSeconds = 10 -- x2 지속 시간
Config.BoostOfferMin = 14 -- x2 버튼이 나오는 간격 (최소)
Config.BoostOfferMax = 30 -- x2 버튼이 나오는 간격 (최대)
Config.BoostOfferLife = 6 -- x2 버튼이 떠 있는 시간

-- 필요한 경험치 = XpBase * 레벨^XpPower * XpGrowth^레벨
Config.XpBase = 4
Config.XpPower = 1.15
Config.XpGrowth = 1.0235

-- ------------------------------------------------------------
--  기지
-- ------------------------------------------------------------
Config.BaseStartSlots = 5
Config.BaseMaxSlots = 32
Config.BaseFirstCost = 100
Config.BaseCostMult = 1.5
Config.BagLimit = 200
Config.SellSeconds = 45 -- 판매가 = 초당 수익 x 이 값

-- ------------------------------------------------------------
--  땅 깊이 (미터). 지구 반지름이 6,371km 입니다.
-- ------------------------------------------------------------
Config.MaxDepth = 6371000
Config.StartDepth = 12
Config.CoreLevel = 200 -- 이 레벨이면 지구 핵 중심까지 도달
Config.DepthCurve = 0.85
Config.CoreLuckBonus = 1.5

export type Layer = {
	name: string,
	from: number,
	color: Color3,
	color2: Color3,
	wall: Color3,
	light: Color3,
	deco: string,
	decoColor: Color3,
	neon: boolean?,
}
Config.Layers = {
	{ name = "흙층", from = 0, color = rgb(134, 92, 56), color2 = rgb(116, 78, 46), wall = rgb(84, 56, 34), light = rgb(255, 236, 206), deco = "root", decoColor = rgb(196, 150, 96) },
	{ name = "진흙층", from = 30, color = rgb(176, 112, 78), color2 = rgb(158, 96, 64), wall = rgb(112, 66, 44), light = rgb(255, 222, 196), deco = "stone", decoColor = rgb(216, 176, 142) },
	{ name = "화석층", from = 120, color = rgb(198, 178, 138), color2 = rgb(180, 158, 118), wall = rgb(128, 110, 80), light = rgb(255, 244, 214), deco = "bone", decoColor = rgb(250, 246, 230) },
	{ name = "석탄층", from = 450, color = rgb(92, 94, 104), color2 = rgb(78, 80, 90), wall = rgb(46, 48, 58), light = rgb(214, 224, 255), deco = "ore", decoColor = rgb(22, 22, 28) },
	{ name = "철광석층", from = 1500, color = rgb(122, 126, 136), color2 = rgb(106, 110, 122), wall = rgb(66, 70, 82), light = rgb(255, 232, 220), deco = "ore", decoColor = rgb(236, 170, 128) },
	{ name = "자수정 동굴", from = 5000, color = rgb(92, 62, 132), color2 = rgb(78, 50, 116), wall = rgb(44, 26, 74), light = rgb(222, 186, 255), deco = "crystal", decoColor = rgb(200, 120, 255) },
	{ name = "지하 호수", from = 14000, color = rgb(44, 108, 150), color2 = rgb(36, 94, 136), wall = rgb(18, 52, 86), light = rgb(170, 232, 255), deco = "crystal", decoColor = rgb(92, 230, 255) },
	{ name = "황금 광맥", from = 35000, color = rgb(132, 96, 44), color2 = rgb(114, 82, 36), wall = rgb(72, 48, 16), light = rgb(255, 228, 150), deco = "ore", decoColor = rgb(255, 210, 50) },
	{ name = "마그마 바다", from = 90000, color = rgb(74, 40, 40), color2 = rgb(60, 32, 34), wall = rgb(255, 104, 24), light = rgb(255, 168, 110), deco = "lava", decoColor = rgb(255, 128, 20), neon = true },
	{ name = "상부 맨틀", from = 300000, color = rgb(168, 62, 32), color2 = rgb(146, 50, 26), wall = rgb(96, 24, 10), light = rgb(255, 176, 120), deco = "lava", decoColor = rgb(255, 176, 44) },
	{ name = "하부 맨틀", from = 900000, color = rgb(196, 42, 44), color2 = rgb(170, 32, 38), wall = rgb(108, 10, 20), light = rgb(255, 150, 130), deco = "crystal", decoColor = rgb(255, 110, 90) },
	{ name = "외핵", from = 2890000, color = rgb(255, 150, 30), color2 = rgb(240, 126, 20), wall = rgb(255, 92, 10), light = rgb(255, 214, 140), deco = "lava", decoColor = rgb(255, 240, 130), neon = true },
	{ name = "지구 핵", from = 5150000, color = rgb(255, 226, 120), color2 = rgb(255, 206, 84), wall = rgb(255, 246, 190), light = rgb(255, 250, 222), deco = "core", decoColor = rgb(255, 255, 255), neon = true },
} :: { Layer }

-- ------------------------------------------------------------
--  소리 (로블록스에 기본으로 들어있는 소리. 마음에 드는 ID로 바꿔도 됩니다)
-- ------------------------------------------------------------
Config.Sounds = {
	Click = "rbxasset://sounds/clickfast.wav",
	Ping = "rbxasset://sounds/electronicpingshort.wav",
	Whoosh = "rbxasset://sounds/swordlunge.wav",
	Hit = "rbxasset://sounds/collide.wav",
	Break = "rbxasset://sounds/snap.mp3",
	Boom = "rbxasset://sounds/bass.wav",
	Win = "rbxasset://sounds/victory.wav",
	Lift = "rbxasset://sounds/switch.wav",
	Music = "", -- 배경음악 ID를 넣으면 재생됩니다 (예: "rbxassetid://1234567")
}

return Config
