--[[
	맵 생성기:  lune run build/map.luau  ->  assets/Map.rbxm
	배치 숫자는 src/shared/Layout.luau 에서 가져온다.
]]
local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local Kit = require("./kit")
local load = require("../tests/load")
local Layout, Config = load("Layout"), load("Config")
local Instance, CFrame, Vector3, Color3, UDim2, UDim, Enum = roblox.Instance, roblox.CFrame, roblox.Vector3, roblox.Color3, roblox.UDim2, roblox.UDim, roblox.Enum
local rgb, V, rad = Color3.fromRGB, Vector3.new, math.rad
local box, oval, ball, round, capsule, curve, crystal, star, ring = Kit.box, Kit.oval, Kit.ball, Kit.round, Kit.capsule, Kit.curve, Kit.crystal, Kit.star, Kit.ring
local dark, light = Kit.dark, Kit.light

local WHITE, GOLD, GRASS, STONE, WOOD = rgb(255, 255, 255), rgb(255, 196, 56), rgb(126, 214, 104), rgb(222, 220, 236), rgb(178, 126, 88)
local SOLID = { solid = true, name = "Ground" }

local seed = 7
local function rnd(a, b)
	seed = (seed * 1103515245 + 12345) % 2147483648
	return a + (b - a) * seed / 2147483648
end

local map = Instance.new("Folder")
map.Name = "Map"
local function folder(name, parent)
	local f = Instance.new("Folder")
	f.Name = name
	f.Parent = parent or map
	Kit.parent = f
	return f
end
local function at(x, y, z, turn)
	Kit.frame = CFrame.new(x, y, z) * CFrame.Angles(0, rad(turn or 0), 0)
end

-- 위에서 볼 때 모서리가 둥근 판. y = 윗면
local function plate(x, y, z, w, h, d, r, c, o)
	y -= h / 2
	box(x, y, z, w - 2 * r, h, d, c, o)
	box(x, y, z, w, h, d - 2 * r, c, o)
	local oo = table.clone(o or {})
	oo.shape = "Cylinder"
	for _, i in { -1, 1 } do
		for _, k in { -1, 1 } do
			Kit.raw(CFrame.new(x + i * (w / 2 - r), y, z + k * (d / 2 - r)) * Kit.UP, V(h, 2 * r, 2 * r), c, oo)
		end
	end
end
local function disc(x, y, z, r, h, c, o)
	local oo = table.clone(o or {})
	oo.shape = "Cylinder"
	Kit.raw(CFrame.new(x, y - h / 2, z) * Kit.UP, V(h, 2 * r, 2 * r), c, oo)
end

-- ───────────── 꾸미기 ─────────────
local LEAF = { rgb(92, 198, 98), rgb(116, 216, 104), rgb(72, 182, 110), rgb(255, 170, 200), rgb(255, 204, 110) }
local function tree(x, z, s, kind)
	local c = LEAF[kind or (math.floor(rnd(1, 3.99)))]
	at(x, 0, z, rnd(0, 360))
	capsule(V(0, 0, 0), V(0.2 * s, 5 * s, 0), 1.5 * s, WOOD)
	oval(0, 7.4 * s, 0, 7.4 * s, 5.4 * s, 7 * s, c)
	oval(1.7 * s, 9.6 * s, 0.6 * s, 5.2 * s, 4.2 * s, 5 * s, light(c, 0.14))
	oval(-1.9 * s, 9 * s, -0.8 * s, 4.6 * s, 3.8 * s, 4.6 * s, light(c, 0.07))
	oval(0.2 * s, 11.2 * s, -0.3 * s, 3.8 * s, 3 * s, 3.8 * s, light(c, 0.24))
end
local function topiary(x, z, c) -- 네모난 나무
	at(x, 0, z)
	round(0, 0.9, 0, 3, 1.8, 3, 0.5, WHITE)
	capsule(V(0, 1.6, 0), V(0, 3.4, 0), 0.8, WOOD)
	round(0, 4.7, 0, 3.6, 3.4, 3.6, 1, c)
	round(0, 7.2, 0, 2.5, 2.3, 2.5, 0.75, light(c, 0.16))
end
local function lamp(x, z)
	at(x, 0, z)
	disc(0, 0.7, 0, 0.9, 0.7, rgb(92, 98, 150))
	capsule(V(0, 0.6, 0), V(0, 7.4, 0), 0.5, rgb(92, 98, 150))
	local bulb = ball(0, 8.2, 0, 1.7, rgb(255, 240, 176), { mat = "Neon" })
	ring(0, 7.6, 0, 0.8, 0.26, GOLD, { n = 10 })
	local glow = Instance.new("PointLight")
	glow.Range, glow.Brightness, glow.Color = 16, 0.7, rgb(255, 236, 180)
	glow.Parent = bulb
