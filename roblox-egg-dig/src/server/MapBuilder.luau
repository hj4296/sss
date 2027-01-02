--!strict
-- ============================================================
--  맵 만들기: 전부 스터드파트. 기지 3개가 서로 마주 봅니다.
-- ============================================================
local Map = {}

local V3, CF, ANG = Vector3.new, CFrame.new, CFrame.Angles
local rad = math.rad
local STUD, SMOOTH = Enum.SurfaceType.Studs, Enum.SurfaceType.Smooth
local FACES = { "TopSurface", "BottomSurface", "LeftSurface", "RightSurface", "FrontSurface", "BackSurface" }

local function hex(s: string): Color3
	return Color3.fromHex(s)
end
local function shade(c: Color3, t: number): Color3
	return if t < 0 then c:Lerp(Color3.fromRGB(22, 18, 60), -t) else c:Lerp(Color3.fromRGB(255, 246, 214), t)
end

-- 기지 크기와 위치 (다른 스크립트도 같이 사용)
Map.Layout = {
	W = 74, -- 울타리 가로
	D = 60, -- 울타리 세로
	Gap = 84, -- 기지 사이 간격
	Front = 33, -- 길 가운데에서 울타리 앞까지
	Train = 20, -- 훈련 자리
	TrainX = -20,
	Throw = 18, -- 알 던지는 자리
}
Map.Themes = {
	{ name = "빨강", main = hex("E5484D"), dark = hex("9E1F2E"), light = hex("FFB3A8") },
	{ name = "파랑", main = hex("3B82F6"), dark = hex("1B3F9C"), light = hex("B5D6FF") },
	{ name = "초록", main = hex("3FB950"), dark = hex("1C6B36"), light = hex("C2F2B8") },
	{ name = "노랑", main = hex("F7B731"), dark = hex("A86A0B"), light = hex("FFE9A8") },
	{ name = "보라", main = hex("9B5DE5"), dark = hex("552A9E"), light = hex("DEC4FF") },
	{ name = "주황", main = hex("F9823A"), dark = hex("A8440F"), light = hex("FFD2AE") },
}

-- 기지 번호 -> 가운데 기준 좌표 (앞쪽 = -Z 가 길을 바라봄)
function Map.baseCFrame(i: number): CFrame
	local col = (i - 1) % 3 - 1
	local x = col * Map.Layout.Gap
	return if i <= 3 then CF(x, 0, 0) else CF(-x, 0, 0) * ANG(0, math.pi, 0)
end
-- 울타리 안쪽 (기지 좌표): x0, z0, x1, z1
function Map.penArea(): { number }
	local L = Map.Layout
	return { -L.W / 2 + 4, L.Front + 4, L.W / 2 - 4, L.Front + L.D - 4 }
end

local function part(parent: Instance, size: Vector3, cf: CFrame, color: Color3, o: any?): BasePart
	o = o or {}
	local p = Instance.new(o.class or "Part") :: any
	p.Anchored = true
	p.Size, p.CFrame, p.Color = size, cf, color
	p.Material = if o.neon then Enum.Material.Neon else Enum.Material.Plastic
	p.Transparency = o.t or 0
	p.CanCollide = o.solid ~= false
	p.CastShadow = o.shadow ~= false
	local s = if o.smooth or o.neon then SMOOTH else STUD
	for _, f in FACES do
		p[f] = s
	end
	if o.ball then
		p.Shape = Enum.PartType.Ball
	elseif o.cyl then
		p.Shape = Enum.PartType.Cylinder
	end
	p.Name = o.name or "파트"
	p.Parent = parent
	return p
end
local function folder(parent: Instance, name: string): Instance
	local f = Instance.new("Model")
	f.Name = name
	f.Parent = parent
	return f
end
-- 모서리를 깎은 덩어리 (블록 3장)
local function chunk(parent: Instance, size: Vector3, cf: CFrame, color: Color3, cut: number, o: any?)
	part(parent, V3(size.X, size.Y - cut * 2, size.Z), cf, color, o)
	local op = table.clone(o or {})
	part(parent, V3(size.X - cut * 2, size.Y, size.Z - cut * 2), cf, shade(color, 0.07), op)
end
-- 네 면이 기울어진 지붕/산 모양
local function taper(parent: Instance, cf: CFrame, bw: number, bd: number, tw: number, td: number, h: number, color: Color3, o: any?)
	local dx, dz = (bw - tw) / 2, (bd - td) / 2
	o = o or {}
	if tw > 0.05 and td > 0.05 then
		part(parent, V3(tw, h, td), cf * CF(0, h / 2, 0), color, o)
	end
	local w = table.clone(o)
	w.class = "WedgePart"
	local c = table.clone(o)
	c.class = "CornerWedgePart"
	if dz > 0.05 and tw > 0.05 then
		part(parent, V3(tw, h, dz), cf * CF(0, h / 2, -td / 2 - dz / 2), color, w)
		part(parent, V3(tw, h, dz), cf * CF(0, h / 2, td / 2 + dz / 2) * ANG(0, math.pi, 0), color, w)
	end
	if dx > 0.05 and td > 0.05 then
		part(parent, V3(td, h, dx), cf * CF(tw / 2 + dx / 2, h / 2, 0) * ANG(0, -math.pi / 2, 0), color, w)
		part(parent, V3(td, h, dx), cf * CF(-tw / 2 - dx / 2, h / 2, 0) * ANG(0, math.pi / 2, 0), color, w)
	end
	if dx > 0.05 and dz > 0.05 then
		part(parent, V3(dx, h, dz), cf * CF(-tw / 2 - dx / 2, h / 2, td / 2 + dz / 2), color, c)
		part(parent, V3(dz, h, dx), cf * CF(tw / 2 + dx / 2, h / 2, td / 2 + dz / 2) * ANG(0, math.pi / 2, 0), color, c)
		part(parent, V3(dx, h, dz), cf * CF(tw / 2 + dx / 2, h / 2, -td / 2 - dz / 2) * ANG(0, math.pi, 0), color, c)
		part(parent, V3(dz, h, dx), cf * CF(-tw / 2 - dx / 2, h / 2, -td / 2 - dz / 2) * ANG(0, -math.pi / 2, 0), color, c)
	end
