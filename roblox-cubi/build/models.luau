--[[
	큐비 모델 생성기:  lune run build/models.luau  ->  assets/Models.rbxm
	둥근 네모 비율의 매끈한 캐릭터. 등급이 높을수록 크고 장식이 많다. 앞은 -Z, 발바닥은 y = 0.
	부위 이름: Skin = 변종 색이 입혀지는 몸 / Glow = 반짝이는 곳
	하위 모델: WingL, WingR = 날갯짓 / Orbit = 천천히 회전
]]
local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local Kit = require("./kit")
local Instance, CFrame, Vector3, Color3 = roblox.Instance, roblox.CFrame, roblox.Vector3, roblox.Color3
local rgb, V, rad = Color3.fromRGB, Vector3.new, math.rad
local box, oval, ball, round, rod, capsule, curve, tri, crystal, star, ring = Kit.box, Kit.oval, Kit.ball, Kit.round, Kit.rod, Kit.capsule, Kit.curve, Kit.tri, Kit.crystal, Kit.star, Kit.ring
local dark, light, mix = Kit.dark, Kit.light, Kit.mix

local INK, WHITE, BLUSH, GOLD = rgb(38, 28, 52), rgb(255, 255, 255), rgb(255, 130, 150), rgb(255, 196, 56)
local SKIN, GLOW, METAL, GLASS = { name = "Skin" }, { name = "Glow", mat = "Neon" }, { mat = "Metal", reflect = 0.12 }, { mat = "Glass", transparency = 0.2, reflect = 0.1 }
local function skin(o)
	o = table.clone(o or {})
	o.name = "Skin"
	return o
end
local function rot(x, y, z, o)
	o = table.clone(o or {})
	o.rot = { x, y, z }
	return o
end
local function pair(f)
	f(-1)
	f(1)
end

-- ───────────── 얼굴 ─────────────
-- h: {y, z, gap, s} 눈 높이, 얼굴 앞면, 눈 사이, 눈 크기
local function eyes(y, z, gap, s, iris, o)
	o = o or {}
	pair(function(k)
		local x = k * gap
		if o.glow then
			oval(x, y, z - 0.02, s * 0.95, s * 0.8, 0.28, INK)
			oval(x, y, z - 0.12, s * 0.7, s * 0.52, 0.24, iris, GLOW)
			oval(x + s * 0.14, y + s * 0.1, z - 0.22, s * 0.2, s * 0.2, 0.1, WHITE, GLOW)
		else
			if o.white then
				oval(x, y, z + 0.02, s * 1.22, s * 1.36, 0.26, WHITE)
			end
			oval(x, y, z - 0.04, s * 0.94, s * 1.14, 0.3, INK)
			oval(x, y - s * 0.2, z - 0.1, s * 0.74, s * 0.66, 0.26, iris)
			oval(x, y - s * 0.02, z - 0.13, s * 0.5, s * 0.62, 0.25, INK)
			oval(x + s * 0.17, y + s * 0.25, z - 0.18, s * 0.36, s * 0.4, 0.22, WHITE)
			oval(x - s * 0.18, y - s * 0.28, z - 0.18, s * 0.17, s * 0.17, 0.2, WHITE)
		end
		if o.brow then -- 용맹한 눈썹
			round(x, y + s * 0.62, z - 0.12, s * 1.15, s * 0.3, 0.3, 0.12, o.brow, rot(0, 0, k * 17, { name = o.browSkin and "Skin" or nil }))
		elseif o.lash then
			round(x, y + s * 0.88, z - 0.06, s * 0.55, s * 0.14, 0.14, 0.06, INK, rot(0, 0, -k * 12))
		end
		if o.cheek ~= false then
			oval(k * (gap + s * 0.34), y - s * 0.76, z + 0.05, s * 0.54, s * 0.32, 0.2, o.cheek or BLUSH, rot(0, k * -16, 0))
		end
	end)
end
local function smile(y, z, w, o)
	o = o or {}
	if o.open then
		oval(0, y - 0.06, z, w * 1.05, w * 0.85, 0.2, rgb(120, 30, 56))
		oval(0, y - w * 0.24, z - 0.05, w * 0.66, w * 0.4, 0.18, rgb(255, 120, 140))
	else
		for i = -5, 5 do
			local t = i / 5
			ball(t * w / 2, y + t * t * w * 0.3, z - 0.02, 0.13, INK)
		end
	end
	if o.fang then
		pair(function(k)
			oval(k * w * 0.3, y - 0.08, z - 0.08, 0.17, 0.32, 0.14, WHITE)
		end)
	end
end
local function catMouth(y, z, w)
	pair(function(k)
		for i = -3, 3 do
			local t = i / 3
			ball(k * w / 2 + t * w / 2, y + t * t * w * 0.4, z, 0.12, INK)
		end
	end)
end
-- 주둥이
local function muzzle(y, z, w, h, c, noseColor, o)
	o = o or {}
	round(0, y, z, w, h, o.d or 1, math.min(h, 1) * 0.46, c)
	oval(0, y + h * 0.3, z - (o.d or 1) / 2 - 0.02, w * 0.36, h * 0.34, 0.3, noseColor or INK)
	oval(w * 0.05, y + h * 0.38, z - (o.d or 1) / 2 - 0.13, w * 0.12, h * 0.1, 0.12, WHITE)
	if o.mouth ~= false then
		catMouth(y - h * 0.18, z - (o.d or 1) / 2 - 0.02, w * 0.26)
	end
end

-- ───────────── 몸 틀 ─────────────
-- 두 발 친구: 큰 네모 머리 + 작은 몸
local function chibi(c, o)
	o = o or {}
	local foot, belly, hc = o.foot or dark(c, 0.18), o.belly or light(c, 0.55), o.head or c
	local w, h, d = o.w or 3.7, o.h or 3.1, o.d or 3.1
	pair(function(k)
		round(k * 0.68, 0.42, -0.12, 0.98, 0.84, 1.35, 0.36, foot)
		if o.arms ~= false then
			capsule(V(k * 1.12, 2.05, -0.1), V(k * 1.6, 1.4, -0.4), 0.78, o.arm or c, SKIN)
		end
	end)
	round(0, 1.6, 0, 2.5, 2, 2, 0.8, o.body or c, SKIN)
	if belly ~= false then
		oval(0, 1.5, -0.72, 1.7, 1.6, 0.92, belly)
	end
	local y = 2.25 + h / 2
	round(0, y, 0, w, h, d, o.r or 0.95, hc, skin({ mat = o.mat }))
	return { top = y + h / 2, y = y, front = -d / 2, w = w, h = h, d = d, z = 0, eye = y - 0.12 }
end
-- 네 발 친구
local function quad(c, o)
	o = o or {}
	local foot, belly = o.foot or dark(c, 0.2), o.belly or light(c, 0.55)
	for _, x in { -0.86, 0.86 } do
		for _, z in { -0.55, 1.75 } do
			round(x, 0.85, z, 0.92, 1.5, 0.95, 0.38, c, SKIN)
			round(x, 0.33, z - 0.1, 1.04, 0.66, 1.18, 0.3, foot)
		end
	end
	round(0, 2.15, 0.65, 2.7, 2, 3.7, 0.85, c, SKIN)
	oval(0, 2, -1.05, 1.9, 1.8, 0.8, belly)
	local w, h, d = o.w or 3.5, o.h or 3, o.d or 2.8
	local y, z = 4, -1.35
	round(0, y, z, w, h, d, o.r or 0.92, o.head or c, SKIN)
	return { top = y + h / 2, y = y, front = z - d / 2, w = w, h = h, d = d, z = z, eye = y - 0.05 }
end

-- ───────────── 부품 ─────────────
local function ears(a, kind, c, inner)
	inner = inner or BLUSH
	pair(function(k)
		local x, z = k * a.w * 0.31, a.z + 0.15
		if kind == "cat" then
			tri(V(x - 0.72, a.top - 0.35, z), V(x + 0.72, a.top - 0.35, z), V(x + k * 0.28, a.top + 1.15, z), 0.62, c, SKIN)
			tri(V(x - 0.42, a.top - 0.2, z - 0.32), V(x + 0.42, a.top - 0.2, z - 0.32), V(x + k * 0.2, a.top + 0.78, z - 0.32), 0.12, inner)
			ball(x + k * 0.27, a.top + 1.02, z, 0.4, c, SKIN)
		elseif kind == "bunny" then
			round(x * 0.8, a.top + 1.25, z, 1, 3.1, 0.7, 0.35, c, skin(rot(0, 0, -k * 7)))
			round(x * 0.8, a.top + 1.25, z - 0.32, 0.56, 2.4, 0.2, 0.1, inner, rot(0, 0, -k * 7))
		elseif kind == "round" then
			oval(x * 1.12, a.top + 0.2, z, 1.45, 1.45, 0.8, c, SKIN)
			oval(x * 1.12, a.top + 0.2, z - 0.32, 0.86, 0.86, 0.34, inner)
		elseif kind == "flop" then
			round(k * (a.w / 2 + 0.12), a.y + 0.15, z, 0.62, 1.9, 1.15, 0.3, c, rot(0, 0, k * 12))
		end
	end)
end
local function horns(a, c, long, d, o)
	o = o or {}
	pair(function(k)
		local x, z = k * a.w * (o.x or 0.3), a.z + (o.z or 0.2)
		curve(V(x, a.top - 0.2, z), V(x + k * long * 0.55, a.top + long * 0.35, z + 0.1), V(x + k * long * (o.lean or 0.35), a.top + long, z + (o.back or 0.3)), d, d * 0.22, c, { mat = o.mat, name = o.mat == "Neon" and "Glow" or nil, tip = o.tip, n = o.n or 8 })
	end)
end
local function tail(p, m, q, d0, d1, c, o)
	o = table.clone(o or {})
	o.name = o.name or "Skin"
	curve(p, m, q, d0, d1, c, o)
end
-- 깃털 날개: 층층이 겹친 둥근 깃털
local function feather(y, z, size, c, tip, o)
	o = o or {}
	pair(function(k)
		Kit.group(k < 0 and "WingL" or "WingR", V(k * 1.1, y, z), function()
			curve(V(k * 1, y, z), V(k * (1.3 + size * 0.7), y + size * 1.5, z + 0.2), V(k * (1.1 + size * 2.3), y + size * 1.25, z + 0.35), 0.62 * size, 0.3 * size, c, { name = "Skin", n = 7, mat = o.mat })
			for i = 0, (o.count or 6) - 1 do
				local t = i / ((o.count or 6) - 1)
				local bx, by = 1.2 + size * 2.1 * t, y + size * (0.55 + 1.0 * math.sin(t * 2.2))
				local long = size * (1.25 + 1.25 * t)
				local ang = 8 + 58 * t
				local dx, dy = math.sin(rad(ang)) * long / 2, -math.cos(rad(ang)) * long / 2
				oval(k * (bx + dx), by + dy, z + 0.28 + t * 0.12, 0.62 * size, long, 0.26, mix(c, tip, 0.25 + t * 0.75), rot(0, 0, k * ang, { mat = o.mat, name = o.mat == "Neon" and "Glow" or nil }))
				if t > 0.12 then
					oval(k * (bx + dx * 0.55), by + dy * 0.55, z + 0.12 + t * 0.1, 0.5 * size, long * 0.62, 0.24, mix(c, tip, t * 0.35), rot(0, 0, k * ang, { name = "Skin" }))
				end
			end
		end)
	end)
end
-- 용 날개: 뼈대 + 얇은 막
local function membrane(y, z, size, bone, skinColor, o)
	o = o or {}
	pair(function(k)
		Kit.group(k < 0 and "WingL" or "WingR", V(k * 1.1, y, z), function()
			local root, elbow = V(k * 1, y, z), V(k * (1 + size * 0.95), y + size * 1.75, z + 0.35)
			local tips = {
				V(k * (1 + size * 3.1), y + size * 1.95, z + 0.75), V(k * (1 + size * 2.95), y + size * 0.55, z + 0.7),
				V(k * (1 + size * 2.05), y - size * 0.45, z + 0.55), V(k * (1 + size * 0.75), y - size * 0.75, z + 0.35),
			}
			capsule(root, elbow, 0.42 * size, bone)
			for i, p in tips do
				local mid = (elbow + p) / 2 + V(0, 0.22 * size, 0)
				if i < 4 then
					curve(elbow, mid, p, 0.3 * size, 0.1 * size, bone, { n = 7 })
				end
				local nextTip = tips[i + 1]
				if nextTip then
					-- 막 가장자리를 안쪽으로 파서 박쥐 날개 모양을 낸다.
					local dip = (p + nextTip) / 2 * 0.72 + elbow * 0.28
					tri(elbow, p, dip, 0.1, skinColor, { mat = o.mat })
					tri(elbow, dip, nextTip, 0.1, mix(skinColor, bone, 0.2), { mat = o.mat })
				end
			end
			tri(root, elbow, tips[4], 0.1, mix(skinColor, bone, 0.25), { mat = o.mat })
			curve(elbow, elbow + V(0, size * 0.4, -0.1), elbow + V(k * 0.12, size * 0.7, 0), 0.3 * size, 0.08, o.claw or WHITE, { n = 5 })
		end)
	end)
end
local function flame(x, y, z, s, c, tip, o)
	o = table.clone(o or {})
	o.mat, o.name = "Neon", "Glow"
	curve(V(x, y, z), V(x + 0.35 * s, y + 0.7 * s, z), V(x - 0.05 * s, y + 1.7 * s, z), 0.95 * s, 0.12 * s, c, { n = 6, mat = "Neon", name = "Glow", tip = tip })
	curve(V(x - 0.3 * s, y, z), V(x - 0.6 * s, y + 0.5 * s, z), V(x - 0.45 * s, y + 1.05 * s, z), 0.6 * s, 0.1 * s, c, { n = 5, mat = "Neon", name = "Glow", tip = tip })
	curve(V(x + 0.32 * s, y, z), V(x + 0.7 * s, y + 0.35 * s, z), V(x + 0.5 * s, y + 0.9 * s, z), 0.55 * s, 0.1 * s, c, { n = 5, mat = "Neon", name = "Glow", tip = tip })
end
local function crown(x, y, z, r, c, gem, o)
	o = o or {}
	ring(x, y, z, r, 0.34, c, { mat = "Metal", reflect = 0.15, n = 14 })
	ring(x, y + 0.25, z, r, 0.2, light(c, 0.35), { mat = "Metal", reflect = 0.15, n = 14 })
	local n = o.n or 6
	for i = 0, n - 1 do
		local t = i / n * math.pi * 2 - math.pi / 2
		local p = V(x + math.cos(t) * r, y + 0.2, z + math.sin(t) * r)
		local tall = if i == 0 then 1.25 else 0.85
		curve(p, p + V(math.cos(t) * 0.12, tall * 0.5, math.sin(t) * 0.12), p + V(math.cos(t) * 0.18, tall, math.sin(t) * 0.18), 0.42, 0.12, c, { n = 5, mat = "Metal", reflect = 0.15 })
		ball(p.X + math.cos(t) * 0.2, p.Y + tall + 0.08, p.Z + math.sin(t) * 0.2, 0.28, gem, GLOW)
	end
	oval(x, y + 0.12, z - r - 0.14, 0.42, 0.5, 0.26, gem, GLOW)
end
local function fluff(x, y, z, r, n, d, c, o) -- 북슬북슬 털 고리 (정면을 봄)
	for i = 0, n - 1 do
		local t = i / n * math.pi * 2
		oval(x + math.cos(t) * r, y + math.sin(t) * r * 0.94, z, d, d * 1.05, d * 0.9, if i % 2 == 0 then c else light(c, 0.16), o)
	end
end
local function gem(x, y, z, s, c) -- 떠다니는 보석
	crystal(V(x, y, z), V(x, y + s, z), s * 0.42, c, GLOW)
	crystal(V(x, y, z), V(x, y - s, z), s * 0.42, c, GLOW)
end

-- ═════════════ 40종 ═════════════
local make = {}

-- ── 일반: 단순하고 동글동글 ──
function make.jelly()
	local c = rgb(92, 218, 150)
	round(0, 1.75, 0, 4.2, 3.5, 3.7, 1.35, c, skin({ transparency = 0.22 }))
	round(0, 1.4, 0.1, 2.7, 2, 2.3, 0.9, light(c, 0.35), { transparency = 0.25 })
	oval(-1.05, 3.02, -0.95, 1.1, 0.42, 0.7, WHITE, rot(-22, 0, 14, { transparency = 0.15 }))
	ball(1.2, 0.95, -1.2, 0.36, WHITE, { transparency = 0.35 })
	ball(1.4, 2.3, 0.7, 0.5, WHITE, { transparency = 0.4 })
	eyes(1.85, -1.85, 0.85, 1.05, rgb(30, 130, 92))
	smile(1.2, -1.87, 0.55)
	oval(0, 0.16, 0, 4.7, 0.34, 4.2, dark(c, 0.12), skin({ transparency = 0.2 }))
end
function make.chick()
	local c = rgb(255, 218, 76)
	pair(function(k)
		round(k * 0.75, 0.25, -0.35, 0.95, 0.42, 1.3, 0.2, rgb(255, 146, 48))
		capsule(V(k * 0.75, 0.4, 0), V(k * 0.75, 1, 0), 0.36, rgb(255, 146, 48))
		round(k * 2, 2.15, 0.15, 0.6, 1.6, 1.9, 0.3, rgb(255, 200, 48), rot(0, 0, k * 16))
	end)
	round(0, 2.6, 0, 3.8, 3.6, 3.4, 1.25, c, SKIN)
	oval(0, 1.75, -1.35, 2.5, 1.9, 0.9, light(c, 0.55))
	eyes(3, -1.68, 0.98, 0.95, rgb(150, 84, 30))
	round(0, 2.5, -1.95, 0.9, 0.36, 0.8, 0.17, rgb(255, 146, 48))
	round(0, 2.24, -1.85, 0.62, 0.26, 0.55, 0.12, rgb(236, 112, 40))
	for i = -1, 1 do
		curve(V(i * 0.18, 4.3, 0), V(i * 0.35, 4.8, 0), V(i * 0.62, 5.15 - math.abs(i) * 0.2, 0.1), 0.34, 0.14, c, { n = 5, name = "Skin" })
	end
	oval(0, 2, 1.85, 1.1, 0.9, 0.9, rgb(255, 200, 48), rot(-30, 0, 0))
end
function make.bunny()
	local c = rgb(252, 240, 246)
	local a = chibi(c, { belly = rgb(255, 216, 228), foot = rgb(255, 206, 220) })
	ears(a, "bunny", c, rgb(255, 160, 186))
	eyes(a.eye, a.front, 0.92, 1, rgb(206, 66, 116))
	oval(0, a.eye - 0.42, a.front - 0.08, 0.34, 0.24, 0.2, rgb(255, 130, 160))
	catMouth(a.eye - 0.72, a.front, 0.3)
	ball(0, 1.5, 1.15, 1.1, WHITE)
	round(0.95, a.top + 0.15, -1.1, 0.9, 0.5, 0.4, 0.2, rgb(120, 200, 255), rot(0, 0, 20))
	round(1.75, a.top - 0.1, -1.1, 0.9, 0.5, 0.4, 0.2, rgb(120, 200, 255), rot(0, 0, -35))
	ball(1.35, a.top + 0.05, -1.2, 0.42, rgb(70, 160, 240))
end
function make.cat()
	local c = rgb(255, 166, 82)
	local a = chibi(c, { belly = rgb(255, 238, 214), foot = rgb(255, 238, 214) })
	ears(a, "cat", c)
	eyes(a.eye + 0.05, a.front, 0.95, 1, rgb(70, 170, 90))
	oval(0, a.eye - 0.62, a.front + 0.05, 1.5, 0.86, 0.4, rgb(255, 238, 214))
	oval(0, a.eye - 0.4, a.front - 0.16, 0.3, 0.2, 0.18, rgb(255, 120, 140))
	catMouth(a.eye - 0.68, a.front - 0.12, 0.3)
	for i = -1, 1 do
		round(i * 0.55, a.top - 0.02, -0.5, 0.28, 0.18, 1.3 - math.abs(i) * 0.4, 0.09, rgb(226, 118, 44))
	end
	pair(function(k)
		for i = 0, 1 do
			round(k * 1.83, a.y - 0.1 - i * 0.6, 0.2, 0.18, 0.28, 1.2, 0.09, rgb(226, 118, 44))
		end
	end)
	tail(V(0, 1.3, 0.9), V(0.4, 0.9, 2.6), V(1, 2.9, 2.4), 0.62, 0.5, c, { tip = rgb(255, 238, 214) })