end
local function flower(x, z)
	at(x, 0, z, rnd(0, 360))
	local c = ({ rgb(255, 120, 160), rgb(255, 210, 80), rgb(150, 130, 255), WHITE })[math.floor(rnd(1, 4.99))]
	capsule(V(0, 0, 0), V(0, 1, 0), 0.16, rgb(80, 170, 80))
	for i = 0, 4 do
		local t = i / 5 * math.pi * 2
		oval(math.cos(t) * 0.36, 1.1, math.sin(t) * 0.36, 0.5, 0.2, 0.5, c)
	end
	ball(0, 1.18, 0, 0.36, rgb(255, 236, 120))
end
local function rock(x, y, z, s, c)
	at(x, y, z, rnd(0, 360))
	oval(0, 0.6 * s, 0, 3 * s, 2.2 * s, 2.6 * s, c or STONE)
	oval(1.3 * s, 0.4 * s, 0.4 * s, 1.7 * s, 1.3 * s, 1.6 * s, dark(c or STONE, 0.08))
end
local function cloud(x, y, z, s)
	at(x, y, z, rnd(0, 360))
	for _, p in { { 0, 0, 0, 16 }, { 9, -1, 1, 11 }, { -9, -1.5, -1, 12 }, { 4, 3.5, 0, 10 }, { -4, 2.5, 2, 9 } } do
		oval(p[1] * s, p[2] * s, p[3] * s, p[4] * s, p[4] * 0.62 * s, p[4] * 0.8 * s, WHITE, { noShadow = true })
	end
end

-- ───────────── 글씨 ─────────────
local function font(weight)
	return roblox.Font.new("rbxasset://fonts/families/GothamSSm.json", Enum.FontWeight[weight], Enum.FontStyle.Normal)
end
local function surface(part, face, name, w, h)
	local gui = Instance.new("SurfaceGui")
	gui.Name = name or "Gui"
	gui.Face = Enum.NormalId[face]
	gui.CanvasSize = roblox.Vector2.new(w, h)
	gui.LightInfluence = 0
	gui.Parent = part
	return gui
end
local function text(parent, name, x, y, w, h, value, size, color, left)
	local t = Instance.new("TextLabel")
	t.Name, t.Text, t.TextSize, t.TextColor3, t.BackgroundTransparency = name, value, size, color or WHITE, 1
	t.Position, t.Size = UDim2.fromOffset(x, y), UDim2.fromOffset(w, h)
	t.FontFace = font("Heavy")
	t.TextWrapped = true
	if left then
		t.TextXAlignment = Enum.TextXAlignment.Left
	end
	t.Parent = parent
	return t
end

-- ───────────── 큰 섬 ─────────────
folder("Ground")
at(0, 0, 0)
plate(0, 0, 0, 440, 8, 200, 46, GRASS, SOLID)
plate(0, -8, 0, 426, 8, 186, 42, rgb(214, 170, 120), { name = "Cliff" })
plate(0, -16, 0, 390, 10, 156, 40, rgb(190, 142, 104), { name = "Cliff" })
plate(0, -26, 0, 320, 12, 110, 38, rgb(164, 118, 96), { name = "Cliff" })
oval(0, -40, 0, 240, 36, 80, rgb(146, 104, 92), { name = "Cliff" })
for i = 1, 30 do -- 가장자리를 둥글게 덮는 풀
	local t = i / 30 * math.pi * 2
	local x, z = math.clamp(math.cos(t) * 300, -212, 212), math.clamp(math.sin(t) * 150, -94, 94)
	oval(x, -3, z, rnd(26, 40), 7, rnd(18, 26), if i % 2 == 0 then rgb(112, 202, 96) else rgb(100, 190, 92))
end
plate(0, 0.12, 0, 262, 0.12, 43, 6, rgb(250, 228, 184), { name = "Road" })
for _, side in { -1, 1 } do
	box(0, 0.22, side * 21.8, 250, 0.44, 0.7, WHITE)
	for i = 0, 20 do -- 길 위의 둥근 돌
		plate(-120 + i * 12, 0.2, side * 13.5, 7, 0.2, 5.4, 1.4, if i % 2 == 0 then rgb(255, 240, 208) else rgb(242, 212, 164))
	end
end

-- 기찻길
folder("Track")
at(0, 0, 0)
plate(0, 0.35, 0, 262, 0.35, 8.4, 1, rgb(196, 178, 214))
for i = 0, 64 do
	box(-128 + i * 4, 0.5, 0, 1.4, 0.4, 7, rgb(150, 104, 84))
end
for _, z in { -2.1, 2.1 } do
	box(0, 0.85, z, 262, 0.36, 0.42, rgb(196, 206, 228), { mat = "Metal", reflect = 0.15 })
