--!strict
-- ============================================================
--  펫 모델 조립기: PetData 한 줄을 스터드 블록 모델로 만들어 줍니다.
--  모델의 발바닥이 y=0, 얼굴은 -Z 방향입니다.
--  움직이는 부위(Head, WingL, Tail ...)는 Motor6D 로 연결되고 PetAnimator 가 움직입니다.
-- ============================================================
local Config = require(script.Parent.Config)
local PetData = require(script.Parent.PetData)

local V = Vector3.new
local CF = CFrame.new
local rad = math.rad

local function ang(x: number, y: number, z: number): CFrame
	return CFrame.Angles(rad(x), rad(y), rad(z))
end
local function rgb(r: number, g: number, b: number): Color3
	return Color3.fromRGB(r, g, b)
end

local WHITE = rgb(255, 255, 255)
local BLACK = rgb(24, 24, 32)
local GOLD = rgb(255, 206, 52)
local BLUSH = rgb(255, 140, 160)

type Box = { cf: CFrame, size: Vector3, group: string }
type PartOpts = { shape: Enum.PartType?, neon: boolean?, trans: number?, keep: boolean? }

type Ctx = {
	model: Model,
	scale: number,
	groups: { [string]: BasePart },
	mutation: number,
	rng: Random,
	parts: number,
	c1: Color3,
	c2: Color3,
	c3: Color3,
	opts: { [string]: string },
	rarity: number,
	trans: number,
}

local PetBuilder = {}

local function mutate(ctx: Ctx, color: Color3, y: number): Color3
	if ctx.mutation == 1 then
		return color:Lerp(rgb(112, 205, 40), 0.62):Lerp(BLACK, 0.06)
	elseif ctx.mutation == 2 then
		local t = math.clamp(y / 5, 0, 1)
		local sky = if t < 0.5 then rgb(44, 30, 120):Lerp(rgb(124, 58, 214), t * 2) else rgb(124, 58, 214):Lerp(rgb(255, 128, 226), t * 2 - 1)
		return sky:Lerp(color, 0.22)
	elseif ctx.mutation == 3 then
		local lum = color.R * 0.3 + color.G * 0.59 + color.B * 0.11
		return rgb(196, 128, 8):Lerp(rgb(255, 232, 112), lum)
	end
	return color
end

local function groupOf(ctx: Ctx, name: string, pivot: CFrame, parent: string?): BasePart
	local existing = ctx.groups[name]
	if existing then
		return existing
	end
	local s = ctx.scale
	local p = Instance.new("Part")
	p.Name = "G_" .. name
	p.Size = V(0.2, 0.2, 0.2)
	p.Transparency = 1
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Massless = true
	p.CastShadow = false
	p.Anchored = name == "Root"
	p.CFrame = pivot.Rotation + pivot.Position * s
	p.Parent = ctx.model
	ctx.groups[name] = p
	if name ~= "Root" then
		local base = ctx.groups[parent or "Root"]
		local m = Instance.new("Motor6D")
		m.Name = "M_" .. name
		m.Part0 = base
		m.Part1 = p
		m.C0 = base.CFrame:ToObjectSpace(p.CFrame)
		m.Parent = p
	end
	return p
end

local function part(ctx: Ctx, group: string, size: Vector3, cf: CFrame, color: Color3, o: PartOpts?): Part
	local opts: PartOpts = o or {}
	local s = ctx.scale
	local p = Instance.new("Part")
	p.Name = "B"
	p.Shape = opts.shape or Enum.PartType.Block
	p.Size = V(math.max(0.05, size.X * s), math.max(0.05, size.Y * s), math.max(0.05, size.Z * s))
	p.CFrame = cf.Rotation + cf.Position * s
	p.Color = if opts.keep then color else mutate(ctx, color, cf.Position.Y)
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Massless = true
	p.Anchored = false
	p.Transparency = opts.trans or 0
	if opts.neon then
		p.Material = Enum.Material.Neon
		p.CastShadow = false
	else
		p.Material = Enum.Material.Plastic
		if ctx.mutation == 3 then
			p.Reflectance = 0.18
		end
		local studs = Enum.SurfaceType.Studs
		p.TopSurface = studs
		p.BottomSurface = studs
		p.LeftSurface = studs
		p.RightSurface = studs
		p.FrontSurface = studs
		p.BackSurface = studs
	end
	p.Parent = ctx.model
	local root = ctx.groups[group]
	local w = Instance.new("WeldConstraint")
	w.Part0 = root
	w.Part1 = p
	w.Parent = p
	ctx.parts += 1
	return p
end

-- 얇은 장식(눈, 입 등)은 스터드 없이 매끈하게
local function flat(ctx: Ctx, group: string, size: Vector3, cf: CFrame, color: Color3, neon: boolean?): Part
	local p = part(ctx, group, size, cf, color, { keep = true, neon = neon })
	p.Material = if neon then Enum.Material.Neon else Enum.Material.SmoothPlastic
	local smooth = Enum.SurfaceType.Smooth
	p.TopSurface = smooth
	p.BottomSurface = smooth
	p.LeftSurface = smooth
	p.RightSurface = smooth
	p.FrontSurface = smooth
	p.BackSurface = smooth
	p.CastShadow = false
	return p
end

-- 박스 표면 위의 위치: fx,fy,fz 는 -1..1
local function at(box: Box, fx: number, fy: number, fz: number, ox: number?, oy: number?, oz: number?): CFrame
	local h = box.size / 2
	return box.cf * CF(fx * h.X + (ox or 0), fy * h.Y + (oy or 0), fz * h.Z + (oz or 0))
end

-- ============================================================
--  몸 종류
-- ============================================================
local Bodies: { [string]: (Ctx) -> (Box, Box) } = {}

local function legPair(ctx: Ctx, w: number, h: number, x: number, z1: number, z2: number, foot: Color3?)
	groupOf(ctx, "LegA", CF(0, h, 0))
	groupOf(ctx, "LegB", CF(0, h, 0))
	local function leg(g: string, lx: number, lz: number)
		part(ctx, g, V(w, h, w), CF(lx, h / 2, lz), ctx.c1)
		part(ctx, g, V(w + 0.08, h * 0.32, w + 0.16), CF(lx, h * 0.16, lz - 0.05), foot or ctx.c3)
	end
	leg("LegA", -x, z1)
	leg("LegB", x, z1)
	if z2 ~= z1 then
		leg("LegB", -x, z2)
		leg("LegA", x, z2)
	end
end

function Bodies.quad(ctx)
	local mode = ctx.opts.legs
	local lh = if mode == "low" then 0.5 elseif mode == "high" then 1.45 else 0.85
	groupOf(ctx, "Body", CF(0, lh, 0))
	legPair(ctx, 0.62, lh + 0.1, 0.66, -0.85, 0.95)
	local torso: Box = { cf = CF(0, lh + 0.8, 0.05), size = V(2, 1.6, 2.7), group = "Body" }
	part(ctx, "Body", torso.size, torso.cf, ctx.c1)
	part(ctx, "Body", V(1.7, 1.75, 2.3), torso.cf * CF(0, 0.02, 0), ctx.c1)
	local headY, headZ = lh + 1.95, -1.6
	if ctx.opts.neck then
		part(ctx, "Body", V(0.9, 2.2, 0.9), CF(0, lh + 2.2, -1.05) * ang(-8, 0, 0), ctx.c1)
		headY, headZ = lh + 3.5, -1.5
	end
	groupOf(ctx, "Head", CF(0, headY - 0.5, headZ + 0.5), "Body")
	local head: Box = { cf = CF(0, headY, headZ), size = V(1.8, 1.6, 1.5), group = "Head" }
	part(ctx, "Head", head.size, head.cf, ctx.c1)
	return head, torso
end

function Bodies.biped(ctx)
	local lh = 0.8
	groupOf(ctx, "Body", CF(0, lh, 0))
	local mermaid = ctx.opts.tail == "mermaid"
	if not mermaid then
		legPair(ctx, 0.72, lh + 0.1, 0.46, 0, 0)
	end
	local torso: Box = { cf = CF(0, lh + 0.85, 0), size = V(1.8, 1.7, 1.25), group = "Body" }
	part(ctx, "Body", torso.size, torso.cf, ctx.c1)
	groupOf(ctx, "Head", CF(0, lh + 1.7, 0), "Body")
	local head: Box = { cf = CF(0, lh + 2.55, -0.05), size = V(2, 1.75, 1.7), group = "Head" }
	part(ctx, "Head", head.size, head.cf, ctx.c1)
	for _, side in { -1, 1 } do
		local g = if side < 0 then "ArmL" else "ArmR"
		groupOf(ctx, g, CF(side * 1.05, lh + 1.5, 0), "Body")
		local up = ctx.opts.arms ~= nil
		local a = if up then CF(side * 1.2, lh + 1.2, -0.35) * ang(55, 0, 0) else CF(side * 1.2, lh + 0.95, 0) * ang(0, 0, side * 10)
		part(ctx, g, V(0.5, 1.3, 0.55), a, ctx.c1)
		part(ctx, g, V(0.58, 0.42, 0.62), a * CF(0, -0.55, 0), if ctx.opts.pat == "armor" then ctx.c2 else ctx.c3)
	end
	return head, torso
end

function Bodies.bird(ctx)
	local lh = if ctx.opts.legs == "high" then 1.7 else 0.5
	groupOf(ctx, "Body", CF(0, lh, 0))
	groupOf(ctx, "LegA", CF(0, lh, 0))
	groupOf(ctx, "LegB", CF(0, lh, 0))
	local foot = rgb(255, 160, 48)
	for _, side in { -1, 1 } do
		local g = if side < 0 then "LegA" else "LegB"
		part(ctx, g, V(0.25, lh + 0.1, 0.25), CF(side * 0.45, lh / 2, 0), foot)
		part(ctx, g, V(0.55, 0.16, 0.75), CF(side * 0.45, 0.08, -0.15), foot)
	end
	local torso: Box = { cf = CF(0, lh + 0.9, 0.1), size = V(1.9, 1.8, 2), group = "Body" }
	part(ctx, "Body", torso.size, torso.cf, ctx.c1)
	part(ctx, "Body", V(1.5, 1.5, 2.3), torso.cf * CF(0, -0.05, 0), ctx.c1)
	local hy = lh + 2.25
	if ctx.opts.neck then
		part(ctx, "Body", V(0.5, 1.6, 0.5), CF(0, lh + 2.3, -0.6), ctx.c1)
		hy = lh + 3.4
	end
	groupOf(ctx, "Head", CF(0, hy - 0.6, -0.2), "Body")
	local head: Box = { cf = CF(0, hy, -0.35), size = V(1.65, 1.4, 1.5), group = "Head" }
	part(ctx, "Head", head.size, head.cf, ctx.c1)
	return head, torso
end

function Bodies.blob(ctx)
	groupOf(ctx, "Body", CF(0, 0, 0))
	if ctx.opts.legs then
		for _, side in { -1, 1 } do
			part(ctx, "Body", V(0.7, 0.6, 1.1), CF(side * 1.35, 0.3, 0.2), ctx.c3)
			part(ctx, "Body", V(0.6, 0.25, 0.7), CF(side * 1.2, 0.12, -0.9), ctx.c3)
		end
	end
	local t = if ctx.opts.legs or ctx.opts.back then 0 else 0.12
	part(ctx, "Body", V(3, 0.7, 2.7), CF(0, 0.35, 0), ctx.c1, { trans = t })
	local box: Box = { cf = CF(0, 1.1, 0), size = V(2.6, 1.9, 2.3), group = "Body" }
	part(ctx, "Body", box.size, box.cf, ctx.c1, { trans = t })
	part(ctx, "Body", V(1.9, 0.35, 1.7), CF(0, 2.15, 0), ctx.c1:Lerp(WHITE, 0.15), { trans = t })
	part(ctx, "Body", V(1.5, 0.9, 0.12), CF(0, 0.75, -1.2), ctx.c2, { trans = t })
	return box, box
end

function Bodies.fish(ctx)
	groupOf(ctx, "Body", CF(0, 1.9, 0))
	local torso: Box = { cf = CF(0, 1.9, 0), size = V(1.5, 1.9, 2.8), group = "Body" }
	part(ctx, "Body", torso.size, torso.cf, ctx.c1)
	part(ctx, "Body", V(1.7, 1.7, 1.2), CF(0, 1.9, -1.35), ctx.c1)
	part(ctx, "Body", V(1.1, 1.2, 0.8), CF(0, 1.9, 1.6), ctx.c1)
	part(ctx, "Body", V(1.3, 0.5, 2.6), CF(0, 0.95, -0.1), ctx.c2)
	if not ctx.opts.wing then
		for _, side in { -1, 1 } do
			local g = if side < 0 then "WingL" else "WingR"
			groupOf(ctx, g, CF(side * 0.75, 1.6, -0.2), "Body")
			part(ctx, g, V(1, 0.2, 0.7), CF(side * 1.2, 1.4, 0) * ang(0, side * -20, side * -22), ctx.c3)
		end
	end
	local head: Box = { cf = CF(0, 1.9, -1.35), size = V(1.7, 1.7, 1.2), group = "Body" }
	return head, torso
end

function Bodies.bug(ctx)
	groupOf(ctx, "Body", CF(0, 0.9, 0))
	local torso: Box = { cf = CF(0, 1.3, 0.4), size = V(2, 1.3, 2.3), group = "Body" }
	part(ctx, "Body", torso.size, torso.cf, ctx.c1)
	part(ctx, "Body", V(1.6, 0.4, 1.9), CF(0, 2.05, 0.4), ctx.c1)
	part(ctx, "Body", V(0.14, 0.2, 2.2), CF(0, 2.22, 0.4), ctx.c2)
	groupOf(ctx, "LegA", CF(0, 0.9, 0))
	groupOf(ctx, "LegB", CF(0, 0.9, 0))
	for i = 1, 3 do
		for _, side in { -1, 1 } do
			local g = if (i + (if side > 0 then 1 else 0)) % 2 == 0 then "LegA" else "LegB"
			local z = -0.5 + (i - 1) * 0.8
			part(ctx, g, V(0.9, 0.22, 0.22), CF(side * 1.25, 0.95, z) * ang(0, 0, side * 20), ctx.c2)
			part(ctx, g, V(0.2, 0.9, 0.2), CF(side * 1.6, 0.45, z), ctx.c2)
		end
	end
	groupOf(ctx, "Head", CF(0, 1.3, -0.8), "Body")
	local head: Box = { cf = CF(0, 1.45, -1.25), size = V(1.45, 1.25, 1.1), group = "Head" }
	part(ctx, "Head", head.size, head.cf, if ctx.opts.pat == "spot" then ctx.c2 else ctx.c1)
	return head, torso
end

function Bodies.serp(ctx)
	groupOf(ctx, "Body", CF(0, 0.5, 0))
	groupOf(ctx, "Tail", CF(0, 0.5, 0.9), "Body")
	local long = ctx.opts.long ~= nil
	local torso: Box
	local headCf: CFrame
	if long then
		-- 하늘을 나는 긴 용
		local n = 11
		for i = 0, n do
			local t = i / n
			local x = math.sin(t * 7.5) * 1.35
			local y = 3.3 - t * 2.4 + math.sin(t * 9) * 0.35
			local z = -1 + t * 3.6
			local w = 1.25 - t * 0.75
			local g = if i > 5 then "Tail" else "Body"
			part(ctx, g, V(w, w, 0.85), CF(x, y, z) * ang(0, math.cos(t * 7.5) * 50, 0), if i % 2 == 0 then ctx.c1 else ctx.c1:Lerp(ctx.c2, 0.25))
			part(ctx, g, V(w * 0.3, 0.35, 0.5), CF(x, y + w / 2 + 0.1, z), ctx.c3)
		end
		torso = { cf = CF(0.3, 3, -0.6), size = V(1.3, 1.3, 1.2), group = "Body" }
		headCf = CF(0, 3.9, -1.9)
	else
		local ring = { { 0, 0.45, 1.3 }, { 1.1, 0.45, 0.9 }, { 1.25, 0.45, -0.1 }, { 0.5, 0.5, -0.75 }, { -0.5, 0.55, -0.6 }, { -0.95, 0.65, 0.2 } }
		for i, q in ring do
			part(ctx, if i <= 2 then "Tail" else "Body", V(1.15, 0.9, 1.15), CF(q[1], q[2], q[3]), if i % 2 == 0 then ctx.c1 else ctx.c1:Lerp(ctx.c2, 0.25))
		end
		part(ctx, "Tail", V(0.7, 0.6, 0.9), CF(-1, 0.3, 1.6) * ang(0, 40, 0), ctx.c1)
		part(ctx, "Tail", V(0.4, 0.4, 0.8), CF(-1.6, 0.25, 2), ctx.c3)
		part(ctx, "Body", V(1.1, 1, 1.1), CF(-0.4, 1.3, 0.3), ctx.c1)
		part(ctx, "Body", V(1, 1, 1), CF(0, 2.1, 0.05), ctx.c1:Lerp(ctx.c2, 0.25))
		part(ctx, "Body", V(0.7, 2, 0.12), CF(0, 1.8, -0.48), ctx.c2)
		torso = { cf = CF(0, 1.9, 0.1), size = V(1.2, 2, 1.1), group = "Body" }
		headCf = CF(0, 3, -0.35)
	end
	groupOf(ctx, "Head", headCf * CF(0, -0.5, 0.5), "Body")
	local head: Box = { cf = headCf, size = V(1.6, 1.3, 1.6), group = "Head" }
	part(ctx, "Head", head.size, head.cf, ctx.c1)
	return head, torso
end

