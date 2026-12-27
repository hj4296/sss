--!strict
-- 게임 규칙 (순수 계산). 서버만 이 함수로 데이터를 바꾸고, 클라이언트는 표시할 때만 읽는다.
local Config = require(script.Parent.Config)
local Monsters = require(script.Parent.Monsters)

export type Slot = { id: string, mu: number, st: number, hatch: number, pend: number, partner: boolean?, egg: boolean?, busy: boolean? }
export type Gift = { id: string, mu: number }
export type Quest = { key: string, level: number, count: number, claimed: boolean }
export type Data = {
	version: number, cash: number, earned: number, shards: number, rebirths: number, playTime: number, lastSeen: number,
	slots: { [string]: Slot }, index: { [string]: boolean }, indexClaimed: number, upgrades: { [string]: number },
	stats: { [string]: number }, dailyDay: number, dailyStreak: number, questDay: number, quests: { Quest },
	starter: boolean, receipts: { string }, nests: { [string]: number }, gifts: { Gift },
}
export type Passes = { [string]: boolean }

local Rules = {}
Rules.speciesCount = #Monsters.list
Rules.maxSlots = Config.BaseSlots + Config.MaxBonusSlots + Config.PassSlots

function Rules.newData(): Data
	return {
		version = 1, cash = Config.StartCash, earned = 0, shards = 0, rebirths = 0, playTime = 0, lastSeen = 0,
		slots = {}, index = {}, indexClaimed = 0, upgrades = {}, stats = {}, dailyDay = 0, dailyStreak = 0,
		questDay = 0, quests = {}, starter = false, receipts = {}, nests = {}, gifts = {},
	}
end

function Rules.reconcile(saved: any): Data
	local data: any = Rules.newData()
	if type(saved) == "table" then
		for key, default in data do
			if type(saved[key]) == type(default) then
				data[key] = saved[key]
			end
		end
	end
	for key, slot in data.slots do -- 삭제된 종이 있으면 버린다.
		if not Monsters.byId[slot.id] then
			data.slots[key] = nil
		else
			slot.busy = nil -- 누가 들고 가던 중에 저장된 표시는 지운다.
		end
	end
	return data
end

-- ───────────── 값 계산 ─────────────
local function pretty(value: number): number -- 앞 두 자리만 남긴다: 1234 -> 1200
	if value < 10 then
		return math.max(1, math.floor(value + 0.5))
	end
	local unit = 10 ^ (math.floor(math.log10(value)) - 1)
	return math.floor(value / unit + 0.5) * unit
end

function Rules.speciesIncome(id: string): number
	return pretty(Config.BaseIncome * Config.IncomeGrowth ^ (Monsters.order[id] - 1))
end

function Rules.price(id: string): number
	local i = Monsters.order[id] - 1
	return pretty(Rules.speciesIncome(id) * Config.BasePayback * Config.PaybackGrowth ^ i)
end

function Rules.income(slot: { id: string, mu: number, st: number }): number
	return Rules.speciesIncome(slot.id) * Config.Mutations[slot.mu].mult * Config.StarMult[slot.st]
end

function Rules.sellPrice(slot: Slot): number
	return math.floor(Rules.price(slot.id) * Config.SellRate * 3 ^ (slot.st - 1))
end

function Rules.level(data: Data, key: string): number
	return data.upgrades[key] or 0
end

local function upgrade(data: Data, key: string): number
	for _, info in Config.Upgrades do
		if info.key == key then
			return info.step * Rules.level(data, key)
		end
	end
	return 0
end
Rules.upgradeValue = upgrade

-- 가지고 있는 전용 큐비의 수입 보너스 합
function Rules.premiumBonus(passes: Passes): number
	local total = 0
	for _, pass in Config.Passes do
		if pass.bonus and passes[pass.key] then
			total += pass.bonus
		end
	end
	return total
end

function Rules.multiplier(data: Data, passes: Passes): number
	return (1 + Config.RebirthBonus * data.rebirths)
		* (1 + upgrade(data, "income"))
		* (1 + Config.IndexBonus * data.indexClaimed)
		* (if passes.Double then 2 else 1)
		* (if passes.Vip then 1.25 else 1)
		* (1 + Rules.premiumBonus(passes))
