--!strict
--[[
	게임 규칙 (순수 로직)
	플레이어 데이터 표만 바꾸고 로블록스 기능은 쓰지 않아서, 스튜디오 밖에서도 테스트할 수 있습니다.
	서버만 이 함수들로 데이터를 바꿉니다.
]]

local Config = require(script.Parent.Config)

export type Data = {
	version: number,
	coins: number,
	stage: number, -- 1~20 = 도전 중인 스테이지, 21 = 완주
	wins: number,
	best: number, -- 최고 기록(밀리초), 0 = 없음
	runTime: number, -- 이번 도전에서 흐른 시간(초)
	assisted: boolean, -- 스킵이나 코일을 쓴 도전은 기록에서 제외
	collected: { [string]: boolean },
	trails: { [string]: boolean },
	equipped: string,
	skips: number,
	dailyDay: number,
	dailyStreak: number,
	receipts: { string },
}

local Rules = {}

local FINISHED = Config.StageCount + 1
local MAX_RECEIPTS = 100

function Rules.newData(): Data
	return {
		version = 1,
		coins = 0,
		stage = 1,
		wins = 0,
		best = 0,
		runTime = 0,
		assisted = false,
		collected = {},
		trails = {},
		equipped = "",
		skips = Config.StartSkips,
		dailyDay = 0,
		dailyStreak = 0,
		receipts = {},
	}
end

-- 저장된 데이터에 빠졌거나 형식이 다른 항목을 기본값으로 채운다.
function Rules.reconcile(saved: any): Data
	local data: any = Rules.newData()
	if type(saved) == "table" then
		for key, default in data do
			if type(saved[key]) == type(default) then
				data[key] = saved[key]
			end
		end
	end
	data.stage = math.clamp(math.floor(data.stage), 1, FINISHED)
	return data
end

function Rules.isFinished(data: Data): boolean
	return data.stage >= FINISHED
end

-- 다음 체크포인트에 도착. 순서대로 밟을 때만 인정한다.
function Rules.reach(data: Data, stage: number, mult: number): (boolean, number)
	if stage ~= data.stage + 1 or stage > Config.StageCount then
		return false, 0
	end
	local reward = Config.StageReward[Config.worldOf(data.stage)] * mult
	data.stage = stage
	data.coins += reward
	return true, reward
end

function Rules.finish(data: Data, mult: number): (boolean, number, boolean)
	if data.stage ~= Config.StageCount then
		return false, 0, false
	end
	local reward = Config.FinishReward * mult
	data.stage = FINISHED
	data.wins += 1
	data.coins += reward
	local time = math.floor(data.runTime * 1000)
	local newBest = not data.assisted and time > 0 and (data.best == 0 or time < data.best)
	if newBest then
		data.best = time
	end
	return true, reward, newBest
end

function Rules.restart(data: Data)
	data.stage = 1
	data.runTime = 0
	data.assisted = false
	data.collected = {}
end

function Rules.collect(data: Data, coinId: string, coinStage: number, mult: number): (boolean, number)
	if data.collected[coinId] or coinStage > data.stage then
		return false, 0
	end
	local value = Config.CoinValue * mult
	data.collected[coinId] = true
	data.coins += value
	return true, value
end

function Rules.skip(data: Data): (boolean, string)
	if Rules.isFinished(data) then
		return false, "이미 완주했어요!"
	elseif data.stage == Config.StageCount then
		return false, "마지막 스테이지는 직접 깨야 해요!"
	elseif data.skips < 1 then
		return false, "스킵권이 없어요. 상점에서 살 수 있어요!"
	end
	data.skips -= 1
	data.stage += 1
	data.assisted = true
	return true, "스테이지를 건너뛰었어요!"
end

function Rules.buySkip(data: Data): (boolean, string)
	if data.coins < Config.SkipPrice then
		return false, "코인이 부족해요!"
	end
	data.coins -= Config.SkipPrice
	data.skips += 1
	return true, "스킵권을 샀어요!"
end

-- 트레일을 사거나, 이미 있으면 착용/해제한다.
function Rules.useTrail(data: Data, id: string): (boolean, string)
	local trail = Config.findTrail(id)
	if not trail then
		return false, "없는 아이템이에요."
	end
	if data.trails[id] then
		data.equipped = if data.equipped == id then "" else id
		return true, if data.equipped == id then `{trail.name} 트레일 착용!` else "트레일을 벗었어요."
	end
	local needWins = trail.needWins or 0
	if data.wins < needWins then
		return false, `{needWins}번 완주하면 살 수 있어요!`
	elseif data.coins < trail.price then
		return false, "코인이 부족해요!"
	end
	data.coins -= trail.price
	data.trails[id] = true
	data.equipped = id
	return true, `{trail.name} 트레일을 샀어요!`
end

-- 오늘 받을 출석 보상이 며칠째인지. 이미 받았으면 nil.
function Rules.dailyIndex(data: Data, today: number): number?
	if data.dailyDay >= today then
		return nil
	end
	local streak = if data.dailyDay == today - 1 then data.dailyStreak else 0
	return streak % #Config.DailyRewards + 1
end

function Rules.claimDaily(data: Data, today: number): (boolean, number)
	local index = Rules.dailyIndex(data, today)
	if not index then
		return false, 0
	end
	data.dailyDay = today
	data.dailyStreak = index
	data.coins += Config.DailyRewards[index]
	return true, Config.DailyRewards[index]
end

-- 로벅스 상품 지급. 같은 영수증은 두 번 지급하지 않는다.
function Rules.grantProduct(data: Data, product: Config.Product, receiptId: string): boolean
	if table.find(data.receipts, receiptId) then
		return false
	end
	table.insert(data.receipts, receiptId)
	while #data.receipts > MAX_RECEIPTS do
		table.remove(data.receipts, 1)
	end
	data.skips += product.skips or 0
	data.coins += product.coins or 0
	return true
end

return Rules