end
function make.pig()
	local c = rgb(255, 164, 186)
	local a = chibi(c, { w = 3.9, foot = rgb(214, 104, 134), belly = rgb(255, 200, 214) })
	pair(function(k)
		tri(V(k * 0.75, a.top - 0.1, -0.7), V(k * 1.75, a.top - 0.35, -0.6), V(k * 1.75, a.top + 0.75, -1.15), 0.4, rgb(240, 128, 156))
	end)
	eyes(a.eye + 0.2, a.front, 1.1, 0.95, rgb(120, 60, 84), { cheek = rgb(255, 112, 144) })
	round(0, a.eye - 0.48, a.front - 0.25, 1.45, 1, 0.75, 0.36, rgb(248, 128, 158))
	pair(function(k)
		oval(k * 0.32, a.eye - 0.45, a.front - 0.63, 0.24, 0.42, 0.14, rgb(176, 66, 98))
	end)
	for i = 0, 9 do
		local t = i / 9 * math.pi * 3
		ball(math.cos(t) * 0.32, 1.7 + math.sin(t) * 0.32, 1 + i * 0.09, 0.24, rgb(240, 128, 156))
	end
end
function make.frog()
	local c = rgb(98, 204, 88)
	pair(function(k)
		round(k * 1.25, 0.32, -0.5, 1.25, 0.6, 1.6, 0.28, dark(c, 0.15))
		round(k * 1.55, 0.95, 0.4, 1.2, 1.5, 1.9, 0.55, c, SKIN)
		capsule(V(k * 1.05, 1.5, -1), V(k * 0.95, 0.35, -1.5), 0.55, c, SKIN)
	end)
	round(0, 2.2, 0, 4.2, 2.9, 3.4, 1.15, c, SKIN)
	oval(0, 1.35, -1.35, 3, 1.7, 1, rgb(226, 246, 176))
	pair(function(k)
		ball(k * 1.15, 3.65, -0.7, 1.6, c, SKIN)
		oval(k * 1.15, 3.7, -1.32, 1.1, 1.1, 0.5, WHITE)
		oval(k * 1.1, 3.7, -1.52, 0.72, 0.8, 0.3, INK)
		oval(k * 1.1 + 0.16, 3.9, -1.66, 0.26, 0.28, 0.16, WHITE)
		oval(k * 1.42, 2.3, -1.6, 0.55, 0.34, 0.24, BLUSH, rot(0, k * -18, 0))
	end)
	for i = -11, 11 do
		ball(i * 0.1, 2.3 + (i / 11) ^ 2 * 0.28, -1.68, 0.14, INK)
	end
	for _, p in { { -0.9, 3.55, 0.6, 0.8 }, { 0.7, 3.6, 0.9, 0.6 }, { 0.1, 3.6, 0.2, 0.45 } } do
		oval(p[1], p[2], p[3], p[4], 0.2, p[4], dark(c, 0.22))
	end
end
function make.sprout()
	local c = rgb(255, 226, 178)
	local a = chibi(c, { foot = rgb(150, 104, 70), body = rgb(112, 190, 92), arm = c, belly = rgb(176, 230, 130) })
	eyes(a.eye, a.front, 0.95, 1, rgb(80, 150, 60))
	smile(a.eye - 0.7, a.front, 0.5)
	local g = rgb(98, 196, 84)
	round(0, a.top - 0.25, 0.05, 3.9, 0.9, 3.3, 0.42, g)
	for i = -2, 2 do
		oval(i * 0.75, a.top - 0.65 - (i % 2) * 0.15, a.front + 0.02, 0.85, 0.8, 0.4, g)
	end
	curve(V(0, a.top, 0), V(0.1, a.top + 0.8, 0), V(0, a.top + 1.5, 0), 0.34, 0.26, rgb(70, 156, 66), { n = 5 })
	pair(function(k)
		oval(k * 0.95, a.top + 1.85, 0, 1.9, 0.34, 1.15, rgb(124, 222, 98), rot(0, 0, k * 26))
		oval(k * 0.9, a.top + 1.95, 0, 1.4, 0.2, 0.2, rgb(190, 246, 150), rot(0, 0, k * 26))
	end)
end
function make.mushroom()
	local c, r = rgb(255, 240, 220), rgb(238, 70, 78)
	pair(function(k)
		round(k * 0.65, 0.35, -0.15, 0.95, 0.7, 1.25, 0.32, rgb(214, 176, 146))
		capsule(V(k * 1.3, 1.65, -0.1), V(k * 1.75, 1.25, -0.4), 0.6, c)
	end)
	round(0, 1.85, 0, 2.9, 2.6, 2.6, 1, c)
	eyes(1.95, -1.3, 0.75, 0.88, rgb(166, 66, 60))
	smile(1.35, -1.3, 0.42)
	round(0, 3.5, 0, 5, 1.5, 4.7, 0.72, r, SKIN)
	round(0, 4.15, 0, 3.9, 1.6, 3.6, 0.78, r, SKIN)
	oval(0, 2.85, 0, 4.2, 0.5, 3.9, rgb(255, 224, 196))
	for _, p in { { -1.35, 3.75, -2.2, 1 }, { 0.75, 3.95, -2.05, 0.75 }, { 2.35, 3.6, -0.7, 0.9 }, { -2.35, 3.6, 0.6, 0.9 } } do
		ball(p[1], p[2], p[3], p[4], WHITE)
	end
	oval(-0.6, 4.88, -0.5, 1.2, 0.3, 1.1, WHITE)
	oval(0.9, 4.86, 0.7, 0.8, 0.25, 0.8, WHITE)
end

-- ── 고급: 소품과 무늬 ──
function make.panda()
	local c, k0 = rgb(255, 252, 250), rgb(54, 48, 68)
	local a = chibi(c, { w = 4, h = 3.3, foot = k0, arm = k0, belly = false })
	pair(function(k)
		capsule(V(k * 1.12, 2.05, -0.1), V(k * 1.62, 1.4, -0.4), 0.82, k0)
		oval(k * 1, a.eye - 0.08, a.front + 0.06, 1.42, 1.5, 0.4, k0, rot(0, 0, k * 22))
	end)
	round(0, 2.05, 0, 2.62, 0.9, 2.1, 0.42, k0)
	ears(a, "round", k0, rgb(96, 86, 116))
	eyes(a.eye, a.front - 0.1, 0.95, 0.9, rgb(110, 90, 160), { cheek = false })
	pair(function(k)
		oval(k * 1.55, a.eye - 0.85, a.front + 0.06, 0.62, 0.36, 0.2, BLUSH)
	end)
	oval(0, a.eye - 0.48, a.front - 0.1, 0.42, 0.28, 0.24, k0)
	catMouth(a.eye - 0.78, a.front, 0.28)
	capsule(V(1.6, 0.7, -0.95), V(2.1, 3.1, -1.05), 0.36, rgb(118, 200, 84)) -- 대나무
	for _, t in { 0.3, 0.65 } do
		oval(1.6 + 0.5 * t, 0.7 + 2.4 * t, -0.95 - 0.1 * t, 0.46, 0.16, 0.46, rgb(80, 160, 62))
	end
	oval(2.55, 3.15, -1.05, 1, 0.16, 0.5, rgb(150, 226, 104), rot(0, 0, 28))
	oval(1.75, 3.45, -1.05, 0.9, 0.16, 0.5, rgb(150, 226, 104), rot(0, 0, -40))
end
function make.fox()
	local c, d0 = rgb(255, 122, 50), rgb(88, 48, 50)
	local a = quad(c, { belly = WHITE, foot = d0 })
	ears(a, "cat", c, d0)
	eyes(a.eye + 0.2, a.front, 0.98, 0.95, rgb(226, 150, 40), { cheek = false })
	pair(function(k)
		oval(k * 1.1, a.eye - 0.75, a.front + 0.12, 1.6, 1.15, 0.5, WHITE, rot(0, 0, k * 18))
	end)
	muzzle(a.eye - 0.68, a.front - 0.15, 1.15, 0.8, WHITE, d0, { d = 0.8 })
	for i = 0, 4 do
		oval((i - 2) * 0.48, 2.5 - math.abs(i - 2) * -0.12, -1.42, 0.62, 0.95, 0.5, WHITE, rot(12, 0, (i - 2) * 12))
	end
	tail(V(0, 2.5, 2.3), V(0, 2.4, 4.3), V(0, 4.6, 4.2), 0.9, 1.5, c, { n = 8 })
	flame(0, 4.9, 4.2, 1.05, rgb(255, 120, 30), rgb(255, 232, 110))
end
function make.penguin()
	local c = rgb(66, 88, 150)
	pair(function(k)
		round(k * 0.85, 0.24, -0.4, 1.15, 0.46, 1.5, 0.22, rgb(255, 162, 48))
		round(k * 2.02, 2.3, 0, 0.56, 2.1, 1.35, 0.27, dark(c, 0.15), rot(0, 0, k * 17))
	end)
	round(0, 2.7, 0, 3.8, 4.5, 3.3, 1.25, c, SKIN)
	oval(0, 1.8, -1.1, 2.9, 3, 1.5, WHITE)
	pair(function(k)
		oval(k * 0.72, 3.5, -1.42, 1.6, 1.7, 0.6, WHITE)
	end)
	eyes(3.55, -1.68, 0.8, 0.92, rgb(60, 110, 190))
	round(0, 3.02, -2, 0.82, 0.4, 0.75, 0.18, rgb(255, 162, 48))
	local s = rgb(238, 72, 88)
	round(0, 2.4, 0, 4, 0.62, 3.55, 0.3, s)
	round(1.15, 1.6, -1.85, 0.75, 1.5, 0.36, 0.16, s, rot(0, 0, 8))
	round(1.24, 1.05, -1.87, 0.8, 0.22, 0.4, 0.1, WHITE, rot(0, 0, 8))
	round(0, 4.95, 0.05, 2.9, 0.75, 2.6, 0.36, s) -- 털모자
	round(0, 5.4, 0.05, 2.2, 0.8, 2, 0.4, s)
	round(0, 4.75, 0.05, 3.2, 0.5, 2.9, 0.24, WHITE)
	ball(0, 6.05, 0.05, 0.85, WHITE)
end
function make.turtle()
	local c, s = rgb(150, 216, 118), rgb(64, 142, 112)
	for _, x in { -1.55, 1.55 } do
		for _, z in { -0.9, 1.7 } do
			round(x, 0.6, z, 1.1, 1.2, 1.15, 0.42, c, SKIN)
		end
	end
	round(0, 1.45, 0.5, 4.1, 0.9, 4.1, 0.4, rgb(255, 226, 160))
	round(0, 2.35, 0.5, 4.3, 1.9, 4.3, 0.92, s)
	round(0, 3, 0.5, 3.3, 1.5, 3.3, 0.72, light(s, 0.16))
	for i = 0, 5 do
		local t = i / 6 * math.pi * 2
		oval(math.cos(t) * 1.7, 2.75, 0.5 + math.sin(t) * 1.7, 1.05, 0.7, 1.05, light(s, 0.32))
	end
	round(0, 3.95, 0.5, 1.75, 1.1, 1.75, 0.25, rgb(206, 206, 222)) -- 등 위의 작은 성
	for _, x in { -0.65, 0.65 } do
		for _, z in { -0.15, 1.15 } do
			round(x, 4.55, z, 0.5, 0.5, 0.5, 0.1, rgb(226, 226, 238))
		end
	end
	round(0, 4.8, 0.5, 0.95, 1.3, 0.95, 0.18, rgb(226, 226, 238))
	for i = 0, 3 do
		local t, u = rad(45 + i * 90), rad(135 + i * 90)
		tri(V(math.cos(t) * 0.86, 5.4, 0.5 + math.sin(t) * 0.86), V(math.cos(u) * 0.86, 5.4, 0.5 + math.sin(u) * 0.86), V(0, 6.5, 0.5), 0.12, if i % 2 == 0 then rgb(238, 78, 92) else rgb(214, 58, 76))
	end
	round(0, 4, -0.42, 0.5, 0.7, 0.16, 0.07, rgb(120, 78, 60))
	round(0, 2.45, -2.5, 2.7, 2.4, 2.2, 0.85, c, SKIN)
	eyes(2.6, -3.6, 0.72, 0.85, rgb(60, 130, 80))
	smile(2, -3.6, 0.46)
	tail(V(0, 1.3, 2.4), V(0, 1.1, 3), V(0, 1.4, 3.5), 0.6, 0.2, c, { n = 5 })
end
function make.bee()
	local c = rgb(255, 208, 58)
	round(0, 2.7, 0.55, 3.5, 3.2, 3.9, 1.2, c, SKIN)
	for i, z in { 0.55, 1.55 } do
		Kit.slab(0, 2.7, z, 3.6 - i * 0.02, 3.3 - i * 0.02, 0.56, 1.2, rgb(66, 48, 56))
	end
	curve(V(0, 2.5, 2.4), V(0, 2.4, 2.9), V(0, 2.2, 3.3), 0.55, 0.1, rgb(66, 48, 56), { n = 5 })
	eyes(2.95, -1.4, 0.92, 1.05, rgb(170, 100, 30))
	smile(2.25, -1.4, 0.5)
	pair(function(k)
		curve(V(k * 0.6, 4.15, -0.6), V(k * 0.75, 5, -0.9), V(k * 1.15, 5.35, -1.2), 0.2, 0.16, rgb(66, 48, 56), { n = 6 })
		ball(k * 1.18, 5.4, -1.22, 0.5, rgb(66, 48, 56))
		capsule(V(k * 1, 1.3, -0.3), V(k * 1.1, 0.75, -0.6), 0.36, rgb(66, 48, 56))
		capsule(V(k * 1, 1.3, 1.2), V(k * 1.1, 0.75, 1), 0.36, rgb(66, 48, 56))
		Kit.group(k < 0 and "WingL" or "WingR", V(k * 1, 4, 0.8), function()
			oval(k * 2.2, 4.75, 0.9, 2.7, 0.2, 1.7, rgb(206, 240, 255), rot(0, k * 14, k * 28, GLASS))
			oval(k * 1.95, 4.3, 2, 1.9, 0.18, 1.2, rgb(206, 240, 255), rot(0, k * -20, k * 20, GLASS))
		end)
	end)
end
function make.cactus()
	local c = rgb(88, 186, 104)
	round(0, 0.85, 0, 3.3, 1.7, 3.1, 0.45, rgb(214, 122, 80))
	round(0, 1.65, 0, 3.8, 0.6, 3.6, 0.28, rgb(236, 146, 98))
	oval(0, 1.92, 0, 3.1, 0.3, 2.9, rgb(130, 84, 60))
	round(0, 3.7, 0, 2.9, 4, 2.7, 1.2, c, SKIN)
	for i = -1, 1 do
		round(i * 0.62, 5.1, -0.05, 0.16, 1.2, 2.2 - math.abs(i) * 0.25, 0.08, dark(c, 0.16))
	end
	oval(0, 3.9, -1.12, 2.3, 1.9, 0.6, light(c, 0.12))
	eyes(4.05, -1.42, 0.7, 0.86, rgb(44, 110, 62), { brow = dark(c, 0.4) })
	smile(3.42, -1.42, 0.45)
	pair(function(k)
		local y = 3.2 + k * 0.35
		curve(V(k * 1.2, y, 0), V(k * 2.7, y - 0.2, 0), V(k * 2.4, y + 1.7, 0), 0.95, 0.85, c, { n = 7, name = "Skin" })
		for i = 0, 2 do
			oval(k * 2.85, y + 0.3 + i * 0.5, -0.1, 0.34, 0.1, 0.1, WHITE)
		end
	end)
	for i = 0, 5 do
		local t = i / 6 * math.pi * 2
		oval(0.5 + math.cos(t) * 0.42, 5.85, math.sin(t) * 0.42, 0.62, 0.3, 0.62, rgb(255, 112, 168))
	end
	ball(0.5, 5.98, 0, 0.44, rgb(255, 226, 96))
	round(0, 2.55, -1.3, 1.9, 0.7, 0.3, 0.14, rgb(232, 74, 82), rot(0, 0, 0))
end
function make.octopus()
	local c = rgb(172, 106, 236)
	for i = 0, 7 do
		local t = (i + 0.5) / 8 * math.pi * 2
		local x, z = math.cos(t), math.sin(t)
		curve(V(x * 1.1, 1.3, z * 1), V(x * 2, 0.2, z * 1.9), V(x * 2.7, 0.75, z * 2.5), 1, 0.5, c, { n = 6, name = "Skin", tip = light(c, 0.35) })
	end
	round(0, 3, 0, 4, 3.9, 3.7, 1.5, c, SKIN)
	for _, p in { { -1.1, 4.7, -0.9, 0.7 }, { 1.25, 4.6, 0.2, 0.9 }, { 0.2, 4.95, 0.8, 0.6 } } do
		oval(p[1], p[2], p[3], p[4], p[4] * 0.45, p[4], light(c, 0.32))
	end
	eyes(2.85, -1.86, 0.95, 1.12, rgb(96, 50, 190))
	oval(0, 2.02, -1.9, 0.5, 0.56, 0.42, light(c, 0.35))
	oval(0, 2.02, -2.08, 0.26, 0.32, 0.2, rgb(90, 36, 120))
	round(0.75, 5, -0.3, 1.9, 0.5, 1.9, 0.22, rgb(56, 50, 84), rot(0, 0, -14)) -- 먹물 화가 모자
	oval(0.85, 5.2, -0.3, 2.3, 0.7, 2.2, rgb(56, 50, 84), rot(0, 0, -14))
	ball(0.95, 5.65, -0.3, 0.3, rgb(56, 50, 84))
end
function make.pumpkin()
	local c = rgb(255, 138, 42)
	for i = 0, 7 do
		local t = i / 8 * math.pi * 2
		oval(math.cos(t) * 1.05, 2.2, math.sin(t) * 0.95, 2.2, 3.8, 2.2, if i % 2 == 0 then c else rgb(244, 120, 32), SKIN)
	end
	round(0, 2.1, -0.4, 3.1, 2.7, 2.7, 1.1, c, SKIN)
	curve(V(0, 3.9, 0), V(0, 4.6, 0), V(0.6, 5.1, 0.1), 0.7, 0.45, rgb(100, 152, 72), { n = 6 })
	oval(-0.75, 4.35, -0.2, 1.4, 0.2, 0.9, rgb(126, 190, 84), rot(0, 20, -12))
	curve(V(0.4, 4.2, -0.2), V(1.6, 4.9, -0.7), V(1.9, 3.7, -1.1), 0.2, 0.1, rgb(126, 190, 84), { n = 9 })
	local g = rgb(255, 228, 96)
	pair(function(k)
		tri(V(k * 0.42, 2.25, -2.08), V(k * 1.45, 2.35, -1.98), V(k * 0.9, 3.2, -2.02), 0.3, g, GLOW)
		round(k * 0.95, 0.3, -0.3, 1, 0.55, 1.2, 0.26, rgb(120, 82, 60))
	end)
	for i = -2, 2 do
		round(i * 0.42, 1.45 + math.abs(i) * 0.14, -2.12, 0.46, if i % 2 == 0 then 0.5 else 0.28, 0.24, 0.1, g, GLOW)
	end
end

-- ── 희귀: 빛나는 부분이 생긴다 ──
function make.sheep()
	local w, f, y = rgb(250, 248, 255), rgb(84, 78, 116), rgb(255, 228, 70)
	local a = quad(w, { head = f, foot = f, w = 3, h = 2.7, belly = false })
	for _, p in { { -1.05, 2.9, -0.2 }, { 1.05, 2.9, -0.2 }, { -1.15, 2.8, 1 }, { 1.15, 2.8, 1 }, { -1.05, 2.8, 2.1 }, { 1.05, 2.8, 2.1 }, { 0, 3.35, 0.3 }, { 0, 3.35, 1.6 }, { 0, 2.6, 2.7 }, { -1.25, 1.9, 0.4 }, { 1.25, 1.9, 0.4 }, { -1.25, 1.9, 1.7 }, { 1.25, 1.9, 1.7 } } do
		ball(p[1], p[2], p[3], 1.7, w, SKIN)
	end
	for _, p in { { -0.95, 0 }, { 0, 0.3 }, { 0.95, 0 } } do
		ball(p[1], a.top + p[2], a.z - 0.15, 1.45, w, SKIN)
		ball(p[1] * 0.9, a.top + p[2] - 0.1, a.z + 0.9, 1.45, w, SKIN)
	end
	pair(function(k)
		oval(k * 1.95, a.y + 0.2, a.z + 0.2, 1.3, 0.6, 0.8, f, rot(0, 0, k * -18))
		-- 번개 뿔
		local p = { V(k * 1.1, a.top + 0.5, a.z), V(k * 1.9, a.top + 1.2, a.z), V(k * 1.35, a.top + 1.45, a.z), V(k * 2.25, a.top + 2.5, a.z) }
		for i = 1, 3 do
			capsule(p[i], p[i + 1], 0.36 - i * 0.05, y, GLOW)
		end
		oval(k * 2.3, 2.6, 1.2, 0.2, 0.9, 0.5, y, rot(20, 0, 0, GLOW))
	end)
	eyes(a.eye, a.front, 0.8, 0.95, y, { glow = true })
	smile(a.eye - 0.62, a.front, 0.42)