end
Map.part, Map.chunk, Map.taper, Map.shade = part, chunk, taper, shade

-- 움직이는 장식 표시 (클라이언트 Ambient 가 흔들어 줌)
local function anim(m: Instance, kind: string, pivot: CFrame): Instance
	m:SetAttribute("Anim", kind)
	m:SetAttribute("Pivot", pivot)
	return m
end

------------------------------------------------------------ 자연
local BARK, LEAF = hex("7A4B2B"), { hex("4FB04A"), hex("3E9B45"), hex("6CC24F"), hex("2F8748") }
local function tree(parent: Instance, cf: CFrame, s: number, kind: number)
	local m = folder(parent, "나무")
	local c = LEAF[kind % 4 + 1]
	if kind % 3 == 0 then -- 침엽수
		part(m, V3(1.8, 5, 1.8) * s, cf * CF(0, 2.5 * s, 0), BARK)
		local top = anim(folder(m, "잎"), "tree", cf * CF(0, 3 * s, 0))
		for i = 0, 3 do
			local w = (9.5 - i * 2) * s
			taper(top, cf * CF(0, (3.6 + i * 3.1) * s, 0) * ANG(0, rad(i * 24), 0), w, w, w * 0.35, w * 0.35, 3.9 * s, shade(hex("2E7D4F"), i * 0.07))
		end
	else -- 활엽수
		taper(m, cf, 3 * s, 3 * s, 1.7 * s, 1.7 * s, 1.6 * s, shade(BARK, -0.15))
		part(m, V3(1.7, 7, 1.7) * s, cf * CF(0, 4.5 * s, 0), BARK)
		part(m, V3(0.9, 3.4, 0.9) * s, cf * CF(1.5 * s, 6.6 * s, 0) * ANG(0, 0, rad(-42)), BARK)
		local top = anim(folder(m, "잎"), "tree", cf * CF(0, 6.5 * s, 0))
		chunk(top, V3(9.5, 5, 9) * s, cf * CF(0, 9.6 * s, 0) * ANG(0, rad(12), 0), shade(c, -0.1), 1 * s)
		chunk(top, V3(7.4, 4.4, 7.2) * s, cf * CF(0.6 * s, 13 * s, 0.3 * s) * ANG(0, rad(38), 0), c, 0.9 * s)
		chunk(top, V3(4.8, 3, 4.8) * s, cf * CF(0.2 * s, 15.8 * s, 0) * ANG(0, rad(8), 0), shade(c, 0.16), 0.7 * s)
		chunk(top, V3(4.4, 3.4, 4.4) * s, cf * CF(4.4 * s, 9 * s, -1.4 * s) * ANG(0, rad(28), 0), c, 0.7 * s)
		chunk(top, V3(4, 3, 4) * s, cf * CF(-4.3 * s, 10.3 * s, 1.5 * s) * ANG(0, rad(-20), 0), shade(c, 0.1), 0.7 * s)
	end
end
local function bush(parent: Instance, cf: CFrame, s: number, k: number)
	local m = anim(folder(parent, "덤불"), "bush", cf)
	local c = LEAF[k % 4 + 1]
	chunk(m, V3(4.4, 2.6, 3.6) * s, cf * CF(0, 1.2 * s, 0), shade(c, -0.08), 0.6 * s, { solid = false })
	chunk(m, V3(2.8, 2.2, 2.8) * s, cf * CF(1.9 * s, 1.1 * s, 0.6 * s) * ANG(0, 0.5, 0), c, 0.5 * s, { solid = false })
	chunk(m, V3(2.6, 2, 2.6) * s, cf * CF(-0.9 * s, 2.3 * s, 0.1 * s) * ANG(0, 0.3, 0), shade(c, 0.12), 0.5 * s, { solid = false })
	if k % 2 == 0 then
		for i = 1, 4 do
			part(m, V3(0.55, 0.55, 0.55) * s, cf * CF((i - 2.5) * 1.1 * s, (1.6 + (i % 2) * 1.1) * s, (-1.9 + (i % 2) * 0.35) * s), hex("FF5A6E"), { smooth = true, solid = false, shadow = false })
		end
	end
end
local function rock(parent: Instance, cf: CFrame, s: number)
	local m = folder(parent, "바위")
	local c = hex("9AA3B5")
	taper(m, cf, 4.6 * s, 4 * s, 2.6 * s, 2.2 * s, 2.7 * s, c)
	taper(m, cf * CF(2.3 * s, 0, 1 * s) * ANG(0, 0.6, 0), 3 * s, 2.6 * s, 1.5 * s, 1.3 * s, 1.5 * s, shade(c, -0.14))
	part(m, V3(1.8, 0.3, 1.6) * s, cf * CF(0, 2.75 * s, 0), hex("6CC24F"), { solid = false })
