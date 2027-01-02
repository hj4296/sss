--!strict
-- ============================================================
--  펫 움직임 계산 (파트를 직접 건드리지 않는 순수 계산)
--  발이 땅을 딛는 동안에는 미끄러지지 않도록 다리 관절을 거꾸로 계산하고,
--  걷기 / 서기 / 둘러보기 / 포효 같은 동작을 세기 값으로 섞어서 끊기지 않게 잇습니다.
-- ============================================================
local PetRig = {}
PetRig.__index = PetRig

export type Group = { name: string, pivot: Vector3, parent: number }
type Leg = {
	l: number, s: number, f: number, -- 그룹 번호
	H: Vector3, K: Vector3, A: Vector3, -- 엉덩이, 무릎, 발목 (서 있을 때)
	l1: number, l2: number, rest: number, axis: Vector3, sign: number,
	walk: number, trot: number, -- 걸음 순서
}

local V3, CF = Vector3.new, CFrame.new
local sin, cos, pi, clamp, abs, max, min = math.sin, math.cos, math.pi, math.clamp, math.abs, math.max, math.min
local TAU = pi * 2
local RX = function(a: number): CFrame return CFrame.Angles(a, 0, 0) end

local function approach(a: number, b: number, rate: number, dt: number): number
	return b + (a - b) * math.exp(-rate * dt)
end
local function smooth(x: number): number
	x = clamp(x, 0, 1)
	return x * x * (3 - 2 * x)
end
-- a 방향을 b 방향으로 돌리는 가장 짧은 회전
local function between(a: Vector3, b: Vector3): CFrame
	local u, v = a.Unit, b.Unit
	local c = u:Cross(v)
	local s, d = c.Magnitude, u:Dot(v)
	if s < 1e-5 then
		return CF()
	end
	return CFrame.fromAxisAngle(c / s, math.atan2(s, d))
end

local ORDER = { BL = { 0, 0 }, FL = { 0.25, 0.5 }, BR = { 0.5, 0.5 }, FR = { 0.75, 1 } }