end
for _, side in { -1, 1 } do -- 둥근 산 모양 터널
	at(side * 137, 0, 0, if side > 0 then 0 else 180)
	local m = rgb(150, 128, 226)
	round(1, 7.5, 0, 17, 15, 22, 4.5, m, { solid = true })
	round(2, 15, 0, 13, 9, 16, 4, light(m, 0.12))
	oval(2, 20, 0, 9, 7, 11, WHITE)
	oval(-1, 16.6, 0, 12, 2.4, 15, WHITE)
	box(-7.7, 5, 0, 0.4, 9.4, 9.4, rgb(34, 24, 62), { name = "Mouth" })
	Kit.raw(CFrame.new(-7.7, 9.7, 0), V(0.42, 9.4, 9.4), rgb(34, 24, 62), { shape = "Cylinder", name = "Mouth" })
	for i = 0, 10 do
		local t = i / 10 * math.pi
		round(-8, 9.7 + math.sin(t) * 5.2, math.cos(t) * 5.2, 1.6, 1.9, 1.9, 0.5, if i % 2 == 0 then GOLD else WHITE)
	end
	for _, z in { -5.2, 5.2 } do
		round(-8, 4.8, z, 1.6, 9.4, 1.9, 0.5, GOLD)
	end
	oval(-8.6, 16.2, 0, 0.8, 3, 2.4, rgb(255, 240, 220))
	for i = -1, 1 do
		oval(-8.9, 16.2 + i * 0.7, i * 0.5, 0.4, 0.7, 0.6, rgb(255, 120, 160))
	end
end

local function star2(x, y, z, r, c) -- 바닥에 놓인 별
	for i = 0, 2 do
		local t = math.rad(i * 120)
		box(x + math.cos(t) * r * 0.45, y, z + math.sin(t) * r * 0.45, r, 0.08, r * 0.34, c, { rot = { 0, -math.deg(t), 0 } })
	end