end
function make.icebear()
	local c, i0 = rgb(186, 224, 255), rgb(104, 206, 255)
	local a = chibi(c, { w = 4.1, h = 3.3, d = 3.3, belly = WHITE, foot = rgb(130, 180, 236) })
	ears(a, "round", c, WHITE)
	eyes(a.eye + 0.18, a.front, 1.08, 0.92, rgb(40, 130, 220))
	muzzle(a.eye - 0.55, a.front - 0.15, 1.6, 1.05, WHITE, rgb(48, 60, 110), { d = 0.8 })
	for _, p in { { -0.9, 0.9, -1.9, 1.5 }, { 0, 1.3, 0, 2.3 }, { 0.9, 0.9, 1.9, 1.5 } } do
		crystal(V(p[1], a.top - 0.6, 1), V(p[3], a.top + p[4], 1.9), 0.66, i0, GLASS)
	end
	pair(function(k)
		crystal(V(k * 1.35, 2, 0), V(k * 2.5, 2.95, 0.3), 0.6, i0, GLASS)
		crystal(V(k * 1.4, 1.9, 0.3), V(k * 2.5, 2.2, 0.9), 0.44, i0, GLASS)
	end)
	round(0, 2.35, 0, 2.7, 0.5, 2.3, 0.24, rgb(70, 130, 220))
	gem(0, 2, -1.3, 0.55, i0)
end
function make.ghost()
	local c = rgb(236, 236, 255)
	round(0, 3.5, 0, 3.9, 3.9, 3.4, 1.55, c, skin({ transparency = 0.06 }))
	for i = 0, 7 do
		local t = i / 8 * math.pi * 2
		curve(V(math.cos(t) * 1.15, 2.3, math.sin(t) * 1), V(math.cos(t) * 1.45, 1.4, math.sin(t) * 1.3), V(math.cos(t + 0.3) * 1.3, 0.75 + (i % 2) * 0.35, math.sin(t + 0.3) * 1.2), 1.4, 0.45, c, { n = 6, name = "Skin", tip = rgb(176, 170, 255), transparency = 0.06 })
	end
	eyes(3.55, -1.72, 0.92, 1.12, rgb(120, 110, 240))
	smile(2.7, -1.72, 0.42, { open = true })
	pair(function(k)
		curve(V(k * 1.7, 2.9, -0.4), V(k * 2.4, 2.9, -1), V(k * 2.3, 3.3, -1.7), 0.9, 0.7, c, { n = 5, name = "Skin" })
	end)
	local n = rgb(110, 118, 236) -- 잠옷 모자
	round(0, 5.2, 0, 3.2, 0.65, 2.9, 0.3, WHITE)
	curve(V(0, 5.4, 0), V(0.5, 7.2, 0.2), V(2.4, 5.9, 0.4), 2.5, 0.6, n, { n = 9 })
	star(0.1, 6.05, -1.25, 0.42, rgb(255, 232, 110), GLOW)
	ball(2.6, 5.7, 0.4, 0.85, rgb(255, 232, 110), GLOW)
end
function make.robot()
	local c, d0, cy = rgb(150, 172, 206), rgb(76, 90, 124), rgb(88, 238, 255)
	pair(function(k)
		round(k * 0.8, 0.45, -0.1, 1.15, 0.9, 1.6, 0.24, d0)
		capsule(V(k * 0.75, 1, 0), V(k * 0.75, 1.5, 0), 0.46, rgb(110, 124, 156), METAL)
		ball(k * 1.6, 2.6, 0, 0.9, rgb(255, 146, 60))
		capsule(V(k * 1.75, 2.4, -0.1), V(k * 2.05, 1.6, -0.5), 0.5, d0)
		round(k * 2.1, 1.25, -0.6, 0.9, 0.8, 0.9, 0.24, c, SKIN)
		round(k * 2.1, 4.35, 0, 0.5, 1.4, 1.4, 0.2, rgb(255, 146, 60))
		oval(k * 2.36, 4.35, 0, 0.2, 0.8, 0.8, cy, GLOW)
	end)
	round(0, 2.15, 0, 2.7, 1.8, 2.1, 0.5, c, SKIN)
	round(0, 2.2, -1.02, 1.6, 1.1, 0.24, 0.1, d0)
	for i, col in { rgb(255, 92, 102), rgb(255, 214, 76), rgb(96, 236, 140) } do
		ball(-0.95 + i * 0.47, 2.3, -1.12, 0.32, col, GLOW)
	end
	round(0, 4.35, 0, 4, 3, 3.1, 0.75, light(c, 0.2), SKIN)
	round(0, 4.35, -1.42, 3.2, 2.1, 0.44, 0.2, rgb(30, 34, 60))
	oval(-1, 5, -1.62, 0.9, 0.24, 0.1, rgb(90, 100, 150), rot(0, 0, 14))
	pair(function(k)
		round(k * 0.72, 4.45, -1.66, 0.55, 0.85, 0.16, 0.07, cy, GLOW)
	end)
	for i = -3, 3 do
		ball(i * 0.13, 3.72 + (i / 3) ^ 2 * 0.12, -1.68, 0.12, cy, GLOW)
	end
	capsule(V(0, 5.8, 0), V(0, 6.5, 0), 0.22, d0)
	ball(0, 6.75, 0, 0.6, rgb(255, 92, 102), GLOW)
	ring(0, 6.75, 0, 0.62, 0.1, cy, { mat = "Neon", name = "Glow", n = 12, rot = { 24, 0, 0 } })
	round(0, 2.3, 1.3, 1.7, 1.5, 0.8, 0.26, d0) -- 제트팩
	pair(function(k)
		flame(k * 0.45, 1.3, 1.35, -0.55, rgb(255, 150, 50), rgb(255, 236, 130))
	end)
end
function make.bat()
	local c, m = rgb(108, 80, 172), rgb(236, 84, 150)
	local a = chibi(c, { w = 3.6, h = 3, belly = rgb(166, 138, 224), arms = false })
	ears(a, "cat", c, m)
	eyes(a.eye, a.front, 0.95, 1.05, rgb(236, 70, 120))
	smile(a.eye - 0.72, a.front, 0.6, { fang = true })
	membrane(2, 0.6, 1.15, dark(c, 0.35), m, {})
	local r = rgb(200, 40, 72) -- 망토 깃
	pair(function(k)
		tri(V(k * 0.35, 2.1, -1.05), V(k * 1.35, 2.2, -0.8), V(k * 1.55, 3.25, -0.4), 0.18, r)
	end)
	gem(0, 1.95, -1.25, 0.5, rgb(255, 214, 80))
	for i = -2, 2 do
		oval(i * 0.45, a.top - 0.02, a.front + 0.5 + math.abs(i) * 0.1, 0.6, 0.4, 0.9, dark(c, 0.25))
	end
end
function make.skull()
	local c, g = rgb(250, 244, 226), rgb(96, 240, 220)
	pair(function(k)
		capsule(V(k * 0.5, 1.2, 0), V(k * 0.6, 0.45, 0), 0.36, c)
		round(k * 0.62, 0.24, -0.25, 0.72, 0.46, 1.05, 0.2, c)
		capsule(V(k * 1, 2.35, 0), V(k * 1.75, 1.7, -0.3), 0.34, c)
		ball(k * 1.8, 1.55, -0.35, 0.56, c)
	end)
	capsule(V(0, 1.1, 0.1), V(0, 2.6, 0.1), 0.42, c)
	for i = 0, 2 do
		ring(0, 1.45 + i * 0.42, 0, 0.72 + i * 0.12, 0.2, c, { n = 12 })
	end
	ball(0, 1.9, 0, 0.7, g, GLOW)
	round(0, 4.6, 0, 3.9, 3, 3.3, 1.2, c, SKIN)
	round(0, 3.1, -0.35, 2.4, 0.95, 2.2, 0.4, c, SKIN)
	pair(function(k)
		oval(k * 0.92, 4.45, -1.55, 1.3, 1.4, 0.5, INK)
		oval(k * 0.92, 4.45, -1.74, 0.62, 0.7, 0.3, g, GLOW)
		oval(k * 0.92 + 0.12, 4.62, -1.88, 0.2, 0.2, 0.12, WHITE, GLOW)
		oval(k * 1.55, 3.7, -1.42, 0.5, 0.3, 0.3, dark(c, 0.16))
	end)
	tri(V(-0.2, 3.62, -1.66), V(0.2, 3.62, -1.66), V(0, 3.98, -1.66), 0.16, INK)
	for i = -2, 2 do
		round(i * 0.4, 3.02, -1.44, 0.32, 0.46, 0.2, 0.09, WHITE)
	end
	curve(V(0.7, 6, -1.1), V(1.1, 5.5, -1.55), V(0.95, 5.1, -1.62), 0.12, 0.06, INK, { n = 6 })
	flame(0, 5.9, 0.2, 1.15, g, WHITE)
end
function make.shark()
	local c, w = rgb(92, 148, 208), rgb(240, 248, 255)
	local a = chibi(c, { w = 4, h = 3.4, d = 3.4, belly = w, foot = rgb(66, 112, 170) })
	round(0, a.y - 0.95, -0.1, 3.95, 1.45, 3.42, 0.68, w)
	eyes(a.eye + 0.42, a.front, 1.22, 0.95, rgb(30, 90, 160), { brow = dark(c, 0.2), cheek = false })
	round(0, a.eye - 0.7, a.front + 0.02, 2.5, 0.95, 0.24, 0.12, rgb(150, 40, 70))
	oval(0, a.eye - 0.92, a.front - 0.06, 1.5, 0.45, 0.2, rgb(255, 120, 140))
	for i = -2, 2 do
		tri(V(i * 0.48 - 0.22, a.eye - 0.28, a.front - 0.12), V(i * 0.48 + 0.22, a.eye - 0.28, a.front - 0.12), V(i * 0.48, a.eye - 0.68, a.front - 0.14), 0.14, WHITE)
		if math.abs(i) < 2 then
			tri(V(i * 0.5 - 0.2, a.eye - 1.14, a.front - 0.12), V(i * 0.5 + 0.2, a.eye - 1.14, a.front - 0.12), V(i * 0.5, a.eye - 0.84, a.front - 0.14), 0.14, WHITE)
		end
	end
	curve(V(0, a.top - 0.4, 0.1), V(0, a.top + 0.7, 0.3), V(0, a.top + 1.7, 1.5), 2.3, 0.5, c, { n = 9, name = "Skin", flat = 0.3 })
	tail(V(0, 1.5, 0.8), V(0, 1.2, 2.2), V(0, 1.9, 3), 1.2, 0.6, c)
	for _, dy in { 1.5, -0.9 } do
		curve(V(0, 1.9, 2.9), V(0, 1.9 + dy * 0.6, 3.3), V(0, 1.9 + dy, 3.9), 1, 0.3, c, { n = 6, name = "Skin", flat = 0.4 })
	end
	pair(function(k)
		for i = 0, 2 do
			oval(k * 2, a.y - 0.05, 0.3 + i * 0.4, 0.12, 0.9 - i * 0.15, 0.16, dark(c, 0.3))
		end
	end)
end
function make.snake()
	local c, d0, g = rgb(236, 196, 112), rgb(206, 142, 66), rgb(255, 118, 60)
	for lap = 0, 2 do
		local r = 1.75 - lap * 0.42
		for i = 0, 13 do
			local t = i / 14 * math.pi * 2
			local y = 0.6 + lap * 0.85 + i / 14 * 0.3
			oval(math.cos(t) * r, y, 0.6 + math.sin(t) * r, 1.25, 1.1, 1.25, if i % 3 == 0 then d0 else c, if i % 3 ~= 0 then SKIN else nil)
		end
	end
	curve(V(0, 2.6, 0.7), V(0, 3.6, 1.1), V(0, 4.4, -0.1), 1.5, 1.35, c, { n = 6, name = "Skin" })
	pair(function(k) -- 코브라 목
		oval(k * 1.05, 3.9, 0.5, 1.8, 2.6, 0.6, d0, rot(0, k * -14, k * 12))
		oval(k * 1.05, 3.9, 0.25, 1.1, 1.8, 0.4, g, rot(0, k * -14, k * 12))
	end)
	round(0, 5.1, -0.5, 3.1, 2.3, 2.7, 0.95, c, SKIN)
	eyes(5.25, -1.85, 0.85, 0.95, rgb(200, 80, 30))
	smile(4.55, -1.83, 0.6, { fang = true })
	curve(V(0, 4.5, -1.8), V(0, 4.35, -2.3), V(0.1, 4.1, -2.6), 0.16, 0.1, rgb(240, 70, 100), { n = 5 })
	for i = 0, 2 do
		oval(0, 6.2 - i * 0.12, -0.6 + i * 0.7, 0.85 - i * 0.12, 0.3, 0.6, d0)
	end
	gem(0, 6.3, -1.4, 0.5, g)
	tail(V(-1.7, 0.7, 1), V(-2.6, 0.4, 1.6), V(-2.7, 1.6, 2), 0.7, 0.3, c, { n = 6 })
	ball(-2.7, 1.8, 2, 0.5, g, GLOW)
end

-- ── 영웅: 갑옷, 결정, 큰 몸 ──
function make.golem()
	local r, l, y = rgb(92, 78, 94), rgb(255, 104, 28), rgb(255, 216, 90)
	pair(function(k)
		round(k * 1.1, 0.8, 0, 1.6, 1.6, 1.9, 0.4, r, SKIN)
		oval(k * 1.1, 1.55, 0, 1.3, 0.4, 1.4, l, GLOW)
		round(k * 2.75, 4.7, 0, 1.9, 1.7, 2, 0.5, light(r, 0.1), SKIN)
		ball(k * 2.95, 3.6, -0.1, 1, l, GLOW)
		round(k * 3.1, 2.3, -0.3, 2, 2.2, 2.2, 0.55, r, SKIN)
		for i = -1, 1 do
			round(k * 3.1 + i * 0.55, 1.35, -1.15, 0.5, 0.7, 0.6, 0.2, light(r, 0.12))
		end
		crystal(V(k * 2.6, 5.2, 0.2), V(k * 3.3, 6.9, 0.5), 0.7, l, GLOW)
		crystal(V(k * 3, 5.1, 0.4), V(k * 4.2, 6.1, 0.8), 0.5, y, GLOW)
	end)
	round(0, 3.4, 0, 4.3, 3.6, 3, 0.9, r, SKIN)
	oval(0, 3.5, -1.35, 1.7, 1.7, 0.6, INK)
	oval(0, 3.5, -1.5, 1.2, 1.2, 0.6, l, GLOW)
	oval(0, 3.5, -1.72, 0.6, 0.6, 0.4, y, GLOW)
	for i = 0, 5 do
		local t = i / 6 * math.pi * 2 + 0.3
		capsule(V(math.cos(t) * 0.9, 3.5 + math.sin(t) * 0.9, -1.5), V(math.cos(t + 0.2) * 1.55, 3.5 + math.sin(t + 0.2) * 1.4, -1.42), 0.15, l, GLOW)
	end
	round(0, 6, -0.35, 3, 2.4, 2.6, 0.75, light(r, 0.1), SKIN)
	round(0, 6.75, -0.6, 3.2, 0.6, 2.6, 0.25, r)
	eyes(6, -1.65, 0.72, 0.85, y, { glow = true, brow = r, cheek = false })
	round(0, 5.25, -1.62, 1.5, 0.3, 0.2, 0.1, l, GLOW)
	flame(0, 7.1, 0, 1.3, l, y)
end
function make.deer()
	local c, g = rgb(158, 216, 236), rgb(98, 236, 255)
	local a = quad(c, { belly = WHITE, foot = rgb(74, 116, 186), w = 3.2 })
	pair(function(k)
		oval(k * 1.95, a.y + 0.55, a.z + 0.3, 1.5, 0.6, 0.9, c, skin(rot(0, 0, k * 16)))
		oval(k * 1.95, a.y + 0.55, a.z + 0.05, 1, 0.34, 0.6, BLUSH, rot(0, 0, k * 16))
		curve(V(k * 0.8, a.top - 0.2, a.z), V(k * 1.1, a.top + 1.8, a.z + 0.3), V(k * 2.5, a.top + 3.1, a.z + 0.1), 0.5, 0.2, g, { n = 9, mat = "Neon", name = "Glow", tip = WHITE })
		curve(V(k * 1.05, a.top + 1, a.z + 0.1), V(k * 1.8, a.top + 1.1, a.z - 0.1), V(k * 2.2, a.top + 1.7, a.z - 0.2), 0.34, 0.14, g, { n = 6, mat = "Neon", name = "Glow", tip = WHITE })
		curve(V(k * 1.45, a.top + 2, a.z + 0.2), V(k * 1.3, a.top + 2.7, a.z), V(k * 1.45, a.top + 3.4, a.z), 0.32, 0.14, g, { n = 6, mat = "Neon", name = "Glow", tip = WHITE })
		crystal(V(k * 0.6, 2.9, 1.6), V(k * 1.3, 4.7, 2.1), 0.6, g, GLASS)
		crystal(V(k * 0.9, 2.8, 0.8), V(k * 1.9, 3.8, 1), 0.46, g, GLASS)
	end)
	crystal(V(0, 3, 1.4), V(0, 5.4, 2.3), 0.75, g, GLASS)
	eyes(a.eye, a.front, 0.92, 1.05, rgb(30, 130, 210), { lash = true })
	oval(0, a.eye - 0.62, a.front - 0.06, 0.5, 0.34, 0.3, rgb(74, 116, 186))
	smile(a.eye - 0.95, a.front, 0.36)
	star(0, a.top - 0.55, a.front - 0.02, 0.42, g, GLOW)
	for i = 0, 6 do
		oval((i - 3) * 0.42, 2.55 + math.abs(i - 3) * 0.12, -1.4, 0.6, 1, 0.55, WHITE, rot(10, 0, (i - 3) * 9))
	end
	ball(0, 2.8, 2.6, 0.95, WHITE)
end
function make.hawk()
	local c, y, w = rgb(72, 84, 156), rgb(255, 216, 64), rgb(238, 242, 255)
	pair(function(k)
		capsule(V(k * 0.7, 1.4, 0), V(k * 0.75, 0.5, -0.1), 0.4, y)
		for i = -1, 1 do
			capsule(V(k * 0.75, 0.28, -0.2), V(k * 0.75 + i * 0.42, 0.2, -0.95), 0.3, y)
		end
	end)
	round(0, 2.5, 0.1, 3, 2.9, 2.6, 1.1, c, SKIN)
	for row = 0, 2 do
		for i = -1, 1 do
			oval(i * 0.7, 3 - row * 0.55, -1.12 - (1 - math.abs(i)) * 0.12, 0.85, 0.8, 0.4, if row % 2 == 0 then w else light(c, 0.65))
		end
	end
	round(0, 4.9, -0.1, 3.5, 2.8, 3, 1.05, w, SKIN)
	round(0, 5.8, 0.15, 3.55, 1.3, 2.9, 0.6, c)
	eyes(4.95, -1.6, 0.95, 0.95, rgb(236, 150, 20), { brow = c, cheek = false })
	curve(V(0, 4.55, -1.6), V(0, 4.75, -2.5), V(0, 3.95, -2.55), 0.95, 0.2, y, { n = 7 })
	for i = -2, 2 do
		curve(V(i * 0.35, 6.2, 0), V(i * 0.6, 7.1, 0.3), V(i * 0.95, 7.7 - math.abs(i) * 0.35, 1), 0.5, 0.14, if i % 2 == 0 then y else c, { n = 6, mat = if i % 2 == 0 then "Neon" else nil, name = if i % 2 == 0 then "Glow" else nil })
	end
	feather(2.9, 0.5, 1.45, c, y, {})
	pair(function(k)
		local p = { V(k * 3.6, 7.2, 0.4), V(k * 4.2, 6.4, 0.4), V(k * 3.75, 6.3, 0.4), V(k * 4.4, 5.3, 0.4) }
		for i = 1, 3 do
			capsule(p[i], p[i + 1], 0.24, y, GLOW)
		end
	end)
	for i = -1, 1 do
		oval(i * 0.55, 1.7, 2, 0.7, 0.24, 2, if i == 0 then y else c, rot(24, i * 18, 0))
	end