end
local FLOWER = { hex("FF6B8A"), hex("FFD34E"), hex("FFFFFF"), hex("B98CFF"), hex("FF9E4A") }
local function flower(parent: Instance, cf: CFrame, k: number)
	local m = anim(folder(parent, "꽃"), "grass", cf)
	local o = { smooth = true, solid = false, shadow = false }
	part(m, V3(0.22, 1.5, 0.22), cf * CF(0, 0.75, 0), hex("3E9B45"), o)
	part(m, V3(0.8, 0.14, 0.4), cf * CF(0.4, 0.5, 0) * ANG(0, 0, 0.5), hex("4FB04A"), o)
	local c = FLOWER[k % 5 + 1]
	part(m, V3(1.15, 0.28, 0.42), cf * CF(0, 1.6, 0), c, o)
	part(m, V3(0.42, 0.28, 1.15), cf * CF(0, 1.6, 0), c, o)
	part(m, V3(0.42, 0.36, 0.42), cf * CF(0, 1.66, 0), if k % 5 == 1 then hex("E8862E") else hex("FFD34E"), o)
end
local function grass(parent: Instance, cf: CFrame, k: number)
	local m = anim(folder(parent, "풀"), "grass", cf)
	for i = 1, 3 do
		part(m, V3(0.5, 1.1 + (i + k) % 3 * 0.35, 0.3), cf * CF((i - 2) * 0.5, 0.55, (i % 2) * 0.35) * ANG(rad((i - 2) * 5), 0, rad((2 - i) * 15)), if i == 2 then hex("7BD15A") else hex("5DB84C"), { class = "WedgePart", smooth = true, solid = false, shadow = false })
	end
end
local function mushroom(parent: Instance, cf: CFrame, s: number)
	local m = folder(parent, "버섯")
	part(m, V3(0.9, 1.5, 0.9) * s, cf * CF(0, 0.75 * s, 0), hex("FFF3DC"), { smooth = true })
	taper(m, cf * CF(0, 1.3 * s, 0), 2.8 * s, 2.8 * s, 1.5 * s, 1.5 * s, 1.1 * s, hex("E5484D"))
	part(m, V3(0.6, 0.12, 0.6) * s, cf * CF(0.2 * s, 2.44 * s, 0), hex("FFFFFF"), { smooth = true, shadow = false })
end

------------------------------------------------------------ 물건
local WOOD, WOOD2, WOODD = hex("B9783F"), hex("D39A5B"), hex("7D4B26")
local function lamp(parent: Instance, cf: CFrame, c: Color3)
	local m = folder(parent, "가로등")
	taper(m, cf, 2.6, 2.6, 1.7, 1.7, 1.1, hex("5A6074"))
	part(m, V3(0.8, 9, 0.8), cf * CF(0, 5.4, 0), hex("3E4357"))
	part(m, V3(1.3, 0.5, 1.3), cf * CF(0, 7.6, 0), hex("5A6074"), { smooth = true })
	part(m, V3(3.6, 0.7, 0.7), cf * CF(1.4, 9.8, 0), hex("3E4357"))
	local h = anim(folder(m, "등불"), "hang", cf * CF(2.7, 9.5, 0))
	part(h, V3(0.25, 0.7, 0.25), cf * CF(2.7, 9.2, 0), hex("3E4357"), { smooth = true, solid = false })
	taper(h, cf * CF(2.7, 8.3, 0), 2.2, 2.2, 0.8, 0.8, 0.8, c, { solid = false, smooth = true })
	local b = part(h, V3(1.3, 1.5, 1.3), cf * CF(2.7, 7.5, 0), hex("FFE08A"), { neon = true, solid = false, shadow = false })
	part(h, V3(1.8, 0.35, 1.8), cf * CF(2.7, 6.65, 0), c, { solid = false, smooth = true })
	local l = Instance.new("PointLight")
	l.Color, l.Range, l.Brightness = hex("FFDF9A"), 18, 0.7
	l.Parent = b
end
local function flag(parent: Instance, cf: CFrame, th: any, h: number)
	local m = folder(parent, "깃발")
	taper(m, cf, 2.4, 2.4, 1.5, 1.5, 0.9, hex("8A90A3"))
	part(m, V3(0.6, h, 0.6), cf * CF(0, h / 2, 0), hex("E9ECF5"))
	part(m, V3(1.1, 1.1, 1.1), cf * CF(0, h + 0.4, 0), hex("FFC93C"), { smooth = true })
	for i = 1, 5 do -- 천을 세로로 나눠서 물결치게
		local s = anim(folder(m, "천" .. i), "flag" .. i, cf * CF(0.3, h - 2.6, 0))
		part(s, V3(1.5, 4.2 - i * 0.16, 0.35), cf * CF(-0.35 + i * 1.5, h - 2.5, 0), if i % 2 == 0 then th.main else shade(th.main, 0.1), { solid = false })
	end
end
local function fenceRun(parent: Instance, a: Vector3, b: Vector3, base: CFrame, th: any)
	local d = b - a
	local n = math.max(1, math.round(d.Magnitude / 7.5))
	local yaw = math.atan2(-d.Z, d.X)
	local mid = base * CF((a + b) / 2) * ANG(0, yaw, 0)
	part(parent, V3(d.Magnitude + 1.8, 1.1, 1.8), mid * CF(0, 0.45, 0), th.dark)
	for i = 0, n do
		local p = base * CF(a + d * (i / n)) * ANG(0, yaw, 0)
		part(parent, V3(1.5, 4.6, 1.5), p * CF(0, 3, 0), WOOD)
		part(parent, V3(2, 0.8, 2), p * CF(0, 5.5, 0), th.main)
		part(parent, V3(1.1, 0.5, 1.1), p * CF(0, 6.1, 0), th.light, { smooth = true })
		if i < n then
			local q = base * CF(a + d * ((i + 0.5) / n)) * ANG(0, yaw, 0)
			local len = d.Magnitude / n - 1.4
			part(parent, V3(len, 1, 0.6), q * CF(0, 2.3, 0), WOOD2)
			part(parent, V3(len, 1, 0.6), q * CF(0, 4.2, 0), shade(WOOD2, 0.1))
		end
	end