end
-- ───────────── 플레이어 섬 8개 ─────────────
local COLORS = { rgb(255, 142, 150), rgb(255, 186, 104), rgb(255, 222, 104), rgb(142, 220, 124), rgb(108, 214, 226), rgb(124, 172, 255), rgb(184, 148, 255), rgb(255, 156, 220) }
local plots = folder("Plots")
for i = 1, Layout.Plots do
	local f = folder("Plot" .. i, plots)
	f:SetAttribute("Color", COLORS[i])
	local c = COLORS[i]
	local px, side = Layout.plot(i)
	at(px, 0, side * Layout.Street, if side > 0 then 0 else 180)
	-- 이 좌표계에서 앞(-Z)이 길, +Z가 섬 안쪽
	local W, D, Y = Layout.PlotHalf, Layout.PlotDepth, Layout.FloorY
	plate(0, Y, D / 2, W * 2, 0.8, D, 4, light(c, 0.55), { solid = true, name = "Floor" })
	plate(0, Y + 0.06, D / 2 + 2, 7.4, 0.2, D - 8, 2, WHITE)
	plate(0, Y + 0.03, D / 2 + 2, W * 2 - 5, 0.1, D - 9, 3, light(c, 0.72))
	for k = 1, 20 do
		local sx, sz = Layout.slot(k)
		plate(sx, Layout.PedestalY, sz, 7, 0.7, 6.6, 1.6, light(c, 0.12), { solid = true, name = "Pedestal" })
		plate(sx, Layout.PedestalY + 0.06, sz, 5.8, 0.14, 5.4, 1.4, WHITE)
		plate(sx, Y + 0.28, sz - 4.7, 5, 0.3, 1.9, 0.7, rgb(74, 208, 118), { name = "Collect" })
	end
	-- 잠금 발판
	local lx, lz = Layout.LockPad[1], Layout.LockPad[2]
	disc(lx, Y + 0.3, lz, 3, 0.4, rgb(255, 92, 110), { name = "LockRing" })
	disc(lx, Y + 0.4, lz, 2.4, 0.4, rgb(255, 150, 160), { name = "LockTop" })
	-- 울타리: 둥근 기둥과 가로대
	local function fence(x0, z0, x1, z1)
		local long = math.sqrt((x1 - x0) ^ 2 + (z1 - z0) ^ 2)
		local n = math.max(1, math.floor(long / 7.5 + 0.5))
		for j = 0, n do
			local t = j / n
			local x, z = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t
			capsule(V(x, 0.8, z), V(x, 4.2, z), 1.1, WHITE)
			ball(x, 4.9, z, 1.3, c)
		end
		for _, y in { 1.9, 3.5 } do
			Kit.rod(V(x0, y, z0), V(x1, y, z1), 0.62, c)
		end
		local wall = box((x0 + x1) / 2, 4.5, (z0 + z1) / 2, math.max(math.abs(x1 - x0), 0.8), 9, math.max(math.abs(z1 - z0), 0.8), WHITE, { solid = true, name = "Wall", transparency = 1, noShadow = true })
		wall.CanQuery = false
	end
	fence(-W, 0, -8.5, 0)
	fence(8.5, 0, W, 0)
	fence(-W, 0, -W, D)
	fence(W, 0, W, D)
	fence(-W, D, W, D)
	-- 대문과 문패
	for _, k in { -1, 1 } do
		round(k * 8.5, 5.2, 0, 2.4, 10.4, 2.4, 0.7, c, { solid = true })
		round(k * 8.5, 0.9, 0, 3.2, 1.6, 3.2, 0.5, WHITE)
		ball(k * 8.5, 11.4, 0, 2.2, GOLD, { mat = "Metal", reflect = 0.1 })
	end
	round(0, 12.6, 0, 21, 4.6, 2, 0.95, dark(c, 0.12))
	round(0, 12.6, -0.5, 19.6, 3.4, 1.6, 0.7, rgb(44, 40, 84))
	local sign = box(0, 12.6, -1.33, 18.6, 2.9, 0.06, rgb(44, 40, 84), { name = "Sign", transparency = 1 })
	local gui = surface(sign, "Front", "Gui", 930, 145)
	text(gui, "Owner", 0, 0, 930, 88, "빈 섬", 74)
	text(gui, "Info", 0, 86, 930, 56, "", 42, rgb(255, 226, 120))
	-- 잠금 상태를 보여 주는 문 (클라이언트가 켜고 끈다)
	local shield = box(0, 5.6, 0.2, 15, 10.4, 0.5, rgb(255, 110, 130), { name = "Shield", mat = "ForceField", transparency = 1, noShadow = true })
	shield.CanCollide = false
	-- 왕의 무대: 섬 뒤로 이어진, 전용 큐비가 서는 곳
	local S = Layout.StageDepth
	local mid = D + S / 2
	plate(0, Y + 0.1, mid, 52, 2.4, S, 9, light(c, 0.35), { solid = true, name = "Stage" })
	plate(0, Y + 0.25, mid, 47.5, 0.3, S - 4.5, 7, dark(c, 0.3))
	oval(0, -5, mid + 5, 46, 18, S - 4, rgb(164, 118, 96), { name = "Cliff" })
	for j = 0, 7 do -- 바닥의 별
		local t = j * 2.4
		star2(math.cos(t) * (8 + j * 1.7), Y + 0.45, mid + math.sin(t) * (6 + j * 1.2), 0.9, light(c, 0.5))
	end
	for _, pass in Config.Passes do
		local spot = pass.cubi and Layout.Premium[pass.cubi]
		if spot then
			local tint = Color3.fromRGB(pass.color[1], pass.color[2], pass.color[3])
			local sx, sz, top, r = spot[1], spot[2], spot[3], if pass.cubi == "aurora" then 11 else 8
			if top > 4 then
				disc(sx, top * 0.45, sz, r + 2.4, top * 0.45, light(c, 0.6), { solid = true, name = "Stage" })
			end
			disc(sx, top - 0.5, sz, r + 0.7, top - 0.9, WHITE, { solid = true, name = "Stage" })
			disc(sx, top - 0.3, sz, r + 0.35, 0.5, GOLD, { mat = "Metal", reflect = 0.12 })
			disc(sx, top, sz, r, 0.7, dark(c, 0.45), { solid = true, name = "Stage" })
			ring(sx, top + 0.02, sz, r - 0.8, 0.2, tint, { mat = "Neon", n = 18 })
			-- 이름표
			local py, pz = top * 0.5 + 0.35, sz - r - (if top > 4 then 2.5 else 0.8)
			box(sx, py, pz, 11, 2.4, 0.7, GOLD, { mat = "Metal", reflect = 0.1 })
			local plaque = box(sx, py, pz - 0.38, 10.4, 1.9, 0.06, rgb(44, 40, 84), { name = "Plaque" })
			local g = surface(plaque, "Front", "Gui", 520, 95)
			text(g, "Name", 0, 0, 520, 56, `{pass.icon} {pass.name}`, 46)
			text(g, "Info", 0, 54, 520, 38, `섬 수입 +{math.floor(pass.bonus * 100 + 0.5)}%`, 30, rgb(255, 226, 120))
		end
	end
	for _, k in { -1, 1 } do -- 무대 양옆의 수정 기둥
		for j = 0, 1 do
			local z0 = D + 4 + j * 28
			capsule(V(k * 24.4, 0.8, z0), V(k * 24.4, 4.6, z0), 1.5, WHITE)
			ring(k * 24.4, 4.4, z0, 0.9, 0.34, GOLD, { mat = "Metal", n = 8 })
			Kit.crystal(V(k * 24.4, 5, z0), V(k * 24.4, 8.4, z0), 1.2, c, { mat = "Neon" })
		end
	end
	local back = box(0, 5, D + S - 0.4, 52, 10, 0.8, WHITE, { solid = true, name = "Wall", transparency = 1, noShadow = true })
	back.CanQuery = false
	at(px, 0, side * Layout.Street, 0)
	if (i - 1) % 4 < 3 then
		topiary(px + 30, side * 27, COLORS[(i % 8) + 1]:Lerp(rgb(92, 198, 98), 0.72))
	end
	Kit.parent = f
end

folder("Deco")
for x = -120, 120, 60 do
	lamp(x, 19.6)
	lamp(x, -19.6)