local function claw(ctx: Ctx, g: string, side: number, base: CFrame)
	part(ctx, g, V(0.4, 0.4, 1), base * CF(side * 0.35, 0, -0.1) * ang(0, side * -30, 0), ctx.c3)
	part(ctx, g, V(1, 0.85, 0.8), base * CF(side * 0.65, 0.25, -0.9), ctx.c1)
	part(ctx, g, V(0.35, 0.6, 0.75), base * CF(side * 0.38, 0.3, -1.55), ctx.c1)
	part(ctx, g, V(0.35, 0.6, 0.75), base * CF(side * 0.95, 0.3, -1.5), ctx.c1)
end

function Bodies.crab(ctx)
	groupOf(ctx, "Body", CF(0, 0.7, 0))
	local torso: Box = { cf = CF(0, 1.15, 0.1), size = V(2.9, 1.2, 1.9), group = "Body" }
	part(ctx, "Body", torso.size, torso.cf, ctx.c1)
	part(ctx, "Body", V(2.2, 0.4, 1.4), CF(0, 1.9, 0.1), ctx.c1)
	part(ctx, "Body", V(2.5, 0.4, 1.6), CF(0, 0.6, 0.1), ctx.c2)
	groupOf(ctx, "LegA", CF(0, 0.8, 0))
	groupOf(ctx, "LegB", CF(0, 0.8, 0))
	for i = 1, 3 do
		for _, side in { -1, 1 } do
			local g = if (i + (if side > 0 then 1 else 0)) % 2 == 0 then "LegA" else "LegB"
			part(ctx, g, V(0.85, 0.28, 0.28), CF(side * 1.7, 0.75, -0.3 + i * 0.35) * ang(0, 0, side * -25), ctx.c3)
			part(ctx, g, V(0.24, 0.65, 0.24), CF(side * 2.05, 0.32, -0.3 + i * 0.35), ctx.c3)
		end
	end
	for _, side in { -1, 1 } do
		local g = if side < 0 then "ArmL" else "ArmR"
		groupOf(ctx, g, CF(side * 1.4, 1.2, -0.7), "Body")
		claw(ctx, g, side, CF(side * 1.5, 1.1, -0.55))
	end
	return torso, torso
end

function Bodies.turtle(ctx)
	groupOf(ctx, "Body", CF(0, 0.5, 0))
	legPair(ctx, 0.75, 0.55, 1.1, -0.9, 1.1, ctx.c1)
	part(ctx, "Body", V(2.7, 0.6, 2.9), CF(0, 0.75, 0.1), ctx.c1)
	part(ctx, "Body", V(3.1, 0.35, 3.2), CF(0, 1.1, 0.1), ctx.c3)
	part(ctx, "Body", V(2.8, 0.8, 2.9), CF(0, 1.6, 0.1), ctx.c2)
	part(ctx, "Body", V(2, 0.5, 2.1), CF(0, 2.2, 0.1), ctx.c2:Lerp(WHITE, 0.12))
	for _, q in { { -0.95, -0.9 }, { 0.95, -0.9 }, { -0.95, 1 }, { 0.95, 1 } } do
		part(ctx, "Body", V(0.7, 0.2, 0.7), CF(q[1], 2.05, q[2]), ctx.c3)
	end
	part(ctx, "Body", V(0.9, 0.2, 0.9), CF(0, 2.5, 0.1), ctx.c3)
	groupOf(ctx, "Head", CF(0, 1, -1.4), "Body")
	local head: Box = { cf = CF(0, 1.35, -2.05), size = V(1.45, 1.3, 1.3), group = "Head" }
	part(ctx, "Head", head.size, head.cf, ctx.c1)
	if not ctx.opts.tail then
		part(ctx, "Body", V(0.35, 0.3, 0.6), CF(0, 0.75, 1.75), ctx.c1)
	end
	return head, { cf = CF(0, 1.7, 0.1), size = V(2.7, 1.4, 2.8), group = "Body" } :: Box
end

function Bodies.ghost(ctx)
	groupOf(ctx, "Body", CF(0, 1.6, 0))
	local t = if ctx.opts.hat == "hood" then 0 else 0.14
	local box: Box = { cf = CF(0, 2.4, 0), size = V(2.3, 2, 1.9), group = "Body" }
	part(ctx, "Body", box.size, box.cf, ctx.c1, { trans = t })
	part(ctx, "Body", V(1.7, 0.4, 1.4), CF(0, 3.55, 0), ctx.c1, { trans = t })
	part(ctx, "Body", V(2.5, 0.8, 2), CF(0, 1.3, 0), ctx.c1, { trans = t })
	for i = -1, 1 do
		part(ctx, "Body", V(0.6, 0.7, 1.4), CF(i * 0.85, 0.75 - math.abs(i) * 0.1, 0.1), if i == 0 then ctx.c1 else ctx.c2, { trans = t })
	end
	for _, side in { -1, 1 } do
		local g = if side < 0 then "ArmL" else "ArmR"
		groupOf(ctx, g, CF(side * 1.15, 2, 0), "Body")
		part(ctx, g, V(0.8, 0.5, 0.5), CF(side * 1.45, 1.85, -0.3) * ang(0, side * 20, side * 25), ctx.c1, { trans = t })
	end
	return box, box
end

function Bodies.golem(ctx)
	groupOf(ctx, "Body", CF(0, 1.6, 0))
	legPair(ctx, 0.95, 0.9, 0.65, 0, 0, ctx.c2)
	part(ctx, "Body", V(1.5, 0.7, 1.2), CF(0, 1.35, 0), ctx.c2)
	local torso: Box = { cf = CF(0, 2.55, 0), size = V(2.9, 1.8, 1.8), group = "Body" }
	part(ctx, "Body", torso.size, torso.cf, ctx.c1)
	part(ctx, "Body", V(0.8, 0.8, 0.16), torso.cf * CF(0, 0, -0.95) * ang(0, 0, 45), ctx.c3, { neon = ctx.rarity >= 3 })
	for _, side in { -1, 1 } do
		part(ctx, "Body", V(1.1, 0.7, 1.4), CF(side * 1.5, 3.4, 0) * ang(0, 0, side * -12), ctx.c2)
		local g = if side < 0 then "ArmL" else "ArmR"
		groupOf(ctx, g, CF(side * 1.8, 3.1, 0), "Body")
		part(ctx, g, V(0.7, 0.9, 0.7), CF(side * 2, 2.5, 0), ctx.c1)
		part(ctx, g, V(1.15, 1.3, 1.2), CF(side * 2.1, 1.45, -0.1), ctx.c1)
		part(ctx, g, V(1.2, 0.3, 1.25), CF(side * 2.1, 1.3, -0.1), ctx.c2)
	end
	groupOf(ctx, "Head", CF(0, 3.5, -0.2), "Body")
	local head: Box = { cf = CF(0, 4.1, -0.3), size = V(1.5, 1.25, 1.4), group = "Head" }
	part(ctx, "Head", head.size, head.cf, ctx.c1)
	return head, torso
end

function Bodies.dragon(ctx)
	groupOf(ctx, "Body", CF(0, 0.9, 0))
	groupOf(ctx, "LegA", CF(0, 0.9, 0))
	groupOf(ctx, "LegB", CF(0, 0.9, 0))
	for _, side in { -1, 1 } do
		local g = if side < 0 then "LegA" else "LegB"
		part(ctx, g, V(0.85, 1.1, 1.2), CF(side * 0.85, 0.65, 0.3), ctx.c1)
		part(ctx, g, V(0.9, 0.3, 1.4), CF(side * 0.85, 0.15, 0.05), ctx.c3)
	end
	local torso: Box = { cf = CF(0, 1.9, 0.1), size = V(2, 2.1, 1.8), group = "Body" }
	part(ctx, "Body", torso.size, torso.cf, ctx.c1)
	part(ctx, "Body", V(1, 1, 1), CF(0, 3, -0.25), ctx.c1)
	for _, side in { -1, 1 } do
		local g = if side < 0 then "ArmL" else "ArmR"
		groupOf(ctx, g, CF(side * 0.95, 2.3, -0.6), "Body")
		part(ctx, g, V(0.42, 0.42, 0.9), CF(side * 1, 2.1, -1) * ang(-15, side * 12, 0), ctx.c1)
		part(ctx, g, V(0.5, 0.3, 0.3), CF(side * 0.92, 2, -1.45), ctx.c3)
	end
	groupOf(ctx, "Head", CF(0, 3.3, -0.2), "Body")
	local head: Box = { cf = CF(0, 3.95, -0.45), size = V(1.7, 1.35, 1.55), group = "Head" }
	part(ctx, "Head", head.size, head.cf, ctx.c1)
	part(ctx, "Head", V(1.3, 0.75, 0.8), CF(0, 3.65, -1.5), ctx.c1)
	part(ctx, "Head", V(1.2, 0.18, 0.75), CF(0, 3.22, -1.45), ctx.c2)
	for _, side in { -1, 1 } do
		flat(ctx, "Head", V(0.16, 0.16, 0.06), CF(side * 0.35, 3.85, -1.91), BLACK)
		flat(ctx, "Head", V(0.16, 0.26, 0.14), CF(side * 0.42, 3.2, -1.82), WHITE)
	end
	return head, torso
end

function Bodies.cube(ctx)
	local lh = if ctx.opts.wheels then 0.6 elseif ctx.opts.legs then 0.55 else 0.05
	groupOf(ctx, "Body", CF(0, lh, 0))
	if ctx.opts.legs then
		legPair(ctx, 0.5, lh + 0.05, 0.6, 0, 0, ctx.c3:Lerp(BLACK, 0.35))
	end
	if ctx.opts.wheels then
		for _, q in { { -1.2, -0.8 }, { 1.2, -0.8 }, { -1.2, 0.8 }, { 1.2, 0.8 } } do
			part(ctx, "Body", V(0.3, 0.95, 0.95), CF(q[1], 0.48, q[2]), ctx.c2, { shape = Enum.PartType.Cylinder })
		end
	end
	local box: Box = { cf = CF(0, lh + 1.15, 0), size = V(2.3, 2.3, 2), group = "Body" }
	part(ctx, "Body", box.size, box.cf, ctx.c1)
	for _, side in { -1, 1 } do
		local g = if side < 0 then "ArmL" else "ArmR"
		groupOf(ctx, g, CF(side * 1.15, lh + 1.1, 0), "Body")
		local a = if ctx.opts.arms then CF(side * 1.45, lh + 1.4, 0) * ang(0, 0, side * 35) else CF(side * 1.35, lh + 0.8, -0.1) * ang(0, 0, side * 14)
		part(ctx, g, V(0.38, 0.85, 0.42), a, if ctx.opts.arms then ctx.c1 else ctx.c3:Lerp(BLACK, 0.35))
	end
	return box, box
end

function Bodies.octo(ctx)
	groupOf(ctx, "Body", CF(0, 1.6, 0))
	local t = if ctx.opts.hat == "dome" then 0.12 else 0
	local box: Box = { cf = CF(0, 2.6, 0), size = V(2.5, 1.9, 2.3), group = "Body" }
	part(ctx, "Body", box.size, box.cf, ctx.c1, { trans = t })
	part(ctx, "Body", V(1.8, 0.5, 1.7), CF(0, 3.75, 0), ctx.c1, { trans = t })
	part(ctx, "Body", V(2.7, 0.35, 2.5), CF(0, 1.75, 0), ctx.c2, { trans = t })
	groupOf(ctx, "LegA", CF(0, 1.6, 0), "Body")
	groupOf(ctx, "LegB", CF(0, 1.6, 0), "Body")
	for i = 0, 7 do
		local g = if i % 2 == 0 then "LegA" else "LegB"
		local a = CFrame.Angles(0, i * math.pi / 4 + 0.39, 0)
		part(ctx, g, V(0.5, 0.95, 0.5), a * CF(0, 1.2, -0.95) * ang(14, 0, 0), ctx.c1, { trans = t })
		part(ctx, g, V(0.42, 0.75, 0.42), a * CF(0, 0.55, -1.25) * ang(34, 0, 0), ctx.c2, { trans = t })
		part(ctx, g, V(0.34, 0.3, 0.6), a * CF(0, 0.2, -1.65), ctx.c3, { trans = t })
	end
	return box, box
end

function Bodies.dino(ctx)
	groupOf(ctx, "Body", CF(0, 1.2, 0))
	groupOf(ctx, "LegA", CF(0, 1.3, 0.2))
	groupOf(ctx, "LegB", CF(0, 1.3, 0.2))
	for _, side in { -1, 1 } do
		local g = if side < 0 then "LegA" else "LegB"
		part(ctx, g, V(0.75, 1.1, 1.1), CF(side * 0.85, 1.05, 0.3), ctx.c1)
		part(ctx, g, V(0.5, 0.7, 0.5), CF(side * 0.85, 0.4, 0.45), ctx.c1)
		part(ctx, g, V(0.75, 0.25, 1.1), CF(side * 0.85, 0.12, 0.15), ctx.c3)
	end
	local torso: Box = { cf = CF(0, 2, 0.2) * ang(14, 0, 0), size = V(1.75, 1.7, 2.5), group = "Body" }
	part(ctx, "Body", torso.size, torso.cf, ctx.c1)
	part(ctx, "Body", V(1.3, 0.3, 2.2), torso.cf * CF(0, -0.85, -0.1), ctx.c2)
	part(ctx, "Body", V(1, 1, 1), CF(0, 2.9, -0.95), ctx.c1)
	for _, side in { -1, 1 } do
		local g = if side < 0 then "ArmL" else "ArmR"
		groupOf(ctx, g, CF(side * 0.85, 2.1, -1), "Body")
		part(ctx, g, V(0.28, 0.28, 0.65), CF(side * 0.9, 1.95, -1.25) * ang(-20, 0, 0), ctx.c3)
	end
	groupOf(ctx, "Head", CF(0, 3.2, -1), "Body")
	local head: Box = { cf = CF(0, 3.75, -1.45), size = V(1.7, 1.5, 1.7), group = "Head" }
	part(ctx, "Head", head.size, head.cf, ctx.c1)
	part(ctx, "Head", V(1.45, 0.75, 0.9), CF(0, 3.55, -2.6), ctx.c1)
	part(ctx, "Head", V(1.3, 0.35, 1.6), CF(0, 2.95, -2.05) * ang(8, 0, 0), ctx.c2)
	return head, torso
end

function Bodies.orb(ctx)
	groupOf(ctx, "Body", CF(0, 3, 0))
	local function shell(w: number, h: number, d: number, c: Color3, neon: boolean?)
		part(ctx, "Body", V(w, h, d), CF(0, 3, 0), c, { neon = neon })
	end
	shell(2.6, 2.6, 2.6, ctx.c1)
	shell(1.9, 3.1, 1.9, ctx.c1)
	shell(3.1, 1.9, 1.9, ctx.c1)
	shell(1.9, 1.9, 3.1, ctx.c1)
	for i = 1, 3 do
		local a = CFrame.Angles(0, i * math.pi / 2, 0)
		part(ctx, "Body", V(0.9, 0.3, 0.3), CF(0, 3, 0) * a * CF(0, 0.9, -1.55), ctx.c2, { neon = true })
		part(ctx, "Body", V(0.3, 0.9, 0.3), CF(0, 3, 0) * a * CF(0, -0.6, -1.6), ctx.c2, { neon = true })
	end
	local box: Box = { cf = CF(0, 3, 0), size = V(2.7, 2.9, 3.1), group = "Body" }
	return box, box
end

-- ============================================================
--  눈
-- ============================================================
local function buildEyes(ctx: Ctx, head: Box)
	local style = ctx.opts.eyes or (if ctx.opts.body == "crab" then "stalk" else "normal")
	local g = head.group
	local w = head.size.X
	local face = ctx.opts.face
	if style == "one" then
		flat(ctx, g, V(1.7, 1.5, 0.12), at(head, 0, 0.05, -1, 0, 0, -0.06), WHITE)
		flat(ctx, g, V(1.05, 1.1, 0.12), at(head, 0, 0.05, -1, 0, 0, -0.14), ctx.c2, true)
		flat(ctx, g, V(0.42, 0.85, 0.12), at(head, 0, 0.05, -1, 0, 0, -0.22), BLACK)
		flat(ctx, g, V(0.25, 0.25, 0.1), at(head, 0, 0.05, -1, 0.35, 0.35, -0.24), WHITE)
		return
	end
	if style == "visor" then
		part(ctx, g, V(w * 0.92, 0.62, 0.16), at(head, 0, 0.12, -1, 0, 0, -0.06), BLACK, { keep = true })
		flat(ctx, g, V(w * 0.24, 0.3, 0.1), at(head, -0.42, 0.12, -1, 0, 0, -0.16), ctx.c3, true)
		flat(ctx, g, V(w * 0.24, 0.3, 0.1), at(head, 0.42, 0.12, -1, 0, 0, -0.16), ctx.c3, true)
		return
	end
	local dx = w * 0.27
	local ey = if face == "trunk" or face == "pig" then 0.3 else 0.12
	for _, side in { -1, 1 } do
		local base: CFrame
		if style == "pop" then
			part(ctx, g, V(0.8, 0.75, 0.75), at(head, side * 0.55, 1, -0.5, 0, 0.35, 0), ctx.c1)
			base = at(head, side * 0.55, 1, -0.5, 0, 0.38, -0.4)
		elseif style == "stalk" then
			part(ctx, g, V(0.24, 0.8, 0.24), at(head, side * 0.45, 1, -0.7, 0, 0.4, 0), ctx.c1)
			part(ctx, g, V(0.55, 0.55, 0.5), at(head, side * 0.45, 1, -0.7, 0, 0.95, 0), ctx.c1)
			base = at(head, side * 0.45, 1, -0.7, 0, 0.95, -0.27)
		else
			base = at(head, 0, ey, -1, side * dx, 0, -0.03)
		end
		local big = style == "big" or style == "two"
		local ew, eh = if big then 0.66 else 0.44, if big then 0.72 else 0.56
		if style == "glow" then
			flat(ctx, g, V(0.5, 0.36, 0.1), base * ang(0, 0, side * 14), ctx.c3, true)
			flat(ctx, g, V(0.6, 0.14, 0.14), base * CF(0, 0.24, -0.02) * ang(0, 0, side * 14), BLACK)
		elseif style == "sleepy" then
			flat(ctx, g, V(0.5, 0.12, 0.08), base * CF(0, -0.06, 0), BLACK)
		elseif style == "ninja" then
			flat(ctx, g, V(0.34, 0.3, 0.1), base, WHITE)
			flat(ctx, g, V(0.18, 0.24, 0.1), base * CF(0, 0, -0.04), BLACK)
		else
			flat(ctx, g, V(ew, eh, 0.08), base, WHITE)
			flat(ctx, g, V(ew * 0.66, eh * 0.76, 0.08), base * CF(-side * 0.04, -0.03, -0.04), BLACK)
			flat(ctx, g, V(ew * 0.26, eh * 0.26, 0.06), base * CF(0.06, eh * 0.16, -0.08), WHITE)
			if style == "angry" then
				flat(ctx, g, V(0.62, 0.15, 0.14), base * CF(0, 0.34, -0.03) * ang(0, 0, side * 16), BLACK)
			end
		end
	end
	if style == "ninja" then
		part(ctx, g, V(w + 0.1, 0.34, head.size.Z + 0.1), at(head, 0, 0.62, 0), ctx.c2)
		part(ctx, g, V(0.3, 0.8, 0.14), at(head, 0.3, 0.3, 1, 0, 0, 0.12) * ang(0, 0, 20), ctx.c2)
	end