end
-- 글씨판
local function textBoard(p: BasePart, face: Enum.NormalId, lines: { { any } }, name: string): SurfaceGui
	local g = Instance.new("SurfaceGui")
	g.Name = name
	g.Face = face
	g.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	g.PixelsPerStud = 40
	g.LightInfluence = 0.2
	for i, l in lines do
		local t = Instance.new("TextLabel")
		t.Name = l[1]
		t.Text = l[2]
		t.Size = UDim2.fromScale(0.94, l[4])
		t.Position = UDim2.fromScale(0.03, l[3])
		t.BackgroundTransparency = 1
		t.TextScaled = true
		t.Font = Enum.Font.FredokaOne
		t.TextColor3 = l[5] or Color3.new(1, 1, 1)
		local s = Instance.new("UIStroke")
		s.Thickness, s.Color = 5, Color3.fromRGB(40, 24, 12)
		s.Parent = t
		t.LayoutOrder = i
		t.Parent = g
	end
	g.Parent = p
	return g
end
Map.textBoard = textBoard

local function signBoard(parent: Instance, cf: CFrame, th: any): BasePart
	local m = folder(parent, "업그레이드표지판")
	for _, sx in { -1, 1 } do
		part(m, V3(1.1, 8.6, 1.1), cf * CF(sx * 4.6, 4.3, 0.4), WOODD)
		taper(m, cf * CF(sx * 4.6, 8.6, 0.4), 1.5, 1.5, 0.2, 0.2, 1.2, th.main, { smooth = true })
		taper(m, cf * CF(sx * 4.6, 0, 0.4), 2.4, 2.4, 1.3, 1.3, 1, hex("8D93A6"))
	end
	local b = part(m, V3(10.4, 5.4, 0.7), cf * CF(0, 5.4, 0), WOOD2, { name = "판", smooth = true })
	part(m, V3(11.2, 0.7, 1.1), cf * CF(0, 8.3, 0), WOOD)
	part(m, V3(11.2, 0.7, 1.1), cf * CF(0, 2.5, 0), WOOD)
	part(m, V3(3, 1.6, 0.5), cf * CF(0, 9.1, 0.1), th.main, { smooth = true })
	part(m, V3(0.5, 0.9, 0.3), cf * CF(0, 9, -0.25), Color3.new(1, 1, 1), { smooth = true })
	part(m, V3(1.1, 0.4, 0.3), cf * CF(0, 9.45, -0.25), Color3.new(1, 1, 1), { smooth = true })
	return b
end
local function hay(parent: Instance, cf: CFrame)
	local m = folder(parent, "건초")
	local c = hex("F0C45A")
	part(m, V3(5, 2.6, 3), cf * CF(0, 1.3, 0), c)
	part(m, V3(0.5, 2.75, 3.15), cf * CF(-1.3, 1.3, 0), hex("B8642E"), { smooth = true })
	part(m, V3(0.5, 2.75, 3.15), cf * CF(1.3, 1.3, 0), hex("B8642E"), { smooth = true })
end
local function trough(parent: Instance, cf: CFrame)
	local m = folder(parent, "물통")
	part(m, V3(8, 0.5, 3.6), cf * CF(0, 0.3, 0), WOODD)
	for _, z in { -1.6, 1.6 } do
		part(m, V3(8, 1.7, 0.5), cf * CF(0, 1.1, z), WOOD)
	end
	for _, x in { -3.9, 3.9 } do
		part(m, V3(0.5, 2, 3.7), cf * CF(x, 1.1, 0), WOODD)
	end
	local w = part(m, V3(7.4, 0.3, 2.8), cf * CF(0, 1.45, 0), hex("5CC8F5"), { smooth = true, t = 0.15, shadow = false })
	anim(w, "water", w.CFrame)
end
local function bowl(parent: Instance, cf: CFrame, c: Color3)
	local m = folder(parent, "밥그릇")
	taper(m, cf * CF(0, 1, 0) * ANG(math.pi, 0, 0), 2.6, 2.6, 3.4, 3.4, 1, c, { smooth = true })
	for i = 1, 5 do
		part(m, V3(0.7, 0.6, 0.7), cf * CF(math.cos(i * 1.3) * 0.7, 1.1 + (i % 2) * 0.15, math.sin(i * 1.3) * 0.7) * ANG(i, i, 0), hex("A3602E"), { smooth = true, shadow = false })
	end
end
-- 입구 아치
local function arch(parent: Instance, cf: CFrame, th: any): BasePart
	local m = folder(parent, "입구")
	for _, sx in { -1, 1 } do
		taper(m, cf * CF(sx * 9.6, 0, 0), 4.6, 4.6, 3.2, 3.2, 1.6, hex("8D93A6"))
		part(m, V3(2.6, 11, 2.6), cf * CF(sx * 9.6, 6.6, 0), WOOD)
		part(m, V3(3, 1, 3), cf * CF(sx * 9.6, 5, 0), th.main, { smooth = true })
		part(m, V3(3.4, 0.9, 3.4), cf * CF(sx * 9.6, 12.3, 0), th.dark, { smooth = true })
		local fl = anim(folder(m, "불꽃"), "flame", cf * CF(sx * 9.6, 12.8, 0))
		taper(fl, cf * CF(sx * 9.6, 12.8, 0), 1.9, 1.9, 0.1, 0.1, 2.8, hex("FF9A2E"), { neon = true, solid = false, shadow = false })
		taper(fl, cf * CF(sx * 9.6, 12.8, 0) * ANG(0, 0.8, 0), 1.3, 1.3, 0.1, 0.1, 3.5, hex("FFD84D"), { neon = true, solid = false, shadow = false })
	end
	part(m, V3(23, 1.1, 1.6), cf * CF(0, 11, 0), WOODD)
	local b = part(m, V3(17, 4.4, 1), cf * CF(0, 14, -0.2), th.main, { name = "이름판", smooth = true })
	part(m, V3(18.2, 0.8, 1.5), cf * CF(0, 16.4, -0.1), th.dark)
	part(m, V3(18.2, 0.8, 1.5), cf * CF(0, 11.7, -0.1), th.dark)
	for _, sx in { -1, 1 } do
		part(m, V3(0.9, 5.2, 1.5), cf * CF(sx * 8.9, 14, -0.1), th.dark)
	end
	return b