end
function make.wolf()
	local c, b, i0 = rgb(206, 220, 242), rgb(104, 138, 206), rgb(110, 220, 255)
	local a = quad(c, { belly = WHITE, foot = b })
	fluff(0, 3.2, -0.15, 1.65, 12, 1.35, b)
	fluff(0, 3.1, -0.65, 1.35, 10, 1.1, WHITE)
	ears(a, "cat", c, i0)
	round(0, a.top - 0.25, a.z + 0.1, 1.2, 0.7, 2.7, 0.32, b)
	eyes(a.eye + 0.28, a.front, 0.98, 0.95, rgb(40, 140, 235), { brow = b, cheek = false })
	muzzle(a.eye - 0.55, a.front - 0.3, 1.45, 1.05, WHITE, rgb(48, 54, 92), { d = 1.1 })
	pair(function(k)
		oval(k * 0.28, a.eye - 1, a.front - 0.82, 0.17, 0.34, 0.15, WHITE)
		crystal(V(k * 0.9, 3, 0.9), V(k * 1.7, 4.6, 1.5), 0.6, i0, GLASS)
	end)
	for i = 0, 3 do
		crystal(V(0, 3, 0.4 + i * 0.7), V(0, 5 - i * 0.45, 1.1 + i * 0.8), 0.62 - i * 0.07, i0, GLOW)
	end
	tail(V(0, 2.6, 2.3), V(0, 2.4, 4.2), V(0, 4.8, 4.6), 0.9, 1.5, c, { tip = WHITE, n = 8 })
	crystal(V(0, 5, 4.6), V(0, 6.6, 4.9), 0.6, i0, GLOW)
	star(0, a.top - 0.45, a.front + 0.02, 0.36, i0, GLOW)
end
function make.knight()
	local m, b, r = rgb(196, 208, 232), rgb(80, 96, 150), rgb(232, 58, 84)
	pair(function(k)
		round(k * 0.8, 0.55, -0.1, 1.2, 1.1, 1.6, 0.35, m, METAL)
		round(k * 0.8, 1.2, 0, 1, 0.8, 1, 0.3, b)
		round(k * 1.85, 2.95, 0, 1.5, 1.2, 1.6, 0.5, m, METAL)
		ring(k * 1.85, 2.5, 0, 0.62, 0.16, GOLD, METAL)
		capsule(V(k * 1.95, 2.4, -0.1), V(k * 2.2, 1.7, -0.6), 0.66, b)
		ball(k * 2.2, 1.6, -0.7, 0.86, m, METAL)
	end)
	round(0, 2.2, 0, 2.9, 2.2, 2.2, 0.65, m, skin(METAL))
	round(0, 2.35, -1.02, 1.5, 1.4, 0.3, 0.13, r)
	star(0, 2.4, -1.22, 0.5, GOLD, METAL)
	round(0, 1.2, 0, 2.7, 0.4, 2.1, 0.18, GOLD, METAL)
	round(0, 4.85, 0, 3.7, 3.2, 3.3, 1.1, m, skin(METAL))
	round(0, 4.7, -1.42, 3, 1.15, 0.6, 0.25, INK)
	pair(function(k)
		oval(k * 0.72, 4.75, -1.74, 0.72, 0.58, 0.2, rgb(96, 230, 255), GLOW)
		round(k * 1.62, 4.7, -0.6, 0.7, 1.9, 2, 0.3, light(m, 0.3), METAL)
		ball(k * 2, 4.85, -0.3, 0.62, GOLD, METAL)
		curve(V(k * 1.95, 5.2, 0), V(k * 2.9, 5.8, 0.2), V(k * 2.7, 7, 0.4), 0.6, 0.14, GOLD, { n = 7, mat = "Metal" })
	end)
	round(0, 5.55, -1.45, 3.1, 0.34, 0.6, 0.15, GOLD, METAL)
	for i = -2, 2 do
		round(i * 0.36, 3.75, -1.55, 0.14, 0.62, 0.24, 0.06, INK)
	end
	for i = 0, 6 do
		oval(0, 6.7 - (i / 6) ^ 2 * 2.4, -0.9 + i * 0.52, 0.75, 1.35, 0.95, if i % 2 == 0 then r else light(r, 0.14))
	end
	-- 방패
	round(-2.75, 2.3, -1.1, 0.4, 2.7, 2.3, 0.18, b, rot(0, 18, 0))
	round(-2.95, 2.3, -1.16, 0.24, 2.2, 1.8, 0.1, m, rot(0, 18, 0, METAL))
	ball(-3.05, 2.35, -1.2, 0.72, GOLD, METAL)
	-- 빛의 검
	capsule(V(2.2, 1.2, -0.85), V(2.2, 2, -0.85), 0.32, rgb(110, 70, 60))
	round(2.2, 2.15, -0.85, 0.46, 0.34, 1.6, 0.15, GOLD, METAL)
	round(2.2, 4, -0.85, 0.24, 3.5, 0.72, 0.12, rgb(150, 236, 255), GLOW)
	crystal(V(2.2, 5.6, -0.85), V(2.2, 6.6, -0.85), 0.34, rgb(220, 250, 255), GLOW)
	-- 망토
	for i = -2, 2 do
		local x = i * 0.62
		curve(V(x * 0.8, 3.1, 1.05), V(x * 1.1, 2, 1.7), V(x * 1.45, 0.5, 2), 0.8, 0.85, if i % 2 == 0 then r else dark(r, 0.16), { n = 6 })
	end
end
function make.wizard()
	local h, s, g, st = rgb(104, 76, 226), rgb(255, 224, 194), rgb(110, 240, 255), rgb(255, 226, 96)
	pair(function(k)
		round(k * 0.65, 0.3, -0.3, 0.95, 0.6, 1.35, 0.28, rgb(124, 78, 56))
		curve(V(k * 1.1, 2.4, 0), V(k * 1.8, 2, -0.3), V(k * 2.05, 1.7, -0.9), 0.85, 1.05, h, { n = 6, name = "Skin" })
		ball(k * 2.1, 1.65, -1.2, 0.66, s)
	end)
	round(0, 1.5, 0, 3, 2.2, 2.5, 0.7, h, SKIN)
	round(0, 0.62, 0, 3.4, 0.5, 2.9, 0.22, st)
	round(0, 3.75, 0, 3.5, 2.7, 3, 1, s)
	eyes(3.85, -1.5, 0.82, 0.95, rgb(110, 70, 220))
	oval(0, 3.35, -1.6, 0.5, 0.4, 0.4, rgb(255, 180, 160))
	for i = -2, 2 do -- 수염
		curve(V(i * 0.5, 3 + math.abs(i) * 0.12, -1.3), V(i * 0.48, 2, -1.75), V(i * 0.22, 1 + math.abs(i) * 0.3, -1.6), 0.95, 0.35, WHITE, { n = 6 })
	end
	pair(function(k)
		curve(V(k * 0.1, 3.08, -1.62), V(k * 0.6, 3.1, -1.75), V(k * 1.05, 2.8, -1.6), 0.4, 0.14, WHITE, { n = 5 })
		round(k * 0.82, 4.62, -1.55, 0.9, 0.26, 0.3, 0.12, WHITE, rot(0, 0, k * 8))
	end)
	oval(0, 5.05, 0, 6, 0.55, 5.6, h, SKIN)
	round(0, 5.35, 0, 3.2, 0.6, 2.9, 0.28, GOLD, METAL)
	curve(V(0, 5.4, 0), V(0, 8.1, 0), V(1.9, 8.4, 0.5), 3, 0.5, h, { n = 11, name = "Skin" })
	star(0, 6.35, -1.42, 0.6, st, GLOW)
	star(2.05, 8.3, 0.4, 0.5, st, GLOW)
	star(-0.75, 7.3, -0.95, 0.28, st, GLOW)
	capsule(V(2.35, 0.4, -1.25), V(2.35, 4.6, -1.25), 0.32, rgb(134, 86, 62)) -- 지팡이
	curve(V(2.35, 4.6, -1.25), V(3.3, 5.6, -1.25), V(2.35, 6.1, -1.25), 0.34, 0.2, rgb(134, 86, 62), { n = 7 })
	ball(2.35, 5.35, -1.25, 0.95, g, GLOW)
	Kit.group("Orbit", V(0, 2.6, 0), function()
		for i = 0, 2 do
			local t = i / 3 * math.pi * 2
			gem(math.cos(t) * 3.3, 2.6 + i * 0.4, math.sin(t) * 3.3, 0.55, ({ g, st, rgb(255, 120, 210) })[i + 1])
		end
	end)
end

-- ── 전설: 날개, 왕관, 빛 ──
local function dragon(c, belly, horn, mem, eye, fire, fireTip, o)
	o = o or {}
	local a = quad(c, { belly = belly, foot = dark(c, 0.3), w = 3.6, h = 3, d = 2.9 })
	for i = 0, 3 do -- 배 비늘
		round(0, 2.95 - i * 0.42, -1.3 + i * 0.08, 1.9 - i * 0.12, 0.5, 0.5, 0.22, if i % 2 == 0 then belly else light(belly, 0.3))
	end
	round(0, a.eye - 0.62, a.front - 0.4, 2.3, 1.3, 1.5, 0.55, c, SKIN)
	round(0, a.eye - 1.05, a.front - 0.32, 2.1, 0.6, 1.35, 0.28, belly)
	pair(function(k)
		oval(k * 0.55, a.eye - 0.32, a.front - 1.12, 0.3, 0.22, 0.16, INK)
		tri(V(k * 0.75 - 0.15, a.eye - 0.9, a.front - 1.1), V(k * 0.75 + 0.15, a.eye - 0.9, a.front - 1.1), V(k * 0.75, a.eye - 1.32, a.front - 1.12), 0.18, WHITE)
		for i = 0, 2 do -- 볼 뿔
			curve(V(k * 1.7, a.y - 0.1 - i * 0.5, a.z + 0.5), V(k * 2.2, a.y - i * 0.5, a.z + 0.9), V(k * 2.55, a.y + 0.25 - i * 0.5, a.z + 1.5), 0.46, 0.1, horn, { n = 5, tip = o.hornTip })
		end
		for _, z in { -0.55, 1.75 } do
			for i = -1, 1 do
				curve(V(k * 0.86 + i * 0.3, 0.3, z - 0.6), V(k * 0.86 + i * 0.32, 0.35, z - 0.85), V(k * 0.86 + i * 0.34, 0.1, z - 1.02), 0.26, 0.08, horn, { n = 4 })
			end
		end
	end)
	eyes(a.eye + 0.45, a.front, 1.05, 0.95, eye, { glow = o.glow, brow = dark(c, 0.25), cheek = false })
	horns(a, horn, 2.1, 0.75, { lean = 0.3, back = 1.5, tip = o.hornTip, n = 9 })
	horns(a, horn, 1.1, 0.48, { x = 0.42, lean = 0.5, back = 0.9, tip = o.hornTip, n = 6 })
	for i = 0, 5 do -- 등 가시
		local z = -0.6 + i * 0.72
		local y = if i == 0 then 5.2 else 3.05 - math.max(0, i - 4) * 0.3
		tri(V(0, y, z + (if i == 0 then -0.5 else 0)), V(0, y, z + 0.85), V(0, y + 1.05 - i * 0.08, z + 0.95), 0.26, horn)
	end
	membrane(2.9, 0.9, 1.75, dark(c, 0.3), mem, { claw = horn, mat = o.memMat })
	tail(V(0, 2.1, 2.3), V(0, 0.9, 4.8), V(1.4, 2.9, 5.6), 1.35, 0.5, c, { n = 10 })
	for i = 0, 2 do
		local t = 0.35 + i * 0.22
		oval(1.4 * t * t, 1.95 + t * 0.4, 2.7 + t * 3.1, 0.26, 0.9, 0.55, horn, rot(20, 0, 0))
	end
	flame(1.45, 3, 5.6, 1.35, fire, fireTip)
	return a
end
function make.dragon()
	local a = dragon(rgb(236, 58, 52), rgb(255, 208, 120), rgb(255, 188, 60), rgb(255, 128, 40), rgb(255, 196, 40), rgb(255, 104, 24), rgb(255, 236, 120), { hornTip = rgb(255, 246, 200) })
	flame(-0.45, a.top - 0.3, a.z - 0.6, 0.7, rgb(255, 104, 24), rgb(255, 236, 120))
	round(0, 2.55, -1.72, 0.9, 0.9, 0.4, 0.18, GOLD, METAL)
	gem(0, 2.55, -1.95, 0.5, rgb(255, 90, 60))
	for i = 0, 5 do
		local t = i / 6 * math.pi * 2
		ball(math.cos(t) * 1.35, 2.75 + math.sin(t) * 0.4, -0.35 + math.sin(t) * 1.25, 0.4, GOLD, METAL)
	end
end
function make.shadow()
	local p = rgb(186, 84, 255)
	local a = dragon(rgb(62, 48, 104), rgb(132, 96, 214), p, rgb(120, 40, 200), rgb(232, 130, 255), p, rgb(255, 190, 255), { glow = true, hornTip = WHITE, memMat = "Neon" })
	gem(0, a.top - 0.5, a.front - 0.05, 0.62, p)
	pair(function(k)
		for i = 0, 2 do -- 룬 무늬
			round(k * 1.36, 2.6 - i * 0.12, 0 + i * 0.9, 0.12, 0.9 - i * 0.15, 0.24, 0.05, p, rot(24, 0, 0, GLOW))
		end
	end)
	Kit.group("Orbit", V(0, 3, 0.8), function()
		for i = 0, 4 do
			local t = i / 5 * math.pi * 2
			gem(math.cos(t) * 4.6, 2.2 + (i % 2) * 1.6, 0.8 + math.sin(t) * 4.6, 0.62, if i % 2 == 0 then p else rgb(96, 60, 200))
		end
	end)
end
function make.seadragon()
	local c, f, w = rgb(44, 150, 224), rgb(92, 244, 226), rgb(228, 252, 246)
	for i = 0, 15 do -- 똬리
		local t = i / 16 * math.pi * 2
		oval(math.cos(t) * 2.1, 0.85, 1.2 + math.sin(t) * 2, 1.9, 1.7, 1.9, c, SKIN)
		oval(math.cos(t) * 2.55, 0.65, 1.2 + math.sin(t) * 2.45, 1.05, 0.8, 1.05, w)
	end
	curve(V(1.4, 1.2, 1.4), V(0.2, 2.2, 3), V(0, 4.8, 0.2), 1.9, 1.6, c, { n = 10, name = "Skin" })
	curve(V(0, 2.2, 0.9), V(0, 3.2, 0.35), V(0, 4.6, -0.5), 1.3, 1.1, w, { n = 7 })
	round(0, 5.9, -0.7, 3.5, 2.8, 2.9, 1, c, SKIN)
	round(0, 5.35, -2.25, 2.1, 1.2, 1.4, 0.55, light(c, 0.2), SKIN)
	pair(function(k)
		oval(k * 0.5, 5.65, -2.95, 0.26, 0.2, 0.14, INK)
		for i = 0, 2 do -- 지느러미 귀
			tri(V(k * 1.6, 5.9 - i * 0.45, -0.5), V(k * 1.6, 5.3 - i * 0.3, -0.2), V(k * (3.4 - i * 0.35), 7 - i * 0.95, 0.4), 0.14, if i == 1 then light(f, 0.4) else f, GLOW)
		end
		curve(V(k * 0.85, 7, -0.6), V(k * 1.2, 8.1, 0.2), V(k * 2.1, 8.7, 0.9), 0.62, 0.14, rgb(255, 224, 130), { n = 8, mat = "Metal" })
		curve(V(k * 0.9, 5.2, -2.8), V(k * 1.9, 4.9, -3.3), V(k * 2.6, 5.7, -3), 0.22, 0.08, f, { n = 8, mat = "Neon", name = "Glow" })
		Kit.group(k < 0 and "WingL" or "WingR", V(k * 1, 3.2, 1.2), function()
			for i = 0, 2 do
				tri(V(k * 0.9, 3.4 - i * 0.35, 1.2), V(k * 0.9, 2.7 - i * 0.3, 1.5), V(k * (3.9 - i * 0.6), 4.6 - i * 1.2, 2.1), 0.14, if i == 1 then light(f, 0.35) else f, { transparency = 0.12 })
			end
		end)
	end)
	eyes(6.2, -2.15, 1.05, 1, rgb(20, 170, 190), { brow = dark(c, 0.2), cheek = false })
	for i = 0, 6 do
		local y, z = 7.4 - i * 0.75, 0.2 + i * 0.32 + (if i > 0 then 0.35 else 0)
		tri(V(0, y - 0.45, z), V(0, y + 0.4, z - 0.1), V(0, y + 0.55, z + 1.25 - i * 0.05), 0.2, f, GLOW)
	end
	ball(0, 3.3, -0.75, 1.15, rgb(230, 246, 255), { mat = "Glass", transparency = 0.1, reflect = 0.2 }) -- 여의주
	ball(0, 3.3, -0.75, 0.72, f, GLOW)
	tail(V(-1.9, 1, 2), V(-3.6, 0.6, 3), V(-3.4, 3, 4), 1.3, 0.5, c, { n = 8 })
	for _, d in { -0.8, 0.8 } do
		tri(V(-3.4, 2.8, 4), V(-3.4, 3.4, 4.1), V(-3.6 + d * 1.4, 4.5, 4.7), 0.14, f, GLOW)
	end
	Kit.group("Orbit", V(0, 4, 0.8), function()
		for i = 0, 5 do
			local t = i / 6 * math.pi * 2
			ball(math.cos(t) * 4, 2.4 + (i % 3) * 1.1, 0.8 + math.sin(t) * 4, 0.45 + (i % 2) * 0.25, rgb(170, 244, 255), { mat = "Glass", transparency = 0.3, reflect = 0.2 })
		end
	end)
end
function make.lion()
	local c, m, w = rgb(255, 196, 66), rgb(226, 98, 30), rgb(255, 240, 196)
	local a = quad(c, { belly = w, foot = w, w = 3.3, h = 2.9 })
	fluff(0, a.y - 0.1, a.z + 0.95, 2.35, 14, 1.9, dark(m, 0.18))
	fluff(0, a.y - 0.05, a.z + 0.35, 2.05, 14, 1.55, m)
	fluff(0, a.y, a.z - 0.25, 1.8, 14, 1.05, rgb(255, 146, 46))
	round(0, a.y, a.z, 3.4, 3, 2.8, 0.92, c, SKIN)
	pair(function(k)
		oval(k * 1.2, a.top + 0.25, a.z - 0.4, 1.1, 1.1, 0.7, c, SKIN)
		oval(k * 1.2, a.top + 0.22, a.z - 0.7, 0.62, 0.62, 0.3, rgb(255, 150, 110))
	end)
	eyes(a.eye + 0.28, a.front, 0.95, 0.95, rgb(200, 96, 20), { brow = m, cheek = false })
	muzzle(a.eye - 0.58, a.front - 0.2, 1.55, 1.05, w, rgb(140, 62, 48), { d = 0.9 })
	crown(0, a.top + 0.45, a.z, 1.15, GOLD, rgb(255, 66, 96))
	-- 황금 갑옷
	round(0, 2.5, 0.9, 3, 1.7, 1.9, 0.5, GOLD, METAL)
	pair(function(k)
		round(k * 1.5, 2.9, -0.25, 0.8, 1.3, 1.5, 0.36, GOLD, METAL)
		oval(k * 1.92, 2.95, -0.25, 0.24, 0.7, 0.7, rgb(255, 66, 96), GLOW)
		for _, z in { -0.55, 1.75 } do
			round(k * 0.86, 0.95, z, 1.12, 0.5, 1.15, 0.2, GOLD, METAL)
		end
	end)
	tail(V(0, 2.7, 2.4), V(0, 2, 4.6), V(0.4, 5, 4.6), 0.62, 0.42, c, { n = 9 })
	for i = 0, 4 do
		local t = i / 5 * math.pi * 2
		oval(0.4 + math.cos(t) * 0.4, 5.4, 4.6 + math.sin(t) * 0.4, 0.9, 1.4, 0.9, if i % 2 == 0 then m else rgb(255, 146, 46))
	end
	Kit.group("Orbit", V(0, 5, 0), function()
		for i = 0, 3 do
			local t = i / 4 * math.pi * 2
			star(math.cos(t) * 4.3, 4.6 + (i % 2) * 1.4, math.sin(t) * 4.3, 0.5, rgb(255, 232, 120), GLOW)
		end
	end)