function PetRig.new(groups: { Group }, kind: string, height: number, seed: number?)
	local self = setmetatable({}, PetRig)
	local index: { [string]: number } = {}
	for i, g in groups do
		index[g.name] = i
	end
	self.groups = groups
	self.index = index
	self.kind = kind
	self.height = height
	self.rng = Random.new(seed or 1)
	local legs: { Leg } = {}
	local reach = 0
	for id, ord in ORDER do
		local l, s, f = index["L" .. id], index["S" .. id], index["F" .. id]
		if l and s and f then
			local H, K, A = groups[l].pivot, groups[s].pivot, groups[f].pivot
			local a, b = H - K, A - K
			local l1, l2 = a.Magnitude, b.Magnitude
			local n = (K - H):Cross(A - H)
			local axis = if n.Magnitude > 0.05 then n.Unit else V3(1, 0, 0)
			local rest = math.acos(clamp(a:Dot(b) / (l1 * l2), -1, 1))
			-- 굽히는 방향 확인
			local t = (K + CFrame.fromAxisAngle(axis, 0.1):VectorToWorldSpace(b) - H).Magnitude
			local open = (A - H).Magnitude
			table.insert(legs, { l = l, s = s, f = f, H = H, K = K, A = A, l1 = l1, l2 = l2, rest = rest, axis = axis, sign = if t > open then 1 else -1, walk = ord[1], trot = ord[2] })
			reach = max(reach, l1 + l2)
		end
	end
	self.legs = legs
	self.biped = #legs == 2
	-- 다리가 닿는 거리 안에서만 걷도록 걸음 길이 제한 (발 미끄러짐 방지)
	local half = math.huge
	for _, leg in legs do
		local full = (leg.l1 + leg.l2) * 0.985
		local d = leg.H - leg.A
		local drop = d.Y - reach * 0.06
		local side = d.X
		local z = math.sqrt(math.max(0.01, full * full - drop * drop - side * side))
		half = min(half, z - abs(d.Z))
	end
	self.maxStride = max(reach * 0.45, half * 2 / 0.64)
	self.reach = max(reach, 1)
	self.tails = {} :: { number }
	for i = 1, 8 do
		if index["T" .. i] then
			table.insert(self.tails, index["T" .. i])
		end
	end
	self.necks = {} :: { number }
	for _, n in { "Neck", "Neck2", "Neck3" } do
		if index[n] then
			table.insert(self.necks, index[n])
		end
	end
	-- 상태
	self.t = self.rng:NextNumber(0, 50)
	self.phase = self.rng:NextNumber()
	self.move = 0 -- 0 서기 ~ 1 걷기
	self.turn = 0
	self.lag = {} :: { number }
	for i = 1, #self.tails do
		self.lag[i] = 0
	end
	self.look = { yaw = 0, pitch = 0, ty = 0, tp = 0, next = 1 }
	self.act = { name = "", t = 0, len = 1, next = self.rng:NextNumber(3, 9) }
	self.wingT = self.rng:NextNumber(0, 6)
	self.fold = 1
	self.out = table.create(#groups, CF()) :: { CFrame }
	self.loc = table.create(#groups, CF()) :: { CFrame }
	return self
end

-- 한 걸음 길이 (몸 크기에 맞춤)
function PetRig.stride(self: any, v: number): number
	local vr = self.reach * 1.1
	return min(self.reach * (if self.biped then 1.5 else 1.25), self.maxStride) * (0.5 + 0.5 * min(1, v / vr))
end

function PetRig.play(self: any, name: string, len: number)
	self.act.name, self.act.t, self.act.len = name, 0, len
end

-- v = 앞으로 가는 속도, w = 도는 속도(라디안/초). 결과: 그룹마다 모델 좌표 변환
function PetRig.update(self: any, dt: number, v: number, w: number): { CFrame }
	local idx, loc = self.index, self.loc
	self.t += dt
	local t = self.t
	local guard = self.kind == "guard"
	local hover = self.kind == "hover" or guard
	local moving = max(v, abs(w) * self.reach * 0.6)
	self.move = approach(self.move, if moving > 0.15 then 1 else 0, 5, dt)
	self.turn = approach(self.turn, w, 7, dt)
	local m = smooth(self.move)
	local L = self:stride(moving)
	local rate = max(moving / L, if m > 0.03 then 0.55 * m else 0)
	self.phase = (self.phase + rate * dt) % 1
	local ph = self.phase
	local fast = smooth((v / self.reach - 0.9) / 0.9)
	local duty = 0.64 - 0.1 * fast
	local h = self.height

	-- 둘러보기
	local look = self.look
	look.next -= dt
	if look.next <= 0 then
		local r = self.rng
		look.next = r:NextNumber(1.2, 3.4)
		local quiet = 1 - 0.7 * m
		look.ty = if r:NextNumber() < 0.3 then 0 else r:NextNumber(-0.6, 0.6) * quiet
		look.tp = r:NextNumber(-0.14, 0.18) * quiet
	end
	look.yaw = approach(look.yaw, look.ty + clamp(w * 0.35, -0.4, 0.4), 4.5, dt)
	look.pitch = approach(look.pitch, look.tp, 4.5, dt)

	-- 가끔 하는 행동: 포효/하품, 냄새 맡기, 몸 털기, 폴짝
	local act = self.act
	local roar, sniff, shake, hop = 0, 0, 0, 0
	if act.name ~= "" then
		act.t += dt
		local k = act.t / act.len
		if k >= 1 then
			act.name = ""
			act.next = self.rng:NextNumber(5, 12)
		else
			local env = smooth(k / 0.22) * smooth((1 - k) / 0.28)
			if act.name == "roar" then
				roar = env
			elseif act.name == "sniff" then
				sniff = env
			elseif act.name == "shake" then
				shake = env
			elseif act.name == "hop" then
				hop = k
			end
		end
	else
		act.next -= dt
		if act.next <= 0 and m < 0.1 then
			local r = self.rng:NextNumber()
			if r < 0.35 then
				self:play("roar", 1.9)
			elseif r < 0.65 then
				self:play(if hover then "roar" else "sniff", 2.2)
			elseif r < 0.85 then
				self:play("shake", 0.9)
			else
				self:play(if hover or h > 14 then "roar" else "hop", 0.8)
			end
		end
	end

	-- 몸통
	local breathe = sin(t * 2.1)
	local two = ph * TAU * 2
	local one = ph * TAU
	local by, bpitch, broll, byaw, bx = 0, 0, 0, 0, 0
	if hover then
		by = h * 0.1 + sin(t * 1.5) * h * 0.022
		bpitch = -clamp(v * 0.02, 0, 0.26) + sin(t * 1.5 + 0.6) * 0.018
		broll = clamp(-self.turn * 0.22, -0.3, 0.3) + sin(t * 0.9) * 0.02
		if guard then -- 칼을 땅에 꽂고 서 있다가, 움직일 때만 떠오름
			by *= m
			bpitch *= m
			broll *= m
		end
	else
		local amp = self.reach * (0.022 + 0.02 * fast)
		by = -self.reach * 0.05 * m - cos(two + 0.6) * amp * m + breathe * self.reach * 0.009 * (1 - m)
		bpitch = sin(two) * 0.018 * m + breathe * 0.006
		broll = sin(one + 0.4) * (if self.biped then 0.05 else 0.026) * m - clamp(self.turn * 0.05, -0.08, 0.08) + sin(t * 0.8) * 0.01 * (1 - m)
		byaw = sin(one + 0.9) * (if self.biped then 0.07 else 0.035) * m
		bx = sin(one + 0.4) * self.reach * (if self.biped then 0.05 else 0.02) * m + sin(t * 0.8) * self.reach * 0.012 * (1 - m)
		bpitch += sniff * -0.05 + roar * 0.05
		broll += shake * sin(t * 34) * 0.07
	end
	local jump = 0
	if hop > 0 then
		if hop < 0.25 then
			by -= smooth(hop / 0.25) * self.reach * 0.12
		elseif hop < 0.8 then
			local k = (hop - 0.25) / 0.55
			jump = 4 * k * (1 - k) * self.reach * 0.42
			by += jump - self.reach * 0.12 * (1 - smooth(k * 3)) - self.reach * 0.1 * smooth((k - 0.8) / 0.2)
		else
			by -= self.reach * 0.1 * (1 - smooth((hop - 0.8) / 0.2))
		end
	end
	local bp = self.groups[1].pivot
	local body = CF(bx, by, 0) * CF(bp) * CFrame.Angles(bpitch, byaw, broll) * CF(-bp)
	for i = 2, #loc do
		loc[i] = CF()
	end

	-- 다리
	if hover then
		for i, leg in self.legs do
			local sw = sin(t * 1.5 - 0.8 + i) * 0.06
			local g = if guard then m else 1
			loc[leg.l] = RX((-0.16 - clamp(v * 0.03, 0, 0.5) + sw) * g)
			loc[leg.s] = RX((-0.22 - clamp(v * 0.03, 0, 0.4) + sw) * g)
			loc[leg.f] = RX(-0.35 * g)
		end
	else
		local inv = body:Inverse()
		local tst = if rate > 0.01 then duty / rate else 0
		for _, leg in self.legs do
			local p = (ph + leg.walk + (leg.trot - leg.walk) * fast) % 1
			local A = leg.A
			-- 땅을 딛는 동안 몸이 지나가는 만큼 뒤로 (도는 것까지 계산)
			local vel = V3(-(w * A.Z), 0, v + w * A.X)
			local D = vel * tst * m
			local cap = self.reach * 1.1
			if D.Magnitude > cap then
				D = D.Unit * cap
			end
			local off, lift, pitch
			if p < duty then
				local s = p / duty
				off = D * (s - 0.5)
				lift = 0
				pitch = -0.28 * smooth((s - 0.72) / 0.28) * m -- 발꿈치 들기
			else
				local s = (p - duty) / (1 - duty)
				off = D * (0.5 - smooth(s))
				lift = sin(s * pi) ^ 1.2 * self.reach * (0.13 + 0.07 * fast) * m
				pitch = (-0.28 * (1 - smooth(s * 1.6)) - 0.3 * sin(s * pi) + 0.16 * smooth((s - 0.6) / 0.4) * (1 - smooth((s - 0.9) / 0.1))) * m
			end
			if p < duty and pitch < 0 then
				lift += -pitch * self.reach * 0.06
			end
			local T = inv:PointToWorldSpace(A + off + V3(0, lift + jump * 0.92, 0))
			local to = T - leg.H
			local d = clamp(to.Magnitude, abs(leg.l1 - leg.l2) + 0.05, (leg.l1 + leg.l2) * 0.998)
			local ang = math.acos(clamp((leg.l1 ^ 2 + leg.l2 ^ 2 - d * d) / (2 * leg.l1 * leg.l2), -1, 1))
			local bend = CFrame.fromAxisAngle(leg.axis, (ang - leg.rest) * leg.sign)
			local A2 = leg.K + bend:VectorToWorldSpace(A - leg.K)
			local hip = between(A2 - leg.H, to)
			loc[leg.l] = hip
			loc[leg.s] = bend
			loc[leg.f] = ((body.Rotation * hip * bend):Inverse() * RX(pitch)).Rotation
		end
	end

	-- 목과 머리
	local yaw = look.yaw + shake * sin(t * 34 + 1) * 0.22
	local pit = look.pitch - bpitch * 0.8 + sin(two - 0.7) * 0.03 * m + roar * 0.3 - sniff * (0.5 + sin(t * 11) * 0.05)
	local parts = #self.necks + 1
	for i, g in self.necks do
		local s = sin(t * 1.3 - i * 0.6) * 0.02
		loc[g] = CFrame.Angles(pit / parts + s, yaw / parts, 0)
	end
	local head = idx.Head
	if head then
		loc[head] = CFrame.Angles(pit / parts + sin(t * 1.3 - 2) * 0.015, yaw / parts, -yaw * 0.12 - broll * 0.6)
	end
	if idx.Jaw then
		loc[idx.Jaw] = RX(-roar * (0.34 + sin(t * 26) * 0.025) - 0.025 * (1 + breathe) - sniff * 0.03)
	end
	for side, n in { [1] = "ER", [-1] = "EL" } do
		if idx[n] then
			local twitch = max(0, sin(t * 0.7 + side * 1.7) - 0.965) * 9 * sin(t * 30)
			loc[idx[n]] = CFrame.Angles(sin(two - 1.1) * 0.05 * m + roar * -0.15, 0, side * (sin(two - 1.1) * 0.07 * m + twitch + shake * sin(t * 34 + 2) * 0.35 + 0.02 * breathe))
		end
	end

	-- 꼬리: 뒤로 갈수록 늦게 따라오는 물결
	local n = #self.tails
	for i, g in self.tails do
		self.lag[i] = approach(self.lag[i], self.turn, 6 / (0.6 + i * 0.5), dt)
		local wave = sin((if m > 0.5 then one else t * 1.7) - i * 0.8)
		local calm = sin(t * 1.7 - i * 0.8)
		local sway = calm * (1 - m) + sin(one - i * 0.8) * m
		wave = sway
		local a = (0.07 + 0.05 * m) * (1 + i * 0.12)
		if hover then
			loc[g] = CFrame.Angles(sin(t * 2.2 - i * 0.9) * 0.09 - clamp(v * 0.01, 0, 0.1), calm * 0.07 - self.lag[i] * 0.2, 0)
		else
			loc[g] = CFrame.Angles(sin(two - i * 0.9) * 0.025 * m + breathe * 0.012, wave * a - self.lag[i] * 0.55 / n, 0)
		end
	end

	-- 날개
	if idx.WR then
		if hover then
			local f = 1.05 + clamp(v * 0.03, 0, 0.5)
			self.wingT += dt * f
			local c = self.wingT % 1
			-- 내리치기는 빠르게, 올리기는 천천히
			local u = if c < 0.42 then smooth(c / 0.42) else 1 - smooth((c - 0.42) / 0.58)
			local z = if guard then (0.1 - u * 0.5) * (0.25 + 0.75 * m) + sin(t * 1.3) * 0.03 * (1 - m) else 0.24 - u * 0.62
			local sweep = sin(c * TAU) * 0.1
			loc[idx.WR] = CFrame.Angles(0, sweep, z)
			loc[idx.WL] = CFrame.Angles(0, -sweep, -z)
		else
			self.fold = approach(self.fold, if roar > 0.05 then 0.1 else 1, 4, dt)
			local fo = self.fold * 0.86
			local z = sin(t * 1.5) * 0.035 + sin(two - 0.5) * 0.03 * m - 0.1 * self.fold
			loc[idx.WR] = CFrame.Angles(0, -fo, z)
			loc[idx.WL] = CFrame.Angles(0, fo, -z)
		end
	end
	-- 팔 (두발 동물과 사람형)
	for side, s in { [1] = "R", [-1] = "L" } do
		local a = idx["Arm" .. s]
		if a and not guard then
			local sw = if hover then sin(t * 1.5 + side) * 0.05 else sin(one + (if side == 1 then 0 else pi)) * 0.14 * m + breathe * 0.03
			loc[a] = CFrame.Angles(sw - roar * 0.25, 0, side * (0.03 + 0.02 * breathe + roar * 0.12))
		end
		if idx["Fore" .. s] then
			loc[idx["Fore" .. s]] = RX(0.06 + sin(t * 1.5 + side + 0.7) * 0.05)
		end
	end
	-- 장식
	if idx.Cape then
		loc[idx.Cape] = CFrame.Angles(-0.05 - clamp(v * 0.05, 0, 0.5) + sin(t * 2.3) * 0.05, 0, sin(t * 1.4) * 0.03)
	end
	if idx.ClothF then
		loc[idx.ClothF] = RX(sin(t * 2.1 + 1) * 0.05 - clamp(v * 0.02, 0, 0.2))
	end
	if idx.Halo then
		loc[idx.Halo] = CFrame.Angles(0, 0, sin(t * 0.6) * 0.1)
	end
	if idx.Orbit then
		loc[idx.Orbit] = CFrame.Angles(0, t * 0.8, 0)
	end
	for i = 1, 8 do
		local o = idx["Orb" .. i]
		if o then
			loc[o] = CF(0, sin(t * 1.7 + i * 1.3) * h * 0.02, 0) * CFrame.Angles(0, 0, sin(t * 1.1 + i) * 0.06)
		end
	end

	-- 부모부터 차례로 합치기
	local out = self.out
	out[1] = body
	for i = 2, #out do
		local g = self.groups[i]
		out[i] = out[g.parent] * (CF(g.pivot) * loc[i] * CF(-g.pivot))
	end
	return out
end

return PetRig