end

------------------------------------------------------------ 기지
function Map.buildBase(parent: Instance, i: number): Instance
	local L, th = Map.Layout, Map.Themes[i]
	local cf = Map.baseCFrame(i)
	local rng = Random.new(i * 97)
	local m = folder(parent, "Base" .. i)
	local x, z0, z1 = L.W / 2, L.Front, L.Front + L.D
	-- 바닥: 흙 + 테두리 + 색 다른 타일
	part(m, V3(L.W + 5, 0.6, L.D + 5), cf * CF(0, 0.3, (z0 + z1) / 2), hex("A9855A"), { name = "테두리" })
	part(m, V3(L.W, 0.7, L.D), cf * CF(0, 0.38, (z0 + z1) / 2), hex("E3C48C"), { name = "바닥" })
	for k = 1, 8 do
		local s = rng:NextNumber(7, 14)
		part(m, V3(s, 0.08, s * rng:NextNumber(0.6, 1)), cf * CF(rng:NextNumber(-x + 9, x - 9), 0.76, rng:NextNumber(z0 + 9, z1 - 9)), shade(hex("E3C48C"), if k % 2 == 0 then -0.07 else 0.16), { solid = false, shadow = false })
	end
	-- 울타리 (앞은 가운데가 입구)
	local f = folder(m, "울타리")
	fenceRun(f, V3(-x, 0.5, z0), V3(-11, 0.5, z0), cf, th)
	fenceRun(f, V3(11, 0.5, z0), V3(x, 0.5, z0), cf, th)
	fenceRun(f, V3(-x, 0.5, z0), V3(-x, 0.5, z1), cf * CF(), th)
	fenceRun(f, V3(x, 0.5, z0), V3(x, 0.5, z1), cf, th)
	fenceRun(f, V3(-x, 0.5, z1), V3(x, 0.5, z1), cf, th)
	local plate = arch(m, cf * CF(0, 0.5, z0), th)
	plate:SetAttribute("Role", "NamePlate")
	textBoard(plate, Enum.NormalId.Front, { { "Name", "빈 기지", 0.08, 0.84 } }, "Gui")
	local sign = signBoard(m, cf * CF(20, 0, z0 - 7), th)
	sign:SetAttribute("Role", "UpgradeSign")
	textBoard(sign, Enum.NormalId.Front, {
		{ "Title", "기지 업그레이드", 0.05, 0.25, hex("FFE27A") },
		{ "Level", "레벨 0 · 5마리", 0.32, 0.26 },
		{ "Cost", "$100", 0.62, 0.3, hex("8CFF9B") },
	}, "Gui")
		-- 안쪽 장식
	trough(m, cf * CF(-x + 7, 0.7, z1 - 4))
	bowl(m, cf * CF(-x + 14, 0.7, z1 - 4), th.main)
	hay(m, cf * CF(x - 6, 0.7, z1 - 4) * ANG(0, 0.12, 0))
	hay(m, cf * CF(x - 6.5, 3.3, z1 - 4) * ANG(0, -0.15, 0))
	for _, sx in { -1, 1 } do
		flag(m, cf * CF(sx * (x - 1.5), 0.4, z0 - 4), th, 14)
	end
	-- 둘레 풀과 꽃
	for k = 1, 12 do
		local side = k % 3
		local p = if side == 0 then V3(rng:NextNumber(-x, x), 0, z1 + rng:NextNumber(4, 7)) elseif side == 1 then V3(-x - rng:NextNumber(2.5, 4), 0, rng:NextNumber(z0, z1)) else V3(x + rng:NextNumber(2.5, 4), 0, rng:NextNumber(z0, z1))
		if k % 2 == 0 then
			flower(m, cf * CF(p) * ANG(0, k, 0), k)
		else
			grass(m, cf * CF(p) * ANG(0, k, 0), k)
		end
	end
	for k = 1, 3 do
		bush(m, cf * CF(-x + k * 9, 0, z1 + 5) * ANG(0, k, 0), 0.9 + (k % 3) * 0.2, k)
		bush(m, cf * CF(x - k * 9, 0, z1 + 5) * ANG(0, k, 0), 0.9 + (k % 3) * 0.2, k + 1)
	end
	-- 훈련 자리
	local t = folder(m, "훈련장")
	local tc = cf * CF(L.TrainX, 0, L.Train)
	part(t, V3(14, 0.7, 13), tc * CF(0, 0.2, 0), hex("4A5068"))
	part(t, V3(12.4, 0.8, 11.4), tc * CF(0, 0.25, 0), th.main, { name = "TrainPad" })
	part(t, V3(7.5, 0.85, 6.5), tc * CF(0, 0.27, 0), th.light)
	for _, sx in { -1, 1 } do -- 덤벨 거치대
		part(t, V3(0.9, 4.2, 3.4), tc * CF(sx * 4.2, 2.1, 7.6), hex("4A5068"))
	end
	for r = 0, 1 do
		part(t, V3(9, 0.6, 1.5), tc * CF(0, 1.5 + r * 1.9, 7.2 + r * 0.7) * ANG(rad(-14), 0, 0), hex("6A7088"))
		for k = -1, 1 do
			local dc = tc * CF(k * 2.9, 2.3 + r * 1.9, 7.1 + r * 0.7)
			part(t, V3(1.7, 0.35, 0.35), dc, hex("C7CCDA"), { smooth = true })
			for _, sx in { -1, 1 } do
				part(t, V3(0.55, 1.15, 1.15), dc * CF(sx * 0.75, 0, 0), if r == 0 then th.dark else hex("2E3346"), { smooth = true })
			end
		end
	end
	-- 알 던지는 자리
	local h = folder(m, "던지는곳")
	local hc = cf * CF(0, 0, L.Throw)
	part(h, V3(17, 0.6, 17), hc * CF(0, 0.1, 0), hex("8D93A6"))
	part(h, V3(15, 0.7, 15), hc * CF(0, 0.15, 0), hex("B9C0D0"))
	local hole = part(h, V3(10, 0.5, 10), hc * CF(0, 0.32, 0), hex("8A5A34"), { name = "DigSpot" })
	hole:SetAttribute("Role", "DigSpot")
	for k = 0, 7 do -- 둘레 돌
		local a = k * math.pi / 4 + 0.39
		taper(h, hc * CF(math.cos(a) * 6.5, 0.4, math.sin(a) * 6.5) * ANG(0, k, 0), 2.1, 1.9, 1.3, 1.1, 1.2 + (k % 2) * 0.4, if k % 2 == 0 then hex("9AA3B5") else hex("7F889C"))
	end
	-- 길
	part(m, V3(11, 0.3, L.Front - L.Throw - 8), cf * CF(0, 0.06, (L.Front + L.Throw + 8) / 2), hex("D9CDB4"), { name = "길" })
	return m