end
function make.unicorn()
	local c, p = rgb(255, 246, 254), rgb(196, 150, 255)
	local a = quad(c, { belly = rgb(255, 226, 244), foot = p, w = 3.3 })
	ears(a, "cat", c, rgb(255, 170, 214))
	eyes(a.eye + 0.1, a.front, 0.95, 1.1, rgb(170, 90, 240), { lash = true })
	round(0, a.eye - 0.75, a.front - 0.1, 1.5, 0.8, 0.7, 0.34, rgb(255, 224, 240))
	smile(a.eye - 0.85, a.front - 0.47, 0.42)
	for i = 0, 7 do -- 나선 뿔
		oval(0, a.top + 0.1 + i * 0.36, a.z - 0.75 - i * 0.05, 0.82 - i * 0.09, 0.46, 0.82 - i * 0.09, if i % 2 == 0 then rgb(255, 214, 90) else WHITE, rot(0, 0, 12, GLOW))
	end
	local rainbow = { rgb(255, 104, 134), rgb(255, 176, 84), rgb(255, 236, 110), rgb(118, 232, 150), rgb(104, 190, 255), rgb(186, 128, 255) }
	for i, col in rainbow do
		local z = a.z + 0.1 + i * 0.36
		local s = if i % 2 == 0 then 1 else -1
		curve(V(0, a.top + 0.15 - i * 0.16, z), V(s * 0.9, a.top - 0.2 - i * 0.3, z + 0.7), V(s * 1.5, a.top - 2 - i * 0.12, z + 0.5), 0.85, 0.3, col, { n = 8 })
		local x = (i - 3.5) * 0.2
		curve(V(x * 0.4, 2.7, 2.3), V(x * 2, 3.6, 4), V(x * 3.4, 1, 4.6 + (i % 2) * 0.4), 0.62, 0.26, col, { n = 9 })
	end
	curve(V(0.2, a.top, a.z - 0.6), V(-0.7, a.top + 0.4, a.front - 0.2), V(-1.2, a.eye + 0.6, a.front - 0.15), 0.8, 0.28, rainbow[1], { n = 6 })
	feather(2.9, 0.7, 1.5, c, p, {})
	Kit.group("Orbit", V(0, 4, 0.5), function()
		for i = 0, 5 do
			local t = i / 6 * math.pi * 2
			star(math.cos(t) * 4.5, 2.6 + (i % 3) * 1.3, 0.5 + math.sin(t) * 4.5, 0.42, rainbow[i + 1], GLOW)
		end
	end)
end

-- ── 신화: 거대하고 화려하게 ──
function make.whale()
	local c, w, g = rgb(96, 168, 250), rgb(242, 250, 255), rgb(255, 228, 120)
	round(0, 4, 0.4, 6.2, 4.6, 7.2, 1.95, c, SKIN)
	round(0, 2.6, 0.2, 5.7, 2, 6.7, 0.95, w)
	for i = -3, 3 do
		round(i * 0.72, 2.45, -3.18 + math.abs(i) * 0.05, 0.16, 1.3, 0.2, 0.07, rgb(176, 208, 242))
	end
	eyes(4.35, -3.18, 1.75, 1.25, rgb(30, 90, 210), { lash = true })
	smile(3.55, -3.22, 0.9)
	pair(function(k)
		Kit.group(k < 0 and "WingL" or "WingR", V(k * 2.8, 3, -0.4), function()
			curve(V(k * 2.8, 3, -0.4), V(k * 4.6, 3.4, 0.2), V(k * 6, 1.8, 1.4), 1.8, 0.7, c, { n = 8, name = "Skin", tip = light(c, 0.4) })
		end)
		curve(V(0, 4.8, 5.4), V(k * 1.4, 5.8, 6), V(k * 3, 6.3, 7.2), 1.4, 0.5, c, { n = 7, name = "Skin", tip = light(c, 0.4) })
		for i = 0, 3 do -- 별자리 무늬
			ball(k * (3.02 - i * 0.02), 4.9 - (i % 2) * 0.8, -1 + i * 1.1, 0.26, g, GLOW)
			if i < 3 then
				rod(V(k * 3.06, 4.9 - (i % 2) * 0.8, -1 + i * 1.1), V(k * 3.06, 4.9 - ((i + 1) % 2) * 0.8, 0.1 + i * 1.1), 0.07, g, GLOW)
			end
		end
	end)
	tail(V(0, 4, 3.4), V(0, 4, 5), V(0, 5, 5.8), 3, 1.1, c, { n = 6 })
	for _, q in { { -1.5, 6.2, -0.8, 1.8 }, { 0, 6.6, -0.4, 2.3 }, { 1.5, 6.2, 0, 1.8 }, { -0.8, 6.3, 0.9, 1.9 }, { 0.9, 6.4, 1.2, 2 } } do
		ball(q[1], q[2], q[3], q[4], WHITE)
	end
	-- 구름 위의 작은 성
	round(0, 7.7, 0.2, 1.8, 1.6, 1.8, 0.3, rgb(255, 238, 214))
	pair(function(k)
		round(k * 1.15, 7.9, 0.2, 0.9, 2.2, 0.9, 0.3, rgb(255, 246, 230))
		curve(V(k * 1.15, 8.9, 0.2), V(k * 1.15, 9.5, 0.2), V(k * 1.15, 10.2, 0.2), 1.1, 0.12, rgb(255, 110, 150), { n = 6 })
	end)
	curve(V(0, 8.4, 0.2), V(0, 9.4, 0.2), V(0, 10.6, 0.2), 1.5, 0.14, rgb(120, 100, 240), { n = 7 })
	star(0, 11, 0.2, 0.5, g, GLOW)
	round(0, 7.4, -0.74, 0.6, 0.9, 0.16, 0.07, rgb(150, 92, 70))
	for i = -2, 2 do -- 물줄기
		curve(V(0, 6.4, -2), V(i * 0.5, 8.6, -2.3), V(i * 1.1, 7.6 - math.abs(i) * 0.2, -2.7), 0.42, 0.24, rgb(150, 236, 255), { n = 7, mat = "Neon", name = "Glow" })
	end
	for i = 0, 9 do
		local t = i / 10 * math.pi * 2
		ball(math.cos(t) * 2.9, 0.9 + (i % 2) * 0.3, 0.3 + math.sin(t) * 3.3, 1.9 + (i % 3) * 0.3, WHITE)
	end
	Kit.group("Orbit", V(0, 5, 0.4), function()
		for i = 0, 6 do
			local t = i / 7 * math.pi * 2
			star(math.cos(t) * 6.6, 3.6 + (i % 3) * 1.6, 0.4 + math.sin(t) * 6.6, 0.5, if i % 2 == 0 then g else rgb(170, 220, 255), GLOW)
		end
	end)
end
function make.phoenix()
	local r, o, y = rgb(250, 72, 40), rgb(255, 146, 38), rgb(255, 230, 110)
	pair(function(k)
		capsule(V(k * 0.75, 1.6, 0), V(k * 0.8, 0.6, -0.1), 0.42, GOLD, METAL)
		for i = -1, 1 do
			curve(V(k * 0.8, 0.4, -0.2), V(k * 0.8 + i * 0.3, 0.4, -0.8), V(k * 0.8 + i * 0.5, 0.1, -1.2), 0.34, 0.12, GOLD, { n = 5, mat = "Metal" })
		end
	end)
	round(0, 3, 0.1, 3.2, 3.2, 2.8, 1.2, r, SKIN)
	for row = 0, 3 do
		for i = -1, 1 do
			oval(i * (0.78 - row * 0.05), 3.75 - row * 0.52, -1.22 - (1 - math.abs(i)) * 0.14, 0.92, 0.85, 0.4, mix(y, o, row / 3), { mat = if row == 0 then "Neon" else nil })
		end
	end
	round(0, 5.7, -0.1, 3.6, 2.9, 3.1, 1.1, r, SKIN)
	pair(function(k)
		oval(k * 0.95, 5.6, -1.5, 1.5, 1.6, 0.5, o)
	end)
	eyes(5.75, -1.7, 0.98, 1.05, rgb(255, 170, 20), { brow = y, cheek = false })
	curve(V(0, 5.3, -1.7), V(0, 5.5, -2.65), V(0, 4.65, -2.75), 0.95, 0.18, GOLD, { n = 7, mat = "Metal" })
	for i = -3, 3 do
		curve(V(i * 0.32, 6.9, -0.1), V(i * 0.75, 8.2, 0.3), V(i * 1.25, 9.1 - math.abs(i) * 0.5, 1), 0.75, 0.16, if i % 2 == 0 then o else r, { n = 8, mat = "Neon", name = "Glow", tip = y })
	end
	feather(3.4, 0.5, 2.15, r, y, { count = 8, mat = "Neon" })
	for i = -3, 3 do -- 긴 꼬리깃
		curve(V(i * 0.22, 2.4, 1.3), V(i * 1.1, 1, 4.2), V(i * 1.7, 4 - math.abs(i) * 0.4, 6.2), 0.72, 0.3, if i % 2 == 0 then o else r, { n = 10, mat = "Neon", name = "Glow", tip = y })
		oval(i * 1.7, 4.4 - math.abs(i) * 0.4, 6.3, 0.95, 1.2, 0.36, y, GLOW)
		oval(i * 1.7, 4.4 - math.abs(i) * 0.4, 6.1, 0.42, 0.55, 0.3, rgb(70, 200, 255), GLOW)
	end
	ring(0, 6, 1.6, 3.1, 0.24, y, { mat = "Neon", name = "Glow", n = 26, rot = { 90, 0, 0 } }) -- 태양 후광
	for i = 0, 11 do
		local t = i / 12 * math.pi * 2
		local long = if i % 2 == 0 then 4.7 else 4
		tri(V(math.cos(t - 0.1) * 3.3, 6 + math.sin(t - 0.1) * 3.3, 1.6), V(math.cos(t + 0.1) * 3.3, 6 + math.sin(t + 0.1) * 3.3, 1.6), V(math.cos(t) * long, 6 + math.sin(t) * long, 1.6), 0.16, if i % 2 == 0 then y else o, GLOW)
	end
	gem(0, 3.9, -1.75, 0.6, rgb(70, 220, 255))
end
function make.moon()
	local c, p, g = rgb(232, 226, 255), rgb(132, 112, 236), rgb(255, 236, 150)
	local a = chibi(c, { w = 4, h = 3.3, d = 3.2, belly = false, foot = p, body = p, arm = p })
	pair(function(k)
		round(k * 1, a.top + 1.7, 0.1, 1.15, 4.2, 0.8, 0.38, c, skin(rot(0, 0, -k * 9)))
		round(k * 1, a.top + 1.7, -0.28, 0.66, 3.4, 0.2, 0.1, rgb(150, 130, 246), rot(0, 0, -k * 9))
		ring(k * 1.08, a.top + 2.4, 0.1, 0.68, 0.18, GOLD, { mat = "Metal", n = 12, rot = { 0, 0, -k * 9 } })
		ball(k * 1.65, 1.35, -0.45, 0.85, c, SKIN)
		-- 소매
		oval(k * 1.6, 1.65, -0.35, 1.2, 0.5, 1.2, light(p, 0.4), rot(0, 0, k * 30))
	end)
	round(0, 1.1, 0.05, 3.2, 1.1, 2.7, 0.5, light(p, 0.25))
	round(0, 0.72, 0.05, 3.7, 0.4, 3.1, 0.18, GOLD, METAL)
	round(0, 2.15, 0, 2.8, 0.45, 2.3, 0.2, GOLD, METAL)
	gem(0, 1.75, -1.35, 0.6, g)
	eyes(a.eye, a.front, 1, 1.15, rgb(120, 80, 240), { lash = true })
	oval(0, a.eye - 0.5, a.front - 0.08, 0.32, 0.22, 0.2, rgb(255, 140, 180))
	catMouth(a.eye - 0.8, a.front, 0.3)
	-- 이마의 초승달과 관
	ring(0, a.top - 0.35, 0, 1.75, 0.2, GOLD, { mat = "Metal", n = 20, rot = { 8, 0, 0 } })
	for i = 0, 6 do
		local t = rad(200 + i * 23)
		ball(math.cos(t) * 0.42, a.top - 0.05 + math.sin(t) * 0.42, a.front - 0.18, 0.24 - math.abs(i - 3) * 0.035, g, GLOW)
	end
	-- 등 뒤의 큰 초승달
	for i = 0, 22 do
		local t = rad(-58 + i * 13.4)
		local k = 0.45 + 1.25 * math.sin(i / 22 * math.pi)
		oval(math.cos(t) * -4.6, a.y + 0.3 + math.sin(t) * 4.6 - 0.3, 1.9, k, k, 0.6, mix(g, rgb(255, 200, 90), i / 22), GLOW)
	end
	pair(function(k) -- 날개옷
		curve(V(k * 1.2, 2.5, 0.9), V(k * 4.6, 4.6, 1.6), V(k * 3.6, 0.8, 2.2), 0.95, 0.8, rgb(196, 176, 255), { n = 14, wide = true, tip = rgb(255, 190, 236) })
		curve(V(k * 3.6, 0.8, 2.2), V(k * 3, -0.2, 2), V(k * 4.8, 0.9, 1.5), 0.8, 0.4, rgb(255, 190, 236), { n = 8, wide = true })
	end)
	Kit.group("Orbit", V(0, 4, 0), function()
		for i = 0, 7 do
			local t = i / 8 * math.pi * 2
			local x, y, z = math.cos(t) * 5, 2.6 + (i % 4) * 1.3, math.sin(t) * 5
			if i % 2 == 0 then
				star(x, y, z, 0.5, g, GLOW)
			else
				ball(x, y, z, 0.42, rgb(170, 150, 255), GLOW)
			end
		end
	end)
end

-- ── 비밀: 가장 화려한 둘 ──
function make.titan()
	local s, g, b, y = rgb(236, 232, 244), GOLD, rgb(64, 214, 255), rgb(200, 250, 255)
	pair(function(k)
		round(k * 1.35, 1.1, 0, 2, 2.2, 2.4, 0.55, s, SKIN)
		round(k * 1.35, 0.45, -0.15, 2.3, 0.8, 2.8, 0.3, g, METAL)
		round(k * 1.35, 1.85, -0.1, 2.15, 0.36, 2.5, 0.16, g, METAL)
		-- 어깨와 거대한 팔
		round(k * 3.5, 6.6, 0, 2.6, 2.1, 2.7, 0.75, s, SKIN)
		round(k * 3.6, 7.45, 0, 2.7, 0.5, 2.8, 0.22, g, METAL)
		crystal(V(k * 3.2, 7.5, 0.3), V(k * 3.8, 10.4, 0.8), 0.95, b, GLOW)
		crystal(V(k * 3.9, 7.4, 0.3), V(k * 5.4, 9.4, 0.8), 0.75, b, GLOW)
		crystal(V(k * 2.7, 7.4, 0.6), V(k * 2.7, 9, 1.4), 0.6, y, GLOW)
		ball(k * 4.05, 5.2, -0.1, 1.3, b, GLOW)
		round(k * 4.3, 3.6, -0.35, 2.4, 2.6, 2.5, 0.7, s, SKIN)
		round(k * 4.3, 4.45, -0.35, 2.55, 0.42, 2.65, 0.18, g, METAL)
		oval(k * 4.3, 3.6, -1.62, 1.1, 1.1, 0.3, b, GLOW)
		round(k * 4.3, 1.85, -0.5, 2.1, 1.3, 2.2, 0.5, light(g, 0.1), METAL)
		for i = -1, 1 do
			round(k * 4.3 + i * 0.62, 1.4, -1.45, 0.56, 1, 0.75, 0.24, s)
		end
	end)
	round(0, 3.1, 0, 3.6, 2, 2.6, 0.7, dark(s, 0.12), SKIN)
	round(0, 5.6, 0, 5.4, 3.9, 3.6, 1.15, s, SKIN)
	round(0, 4, 0, 4.2, 0.6, 3.1, 0.26, g, METAL)
	-- 가슴의 심장
	ring(0, 5.6, -1.75, 1.35, 0.34, g, { mat = "Metal", n = 22, rot = { 90, 0, 0 } })
	oval(0, 5.6, -1.75, 2.3, 2.3, 0.6, rgb(36, 50, 110))
	oval(0, 5.6, -1.95, 1.7, 1.7, 0.6, b, GLOW)
	star(0, 5.6, -2.2, 0.75, WHITE, GLOW)
	for i = 0, 7 do
		local t = i / 8 * math.pi * 2
		capsule(V(math.cos(t) * 1.55, 5.6 + math.sin(t) * 1.5, -1.8), V(math.cos(t) * 2.15, 5.6 + math.sin(t) * 1.75, -1.72), 0.15, b, GLOW)
	end
	round(0, 8.6, -0.4, 3.5, 2.9, 3, 0.95, s, SKIN)
	round(0, 9.65, -0.5, 3.7, 0.7, 3.2, 0.3, g, METAL)
	eyes(8.65, -1.9, 0.88, 1.05, b, { glow = true, brow = g, cheek = false })
	round(0, 7.65, -1.8, 1.5, 0.66, 0.5, 0.2, g, METAL)
	pair(function(k)
		curve(V(k * 1.5, 9.4, -0.3), V(k * 3.4, 9.6, 0), V(k * 2.7, 11.9, 0.2), 0.95, 0.2, g, { n = 10, mat = "Metal", tip = rgb(255, 244, 190) })
		round(k * 1.85, 8.5, -0.5, 0.5, 1.7, 1.7, 0.22, g, METAL)
	end)
	crystal(V(0, 9.8, -0.6), V(0, 12.4, -0.3), 0.95, b, GLOW)
	-- 세계나무가 자라는 등
	curve(V(0, 7, 1.4), V(0.4, 9.4, 2.7), V(0, 11.6, 2.4), 1, 0.6, rgb(146, 100, 74), { n = 8 })
	for _, q in { { 0, 12.8, 2.4, 3 }, { -1.6, 12, 2.6, 2.2 }, { 1.6, 12.1, 2.5, 2.3 }, { 0.3, 12.2, 3.6, 2.2 }, { 0.6, 13.6, 2.6, 2 } } do
		ball(q[1], q[2], q[3], q[4], if q[4] > 2.25 then rgb(112, 224, 150) else rgb(150, 244, 170))
	end
	for i = 0, 5 do
		local t = i / 6 * math.pi * 2
		ball(math.cos(t) * 1.7, 12.4 + (i % 2) * 0.9, 2.5 + math.sin(t) * 1.4, 0.45, rgb(255, 180, 230), GLOW)
	end
	Kit.group("Orbit", V(0, 6, 0), function()
		ring(0, 6, 0, 7, 0.2, b, { mat = "Neon", name = "Glow", n = 36 })
		for i = 0, 5 do
			local t = i / 6 * math.pi * 2
			local x, z = math.cos(t) * 7, math.sin(t) * 7
			round(x, 6, z, 1.1, 1.1, 1.1, 0.28, s)
			gem(x, 7.4, z, 0.7, if i % 2 == 0 then b else rgb(255, 214, 90))
		end
	end)
