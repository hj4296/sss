--!native
--!optimize 2
--[[
	맵 완주 검사 봇:  lune run tests/playbot.luau [스테이지 번호]
	실제 움직임 공식(src/shared/Motion)과 로블록스 중력으로 각 스테이지에 길이 있는지 탐색한다.
	사람에게 여유가 있도록 일부러 실제보다 느리고(15 < 16) 낮게(6.7 < 7.2) 뛴다.
	단순화한 물리라서 "깰 수 있는 구조인지"를 확인하는 용도이고, 체감 난이도는 직접 플레이해 봐야 안다.
]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local roblox = require("@lune/roblox")
local Motion = require("../src/shared/Motion")
local CFrame, Vector3 = roblox.CFrame, roblox.Vector3

local SPEED, GRAVITY, JUMP = 15, 196.2, math.sqrt(2 * 196.2 * 6.7)
local HALF, TALL, EDGE = 0.9, 5, 0.5
local DT, SUB = 1 / 30, 3
local BEAM, MAX_TIME = 160, 45

local map = serde.decode("json", fs.readFile("build/out/map.json"))

local function cf(list)
	return CFrame.new(table.unpack(list))
end

-- 스테이지 파트를 레인 좌표(x 오른쪽, y 위, f 앞)로 바꾼다.
local function load(stage: number)
	local lane = cf(map.pads[stage]):Inverse()
	local here, nextName = string.format("Stage%02d", stage), string.format("Stage%02d", stage + 1)
	local goalName = string.format("Checkpoint%02d", stage + 1)
	local solids, hazards, ladders = {}, {}, {}
	for _, p in map.parts do
		local isGoal = p.name == goalName
		local inNext = p.parent == nextName and (p.name == "Pad") or (stage == 20 and p.parent == "Finish")
		if p.parent == here or inNext or isGoal then
			local c = lane * cf(p.cf)
			local r = { c:GetComponents() }
			local s = p.size
			local hx = (math.abs(r[4]) * s[1] + math.abs(r[5]) * s[2] + math.abs(r[6]) * s[3]) / 2
			local hy = (math.abs(r[7]) * s[1] + math.abs(r[8]) * s[2] + math.abs(r[9]) * s[3]) / 2
			local hf = (math.abs(r[10]) * s[1] + math.abs(r[11]) * s[2] + math.abs(r[12]) * s[3]) / 2
			local a = p.attrs
			local e: any = { x = r[1], y = r[2], f = -r[3], hx = hx, hy = hy, hf = hf, round = p.shape == "Cylinder", goal = isGoal, name = p.name }
			if a.MoveOffset then
				local o = lane:VectorToWorldSpace(Vector3.new(table.unpack(a.MoveOffset)))
				e.move, e.period, e.phase = { o.X, o.Y, -o.Z }, a.Period, a.Phase
			end
			if a.BlinkOn then
				e.on, e.off, e.phase = a.BlinkOn, a.BlinkOff, a.Phase
			end
			e.fade, e.bounce = a.Fade, a.Bounce
			if a.Conveyor then
				local v = lane:VectorToWorldSpace(Vector3.new(table.unpack(a.Conveyor)))
				e.belt = { v.X, -v.Z }
			end
			if a.SpinSpeed then
				e.spin, e.ax, e.az, e.len, e.thick = a.SpinSpeed, r[4], r[10], s[1] / 2, s[3] / 2
				e.hy = s[2] / 2
			end
			if a.Kill then
				table.insert(hazards, e)
			elseif p.class == "TrussPart" then
				table.insert(ladders, e)
			elseif p.collide then
				table.insert(solids, e)
			end
		end
	end
	table.sort(solids, function(a, b)
		return a.f - a.hf < b.f - b.hf
	end)
	for i, s in solids do
		s.id = i
	end
	return solids, hazards, ladders
end

local function pose(e, t)
	if e.move then
		local k = Motion.slide(t, e.period, e.phase)
		return e.x + e.move[1] * k, e.y + e.move[2] * k, e.f + e.move[3] * k
	end
	return e.x, e.y, e.f
end
local function solidOn(e, t, fades)
	if e.on and not Motion.blink(t, e.on, e.off, e.phase) then
		return false
	end
	if e.fade then
		local touched = fades[e.id]
		if touched and t - touched > e.fade and t - touched < e.fade + 2.5 then
			return false
		end
	end
	return true
end

local DIRS = { { 0, 1 }, { 0.707, 0.707 }, { -0.707, 0.707 }, { 0, 0 }, { 1, 0 }, { -1, 0 }, { 0, -1 } }

local function solve(stage: number, t0: number): (number?, number)
	local solids, hazards, ladders = load(stage)
	local bottom = -30
	for _, s in solids do
		bottom = math.min(bottom, s.y - 25)
	end
	local states = { { x = 0, y = 0.4, f = 0, v = 0, on = 0, best = 0, fades = {} } }
	local furthest = 0
	local t = t0
	while t - t0 < MAX_TIME do
		local seen, buckets = {}, {}
		for _, s in states do
			for _, d in DIRS do
				for j = 0, if s.on > 0 or s.climb then 1 else 0 do
					local x, y, f, v, on, best, fades, climb = s.x, s.y, s.f, s.v, s.on, s.best, s.fades, false
					local now, dead = t, false
					if j == 1 then
						v, on = JUMP, 0
					end
					for _ = 1, SUB do
						local vx, vf = d[1] * SPEED, d[2] * SPEED
						if on > 0 then
							local g = solids[on]
							if g.move then
								local x0, y0, f0 = pose(g, now)
								local x1, y1, f1 = pose(g, now + DT)
								x += x1 - x0
								y += y1 - y0
								f += f1 - f0
							elseif g.belt then
								vx += g.belt[1]
								vf += g.belt[2]
							end
						end
						now += DT
						-- 사다리
						climb = false
						for _, l in ladders do
							if math.abs(x - l.x) < l.hx + 0.3 and math.abs(f - l.f) < l.hf + 1.3 and y < l.y + l.hy and y > l.y - l.hy - 1 and j == 0 then
								climb = true
							end
						end
						if climb then
							v = if d[2] > 0 then 11 elseif d[2] < 0 then -11 else 0
							vf = 0
							vx *= 0.4
						elseif on == 0 then
							v -= GRAVITY * DT
						end
						-- 가로 이동과 벽
						local nx, nf = x + vx * DT, f + vf * DT
						for _, w in solids do
							local wx, wy, wf = pose(w, now)
							if not w.round and wy + w.hy > y + 0.6 and wy - w.hy < y + TALL and solidOn(w, now, fades) then
								if math.abs(nx - wx) < w.hx + HALF and math.abs(nf - wf) < w.hf + HALF then
									if math.abs(x - wx) >= w.hx + HALF then
										nx = x
									else
										nf = f
									end
								end
							end
						end
						x, f = nx, nf
						-- 세로 이동과 착지
						local ny = y + v * DT
						local landed = 0
						if v <= 0 or on > 0 then
							for id, w in solids do
								local wx, wy, wf = pose(w, now)
								local top = wy + w.hy
								if y >= top - 0.7 and ny <= top + 0.05 and solidOn(w, now, fades) then
									local dx, df = math.abs(x - wx), math.abs(f - wf)
									local inside
									if w.round then
										inside = dx * dx + df * df < (w.hx + EDGE) ^ 2
									else
										inside = dx < w.hx + EDGE and df < w.hf + EDGE
									end
									if inside and (landed == 0 or top > ny) then
										landed, ny = id, top
									end
								end
							end
						end
						y = ny
						on = landed
						if landed > 0 then
							v = 0
							local g = solids[landed]
							best = math.max(best, landed)
							if g.goal then
								return now - t0, landed
							end
							if g.bounce then
								v, on = g.bounce, 0
								y += 0.1
							end
							if g.fade and not (fades[landed] and now - fades[landed] < g.fade + 2.5) then
								fades = table.clone(fades)
								fades[landed] = now
							end
						elseif s.on > 0 and j == 0 and not climb and v == 0 then
							v = -1
						end
						-- 위험물
						for _, h in hazards do
							if not (h.on and not Motion.blink(now, h.on, h.off, h.phase)) then
								local hx, hy, hf = pose(h, now)
								if hy + h.hy > y - 0.15 and hy - h.hy < y + TALL then
									if h.spin then
										local a = Motion.spin(now, h.spin)
										local c, n = math.cos(a), math.sin(a)
										local ax, az = h.ax * c + h.az * n, -h.ax * n + h.az * c
										local dx, dz = x - hx, -(f - hf)
										if math.abs(dx * ax + dz * az) < h.len + 0.7 and math.abs(-dx * az + dz * ax) < h.thick + 0.8 then
											dead = true
										end
									elseif math.abs(x - hx) < h.hx + HALF and math.abs(f - hf) < h.hf + 0.6 then
										dead = true
									end
								end
							end
						end
						if dead or y < bottom then
							dead = true
							break
						end
					end
					if not dead then
						local key = `{math.floor(x)},{math.floor(f)},{math.floor(y / 1.5)},{math.floor(v / 14)},{on}`
						if not seen[key] then
							seen[key] = true
							local bucket = buckets[best]
							if not bucket then
								bucket = {}
								buckets[best] = bucket
							end
							table.insert(bucket, { x = x, y = y, f = f, v = v, on = on, best = best, fades = fades, climb = climb })
							furthest = math.max(furthest, best)
						end
					end
				end
			end
		end
		t += DT * SUB
		local ids = {}
		for id in buckets do
			table.insert(ids, id)
		end
		table.sort(ids, function(a, b)
			return a > b
		end)
		states = {}
		for i = 1, math.min(5, #ids) do
			local bucket = buckets[ids[i]]
			table.sort(bucket, function(a, b)
				return a.f + a.y * 0.5 > b.f + b.y * 0.5
			end)
			local stride = math.max(1, #bucket / BEAM)
			local k = 1
			while k <= #bucket do
				table.insert(states, bucket[math.floor(k)])
				k += stride
			end
		end
		if #states == 0 then
			return nil, furthest
		end
	end
	return nil, furthest
end

local only = tonumber(process.args[1])
local failed, total = 0, 0
for stage = only or 1, only or 20 do
	local times, ok = {}, true
	for _, t0 in { 0, 2.3, 5.9 } do
		local time, reached = solve(stage, t0)
		if time then
			table.insert(times, string.format("%.1f초", time))
			total += time / 3
		else
			ok = false
			table.insert(times, `실패(발판 {reached}까지)`)
		end
	end
	if not ok then
		failed += 1
	end
	print(string.format("%s 스테이지 %2d  %s", if ok then "✅" else "❌", stage, table.concat(times, " / ")))
end
print(if failed == 0 then string.format("모두 통과! 봇의 최단 완주 시간 합계: 약 %.0f초", total) else `{failed}개 스테이지 실패`)
process.exit(if failed == 0 then 0 else 1)