end

------------------------------------------------------------ 가운데 광장
local function dumbbellShop(parent: Instance, cf: CFrame)
	local m = folder(parent, "덤벨상점")
	part(m, V3(26, 1, 16), cf * CF(0, 0.5, 0), hex("8D93A6"))
	part(m, V3(24, 1.1, 14), cf * CF(0, 0.55, 0), hex("B9C0D0"))
	part(m, V3(20, 3.4, 2.6), cf * CF(0, 2.7, -4), WOOD)
	part(m, V3(21.4, 0.7, 3.6), cf * CF(0, 4.7, -4.1), WOOD2)
	for k = -3, 3 do
		part(m, V3(0.5, 3.4, 0.3), cf * CF(k * 2.9, 2.7, -5.4), WOODD, { smooth = true })
	end
	for _, sx in { -1, 1 } do
		part(m, V3(1.2, 13, 1.2), cf * CF(sx * 10.6, 7, -4.4), WOODD)
		part(m, V3(1.2, 13, 1.2), cf * CF(sx * 10.6, 7, 5), WOODD)
	end
	part(m, V3(21, 11, 0.8), cf * CF(0, 6.5, 5.2), hex("F4E3C3"))
	-- 줄무늬 천막
	for k = -4, 4 do
		local c = if k % 2 == 0 then hex("E5484D") else hex("FFF6E2")
		part(m, V3(2.8, 0.7, 14.4), cf * CF(k * 2.8, 13.6, -0.6) * ANG(rad(-9), 0, 0), c)
		local s = anim(folder(m, "천막끝"), "hang", cf * CF(k * 2.8, 12.4, -7.7))
		part(s, V3(2.7, 1.9, 0.4), cf * CF(k * 2.8, 11.6, -7.75), c, { solid = false })
		part(s, V3(1.7, 0.7, 0.4), cf * CF(k * 2.8, 10.4, -7.75), c, { solid = false, smooth = true })
	end
	local b = part(m, V3(17, 4, 0.9), cf * CF(0, 17, -5.6), hex("3A3F58"), { smooth = true, name = "간판" })
	part(m, V3(18, 0.7, 1.3), cf * CF(0, 19.2, -5.6), hex("FFC93C"), { smooth = true })
	part(m, V3(18, 0.7, 1.3), cf * CF(0, 14.8, -5.6), hex("FFC93C"), { smooth = true })
	textBoard(b, Enum.NormalId.Front, { { "T", "덤벨 상점", 0.06, 0.88, hex("FFE27A") } }, "Gui")
	-- 거대한 덤벨 간판
	local d = anim(folder(m, "큰덤벨"), "spin", cf * CF(0, 24.5, -2))
	part(d, V3(8, 1.1, 1.1), cf * CF(0, 24.5, -2), hex("DDE2EE"), { smooth = true, solid = false })
	for _, sx in { -1, 1 } do
		part(d, V3(1.5, 5, 5), cf * CF(sx * 3.2, 24.5, -2), hex("FFC93C"), { solid = false })
		part(d, V3(1.3, 3.6, 3.6), cf * CF(sx * 4.5, 24.5, -2), hex("F08A24"), { solid = false })
	end
	-- 진열된 덤벨
	for k = -2, 2 do
		local dc = cf * CF(k * 3.6, 5.7, -4.1)
		local cols = { hex("C78A4E"), hex("FF5A6E"), hex("FFD04A"), hex("4CC9F0"), hex("B15CFF") }
		part(m, V3(2, 0.4, 0.4), dc, hex("E9ECF5"), { smooth = true })
		for _, sx in { -1, 1 } do
			part(m, V3(0.7, 1.4, 1.4), dc * CF(sx * 0.9, 0, 0), cols[k + 3], { smooth = true, neon = k >= 1 })
		end
	end
	-- 점원 (스터드 고릴라 대신 블록 사람)
	local n = anim(folder(m, "점원"), "npc", cf * CF(0, 1.1, -0.5))
	local nc = cf * CF(0, 1.1, -0.5)
	part(n, V3(2.2, 2.2, 1.2), nc * CF(0, 3.4, 0), hex("3A3F58"))
	part(n, V3(1, 2.3, 1), nc * CF(-0.6, 1.2, 0), hex("2B2F45"))
	part(n, V3(1, 2.3, 1), nc * CF(0.6, 1.2, 0), hex("2B2F45"))
	part(n, V3(1.1, 2.3, 1.1), nc * CF(-1.7, 3.6, 0) * ANG(0, 0, rad(-18)), hex("F2B98A"))
	part(n, V3(1.1, 2.3, 1.1), nc * CF(1.7, 3.6, 0) * ANG(0, 0, rad(18)), hex("F2B98A"))
	part(n, V3(1.7, 1.7, 1.6), nc * CF(0, 5.4, 0), hex("F2B98A"), { smooth = true })
	part(n, V3(1.9, 0.5, 1.8), nc * CF(0, 6, 0), hex("E5484D"), { smooth = true })
	part(n, V3(0.3, 0.42, 0.1), nc * CF(-0.35, 5.45, -0.83), hex("1B1626"), { smooth = true })
	part(n, V3(0.3, 0.42, 0.1), nc * CF(0.35, 5.45, -0.83), hex("1B1626"), { smooth = true })
	part(n, V3(0.9, 0.24, 0.1), nc * CF(0, 4.95, -0.83), hex("6B3A22"), { smooth = true })