end

-- 부화가 끝난 큐비 전체의 초당 수입
function Rules.rate(data: Data, passes: Passes, now: number): number
	local total = 0
	for _, slot in data.slots do
		if slot.hatch <= now then
			total += Rules.income(slot)
		end
	end
	return total * Rules.multiplier(data, passes)
end

function Rules.slotCount(data: Data, passes: Passes): number
	return Config.BaseSlots + math.min(data.rebirths, Config.MaxBonusSlots) + (if passes.Slots then Config.PassSlots else 0)
end

function Rules.freeSlot(data: Data, passes: Passes): string?
	for i = 1, Rules.slotCount(data, passes) do
		if not data.slots[tostring(i)] then
			return tostring(i)
		end
	end
	return nil
end

function Rules.hatchTime(data: Data, passes: Passes, id: string): number
	local base = Config.Rarities[Monsters.byId[id].rarity].hatch
	return base * (1 - upgrade(data, "hatch")) / (if passes.Hatch then 2 else 1)
end

function Rules.maxSpecies(data: Data): number
	return math.min(Rules.speciesCount, Config.StartSpecies + Config.SpeciesPerRebirth * data.rebirths)
end

-- 이 플레이어에게 어울리는 알 단계: 약 75초 수입이나 가진 돈으로 살 수 있는 가장 비싼 종
function Rules.tier(data: Data, passes: Passes, now: number): number
	local budget = math.max(data.cash, Rules.rate(data, passes, now) * 75)
	local tier = 1
	for i = 1, Rules.maxSpecies(data) do
		if Rules.price(Monsters.list[i].id) <= budget then
			tier = i
		end
	end
	return tier
end

function Rules.rollSpecies(tier: number, max: number, random: () -> number): string
	local total = 0
	for _, row in Config.EggOffsets do
		total += row[2]
	end
	local pick = random() * total
	for _, row in Config.EggOffsets do
		pick -= row[2]
		if pick <= 0 then
			return Monsters.list[math.clamp(tier + row[1], 1, max)].id
		end
	end
	return Monsters.list[tier].id
end

function Rules.rollMutation(luck: number, random: () -> number): number
	local pick = random()
	for i = #Config.Mutations, 2, -1 do
		pick -= Config.Mutations[i].chance * luck
		if pick <= 0 then
			return i
		end
	end
	return 1
end

-- ───────────── 행동 ─────────────
function Rules.addEarnings(data: Data, amount: number)
	data.cash += amount
	data.earned += amount
end

function Rules.count(data: Data, key: string, amount: number?)
	local n = amount or 1
	data.stats[key] = (data.stats[key] or 0) + n
	for _, quest in data.quests do
		if quest.key == key then
			quest.count = math.min(quest.count + n, Rules.questGoal(quest))
		end
	end
end

function Rules.place(data: Data, passes: Passes, id: string, mu: number, st: number, hatchAt: number): string?
	local free = Rules.freeSlot(data, passes)
	if free then
		data.slots[free] = { id = id, mu = mu, st = st, hatch = hatchAt, pend = 0, egg = true }
	end
	return free
end

function Rules.buyEgg(data: Data, passes: Passes, id: string, mu: number, now: number): (boolean, string)
	local price = Rules.price(id)
	if not Rules.freeSlot(data, passes) then
		return false, "자리가 없어요! 큐비를 팔거나 합체해 보세요."
	elseif data.cash < price then
		return false, "돈이 부족해요!"
	end
	data.cash -= price
	Rules.place(data, passes, id, mu, 1, now + Rules.hatchTime(data, passes, id))
	Rules.count(data, "buy")
	return true, ""
end

function Rules.stealBonus(data: Data, passes: Passes, now: number): number
	return math.floor(math.max(25, Rules.rate(data, passes, now) * Config.StealBonusSeconds))
end

-- 도감에 등록. 처음 보는 칸이면 true
function Rules.discover(data: Data, slot: Slot): boolean
	local key = `{slot.id}:{slot.mu}`
	if data.index[key] then
		return false
	end
	data.index[key] = true
	return true