end
function make.emperor()
	local n, p, c, g, w = rgb(54, 40, 128), rgb(196, 92, 255), rgb(86, 226, 255), GOLD, rgb(255, 246, 214)
	pair(function(k)
		round(k * 1.1, 0.75, -0.1, 1.7, 1.5, 2.2, 0.5, n, SKIN)
		round(k * 1.1, 0.4, -0.2, 1.9, 0.7, 2.5, 0.28, g, METAL)
		round(k * 2.6, 4.6, 0, 2.1, 1.6, 2.2, 0.62, n, SKIN)
		for i = 0, 2 do -- 층층이 황금 어깨 갑옷
			round(k * (2.75 + i * 0.28), 5.35 - i * 0.42, 0, 2.1 - i * 0.1, 0.42, 2.4, 0.18, if i % 2 == 0 then g else light(g, 0.35), rot(0, 0, k * -14, METAL))
		end
		curve(V(k * 3, 5.5, 0), V(k * 4.6, 6.1, 0.1), V(k * 4.7, 7.6, 0.4), 0.7, 0.14, g, { n = 8, mat = "Metal", tip = WHITE })
		curve(V(k * 2.8, 4.3, -0.1), V(k * 3.5, 3.4, -0.3), V(k * 3.4, 2.7, -1), 1.15, 1, n, { n = 6, name = "Skin" })
		round(k * 3.4, 2.75, -0.9, 1.3, 0.6, 1.3, 0.26, g, METAL)
		ball(k * 3.4, 2.25, -1.2, 1.15, n, SKIN)
	end)
	round(0, 3.2, 0, 4.1, 3.8, 3, 1.15, n, SKIN)
	-- 은하 무늬 배
	oval(0, 3.3, -1.28, 2.7, 2.7, 0.7, rgb(26, 18, 74))
	for i = 0, 23 do
		local arm, t = i % 2, (i // 2) / 11
		local a = t * 4.4 + arm * math.pi
		ball(math.cos(a) * t * 1.15, 3.3 + math.sin(a) * t * 1.15, -1.58 + t * 0.1, 0.3 - t * 0.14, mix(WHITE, if arm == 0 then p else c, t), GLOW)
	end
	ring(0, 3.3, -1.42, 1.42, 0.26, g, { mat = "Metal", n = 24, rot = { 90, 0, 0 } })
	round(0, 1.55, 0, 3.8, 0.5, 2.8, 0.22, g, METAL)
	round(0, 7.2, -0.2, 4.5, 3.7, 3.7, 1.25, n, SKIN)
	round(0, 6.05, -0.6, 3.4, 1.1, 3.1, 0.5, light(n, 0.14), SKIN)
	eyes(7.15, -2.05, 1.15, 1.35, c, { glow = true, brow = g, cheek = p })
	smile(6.25, -2.16, 0.8, { fang = true })
	for i, q in { { -1.7, 8.2 }, { -1.2, 8.55 }, { 1.55, 8.3 }, { 1.8, 7.9 }, { 0.2, 8.6 } } do
		ball(q[1], q[2], -1.95, 0.12 + (i % 3) * 0.05, WHITE, GLOW)
	end
	pair(function(k) -- 겹뿔
		curve(V(k * 1.7, 8.4, 0), V(k * 4, 8.6, 0.4), V(k * 3.5, 11.6, 0.4), 1.15, 0.2, p, { n = 11, mat = "Neon", name = "Glow", tip = c })
		curve(V(k * 1.95, 7.6, 0.2), V(k * 3.6, 7.2, 0.8), V(k * 4.5, 8.7, 1.1), 0.75, 0.16, p, { n = 8, mat = "Neon", name = "Glow", tip = c })
	end)
	crown(0, 9.05, -0.1, 1.65, g, c, { n = 8 })
	crystal(V(0, 9, -0.1), V(0, 11.9, -0.1), 1.05, c, GLOW)
	-- 여섯 날개
	feather(4.6, 1.3, 2.35, rgb(92, 66, 206), c, { count = 8, mat = "Neon" })
	pair(function(k)
		for i = 0, 5 do
			local t = i / 5
			local ang = 100 + t * 50
			local long = 2.8 + t * 1.5
			local dx, dy = math.sin(rad(ang)) * long / 2, -math.cos(rad(ang)) * long / 2
			oval(k * (1.7 + dx), 5.4 + dy, 1.7 + t * 0.1, 0.85, long, 0.24, mix(p, WHITE, t * 0.6), rot(0, 0, k * ang, GLOW))
			ang = 28 + t * 40
			dx, dy = math.sin(rad(ang)) * long / 2, -math.cos(rad(ang)) * long / 2
			oval(k * (1.5 + dx), 3.2 + dy, 1.7 + t * 0.1, 0.75, long, 0.24, mix(rgb(92, 66, 206), p, t), rot(0, 0, k * ang, GLOW))
		end
	end)
	for i = -3, 3 do -- 별밤 망토
		curve(V(i * 0.55, 5.2, 1.4), V(i * 0.85, 3, 2.7), V(i * 1.15, 0.4, 3.5), 0.95, 1.15, if i % 2 == 0 then rgb(40, 28, 104) else rgb(74, 48, 168), { n = 8 })
		star(i * 0.95, 1.8 + (i % 2) * 1.3, 3.55 - (i % 2) * 0.4, 0.24, w, GLOW)
	end
	-- 행성 지팡이
	capsule(V(3.4, 0.4, -1.75), V(3.4, 7.2, -1.75), 0.34, g, METAL)
	pair(function(k)
		curve(V(3.4, 7, -1.75), V(3.4 + k * 1.4, 7.4, -1.75), V(3.4 + k * 0.9, 9, -1.75), 0.36, 0.12, g, { n = 7, mat = "Metal" })
	end)
	ball(3.4, 8.3, -1.75, 1.3, p, GLOW)
	ring(3.4, 8.3, -1.75, 1.1, 0.14, c, { mat = "Neon", name = "Glow", n = 20, rot = { 24, 0, 18 } })
	Kit.group("Orbit", V(0, 5.5, 0.5), function()
		ring(0, 5.5, 0.5, 7.2, 0.16, p, { mat = "Neon", name = "Glow", n = 36 })
		for i, info in { { rgb(255, 136, 90), 1.3 }, { rgb(110, 220, 255), 0.95 }, { rgb(255, 220, 120), 1.5 }, { rgb(150, 240, 160), 0.85 }, { rgb(255, 130, 200), 1.1 } } do
			local t = i / 5 * math.pi * 2
			local x, z = math.cos(t) * 7.2, 0.5 + math.sin(t) * 7.2
			ball(x, 5.5, z, info[2], info[1])
			oval(x, 5.5 + info[2] * 0.12, z, info[2] * 1.03, info[2] * 0.24, info[2] * 1.03, light(info[1], 0.4))
			if i % 2 == 1 then
				ring(x, 5.5, z, info[2] * 0.92, 0.12, w, { n = 14, rot = { 20, 0, 14 } })
			end
		end
	end)
end

-- ───────────── 전용 큐비 (로벅스) ─────────────
-- 섬 뒤 "왕의 무대"에 서는 거대한 캐릭터. 여기서는 키 15 정도로 만들고 게임에서 2배 넘게 키운다.
local premium = {}
-- 굵기가 변하는 부드러운 줄기 (풍성한 꼬리, 목). width(t), color(t), side(t) = 겉면을 덮을 때 쓰는 함수
local function trunk(a, m, b, n, width, color, o)
	o = table.clone(o or {})
	local flat, long = o.flat or 1, o.long or 1
	o.flat, o.long = nil, nil
	if Kit.lite then
		n = math.max(4, n // 3)
	end
	local previous = a
	local reach = ((m - a).Magnitude + (b - m).Magnitude) / n
	for i = 0, n - 1 do
		local t = i / (n - 1)
		local p = a * (1 - t) ^ 2 + m * (2 * t * (1 - t)) + b * t ^ 2
		local q = (m - a) * (2 * (1 - t)) + (b - m) * (2 * t)
		local w = width(t)
		local yaw, pitch = math.atan2(-q.X, -q.Z), math.atan2(q.Y, math.sqrt(q.X ^ 2 + q.Z ^ 2))
		oval(p.X, p.Y, p.Z, w, w * flat, math.max(w * long, reach * 3.6), color(t), rot(math.deg(pitch), 0, 0, o)).CFrame = CFrame.new(p) * CFrame.Angles(0, yaw, 0) * CFrame.Angles(pitch, 0, 0)
		previous = p
	end
	return previous
end
local function gradient(list)
	return function(t)
		local x = math.clamp(t, 0, 1) * (#list - 1)
		local i = math.min(math.floor(x), #list - 2)
		return mix(list[i + 1], list[i + 2], x - i)
	end
end
-- 벚꽃 한 송이 (정면을 봄)
local function blossom(x, y, z, s, c, o)
	for i = 0, 4 do
		local t = rad(90 + i * 72)
		oval(x + math.cos(t) * s * 0.42, y + math.sin(t) * s * 0.42, z, s * 0.56, s * 0.66, s * 0.2, c, rot(0, 0, 90 + i * 72 + 90, o))
	end
	if not Kit.lite then
		for i = 0, 4 do
			local t = rad(126 + i * 72)
			ball(x + math.cos(t) * s * 0.2, y + math.sin(t) * s * 0.2, z - s * 0.12, s * 0.11, GOLD)
		end
	end
	ball(x, y, z - s * 0.08, s * 0.24, rgb(255, 232, 130))
end
-- 크고 깊은 눈: 여러 겹의 홍채와 반짝임
local function jewelEyes(y, z, gap, s, c1, c2, o)
	o = o or {}
	pair(function(k)
		local x = k * gap
		oval(x, y, z + 0.04, s * 1.2, s * 1.3, 0.3, WHITE)
		oval(x, y, z - 0.03, s * 1.02, s * 1.18, 0.3, INK)
		oval(x, y - s * 0.06, z - 0.09, s * 0.86, s * 0.98, 0.28, c1)
		oval(x, y - s * 0.24, z - 0.13, s * 0.68, s * 0.56, 0.26, c2, GLOW)
		oval(x, y + s * 0.02, z - 0.17, s * 0.4, s * 0.58, 0.24, INK)
		oval(x + s * 0.2, y + s * 0.3, z - 0.22, s * 0.36, s * 0.4, 0.2, WHITE, GLOW)
		oval(x - s * 0.2, y - s * 0.3, z - 0.21, s * 0.18, s * 0.18, 0.18, WHITE, GLOW)
		oval(x + s * 0.24, y - s * 0.12, z - 0.21, s * 0.1, s * 0.1, 0.16, WHITE, GLOW)
		if o.liner then -- 눈꼬리 화장
			curve(V(x - k * s * 0.5, y + s * 0.52, z - 0.1), V(x + k * s * 0.1, y + s * 0.84, z - 0.12), V(x + k * s * 0.92, y + s * 0.62, z + 0.12), s * 0.12, s * 0.17, INK, { n = 9 })
			curve(V(x + k * s * 0.6, y + s * 0.42, z - 0.06), V(x + k * s * 0.95, y + s * 0.44, z), V(x + k * s * 1.24, y + s * 0.94, z + 0.2), s * 0.2, s * 0.05, o.liner, { n = 7 })
		end
	end)
end

function premium.kitsune()
	local w, p, m, d, g = rgb(255, 247, 250), rgb(255, 176, 208), rgb(246, 84, 148), rgb(150, 34, 96), GOLD
	local fire = rgb(255, 150, 214)
	-- 아홉 꼬리: 흰색에서 진분홍으로, 끝은 불꽃
	local tint = gradient({ w, w, rgb(255, 214, 230), p, m })
	local function ninetail(i)
		local a = rad(i * 21)
		local dir = V(math.sin(a), math.cos(a), 0)
		local long = 11.4 - math.abs(i) * 0.55
		local base, mid = V(dir.X * 0.6, 2.4, 2), V(dir.X * long * 0.72, 2.2 + dir.Y * long * 0.28, 4.6)
		local tip = V(dir.X * long * 0.98, 3 + dir.Y * long * 1.04, 3.2 - math.abs(i) * 0.1)
		trunk(base, mid, tip, 22, function(t)
			return 0.75 + 2.15 * math.sin(math.min(1, t * 1.02) ^ 0.85 * math.pi) ^ 0.8 * (1 - t * 0.12)
		end, tint, { name = "Skin", long = 2 })
		-- 털결
		for j = 0, 3 do
			local t = 0.42 + j * 0.13
			local at = base * (1 - t) ^ 2 + mid * (2 * t * (1 - t)) + tip * t ^ 2
			oval(at.X, at.Y, at.Z - 1.18 + j * 0.06, 0.5, 1.7, 0.3, tint(t + 0.24), rot(0, 0, -i * 21 * (0.8 + t * 0.2)))
		end
		curve(tip - dir * 0.7, tip + dir * 0.7 + V(0.3, 0, 0), tip + dir * 2.1, 1.3, 0.12, m, { n = 16, mat = "Neon", name = "Glow", tip = rgb(255, 226, 240) })
		local t = 0.86
		local at = base * (1 - t) ^ 2 + mid * (2 * t * (1 - t)) + tip * t ^ 2
		local q = ((mid - base) * (1 - t) + (tip - mid) * t).Unit
		ring(at.X, at.Y, at.Z, 0.95, 0.24, g, { mat = "Metal", n = 16, rot = { math.deg(math.atan2(q.Z, q.Y)), 0, -math.deg(math.asin(q.X)) } })
	end
	ninetail(0)
	pair(function(k)
		Kit.group(k < 0 and "WingL" or "WingR", V(0, 2.4, 2), function()
			for i = 1, 4 do
				ninetail(k * i)
			end
		end)
	end)
	-- 앉은 몸
	pair(function(k)
		oval(k * 1.75, 1.85, 0.95, 2.5, 3.5, 4, w, SKIN)
		oval(k * 2.25, 2.2, 0.7, 1.7, 2.5, 3, rgb(255, 232, 240))
		round(k * 1.95, 0.5, -0.85, 1.75, 1, 2.5, 0.46, p)
		capsule(V(k * 1.02, 4.6, -1.1), V(k * 0.98, 1.2, -2.05), 1.4, w, SKIN)
		trunk(V(k * 1, 2.6, -1.72), V(k * 0.98, 1.6, -1.98), V(k * 0.98, 0.9, -2.1), 6, function(t)
			return 1.44 + t * 0.12
		end, gradient({ p, m, d }))
		round(k * 0.98, 0.5, -2.45, 1.7, 1, 1.95, 0.46, d)
		for i = -1, 1 do
			oval(k * 0.98 + i * 0.5, 0.42, -3.38, 0.5, 0.62, 0.4, rgb(196, 56, 128))
		end
		ring(k * 1, 2.85, -1.66, 0.86, 0.2, g, { mat = "Metal", n = 14, rot = { -14, 0, 0 } })
		ball(k * 1, 2.72, -2.55, 0.42, m, GLOW)
	end)
	round(0, 4.1, 0.25, 3.9, 5.2, 3.5, 1.5, w, SKIN)
	-- 가슴 털: 겹겹이 흐르는 갈기
	for row = 0, 4 do
		local n = 5 - row
		for i = 0, n - 1 do
			local x = (i - (n - 1) / 2) * 0.74
			oval(x, 5.9 - row * 0.62, -1.55 - (1 - math.abs(x) / 2.4) * 0.42, 1, 1.5, 0.75, if row % 2 == 0 then WHITE else rgb(255, 228, 238), rot(-14, 0, x * 9))
		end
	end
	-- 금줄 목걸이, 종이 장식, 방울
	for i = 0, 25 do
		local t = i / 26 * math.pi * 2
		oval(math.cos(t) * 2.05, 6.5 - math.cos(t * 2) * 0.05 + math.sin(t) * 0.42, -0.05 + math.sin(t) * 1.85, 0.52, 0.86, 0.6, if i % 2 == 0 then rgb(236, 68, 96) else g, rot(0, -math.deg(t), 32))
	end
	pair(function(k)
		for j = 0, 2 do
			box(k * (1.12 + (j % 2) * 0.2), 5.6 - j * 0.42, -1.98 - j * 0.05, 0.42, 0.44, 0.07, WHITE, rot(0, 0, k * 12))
		end
	end)
	ball(0, 5.55, -2.35, 1.15, g, METAL)
	ring(0, 5.55, -2.35, 0.58, 0.12, light(g, 0.4), { mat = "Metal", n = 16 })
	oval(0, 5.2, -2.86, 0.18, 0.5, 0.2, INK)
	-- 비단 띠
	pair(function(k)
		curve(V(k * 1.7, 6.3, 0.9), V(k * 4.6, 7, 0.6), V(k * 4.4, 3.2, -0.4), 1.5, 1.2, m, { n = 26, wide = true, tip = rgb(255, 206, 226) })
		curve(V(k * 4.4, 3.2, -0.4), V(k * 4.3, 1.4, -0.9), V(k * 5.6, 0.9, -1.7), 1.2, 0.5, rgb(255, 206, 226), { n = 14, wide = true })
	end)
	-- 머리
	local y, z = 9.2, -0.75
	round(0, y, z, 5, 4.05, 3.9, 1.4, w, SKIN)
	pair(function(k)
		for i = 0, 3 do -- 볼 털
			oval(k * (2.35 + i * 0.1), y - 0.25 - i * 0.46, z - 0.35 + i * 0.12, 0.75, 1.55 - i * 0.18, 1.35, if i % 2 == 0 then w else rgb(255, 232, 240), rot(0, 0, k * (52 - i * 10)))
		end
		-- 커다란 귀 (세 겹)
		local a1, a2, tip = V(k * 0.75, y + 1.6, z + 0.1), V(k * 2.55, y + 1.05, z + 0.25), V(k * 2.45, y + 5.1, z + 0.3)
		tri(a1, a2, tip, 0.95, w, SKIN)
		tri(a1 + V(k * 0.26, 0.2, -0.5), a2 + V(-k * 0.26, 0.3, -0.5), tip + V(-k * 0.07, -0.75, -0.42), 0.16, m)
		tri(a1 + V(k * 0.5, 0.2, -0.6), a2 + V(-k * 0.55, 0.25, -0.6), tip + V(-k * 0.2, -1.8, -0.5), 0.14, rgb(255, 208, 226))
		-- 둥근 테두리와 진한 귀 끝
		curve(a1, a1:Lerp(tip, 0.5) - V(k * 0.12, 0, 0), tip, 1, 0.5, w, { n = 9, name = "Skin" })
		curve(a2, a2:Lerp(tip, 0.5) + V(k * 0.2, 0, 0), tip, 1, 0.5, w, { n = 9, name = "Skin" })
		trunk(tip - V(k * 0.12, 1.3, -0.1), tip - V(k * 0.03, 0.4, -0.05), tip + V(k * 0.1, 0.75, 0), 10, function(t)
			return 1.12 - t * 0.95
		end, gradient({ m, d }), { long = 1.4 })
		Kit.rod(a2:Lerp(tip, 0.4) + V(k * 0.1, 0, 0), a2:Lerp(tip, 0.47) + V(k * 0.1, 0, 0), 1.06, g, METAL)
		Kit.rod(a2:Lerp(tip, 0.53) + V(k * 0.1, 0, 0), a2:Lerp(tip, 0.56) + V(k * 0.1, 0, 0), 1, g, METAL)
		-- 귀 옆 벚꽃과 늘어진 구슬
		blossom(k * 2.3, y + 1.75, z - 1.45, 1.5, p)
		blossom(k * 1.55, y + 2.15, z - 1.35, 1, rgb(255, 214, 230))
		for i = 0, 4 do
			ball(k * 2.85, y + 0.9 - i * 0.44, z - 1.5, 0.34 - (i % 2) * 0.1, if i % 2 == 0 then g else m, if i % 2 == 0 then METAL else GLOW)
		end
		oval(k * 2.85, y - 1.5, z - 1.5, 0.36, 0.9, 0.36, m)
		oval(k * 1.95, y - 0.95, z - 1.86, 0.85, 0.46, 0.24, rgb(255, 150, 180), rot(0, k * -18, 0))
		-- 뺨 무늬
		for i = 0, 1 do
			oval(k * 2.12, y - 0.42 - i * 0.36, z - 1.9, 0.72, 0.15, 0.16, m, rot(0, k * -24, k * (12 - i * 18)))
		end
		round(k * 0.9, y + 1.12, z - 1.94, 0.72, 0.3, 0.24, 0.12, d, rot(0, 0, k * 16))
	end)
	jewelEyes(y + 0.05, z - 1.93, 1.22, 1.35, rgb(222, 48, 122), rgb(255, 170, 214), { liner = m })
	round(0, y - 0.98, z - 2.25, 1.75, 1.1, 1.15, 0.5, WHITE)
	oval(0, y - 0.62, z - 2.85, 0.62, 0.4, 0.34, d)
	oval(0.1, y - 0.54, z - 3, 0.18, 0.12, 0.12, WHITE)
	catMouth(y - 1.12, z - 2.84, 0.46)
	-- 이마의 꽃 문양과 관
	for i = -1, 1 do
		oval(i * 0.32, y + 1.12 + (1 - math.abs(i)) * 0.16, z - 1.98, 0.24, 0.66, 0.16, m, rot(0, 0, -i * 30, GLOW))
	end
	ring(0, y + 1.75, z - 0.05, 1.95, 0.24, g, { mat = "Metal", reflect = 0.15, n = 26, rot = { 10, 0, 0 } })
	for i = -2, 2 do
		local x = i * 0.62
		curve(V(x, y + 2, z - 1.7 + math.abs(i) * 0.2), V(x * 1.1, y + 2.5, z - 1.8 + math.abs(i) * 0.2), V(x * 1.35, y + 3.35 - math.abs(i) * 0.42, z - 1.6), 0.36, 0.1, g, { n = 6, mat = "Metal" })
		ball(x * 1.35, y + 3.45 - math.abs(i) * 0.42, z - 1.6, 0.34, if i == 0 then m else fire, GLOW)
	end
	gem(0, y + 1.98, z - 2.12, 0.62, m)
	-- 등 뒤의 달 고리
	ring(0, 9.4, 1.7, 4.6, 0.26, g, { mat = "Metal", n = 40, rot = { 90, 0, 0 } })
	ring(0, 9.4, 1.8, 4.15, 0.16, fire, { mat = "Neon", name = "Glow", n = 36, rot = { 90, 0, 0 } })
	for i = 0, 7 do
		local t = i / 8 * math.pi * 2 + 0.39
		blossom(math.cos(t) * 4.6, 9.4 + math.sin(t) * 4.6, 1.5, 1.05, if i % 2 == 0 then p else rgb(255, 222, 236))
	end
	-- 도는 여우불과 꽃잎
	Kit.group("Orbit", V(0, 5, 0), function()
		for i = 0, 5 do
			local t = i / 6 * math.pi * 2
			local x, yy, zz = math.cos(t) * 7.6, 2.6 + (i % 3) * 2.2, math.sin(t) * 7.6
			flame(x, yy, zz, 0.95, if i % 2 == 0 then m else rgb(170, 120, 255), WHITE)
			ball(x, yy, zz, 0.95, if i % 2 == 0 then fire else rgb(206, 170, 255), GLOW)
		end
		for i = 0, 17 do
			local t = i * 2.4
			oval(math.cos(t) * (5.8 + i % 4 * 0.7), 1 + i * 0.62, math.sin(t) * (5.8 + i % 4 * 0.7), 0.52, 0.12, 0.36, if i % 2 == 0 then p else rgb(255, 222, 236), rot(i * 40, i * 70, 20))
		end
	end)
end

function premium.mecha()
	local w, b, n, g, c, r = rgb(246, 243, 255), rgb(112, 72, 232), rgb(44, 40, 78), GOLD, rgb(96, 244, 236), rgb(255, 120, 196)
	local steel = { mat = "Metal", reflect = 0.08 }
	pair(function(k)
		-- 발과 다리
		round(k * 1.75, 0.6, -0.3, 2.5, 1.2, 3.7, 0.4, b, SKIN)
		round(k * 1.75, 0.5, -1.95, 2.2, 0.95, 1, 0.34, g, METAL)
		round(k * 1.75, 1.22, 0.2, 2, 0.6, 2.4, 0.24, w)
		box(k * 1.75, 0.28, -0.3, 2.56, 0.16, 3.2, c, GLOW)
		round(k * 1.75, 2.9, 0.1, 2.05, 3, 2.3, 0.55, w, SKIN)
		round(k * 1.75, 2.8, -1.05, 1.35, 2.5, 0.5, 0.2, b, SKIN)
		round(k * 1.75, 2.6, -1.34, 0.4, 1.7, 0.14, 0.06, c, GLOW)
		round(k * 2.85, 2.8, 0.3, 0.42, 2.1, 1.5, 0.18, b, SKIN)
		round(k * 1.75, 4.55, -0.15, 1.7, 1.15, 2.1, 0.42, n, steel)
		round(k * 1.75, 4.65, -1.12, 1.45, 1.3, 0.62, 0.28, g, METAL)
		oval(k * 1.75, 4.65, -1.44, 0.62, 0.62, 0.24, c, GLOW)
		round(k * 1.5, 5.6, 0, 1.75, 1.6, 1.9, 0.5, w, SKIN)
		for i = 0, 1 do -- 종아리 분사구
			Kit.raw(CFrame.new(k * 1.75 + (i - 0.5) * 0.9, 2, 1.4) * Kit.UP, V(0.9, 0.7, 0.7), n, { shape = "Cylinder" })
			ball(k * 1.75 + (i - 0.5) * 0.9, 1.5, 1.4, 0.55, c, GLOW)
		end
		-- 치마 갑옷
		round(k * 1.15, 6.25, -1.4, 1.75, 1.9, 0.5, 0.2, b, skin(rot(16, 0, k * 6)))
		round(k * 1.15, 5.6, -1.75, 1.4, 0.3, 0.3, 0.12, g, rot(16, 0, k * 6, METAL))
		round(k * 2.55, 6.3, 0, 0.55, 2.2, 2.2, 0.22, w, skin(rot(0, 0, k * 14)))
		round(k * 2.95, 5.85, 0, 0.2, 0.9, 1.3, 0.09, c, rot(0, 0, k * 14, GLOW))
	end)
	-- 허리와 가슴
	round(0, 6.5, 0, 2.9, 1.3, 2.2, 0.5, n, steel)
	for i = 0, 2 do
		round(0, 6.9 + i * 0.36, 0, 2.5 + i * 0.14, 0.26, 2.1, 0.12, if i % 2 == 0 then rgb(70, 78, 126) else n, steel)
	end
	round(0, 6.25, -1.3, 0.95, 1.5, 0.5, 0.2, g, METAL)
	round(0, 9.1, 0, 5.4, 3, 3.5, 0.85, w, SKIN)
	round(0, 8.05, -0.1, 4, 1.1, 3.2, 0.45, n, steel)
	pair(function(k)
		round(k * 1.6, 9.5, -1.72, 1.85, 1.5, 0.62, 0.28, b, skin(rot(0, k * -10, k * -9)))
		for i = 0, 2 do -- 냉각구
			round(k * 1.72, 9.92 - i * 0.36, -2.08, 1.05, 0.18, 0.14, 0.07, g, rot(0, k * -10, k * -9, METAL))
		end
		round(k * 1.1, 8, -1.72, 0.7, 0.75, 0.4, 0.16, r, rot(0, 0, k * 18))
		capsule(V(k * 0.6, 10.65, -1.1), V(k * 2.2, 10.75, -0.9), 0.42, g, METAL)
	end)
	-- 심장: 번개 원자로
	Kit.raw(CFrame.new(0, 8.95, -1.8) * CFrame.Angles(0, math.pi / 2, 0), V(0.6, 2.05, 2.05), n, { shape = "Cylinder" })
	ring(0, 8.95, -2.1, 1.02, 0.28, g, { mat = "Metal", n = 24, rot = { 90, 0, 0 } })
	oval(0, 8.95, -2.05, 1.6, 1.6, 0.5, c, GLOW)
	local function bolt(x, y, z, s, color)
		tri(V(x + 0.32 * s, y + s, z), V(x - 0.52 * s, y - 0.12 * s, z), V(x + 0.14 * s, y + 0.06 * s, z), 0.14, color, GLOW)
		tri(V(x - 0.32 * s, y - s, z), V(x + 0.52 * s, y + 0.12 * s, z), V(x - 0.14 * s, y - 0.06 * s, z), 0.14, color, GLOW)
	end
	bolt(0, 8.95, -2.4, 0.66, WHITE)
	-- 어깨와 팔
	pair(function(k)
		ball(k * 3.15, 9.5, 0, 1.6, n, steel)
		round(k * 4.4, 9.75, 0, 2.9, 2.7, 3.3, 0.8, w, SKIN)
		round(k * 4.55, 10.95, 0, 3, 0.75, 3.5, 0.32, b, skin(rot(0, 0, k * -9)))
		round(k * 4.7, 11.4, 0, 2.3, 0.4, 2.7, 0.18, g, rot(0, 0, k * -9, METAL))
		round(k * 4.4, 8.6, 0, 3, 0.42, 3.4, 0.2, g, METAL)
		round(k * 5.9, 9.7, 0, 0.3, 1.5, 2.1, 0.14, b, SKIN)
		oval(k * 4.4, 9.75, -1.66, 1.5, 1.5, 0.3, n)
		bolt(k * 4.4, 9.75, -1.88, 0.62, rgb(255, 236, 110))
		curve(V(k * 5.4, 11, 0), V(k * 6.6, 11.6, 0.1), V(k * 6.9, 13.2, 0.3), 0.7, 0.12, g, { n = 8, mat = "Metal", tip = WHITE })
		capsule(V(k * 4.5, 8.5, 0), V(k * 4.75, 7.1, -0.2), 1.15, n, steel)
		ball(k * 4.8, 6.95, -0.2, 1.35, g, METAL)
		-- 팔뚝과 주먹
		round(k * 4.95, 5.35, -0.55, 2.25, 2.7, 2.4, 0.6, w, SKIN)
		round(k * 5.95, 5.4, -0.55, 0.5, 2.2, 1.7, 0.2, b, SKIN)
		round(k * 6.22, 5.4, -0.55, 0.14, 1.4, 0.4, 0.06, c, GLOW)
		round(k * 4.95, 4.05, -0.6, 2.4, 0.4, 2.55, 0.18, g, METAL)
		round(k * 4.95, 3.25, -0.7, 1.6, 1.35, 1.6, 0.45, n, steel)
		for i = -1, 1 do
			round(k * 4.95 + i * 0.52, 3.05, -1.55, 0.46, 0.9, 0.62, 0.2, rgb(74, 84, 140), steel)
		end
	end)
	-- 머리: 큰 바이저와 뿔 장식
	round(0, 11.05, -0.1, 1.9, 0.8, 1.7, 0.3, n, steel)
	round(0, 12.75, -0.35, 3.9, 3.05, 3.4, 0.95, w, SKIN)
	round(0, 13.85, -0.3, 3.2, 1.3, 3, 0.6, b, SKIN)
	round(0, 12.5, -1.72, 3.45, 2.1, 0.7, 0.34, INK)
	-- 화면 얼굴: 빛나는 눈과 웃는 입
	eyes(12.72, -2.06, 0.86, 1.2, c, { glow = true, cheek = false })
	for i = -4, 4 do
		local t = i / 4
		ball(t * 0.42, 11.85 + t * t * 0.2, -2.1, 0.15, c, GLOW)
	end
	pair(function(k)
		oval(k * 1.35, 12.05, -2.06, 0.44, 0.24, 0.12, r, GLOW)
		-- 귀: 안테나 덮개와 솟은 번개
		Kit.raw(CFrame.new(k * 2.1, 12.7, -0.4), V(0.75, 2, 2), b, { shape = "Cylinder", name = "Skin" })
		Kit.raw(CFrame.new(k * 2.45, 12.7, -0.4), V(0.3, 1.3, 1.3), g, { shape = "Cylinder", mat = "Metal" })
		oval(k * 2.6, 12.7, -0.4, 0.24, 0.85, 0.85, c, GLOW)
		local ex, ey, ez = k * 2.35, 13.6, -0.35
		tri(V(ex - k * 0.6, ey - 0.4, ez), V(ex + k * 0.75, ey - 0.2, ez), V(ex + k * 0.35, ey + 1.7, ez), 0.5, g, METAL)
		tri(V(ex - k * 0.1, ey + 1, ez), V(ex + k * 1.25, ey + 1.25, ez), V(ex + k * 0.95, ey + 3.8, ez), 0.42, g, METAL)
		tri(V(ex, ey + 1.2, ez - 0.24), V(ex + k * 0.95, ey + 1.4, ez - 0.24), V(ex + k * 0.85, ey + 3, ez - 0.2), 0.1, rgb(255, 244, 150), GLOW)
		round(k * 1.3, 11.4, -1.35, 1.2, 0.75, 1, 0.3, w, skin(rot(0, k * -20, k * 10)))
	end)
	-- 머리 위 볏과 이마 보석
	for i = 0, 3 do
		round(0, 14.35 + math.sin((i + 1) * 0.75) * 0.35, -1.5 + i * 0.85, 0.7, 0.9, 0.7, 0.28, if i % 2 == 0 then g else c, if i % 2 == 0 then METAL else GLOW)
	end
	round(0, 13.75, -1.9, 1.5, 0.62, 0.5, 0.24, g, METAL)
	oval(0, 13.75, -2.2, 0.62, 0.62, 0.3, r, GLOW)
	-- 등: 분사 장치, 어깨 대포, 빛의 날개
	round(0, 9.3, 2.1, 3.4, 3, 1.4, 0.5, n, steel)
	pair(function(k)
		Kit.raw(CFrame.new(k * 1.05, 8.2, 2.7) * Kit.UP, V(2.6, 1.5, 1.5), b, { shape = "Cylinder", name = "Skin" })
		Kit.raw(CFrame.new(k * 1.05, 6.8, 2.7) * Kit.UP, V(0.5, 1.8, 1.8), g, { shape = "Cylinder", mat = "Metal" })
		flame(k * 1.05, 6.6, 2.7, 0.01, c, WHITE)
		curve(V(k * 1.05, 6.7, 2.7), V(k * 1.1, 5.4, 2.8), V(k * 1.05, 3.6, 3), 1.35, 0.15, c, { n = 9, mat = "Neon", name = "Glow", tip = WHITE })
		capsule(V(k * 2.4, 11.6, 1.9), V(k * 2.5, 12.6, -0.6), 0.95, n, steel)
		Kit.rod(V(k * 2.5, 12.6, -0.6), V(k * 2.55, 13, -2.6), 0.75, b, SKIN)
		Kit.rod(V(k * 2.55, 13, -2.6), V(k * 2.56, 13.05, -2.9), 1, g, METAL)
		ball(k * 2.56, 13.05, -2.95, 0.62, c, GLOW)
		Kit.group(k < 0 and "WingL" or "WingR", V(k * 1.4, 10, 2.6), function()
			capsule(V(k * 1.4, 10, 2.6), V(k * 3.4, 11.4, 3), 0.8, n, steel)
			for i = 0, 4 do
				local a = rad(66 - i * 27)
				local dir = V(k * math.cos(a), math.sin(a), 0.12)
				local cross = V(-k * math.sin(a), math.cos(a), 0)
				local long = 8.6 - i * 0.85
				local root = V(k * (2.9 + i * 0.12), 11.2 - i * 0.45, 3 + i * 0.14)
				local far = root + dir * long
				local mid = root + dir * long * 0.3
				tri(root - cross * 0.3, mid + cross * 0.85, far, 0.3, w, SKIN)
				tri(root - cross * 0.3, mid - cross * 0.75, far, 0.3, b, SKIN)
				tri(mid - cross * 0.75, mid + cross * 0.85, far, 0.34, w, SKIN)
				-- 빛나는 칼날 가장자리
				Kit.rod(mid + cross * 0.95, far + dir * 0.35, 0.26, c, GLOW)
				Kit.rod(root + dir * 1.2 - V(0, 0, 0.26), root + dir * long * 0.62 - V(0, 0, 0.24), 0.2, c, GLOW)
				ball(mid.X, mid.Y, mid.Z - 0.25, 0.62, g, METAL)
			end
		end)
	end)
	-- 번개 대검
	local sx, sz = 5, -1.7
	capsule(V(sx, 1.7, sz), V(sx, 4.6, sz), 0.5, n, steel)
	for i = 0, 3 do
		ring(sx, 2.3 + i * 0.45, sz, 0.28, 0.12, g, { mat = "Metal", n = 8 })
	end
	ball(sx, 1.4, sz, 0.95, g, METAL)
	round(sx, 5, sz, 3.4, 0.8, 1, 0.32, g, METAL)
	pair(function(k)
		curve(V(sx + k * 1.5, 5, sz), V(sx + k * 2.3, 5.2, sz), V(sx + k * 2.2, 6.3, sz), 0.72, 0.16, g, { n = 7, mat = "Metal" })
	end)
	gem(sx, 5, sz - 0.6, 0.85, c)
	box(sx, 10, sz, 1.5, 9.4, 0.34, w, SKIN)
	box(sx, 10, sz, 0.62, 9.2, 0.5, b, SKIN)
	pair(function(k)
		Kit.rod(V(sx + k * 0.82, 5.5, sz), V(sx + k * 0.82, 14.7, sz), 0.3, c, GLOW)
		Kit.rod(V(sx + k * 0.82, 14.7, sz), V(sx, 16.7, sz), 0.3, c, GLOW)
	end)
	tri(V(sx - 0.8, 14.65, sz), V(sx + 0.8, 14.65, sz), V(sx, 16.6, sz), 0.34, w, SKIN)
	for i = 0, 3 do
		bolt(sx, 6.9 + i * 2.1, sz - 0.34, 0.7, rgb(255, 240, 130))
	end
	-- 방패
	local hx, hz = -5.2, -2.3
	round(hx, 5.2, hz, 3.3, 4.4, 0.6, 0.28, w, SKIN)
	tri(V(hx - 1.65, 3.2, hz), V(hx + 1.65, 3.2, hz), V(hx, 0.9, hz), 0.6, w, SKIN)
	round(hx, 5.3, hz - 0.3, 2.5, 3.5, 0.3, 0.14, b, SKIN)
	tri(V(hx - 1.2, 3.6, hz - 0.3), V(hx + 1.2, 3.6, hz - 0.3), V(hx, 1.9, hz - 0.3), 0.3, b, SKIN)
	round(hx, 7.35, hz - 0.1, 3.5, 0.5, 0.85, 0.22, g, METAL)
	pair(function(k)
		capsule(V(hx + k * 1.65, 7.2, hz - 0.1), V(hx + k * 1.65, 3.2, hz - 0.1), 0.42, g, METAL)
		capsule(V(hx + k * 1.65, 3.2, hz - 0.1), V(hx, 0.85, hz - 0.1), 0.42, g, METAL)
	end)
	bolt(hx, 5.1, hz - 0.56, 1.35, rgb(255, 236, 110))
	-- 도는 번개 고리와 작은 드론
	Kit.group("Orbit", V(0, 7.6, 0), function()
		ring(0, 7.6, 0, 8.6, 0.16, c, { mat = "Neon", name = "Glow", n = 44 })
		for i = 0, 5 do
			local t = i / 6 * math.pi * 2
			local x, z = math.cos(t) * 8.6, math.sin(t) * 8.6
			if i % 2 == 0 then
				round(x, 7.6, z, 1.1, 0.9, 1.1, 0.3, w, SKIN)
				oval(x, 7.6, z, 1.3, 0.3, 1.3, b)
				ball(x, 8.25, z, 0.45, c, GLOW)
			else
				bolt(x, 7.6, z, 1.1, rgb(255, 236, 110))
			end
		end
	end)
end

function premium.aurora()
	local n, n2, g = rgb(34, 40, 84), rgb(58, 66, 128), GOLD
	local mint, sky, violet, pink = rgb(96, 255, 206), rgb(84, 206, 255), rgb(164, 112, 255), rgb(255, 128, 214)
	local aurora = gradient({ mint, sky, violet, pink })
	-- 앞으로 감기는 꼬리
	trunk(V(0, 2.6, 2), V(7.8, 0.6, 5.6), V(6.9, 0.95, -1.6), 22, function(t)
		return 2.9 - t * 1.9
	end, gradient({ n, n, n2 }), { name = "Skin" })
	for i = 0, 10 do
		local t = 0.1 + i * 0.085
		local p = V(0, 2.6, 2) * (1 - t) ^ 2 + V(7.8, 0.6, 5.6) * (2 * t * (1 - t)) + V(6.9, 0.95, -1.6) * t ^ 2
		local r = (2.9 - t * 1.9) / 2
		crystal(p + V(0, r * 0.7, 0), p + V(0.2, r + 1.5 - t * 0.6, 0.25), 0.62 - t * 0.2, aurora(t), GLOW)
	end
	for i, q in { { 0, 0 }, { -0.9, -0.7 }, { 0.9, -0.7 }, { -0.5, 0.6 }, { 0.6, 0.5 } } do
		crystal(V(6.8 + q[1] * 0.3, 1 + q[2] * 0.2, -1.9), V(6.6 + q[1], 1.4 + q[2] * 0.9, -4.4 + math.abs(q[1]) * 0.7), 0.72, aurora(i / 5), GLOW)
	end
	-- 뒷다리
	pair(function(k)
		oval(k * 2.35, 2.7, 0.35, 2.9, 4, 3.9, n, SKIN)
		oval(k * 3.3, 3, 0.1, 1.3, 2.5, 2.7, n2)
		round(k * 2.5, 0.65, -1.1, 2.4, 1.3, 3.1, 0.55, n, SKIN)
		round(k * 2.5, 1.4, -0.6, 2.5, 0.42, 2.3, 0.2, g, METAL)
		for i = -1, 1 do
			curve(V(k * 2.5 + i * 0.75, 0.75, -2.5), V(k * 2.5 + i * 0.8, 0.8, -3.1), V(k * 2.5 + i * 0.8, 0.12, -3.6), 0.62, 0.12, g, { n = 6, mat = "Metal", tip = WHITE })
		end
		for row = 0, 2 do -- 허벅지 비늘
			for i = 0, 2 - row do
				oval(k * 3.86, 3.7 - row * 0.62, -0.7 + i * 0.72 + row * 0.36, 0.3, 0.72, 0.66, aurora(0.2 + row * 0.25), GLOW)
			end
		end
	end)
	-- 몸통과 빛나는 배 비늘
	round(0, 5.2, 0.2, 4.9, 6.2, 4.1, 1.7, n, SKIN)
	for i = 0, 7 do
		local t = i / 7
		local wide = 2.1 + 1.25 * math.sin(math.pi * (0.2 + t * 0.62))
		round(0, 2.5 + i * 0.72, -1.72 - 0.3 * math.sin(math.pi * (0.15 + t * 0.7)), wide, 0.62, 0.75, 0.28, mix(aurora(t), WHITE, 0.42))
	end
	-- 황금 가슴 갑옷
	pair(function(k)
		capsule(V(0, 7, -2.35), V(k * 2.3, 8.1, -1.25), 0.62, g, METAL)
		capsule(V(0, 6.6, -2.4), V(k * 2.45, 7.3, -1.3), 0.34, light(g, 0.4), METAL)
		for i = 0, 2 do
			round(k * (2.75 + i * 0.34), 8.45 - i * 0.55, 0.05, 2.1, 0.55, 2.7 - i * 0.1, 0.25, if i == 1 then n2 else g, rot(0, 0, k * -20, if i == 1 then SKIN else METAL))
		end
		curve(V(k * 3.3, 8.6, 0), V(k * 4.6, 9, 0.1), V(k * 5, 10.7, 0.3), 0.85, 0.14, g, { n = 9, mat = "Metal", tip = WHITE })
		curve(V(k * 3.5, 8, 0.7), V(k * 4.7, 8.2, 0.9), V(k * 5.4, 9.3, 1.2), 0.65, 0.12, aurora(0.3), { n = 8, mat = "Neon", name = "Glow", tip = pink })
	end)
	ring(0, 6.95, -2.62, 0.95, 0.26, g, { mat = "Metal", n = 20, rot = { 90, 0, 0 } })
	gem(0, 6.95, -2.8, 1.25, mint)
	-- 팔: 왼손은 허리, 오른손은 여의주
	capsule(V(-2.9, 7.4, -0.3), V(-4.4, 5.6, -0.9), 1.35, n, SKIN)
	capsule(V(-4.4, 5.6, -0.9), V(-3.7, 4.2, -2.1), 1.15, n2, SKIN)
	round(-3.95, 4.75, -1.65, 1.5, 0.7, 1.5, 0.3, g, rot(30, 20, 0, METAL))
	capsule(V(2.9, 7.4, -0.3), V(4.5, 6, -1.4), 1.35, n, SKIN)
	capsule(V(4.5, 6, -1.4), V(4.4, 7.1, -3.1), 1.15, n2, SKIN)
	round(4.45, 6.6, -2.3, 1.5, 0.7, 1.5, 0.3, g, rot(-50, 0, 0, METAL))
	for _, h in { V(-3.55, 3.9, -2.35), V(4.4, 7.35, -3.4) } do
		ball(h.X, h.Y, h.Z, 1.4, n, SKIN)
		for i = -1, 1 do
			local up = if h.X > 0 then 1 else -1
			curve(h + V(i * 0.45, up * 0.35, -0.4), h + V(i * 0.75, up * 0.8, -0.8), h + V(i * 0.6, up * 1.35, -0.5), 0.42, 0.1, g, { n = 6, mat = "Metal", tip = WHITE })
		end
	end
	ball(4.4, 9.35, -3.4, 2.1, sky, GLOW)
	ball(4.4, 9.35, -3.4, 2.5, rgb(190, 255, 240), { mat = "Glass", transparency = 0.55 })
	ring(4.4, 9.35, -3.4, 1.7, 0.14, g, { mat = "Metal", n = 22, rot = { 24, 0, 16 } })
	ring(4.4, 9.35, -3.4, 1.95, 0.1, pink, { mat = "Neon", name = "Glow", n = 22, rot = { -40, 0, 30 } })
	-- 목과 갈기
	trunk(V(0, 7.6, 0.2), V(0, 9.4, 0.5), V(0, 11.4, -0.6), 8, function(t)
		return 3.3 - t * 0.5
	end, gradient({ n, n2, n }), { name = "Skin" })
	for i = 0, 3 do
		round(0, 8.5 + i * 0.6, -1.5 - i * 0.12, 1.75 - i * 0.08, 0.52, 0.6, 0.24, mix(aurora(0.9 - i * 0.08), WHITE, 0.4))
	end
	for i = 0, 6 do -- 등지느러미
		local t = i / 6
		crystal(V(0, 12.2 - t * 8.4, 1.1 + math.sin(t * math.pi) * 1), V(0, 14 - t * 8.9, 2.9 + math.sin(t * math.pi) * 0.9), 0.9 - math.abs(t - 0.4) * 0.4, aurora(1 - t), GLOW)
	end
	-- 머리
	local y, z = 12.6, -1.2
	round(0, y, z, 4.7, 3.5, 3.9, 1.2, n, SKIN)
	round(0, y - 0.95, z - 2.35, 3.5, 1.75, 2.3, 0.72, n2, SKIN)
	round(0, y - 1.85, z - 2, 3, 0.8, 2.3, 0.34, n, SKIN)
	round(0, y - 1.5, z - 2.3, 3.15, 0.2, 2.3, 0.09, rgb(255, 128, 160))
	round(0, y - 0.22, z - 2.6, 1.1, 0.42, 1.9, 0.18, g, METAL)
	pair(function(k)
		oval(k * 0.72, y - 0.5, z - 3.42, 0.42, 0.3, 0.3, INK)
		for i = 0, 2 do
			curve(V(k * (1.42 - i * 0.08), y - 1.5, z - 3.2 + i * 0.7), V(k * 1.45, y - 1.8, z - 3.25 + i * 0.7), V(k * 1.4, y - 2.2 + i * 0.14, z - 3.2 + i * 0.7), 0.36, 0.08, WHITE, { n = 5 })
		end
		-- 수염
		curve(V(k * 1.5, y - 0.75, z - 3), V(k * 3.9, y - 0.2, z - 3.9), V(k * 4.4, y - 2.8, z - 3), 0.36, 0.09, mint, { n = 13, mat = "Neon", name = "Glow", tip = violet })
		round(k * 1.38, y + 1.05, z - 1.98, 1.95, 0.5, 0.55, 0.2, g, rot(0, k * -8, k * 19, METAL))
		-- 큰 뿔 세 쌍
		curve(V(k * 1.3, y + 1.4, z + 0.3), V(k * 3.7, y + 2.6, z + 1.2), V(k * 2.9, y + 6.1, z + 1.4), 1.15, 0.18, g, { n = 14, mat = "Metal", tip = rgb(255, 246, 206) })
		for i = 0, 3 do
			local t = 0.18 + i * 0.16
			local p = V(k * 1.3, y + 1.4, z + 0.3) * (1 - t) ^ 2 + V(k * 3.7, y + 2.6, z + 1.2) * (2 * t * (1 - t)) + V(k * 2.9, y + 6.1, z + 1.4) * t ^ 2
			ring(p.X, p.Y, p.Z, 0.56 - i * 0.07, 0.15, aurora(i / 3), { mat = "Neon", name = "Glow", n = 10, rot = { 0, 0, k * (-55 + i * 18) } })
		end
		curve(V(k * 2.05, y + 0.7, z + 0.7), V(k * 4.2, y + 1, z + 1.7), V(k * 4.9, y + 3.3, z + 2.2), 0.85, 0.14, aurora(0.35), { n = 11, mat = "Neon", name = "Glow", tip = pink })
		curve(V(k * 2.2, y - 0.3, z + 0.8), V(k * 3.7, y - 0.7, z + 1.8), V(k * 4.9, y + 0.7, z + 2.4), 0.62, 0.12, aurora(0.1), { n = 9, mat = "Neon", name = "Glow", tip = violet })
		for i = 0, 2 do -- 볼 지느러미
			tri(V(k * 2.2, y + 0.4 - i * 0.5, z - 0.4), V(k * 2.2, y - 0.4 - i * 0.5, z - 0.2), V(k * (3.9 - i * 0.3), y - 0.35 - i * 0.8, z + 0.7), 0.16, aurora(0.45 + i * 0.25), GLOW)
		end
	end)
	jewelEyes(y + 0.38, z - 2, 1.32, 1.3, rgb(30, 150, 190), mint)
	crown(0, y + 1.95, z - 0.3, 1.5, g, pink, { n = 8 })
	crystal(V(0, y + 1.9, z - 0.3), V(0, y + 5, z - 0.1), 1.05, sky, GLOW)
	gem(0, y + 1.35, z - 2.2, 0.72, pink)
	-- 오로라 날개 두 쌍: 뼈대 사이를 색 띠로 채운다.
	local function wing(k, root, size, turn, shift)
		local function at(a, r, back)
			a = rad(a + turn)
			return root + V(k * math.cos(a) * r * size, math.sin(a) * r * size, back)
		end
		local elbow = at(72, 0.42, 0.7)
		local fingers = { at(66, 1.18, 1.2), at(42, 1.22, 1.35), at(18, 1.14, 1.4), at(-8, 0.96, 1.3), at(-38, 0.7, 1) }
		capsule(root, elbow, 0.1 * size, n, SKIN)
		oval(elbow.X, elbow.Y, elbow.Z, 0.13 * size, 0.13 * size, 0.13 * size, g, METAL)
		for i, tip in fingers do
			curve(elbow, (elbow + tip) / 2 + V(0, 0.07 * size, -0.05), tip, 0.075 * size, 0.022 * size, n2, { n = 9, name = "Skin" })
			ball(tip.X, tip.Y, tip.Z, 0.05 * size, g, METAL)
			local other = fingers[i + 1]
			if other then
				local bands = if Kit.lite then 1 else 4
				for b = 1, bands do
					local r0, r1 = (b - 1) / bands, b / bands
					local dip = if b == bands then 0.86 else 1
					local a0, a1 = elbow:Lerp(tip, r0), elbow:Lerp(tip, r1)
					local b0, b1 = elbow:Lerp(other, r0), elbow:Lerp(other, r1)
					local middle = (a1 + b1) / 2
					middle = elbow:Lerp(middle, dip)
					local color = aurora(math.clamp(shift + r1 * 0.62 + i * 0.06, 0, 1))
					local o = { mat = "Neon", name = "Glow", transparency = 0.12 }
					if b > 1 then
						tri(a0, b0, middle, 0.1, mix(color, n, 0.16), o)
						tri(b0, b1, middle, 0.1, color, o)
						tri(a0, a1, middle, 0.1, color, o)
					else
						tri(elbow, a1, middle, 0.1, mix(color, n, 0.3), o)
						tri(elbow, b1, middle, 0.1, mix(color, n, 0.3), o)
					end
				end
			end
		end
		curve(elbow, elbow + V(0, 0.09 * size, -0.2), elbow + V(k * 0.02 * size, 0.18 * size, -0.1), 0.08 * size, 0.02 * size, g, { n = 6, mat = "Metal", tip = WHITE })
		for j = 0, 5 do -- 별가루
			local p = elbow:Lerp(fingers[j % 4 + 1], 0.45 + (j % 3) * 0.17)
			star(p.X + k * 0.3, p.Y - 0.45, p.Z - 0.22, 0.24, WHITE, GLOW)
		end
	end
	pair(function(k)
		Kit.group(k < 0 and "WingL" or "WingR", V(k * 1.3, 8, 1.9), function()
			wing(k, V(k * 1.3, 8.2, 1.9), 10.4, 0, 0)
			wing(k, V(k * 1.3, 6.2, 2.2), 6.6, -28, 0.36)
		end)
	end)
	-- 도는 행성과 별
	Kit.group("Orbit", V(0, 7, 0.4), function()
		ring(0, 7, 0.4, 9, 0.14, mint, { mat = "Neon", name = "Glow", n = 46 })
		for i = 0, 6 do
			local t = i / 7 * math.pi * 2
			local x, zz = math.cos(t) * 9, 0.4 + math.sin(t) * 9
			ball(x, 7, zz, 1.25, aurora(i / 6), GLOW)
			ball(x, 7, zz, 1.6, WHITE, { mat = "Glass", transparency = 0.6 })
			star(x, 7, zz - 0.85, 0.34, WHITE, GLOW)
			ring(x, 7, zz, 1.05, 0.1, g, { mat = "Metal", n = 14, rot = { 24, 0, 18 } })
		end
	end)
end

-- ───────────── 알 ─────────────
-- 게임에서 Shell(껍데기)과 Spot(무늬) 색을 칠한다.
local function egg()
	-- 아래는 통통하고 위는 갸름하게 여러 타원을 겹쳐 매끈한 알 모양을 만든다.
	oval(0, 1.72, 0, 3.24, 3.44, 3.24, WHITE, { name = "Shell" })
	oval(0, 2.05, 0, 3.1, 3.7, 3.1, WHITE, { name = "Shell" })
	oval(0, 2.4, 0, 2.8, 3.8, 2.8, WHITE, { name = "Shell" })
	for i = 0, 8 do
		local t, y = i * 2.4 - 1.4, 0.75 + i * 0.38
		local n = (y - 2.05) / 1.95
		local r = math.sqrt(math.max(0, 1 - n * n)) * (if n > 0 then 1.52 - n * 0.12 else 1.6)
		local s0 = 0.95 - i * 0.055
		oval(math.cos(t) * r * 0.97, y, math.sin(t) * r * 0.97, s0, s0, 0.22, rgb(200, 200, 200), { name = "Spot", rot = { 0, 90 - math.deg(t), 0 } })
	end
	oval(-0.72, 3.05, -1.02, 0.4, 0.8, 0.2, WHITE, { rot = { 24, 34, 12 }, transparency = 0.2 })
end

-- ───────────── 저장 ─────────────
local Monsters = require("../tests/load")("Monsters")
local models = Instance.new("Folder")
models.Name = "Models"
local lite = Instance.new("Folder")
lite.Name = "Lite"
local out = {}
-- 멀리서 보일 가벼운 버전: 간단한 도형으로 다시 만들고, 작은 장식은 뺀다.
local LITE_PARTS = 72
local function simplify(id, f, limit)
	local m = Instance.new("Model")
	m.Name = id
	Kit.parent, Kit.lite = m, true
	f()
	Kit.lite = false
	local ranked = {}
	for _, p in m:GetDescendants() do
		if p:IsA("BasePart") then
			local a = { p.Size.X, p.Size.Y, p.Size.Z }
			table.sort(a)
			local area = a[2] * a[3]
			if p.Color.R < 0.17 and p.Color.B < 0.22 and p.CFrame.Position.Z < 0 then
				area *= 4 -- 눈
			elseif p.Name == "Glow" then
				area *= 2
			end
			table.insert(ranked, { p = p, area = if p.Transparency >= 1 then 0 else area })
		end
	end
	table.sort(ranked, function(a, b)
		return a.area > b.area
	end)
	for i, item in ranked do
		if i > (limit or LITE_PARTS) or item.area < 0.12 then
			item.p:Destroy()
		else
			item.p.CastShadow = false
			item.p.Parent = m -- 날개·궤도 묶음도 푼다
		end
	end
	for _, c in m:GetChildren() do
		if c.ClassName == "Model" then
			c:Destroy()
		end
	end
	Kit.parent = m
	m.PrimaryPart = Kit.raw(CFrame.new(0, 0, 0), V(1, 0.2, 1), WHITE, { name = "Root", transparency = 1, noShadow = true })
	m.Parent = lite
	out["lite_" .. id] = Kit.dump(m)
end
local function build(id, f, limit)
	local m = Instance.new("Model")
	m.Name = id
	Kit.parent = m
	f()
	m.PrimaryPart = Kit.raw(CFrame.new(0, 0, 0), V(1, 0.2, 1), WHITE, { name = "Root", transparency = 1, noShadow = true })
	-- 화면에 알맞게 담기 위한 크기 (궤도 장식은 빼고 잰다)
	local top, wide = 0, 0
	for _, p in m:GetDescendants() do
		if p:IsA("BasePart") and p.Transparency < 1 and p.Parent.Name ~= "Orbit" then
			local at = p.CFrame.Position
			local small = math.min(p.Size.X, p.Size.Y, p.Size.Z) / 2
			top, wide = math.max(top, at.Y + small), math.max(wide, math.abs(at.X) + small)
		end
	end
	m:SetAttribute("Height", top)
	m:SetAttribute("Wide", wide)
	m.Parent = models
	out[id] = Kit.dump(m)
	simplify(id, f, limit)
	return #out[id]
end
local sums, counts = {}, {}
for _, m in Monsters.list do
	assert(make[m.id], "모델 없음: " .. m.id)
	sums[m.rarity] = (sums[m.rarity] or 0) + build(m.id, make[m.id])
	counts[m.rarity] = (counts[m.rarity] or 0) + 1
end
for id, f in premium do
	Kit.over = 3.2 -- 마디가 안 보이게 더 많이 겹친다.
	print(`전용 {id}: 파트 {build(id, f, 240)}`)
	Kit.over = 1.9
end
build("egg", egg)

-- 알 열차 칸
build("wagon", function()
	local body = rgb(255, 122, 142)
	round(0, 1.5, 0, 6.6, 1.7, 5, 0.6, body)
	Kit.box(0, 2.35, 0, 7, 0.45, 5.4, WHITE)
	Kit.box(0, 2.5, 0, 5.8, 0.4, 4.2, rgb(255, 224, 150))
	for _, x in { -2.1, 2.1 } do
		for _, z in { -2.2, 2.2 } do
			Kit.raw(CFrame.new(x, 0.75, z) * CFrame.Angles(0, math.pi / 2, 0), V(0.6, 1.7, 1.7), rgb(74, 70, 120), { shape = "Cylinder" })
			Kit.raw(CFrame.new(x, 0.75, z * 1.1) * CFrame.Angles(0, math.pi / 2, 0), V(0.4, 0.9, 0.9), GOLD, { shape = "Cylinder" })
		end
	end
	for _, z in { -2.56, 2.56 } do
		star(0, 1.5, z, 0.55, rgb(255, 236, 130))
	end
	capsule(V(-3.2, 1.2, 0), V(-4.4, 1.2, 0), 0.4, rgb(74, 70, 120))
end)
-- 망치 (Tool). 손잡이에 나머지를 붙인다.
do
	local tool = Instance.new("Tool")
	tool.Name = "Hammer"
	tool.ToolTip = "도둑과 보스를 때려요!"
	tool.CanBeDropped = false
	Kit.parent = tool
	local handle = Kit.raw(CFrame.new(0, 0, 0) * Kit.UP, V(3.6, 0.42, 0.42), rgb(196, 140, 96), { name = "Handle", shape = "Cylinder" })
	round(0, 2.2, 0, 1.7, 1.7, 2.9, 0.4, rgb(255, 104, 130))
	Kit.box(0, 2.2, -1, 1.9, 1.9, 0.35, WHITE)
	Kit.box(0, 2.2, 1, 1.9, 1.9, 0.35, WHITE)
	ball(0, -1.8, 0, 0.6, GOLD)
	out.hammer = Kit.dump(tool)
	for _, p in tool:GetChildren() do
		p.Anchored = false
		p.Massless = true
		if p ~= handle then
			local weld = Instance.new("Weld")
			weld.Part0, weld.Part1 = handle, p
			weld.C0 = handle.CFrame:Inverse() * p.CFrame
			weld.Parent = p
		end
	end
	tool.Grip = CFrame.new(0, -1, 0) * CFrame.Angles(0, 0, math.pi / 2)
	tool.Parent = models
end
fs.writeDir("assets")
fs.writeDir("build/out")
fs.writeFile("assets/Models.rbxm", (function()
	lite.Parent = models
	return roblox.serializeModel({ models })
end)())
fs.writeFile("build/out/models.json", Kit.json(out))
local text = {}
for i, s in sums do
	table.insert(text, `{i}등급 {math.floor(s / counts[i])}`)
end
print(`큐비 {#Monsters.list}종 생성 (평균 파트 수: {table.concat(text, ", ")})`)