end
local function statue(parent: Instance, cf: CFrame)
	local m = folder(parent, "알동상")
	part(m, V3(13, 1, 13), cf * CF(0, 0.5, 0), hex("8D93A6"))
	part(m, V3(11, 1.2, 11), cf * CF(0, 0.7, 0), hex("D5DAE6"))
	local e = anim(folder(m, "큰알"), "egg", cf * CF(0, 1.3, 0))
	local c, o = hex("FFF3DC"), { solid = false }
	local R = { { 3.4, 0 }, { 5.6, 1.3 }, { 6.8, 3.2 }, { 6.8, 4.9 }, { 5.9, 6.9 }, { 4.2, 8.7 }, { 2, 9.9 } }
	for k = 1, #R - 1 do
		local a, b = R[k], R[k + 1]
		for t = 0, 1 do -- 45도 돌린 두 겹으로 둥글게
			local f = 0.93
			local base = cf * CF(0, 1.3 + a[2], 0) * ANG(0, t * math.pi / 4, 0)
			if b[1] >= a[1] then
				taper(e, base * CF(0, b[2] - a[2], 0) * ANG(math.pi, 0, 0), b[1] * f, b[1] * f, a[1] * f, a[1] * f, b[2] - a[2], if k % 2 == 0 then shade(c, 0.05) else c, o)
			else
				taper(e, base, a[1] * f, a[1] * f, b[1] * f, b[1] * f, b[2] - a[2], if k % 2 == 0 then shade(c, 0.05) else c, o)
			end
		end
	end
	for k = 0, 7 do
		part(e, V3(1.3, 1.1, 0.4), cf * ANG(0, k * math.pi / 4, 0) * CF(0, 5.3 + (k % 2) * 0.9, -3.25), if k % 2 == 0 then hex("FFC93C") else hex("F9823A"), { smooth = true, solid = false })
	end
end
-- 맵 둘레: 높은 갈색 흙벽 + 위에 덮인 연두색 잔디
local DIRT = { hex("9A6238"), hex("8D5831"), hex("A56C40") }
local LIME, LIME2, LIMED = hex("8EE04A"), hex("7BD23E"), hex("5FB632")
local function cliffSide(parent: Instance, cf: CFrame, len: number, rng: any)
	-- cf: 벽 안쪽 면 가운데, 앞(-Z)이 맵 안쪽
	local x = -len / 2
	local k = 0
	while x < len / 2 - 0.5 do
		k += 1
		local w = math.min(rng:NextInteger(5, 8) * 2, len / 2 - x)
		if len / 2 - x - w < 6 then
			w = len / 2 - x
		end
		local out = (k % 3) * 1.5 + rng:NextInteger(0, 1) -- 들쭉날쭉
		local h = 34 + (k % 2) * 3 + rng:NextInteger(0, 2) * 2
		local c = cf * CF(x + w / 2, 0, 0)
		local d = DIRT[k % 3 + 1]
		part(parent, V3(w, h, 16), c * CF(0, h / 2, 8 - out), d)
		part(parent, V3(w, 7, 17), c * CF(0, 3.5, 7.9 - out), shade(d, -0.2)) -- 아래쪽은 진하게
		part(parent, V3(w, 2, 16.6), c * CF(0, h * 0.55 + (k % 3) * 3, 8 - out), shade(d, 0.1)) -- 지층 줄
		if k % 2 == 0 then -- 박힌 돌
			part(parent, V3(4, 3, 1.4), c * CF((k % 3 - 1) * 2.5, 12 + (k % 5) * 3, -out - 0.4), shade(d, -0.14))
		end
		if k % 3 == 1 then
			part(parent, V3(3, 2, 1.2), c * CF(-(k % 2) * 2, 20 + (k % 4) * 2, -out - 0.3), shade(d, 0.14))
		end
		-- 잔디 뚜껑
		local g = if k % 2 == 0 then LIME else LIME2
		part(parent, V3(w, 3, 19), c * CF(0, h + 1.4, 7.6 - out), g)
		part(parent, V3(w, 1.2, 18), c * CF(0, h - 0.5, 7.5 - out), LIMED)
		-- 흘러내리는 잔디
		local n = math.max(2, math.floor(w / 4))
		local sw = w / n
		for i = 1, n do
			local l = 2 + ((i * 7 + k * 5) % 4) * 1.5
			part(parent, V3(sw, l, 1.6), c * CF(-w / 2 + (i - 0.5) * sw, h - l / 2 + 0.2, -1.3 - out), if (i + k) % 2 == 0 then g else LIMED, { solid = false })
		end
		x += w
	end
