--[[
	성장 속도 시뮬레이션:  lune run tests/balance.luau
	실제 규칙(Rules)으로 "평범하게 하는 사람"이 환생 8번까지 얼마나 걸리는지 계산한다.
]]
local process = require("@lune/process")
local load = require("./load")
local Rules, Config, Monsters, Format = load("Rules"), load("Config"), load("Monsters"), load("Format")

local function random(seed)
	local s = seed
	return function()
		s = (s * 1103515245 + 12345) % 2147483648
		return s / 2147483648
	end
end

-- style: focus = 화면을 보고 있는 비율, steal = 훔치기 간격(초, 0이면 안 함)
local function play(style, passes, seed, limit)
	local rng, data, now = random(seed), Rules.newData(), 1000
	local times, mergeCount, last = {}, 0, 0
	local nextSteal, nextNest = 120, 300
	for t = 1, limit do
		now += 1
		Rules.addEarnings(data, Rules.rate(data, passes, now) * (if t % 540 < 120 and (t // 540) % 3 == 1 then 2 else 1))
		for _, s in data.slots do
			if s.hatch <= now then
				Rules.discover(data, s)
			end
		end
		while Rules.claimIndex(data) do end
		local function makeRoom(value, price)
			if Rules.freeSlot(data, passes) then
				return true
			end
			for key in data.slots do
				if Rules.merge(data, key, now) then
					mergeCount += 1
					return true
				end
			end
			local worst, low = nil, math.huge
			for key, s in data.slots do
				-- 같은 종이 두 마리면 합체하려고 남겨 둔다.
				local worth = Rules.income(s)
				if s.hatch <= now and not s.partner and worth < low then
					worst, low = key, worth
				end
			end
			-- 바꿔 끼운 값을 5분 안에 못 벌면 사지 않는다.
			local gain = (value - low) * Rules.multiplier(data, passes) * 300
			if worst and low * 1.3 < value and (price or 0) < gain then
				Rules.sell(data, worst, now)
				return true
			end
			return false
		end
		local cost = Rules.rebirthCost(data.rebirths)
		local saving = data.cash + Rules.rate(data, passes, now) * 240 > cost -- 환생이 가까우면 돈을 모은다.
		if t % 2 == 0 and rng() < style.focus and not saving then
			local id = Rules.rollSpecies(Rules.tier(data, passes, now), Rules.maxSpecies(data), rng)
			local mu = Rules.rollMutation(1, rng)
			local value = Rules.income({ id = id, mu = mu, st = 1 })
			if data.cash >= Rules.price(id) and rng() < 0.6 and makeRoom(value, Rules.price(id)) then
				Rules.buyEgg(data, passes, id, mu, now)
			end
		end
		if style.steal > 0 and t >= nextSteal then
			nextSteal = t + style.steal
			Rules.addEarnings(data, Rules.stealBonus(data, passes, now))
			local i = math.clamp(Rules.tier(data, passes, now) - math.floor(rng() * 3) - 1, 1, 40)
			local id = Monsters.list[i].id
			if makeRoom(Rules.speciesIncome(id)) then
				Rules.place(data, passes, id, Rules.rollMutation(1, rng), 1, now)
			end
		end
		if style.steal > 0 and t >= nextNest then
			nextNest = t + 600
			local i = math.clamp(Rules.tier(data, passes, now) + 1 + math.floor(rng() * 3), 1, Rules.maxSpecies(data))
			local id = Monsters.list[i].id
			if makeRoom(Rules.speciesIncome(id)) then
				Rules.place(data, passes, id, Rules.rollMutation(4, rng), 1, now + 30)
			end
		end
		if data.cash >= cost then
			local best, high = nil, 0
			for key, s in data.slots do
				if Rules.income(s) > high and s.hatch <= now then
					best, high = key, Rules.income(s)
				end
			end
			if best then
				Rules.setPartner(data, best, now)
			end
			Rules.rebirth(data)
			table.insert(times, (t - last) / 60)
			last = t
			if #times == 8 then
				return times, t / 3600, Rules.indexCount(data), mergeCount
			end
		end
	end
	return times, limit / 3600, Rules.indexCount(data), mergeCount
end

local CASES = {
	{ "느긋하게", { focus = 0.25, steal = 0 }, {} },
	{ "평범하게", { focus = 0.5, steal = 90 }, {} },
	{ "열심히", { focus = 0.9, steal = 45 }, {} },
	{ "평범+수입 2배", { focus = 0.5, steal = 90 }, { Double = true } },
	{ "평범+패스 전부", { focus = 0.5, steal = 90 }, { Double = true, Vip = true, Slots = true, Hatch = true, Collect = true } },
	{ "평범+전용 큐비 3종", { focus = 0.5, steal = 90 }, { Kitsune = true, Mecha = true, Aurora = true } },
	{ "전부 다 삼", { focus = 0.5, steal = 90 }, { Double = true, Vip = true, Slots = true, Hatch = true, Collect = true, Kitsune = true, Mecha = true, Aurora = true } },
}
local RUNS = 3

-- 유형 번호를 받으면 그 유형만 계산한다. (아래에서 동시에 실행)
local only = tonumber(process.args[1])
if only then
	local case = CASES[only]
	local sum, total, index, merges = {}, 0, 0, 0
	for seed = 1, RUNS do
		local times, hours, n, m = play(case[2], case[3], seed * 7919, 3600 * 45)
		for i, v in times do
			sum[i] = (sum[i] or 0) + v / RUNS
		end
		total, index, merges = total + hours / RUNS, index + n / RUNS, merges + m / RUNS
	end
	local text = {}
	for i = 1, 8 do
		text[i] = if sum[i] then string.format("%.0f", sum[i]) else "-"
	end
	print(string.format("%s 환생까지(분) %s | 합계 %.1f시간, 도감 %.0f칸, 합체 %.0f번", case[1], table.concat(text, " "), total, index, merges))
	print(`#{sum[1] or 999} {#sum} {total}`)
	process.exit(0)
end

print("종별 가격/수입")
for _, i in { 1, 4, 8, 12, 16, 20, 24, 30, 35, 38, 40 } do
	local m = Monsters.list[i]
	print(string.format("  %2d %-14s 가격 %-7s 초당 %s", i, m.name, Format.short(Rules.price(m.id)), Format.short(Rules.speciesIncome(m.id))))
end

local task = require("@lune/task")
local results, done = {}, 0
for i in CASES do
	task.spawn(function()
		local out = process.exec(process.env.LUNE or "lune", { "run", "tests/balance.luau", tostring(i) }).stdout
		local first, count, total = string.match(out, "#(%S+) (%S+) (%S+)")
		results[i] = { first = tonumber(first), count = tonumber(count), total = tonumber(total), text = string.match(out, "[^\n]+") }
		done += 1
	end)
end
while done < #CASES do
	task.wait(0.05)
end
for _, r in results do
	print(r.text)
end

local ok = true
local function expect(name, pass)
	ok = ok and pass
	print((if pass then "✅ " else "❌ ") .. name)
end
local normal = results[2]
expect("첫 환생이 15~40분", normal.first >= 15 and normal.first <= 40)
expect("환생 8번(모든 종 해금)이 7~16시간", normal.count == 8 and normal.total >= 7 and normal.total <= 16)
expect("돈도 안 쓰고 훔치지도 않고 느긋하게 해도 끝까지 갈 수 있음", results[1].count == 8)
expect("열심히 하면 평범하게 하는 것보다 15% 이상 빠름", results[3].total <= normal.total * 0.85)
expect("전용 큐비까지 전부 사도 4배 넘게 빨라지지 않음", normal.total / results[7].total <= 4)
process.exit(if ok then 0 else 1)