end

function Rules.indexCount(data: Data): number
	local n = 0
	for _ in data.index do
		n += 1
	end
	return n
end

function Rules.claimIndex(data: Data): boolean
	local goal = Config.IndexGoals[data.indexClaimed + 1]
	if not goal or Rules.indexCount(data) < goal then
		return false
	end
	data.indexClaimed += 1
	data.shards += Config.IndexShards
	return true
end

function Rules.sell(data: Data, key: string, now: number): (boolean, number)
	local slot = data.slots[key]
	if not slot or slot.partner or slot.busy or slot.hatch > now then
		return false, 0
	end
	local value = Rules.sellPrice(slot) + slot.pend
	data.slots[key] = nil
	data.cash += value
	return true, value
end

-- 합체에 쓸 같은 종·같은 별 3마리. 고른 칸이 항상 포함된다.
function Rules.mergeGroup(data: Data, key: string, now: number): { string }?
	local target = data.slots[key]
	if not target or target.st >= #Config.StarMult or target.busy or target.hatch > now then
		return nil
	end
	local others = {}
	for other, slot in data.slots do
		if other ~= key and slot.id == target.id and slot.st == target.st and not slot.busy and slot.hatch <= now then
			table.insert(others, other)
		end
	end
	if #others < 2 then
		return nil
	end
	table.sort(others, function(a, b) -- 흔한 변종부터 재료로 쓴다.
		local x, y = data.slots[a], data.slots[b]
		if x.mu ~= y.mu then
			return x.mu < y.mu
		end
		return (tonumber(a) or 0) < (tonumber(b) or 0)
	end)
	return { key, others[1], others[2] }
end

function Rules.merge(data: Data, key: string, now: number): boolean
	local group = Rules.mergeGroup(data, key, now)
	if not group then
		return false
	end
	local target = data.slots[key]
	for i = 2, 3 do
		local used = data.slots[group[i]]
		target.mu = math.max(target.mu, used.mu) -- 가장 좋은 변종을 이어받는다.
		target.pend += used.pend
		target.partner = target.partner or used.partner
		data.slots[group[i]] = nil
	end
	target.st += 1
	Rules.count(data, "merge")
	return true
end

function Rules.setPartner(data: Data, key: string, now: number): boolean
	local target = data.slots[key]
	if not target or target.busy or target.hatch > now then
		return false
	end
	for _, slot in data.slots do
		slot.partner = nil
	end
	target.partner = true
	return true
end