end

-- ============================================================
--  얼굴
-- ============================================================
local function mouth(ctx: Ctx, head: Box, fy: number, w: number)
	flat(ctx, head.group, V(w, 0.12, 0.06), at(head, 0, fy, -1, 0, 0, -0.03), BLACK)
end

local function blush(ctx: Ctx, head: Box)
	if ctx.rarity >= 5 then
		return
	end
	for _, side in { -1, 1 } do
		flat(ctx, head.group, V(0.3, 0.18, 0.06), at(head, side * 0.76, -0.3, -1, 0, 0, -0.03), BLUSH)
	end
end

local Faces: { [string]: (Ctx, Box) -> () } = {
	none = function(ctx, h)
		mouth(ctx, h, -0.35, 0.36)
		blush(ctx, h)
	end,
	snout = function(ctx, h)
		part(ctx, h.group, V(0.95, 0.6, 0.45), at(h, 0, -0.45, -1, 0, 0, -0.18), ctx.c2)
		flat(ctx, h.group, V(0.36, 0.22, 0.12), at(h, 0, -0.45, -1, 0, 0.2, -0.43), BLACK)
		blush(ctx, h)
	end,
	bignose = function(ctx, h)
		part(ctx, h.group, V(0.5, 0.75, 0.25), at(h, 0, -0.15, -1, 0, 0, -0.1), BLACK)
		blush(ctx, h)
	end,
	pig = function(ctx, h)
		part(ctx, h.group, V(1, 0.65, 0.4), at(h, 0, -0.35, -1, 0, 0, -0.15), ctx.c3)
		for _, s in { -1, 1 } do
			flat(ctx, h.group, V(0.16, 0.26, 0.06), at(h, 0, -0.35, -1, s * 0.22, 0, -0.36), BLACK)
		end
		blush(ctx, h)
	end,
	whisker = function(ctx, h)
		part(ctx, h.group, V(0.75, 0.42, 0.22), at(h, 0, -0.45, -1, 0, 0, -0.06), ctx.c2)
		flat(ctx, h.group, V(0.24, 0.16, 0.1), at(h, 0, -0.3, -1, 0, 0.02, -0.18), rgb(255, 120, 140))
		for _, s in { -1, 1 } do
			flat(ctx, h.group, V(0.62, 0.06, 0.06), at(h, s * 0.9, -0.3, -1, 0, 0, -0.05) * ang(0, 0, s * 8), WHITE)
			flat(ctx, h.group, V(0.62, 0.06, 0.06), at(h, s * 0.9, -0.55, -1, 0, 0, -0.05) * ang(0, 0, s * -8), WHITE)
		end
	end,
	beak = function(ctx, h)
		local c = if ctx.rarity >= 7 then ctx.c2 else rgb(255, 164, 40)
		part(ctx, h.group, V(0.6, 0.3, 0.6), at(h, 0, -0.25, -1, 0, 0, -0.25), c)
		part(ctx, h.group, V(0.46, 0.18, 0.42), at(h, 0, -0.55, -1, 0, 0, -0.18), c:Lerp(BLACK, 0.2))
		blush(ctx, h)
	end,
	longbeak = function(ctx, h)
		part(ctx, h.group, V(0.5, 0.35, 1.6), at(h, 0, -0.25, -1, 0, 0, -0.75), ctx.c2)
	end,
	bill = function(ctx, h)
		part(ctx, h.group, V(1.05, 0.22, 0.75), at(h, 0, -0.3, -1, 0, 0, -0.32), ctx.c2)
		part(ctx, h.group, V(0.95, 0.15, 0.6), at(h, 0, -0.55, -1, 0, 0, -0.25), ctx.c2:Lerp(BLACK, 0.15))
		blush(ctx, h)
	end,
	wide = function(ctx, h)
		mouth(ctx, h, -0.3, 1.1)
		for _, s in { -1, 1 } do
			flat(ctx, h.group, V(0.12, 0.22, 0.06), at(h, 0, -0.3, -1, s * 0.55, 0.08, -0.03), BLACK)
		end
		blush(ctx, h)
	end,
	dark = function(ctx, h)
		part(ctx, h.group, V(1.25, 1.2, 0.3), at(h, 0, -0.1, -1, 0, 0, 0.14), ctx.c2)
		mouth(ctx, h, -0.5, 0.3)
	end,
	mask = function(ctx, h)
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.66, 0.78, 0.1), at(h, s * 0.5, 0.08, -1, 0, 0, 0.03), ctx.c2)
		end
		part(ctx, h.group, V(0.7, 0.42, 0.3), at(h, 0, -0.55, -1, 0, 0, -0.1), ctx.c1:Lerp(WHITE, 0.4))
		flat(ctx, h.group, V(0.28, 0.18, 0.1), at(h, 0, -0.38, -1, 0, 0, -0.27), BLACK)
	end,
	teeth = function(ctx, h)
		flat(ctx, h.group, V(h.size.X * 0.72, 0.36, 0.08), at(h, 0, -0.5, -1, 0, 0, -0.05), BLACK)
		for i = -2, 2 do
			flat(ctx, h.group, V(0.17, 0.24, 0.1), at(h, 0, -0.5, -1, i * 0.23, if i % 2 == 0 then 0.06 else -0.06, -0.08), WHITE)
		end
	end,
	fang = function(ctx, h)
		mouth(ctx, h, -0.35, 0.7)
		for _, s in { -1, 1 } do
			flat(ctx, h.group, V(0.14, 0.3, 0.08), at(h, 0, -0.35, -1, s * 0.24, -0.16, -0.05), WHITE)
		end
	end,
	croc = function(ctx, h)
		part(ctx, h.group, V(1.3, 0.5, 1.5), at(h, 0, -0.2, -1, 0, 0, -0.7), ctx.c1)
		part(ctx, h.group, V(1.2, 0.28, 1.4), at(h, 0, -0.75, -1, 0, 0, -0.65), ctx.c2)
		for i = 0, 3 do
			for _, s in { -1, 1 } do
				flat(ctx, h.group, V(0.12, 0.22, 0.14), at(h, 0, -0.5, -1, s * 0.62, 0, -0.3 - i * 0.32), WHITE)
			end
		end
	end,
	trunk = function(ctx, h)
		part(ctx, h.group, V(0.62, 0.7, 0.6), at(h, 0, -0.35, -1, 0, 0, -0.25), ctx.c1)
		part(ctx, h.group, V(0.52, 0.8, 0.5), at(h, 0, -1, -1, 0, -0.1, -0.45), ctx.c1)
		part(ctx, h.group, V(0.44, 0.4, 0.75), at(h, 0, -1, -1, 0, -0.55, -0.7), ctx.c2)
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.2, 0.25, 0.85), at(h, s * 0.5, -0.7, -1, 0, 0, -0.35) * ang(-14, 0, 0), ctx.c3)
		end
	end,
	mane = function(ctx, h)
		local m = ctx.c3
		for _, q in { { 0, 1.15, 2, 0.6 }, { 0, -1.1, 1.8, 0.55 } } do
			part(ctx, h.group, V(q[3], q[4], 1.1), at(h, q[1], q[2], 0.25), m)
		end
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.6, 2, 1.1), at(h, s * 1.15, 0, 0.25), m)
			part(ctx, h.group, V(0.7, 0.7, 0.9), at(h, s * 1, 1, 0.3) * ang(0, 0, 45), m:Lerp(BLACK, 0.12))
		end
		part(ctx, h.group, V(0.9, 0.55, 0.4), at(h, 0, -0.45, -1, 0, 0, -0.16), ctx.c2)
		flat(ctx, h.group, V(0.36, 0.22, 0.12), at(h, 0, -0.45, -1, 0, 0.18, -0.38), BLACK)
	end,
	beard = function(ctx, h)
		part(ctx, h.group, V(0.95, 0.5, 0.5), at(h, 0, -0.45, -1, 0, 0, -0.2), ctx.c2)
		flat(ctx, h.group, V(0.34, 0.2, 0.1), at(h, 0, -0.3, -1, 0, 0.06, -0.45), BLACK)
		part(ctx, h.group, V(0.6, 0.8, 0.3), at(h, 0, -1, -1, 0, -0.25, 0.1), if ctx.rarity >= 7 then WHITE else ctx.c3)
		if ctx.rarity >= 7 then
			for _, s in { -1, 1 } do
				part(ctx, h.group, V(1.4, 0.14, 0.14), at(h, s * 0.9, -0.4, -1, s * 0.35, -0.1, -0.35) * ang(0, s * -25, s * -18), ctx.c3, { neon = true })
			end
		end
	end,
	gills = function(ctx, h)
		mouth(ctx, h, -0.3, 0.7)
		for _, s in { -1, 1 } do
			for i = -1, 1 do
				part(ctx, h.group, V(0.9, 0.24, 0.24), at(h, s, 0.25 + i * 0.5, 0.3, s * 0.4, 0, 0) * ang(0, 0, s * (i * 24 + 10)), ctx.c3)
			end
		end
		blush(ctx, h)
	end,
	carrot = function(ctx, h)
		part(ctx, h.group, V(0.28, 0.28, 1), at(h, 0, -0.1, -1, 0, 0, -0.45), ctx.c2)
		for i = -2, 2 do
			flat(ctx, h.group, V(0.13, 0.13, 0.06), at(h, 0, -0.55, -1, i * 0.22, math.abs(i) * 0.05, -0.03), BLACK)
		end
	end,
	clown = function(ctx, h)
		part(ctx, h.group, V(0.45, 0.45, 0.4), at(h, 0, -0.1, -1, 0, 0, -0.18), ctx.c2, { shape = Enum.PartType.Ball })
		flat(ctx, h.group, V(1.2, 0.34, 0.06), at(h, 0, -0.55, -1, 0, 0, -0.03), ctx.c2)
		for i = -2, 2 do
			flat(ctx, h.group, V(0.18, 0.2, 0.06), at(h, 0, -0.55, -1, i * 0.22, 0, -0.07), WHITE)
		end
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.5, 0.9, 0.9), at(h, s, 0.5, 0.1, s * 0.2, 0, 0), ctx.c3)
		end
	end,
	maw = function(ctx, h)
		part(ctx, h.group, V(1.8, 1.5, 0.3), at(h, 0, 0, -1), ctx.c3)
		flat(ctx, h.group, V(1.2, 0.95, 0.1), at(h, 0, -0.15, -1, 0, 0, -0.18), BLACK)
		for i = 0, 7 do
			local a = i * math.pi / 4
			flat(ctx, h.group, V(0.2, 0.3, 0.16), at(h, 0, -0.15, -1, math.cos(a) * 0.5, math.sin(a) * 0.38, -0.22), WHITE)
		end
	end,
}

-- ============================================================
--  귀
-- ============================================================
local function ears(ctx: Ctx, h: Box, style: string)
	local g = h.group
	for _, s in { -1, 1 } do
		if style == "flop" then
			part(ctx, g, V(0.36, 1.05, 0.7), at(h, s, 0.25, 0.1, s * 0.15, 0, 0) * ang(0, 0, s * 8), ctx.c3)
		elseif style == "cat" then
			part(ctx, g, V(0.6, 0.45, 0.42), at(h, s * 0.62, 1, 0, 0, 0.18, 0), ctx.c1)
			part(ctx, g, V(0.34, 0.4, 0.36), at(h, s * 0.68, 1, 0, 0, 0.55, 0), ctx.c1)
			part(ctx, g, V(0.3, 0.36, 0.1), at(h, s * 0.62, 1, 0, 0, 0.18, -0.2), ctx.c2)
		elseif style == "bunny" then
			part(ctx, g, V(0.48, 1.7, 0.36), at(h, s * 0.45, 1, 0.1, 0, 0.75, 0) * ang(0, 0, s * -8), ctx.c1)
			part(ctx, g, V(0.26, 1.2, 0.1), at(h, s * 0.45, 1, 0.1, 0, 0.72, -0.17) * ang(0, 0, s * -8), ctx.c2)
		elseif style == "round" then
			part(ctx, g, V(0.62, 0.55, 0.36), at(h, s * 0.75, 1, 0.1, 0, 0.12, 0), ctx.c1)
			part(ctx, g, V(0.34, 0.3, 0.1), at(h, s * 0.75, 1, 0.1, 0, 0.12, -0.18), ctx.c2)
		elseif style == "big" then
			part(ctx, g, V(0.95, 0.95, 0.3), at(h, s * 1, 0.85, 0.1, s * 0.25, 0.15, 0), ctx.c1)
			part(ctx, g, V(0.6, 0.6, 0.1), at(h, s * 1, 0.85, 0.1, s * 0.25, 0.15, -0.14), ctx.c2)
		elseif style == "pig" then
			part(ctx, g, V(0.55, 0.5, 0.25), at(h, s * 0.65, 1, -0.4, 0, 0.08, 0) * ang(35, 0, 0), ctx.c2)
		elseif style == "long" then
			part(ctx, g, V(0.85, 0.36, 0.3), at(h, s, 0.6, 0.2, s * 0.35, 0, 0) * ang(0, 0, s * 14), ctx.c1)
		elseif style == "elephant" then
			part(ctx, g, V(1.15, 1.5, 0.28), at(h, s, 0.15, 0.4, s * 0.5, 0, 0) * ang(0, s * 18, 0), ctx.c1)
			part(ctx, g, V(0.8, 1.1, 0.1), at(h, s, 0.15, 0.4, s * 0.5, 0, -0.16) * ang(0, s * 18, 0), ctx.c2)
		end
	end
end