end
for _, side in { -1, 1 } do
	for c = 1, 3 do
		local x = (c - 2) * 60
		for j = 0, 3 do
			tree(x + rnd(-0.6, 0.6), side * (38 + j * 13), rnd(0.5, 0.62), (c + j) % 5 + 1)
		end
		for _ = 1, 5 do
			flower(x + rnd(-3.6, 3.6), side * rnd(31, 80))
		end
	end
	for x = -200, 200, 22 do
		if math.abs(x) > 126 then -- 가운데에는 왕의 무대가 있다.
			tree(x + rnd(-5, 5), side * rnd(90, 94), rnd(0.8, 1.15))
		end
	end
	for _ = 1, 26 do
		flower(rnd(118, 205) * (if rnd(0, 1) > 0.5 then 1 else -1), side * rnd(34, 86))
	end
	for _, x in { -196, -176, -146, -128, 128, 146, 178, 198 } do
		tree(x + rnd(-4, 4), side * rnd(48, 78), rnd(0.9, 1.4))
		rock(x + rnd(-9, 9), 0, side * rnd(40, 84), rnd(0.8, 1.6))
	end
end

-- ───────────── 서쪽 광장: 탐험 문, 순위판 ─────────────
folder("Plaza")
at(Layout.Plaza[1], 0, Layout.Plaza[2])
disc(0, 0.2, 0, 33, 0.3, WHITE)
disc(0, 0.26, 0, 31, 0.3, rgb(232, 224, 255))
disc(0, 0.32, 0, 12, 0.3, rgb(255, 226, 150))
-- 큰 알 조형물
disc(0, 1.6, 0, 6, 1.4, WHITE, { solid = true, name = "Ground" })
disc(0, 2.3, 0, 4.6, 0.8, GOLD, { mat = "Metal" })
oval(0, 7.6, 0, 9.4, 11.4, 9.4, rgb(255, 250, 238))
for i = 0, 11 do
	local t, y = i * 2.4, 3.6 + i * 0.72
	local n = (y - 7.6) / 5.7
	local r = 4.7 * math.sqrt(1 - n * n)
	oval(math.cos(t) * r * 0.97, y, math.sin(t) * r * 0.97, 2, 2, 0.5, COLORS[i % 8 + 1], { rot = { 0, 90 - math.deg(t), 0 } })
end
ring(0, 14.6, 0, 3, 0.4, GOLD, { mat = "Neon", n = 24 })

for i, zone in Config.Zones do
	local p = Layout.Portals[i]
	local c = ({ rgb(255, 196, 92), rgb(120, 214, 255), rgb(255, 112, 70) })[i]
	at(p[1], 0, p[2], 90 - (i - 2) * -22) -- 광장 한가운데를 바라본다
	Kit.frame = CFrame.new(p[1], 0, p[2]) * CFrame.Angles(0, math.atan2(p[1] - Layout.Plaza[1], p[2] - Layout.Plaza[2]), 0)
	plate(0, 0.9, 0, 15, 0.9, 7, 2, WHITE)
	for k = -1, 1, 2 do
		round(k * 5.6, 5.4, 0, 2.4, 9.6, 2.6, 0.8, light(c, 0.15))
		round(k * 5.6, 1.6, 0, 3.3, 1.5, 3.4, 0.5, dark(c, 0.15))
		crystal(V(k * 5.6, 10, 0), V(k * 6.3, 13.6, 0), 1.1, c, { mat = "Neon" })
	end
	for j = 0, 8 do
		local t = j / 8 * math.pi
		round(math.cos(t) * 5.6, 9.8 + math.sin(t) * 3.4, 0, 2.3, 2.3, 2.5, 0.65, if j % 2 == 0 then c else WHITE)
	end
	oval(0, 6.8, 0, 9.4, 12, 0.7, c, { mat = "Neon", transparency = 0.35, name = "Portal" })
	oval(0, 6.8, 0, 6.4, 8.6, 0.9, light(c, 0.5), { mat = "Neon", transparency = 0.3, name = "Portal" })
	round(0, 15.6, -0.4, 13, 3.4, 1.2, 0.55, rgb(44, 40, 84))
	local sign = box(0, 15.6, -1.05, 12.4, 3, 0.06, rgb(44, 40, 84), { transparency = 1, name = "ZoneSign" })
	local gui = surface(sign, "Front", "Gui", 620, 150)
	text(gui, "Title", 0, 6, 620, 80, `{zone.icon} {zone.name}`, 62)
	text(gui, "Info", 0, 86, 620, 56, if zone.rebirths > 0 then `환생 {zone.rebirths}번부터` else "누구나 입장!", 40, rgb(255, 226, 120))
end