function Rules.rebirthCost(rebirths: number): number
	local costs = Config.RebirthCosts
	if rebirths < #costs then
		return costs[rebirths + 1]
	end
	return costs[#costs] * Config.RebirthCostGrowth ^ (rebirths - #costs + 1)
end

-- 돈과 큐비는 처음으로, 짝꿍 한 마리·도감·별조각·강화는 그대로.
function Rules.rebirth(data: Data): boolean
	if data.cash < Rules.rebirthCost(data.rebirths) then
		return false
	end
	local partner: Slot? = nil
	for _, slot in data.slots do
		if slot.partner then
			partner = slot
		end
	end
	data.slots = {}
	if partner then
		partner.pend = 0
		partner.busy = nil
		data.slots["1"] = partner
	end
	data.rebirths += 1
	data.cash = Config.StartCash
	data.shards += 15
	return true
end

function Rules.upgradeCost(level: number): number
	return 5 + level * 3
end

function Rules.buyUpgrade(data: Data, key: string): (boolean, string)
	for _, info in Config.Upgrades do
		if info.key == key then
			local level = Rules.level(data, key)
			if level >= info.max then
				return false, "이미 최고 단계예요!"
			elseif data.shards < Rules.upgradeCost(level) then
				return false, "별조각이 부족해요!"
			end
			data.shards -= Rules.upgradeCost(level)
			data.upgrades[key] = level + 1
			return true, `{info.name} 강화 {level + 1}단계!`
		end
	end
	return false, "없는 강화예요."
end

-- ───────────── 매일 콘텐츠 ─────────────
function Rules.questGoal(quest: Quest): number
	for _, info in Config.Quests do
		if info.key == quest.key then
			return info.goals[quest.level]
		end
	end
	return 1
end

function Rules.rollQuests(data: Data, today: number, random: () -> number): boolean
	if data.questDay == today and #data.quests > 0 then
		return false
	end
	data.questDay = today
	data.quests = {}
	local pool = table.clone(Config.Quests)
	for level = 1, 3 do
		local info = table.remove(pool, math.floor(random() * #pool) + 1) :: any
		table.insert(data.quests, { key = info.key, level = level, count = 0, claimed = false })
	end
	return true
end

function Rules.claimQuest(data: Data, i: number): number
	local quest = data.quests[i]
	if not quest or quest.claimed or quest.count < Rules.questGoal(quest) then
		return 0
	end
	quest.claimed = true
	data.shards += Config.QuestShards[quest.level]
	return Config.QuestShards[quest.level]
end

function Rules.dailyIndex(data: Data, today: number): number?
	if data.dailyDay >= today then
		return nil
	end
	local streak = if data.dailyDay == today - 1 then data.dailyStreak else 0
	return streak % #Config.DailyShards + 1
end

function Rules.claimDaily(data: Data, passes: Passes, today: number): number
	local i = Rules.dailyIndex(data, today)
	if not i then
		return 0
	end
	data.dailyDay, data.dailyStreak = today, i
	local reward = Config.DailyShards[i] * (if passes.Vip then 2 else 1)
	data.shards += reward
	return reward
end

function Rules.offline(data: Data, passes: Passes, now: number): (number, number)
	if data.lastSeen <= 0 then
		return 0, 0
	end
	local limit = (Config.OfflineHours + upgrade(data, "offline")) * 3600
	local away = math.clamp(now - data.lastSeen, 0, limit)
	if away < 60 then
		return 0, away
	end
	return math.floor(Rules.rate(data, passes, now) * away * Config.OfflineRate * (if passes.Vip then 2 else 1)), away
end

-- 선물 알: 자리가 없으면 자리가 날 때까지 보관함에서 기다린다.
function Rules.gift(data: Data, id: string, mu: number)
	table.insert(data.gifts, { id = id, mu = mu })
end

function Rules.openGift(data: Data, passes: Passes, now: number): Gift?
	if #data.gifts == 0 or not Rules.freeSlot(data, passes) then
		return nil
	end
	local gift = table.remove(data.gifts, 1) :: Gift
	Rules.place(data, passes, gift.id, gift.mu, 1, now + Rules.hatchTime(data, passes, gift.id))
	return gift
end

-- 돈 묶음 상품이 지금 얼마인지
function Rules.cashPack(data: Data, passes: Passes, product: Config.Product, now: number): number
	return math.floor(math.max(product.floor or 0, Rules.rate(data, passes, now) * (product.minutes or 0) * 60))
end

-- 로벅스 상품 지급. 같은 영수증이 다시 오면 false (중복 지급 방지)
function Rules.grantProduct(data: Data, passes: Passes, product: Config.Product, purchaseId: string, now: number): boolean
	if table.find(data.receipts, purchaseId) then
		return false
	end
	table.insert(data.receipts, purchaseId)
	while #data.receipts > 60 do
		table.remove(data.receipts, 1)
	end
	if product.key == "Starter" then
		data.shards += 30
		if data.starter then
			data.shards += 30 -- 이미 받은 사람이 또 샀다면 별조각으로 대신 준다.
		else
			data.starter = true
			Rules.gift(data, "fox", 2)
		end
	elseif product.key == "HatchNow" then
		local any = false
		for _, slot in data.slots do
			if slot.hatch > now then
				slot.hatch, any = now, true
			end
		end
		if not any then
			data.shards += 6 -- 깨울 알이 없었다면 별조각으로 대신 준다.
		end
	elseif product.key ~= "ServerBoost" then
		Rules.addEarnings(data, Rules.cashPack(data, passes, product, now))
	end
	return true
end

return Rules