-- ============================================================
--  뿔
-- ============================================================
local function horns(ctx: Ctx, h: Box, style: string)
	local g = h.group
	local bone = rgb(246, 238, 216)
	if style == "uni" then
		part(ctx, g, V(0.5, 0.45, 0.5), at(h, 0, 1, -0.5, 0, 0.2, 0), ctx.c3, { neon = true })
		part(ctx, g, V(0.36, 0.5, 0.36), at(h, 0, 1, -0.5, 0, 0.65, -0.06), ctx.c2, { neon = true })
		part(ctx, g, V(0.2, 0.55, 0.2), at(h, 0, 1, -0.5, 0, 1.1, -0.12), ctx.c3, { neon = true })
		return
	elseif style == "rhino" then
		part(ctx, g, V(0.5, 0.5, 0.5), at(h, 0, -0.1, -1, 0, 0, -0.45), bone)
		part(ctx, g, V(0.3, 0.7, 0.3), at(h, 0, -0.1, -1, 0, 0.5, -0.55) * ang(-12, 0, 0), bone)
		part(ctx, g, V(0.3, 0.4, 0.3), at(h, 0, 0.5, -1, 0, 0.3, -0.15), bone)
		return
	elseif style == "tri" then
		part(ctx, g, V(0.34, 0.45, 0.34), at(h, 0, -0.2, -1, 0, 0.1, -0.3), bone)
	elseif style == "beetle" then
		part(ctx, g, V(0.4, 0.4, 1.3), at(h, 0, 0.4, -1, 0, 0.2, -0.4) * ang(25, 0, 0), ctx.c2)
		part(ctx, g, V(0.36, 0.9, 0.36), at(h, 0, 0.4, -1, 0, 0.9, -1), ctx.c2)
		part(ctx, g, V(1, 0.3, 0.3), at(h, 0, 0.4, -1, 0, 1.35, -1.05), ctx.c2)
		return
	elseif style == "tree" then
		part(ctx, g, V(0.5, 1, 0.5), at(h, 0, 1, 0.2, 0, 0.4, 0), ctx.c1)
	end
	for _, s in { -1, 1 } do
		if style == "small" then
			part(ctx, g, V(0.24, 0.5, 0.24), at(h, s * 0.45, 1, 0, 0, 0.2, 0), bone)
			part(ctx, g, V(0.34, 0.2, 0.34), at(h, s * 0.45, 1, 0, 0, 0.5, 0), ctx.c2)
		elseif style == "goat" then
			part(ctx, g, V(0.3, 0.7, 0.3), at(h, s * 0.45, 1, 0.2, 0, 0.25, 0) * ang(-20, 0, 0), ctx.c2)
			part(ctx, g, V(0.24, 0.3, 0.6), at(h, s * 0.45, 1, 0.2, 0, 0.6, 0.35), ctx.c2)
		elseif style == "bull" then
			part(ctx, g, V(0.9, 0.38, 0.38), at(h, s, 0.8, 0, s * 0.35, 0, 0), ctx.c3)
			part(ctx, g, V(0.32, 0.75, 0.32), at(h, s, 0.8, 0, s * 0.72, 0.45, 0), ctx.c3)
		elseif style == "antler" or style == "blossom" or style == "crystal" then
			local neon = style == "crystal" or ctx.rarity >= 7
			local c = if style == "antler" then (if ctx.rarity >= 7 then ctx.c2 else rgb(226, 196, 150)) elseif style == "crystal" then ctx.c3 else ctx.c3
			part(ctx, g, V(0.24, 1.1, 0.24), at(h, s * 0.5, 1, 0.1, s * 0.12, 0.45, 0) * ang(0, 0, s * -18), c, { neon = neon })
			part(ctx, g, V(0.7, 0.2, 0.2), at(h, s * 0.5, 1, 0.1, s * 0.5, 0.6, 0) * ang(0, 0, s * 24), c, { neon = neon })
			part(ctx, g, V(0.2, 0.7, 0.2), at(h, s * 0.5, 1, 0.1, s * 0.5, 1.15, 0) * ang(0, 0, s * -30), c, { neon = neon })
			if style == "blossom" then
				for _, q in { { 0.15, 1.1 }, { 0.8, 0.75 }, { 0.65, 1.5 } } do
					part(ctx, g, V(0.5, 0.45, 0.5), at(h, s * 0.5, 1, 0.1, s * q[1], q[2], 0), ctx.c2)
				end
			end
		elseif style == "dragon" then
			part(ctx, g, V(0.34, 0.34, 0.9), at(h, s * 0.6, 0.9, 0.5, 0, 0.1, 0.35) * ang(28, 0, 0), ctx.c2)
			part(ctx, g, V(0.22, 0.22, 0.6), at(h, s * 0.6, 0.9, 0.5, 0, 0.5, 0.95) * ang(40, 0, 0), ctx.c2)
		elseif style == "devil" then
			part(ctx, g, V(0.36, 0.55, 0.36), at(h, s * 0.6, 1, 0, 0, 0.2, 0) * ang(0, 0, s * -18), ctx.c2, { neon = true })
			part(ctx, g, V(0.24, 0.6, 0.24), at(h, s * 0.6, 1, 0, s * 0.16, 0.65, 0) * ang(0, 0, s * 8), ctx.c2, { neon = true })
		elseif style == "ram" then
			part(ctx, g, V(0.45, 0.5, 0.7), at(h, s, 0.7, 0.2, s * 0.2, 0, 0), ctx.c2)
			part(ctx, g, V(0.4, 0.8, 0.45), at(h, s, 0.1, 0.6, s * 0.35, 0, 0.1), ctx.c2)
			part(ctx, g, V(0.34, 0.35, 0.7), at(h, s, -0.35, 0.1, s * 0.4, 0, 0), ctx.c2)
		elseif style == "tri" then
			part(ctx, g, V(0.28, 0.28, 1.1), at(h, s * 0.5, 0.7, -1, 0, 0.1, -0.35) * ang(24, 0, 0), bone)
		elseif style == "stag" then
			part(ctx, g, V(0.34, 0.34, 1.1), at(h, s * 0.6, -0.1, -1, s * 0.25, 0, -0.4) * ang(0, s * -24, 0), ctx.c2)
			part(ctx, g, V(0.3, 0.3, 0.9), at(h, s * 0.6, -0.1, -1, s * 0.22, 0, -1.2) * ang(0, s * 30, 0), ctx.c2)
		elseif style == "tree" then
			part(ctx, g, V(0.3, 1.6, 0.3), at(h, s * 0.5, 1, 0.2, s * 0.35, 0.65, 0) * ang(0, 0, s * -35), ctx.c1)
			part(ctx, g, V(1.2, 0.8, 1.1), at(h, s * 0.5, 1, 0.2, s * 0.9, 1.6, 0), ctx.c2)
			part(ctx, g, V(0.8, 0.5, 0.8), at(h, s * 0.5, 1, 0.2, s * 0.7, 2.15, 0), ctx.c2:Lerp(WHITE, 0.25))
			part(ctx, g, V(0.24, 0.24, 0.24), at(h, s * 0.5, 1, 0.2, s * 1.1, 1.3, -0.6), ctx.c3, { neon = true })
		end
	end
end

-- ============================================================
--  모자 / 머리 장식
-- ============================================================
local function crown(ctx: Ctx, h: Box, w: number, big: boolean?)
	local g = h.group
	local top = at(h, 0, 1, 0)
	part(ctx, g, V(w, 0.34, w), top * CF(0, 0.17, 0), GOLD)
	local n = 4
	for i = 0, n - 1 do
		local a = CFrame.Angles(0, i * math.pi / 2 + math.pi / 4, 0)
		part(ctx, g, V(0.26, 0.5, 0.26), top * a * CF(0, 0.55, -w * 0.62), GOLD)
		flat(ctx, g, V(0.2, 0.2, 0.2), top * a * CF(0, 0.9, -w * 0.62), ctx.c3, true)
		if big then
			local b = CFrame.Angles(0, i * math.pi / 2, 0)
			part(ctx, g, V(0.34, 0.85, 0.2), top * b * CF(0, 0.7, -w * 0.48), GOLD)
			flat(ctx, g, V(0.22, 0.26, 0.1), top * b * CF(0, 0.7, -w * 0.48 - 0.12), rgb(255, 60, 100), true)
		end
	end
	if big then
		part(ctx, g, V(w * 0.75, 0.7, w * 0.75), top * CF(0, 0.6, 0), rgb(190, 30, 60))
		part(ctx, g, V(0.4, 0.4, 0.4), top * CF(0, 1.2, 0), GOLD, { neon = true })
	else
		flat(ctx, g, V(0.22, 0.2, 0.08), top * CF(0, 0.17, -w / 2 - 0.03), rgb(255, 60, 100), true)
	end
end

local Hats: { [string]: (Ctx, Box) -> () } = {
	tuft = function(ctx, h)
		for i = -1, 1 do
			part(ctx, h.group, V(0.22, 0.55 - math.abs(i) * 0.12, 0.3), at(h, 0, 1, 0, i * 0.24, 0.22, 0) * ang(0, 0, i * -22), ctx.c3)
		end
	end,
	hair = function(ctx, h)
		part(ctx, h.group, V(h.size.X + 0.12, 0.4, h.size.Z + 0.12), at(h, 0, 1, 0, 0, 0.05, 0.05), ctx.c3:Lerp(BLACK, if ctx.opts.wing then 0.8 else 0.2))
		part(ctx, h.group, V(0.6, 0.35, 0.2), at(h, 0, 0.9, -1, 0, -0.05, -0.05), ctx.c3:Lerp(BLACK, if ctx.opts.wing then 0.8 else 0.2))
	end,
	crown = function(ctx, h)
		crown(ctx, h, 1.1)
	end,
	crownlet = function(ctx, h)
		for i = -1, 1 do
			part(ctx, h.group, V(0.26, 0.6, 0.3), at(h, 0, 1, 0, i * 0.35, 0.25, 0) * ang(0, 0, i * -18), ctx.c2)
		end
	end,
	kingcrown = function(ctx, h)
		crown(ctx, h, 1.45, true)
	end,
	halo = function(ctx, h)
		groupOf(ctx, "Halo", at(h, 0, 1, 0, 0, 0.9, 0), if ctx.groups[h.group] then h.group else "Body")
		for i = 0, 7 do
			local a = CFrame.Angles(0, i * math.pi / 4, 0)
			part(ctx, "Halo", V(0.72, 0.2, 0.24), at(h, 0, 1, 0, 0, 0.9, 0) * a * CF(0, 0, -0.85), rgb(255, 232, 120), { neon = true })
		end
	end,
	top = function(ctx, h)
		part(ctx, h.group, V(1.7, 0.2, 1.7), at(h, 0, 1, 0, 0, 0.1, 0), rgb(38, 38, 50))
		part(ctx, h.group, V(1.1, 1, 1.1), at(h, 0, 1, 0, 0, 0.65, 0), rgb(38, 38, 50))
		part(ctx, h.group, V(1.16, 0.24, 1.16), at(h, 0, 1, 0, 0, 0.35, 0), ctx.c3)
	end,
	straw = function(ctx, h)
		part(ctx, h.group, V(2.6, 0.2, 2.4), at(h, 0, 1, 0, 0, 0.1, 0), rgb(232, 196, 104))
		part(ctx, h.group, V(1.3, 0.55, 1.3), at(h, 0, 1, 0, 0, 0.45, 0), rgb(232, 196, 104))
		part(ctx, h.group, V(1.36, 0.18, 1.36), at(h, 0, 1, 0, 0, 0.28, 0), rgb(214, 62, 62))
	end,
	miner = function(ctx, h)
		part(ctx, h.group, V(h.size.X + 0.2, 0.55, h.size.Z + 0.2), at(h, 0, 1, 0, 0, 0.15, 0), ctx.c3)
		part(ctx, h.group, V(1.4, 0.3, 1.3), at(h, 0, 1, 0, 0, 0.55, 0), ctx.c3)
		part(ctx, h.group, V(0.5, 0.5, 0.3), at(h, 0, 1, -1, 0, 0.25, -0.2), rgb(90, 94, 104))
		flat(ctx, h.group, V(0.34, 0.34, 0.1), at(h, 0, 1, -1, 0, 0.25, -0.38), rgb(255, 250, 190), true)
	end,
	wizard = function(ctx, h)
		local c = if ctx.opts.body == "cube" then ctx.c3 else ctx.c3
		part(ctx, h.group, V(2.5, 0.2, 2.4), at(h, 0, 1, 0, 0, 0.1, 0), c)
		part(ctx, h.group, V(1.4, 0.6, 1.4), at(h, 0, 1, 0, 0, 0.5, 0), c)
		part(ctx, h.group, V(1, 0.6, 1), at(h, 0, 1, 0, 0.05, 1.05, 0.08) * ang(0, 0, -8), c)
		part(ctx, h.group, V(0.6, 0.6, 0.6), at(h, 0, 1, 0, 0.2, 1.55, 0.18) * ang(0, 0, -18), c)
		part(ctx, h.group, V(0.3, 0.45, 0.3), at(h, 0, 1, 0, 0.45, 1.95, 0.25) * ang(0, 0, -40), GOLD, { neon = true })
		part(ctx, h.group, V(1.46, 0.22, 1.46), at(h, 0, 1, 0, 0, 0.32, 0), GOLD)
	end,
	flower = function(ctx, h)
		local c = at(h, 0.4, 1, -0.2, 0, 0.25, 0)
		part(ctx, h.group, V(0.34, 0.34, 0.34), c, rgb(255, 220, 80))
		for i = 0, 3 do
			part(ctx, h.group, V(0.4, 0.22, 0.4), c * CFrame.Angles(0, i * math.pi / 2, 0) * CF(0, 0, -0.36), ctx.c3)
		end
	end,
	sprout = function(ctx, h)
		part(ctx, h.group, V(0.16, 0.55, 0.16), at(h, 0, 1, 0, 0, 0.25, 0), rgb(84, 168, 62))
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.62, 0.16, 0.42), at(h, 0, 1, 0, s * 0.35, 0.6, 0) * ang(0, 0, s * 22), rgb(112, 206, 78))
		end
	end,
	leaf = function(ctx, h)
		for i = -1, 1 do
			part(ctx, h.group, V(0.3, 1, 0.3), at(h, 0, 1, 0, i * 0.28, 0.4, 0) * ang(0, 0, i * -28), rgb(74, 176, 70))
		end
	end,
	ant = function(ctx, h)
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.13, 0.75, 0.13), at(h, s * 0.4, 1, -0.2, s * 0.08, 0.3, 0) * ang(0, 0, s * -14), ctx.c2)
			part(ctx, h.group, V(0.3, 0.3, 0.3), at(h, s * 0.4, 1, -0.2, s * 0.18, 0.75, 0), ctx.c3, { neon = ctx.rarity >= 3 })
		end
	end,
	mushroom = function(ctx, h)
		part(ctx, h.group, V(3.3, 0.7, 3), at(h, 0, 1, 0, 0, 0.15, 0), ctx.c2)
		part(ctx, h.group, V(2.5, 0.6, 2.2), at(h, 0, 1, 0, 0, 0.75, 0), ctx.c2)
		for _, q in { { -1, 0.55, -1.52 }, { 0.5, 0.2, -1.52 }, { 1.2, 0.5, 0.2 }, { -0.5, 0.8, 0.3 } } do
			part(ctx, h.group, V(0.55, 0.55, 0.16), at(h, 0, 1, 0, q[1], q[2], q[3]), ctx.c3)
		end
		part(ctx, h.group, V(0.7, 0.16, 0.7), at(h, 0, 1, 0, 0.2, 1.1, 0), ctx.c3)
	end,
	drop = function(ctx, h)
		part(ctx, h.group, V(1.1, 0.5, 1.1), at(h, 0, 1, 0, 0, 0.45, 0), ctx.c1)
		part(ctx, h.group, V(0.5, 0.55, 0.5), at(h, 0, 1, 0, 0, 0.9, 0), ctx.c2)
	end,
	pudding = function(ctx, h)
		part(ctx, h.group, V(2.7, 0.35, 2.4), at(h, 0, 1, 0, 0, 0.1, 0), ctx.c2)
		for i = -1, 1 do
			part(ctx, h.group, V(0.5, 0.6 + (i % 2) * 0.25, 0.14), at(h, 0, 0.75, -1, i * 0.85, 0.05, -0.05), ctx.c2)
		end
		part(ctx, h.group, V(0.55, 0.5, 0.55), at(h, 0, 1, 0, 0, 0.55, 0), rgb(240, 52, 70))
	end,
	ring = function(ctx, h)
		part(ctx, h.group, V(2.5, 0.55, 2.2), at(h, 0, 1, 0, 0, 0.1, 0), ctx.c2)
		flat(ctx, h.group, V(0.9, 0.1, 0.8), at(h, 0, 1, 0, 0, 0.4, 0), rgb(110, 62, 34))
	end,
	crystal = function(ctx, h)
		part(ctx, h.group, V(0.5, 1.2, 0.5), at(h, 0, 1, 0, 0, 0.45, 0) * ang(0, 45, 0), ctx.c3, { neon = ctx.rarity >= 3 })
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.36, 0.85, 0.36), at(h, 0, 1, 0, s * 0.45, 0.28, 0) * ang(0, 30, s * -22), ctx.c2, { neon = ctx.rarity >= 4 })
		end
	end,
	pumpkin = function(ctx, h)
		part(ctx, h.group, V(0.4, 0.6, 0.4), at(h, 0, 1, 0, 0, 0.55, 0) * ang(0, 0, 14), rgb(84, 140, 54))
		for i = -1, 1 do
			part(ctx, h.group, V(0.2, 2, 0.1), at(h, 0, 0, -1, i * 0.85, 0, 0), ctx.c1:Lerp(BLACK, 0.16))
		end
	end,
	frill = function(ctx, h)
		part(ctx, h.group, V(2.9, 2.1, 0.35), at(h, 0, 0.45, 1, 0, 0.15, 0), ctx.c3)
		for i = -2, 2 do
			part(ctx, h.group, V(0.4, 0.4, 0.3), at(h, 0, 0.45, 1, i * 0.62, 1.35 - math.abs(i) * 0.12, 0), ctx.c2)
		end
	end,
	ore = function(ctx, h)
		for _, q in { { -0.6, 0.3, 0.1, 0.9 }, { 0.35, 0.35, -0.3, 0.8 }, { 0.6, 0.25, 0.5, 0.7 }, { -0.2, 0.65, 0.3, 0.6 } } do
			part(ctx, h.group, V(q[4], q[4], q[4]), at(h, 0, 1, 0, q[1], q[2], q[3]) * ang(20, q[1] * 60, 10), ctx.c3, { neon = q[4] < 0.75 })
		end
	end,
	chest = function(ctx, h)
		part(ctx, h.group, V(2.4, 0.7, 2.1), at(h, 0, 1, 0, 0, 0.5, 0.35) * ang(-22, 0, 0), ctx.c1)
		part(ctx, h.group, V(0.3, 0.75, 2.2), at(h, 0, 1, 0, 0, 0.5, 0.35) * ang(-22, 0, 0), ctx.c2)
		part(ctx, h.group, V(1.9, 0.35, 1.5), at(h, 0, 1, 0, 0, 0.1, 0), ctx.c2, { neon = true })
	end,
	icing = function(ctx, h)
		part(ctx, h.group, V(2.7, 0.6, 2.4), at(h, 0, 1, 0, 0, 0.1, 0), ctx.c1:Lerp(WHITE, 0.4))
		part(ctx, h.group, V(1.9, 0.5, 1.7), at(h, 0, 1, 0, 0, 0.6, 0), ctx.c1:Lerp(WHITE, 0.4))
		part(ctx, h.group, V(1.1, 0.4, 1), at(h, 0, 1, 0, 0, 1, 0), ctx.c1:Lerp(WHITE, 0.4))
		part(ctx, h.group, V(0.5, 0.5, 0.5), at(h, 0, 1, 0, 0, 1.4, 0), ctx.c3)
	end,
	flame = function(ctx, h)
		part(ctx, h.group, V(0.95, 0.7, 0.8), at(h, 0, 1, 0, 0, 0.25, 0), ctx.c1, { neon = true })
		part(ctx, h.group, V(0.6, 0.8, 0.5), at(h, 0, 1, 0, 0.1, 0.8, 0) * ang(0, 0, -10), ctx.c2, { neon = true })
		part(ctx, h.group, V(0.3, 0.6, 0.3), at(h, 0, 1, 0, -0.05, 1.3, 0) * ang(0, 0, 12), WHITE:Lerp(ctx.c2, 0.4), { neon = true })
		part(ctx, h.group, V(0.3, 0.6, 0.3), at(h, 0, 1, 0, -0.5, 0.6, 0) * ang(0, 0, 18), ctx.c2, { neon = true })
	end,
	dome = function(ctx, h)
		part(ctx, h.group, V(3.1, 0.55, 2.9), at(h, 0, 0.2, 0, 0, 0.5, 0), ctx.c2, { trans = 0.25 })
		part(ctx, h.group, V(1.2, 0.4, 1.1), at(h, 0, 1, 0, 0, 0.65, 0), ctx.c2, { trans = 0.15, neon = true })
	end,
	crest = function(ctx, h)
		part(ctx, h.group, V(0.3, 0.5, 1.5), at(h, 0, 0.8, 1, 0, 0.35, 0.2) * ang(26, 0, 0), ctx.c3)
	end,
	helm = function(ctx, h)
		part(ctx, h.group, V(h.size.X + 0.2, 0.7, h.size.Z + 0.2), at(h, 0, 0.75, 0), ctx.c2)
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.25, h.size.Y * 0.8, h.size.Z + 0.1), at(h, s, -0.1, 0), ctx.c2)
		end
		part(ctx, h.group, V(0.3, 0.75, 1.6), at(h, 0, 1, 0.1, 0, 0.5, 0), ctx.c3, { neon = ctx.rarity >= 6 })
	end,
	pirate = function(ctx, h)
		part(ctx, h.group, V(2.3, 0.7, 0.4), at(h, 0, 1, -0.5, 0, 0.3, 0), BLACK)
		part(ctx, h.group, V(1.6, 0.5, 1.2), at(h, 0, 1, 0, 0, 0.25, 0), BLACK)
		part(ctx, h.group, V(0.5, 0.4, 0.1), at(h, 0, 1, -0.5, 0, 0.35, -0.23), WHITE)
		part(ctx, h.group, V(2.4, 0.14, 0.44), at(h, 0, 1, -0.5, 0, 0.66, 0), ctx.c3)
	end,
	space = function(ctx, h)
		part(ctx, h.group, V(h.size.X + 0.35, h.size.Y + 0.35, h.size.Z + 0.35), h.cf, rgb(180, 226, 255), { trans = 0.7 })
		part(ctx, h.group, V(h.size.X + 0.4, 0.3, h.size.Z + 0.4), at(h, 0, -1, 0), ctx.c2)
		part(ctx, h.group, V(0.14, 0.7, 0.14), at(h, 0.6, 1, 0, 0, 0.45, 0), ctx.c3)
		part(ctx, h.group, V(0.3, 0.3, 0.3), at(h, 0.6, 1, 0, 0, 0.85, 0), ctx.c2, { neon = true })
	end,
	lure = function(ctx, h)
		part(ctx, h.group, V(0.14, 1, 0.14), at(h, 0, 1, -0.3, 0, 0.4, 0) * ang(-20, 0, 0), ctx.c1)
		part(ctx, h.group, V(0.14, 0.14, 0.9), at(h, 0, 1, -0.3, 0, 0.9, -0.55), ctx.c1)
		part(ctx, h.group, V(0.45, 0.45, 0.45), at(h, 0, 1, -0.3, 0, 0.7, -1), ctx.c2, { neon = true })
	end,
	pharaoh = function(ctx, h)
		part(ctx, h.group, V(h.size.X + 0.25, 0.45, h.size.Z + 0.2), at(h, 0, 1, 0), GOLD)
		for _, s in { -1, 1 } do
			for i = 0, 2 do
				part(ctx, h.group, V(0.4, 0.55, 1), at(h, s, 0.5 - i * 0.68, 0.2, s * 0.15, 0, 0), if i % 2 == 0 then ctx.c2 else GOLD)
			end
		end
		part(ctx, h.group, V(0.24, 0.5, 0.24), at(h, 0, 1, -1, 0, 0.35, 0), ctx.c2, { neon = true })
	end,
	fuse = function(ctx, h)
		part(ctx, h.group, V(1.2, 0.3, 1.2), at(h, 0, 1, 0, 0, 0.1, 0), rgb(60, 62, 72))
		part(ctx, h.group, V(0.18, 0.8, 0.18), at(h, 0, 1, 0, 0.1, 0.6, 0) * ang(0, 0, -16), rgb(214, 190, 140))
		part(ctx, h.group, V(0.5, 0.5, 0.5), at(h, 0, 1, 0, 0.25, 1.1, 0) * ang(45, 45, 0), ctx.c3, { neon = true })
	end,
	snakes = function(ctx, h)
		for i = 0, 6 do
			local x = -0.75 + i * 0.25
			local up = 0.5 + (i % 2) * 0.35
			part(ctx, h.group, V(0.24, up + 0.3, 0.26), at(h, 0, 1, 0, x, up / 2, (i % 3 - 1) * 0.35) * ang(0, 0, -x * 22), ctx.c1:Lerp(ctx.c2, 0.3))
			part(ctx, h.group, V(0.32, 0.26, 0.42), at(h, 0, 1, 0, x * 1.3, up + 0.15, (i % 3 - 1) * 0.35 - 0.12), ctx.c3)
		end
	end,
	volcano = function(ctx, h)
		part(ctx, h.group, V(1.5, 0.5, 1.4), at(h, 0, 1, 0, 0, 0.2, 0), ctx.c1)
		part(ctx, h.group, V(1, 0.45, 0.95), at(h, 0, 1, 0, 0, 0.6, 0), ctx.c1)
		part(ctx, h.group, V(0.65, 0.3, 0.6), at(h, 0, 1, 0, 0, 0.9, 0), ctx.c2, { neon = true })
		part(ctx, h.group, V(0.2, 0.7, 0.12), at(h, 0, 1, 0, 0.25, 0.35, -0.68), ctx.c2, { neon = true })
	end,
	bolt = function(ctx, h)
		part(ctx, h.group, V(0.3, 0.8, 0.2), at(h, 0, 1, 0, 0.1, 0.35, 0) * ang(0, 0, -24), ctx.c2, { neon = true })
		part(ctx, h.group, V(0.3, 0.8, 0.2), at(h, 0, 1, 0, 0.1, 0.9, 0) * ang(0, 0, -24), ctx.c2, { neon = true })
	end,
	sun = function(ctx, h)
		local c = at(h, 0, 1, 0, 0, 0.85, 0.1)
		part(ctx, h.group, V(0.9, 0.9, 0.3), c, ctx.c2, { neon = true })
		for i = 0, 7 do
			part(ctx, h.group, V(0.18, 0.45, 0.18), c * CFrame.Angles(0, 0, i * math.pi / 4) * CF(0, 0.75, 0), GOLD, { neon = true })
		end
	end,
	hood = function(ctx, h)
		part(ctx, h.group, V(h.size.X + 0.2, 0.5, h.size.Z + 0.3), at(h, 0, 1, 0, 0, 0.1, 0), ctx.c1:Lerp(BLACK, 0.3))
		part(ctx, h.group, V(1.5, 1.3, 0.1), at(h, 0, 0, -1), BLACK, { keep = true })
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.3, 2, 0.4), at(h, s * 0.9, 0, -1, 0, 0, -0.05), ctx.c1:Lerp(BLACK, 0.3))
		end
	end,
	phone = function(ctx, h)
		part(ctx, h.group, V(h.size.X + 0.3, 0.22, 0.4), at(h, 0, 1, 0, 0, 0.15, 0), ctx.c1:Lerp(WHITE, 0.2))
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.35, 0.9, 0.9), at(h, s, 0.1, 0, s * 0.12, 0, 0), ctx.c3, { neon = true })
		end
	end,
	glitch = function(ctx, h)
		for i, q in { { -0.7, 0.4 }, { 0.1, 0.75 }, { 0.75, 0.35 } } do
			part(ctx, h.group, V(0.5, 0.5, 0.5), at(h, 0, 1, 0, q[1], q[2], (i - 2) * 0.4), if i == 2 then ctx.c2 else ctx.c3, { neon = true })
		end
	end,
	jester = function(ctx, h)
		part(ctx, h.group, V(h.size.X + 0.1, 0.5, h.size.Z + 0.1), at(h, 0, 1, 0, 0, 0.1, 0), ctx.c2)
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.9, 0.5, 0.6), at(h, s, 1, 0, 0, 0.45, 0) * ang(0, 0, s * 25), if s < 0 then ctx.c2 else ctx.c3)
			part(ctx, h.group, V(0.36, 0.36, 0.36), at(h, s, 1, 0, s * 0.55, 0.3, 0), GOLD, { neon = true })
		end
	end,
	ribbon = function(ctx, h)
		for _, s in { -1, 1 } do
			part(ctx, h.group, V(0.6, 0.5, 0.3), at(h, 0, 1, -0.3, s * 0.4, 0.2, 0) * ang(0, 0, s * 16), ctx.c3)
		end
		part(ctx, h.group, V(0.3, 0.3, 0.36), at(h, 0, 1, -0.3, 0, 0.2, 0), WHITE)
	end,
}