for i, info in { { "EarnedBoard", "💰 많이 번 사람" }, { "RebirthBoard", "♻️ 환생 왕" }, { "StealBoard", "🧤 전설의 도둑" } } do
	local angle = rad(({ 200, 270, 340 })[i])
	local x, z = Layout.Plaza[1] + 14 + math.cos(angle) * 0, 0
	x, z = ({ -182, -164, -146 })[i], 33
	at(x, 0, z, 0)
	for _, k in { -1, 1 } do
		capsule(V(k * 6, 0, 0), V(k * 6, 12, 0), 1, rgb(108, 102, 170))
	end
	round(0, 9, 0, 15, 15, 1.6, 0.75, rgb(108, 102, 170))
	round(0, 9, -0.35, 13.8, 13.8, 1.4, 0.6, rgb(40, 38, 80))
	local b = box(0, 9, -1.09, 13.4, 13.4, 0.06, rgb(40, 38, 80), { name = info[1], transparency = 1 })
	local gui = surface(b, "Front", "Gui", 670, 670)
	text(gui, "Title", 10, 10, 650, 80, info[2], 58, rgb(255, 226, 120))
	for row = 1, 10 do
		text(gui, "Row" .. row, 36, 92 + (row - 1) * 56, 600, 54, `{row}. -`, 36, if row <= 3 then rgb(255, 240, 180) else WHITE, true)
	end
end

-- ───────────── 동쪽 광장: 보스 경기장 ─────────────
folder("Arena")
at(Layout.Arena[1], 0, Layout.Arena[2])
disc(0, 0.2, 0, 31, 0.3, rgb(96, 84, 150))
disc(0, 0.28, 0, 28, 0.3, rgb(142, 126, 208))
disc(0, 0.34, 0, 17, 0.3, rgb(118, 102, 186))
disc(0, 0.4, 0, 9, 0.3, rgb(255, 120, 130))
star(0, 0.2, 0, 0.01, WHITE)
for i = 0, 11 do
	local t = i / 12 * math.pi * 2 + 0.26
	if math.abs(math.cos(t) + 1) > 0.12 then
		local x, z = math.cos(t) * 30, math.sin(t) * 30
		round(x, 2.6, z, 2.6, 5.2, 2.6, 0.8, rgb(196, 186, 240), { solid = true })
		crystal(V(x, 5, z), V(x, 9, z), 1.2, if i % 2 == 0 then rgb(255, 104, 130) else rgb(170, 110, 255), { mat = "Neon" })
	end
end

-- ───────────── 하늘 ─────────────
folder("Sky")
for _ = 1, 26 do
	local t, r = rnd(0, 6.28), rnd(270, 520)
	cloud(math.cos(t) * r * 1.25, rnd(-50, 95), math.sin(t) * r, rnd(1.6, 3.6))
end
for i = 1, 7 do -- 멀리 떠 있는 작은 섬
	local t = i / 7 * math.pi * 2
	local x, y, z = math.cos(t) * 370, rnd(-20, 50), math.sin(t) * 300
	at(x, y, z)
	oval(0, -6, 0, 40, 26, 34, rgb(190, 142, 104))
	oval(0, 1, 0, 46, 10, 40, GRASS)
	local f = Kit.frame
	for _ = 1, 3 do
		local dx, dz = rnd(-12, 12), rnd(-10, 10)
		Kit.frame = f * CFrame.new(dx, 4, dz)
		capsule(V(0, 0, 0), V(0, 6, 0), 1.6, WOOD)
		oval(0, 10, 0, 9, 8, 9, LEAF[i % 5 + 1])
	end
end

-- ───────────── 탐험 섬 ─────────────
--[[
	x = 좌우, y = 높이(윗면), f = 앞으로 나아간 거리.
	밟는 곳은 보이지 않는 상자이고, 보이는 부분은 둥근 장식이라 걸려 넘어지지 않는다.
]]
local zones = folder("Zones")
local pads = {}
local function tag(part, attrs)
	part:AddTag("Obstacle")
	for k, v in attrs do
		part:SetAttribute(k, v)
	end
	return part
end
local THEMES = {
	{ top = rgb(255, 222, 142), side = rgb(232, 172, 96), glow = rgb(255, 176, 60), hurt = rgb(118, 190, 92) },
	{ top = rgb(226, 246, 255), side = rgb(126, 196, 244), glow = rgb(96, 226, 255), hurt = rgb(255, 96, 150) },
	{ top = rgb(96, 82, 98), side = rgb(66, 54, 72), glow = rgb(255, 128, 40), hurt = rgb(255, 84, 36) },
}
local th
local function pad(x, y, f, w, d, name)
	box(x, y - 0.6, -f, w, 1.2, d, th.top, { solid = true, transparency = 1, name = name or "Pad", noShadow = true })
	plate(x, y, -f, w, 0.9, d, math.min(1.6, w / 3, d / 3), th.top)
	plate(x, y - 0.9, -f, w * 0.9, 1.4, d * 0.9, math.min(1.4, w / 3, d / 3), th.side)
	oval(x, y - 3, -f, w * 0.66, 3.6, d * 0.66, dark(th.side, 0.15))
end
local function mover(x, y, f, w, d, offset, period, phase)
	tag(box(x, y - 0.5, -f, w, 1, d, th.glow, { solid = true, name = "Mover" }), { MoveOffset = V(offset[1], offset[2], -offset[3]), Period = period, Phase = phase or 0 })
	tag(box(x, y + 0.02, -f, w - 1, 0.1, d - 1, WHITE, { name = "MoverTop" }), { MoveOffset = V(offset[1], offset[2], -offset[3]), Period = period, Phase = phase or 0 })
