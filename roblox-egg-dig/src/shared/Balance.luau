--!strict
-- 밸런스 계산식 (서버와 클라이언트가 같이 사용)
local Config = require(script.Parent.Config)

local Balance = {}

function Balance.xpNeed(level: number): number
	return math.floor(Config.XpBase * level ^ Config.XpPower * Config.XpGrowth ^ level + 2)
end

-- 레벨 -> 평균 깊이(m)
function Balance.depthOf(level: number): number
	local t = math.clamp((level - 1) / (Config.CoreLevel - 1), 0, 1)
	return Config.StartDepth * (Config.MaxDepth / Config.StartDepth) ^ (t ^ Config.DepthCurve)
end

-- 실제로 던졌을 때의 깊이 (조금씩 랜덤)
function Balance.rollDepth(level: number, rng: Random): number
	if level >= Config.CoreLevel then
		return Config.MaxDepth
	end
	return math.min(Config.MaxDepth, Balance.depthOf(level) * rng:NextNumber(0.85, 1.2))
end

function Balance.isCore(depth: number): boolean
	return depth >= Config.Layers[#Config.Layers].from
end

-- 깊이 -> 행운 배수. 200레벨 이후에는 레벨마다 1%씩 추가
function Balance.luckOf(depth: number, level: number, hasPass: boolean): number
	local luck = 1 + (depth / 50) ^ 0.72
	if Balance.isCore(depth) then
		luck *= Config.CoreLuckBonus
	end
	if level > Config.CoreLevel then
		luck *= 1 + (level - Config.CoreLevel) * 0.01
	end
	if hasPass then
		luck *= 2
	end
	return luck
end

-- 행운이 L일 때 각 등급이 나올 확률 (합계 1)
function Balance.rarityChances(luck: number): { number }
	local out = table.create(#Config.Rarities, 0)
	local left = 1
	for i = #Config.Rarities, 2, -1 do
		local r = Config.Rarities[i]
		local p = r.cap * (1 - math.exp(-(luck * r.base) / r.cap))
		out[i] = left * p
		left -= out[i]
	end
	out[1] = left
	return out
end

function Balance.layerIndex(depth: number): number
	for i = #Config.Layers, 1, -1 do
		if depth >= Config.Layers[i].from then
			return i
		end
	end
	return 1
end

function Balance.baseSlots(baseLevel: number): number
	return math.min(Config.BaseMaxSlots, Config.BaseStartSlots + baseLevel)
end

Balance.BaseMaxLevel = Config.BaseMaxSlots - Config.BaseStartSlots

-- 다음 단계 가격. 이미 최대면 nil
function Balance.baseCost(baseLevel: number): number?
	if baseLevel >= Balance.BaseMaxLevel then
		return nil
	end
	return math.floor(Config.BaseFirstCost * Config.BaseCostMult ^ baseLevel)
end

function Balance.dumbbellCost(tier: number): number? -- tier = 지금 가진 덤벨 번호
	if tier >= #Config.Dumbbells then
		return nil
	end
	return math.floor(Config.DumbbellFirstCost * Config.DumbbellCostMult ^ (tier - 1))
end

function Balance.mutationMult(mutation: number): number
	local m = Config.Mutations[mutation]
	return if m then m.mult else 1
end

return Balance