-- ============================================================
--  꼬리
-- ============================================================
local RAINBOW = { rgb(255, 88, 100), rgb(255, 168, 60), rgb(255, 232, 90), rgb(96, 224, 120), rgb(88, 178, 255), rgb(184, 112, 255) }

local function tail(ctx: Ctx, t: Box, style: string)
	local base = at(t, 0, -0.1, 1)
	groupOf(ctx, "Tail", base, "Body")
	local g = "Tail"
	local function seg(w: number, h: number, l: number, x: number, y: number, z: number, rx: number, c: Color3, neon: boolean?)
		part(ctx, g, V(w, h, l), base * CF(x, y, z) * ang(rx, 0, 0), c, { neon = neon })
	end
	if style == "up" then
		seg(0.34, 0.34, 0.6, 0, 0.35, 0.2, 40, ctx.c1)
		seg(0.34, 0.7, 0.34, 0, 0.8, 0.42, 12, ctx.c3)
	elseif style == "thin" or style == "long" or style == "tuft" then
		seg(0.24, 0.24, 0.8, 0, 0.15, 0.35, 20, ctx.c1)
		seg(0.22, 0.8, 0.22, 0, 0.6, 0.75, 16, ctx.c1)
		if style == "tuft" then
			seg(0.5, 0.5, 0.5, 0, 1.15, 0.85, 16, ctx.c3)
		elseif style == "long" then
			seg(0.5, 0.5, 1.4, 0, 1, 1.2, -30, ctx.c2)
		else
			seg(0.24, 0.3, 0.24, 0, 1.05, 0.85, 16, ctx.c3)
		end
	elseif style == "puff" then
		seg(0.6, 0.6, 0.5, 0, 0.25, 0.2, 0, ctx.c2:Lerp(WHITE, 0.3))
	elseif style == "curl" then
		seg(0.2, 0.2, 0.4, 0, 0.3, 0.15, 0, ctx.c2)
		seg(0.2, 0.5, 0.2, 0.15, 0.5, 0.35, 0, ctx.c2)
		seg(0.4, 0.2, 0.2, 0, 0.75, 0.35, 0, ctx.c2)
	elseif style == "fluffy" then
		seg(0.5, 0.5, 0.7, 0, 0.1, 0.3, 24, ctx.c1)
		seg(0.85, 0.85, 1.1, 0, 0.55, 0.95, 36, ctx.c1)
		seg(0.6, 0.6, 0.6, 0, 1.05, 1.6, 36, ctx.c2)
	elseif style == "ring" then
		for i = 0, 4 do
			seg(0.55, 0.55, 0.36, 0, 0.1 + i * 0.16, 0.2 + i * 0.34, 24, if i % 2 == 0 then ctx.c1 else ctx.c2)
		end
	elseif style == "lizard" or style == "devil" or style == "ice" then
		seg(0.95, 0.85, 0.9, 0, -0.35, 0.3, -12, ctx.c1)
		seg(0.66, 0.6, 0.9, 0, -0.55, 1, -8, ctx.c1)
		seg(0.42, 0.4, 0.8, 0, -0.6, 1.7, 6, ctx.c1)
		if style == "devil" then
			seg(0.9, 0.25, 0.6, 0, -0.5, 2.3, 10, ctx.c2, true)
		elseif style == "ice" then
			seg(0.3, 0.9, 0.4, 0, -0.35, 2.15, 30, ctx.c2, true)
			seg(0.9, 0.3, 0.4, 0, -0.5, 2.15, 10, ctx.c2, true)
		else
			seg(0.26, 0.26, 0.5, 0, -0.5, 2.25, 14, ctx.c3)
		end
	elseif style == "flame" then
		seg(0.36, 0.36, 0.8, 0, 0.1, 0.35, 24, ctx.c1)
		seg(0.75, 0.75, 0.7, 0, 0.5, 0.95, 40, ctx.c2, true)
		seg(0.45, 0.55, 0.5, 0, 1, 1.3, 50, ctx.c1, true)
	elseif style == "bolt" then
		seg(0.3, 0.3, 0.9, 0, 0.3, 0.4, 45, ctx.c2, true)
		seg(0.3, 0.3, 0.8, 0, 0.6, 0.9, -30, ctx.c2, true)
		seg(0.5, 0.3, 1, 0, 1, 1.4, 50, ctx.c2, true)
	elseif style == "fish" or style == "thinfish" then
		local c = ctx.c3
		if style == "fish" then
			seg(0.24, 1.1, 0.9, 0, 0.55, 0.9, 30, c)
			seg(0.24, 1.1, 0.9, 0, -0.3, 0.9, -30, c)
		else
			seg(0.3, 0.5, 1, 0, 0, 0.8, 0, ctx.c1)
			seg(0.2, 0.7, 0.9, 0, 0, 1.6, 0, c)
		end
	elseif style == "shark" then
		seg(0.4, 0.6, 0.7, 0, 0.1, 0.7, 0, ctx.c1)
		seg(0.24, 1.3, 0.55, 0, 0.7, 1.35, 30, ctx.c3)
		seg(0.24, 0.8, 0.45, 0, -0.35, 1.25, -30, ctx.c3)
	elseif style == "lobster" then
		for i = 0, 2 do
			seg(1.6 - i * 0.3, 0.6, 0.45, 0, -0.1 - i * 0.05, 0.2 + i * 0.42, 0, ctx.c1)
		end
		seg(1.9, 0.2, 0.6, 0, -0.2, 1.6, 0, ctx.c2)
	elseif style == "beaver" then
		seg(0.95, 0.22, 1.5, 0, -0.5, 0.6, 16, ctx.c3)
	elseif style == "scorpion" then
		seg(0.5, 0.5, 0.7, 0, 0.3, 0.3, 40, ctx.c1)
		seg(0.45, 0.9, 0.45, 0, 1, 0.65, 0, ctx.c1)
		seg(0.42, 0.42, 0.8, 0, 1.55, 0.35, -14, ctx.c1)
		seg(0.5, 0.5, 0.5, 0, 1.6, -0.25, 0, ctx.c3)
		seg(0.18, 0.5, 0.18, 0, 1.3, -0.45, 20, ctx.c2)
	elseif style == "antenna" then
		seg(0.14, 0.9, 0.14, 0, 0.55, 0.1, 20, ctx.c2)
		seg(0.34, 0.34, 0.34, 0, 1.05, 0.28, 0, ctx.c3, true)
	elseif style == "feather1" or style == "feather" then
		for i = -1, 1 do
			part(ctx, g, V(0.42, 0.18, if style == "feather" then 1.7 else 0.9), base * CF(i * 0.35, -0.1, 0.5) * ang(-14, i * 16, 0), if i == 0 then ctx.c1 else ctx.c2)
		end
	elseif style == "peacock" then
		for i = -4, 4 do
			local a = base * CF(0, -0.2, 0.15) * ang(-12, 0, i * 20)
			part(ctx, g, V(0.36, 2.5, 0.14), a * CF(0, 1.3, 0), ctx.c2)
			part(ctx, g, V(0.6, 0.6, 0.18), a * CF(0, 2.6, -0.02), ctx.c1)
			flat(ctx, g, V(0.3, 0.3, 0.1), a * CF(0, 2.6, -0.14), ctx.c3, true)
		end
	elseif style == "rainbow" then
		for i, c in RAINBOW do
			part(ctx, g, V(0.2, 0.5, 1.7 - math.abs(i - 3.5) * 0.18), base * CF((i - 3.5) * 0.2, -0.15, 0.65) * ang(-30, 0, 0), c, { neon = ctx.rarity >= 7 })
		end
	elseif style == "phoenix" then
		for i = -2, 2 do
			local a = base * ang(-24, i * 14, 0)
			part(ctx, g, V(0.42, 0.18, 1.9), a * CF(0, -0.1, 0.9), if i % 2 == 0 then ctx.c1 else ctx.c2, { neon = true })
			part(ctx, g, V(0.6, 0.22, 0.6), a * CF(0, -0.1, 2), ctx.c3, { neon = true })
		end
	elseif style == "nine" then
		for i = -4, 4 do
			local a = base * ang(if i % 2 == 0 then 38 else 62, i * 17, 0)
			part(ctx, g, V(0.38, 0.38, 1.3), a * CF(0, 0.1, 0.7), ctx.c1)
			part(ctx, g, V(0.5, 0.5, 0.75), a * CF(0, 0.1, 1.6), ctx.c2, { neon = true })
		end
	elseif style == "meteor" then
		for i = 0, 3 do
			seg(0.8 - i * 0.16, 0.8 - i * 0.16, 0.6, 0, 0.1 + i * 0.2, 0.3 + i * 0.5, 20, if i % 2 == 0 then ctx.c2 else ctx.c3, true)
		end
	elseif style == "galaxy" then
		for i = 0, 5 do
			part(ctx, g, V(0.75 - i * 0.09, 0.75 - i * 0.09, 0.55), base * CF(math.sin(i * 1.1) * 0.4, 0.1 + i * 0.2, 0.2 + i * 0.42), if i % 2 == 0 then ctx.c2 else ctx.c3, { neon = true, trans = i * 0.07 })
		end
	elseif style == "snake" then
		for i = 0, 4 do
			seg(0.5, 0.5, 0.55, math.sin(i) * 0.3, 0.1 + i * 0.35, 0.3 + math.sin(i * 0.9) * 0.45, 30, if i % 2 == 0 then ctx.c2 else ctx.c1)
		end
		seg(0.7, 0.5, 0.8, 0, 2, 0.1, 0, ctx.c2)
		for _, s in { -1, 1 } do
			flat(ctx, g, V(0.14, 0.16, 0.06), base * CF(s * 0.18, 2.08, -0.31), ctx.c3, true)
		end
	elseif style == "mermaid" then
		part(ctx, "Body", V(1.4, 0.9, 1.1), CF(0, 0.7, 0), ctx.c2)
		part(ctx, "Body", V(1, 0.6, 1), CF(0, 0.3, 0.45), ctx.c2)
		part(ctx, g, V(0.7, 0.4, 0.9), CF(0, 0.25, 1.1), ctx.c2)
		for _, s in { -1, 1 } do
			part(ctx, g, V(0.9, 0.18, 0.8), CF(s * 0.5, 0.35, 1.8) * ang(-20, s * 24, 0), ctx.c2:Lerp(WHITE, 0.35), { neon = true })
		end
	end
