--[[
	맵 생성기:  lune run build/map.luau
	assets/Map.rbxm (맵) 과 build/out/map.json (봇 테스트·미리보기용) 을 만든다.
	좌표 규칙: 스테이지마다 체크포인트 가운데가 원점, z = 앞으로, x = 오른쪽, y = 위.
]]
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local roblox = require("@lune/roblox")

local Instance, CFrame, Vector3, Color3 = roblox.Instance, roblox.CFrame, roblox.Vector3, roblox.Color3
local UDim2, UDim, Enum = roblox.UDim2, roblox.UDim, roblox.Enum
local rgb = Color3.fromRGB
local FONT = roblox.Font.new("rbxasset://fonts/families/GothamSSm.json", Enum.FontWeight.Bold, Enum.FontStyle.Normal)
local M = Enum.Material

-- 항상 같은 맵이 나오도록 직접 만든 난수
local seed = 20240607
local function rnd(a: number, b: number): number
	seed = (seed * 1103515245 + 12345) % 2147483648
	return a + (b - a) * (seed / 2147483648)
end
local function pick(list)
	return list[math.floor(rnd(1, #list + 0.999))]
end

local THEMES = {
	{ top = rgb(118, 206, 84), alt = rgb(146, 222, 100), under = rgb(150, 104, 70), rock = rgb(120, 116, 128), mat = M.Grass, move = rgb(255, 205, 70), wood = rgb(176, 122, 76) },
	{ top = rgb(255, 158, 205), alt = rgb(150, 220, 255), under = rgb(255, 246, 232), rock = rgb(222, 160, 110), mat = M.SmoothPlastic, move = rgb(255, 225, 110), wood = rgb(125, 78, 56) },
	{ top = rgb(178, 228, 255), alt = rgb(228, 246, 255), under = rgb(112, 172, 228), rock = rgb(84, 128, 196), mat = M.Glacier, move = rgb(120, 240, 230), wood = rgb(240, 250, 255) },
	{ top = rgb(74, 64, 72), alt = rgb(98, 80, 84), under = rgb(48, 40, 48), rock = rgb(255, 98, 32), mat = M.Basalt, move = rgb(255, 180, 60), wood = rgb(120, 70, 60) },
}
local KILL = rgb(255, 48, 64)
local GOLD = rgb(255, 206, 54)

local map = Instance.new("Folder")
map.Name = "Map"
local function folder(name, parent)
	local f = Instance.new("Folder")
	f.Name = name
	f.Parent = parent
	return f
end
local stagesFolder = folder("Stages", map)
local coinsFolder = folder("Coins", map)
local padsFolder = folder("Checkpoints", map)
local decor = folder("Decor", map)

local function make(class, cf, size, color, mat, parent, name)
	local p = Instance.new(class)
	p.Name = name or "Part"
	p.Anchored = true
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = mat
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent
	return p
end
-- 장식: 부딪히지 않고 계산에도 안 들어가는 파트
local function deco(cf, size, color, mat, shape)
	local p = make("Part", cf, size, color, mat, decor, "Decor")
	if shape then
		p.Shape = Enum.PartType[shape]
	end
	p.CanCollide, p.CanTouch, p.CanQuery = false, false, false
	return p
end
local UPRIGHT = CFrame.Angles(0, 0, math.pi / 2) -- 원기둥 세우기
local function pillar(cf, height, diameter, color, mat)
	return deco(cf * UPRIGHT, Vector3.new(height, diameter, diameter), color, mat, "Cylinder")
end
local function ball(cf, d, color, mat)
	return deco(cf, Vector3.new(d, d, d), color, mat or M.SmoothPlastic, "Ball")
end

local function sign(part, face, text, color)
	local gui = Instance.new("SurfaceGui")
	gui.Face = Enum.NormalId[face]
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 40
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(0.94, 0.86)
	label.Position = UDim2.fromScale(0.03, 0.07)
	label.BackgroundTransparency = 1
	label.FontFace = FONT
	label.TextScaled = true
	label.TextColor3 = color or rgb(255, 255, 255)
	label.Text = text
	label.Parent = gui
	gui.Parent = part
	return gui
end
local function billboard(part, text, height, size)
	local gui = Instance.new("BillboardGui")
	gui.Name = "Label"
	gui.Size = UDim2.fromScale(size or 9, (size or 9) * 0.3)
	gui.StudsOffsetWorldSpace = Vector3.new(0, height, 0)
	gui.MaxDistance = 160
	gui.LightInfluence = 0
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.FontFace = FONT
	label.TextScaled = true
	label.TextColor3 = rgb(255, 255, 255)
	label.Text = text
	local stroke = Instance.new("UIStroke")
	stroke.Thickness = 3
	stroke.Color = rgb(30, 35, 70)
	stroke.Parent = label
	label.Parent = gui
	gui.Parent = part
end

-- ───────────── 스테이지 만들기 도구 ─────────────
local lane = CFrame.new(0, 100, 0)
local stage, world, T = 1, 1, THEMES[1]
local z, y = 0, 0 -- 마지막 발판의 앞쪽 끝과 윗면 높이
local last -- 마지막 발판 정보 {x, w, z0, len, y}
local current -- 현재 스테이지 폴더
local coinCount = 0
local padFrames = {}

local function at(x, h, forward)
	return lane * CFrame.new(x, h, -forward)
end
local function worldOffset(x, h, forward)
	return lane:VectorToWorldSpace(Vector3.new(x, h, -forward))
end
local function tagObstacle(part, attrs)
	for key, value in attrs do
		part:SetAttribute(key, value)
	end
	part:AddTag("Obstacle")
	return part
end

-- 발판 아래쪽 장식
local function dress(x, zc, top, w, len, h)
	local under = top - h
	if world == 1 then
		deco(at(x, under - 0.8, zc), Vector3.new(w * 0.94, 1.6, len * 0.94), T.under, M.Ground)
		deco(at(x, under - 2.4, zc), Vector3.new(w * 0.62, 1.8, len * 0.62), T.rock, M.Slate)
	elseif world == 2 then
		deco(at(x, under - 0.5, zc), Vector3.new(w * 0.96, 1, len * 0.96), T.under, M.SmoothPlastic)
		deco(at(x, under - 1.6, zc), Vector3.new(w * 0.9, 1.2, len * 0.9), T.rock, M.SmoothPlastic)
	elseif world == 3 then
		deco(at(x, under - 0.6, zc), Vector3.new(w * 0.86, 1.2, len * 0.86), T.under, M.Ice)
		for _ = 1, math.clamp(math.floor(w * len / 30), 1, 4) do
			local s, long = rnd(0.8, 1.7), rnd(2.5, 5)
			deco(at(x + rnd(-w, w) * 0.3, under - 1 - long / 2, zc + rnd(-len, len) * 0.3) * CFrame.Angles(0, rnd(0, 3), 0), Vector3.new(s, long, s), T.alt, M.Ice)
		end
	else
		deco(at(x, under - 0.35, zc), Vector3.new(w * 0.9, 0.7, len * 0.9), T.rock, M.Neon)
		deco(at(x, under - 1.7, zc), Vector3.new(w * 0.7, 2, len * 0.7), T.under, M.Basalt)
	end
end

local function plat(gap, w, len, o)
	o = o or {}
	local h = o.h or 1.4
	local top, x = y + (o.rise or 0), o.x or 0
	local zc = z + gap + len / 2
	local color = o.color or (if o.alt then T.alt else T.top)
	local part
	if o.round then
		part = make("Part", at(x, top - h / 2, zc) * UPRIGHT, Vector3.new(h, w, w), color, o.mat or T.mat, current, o.name or "Platform")
		part.Shape = Enum.PartType.Cylinder
	else
		part = make("Part", at(x, top - h / 2, zc), Vector3.new(w, h, len), color, o.mat or T.mat, current, o.name or "Platform")
	end
	if o.transparency then
		part.Transparency = o.transparency
	end
	if o.attrs then
		tagObstacle(part, o.attrs)
	elseif not o.bare then
		if o.round then
			pillar(at(x, top - h - 0.6, zc), 1.2, w * 0.86, T.under, M.SmoothPlastic)
		else
			dress(x, zc, top, w, len, h)
		end
	end
	y = top
	last = { x = x, w = w, z0 = z + gap, len = len, y = top }
	z = z + gap + len
	return part
end

-- 움직이는 발판. to = {x, y, z} 만큼 왕복. 앞으로 움직이면 다음 발판은 도착 지점 기준.
local function move(gap, w, len, to, period, o)
	o = o or {}
	o.attrs = { MoveOffset = worldOffset(to[1], to[2], to[3]), Period = period, Phase = o.phase or 0 }
	o.color = o.color or T.move
	o.mat = o.mat or M.SmoothPlastic
	o.name = "MovingPlatform"
	local part = plat(gap, w, len, o)
	local start = at(last.x, last.y - 2.2, last.z0 + len / 2)
	local rail = start.Position + worldOffset(to[1], to[2], to[3]) / 2
	local length = Vector3.new(to[1], to[2], to[3]).Magnitude
	-- 이동 경로를 보여주는 얇은 레일
	local r = deco(CFrame.lookAt(rail, start.Position), Vector3.new(0.5, 0.5, length), T.under, M.Metal)
	r.Transparency = 0.35
	z += to[3]
	y += to[2]
	return part
end

local function spikeAttrs(extra)
	local attrs = extra or {}
	attrs.Kill = true
	return attrs
end
-- 마지막 발판 위에 빨간 장애물. off = 발판 시작에서 앞으로 떨어진 거리
local function kill(off, w, h, len, o)
	o = o or {}
	local x = (o.x or 0) + last.x
	local part = make("Part", at(x, last.y + (o.lift or 0) + h / 2, last.z0 + off), Vector3.new(w, h, len), KILL, M.Neon, current, "KillBrick")
	return tagObstacle(part, spikeAttrs(o.attrs))
end

-- 원판과 회전 막대
local function spinner(gap, d, bars, o)
	local disc = plat(gap, d, d, { round = true, rise = o and o.rise, alt = true, h = 2 })
	local center = last.z0 + d / 2
	local topBar = 0
	for _, bar in bars do
		local lift = bar.lift or 0.9
		topBar = math.max(topBar, lift)
		local p = make("Part", at(0, y + lift, center) * CFrame.Angles(0, math.rad(bar.angle or 0), 0), Vector3.new(d - 1, 1.2, 1.2), KILL, M.Neon, current, "Spinner")
		tagObstacle(p, spikeAttrs({ SpinSpeed = bar.speed }))
	end
	local hub = make("Part", at(0, y + (topBar + 1.5) / 2, center) * UPRIGHT, Vector3.new(topBar + 1.5, 3, 3), T.wood, M.SmoothPlastic, current, "Hub")
	hub.Shape = Enum.PartType.Cylinder
	return disc
end

local function coin(x, h, forward)
	coinCount += 1
	local p = make("Part", at(x, h, forward) * CFrame.Angles(0, math.pi / 2, 0), Vector3.new(0.4, 2.2, 2.2), GOLD, M.Metal, coinsFolder, "Coin")
	p.Shape = Enum.PartType.Cylinder
	p.Reflectance = 0.15
	p.CanCollide, p.CanQuery, p.CastShadow = false, false, false
	p:SetAttribute("CoinId", `{stage}-{coinCount}`)
	p:SetAttribute("Stage", stage)
	p:AddTag("Coin")
end
-- 마지막 발판 위 코인 (off 생략 시 가운데)
local function coinHere(off, x)
	coin(last.x + (x or 0), last.y + 2.6, last.z0 + (off or last.len / 2))
end

-- ───────────── 장식 소품 ─────────────
local function tree(cf, s)
	pillar(cf * CFrame.new(0, 3 * s, 0), 6 * s, 1.4 * s, rgb(140, 95, 62), M.Wood)
	local green = pick({ rgb(86, 184, 78), rgb(112, 204, 84), rgb(255, 170, 200) })
	ball(cf * CFrame.new(0, 7.5 * s, 0), 7 * s, green, M.Grass)
	ball(cf * CFrame.new(2 * s, 6.4 * s, 1 * s), 4.6 * s, green, M.Grass)
	ball(cf * CFrame.new(-2 * s, 6.2 * s, -1 * s), 4.8 * s, green, M.Grass)
end
local function lollipop(cf, s)
	pillar(cf * CFrame.new(0, 5 * s, 0), 10 * s, 0.8 * s, rgb(255, 255, 255), M.SmoothPlastic)
	local c = pick({ rgb(255, 90, 150), rgb(120, 210, 255), rgb(255, 205, 80), rgb(170, 130, 255) })
	local turn = cf * CFrame.new(0, 11 * s, 0) * CFrame.Angles(0, rnd(0.9, 2.2), 0)
	for i, d in { 7, 5, 3, 1.4 } do
		deco(turn, Vector3.new((0.9 + i * 0.15) * s, d * s, d * s), if i % 2 == 1 then c else rgb(255, 255, 255), M.SmoothPlastic, "Cylinder")
	end
end
local function iceTree(cf, s)
	pillar(cf * CFrame.new(0, 1.5 * s, 0), 3 * s, 1.2 * s, rgb(110, 85, 80), M.Wood)
	for i, d in { 7, 5.4, 3.8, 2.2 } do
		pillar(cf * CFrame.new(0, (2.2 + i * 1.7) * s, 0), 1.3 * s, d * s, if i % 2 == 1 then rgb(120, 190, 210) else rgb(245, 252, 255), M.Snow)
	end
end
local function crystal(cf, s, color, mat)
	for _ = 1, 3 do
		local h = rnd(4, 9) * s
		deco(cf * CFrame.new(rnd(-2, 2) * s, h * 0.38, rnd(-2, 2) * s) * CFrame.Angles(rnd(-0.35, 0.35), rnd(0, 3), rnd(-0.35, 0.35)), Vector3.new(1.6 * s, h, 1.6 * s), color, mat)
	end
end
local function volcano(cf, s)
	for i = 0, 6 do
		pillar(cf * CFrame.new(0, (i * 3) * s, 0), 3.2 * s, (24 - i * 3) * s, if i % 2 == 0 then rgb(70, 56, 62) else rgb(84, 66, 70), M.Basalt)
	end
	pillar(cf * CFrame.new(0, 19.8 * s, 0), 0.8 * s, 5 * s, rgb(255, 120, 30), M.Neon)
	for i = 1, 3 do
		local a = i * 2.1
		deco(cf * CFrame.Angles(0, a, 0) * CFrame.new(0, 9 * s, 8.2 * s) * CFrame.Angles(math.rad(-26), 0, 0), Vector3.new(1.4 * s, 20 * s, 0.8 * s), rgb(255, 110, 30), M.Neon)
	end
end
-- 떠 있는 배경 섬
local function island(cf, s)
	local d = 16 * s
	pillar(cf * CFrame.new(0, -1 * s, 0), 2 * s, d, T.top, if world == 3 then M.Snow else T.mat)
	pillar(cf * CFrame.new(0, -3.4 * s, 0), 3 * s, d * 0.84, T.under, if world == 1 then M.Ground else T.mat)
	pillar(cf * CFrame.new(0, -6.6 * s, 0), 3.6 * s, d * 0.55, if world == 4 then T.under else T.rock, M.Slate)
	pillar(cf * CFrame.new(0, -9.6 * s, 0), 3 * s, d * 0.26, if world == 4 then T.rock else T.rock, if world == 4 then M.Neon else M.Slate)
	local props = { tree, lollipop, iceTree, function(c, k)
		if rnd(0, 1) < 0.35 then
			volcano(c, k * 0.42)
		else
			crystal(c, k, rgb(255, 96, 40), M.Neon)
		end
	end }
	if world == 4 then
		props[4](cf, s)
	else
		for i = 1, 3 do
			local a = i * 2.1 + rnd(0, 0.8)
			props[world](cf * CFrame.new(math.cos(a) * d * 0.28, 0, math.sin(a) * d * 0.28), s * rnd(0.6, 0.95))
		end
	end
end
local function cloud(cf, s)
	for i = -1, 1 do
		local p = ball(cf * CFrame.new(i * 7 * s, rnd(-1, 1) * s, rnd(-2, 2) * s), (if i == 0 then 13 else 9) * s, rgb(255, 255, 255))
		p.Transparency = 0.25
		p.CastShadow = false
	end
end
local function scenery(length)
	for i = 1, 3 do
		local side = if i % 2 == 0 then 1 else -1
		island(at(side * rnd(38, 74), rnd(-26, 14), length * (i - 0.5) / 3 + rnd(-6, 6)), rnd(0.8, 1.7))
	end
	for _ = 1, 3 do
		cloud(at(pick({ -1, 1 }) * rnd(50, 130), rnd(-45, 45), rnd(0, length)), rnd(1, 2.2))
	end
end

-- ───────────── 체크포인트 ─────────────
local function checkpoint(index, half)
	local spawn = make("SpawnLocation", at(0, 0.1, 0), Vector3.new(8, 0.6, 8), rgb(235, 240, 250), M.SmoothPlastic, padsFolder, string.format("Checkpoint%02d", index))
	spawn.Neutral, spawn.Enabled, spawn.Duration = true, true, 0
	spawn.AllowTeamChangeOnTouch = false
	spawn:SetAttribute("Stage", index)
	spawn:AddTag("Checkpoint")
	-- 깃발 (도착하면 클라이언트가 색을 바꾼다)
	local pole = pillar(at(half - 1.2, 4.5, half - 1.2), 9, 0.5, rgb(240, 240, 245), M.Metal)
	pole.Name = "Pole"
	local flag = deco(at(half - 3, 7.4, half - 1.2), Vector3.new(3.4, 2.4, 0.3), rgb(150, 155, 170), M.Fabric)
	flag.Name = "Flag"
	flag:SetAttribute("Stage", index)
	flag:AddTag("Flag")
	billboard(spawn, tostring(index), 8.5, 7)
	padFrames[index] = lane
	return spawn
end

local function nextStage(gap, rise)
	local newWorld = stage % 5 == 0
	local length = z
	scenery(length)
	stage += 1
	coinCount = 0
	y += rise or 0
	if stage > 20 then
		return gap
	end
	local half = if newWorld then 11 else 7
	if newWorld then
		world += 1
		T = THEMES[world]
	end
	current = folder(string.format("Stage%02d", stage), stagesFolder)
	lane = at(0, y, z + gap + half)
	z, y = 0, 0
	make("Part", at(0, -1, 0), Vector3.new(half * 2, 2, half * 2), T.top, T.mat, current, "Pad")
	dress(0, 0, 0, half * 2, half * 2, 2)
	if newWorld then
		-- 90도 꺾어서 다음 월드로
		lane = lane * CFrame.Angles(0, math.pi / 2, 0)
		local color = ({ nil, rgb(255, 110, 175), rgb(90, 175, 245), rgb(226, 78, 40) })[world]
		for _, x in { -9.5, 9.5 } do
			make("Part", at(x, 7, 9.5), Vector3.new(2, 14, 2), T.under, M.SmoothPlastic, current, "Gate")
			ball(at(x, 15, 9.5), 3.2, color, M.Neon)
		end
		local beam = make("Part", at(0, 13, 9.5), Vector3.new(17, 4, 1.4), color, M.SmoothPlastic, current, "GateSign")
		local title = ({ "", "월드 2 · 사탕 나라", "월드 3 · 얼음 왕국", "월드 4 · 불꽃 화산" })[world]
		sign(beam, "Back", title)
		sign(beam, "Front", title)
	end
	checkpoint(stage, half)
	z = half
	last = { x = 0, w = half * 2, z0 = -half, len = half * 2, y = 0 }
	return 0
end

-- ═════════════ 월드 1 · 초원 섬 ═════════════
current = folder("Stage01", stagesFolder)
make("Part", at(0, -2, 0), Vector3.new(48, 4, 48), T.top, T.mat, current, "StartIsland")
deco(at(0, -6.5, 0), Vector3.new(44, 5, 44), T.under, M.Ground)
deco(at(0, -12, 0), Vector3.new(30, 6, 30), T.rock, M.Slate)
deco(at(0, -18, 0), Vector3.new(15, 7, 15), T.rock, M.Slate)
checkpoint(1, 7)
for _, p in { { -19, -18 }, { 19, -17 }, { -20, 19 }, { 20, 20 } } do
	tree(at(p[1], 0, p[2]), rnd(0.9, 1.3))
end
for _ = 1, 26 do
	local x, f = rnd(-22, 22), rnd(-22, 22)
	if math.abs(x) > 6 then
		pillar(at(x, 0.6, f), 1.2, 0.2, rgb(70, 160, 60), M.Grass)
		ball(at(x, 1.4, f), 0.9, pick({ rgb(255, 120, 150), rgb(255, 225, 90), rgb(255, 255, 255), rgb(170, 130, 255) }))
	end
end
do -- 환영 간판
	for _, x in { -9, 9 } do
		make("Part", at(x, 6, 21), Vector3.new(1.6, 12, 1.6), T.wood, M.Wood, current, "Post")
	end
	local board = make("Part", at(0, 13, 21), Vector3.new(24, 6, 1.4), rgb(58, 134, 226), M.SmoothPlastic, current, "TitleSign")
	sign(board, "Back", "하늘섬 점프맵")
	sign(board, "Front", "하늘섬 점프맵")
end
-- 순위판 두 개
for i, info in { { "WinsBoard", "🏆 완주 순위", -17 }, { "TimeBoard", "⏱️ 최고 기록", 17 } } do
	local face = if i == 1 then -1 else 1
	local board = make("Part", at(info[3], 7, 4) * CFrame.Angles(0, face * math.rad(-62), 0), Vector3.new(13, 14, 1), rgb(36, 42, 84), M.SmoothPlastic, map, info[1])
	local gui = Instance.new("SurfaceGui")
	gui.Name = "Gui"
	gui.Face = Enum.NormalId.Back
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 40
	local function text(name, posY, height, content, color)
		local label = Instance.new("TextLabel")
		label.Name = name
		label.BackgroundTransparency = 1
		label.Position = UDim2.fromScale(0.06, posY)
		label.Size = UDim2.fromScale(0.88, height)
		label.FontFace = FONT
		label.TextScaled = true
		label.TextColor3 = color
		label.TextXAlignment = if name == "Title" then Enum.TextXAlignment.Center else Enum.TextXAlignment.Left
		label.Text = content
		label.Parent = gui
	end
	text("Title", 0.03, 0.12, info[2], GOLD)
	for row = 1, 10 do
		text(`Row{row}`, 0.17 + (row - 1) * 0.08, 0.065, `{row}. -`, rgb(255, 255, 255))
	end
	gui.Parent = board
end
z, y = 24, 0
last = { x = 0, w = 48, z0 = -24, len = 48, y = 0 }

-- 1. 첫 발걸음
plat(4, 9, 9)
coinHere()
plat(4, 9, 9, { x = 3, alt = true })
coinHere()
plat(4.5, 8, 8, { x = -3 })
plat(5, 8, 8, { rise = 1, alt = true })
coinHere()
nextStage(5)

-- 2. 통나무 건너기
local LOG = { color = THEMES[1].wood, mat = M.Wood, bare = true, h = 2 }
local function log(gap, w, len, x, rise)
	local o = table.clone(LOG)
	o.x, o.rise = x, rise or 0
	plat(gap, w, len, o)
end
log(3, 2.6, 14, 0)
coinHere()
log(3, 2.6, 12, 4)
log(3, 2.4, 12, -1, 1)
coinHere()
log(3, 2, 16, 2)
coinHere()
nextStage(4)

-- 3. 빨간색은 위험해
plat(4, 11, 50)
kill(8, 11, 1.4, 1.4)
kill(17, 11, 1.4, 1.4)
kill(27, 5.5, 6, 2, { x = -2.75 })
kill(35, 5.5, 6, 2, { x = 2.75 })
kill(43, 11, 1.4, 2)
coinHere(12.5)
coinHere(27, 3)
coinHere(35, -3)
nextStage(4)

-- 4. 하늘 계단
for i = 1, 8 do
	plat(3, 7, 5, { rise = 3, x = if i % 2 == 0 then 3 else -3, alt = i % 2 == 0 })
	if i % 3 == 0 then
		coinHere()
	end
end
coinHere()
nextStage(4, 1)

-- 5. 움직이는 발판
move(3.5, 9, 9, { 16, 0, 0 }, 6.5, { x = -8 })
plat(3.5, 8, 8)
coinHere()
move(3, 9, 9, { 0, 0, 20 }, 7)
coin(0, y + 3, z - 14)
plat(3, 8, 6, { alt = true })
move(3, 9, 9, { 0, 10, 0 }, 6)
coin(0, y + 3, z - 4.5)
nextStage(3.5)

-- ═════════════ 월드 2 · 사탕 나라 ═════════════
-- 6. 동글동글 사탕
for i, d in { 8, 7, 6.5, 6, 6, 5.5 } do
	plat(if i < 3 then 4 else 4.6, d, d, { round = true, x = ({ 0, 4, 0, -4, 0, 3 })[i], rise = if i % 2 == 0 then 1 else 0, alt = i % 2 == 0 })
	if i % 2 == 0 then
		coinHere()
	end
end
nextStage(5)

-- 7. 젤리 트램펄린
local function jelly(gap, d)
	plat(gap, d, d, { round = true, h = 1.8, color = rgb(120, 255, 170), mat = M.Neon, transparency = 0.15, attrs = { Bounce = 92 }, name = "Trampoline" })
end
jelly(3, 9)
coin(0, y + 13, z - 4.5)
plat(4, 11, 9, { rise = 14 })
jelly(3, 8)
coin(0, y + 13, z - 4)
plat(5, 11, 9, { rise = 14, alt = true })
jelly(4, 8)
jelly(12, 8)
coin(0, y + 14, z - 4)
nextStage(9, 6)

-- 8. 바삭 과자
local function cookie(gap, w, len, x, rise)
	plat(gap, w, len, { x = x, rise = rise or 0, h = 1, color = rgb(226, 170, 104), mat = M.Sand, attrs = { Fade = 0.6 }, name = "FadePlatform" })
end
for i = 1, 8 do
	cookie(3.4, 6.5, 6.5, if i % 2 == 0 then 3.5 else -3.5, if i % 4 == 0 then 1 else 0)
	if i % 3 == 0 then
		coinHere()
	end
end
coinHere()
nextStage(4)

-- 9. 초콜릿 컨베이어
plat(4, 12, 54, { color = rgb(110, 68, 48), mat = M.SmoothPlastic, attrs = { Conveyor = worldOffset(0, 0, -7) }, name = "Conveyor" })
for i = 0, 8 do -- 방향 표시 줄무늬
	deco(at(0, y + 0.02, last.z0 + 3 + i * 6), Vector3.new(10, 0.06, 1), rgb(150, 98, 68), M.SmoothPlastic)
end
kill(9, 6, 5, 1.6, { x = -3 })
kill(18, 6, 5, 1.6, { x = 3 })
kill(28, 12, 1.4, 1.4)
kill(38, 6, 5, 1.6, { x = -3 })
kill(47, 12, 1.4, 1.4)
coinHere(9, 3)
coinHere(18, -3)
coinHere(38, 3)
nextStage(4)

-- 10. 빙글빙글 막대사탕
spinner(3, 28, { { speed = 65 } })
coinHere(6)
plat(4, 7, 7, { rise = 1 })
coinHere()
spinner(4, 26, { { speed = -90 } })
coinHere(21, 6)
nextStage(4)

-- ═════════════ 월드 3 · 얼음 왕국 ═════════════
-- 11. 미끌미끌 빙판
local function ice(gap, w, len, x)
	local p = plat(gap, w, len, { x = x, mat = M.Ice, color = rgb(150, 215, 255) })
	p.CustomPhysicalProperties = roblox.PhysicalProperties.new(0.9, 0.02, 0.1, 100, 1)
end
ice(4, 6, 18, 0)
kill(9, 2, 3, 2, { x = -2 })
coinHere(9, 1.6)
ice(3.5, 6, 18, 5)
kill(9, 2, 3, 2, { x = 2 })
coinHere(9, -1.6)
ice(3.5, 5, 18, 0)
kill(9, 5, 1.2, 1.2)
coinHere(14)
nextStage(4)

-- 12. 깜빡이는 오로라
local function aurora(gap, w, group, x, rise)
	plat(gap, w, w, { x = x, rise = rise, h = 1, color = if group == 0 then rgb(110, 255, 205) else rgb(190, 140, 255), mat = M.Neon, transparency = 0.1, attrs = { BlinkOn = 2.7, BlinkOff = 1.5, Phase = group * 0.5 }, name = "BlinkPlatform" })
end
for i = 1, 7 do
	aurora(3.2, 7, i % 2, ({ 0, 4, 0, -4, 0, 4, 0 })[i], if i % 3 == 0 then 1.5 else 0)
	if i % 2 == 0 then
		coinHere()
	end
end
nextStage(4)

-- 13. 쿵쿵 얼음 기둥
plat(4, 12, 58)
for i = 0, 4 do
	local p = kill(8 + i * 10.5, 13.4, 7, 3.6, { lift = 0.3, attrs = { MoveOffset = Vector3.new(0, 11, 0), Period = 3.4 - i * 0.12, Phase = i * 0.27 } })
	p.Name = "Crusher"
	for _, x in { -7.2, 7.2 } do
		deco(at(x, y + 9.5, last.z0 + 8 + i * 10.5), Vector3.new(1, 19, 3), T.under, M.Ice)
	end
end
coinHere(13.2)
coinHere(34.2)
coinHere(55)
nextStage(4)

-- 14. 얼음 절벽 오르기
local function cliff(height, x)
	-- 사다리를 타고 올라가는 벽
	local base = y
	local truss = make("TrussPart", at(x, base + height / 2, z + 1), Vector3.new(2, height, 2), rgb(255, 214, 120), M.Metal, current, "Ladder")
	truss:AddTag("Climb")
	z += 2
	plat(0, 14, 10, { rise = height, h = height + 2 })
end
plat(4, 14, 9)
cliff(18, -4)
coinHere()
kill(-2.2, 7, 1.2, 1.4, { x = 0.5, lift = -8, attrs = { MoveOffset = worldOffset(-9, 0, 0), Period = 3.6, Phase = 0 } })
plat(4.5, 8, 6)
plat(4, 14, 9)
cliff(24, 4)
coinHere()
kill(-2.2, 6, 1.2, 1.4, { x = -3, lift = -8, attrs = { MoveOffset = worldOffset(9, 0, 0), Period = 3.4, Phase = 0.5 } })
kill(-2.2, 6, 1.2, 1.4, { x = -3, lift = -16, attrs = { MoveOffset = worldOffset(9, 0, 0), Period = 3.4, Phase = 0 } })
plat(4.5, 6, 6, { rise = 2 })
coinHere()
nextStage(4.5)

-- 15. 눈보라 뗏목
move(3.5, 8, 8, { 14, 0, 0 }, 5, { x = -7 })
plat(3.5, 7, 7)
coinHere()
local raftStart = z + 3
move(3, 10, 9, { 0, 0, 44 }, 12)
for i, x in { -3, 3, -3 } do
	local p = make("Part", at(x, y + 2.6, raftStart + 5 + i * 11.5), Vector3.new(5, 5, 1.6), KILL, M.Neon, current, "KillBrick")
	tagObstacle(p, spikeAttrs())
end
coin(3, y + 2.6, raftStart + 16.5)
coin(-3, y + 2.6, raftStart + 28)
plat(3, 8, 7)
move(3.5, 7, 7, { -14, 0, 0 }, 4.6, { x = 7 })
nextStage(3.5)

-- ═════════════ 월드 4 · 불꽃 화산 ═════════════
-- 16. 용암 징검다리
local lava = z
for i = 1, 9 do
	plat(if i < 4 then 4.6 else 5, 4.6, 4.6, { x = ({ 0, 3, -1, -4, 0, 4, 1, -3, 0 })[i], rise = ({ 0, 1, 1, -1, 1.5, 0, -1, 1.5, 0 })[i] })
	if i % 3 == 0 then
		coinHere()
	end
end
do
	local pool = make("Part", at(0, -9, (lava + z) / 2), Vector3.new(44, 1.5, z - lava + 2), rgb(255, 106, 28), M.CrackedLava, current, "Lava")
	tagObstacle(pool, spikeAttrs())
	deco(at(0, -11.5, (lava + z) / 2), Vector3.new(50, 4, z - lava + 8), rgb(60, 46, 52), M.Basalt)
end
nextStage(4.6)

-- 17. 레이저 동굴
plat(4, 13, 60)
for i = 0, 5 do
	local off = 7 + i * 9.2
	local p = kill(off, 14.6, 11, 0.5, { attrs = { BlinkOn = 1.7, BlinkOff = 1.5, Phase = (i * 0.31) % 1 } })
	p.Name = "Laser"
	for _, x in { -7.6, 7.6 } do
		deco(at(x, y + 5.5, last.z0 + off), Vector3.new(1.4, 13, 2), T.alt, M.Metal)
	end
	deco(at(0, y + 12, last.z0 + off), Vector3.new(16.6, 1.6, 2), T.alt, M.Metal)
end
coinHere(11.5)
coinHere(30)
coinHere(48.5)
nextStage(4)

-- 18. 쌍둥이 회전 칼날
spinner(3, 28, { { speed = 85 }, { speed = -60, lift = 8.2 } })
coinHere(5, -5)
plat(4.5, 6, 6, { rise = 1 })
coinHere()
spinner(4.5, 28, { { speed = 58 }, { speed = 58, angle = 90 } })
coinHere(22, 6)
nextStage(4)

-- 19. 무너지는 다리
for i = 1, 14 do
	local jump = i == 1 or i % 4 == 0
	plat(if jump then 4.4 else 0.2, 7, 5.6, { x = if i > 7 then 2 else 0, h = 1, color = if i % 2 == 0 then rgb(150, 92, 70) else rgb(130, 78, 62), mat = M.WoodPlanks, attrs = { Fade = 0.5 }, name = "FadePlatform" })
	if i % 5 == 0 then
		coinHere()
	end
end
coinHere()
nextStage(4.4)

-- 20. 마지막 시험
move(3.5, 8, 8, { 14, 0, 0 }, 4.8, { x = -7 })
plat(3.5, 7, 7)
coinHere()
aurora(3.4, 6.5, 0, 3)
aurora(3.4, 6.5, 1, -2, 1)
plat(3.6, 12, 22)
kill(6, 12, 1.4, 1.4)
kill(14, 13.6, 10, 0.5, { attrs = { BlinkOn = 1.6, BlinkOff = 1.5, Phase = 0.2 } }).Name = "Laser"
coinHere(19)
spinner(4, 26, { { speed = 80 } })
cookie(3.6, 6, 6, 3, 1)
cookie(3.6, 6, 6, -2, 1)
jelly(3.6, 9)
coin(0, y + 13, z - 4.5)

-- ═════════════ 결승점 ═════════════
do
	nextStage(0)
	local gold = make("Part", at(0, y + 13, z + 4 + 17), Vector3.new(34, 2, 34), rgb(255, 214, 92), M.SmoothPlastic, folder("Finish", stagesFolder), "FinishIsland")
	lane = at(0, y + 14, z + 4 + 17)
	padFrames[21] = lane
	deco(at(0, -3.4, 0), Vector3.new(30, 3, 30), rgb(255, 255, 255), M.Marble)
	deco(at(0, -7, 0), Vector3.new(20, 5, 20), rgb(200, 205, 225), M.Marble)
	local spawn = make("SpawnLocation", at(0, 0.1, -6), Vector3.new(16, 0.6, 14), rgb(255, 255, 255), M.Neon, padsFolder, "Checkpoint21")
	spawn.Neutral, spawn.Enabled, spawn.Duration, spawn.AllowTeamChangeOnTouch = true, true, 0, false
	spawn:SetAttribute("Stage", 21)
	spawn:AddTag("Checkpoint")
	for i, info in { { 0, 5, 7 }, { -7, 3, 6 }, { 7, 2, 6 } } do
		make("Part", at(info[1], info[2] / 2, 9), Vector3.new(info[3], info[2], 6), ({ GOLD, rgb(205, 212, 225), rgb(214, 142, 84) })[i], M.Metal, gold.Parent, "Podium")
	end
	-- 트로피
	pillar(at(0, 5.5, 9), 1, 3.4, rgb(90, 60, 50), M.Wood)
	pillar(at(0, 7.4, 9), 3, 1, GOLD, M.Metal)
	ball(at(0, 10.6, 9), 4.6, GOLD, M.Metal)
	pillar(at(0, 12, 9), 1.6, 5, GOLD, M.Metal)
	for _, x in { -13, 13 } do
		make("Part", at(x, 9, -13), Vector3.new(2, 18, 2), rgb(255, 255, 255), M.Marble, gold.Parent, "Arch")
	end
	local beam = make("Part", at(0, 17, -13), Vector3.new(26, 5, 1.6), rgb(255, 120, 60), M.SmoothPlastic, gold.Parent, "FinishSign")
	sign(beam, "Back", "🏆 완주! 🏆")
	sign(beam, "Front", "🏆 완주! 🏆")
	for i = 1, 8 do
		local a = i / 8 * math.pi * 2
		local p = pillar(at(math.cos(a) * 15.5, 3, math.sin(a) * 15.5), 6, 1.2, ({ rgb(255, 90, 90), rgb(90, 190, 255), rgb(120, 230, 120), rgb(255, 210, 80) })[i % 4 + 1], M.Neon)
		p.Name = "Firework"
		p:AddTag("Firework")
	end
	billboard(spawn, "완주!", 22, 14)
end

-- ───────────── 가운데 큰 섬 ─────────────
do
	local sum = Vector3.new()
	for i = 1, 20 do
		sum += padFrames[i].Position
	end
	world, T = 1, THEMES[1]
	local c = CFrame.new(sum / 20) * CFrame.new(0, -30, 0)
	pillar(c, 8, 150, T.top, M.Grass)
	pillar(c * CFrame.new(0, -11, 0), 14, 126, T.under, M.Ground)
	pillar(c * CFrame.new(0, -28, 0), 20, 88, T.rock, M.Slate)
	pillar(c * CFrame.new(0, -48, 0), 20, 48, T.rock, M.Slate)
	pillar(c * CFrame.new(0, -66, 0), 16, 20, T.rock, M.Slate)
	-- 하늘 나무
	pillar(c * CFrame.new(0, 44, 0), 84, 17, rgb(140, 95, 62), M.Wood)
	for i = 0, 6 do
		local a = i / 7 * math.pi * 2
		ball(c * CFrame.new(math.cos(a) * 27, 86 + (i % 3) * 7, math.sin(a) * 27), 40, if i % 2 == 0 then rgb(96, 190, 84) else rgb(126, 212, 96), M.Grass)
	end
	ball(c * CFrame.new(0, 108, 0), 54, rgb(110, 202, 90), M.Grass)
	for i = 1, 14 do
		local a, r = i / 14 * math.pi * 2, rnd(38, 66)
		tree(c * CFrame.new(math.cos(a) * r, 4, math.sin(a) * r), rnd(1.2, 2))
	end
end

-- ───────────── 저장 ─────────────
fs.writeDir("assets")
fs.writeDir("build/out")
fs.writeFile("assets/Map.rbxm", roblox.serializeModel({ map }))

local parts = {}
for _, inst in map:GetDescendants() do
	if inst:IsA("BasePart") then
		local shape = "Block"
		if inst.ClassName ~= "TrussPart" and inst.Shape then
			shape = inst.Shape.Name
		end
		local attrs = {}
		for k, v in inst:GetAttributes() do
			attrs[k] = if type(v) == "userdata" then { v.X, v.Y, v.Z } else v
		end
		table.insert(parts, {
			name = inst.Name,
			parent = inst.Parent.Name,
			class = inst.ClassName,
			shape = shape,
			size = { inst.Size.X, inst.Size.Y, inst.Size.Z },
			cf = { inst.CFrame:GetComponents() },
			color = { inst.Color.R, inst.Color.G, inst.Color.B },
			material = inst.Material.Name,
			transparency = inst.Transparency,
			collide = inst.CanCollide,
			attrs = attrs,
		})
	end
end
local pads = {}
for i, cf in padFrames do
	pads[i] = { cf:GetComponents() }
end
fs.writeFile("build/out/map.json", serde.encode("json", { parts = parts, pads = pads }))
print(`맵 생성 완료: 파트 {#parts}개, 체크포인트 {#pads}개`)