end
local function cliffs(parent: Instance, rng: any)
	local m = folder(parent, "흙벽")
	local X, Z = 140, 106
	cliffSide(m, CF(0, 0, Z), X * 2, rng)
	cliffSide(m, CF(0, 0, -Z) * ANG(0, math.pi, 0), X * 2, rng)
	cliffSide(m, CF(X, 0, 0) * ANG(0, math.pi / 2, 0), Z * 2, rng)
	cliffSide(m, CF(-X, 0, 0) * ANG(0, -math.pi / 2, 0), Z * 2, rng)
	for _, sx in { -1, 1 } do -- 모서리 기둥
		for _, sz in { -1, 1 } do
			local c = CF(sx * (X + 4), 0, sz * (Z + 4))
			part(m, V3(20, 44, 20), c * CF(0, 22, 0), DIRT[1])
			part(m, V3(21, 8, 21), c * CF(0, 4, 0), shade(DIRT[1], -0.2))
			part(m, V3(23, 3.2, 23), c * CF(0, 45.4, 0), LIME)
			part(m, V3(22, 2.4, 22), c * CF(0, 43, 0), LIMED)
			tree(m, c * CF(0, 46.8, 0), 1.3, 4)
		end
	end
	-- 벽 위 나무와 덤불
	for k = -4, 4 do
		for _, sz in { -1, 1 } do
			local c = CF(k * 29 + rng:NextNumber(-6, 6), 39.6, sz * (Z + 9)) * ANG(0, k, 0)
			if k % 2 == 0 then
				tree(m, c, rng:NextNumber(1, 1.4), k + 9)
			else
				bush(m, c, 1.5, k + 8)
			end
		end
	end
	for k = -3, 3 do
		for _, sx in { -1, 1 } do
			local c = CF(sx * (X + 9), 39.6, k * 28 + rng:NextNumber(-5, 5)) * ANG(0, k, 0)
			if k % 2 == 0 then
				tree(m, c, rng:NextNumber(1, 1.4), k + 7)
			else
				bush(m, c, 1.5, k + 8)
			end
		end
	end
end
local function cloud(parent: Instance, cf: CFrame, s: number)
	local m = anim(folder(parent, "구름"), "cloud", cf)
	local o = { smooth = true, solid = false, shadow = false }
	local c = hex("FFFFFF")
	part(m, V3(30, 6, 16) * s, cf, c, o)
	part(m, V3(18, 7, 13) * s, cf * CF(-3 * s, 4.5 * s, 0), c, o)
	part(m, V3(11, 5, 10) * s, cf * CF(9 * s, 3.5 * s, 2 * s), hex("F3F8FF"), o)
	part(m, V3(12, 4, 11) * s, cf * CF(-15 * s, -0.5 * s, 1 * s), hex("F3F8FF"), o)
end

function Map.build(parent: Instance): Instance
	local root = folder(parent, "Map")
	local rng = Random.new(7)
	local G1, G2 = hex("6FD14F"), hex("63C445")
	local ground = part(root, V3(320, 4, 250), CF(0, -2, 0), G1, { name = "Ground" })
	ground:SetAttribute("Role", "Ground")
	for gx = -8, 8 do -- 체크무늬 잔디
		for gz = -7, 7 do
			if (gx + gz) % 2 == 0 then
				part(root, V3(16, 0.08, 16), CF(gx * 16, 0.02, gz * 16), G2, { solid = false, shadow = false })
			end
		end
	end
	-- 가운데 길
	part(root, V3(252, 0.24, 15), CF(0, 0.1, 0), hex("C9BC9F"))
	part(root, V3(252, 0.28, 12), CF(0, 0.12, 0), hex("F0E4C8"))
	for i = 1, 6 do
		Map.buildBase(root, i)
	end
	statue(root, CF(0, 0, 0))
	local mid = Map.Layout.Gap / 2
	dumbbellShop(root, CF(mid, 0, 1))
	dumbbellShop(root, CF(-mid, 0, -1) * ANG(0, math.pi, 0))
	for _, sx in { -1, 1 } do
		for _, sz in { -1, 1 } do
			lamp(root, CF(sx * (mid - 20), 0, sz * 9) * ANG(0, if sx > 0 then 0 else math.pi, 0), hex("FFC93C"))
		end
	end
	local nature = folder(root, "자연")
	local n = 0
	for k = 1, 210 do
		local x, z = rng:NextNumber(-134, 134), rng:NextNumber(-101, 101)
		if math.abs(z) > 98 or math.abs(x) > 128 or (math.abs(x) > 126 and math.abs(z) < 30) then
			n += 1
			local cf = CF(x, 0, z) * ANG(0, rng:NextNumber(0, 6.28), 0)
			if n % 7 == 1 then
				bush(nature, cf, rng:NextNumber(0.8, 1.3), n)
			elseif n % 11 == 2 then
				rock(nature, cf, rng:NextNumber(0.7, 1.4))
			elseif n % 9 == 3 then
				mushroom(nature, cf, rng:NextNumber(0.7, 1.2))
			elseif n % 2 == 0 then
				flower(nature, cf, n)
			else
				grass(nature, cf, n)
			end
		end
	end
	cliffs(root, rng)
	local sky = folder(root, "하늘")
	for k = 1, 10 do
		cloud(sky, CF(rng:NextNumber(-300, 300), rng:NextNumber(110, 170), rng:NextNumber(-240, 240)) * ANG(0, rng:NextNumber(-0.4, 0.4), 0), rng:NextNumber(0.7, 1.3))
	end
	return root
end

return Map