end

-- ============================================================
--  날개
-- ============================================================
local function wings(ctx: Ctx, t: Box, styleFull: string)
	local style, countText = string.match(styleFull, "^(%a+)(%d*)$")
	style = style or styleFull
	local pairsN = math.max(1, math.floor((tonumber(countText or "") or 2) / 2))
	for _, s in { -1, 1 } do
		local g = if s < 0 then "WingL" else "WingR"
		local pivot = at(t, s * 0.75, 0.45, 0.75)
		if style == "flip" or style == "bird" or style == "bee" or style == "fly" or style == "rainbow" or style == "scarab" or style == "manta" then
			pivot = at(t, s, 0.3, 0.1)
		end
		groupOf(ctx, g, pivot, "Body")
		-- 깃털 하나: 각도(도), 시작거리, 길이, 두께
		local function feather(a: number, len: number, w: number, c: Color3, neon: boolean?, off: number?, z: number?, trans: number?)
			local cf = pivot * CF(0, 0, z or 0) * ang(0, s * -18, 0) * ang(0, 0, if s > 0 then a else 180 - a) * CF(len / 2 + (off or 0), 0, 0)
			part(ctx, g, V(len, w, 0.2), cf, c, { neon = neon, trans = trans })
		end
		if style == "flip" then
			part(ctx, g, V(0.24, 1.3, 0.8), pivot * CF(s * 0.14, -0.35, 0) * ang(0, 0, s * 16), ctx.c1)
		elseif style == "bird" then
			part(ctx, g, V(0.26, 1, 1.4), pivot * CF(s * 0.12, -0.15, 0.1) * ang(0, 0, s * 10), ctx.c1:Lerp(BLACK, 0.12))
			part(ctx, g, V(0.28, 0.5, 1.1), pivot * CF(s * 0.18, -0.55, 0.45) * ang(0, 0, s * 10), ctx.c3)
		elseif style == "bee" then
			part(ctx, g, V(1.3, 0.1, 0.8), pivot * CF(s * 0.5, 0.75, 0) * ang(0, s * -20, s * 24), ctx.c3, { trans = 0.35 })
		elseif style == "fly" or style == "rainbow" then
			local neon = style == "rainbow"
			for k = 1, pairsN do
				local z = (k - 1) * 0.35
				if style == "rainbow" then
					for i, c in RAINBOW do
						feather(64 - i * 17, 2.5 - math.abs(i - 3) * 0.24, 0.5, c, neon, 0, z)
					end
				else
					part(ctx, g, V(1.7, 1.6, 0.14), pivot * CF(s * 0.95, 1, 0.2) * ang(0, s * -16, s * 12), ctx.c2)
					part(ctx, g, V(1, 0.9, 0.2), pivot * CF(s * 1, 1.05, 0.2) * ang(0, s * -16, s * 12), ctx.c3)
					part(ctx, g, V(1.2, 1.1, 0.14), pivot * CF(s * 0.8, -0.2, 0.2) * ang(0, s * -16, s * -12), ctx.c2)
					part(ctx, g, V(0.55, 0.5, 0.2), pivot * CF(s * 0.8, -0.2, 0.2) * ang(0, s * -16, s * -12), ctx.c3)
				end
			end
		elseif style == "scarab" then
			part(ctx, g, V(1.5, 0.3, 2), pivot * CF(s * 0.6, 0.7, 0.3) * ang(0, s * -24, s * 30), ctx.c2, { neon = true })
			part(ctx, g, V(1.3, 0.12, 1.6), pivot * CF(s * 0.9, 0.4, 0.6) * ang(0, s * -30, s * 12), ctx.c3, { trans = 0.3, neon = true })
		elseif style == "manta" then
			part(ctx, g, V(1.6, 0.35, 2), pivot * CF(s * 0.7, 0, 0) * ang(0, 0, s * 8), ctx.c1)
			part(ctx, g, V(1.2, 0.25, 1.1), pivot * CF(s * 1.9, 0.25, 0.25) * ang(0, 0, s * 18), ctx.c2)
		elseif style == "bat" or style == "dragon" then
			local bone = if style == "dragon" then ctx.c1:Lerp(BLACK, 0.18) else ctx.c1:Lerp(BLACK, 0.25)
			local skin = if style == "dragon" then ctx.c3 else ctx.c2
			local L = if style == "dragon" then 2.5 else 2.1
			feather(42, L, 0.3, bone)
			feather(18, L * 0.86, 0.7, skin, false, 0.15, 0.06)
			feather(-4, L * 0.74, 0.66, skin:Lerp(BLACK, 0.12), false, 0.15, 0.06)
			feather(-26, L * 0.54, 0.6, skin, false, 0.15, 0.06)
			feather(6, L * 0.92, 0.14, bone, false, 0.1, -0.06)
			feather(-16, L * 0.7, 0.14, bone, false, 0.1, -0.06)
			if style == "dragon" then
				part(ctx, g, V(0.3, 0.55, 0.3), pivot * ang(0, s * -18, 0) * CF(s * L * 0.76, L * 0.74, 0), ctx.c2)
			end
		elseif style == "bone" then
			for i = 0, 3 do
				feather(46 - i * 24, 2.4 - i * 0.3, 0.2, ctx.c1)
				feather(46 - i * 24, 0.3, 0.3, ctx.c2, true, 2.3 - i * 0.3)
			end
		elseif style == "eagle" then
			for i = 0, 4 do
				feather(40 - i * 17, 2.2 - i * 0.2, 0.5, if i % 2 == 0 then ctx.c1 else ctx.c1:Lerp(ctx.c2, 0.3), false, 0, i * 0.03)
			end
			feather(30, 1.1, 0.7, ctx.c2, false, 0, -0.08)
		else
			-- angel / flame / energy / crystal : 여러 쌍 가능
			for k = 1, pairsN do
				local tilt = if pairsN == 1 then 16 else 44 - (k - 1) * (88 / math.max(1, pairsN - 1)) * (if pairsN == 2 then 0.62 else 0.72)
				local L = if k == 1 then 2.5 elseif k == 2 then 2.2 else 1.8
				local z = (k - 1) * 0.16
				if style == "angel" then
					for i = 0, 3 do
						local c = if k % 2 == 0 then ctx.c2:Lerp(WHITE, 0.5) else WHITE:Lerp(ctx.c1, 0.15)
						feather(tilt + 16 - i * 13, L - i * 0.3, 0.42, c, false, 0, z + i * 0.05)
					end
					feather(tilt + 20, L * 0.6, 0.24, GOLD, ctx.rarity >= 7, 0, z - 0.1)
				elseif style == "flame" then
					for i = 0, 4 do
						feather(tilt + 24 - i * 13, L - (i % 2) * 0.5, 0.42, if i % 3 == 0 then ctx.c1 elseif i % 3 == 1 then ctx.c2 else ctx.c3, true, 0, z + i * 0.03)
					end
				elseif style == "crystal" then
					for i = 0, 3 do
						feather(tilt + 20 - i * 19, L - i * 0.28, 0.34, if i % 2 == 0 then ctx.c2 else ctx.c3, true, 0.15, z + i * 0.03, 0.12)
					end
				else -- energy
					for i = 0, 3 do
						feather(tilt + 18 - i * 15, L - i * 0.3, 0.26, if i % 2 == 0 then ctx.c2 else ctx.c3, true, 0.4, z + i * 0.04, 0.05)
					end
				end
			end
		end
	end
end

-- ============================================================
--  등 장식
-- ============================================================
local function rays(ctx: Ctx, t: Box)
	local c = at(t, 0, 0.35, 1, 0, 0.1, 0.5)
	groupOf(ctx, "Rays", c, "Body")
	local n = if ctx.rarity >= 8 then 16 else 12
	for i = 0, n - 1 do
		local a = c * CFrame.Angles(0, 0, i / n * math.pi * 2)
		local long = i % 2 == 0
		part(ctx, "Rays", V(0.2, if long then 1.1 else 0.65, 0.14), a * CF(0, if long then 2.5 else 2.2, 0), if long then ctx.c2 else ctx.c3, { neon = true })
		part(ctx, "Rays", V(0.72, 0.18, 0.16), a * CF(0, 1.72, 0), GOLD, { neon = true })
	end
end