end
local function fader(x, y, f, w, d, delay)
	tag(box(x, y - 0.5, -f, w, 1, d, th.glow, { solid = true, name = "Fader", mat = "Glass", transparency = 0.15 }), { Fade = delay })
end
local function blinker(x, y, f, w, d, on, off, phase)
	tag(box(x, y - 0.5, -f, w, 1, d, th.glow, { solid = true, name = "Blinker", mat = "Neon", transparency = 0.1 }), { BlinkOn = on, BlinkOff = off, Phase = phase })
end
local function spinner(x, y, f, long, speed)
	disc(x, y + 1.6, -f, 0.8, 1.6, th.side)
	tag(box(x, y + 1.4, -f, long, 1, 1, th.hurt, { solid = true, name = "Spinner", mat = "Neon" }), { Kill = true, SpinSpeed = speed })
end
local function laser(x, y, f, w, on, off, phase)
	for _, k in { -1, 1 } do
		round(x + k * (w / 2 + 0.6), y + 2.6, -f, 1.2, 6, 1.2, 0.4, th.side)
	end
	tag(box(x, y + 2.6, -f, w, 5, 0.4, th.hurt, { solid = true, name = "Laser", mat = "Neon", transparency = 0.1 }), { Kill = true, BlinkOn = on, BlinkOff = off, Phase = phase })
end
local function spikes(x, y, f, w, d)
	tag(box(x, y + 0.5, -f, w, 1, d, th.hurt, { solid = true, name = "Spikes", transparency = 1, noShadow = true }), { Kill = true })
	for i = 0, math.floor(w / 1.2) - 1 do
		curve(V(x - w / 2 + 0.6 + i * 1.2, y, -f), V(x - w / 2 + 0.6 + i * 1.2, y + 0.8, -f), V(x - w / 2 + 0.6 + i * 1.2, y + 1.6, -f), 1, 0.1, th.hurt, { n = 4 })
	end
end
local function bouncer(x, y, f, power)
	pad(x, y, f, 6, 6)
	disc(x, y + 0.36, -f, 2.6, 0.4, WHITE)
	tag(box(x, y + 0.3, -f, 4.6, 0.5, 4.6, rgb(255, 98, 160), { solid = true, name = "Bouncer" }), { Bounce = power })
end
local function island(i)
	th = THEMES[i]
	local o = Layout.Zones[i]
	Kit.parent = zones
	folder("Zone" .. i, zones)
	at(o[1], o[2], o[3])
	pads[i] = { Kit.frame:GetComponents() }
	-- 출발 섬
	pad(0, 0, 0, 22, 20, "Start")
	for _, k in { -1, 1 } do
		round(k * 8.5, 3.4, 6, 2, 6.8, 2, 0.6, th.side)
		ball(k * 8.5, 7.6, 6, 1.8, th.glow, { mat = "Neon" })
	end
end
local function goal(i)
	local y, f = Layout.NestHeight[i], Layout.NestForward[i]
	pad(0, y, f, 26, 24, "Goal")
	-- 둥지
	for j = 0, 13 do
		local t = j / 14 * math.pi * 2
		capsule(V(math.cos(t) * 3.4, y + 0.6, -f + math.sin(t) * 3.4), V(math.cos(t + 0.7) * 3.7, y + 1.3, -f + math.sin(t + 0.7) * 3.7), 0.8, if j % 2 == 0 then rgb(196, 146, 92) else rgb(168, 116, 72))
	end
	disc(0, y + 0.7, -f, 3.2, 0.7, rgb(222, 184, 126))
	-- 돌아가는 문
	for _, k in { -1, 1 } do
		round(k * 3.4, y + 4, -f - 9.5, 1.6, 8, 1.6, 0.5, th.side)
	end
	round(0, y + 8.6, -f - 9.5, 8.8, 1.8, 1.8, 0.6, th.side)
	oval(0, y + 4.2, -f - 9.5, 5.4, 8, 0.5, rgb(150, 255, 190), { mat = "Neon", transparency = 0.3, name = "Portal" })
	for j = 0, 4 do
		local t = j / 5 * math.pi * 2 + 0.4
		crystal(V(math.cos(t) * 10, y, -f + math.sin(t) * 9), V(math.cos(t) * 10.6, y + 3.6, -f + math.sin(t) * 9.6), 1, th.glow, { mat = "Neon" })
	end
end