local Backs: { [string]: (Ctx, Box, Box) -> () } = {
	spikes = function(ctx, t)
		local quills = ctx.opts.body == "fish" and 6 or 4
		for i = 0, quills - 1 do
			local z = -0.8 + i * 1.7 / math.max(1, quills - 1)
			part(ctx, "Body", V(0.3, 0.75, 0.36), at(t, 0, 1, z, 0, 0.3, 0) * ang(-20, 0, 0), ctx.c3)
			if ctx.opts.body ~= "serp" then
				for _, s in { -1, 1 } do
					part(ctx, "Body", V(0.26, 0.6, 0.3), at(t, s * 0.65, 1, z, 0, 0.16, 0) * ang(-20, 0, s * -24), ctx.c2)
				end
			end
		end
	end,
	wool = function(ctx, t, h)
		part(ctx, "Body", t.size + V(0.5, 0.45, 0.35), t.cf * CF(0, 0.2, 0.1), ctx.c1)
		for _, q in { { -0.7, -0.8 }, { 0.7, -0.6 }, { -0.6, 0.2 }, { 0.6, 0.4 }, { 0, 0.9 }, { 0, -0.2 } } do
			part(ctx, "Body", V(0.9, 0.5, 0.8), at(t, 0, 1, 0, q[1], 0.45, q[2]), ctx.c3:Lerp(WHITE, 0.35))
		end
		part(ctx, h.group, V(1.6, 0.5, 1.2), at(h, 0, 1, 0.1, 0, 0.1, 0), ctx.c3:Lerp(WHITE, 0.35))
	end,
	snail = function(ctx)
		part(ctx, "Body", V(1.3, 2.1, 2.1), CF(0, 2.1, 0.75), ctx.c2)
		part(ctx, "Body", V(1.5, 1.4, 1.4), CF(0, 2.1, 0.75), ctx.c3)
		part(ctx, "Body", V(1.7, 0.7, 0.7), CF(0, 2.1, 0.75), ctx.c2)
	end,
	mane = function(ctx, t, h)
		local serp = ctx.opts.body == "serp"
		for i = 0, 4 do
			local c = if ctx.opts.tail == "rainbow" then RAINBOW[i + 1] else ctx.c2
			part(ctx, h.group, V(0.42, 0.6, 0.45), at(h, 0, 1 - i * 0.45, 1, 0, 0.15, if i == 0 then -0.2 else 0.1), c, { neon = serp })
		end
		part(ctx, h.group, V(0.42, 0.35, 0.8), at(h, 0, 1, -0.2, 0, 0.12, 0), ctx.c2)
		if serp or ctx.opts.body == "dragon" then
			for _, s in { -1, 1 } do
				part(ctx, h.group, V(0.5, 0.9, 0.3), at(h, s, 0, 0.9, s * 0.2, 0, 0) * ang(0, 0, s * 20), ctx.c2, { neon = true })
			end
		end
	end,
	ice = function(ctx, t)
		for _, q in { { 0, -0.5, 1.1, 0 }, { -0.5, 0, 0.8, 22 }, { 0.5, 0.1, 0.9, -22 }, { 0, 0.65, 0.8, 0 } } do
			part(ctx, "Body", V(0.45, q[3], 0.45), at(t, q[1], 1, q[2], 0, q[3] * 0.38, 0) * ang(-10, 45, q[4]), ctx.c3, { neon = ctx.rarity >= 4 })
		end
	end,
	crystal = function(ctx, t)
		for i, q in { { 0, 0, 1.6, 0 }, { -0.55, 0.3, 1.1, 24 }, { 0.55, 0.2, 1.2, -24 }, { 0.2, 0.75, 0.9, -10 }, { -0.25, -0.6, 0.9, 12 } } do
			part(ctx, "Body", V(0.5, q[3], 0.5), at(t, q[1], 1, q[2], 0, q[3] * 0.38, 0) * ang(-8, 40, q[4]), if i % 2 == 1 then ctx.c2 else ctx.c3, { neon = ctx.rarity >= 3 })
		end
	end,
	crystalking = function(ctx, t)
		for i = 0, 8 do
			local a = i * math.pi * 2 / 8
			local r = if i == 8 then 0 else 0.85
			local hgt = if i == 8 then 2.6 else 1.3 + (i % 2) * 0.5
			part(ctx, "Body", V(0.55, hgt, 0.55), at(t, 0, 1, 0, math.cos(a) * r, hgt * 0.35, math.sin(a) * r) * ang(math.sin(a) * 22 * (r > 0 and 1 or 0), 45, -math.cos(a) * 22 * (r > 0 and 1 or 0)), if i % 2 == 0 then ctx.c2 else ctx.c3, { neon = true })
		end
	end,
	plates = function(ctx, t)
		for i = 0, 4 do
			local sz = 0.95 - math.abs(i - 2) * 0.2
			part(ctx, "Body", V(0.24, sz, sz), at(t, 0, 1, -0.85 + i * 0.44, 0, sz * 0.35, 0) * ang(45, 0, 0), ctx.c2)
		end
	end,
	fin = function(ctx, t)
		part(ctx, "Body", V(0.26, 1, 0.9), at(t, 0, 1, 0, 0, 0.35, 0.1) * ang(-24, 0, 0), ctx.c3)
		part(ctx, "Body", V(0.24, 0.5, 0.5), at(t, 0, 1, 0, 0, 0.85, 0.5) * ang(-24, 0, 0), ctx.c3)
	end,
	flame = function(ctx, t)
		for i = 0, 3 do
			local hgt = 1.1 - i * 0.15
			part(ctx, "Body", V(0.5, hgt, 0.5), at(t, 0, 1, -0.7 + i * 0.5, 0, hgt * 0.35, 0) * ang(-24, 0, if i % 2 == 0 then 10 else -10), if i % 2 == 0 then ctx.c2 else ctx.c3, { neon = true })
		end
	end,
	bolt = function(ctx, t)
		for i = 0, 2 do
			part(ctx, "Body", V(0.26, 0.8, 0.3), at(t, 0, 1, -0.6 + i * 0.6, 0, 0.3, 0) * ang(-35, 0, 0), ctx.c2, { neon = true })
			part(ctx, "Body", V(0.24, 0.6, 0.26), at(t, 0, 1, -0.6 + i * 0.6, 0, 0.8, 0.1) * ang(25, 0, 0), ctx.c2, { neon = true })
		end
	end,
	bomb = function(ctx, t)
		part(ctx, "Body", V(1.6, 1.3, 1.5), at(t, 0, 1, 0.2, 0, 0.9, 0), rgb(36, 38, 48))
		part(ctx, "Body", V(0.16, 0.7, 0.16), at(t, 0, 1, 0.2, 0, 1.8, 0), rgb(220, 196, 150))
		part(ctx, "Body", V(0.42, 0.42, 0.42), at(t, 0, 1, 0.2, 0, 2.2, 0) * ang(45, 0, 45), ctx.c3, { neon = true })
	end,
	pack = function(ctx, t)
		part(ctx, "Body", V(1.3, 1.2, 0.6), at(t, 0, 0.1, 1, 0, 0, 0.25), rgb(190, 72, 58))
		part(ctx, "Body", V(0.18, 2, 0.18), at(t, 0.5, 0.6, 1, 0, 0.3, 0.3) * ang(0, 0, 24), rgb(140, 96, 56))
		part(ctx, "Body", V(1.2, 0.24, 0.24), at(t, 0.5, 0.6, 1, -0.38, 1.2, 0.3) * ang(0, 0, 24), rgb(170, 178, 190))
	end,
	tank = function(ctx, t)
		for _, s in { -1, 1 } do
			part(ctx, "Body", V(0.6, 1.5, 0.55), at(t, s * 0.4, 0.05, 1, 0, 0, 0.25), ctx.c2)
		end
	end,
	jet = function(ctx, t)
		for _, s in { -1, 1 } do
			part(ctx, "Body", V(0.6, 1.3, 0.6), at(t, s * 0.5, 0, 1, 0, 0, 0.28), rgb(160, 168, 182))
			part(ctx, "Body", V(0.62, 0.3, 0.62), at(t, s * 0.5, 0, 1, 0, 0.55, 0.28), ctx.c3)
			part(ctx, "Body", V(0.4, 0.7, 0.4), at(t, s * 0.5, -1, 1, 0, -0.1, 0.28), rgb(255, 170, 50), { neon = true })
		end
	end,
	cape = function(ctx, t)
		local c = if ctx.rarity >= 7 then ctx.c2 elseif ctx.opts.hat == "crown" or ctx.opts.hat == "helm" or ctx.opts.hat == "kingcrown" then rgb(196, 30, 56) else ctx.c2:Lerp(BLACK, 0.1)
		part(ctx, "Body", V(t.size.X + 0.3, 0.3, 0.5), at(t, 0, 1, 0.6, 0, 0, 0.1), GOLD)
		part(ctx, "Body", V(t.size.X + 0.35, t.size.Y * 0.95, 0.18), at(t, 0, -0.1, 1, 0, 0, 0.2) * ang(-10, 0, 0), c)
		part(ctx, "Body", V(t.size.X + 0.6, 0.4, 0.2), at(t, 0, -1, 1, 0, 0, 0.42), c:Lerp(BLACK, 0.2))
	end,
	sword = function(ctx, t)
		local a = at(t, 0, 0.2, 1, 0, 0, 0.25) * ang(0, 0, 40)
		part(ctx, "Body", V(0.3, 2.4, 0.14), a * CF(0, 0.5, 0), rgb(214, 226, 240), { neon = ctx.rarity >= 6 })
		part(ctx, "Body", V(0.9, 0.2, 0.24), a * CF(0, -0.75, 0), GOLD)
		part(ctx, "Body", V(0.2, 0.7, 0.2), a * CF(0, -1.15, 0), ctx.c2)
	end,
	axe = function(ctx, t)
		local a = at(t, 0, 0.3, 1, 0, 0, 0.25) * ang(0, 0, -40)
		part(ctx, "Body", V(0.22, 3, 0.22), a, rgb(120, 76, 42))
		part(ctx, "Body", V(1.5, 0.9, 0.18), a * CF(0, 1.2, 0), rgb(200, 210, 224))
	end,
	scythe = function(ctx)
		part(ctx, "ArmR", V(0.2, 3.8, 0.2), CF(1.75, 2.1, -0.5) * ang(0, 0, -6), rgb(96, 66, 48))
		part(ctx, "ArmR", V(1.7, 0.4, 0.14), CF(1.1, 4, -0.5) * ang(0, 0, 14), ctx.c3, { neon = true })
		part(ctx, "ArmR", V(0.7, 0.3, 0.14), CF(0.15, 3.65, -0.5) * ang(0, 0, 38), ctx.c3, { neon = true })
	end,
	key = function(ctx, t)
		groupOf(ctx, "Rays", at(t, 0, 0.1, 1, 0, 0, 0.4), "Body")
		local c = at(t, 0, 0.1, 1, 0, 0, 0.4)
		part(ctx, "Rays", V(0.2, 0.2, 0.7), c, ctx.c2)
		for _, s in { -1, 1 } do
			part(ctx, "Rays", V(0.7, 0.6, 0.2), c * CF(s * 0.5, 0, 0.35), ctx.c2)
		end
	end,
	saddle = function(ctx, t)
		part(ctx, "Body", V(t.size.X + 0.2, 0.9, 1.1), at(t, 0, 0.55, 0.1), ctx.c2)
		part(ctx, "Body", V(t.size.X + 0.26, 0.2, 1.2), at(t, 0, 0.05, 0.1), GOLD)
	end,
	scarf = function(ctx, t)
		part(ctx, "Body", V(t.size.X + 0.2, 0.36, t.size.Z + 0.3), at(t, 0, 0.95, 0), ctx.c3)
		part(ctx, "Body", V(0.4, 0.9, 0.18), at(t, 0.5, 0.5, -1, 0, 0, -0.12), ctx.c3)
		for i = 0, 1 do
			flat(ctx, "Body", V(0.18, 0.18, 0.08), at(t, 0, 0.1 - i * 0.5, -1, -0.1, 0, -0.03), BLACK)
		end
	end,
	cannon = function(ctx, t)
		for _, s in { -1, 1 } do
			part(ctx, "Body", V(0.7, 0.7, 0.9), at(t, s * 0.85, 1, 0.2, 0, 0.35, 0), ctx.c3)
			part(ctx, "Body", V(0.42, 0.42, 1.5), at(t, s * 0.85, 1, 0.2, 0, 0.42, -1), rgb(120, 128, 142))
			part(ctx, "Body", V(0.5, 0.5, 0.2), at(t, s * 0.85, 1, 0.2, 0, 0.42, -1.75), ctx.c2, { neon = true })
		end
	end,
	volcano = function(ctx, t)
		for i = 0, 2 do
			local w = 2 - i * 0.5
			part(ctx, "Body", V(w, 0.5, w), at(t, 0, 1, 0, 0, 0.3 + i * 0.48, 0), ctx.c1:Lerp(BLACK, i * 0.1))
		end
		part(ctx, "Body", V(0.7, 0.3, 0.7), at(t, 0, 1, 0, 0, 1.6, 0), ctx.c2, { neon = true })
		for i = 0, 3 do
			part(ctx, "Body", V(0.24, 1.2, 0.14), at(t, 0, 1, 0, 0, 0.75, 0) * CFrame.Angles(0, i * math.pi / 2, 0) * CF(0, 0, -0.85) * ang(-22, 0, 0), ctx.c2, { neon = true })
		end
	end,
	island = function(ctx, t)
		part(ctx, "Body", V(2.1, 0.4, 2.1), at(t, 0, 1, 0, 0, 0.35, 0), rgb(104, 190, 84))
		part(ctx, "Body", V(0.4, 1.1, 0.4), at(t, 0, 1, 0.2, 0.2, 1, 0), rgb(128, 84, 50))
		part(ctx, "Body", V(1.4, 0.8, 1.4), at(t, 0, 1, 0.2, 0.2, 1.8, 0), if ctx.rarity >= 7 then ctx.c2 else rgb(76, 166, 70))
		part(ctx, "Body", V(0.9, 0.5, 0.9), at(t, 0, 1, 0.2, 0.2, 2.4, 0), if ctx.rarity >= 7 then ctx.c2:Lerp(WHITE, 0.3) else rgb(104, 196, 90))
		part(ctx, "Body", V(0.5, 0.5, 0.5), at(t, -0.5, 1, -0.5, 0, 0.7, 0), ctx.c3, { neon = ctx.rarity >= 7 })
	end,
	castle = function(ctx, t)
		part(ctx, "Body", V(1.3, 0.25, 2), at(t, 0, 1, 0, 0, 0.1, 0), rgb(150, 214, 255))
		part(ctx, "Body", V(0.9, 0.9, 1.1), at(t, 0, 1, 0.1, 0, 0.65, 0), rgb(246, 242, 232))
		for _, q in { { -0.4, -0.7 }, { 0.4, -0.7 }, { 0, 0.7 } } do
			part(ctx, "Body", V(0.45, 1.4, 0.45), at(t, 0, 1, 0.1, q[1], 0.8, q[2]), rgb(255, 250, 240))
			part(ctx, "Body", V(0.6, 0.4, 0.6), at(t, 0, 1, 0.1, q[1], 1.65, q[2]), ctx.c3, { neon = true })
		end
	end,
	star = function(ctx, t)
		for i, q in { { 0, 0.1, 0.9 }, { -0.5, 0.5, 0.55 }, { 0.5, -0.4, 0.6 } } do
			local c = at(t, q[1], 1, q[2], 0, 0.45 + i * 0.1, 0)
			part(ctx, "Body", V(q[3], q[3] * 0.34, q[3] * 0.34), c * ang(0, 0, 20), ctx.c2, { neon = true })
			part(ctx, "Body", V(q[3] * 0.34, q[3], q[3] * 0.34), c * ang(0, 0, 20), ctx.c2, { neon = true })
		end
	end,
	moon = function(ctx, t)
		local c = at(t, 0, 0.5, 1, 0, 0.6, 0.55)
		for i = 0, 7 do
			local a = rad(-60 + i * 300 / 7 + 30)
			local w = 0.35 + math.sin(i / 7 * math.pi) * 0.45
			part(ctx, "Body", V(w, 0.8, 0.24), c * CF(math.sin(a) * 1.6 * -1, math.cos(a) * 1.6 * -1, 0) * CFrame.Angles(0, 0, -a + math.pi / 2), ctx.c3, { neon = true })
		end
	end,
	clock = function(ctx, t)
		local c = at(t, 0, 0.4, 1, 0, 0.3, 0.45)
		for i = 0, 11 do
			local a = c * CFrame.Angles(0, 0, i * math.pi / 6)
			part(ctx, "Body", V(0.95, 0.24, 0.2), a * CF(0, 1.75, 0), ctx.c2, { neon = ctx.rarity >= 7 })
			if i % 3 == 0 then
				part(ctx, "Body", V(0.24, 0.45, 0.24), a * CF(0, 1.35, 0), ctx.c3, { neon = true })
			end
		end
		groupOf(ctx, "Rays", c, "Body")
		part(ctx, "Rays", V(0.18, 1.3, 0.14), c * CF(0, 0.6, 0.05), ctx.c3, { neon = true })
		part(ctx, "Rays", V(0.9, 0.18, 0.14), c * CF(0.4, 0, 0.05), ctx.c3, { neon = true })
	end,
	rays = function(ctx, t)
		rays(ctx, t)
	end,
	clockrays = function(ctx, t)
		rays(ctx, t)
		local c = at(t, 0, 0.35, 1, 0, 0.1, 0.62)
		part(ctx, "Body", V(0.2, 1.4, 0.14), c * CF(0, 0.65, 0), ctx.c3, { neon = true })
		part(ctx, "Body", V(1, 0.2, 0.14), c * CF(0.45, 0, 0), ctx.c3, { neon = true })
	end,
}

-- ============================================================
--  무늬
-- ============================================================
local Patterns: { [string]: (Ctx, Box, Box) -> () } = {
	belly = function(ctx, t)
		if ctx.opts.body == "quad" or ctx.opts.body == "fish" then
			part(ctx, "Body", V(t.size.X * 0.84, 0.24, t.size.Z * 0.86), at(t, 0, -1, 0), ctx.c2)
			part(ctx, "Body", V(t.size.X * 0.66, t.size.Y * 0.7, 0.16), at(t, 0, -0.25, -1), ctx.c2)
		else
			part(ctx, "Body", V(t.size.X * 0.66, t.size.Y * 0.82, 0.16), at(t, 0, -0.1, -1, 0, 0, -0.03), ctx.c2)
		end
	end,
	stripe = function(ctx, t, h)
		for i = 0, 2 do
			part(ctx, "Body", V(t.size.X + 0.06, t.size.Y * 0.72, 0.26), at(t, 0, 0.32, -0.55 + i * 0.58), if ctx.opts.body == "cube" then ctx.c2 else (if ctx.c3 == ctx.c1 then ctx.c2 else (if ctx.opts.body == "bug" then ctx.c2 elseif ctx.opts.horn == nil and ctx.opts.back == "mane" then ctx.c2 else ctx.c3)))
		end
		if h ~= t then
			for i = -1, 1 do
				part(ctx, h.group, V(0.2, 0.18, h.size.Z * 0.7), at(h, 0, 1, -0.1, i * 0.42, 0, 0), if ctx.opts.back == "mane" then ctx.c2 else ctx.c3)
			end
		end
	end,
	spot = function(ctx, t)
		for _, s in { -1, 1 } do
			for i, q in { { 0.5, -0.55 }, { -0.1, 0 }, { 0.45, 0.5 } } do
				part(ctx, "Body", V(0.12, 0.42, 0.45), at(t, s, q[1], q[2]), ctx.c2)
				if i ~= 2 then
					part(ctx, "Body", V(0.45, 0.12, 0.42), at(t, s * 0.5, 1, q[2], 0, if ctx.opts.body == "bug" then 0.4 else 0.03, 0), ctx.c2)
				end
			end
		end
	end,
	patch = function(ctx, t, h)
		part(ctx, "Body", V(1.1, 0.9, 1), at(t, -0.5, 0.55, 0.35), ctx.c2)
		part(ctx, "Body", V(0.9, 0.8, 0.8), at(t, 0.6, 0.2, -0.4), ctx.c2)
		if h ~= t then
			part(ctx, h.group, V(0.8, 0.8, 0.9), at(h, 0.6, 0.55, 0.3), ctx.c2)
		end
	end,
	socks = function(ctx, t, h)
		part(ctx, "Body", V(t.size.X * 0.72, t.size.Y * 0.6, 0.16), at(t, 0, -0.1, -1), ctx.c2)
		if h ~= t then
			part(ctx, h.group, V(h.size.X * 0.7, 0.4, 0.14), at(h, 0, -0.75, -1), ctx.c1:Lerp(WHITE, 0.5))
		end
	end,
	ringwood = function(ctx, t)
		part(ctx, "Body", V(1.7, 0.1, 1.5), at(t, 0, 1, 0), ctx.c2)
		part(ctx, "Body", V(1, 0.14, 0.9), at(t, 0, 1, 0), ctx.c1)
		part(ctx, "Body", V(0.5, 0.18, 0.45), at(t, 0, 1, 0), ctx.c2)
	end,
	bread = function(ctx, t)
		part(ctx, "Body", V(2.6, 0.9, 1.9), at(t, 0, 1, 0, 0, -0.1, 0), ctx.c3)
		part(ctx, "Body", V(2, 1.9, 0.1), at(t, 0, -0.05, -1), ctx.c2)
	end,
	brick = function(ctx, t)
		for i = -1, 1 do
			part(ctx, "Body", V(t.size.X + 0.05, 0.1, t.size.Z + 0.05), at(t, 0, i * 0.5, 0), ctx.c2)
		end
	end,
	grid = function(ctx, t)
		for i = -1, 1 do
			part(ctx, "Body", V(t.size.X + 0.06, 0.12, t.size.Z + 0.06), at(t, 0, i * 0.55, 0), ctx.c3)
			part(ctx, "Body", V(0.12, t.size.Y, t.size.Z + 0.06), at(t, i * 0.55, 0, 0), ctx.c3)
		end
	end,
	sprinkle = function(ctx, t)
		for i, q in { { -0.8, 0.8 }, { -0.3, 0.9 }, { 0.4, 0.82 }, { 0.85, 0.5 }, { -0.85, -0.6 }, { 0.75, -0.7 } } do
			flat(ctx, "Body", V(0.34, 0.14, 0.08), at(t, q[1], q[2], -1, 0, 0, -0.03) * ang(0, 0, i * 47), RAINBOW[i])
		end
	end,
	crack = function(ctx, t)
		for _, q in { { -0.7, 0.55, 50, 0.9 }, { -0.5, -0.55, -35, 0.7 }, { 0.65, -0.35, 60, 0.9 }, { 0.75, 0.65, -40, 0.6 } } do
			flat(ctx, "Body", V(q[4], 0.14, 0.1), at(t, q[1], q[2], -1, 0, 0, -0.02) * ang(0, 0, q[3]), ctx.c2, true)
		end
		for _, s in { -1, 1 } do
			flat(ctx, "Body", V(0.1, 0.14, 1.1), at(t, s, 0.2, 0, s * 0.01, 0, 0) * ang(40, 0, 0), ctx.c2, true)
		end
	end,
	wrap = function(ctx, t, h)
		for i = -1, 1 do
			part(ctx, "Body", V(t.size.X + 0.1, 0.2, t.size.Z + 0.1), at(t, 0, i * 0.6, 0) * ang(0, 0, i * 7), ctx.c2)
		end
		part(ctx, h.group, V(h.size.X + 0.1, 0.24, h.size.Z + 0.1), at(h, 0, 0.7, 0) * ang(0, 0, 6), ctx.c2)
		part(ctx, h.group, V(h.size.X + 0.1, 0.2, h.size.Z + 0.1), at(h, 0, -0.6, 0) * ang(0, 0, -5), ctx.c2)
	end,
	ribs = function(ctx, t)
		flat(ctx, "Body", V(t.size.X * 0.8, t.size.Y * 0.8, 0.06), at(t, 0, 0, -1), BLACK)
		part(ctx, "Body", V(0.24, t.size.Y * 0.8, 0.14), at(t, 0, 0, -1), ctx.c1)
		for i = -1, 1 do
			part(ctx, "Body", V(t.size.X * 0.74, 0.18, 0.16), at(t, 0, i * 0.5, -1), ctx.c1)
		end
	end,
	panel = function(ctx, t)
		part(ctx, "Body", V(t.size.X * 0.6, t.size.Y * 0.5, 0.14), at(t, 0, 0, -1), ctx.c2)
		flat(ctx, "Body", V(0.5, 0.14, 0.08), at(t, 0, 0.15, -1, -0.1, 0, -0.08), ctx.c3, true)
		flat(ctx, "Body", V(0.14, 0.14, 0.08), at(t, 0, 0.15, -1, 0.32, 0, -0.08), rgb(255, 80, 80), true)
		flat(ctx, "Body", V(0.7, 0.12, 0.08), at(t, 0, -0.2, -1, 0, 0, -0.08), ctx.c3, true)
	end,
	plank = function(ctx, t)
		for i = -1, 1, 2 do
			part(ctx, "Body", V(t.size.X + 0.1, 0.26, t.size.Z + 0.1), at(t, 0, i * 0.8, 0), ctx.c2)
		end
	end,
	lock = function(ctx, t)
		part(ctx, "Body", V(0.5, 0.5, 0.2), at(t, 0, 0.85, -1, 0, 0, -0.06), ctx.c2)
		for _, s in { -1, 1 } do
			part(ctx, "Body", V(0.24, t.size.Y + 0.05, t.size.Z + 0.1), at(t, s * 0.88, 0, 0), ctx.c2)
		end
	end,
	star = function(ctx, t)
		for _, q in { { -0.7, 0.7 }, { 0.75, 0.55 }, { -0.75, -0.65 }, { 0.6, -0.75 } } do
			flat(ctx, "Body", V(0.26, 0.26, 0.08), at(t, q[1], q[2], -1, 0, 0, -0.02) * ang(0, 0, 45), ctx.c2, true)
		end
	end,
	robe = function(ctx, t)
		local c = if ctx.rarity >= 7 then ctx.c2 else ctx.c1
		part(ctx, "Body", V(t.size.X + 0.2, t.size.Y * 0.7, t.size.Z + 0.25), at(t, 0, -0.2, 0), c)
		part(ctx, "Body", V(t.size.X + 0.7, 0.75, t.size.Z + 0.7), at(t, 0, -1, 0, 0, -0.1, 0), c)
		part(ctx, "Body", V(t.size.X + 0.78, 0.2, t.size.Z + 0.78), at(t, 0, -1, 0, 0, -0.45, 0), GOLD)
		part(ctx, "Body", V(t.size.X + 0.26, 0.24, t.size.Z + 0.3), at(t, 0, 0.1, 0), GOLD)
	end,
	armor = function(ctx, t)
		part(ctx, "Body", V(t.size.X + 0.16, t.size.Y * 0.66, t.size.Z + 0.16), at(t, 0, 0.3, 0), ctx.c2)
		part(ctx, "Body", V(t.size.X + 0.2, 0.24, t.size.Z + 0.2), at(t, 0, -0.5, 0), GOLD)
		for _, s in { -1, 1 } do
			part(ctx, "Body", V(0.75, 0.45, t.size.Z + 0.15), at(t, s, 0.95, 0, s * 0.18, 0.05, 0) * ang(0, 0, s * -10), ctx.c2)
		end
		part(ctx, "Body", V(0.4, 0.4, 0.14), at(t, 0, 0.35, -1, 0, 0, -0.12) * ang(0, 0, 45), ctx.c3, { neon = ctx.rarity >= 5 })
	end,
	shellbra = function(ctx, t)
		part(ctx, "Body", V(t.size.X + 0.1, 0.55, t.size.Z + 0.1), at(t, 0, 0.3, 0), ctx.c3)
	end,
	band = function(ctx, t)
		part(ctx, "Body", V(t.size.X + 0.08, 0.5, t.size.Z + 0.08), at(t, 0, -0.68, 0), ctx.c2)
		part(ctx, "Body", V(t.size.X + 0.08, 0.3, t.size.Z + 0.08), at(t, 0, 0.8, 0), ctx.c2)
	end,
	glitch = function(ctx, t)
		for i, q in { { -1.05, 0.5, 0.6 }, { 1.05, -0.3, 0.7 }, { -1, -0.6, 0.45 }, { 1.05, 0.7, 0.4 } } do
			part(ctx, "Body", V(0.5, q[3], 0.9), at(t, q[1], q[2], (i % 2) * 0.6 - 0.3), if i % 2 == 0 then ctx.c2 else ctx.c3, { neon = true })
		end
	end,
}

-- ============================================================
--  주변을 도는 장식 / 고리 / 기운
-- ============================================================
local ELEMENTS = { rgb(255, 96, 40), rgb(70, 170, 255), rgb(110, 220, 90), rgb(255, 230, 90) }

local function orbit(ctx: Ctx, style: string, top: number)
	local y = top * 0.5
	groupOf(ctx, "Orbit", CF(0, y, 0))
	local n = math.clamp(ctx.rarity - 1, 3, 6)
	local r = 2.7
	for i = 0, n - 1 do
		local c = CF(0, y, 0) * CFrame.Angles(0, i / n * math.pi * 2, 0) * CF(0, if i % 2 == 0 then 0.5 else -0.4, -r)
		local color = if i % 2 == 0 then ctx.c2 else ctx.c3
		if style == "star" then
			part(ctx, "Orbit", V(0.6, 0.2, 0.2), c * ang(0, 0, 20), GOLD, { neon = true })
			part(ctx, "Orbit", V(0.2, 0.6, 0.2), c * ang(0, 0, 20), GOLD, { neon = true })
		elseif style == "planet" then
			part(ctx, "Orbit", V(0.6, 0.6, 0.6), c, RAINBOW[i % 6 + 1], { shape = Enum.PartType.Ball })
			part(ctx, "Orbit", V(1, 0.1, 1), c * ang(18, 0, 14), WHITE:Lerp(RAINBOW[(i + 2) % 6 + 1], 0.5), { neon = true, trans = 0.25 })
		elseif style == "fire" then
			part(ctx, "Orbit", V(0.5, 0.5, 0.5), c * ang(45, 0, 45), rgb(255, 110, 30), { neon = true })
			part(ctx, "Orbit", V(0.28, 0.5, 0.28), c * CF(0, 0.4, 0), rgb(255, 214, 70), { neon = true })
		elseif style == "bolt" then
			part(ctx, "Orbit", V(0.2, 0.55, 0.2), c * ang(0, 0, 30), ctx.c2, { neon = true })
			part(ctx, "Orbit", V(0.2, 0.55, 0.2), c * CF(0.05, -0.4, 0) * ang(0, 0, 30), ctx.c2, { neon = true })
		elseif style == "ghost" then
			part(ctx, "Orbit", V(0.5, 0.5, 0.5), c, ctx.c3, { neon = true, trans = 0.25 })
			part(ctx, "Orbit", V(0.3, 0.4, 0.3), c * CF(0, -0.4, 0), ctx.c3, { neon = true, trans = 0.5 })
		elseif style == "rock" then
			part(ctx, "Orbit", V(0.6, 0.5, 0.6), c * ang(20, i * 50, 15), ctx.c1:Lerp(WHITE, 0.15))
		elseif style == "ice" then
			part(ctx, "Orbit", V(0.3, 0.8, 0.3), c * ang(0, 45, 14), ctx.c2, { neon = true, trans = 0.1 })
		elseif style == "leaf" then
			part(ctx, "Orbit", V(0.6, 0.12, 0.4), c * ang(20, i * 40, 20), ctx.c2, { neon = true })
		elseif style == "cloud" then
			part(ctx, "Orbit", V(0.9, 0.4, 0.5), c, WHITE)
			part(ctx, "Orbit", V(0.5, 0.35, 0.45), c * CF(0.1, 0.25, 0), WHITE)
		elseif style == "sword" then
			part(ctx, "Orbit", V(0.2, 1.3, 0.1), c, rgb(226, 240, 255), { neon = true })
			part(ctx, "Orbit", V(0.55, 0.14, 0.16), c * CF(0, 0.6, 0), GOLD)
			part(ctx, "Orbit", V(0.14, 0.35, 0.14), c * CF(0, 0.85, 0), GOLD)
		elseif style == "card" then
			part(ctx, "Orbit", V(0.55, 0.8, 0.08), c * ang(0, 0, 14), WHITE)
			flat(ctx, "Orbit", V(0.26, 0.26, 0.12), c * ang(0, 0, 59), if i % 2 == 0 then ctx.c2 else BLACK)
		elseif style == "element" then
			part(ctx, "Orbit", V(0.62, 0.62, 0.62), c * ang(45, 0, 45), ELEMENTS[i % 4 + 1], { neon = true })
		elseif style == "toxic" then
			part(ctx, "Orbit", V(0.45, 0.45, 0.45), c, ctx.c2, { shape = Enum.PartType.Ball, neon = true, trans = 0.15 })
		else
			part(ctx, "Orbit", V(0.5, 0.5, 0.5), c * ang(35, 20, 35), color, { neon = true })
		end
	end
end

local function rings(ctx: Ctx, count: number, top: number)
	for k = 1, count do
		local name = "Ring" .. k
		local y = if k == 1 then 0.25 else top * (if k == 2 then 0.34 else 1.08)
		local r = if k == 1 then 3 else (if k == 2 then 3.3 else 2.3)
		local base = CF(0, y, 0) * (if k == 1 then CFrame.identity else ang(if k == 2 then -12 else -10, 0, if k == 2 then 8 else -8))
		groupOf(ctx, name, base)
		local n = if k == 3 then 12 else 16
		for i = 0, n - 1 do
			local c = base * CFrame.Angles(0, i / n * math.pi * 2, 0) * CF(0, 0, -r)
			part(ctx, name, V(r * 6.2 / n * 0.62, 0.14, if k == 1 then 0.4 else 0.18), c, if i % 2 == 0 then ctx.c2 else ctx.c3, { neon = true, trans = if k == 1 then 0.2 else 0 })
		end
	end
end

local function emitter(parent: Instance, name: string, tex: string, c1: Color3, c2: Color3, rate: number, size: number, speed: number, life: number, light: number)
	local e = Instance.new("ParticleEmitter")
	e.Name = name
	e.Texture = tex
	e.Color = ColorSequence.new(c1, c2)
	e.Rate = rate
	e.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(0.25, size), NumberSequenceKeypoint.new(1, 0) })
	e.Speed = NumberRange.new(speed * 0.5, speed)
	e.Lifetime = NumberRange.new(life * 0.6, life)
	e.SpreadAngle = Vector2.new(180, 180)
	e.LightEmission = light
	e.Rotation = NumberRange.new(0, 360)
	e.Parent = parent
end

local SPARK = "rbxasset://textures/particles/sparkles_main.dds"
local SMOKE = "rbxasset://textures/particles/smoke_main.dds"

local function effects(ctx: Ctx)
	local s = ctx.scale
	local box = Instance.new("Part")
	box.Name = "Aura"
	box.Size = V(3.4 * s, 3.6 * s, 3.4 * s)
	box.CFrame = CF(0, 2 * s, 0)
	box.Transparency = 1
	box.CanCollide = false
	box.CanQuery = false
	box.CanTouch = false
	box.Massless = true
	box.CastShadow = false
	box.Parent = ctx.model
	local w = Instance.new("WeldConstraint")
	w.Part0 = ctx.groups.Root
	w.Part1 = box
	w.Parent = box
	local rarity = Config.Rarities[ctx.rarity]
	if ctx.rarity >= 4 then
		emitter(box, "Spark", SPARK, WHITE, if ctx.rarity == 6 then ctx.c2 else rarity.color, 2 + ctx.rarity * 1.2, 0.35 * s, 1.5, 1.6, 1)
	end
	if ctx.mutation == 1 then
		emitter(box, "Mut", SMOKE, rgb(120, 230, 50), rgb(60, 120, 30), 7, 1.2 * s, 1.2, 2, 0.3)
	elseif ctx.mutation == 2 then
		emitter(box, "Mut", SPARK, rgb(255, 180, 255), rgb(120, 160, 255), 14, 0.4 * s, 1, 2.2, 1)
	elseif ctx.mutation == 3 then
		emitter(box, "Mut", SPARK, rgb(255, 244, 170), rgb(255, 190, 30), 14, 0.45 * s, 1.5, 1.4, 1)
	end
	if ctx.rarity >= 5 or ctx.opts.glow or ctx.mutation > 0 then
		local light = Instance.new("PointLight")
		light.Color = if ctx.mutation > 0 then Config.Mutations[ctx.mutation].color elseif ctx.rarity == 6 then ctx.c2 else rarity.color
		light.Range = 6 + ctx.rarity * 1.6
		light.Brightness = 0.6 + ctx.rarity * 0.1
		light.Parent = box
	end
end

-- ============================================================
--  만들기
-- ============================================================
function PetBuilder.build(petName: string, mutation: number?, scaleOverride: number?): Model
	local pet = PetData.ByName[petName] or PetData.List[1]
	local rarity = Config.Rarities[pet.rarity]
	local model = Instance.new("Model")
	model.Name = pet.name
	local o = table.clone(pet.opts)
	o.body = pet.body
	local ctx: Ctx = {
		model = model,
		scale = scaleOverride or rarity.scale,
		groups = {},
		mutation = mutation or 0,
		rng = Random.new(7),
		parts = 0,
		c1 = pet.colors[1],
		c2 = pet.colors[2],
		c3 = pet.colors[3],
		opts = o,
		rarity = pet.rarity,
		trans = 0,
	}
	local root = groupOf(ctx, "Root", CFrame.identity)
	model.PrimaryPart = root

	local head, torso = Bodies[pet.body](ctx)

	if o.ears then
		ears(ctx, head, o.ears)
	end
	if o.horn then
		horns(ctx, head, o.horn)
	end
	if o.hood then
		for _, s in { -1, 1 } do
			part(ctx, head.group, V(0.9, 1.7, 0.3), at(head, s, -0.35, 0.5, s * 0.3, 0, 0) * ang(0, s * 12, 0), ctx.c1)
			part(ctx, head.group, V(0.5, 1.1, 0.1), at(head, s, -0.35, 0.5, s * 0.28, 0, -0.18) * ang(0, s * 12, 0), ctx.c2)
		end
	end
	if o.hairlong then
		local hair = if ctx.rarity >= 7 then ctx.c2 elseif o.tail == "mermaid" then ctx.c3 else ctx.c2
		part(ctx, head.group, V(head.size.X + 0.2, 0.4, head.size.Z + 0.2), at(head, 0, 0.95, 0.05), hair)
		part(ctx, head.group, V(head.size.X + 0.3, 2.3, 0.4), at(head, 0, -0.35, 1, 0, 0, 0.05), hair)
		for _, s in { -1, 1 } do
			part(ctx, head.group, V(0.3, 1.9, 1.1), at(head, s, -0.2, 0.25, s * 0.1, 0, 0), hair)
		end
	end
	Faces[if o.face and Faces[o.face] then o.face else "none"](ctx, head)
	buildEyes(ctx, head)
	if o.heads then
		-- 양옆 머리 (케르베로스, 히드라)
		for _, s in { -1, 1 } do
			local side: Box = { cf = head.cf * CF(s * 1.55, -0.1, 0.35) * ang(0, s * -26, 0), size = head.size * 0.8, group = head.group }
			part(ctx, head.group, side.size, side.cf, ctx.c1)
			part(ctx, head.group, V(0.8, 0.8, 1), head.cf * CF(s * 0.95, -0.75, 0.8) * ang(0, s * -26, 0), ctx.c1)
			part(ctx, head.group, V(0.75, 0.45, 0.5), at(side, 0, -0.4, -1, 0, 0, -0.15), ctx.c2)
			for _, e in { -1, 1 } do
				flat(ctx, head.group, V(0.36, 0.28, 0.1), at(side, e * 0.5, 0.25, -1, 0, 0, -0.03) * ang(0, 0, e * 14), ctx.c3, true)
			end
			if o.ears then
				ears(ctx, side, o.ears)
			end
			if o.horn then
				horns(ctx, side, o.horn)
			end
		end
	end
	if o.pat and Patterns[o.pat] then
		Patterns[o.pat](ctx, torso, head)
	end
	if o.tail then
		tail(ctx, torso, o.tail)
	end
	if o.back and Backs[o.back] then
		Backs[o.back](ctx, torso, head)
	end
	if o.back2 and Backs[o.back2] then
		Backs[o.back2](ctx, torso, head)
	end
	if o.wing then
		wings(ctx, torso, o.wing)
	end
	if o.hat and Hats[o.hat] then
		Hats[o.hat](ctx, head)
	end
	if o.claws and pet.body ~= "crab" then
		for _, s in { -1, 1 } do
			local g = if ctx.groups.ArmL then (if s < 0 then "ArmL" else "ArmR") elseif ctx.groups.LegA then (if s < 0 then "LegA" else "LegB") else "Body"
			local c = if ctx.groups.ArmL then ctx.groups[g].CFrame.Position / ctx.scale + V(s * 0.2, -1.3, -0.3) elseif ctx.groups.LegA then V(s * 0.66, 0.12, -1.3) else V(0.3 + s * 0.7, 2.2, -0.9)
			for i = -1, 1 do
				part(ctx, g, V(0.14, 0.14, 0.4), CF(c + V(i * 0.2, 0, 0)), rgb(240, 236, 224))
			end
		end
	end
	local top = head.cf.Position.Y + head.size.Y / 2
	if o.orbit then
		orbit(ctx, o.orbit, top)
	end
	if o.ring then
		rings(ctx, tonumber(o.ring) or 1, top)
	end
	effects(ctx)
	model:SetAttribute("Top", top * ctx.scale)
	model:SetAttribute("Parts", ctx.parts)
	return model
end

return PetBuilder