-- 1. 모래 언덕: 넓은 발판과 선인장
island(1)
pad(0, 1, 19, 10, 8)
pad(6, 3, 31, 8, 7)
pad(-2, 5, 42, 8, 7)
pad(0, 5, 58, 9, 16)
spikes(-2.2, 5, 56, 4.6, 1.4)
spikes(2.2, 5, 62, 4.6, 1.4)
mover(-6, 5, 76, 8, 8, { 12, 0, 0 }, 5, 0)
pad(0, 6, 90, 10, 9)
bouncer(0, 6, 103, 92)
pad(0, 13, 119, 12, 12)
pad(-5, 13, 134, 7, 7)
pad(4, 14, 145, 7, 7)
pad(0, 14, 156, 9, 8)
goal(1)
for _, p in { { 8, 1, 4 }, { -9, 1, -4 } } do
	Kit.curve(V(p[1], 0, p[3]), V(p[1], 2, p[3]), V(p[1], 5, p[3]), 1.8, 1.4, rgb(98, 190, 104), { n = 5 })
end

-- 2. 얼음 동굴: 회전 막대와 사라지는 얼음
island(2)
pad(0, 1, 19, 8, 8)
fader(0, 2, 30, 6, 6, 0.9)
fader(6, 3, 40, 6, 6, 0.9)
fader(0, 4, 50, 6, 6, 0.9)
pad(0, 5, 67, 18, 18)
spinner(0, 5, 67, 16, 95)
mover(-7, 6, 85, 7, 7, { 14, 0, 0 }, 4.6, 0)
mover(7, 7, 97, 7, 7, { -14, 0, 0 }, 4.6, 0.25)
pad(0, 8, 111, 10, 9)
blinker(0, 9, 123, 7, 7, 2.6, 1.3, 0)
blinker(0, 10, 134, 7, 7, 2.6, 1.3, 0.3)
pad(0, 11, 145, 9, 7)
pad(0, 11, 156, 7, 7)
mover(0, 11, 167, 7, 7, { 0, 7, 0 }, 4.4, 0)
goal(2)
for _, p in { { 8, -4 }, { -9, 3 }, { 9, 5 } } do
	crystal(V(p[1], 0, p[2]), V(p[1] * 1.1, 6, p[2]), 1.5, rgb(140, 224, 255), { mat = "Glass", transparency = 0.15 })
end

-- 3. 용암 심장: 레이저와 빠른 발판
island(3)
pad(0, 1, 20, 8, 12)
laser(0, 1, 21, 8, 1.3, 1.5, 0)
fader(5, 2, 34, 6, 6, 0.7)
fader(-3, 4, 44, 6, 6, 0.7)
pad(0, 5, 64, 8, 26)
laser(0, 5, 56, 8, 1.2, 1.5, 0.2)
laser(0, 5, 64, 8, 1.2, 1.5, 0.5)
laser(0, 5, 72, 8, 1.2, 1.5, 0.8)
bouncer(0, 5, 86, 100)
pad(0, 13, 104, 16, 16)
spinner(0, 13, 104, 14, 130)
blinker(5, 14, 120, 6, 6, 2.2, 1.4, 0)
blinker(-3, 16, 130, 6, 6, 2.2, 1.4, 0.35)
mover(-8, 17, 142, 7, 7, { 16, 0, 0 }, 4.4, 0)
pad(0, 18, 155, 8, 8)
fader(0, 20, 166, 6, 6, 0.7)
mover(0, 20, 176, 7, 7, { 0, 4, 0 }, 4, 0)
goal(3)
at(Layout.Zones[3][1], Layout.Zones[3][2], Layout.Zones[3][3])
for _, p in { { 8, -4 }, { -9, 3 }, { 9, 5 } } do
	crystal(V(p[1], 0, p[2]), V(p[1] * 1.1, 5, p[2]), 1.5, rgb(255, 120, 40), { mat = "Neon" })
end
at(Layout.Zones[3][1], Layout.Zones[3][2] - 22, Layout.Zones[3][3] - 95)
plate(0, 0, 0, 150, 2, 270, 30, rgb(255, 108, 30), { mat = "Neon", name = "Lava" })
at(Layout.Zones[1][1], Layout.Zones[1][2] - 24, Layout.Zones[1][3] - 95)
plate(0, 0, 0, 150, 3, 270, 40, rgb(246, 206, 130), { name = "Dune" })
at(Layout.Zones[2][1], Layout.Zones[2][2] - 24, Layout.Zones[2][3] - 95)
plate(0, 0, 0, 150, 3, 270, 40, rgb(190, 232, 255), { name = "Ice" })

-- 스폰은 서버가 자기 섬으로 옮겨 준다.
local spawn = Instance.new("SpawnLocation")
spawn.Name = "Spawn"
spawn.Anchored, spawn.CanCollide, spawn.Transparency = true, false, 1
spawn.Size, spawn.CFrame = V(8, 1, 8), CFrame.new(-120, 0.5, 14)
spawn.Neutral, spawn.Duration = true, 0
spawn.Parent = map

Kit.frame = CFrame.new()
fs.writeFile("assets/Map.rbxm", roblox.serializeModel({ map }))
local parts = Kit.dump(map)
fs.writeFile("build/out/map.json", Kit.json({ parts = parts, pads = pads }))
print(`맵 생성 완료: 파트 {#parts}개`)
