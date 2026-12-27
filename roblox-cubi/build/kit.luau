--[[
	모델과 맵 생성기가 함께 쓰는 도형 도구 (Lune 전용)
	기본 파트만으로 "모서리가 둥근 상자", 타원, 휘어지는 뿔/꼬리, 얇은 막을 만든다.
	메시를 업로드할 필요가 없어서 파일을 열면 바로 보인다.
]]
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")
local Instance, CFrame, Vector3, Color3, Enum = roblox.Instance, roblox.CFrame, roblox.Vector3, roblox.Color3, roblox.Enum
local V = Vector3.new

-- Lune의 CFrame.lookAt은 위아래로 가파른 방향에서 틀어져서 직접 계산한다.
local function aim(at, target)
	local back = (at - target).Unit
	local ref = if math.abs(back.Y) > 0.98 then V(0, 0, 1) else V(0, 1, 0)
	local right = ref:Cross(back).Unit
	local up = back:Cross(right)
	return CFrame.new(at.X, at.Y, at.Z, right.X, up.X, back.X, right.Y, up.Y, back.Y, right.Z, up.Z, back.Z)
end

local Kit = { lite = false, over = 1.9, parent = nil, frame = CFrame.new(), base = {} }
Kit.UP = CFrame.Angles(0, 0, math.pi / 2)

local function mix(a, b, t)
	return Color3.new(a.R + (b.R - a.R) * t, a.G + (b.G - a.G) * t, a.B + (b.B - a.B) * t)
end
Kit.mix = mix
function Kit.dark(c, t)
	return mix(c, Color3.fromRGB(40, 20, 70), t or 0.28)
end
function Kit.light(c, t)
	return mix(c, Color3.new(1, 1, 1), t or 0.4)
end

-- 모든 도형의 바탕. o: name, mat, transparency, class, shape, solid, attrs
function Kit.raw(cf, size, color, o)
	o = o or {}
	local p = Instance.new(o.class or "Part")
	p.Name = o.name or "Detail"
	p.Anchored = true
	p.Size = V(math.max(size.X, 0.05), math.max(size.Y, 0.05), math.max(size.Z, 0.05))
	p.CFrame = Kit.frame * cf
	p.Color = color
	p.Material = Enum.Material[o.mat or "SmoothPlastic"]
	p.TopSurface, p.BottomSurface = Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
	if o.shape then
		p.Shape = Enum.PartType[o.shape]
	end
	if o.transparency then
		p.Transparency = o.transparency
	end
	if o.reflect then
		p.Reflectance = o.reflect
	end
	if not o.solid then
		p.CanCollide, p.CanTouch, p.CanQuery = false, false, false
	end
	if o.mat == "Neon" or o.noShadow then
		p.CastShadow = false
	end
	if o.ellipsoid then
		local mesh = Instance.new("SpecialMesh")
		mesh.MeshType = Enum.MeshType.Sphere
		mesh.Parent = p
	end
	p.Parent = Kit.parent
	return p
end

local function pose(x, y, z, o)
	local cf = CFrame.new(x, y, z)
	if o and o.rot then
		cf = cf * CFrame.Angles(math.rad(o.rot[1]), math.rad(o.rot[2]), math.rad(o.rot[3]))
	end
	return cf
end
Kit.pose = pose

function Kit.box(x, y, z, w, h, d, c, o)
	return Kit.raw(pose(x, y, z, o), V(w, h, d), c, o)
end
-- 타원 (공을 납작하게/길쭉하게)
function Kit.oval(x, y, z, w, h, d, c, o)
	o = table.clone(o or {})
	o.ellipsoid = true
	return Kit.raw(pose(x, y, z, o), V(w, h, d), c, o)
end
function Kit.ball(x, y, z, d, c, o)
	o = table.clone(o or {})
	o.shape = "Ball"
	return Kit.raw(pose(x, y, z, o), V(d, d, d), c, o)
end
-- 모서리가 둥근 상자. r = 모서리 반지름
function Kit.round(x, y, z, w, h, d, r, c, o)
	o = o or {}
	local cf = pose(x, y, z, o)
	r = math.min(r, w / 2, h / 2, d / 2)
	if Kit.lite then -- 간략 모델: 상자 하나, 큰 부위는 두 겹으로 모서리를 깎아 보이게
		if math.min(w, h) < 1.6 then
			Kit.raw(cf, V(w, h, d), c, o)
		else
			Kit.raw(cf, V(w - r, h, d - r), c, o)
			Kit.raw(cf, V(w, h - r, d - r), c, o)
			Kit.raw(cf, V(w - r, h - r, d), c, o)
		end
		return
	end
	local a, b, e = w - 2 * r, h - 2 * r, d - 2 * r
	local eps = 0.02
	if a > eps and b > eps then
		Kit.raw(cf, V(a, b, d), c, o)
	end
	if a > eps and e > eps then
		Kit.raw(cf, V(a, h, e), c, o)
	end
	if b > eps and e > eps then
		Kit.raw(cf, V(w, b, e), c, o)
	end
	local co = table.clone(o)
	co.shape = "Cylinder"
	local bo = table.clone(o)
	bo.shape = "Ball"
	local sx, sy, sz = if a > eps then { -1, 1 } else { 0 }, if b > eps then { -1, 1 } else { 0 }, if e > eps then { -1, 1 } else { 0 }
	for _, i in sx do
		for _, j in sy do
			if e > eps then
				Kit.raw(cf * CFrame.new(i * a / 2, j * b / 2, 0) * CFrame.Angles(0, math.pi / 2, 0), V(e, 2 * r, 2 * r), c, co)
			end
			for _, k in sz do
				Kit.raw(cf * CFrame.new(i * a / 2, j * b / 2, k * e / 2), V(2 * r, 2 * r, 2 * r), c, bo)
			end
		end
		if b > eps then
			for _, k in sz do
				Kit.raw(cf * CFrame.new(i * a / 2, 0, k * e / 2) * Kit.UP, V(b, 2 * r, 2 * r), c, co)
			end
		end
	end
	if a > eps then
		for _, j in sy do
			for _, k in sz do
				Kit.raw(cf * CFrame.new(0, j * b / 2, k * e / 2), V(a, 2 * r, 2 * r), c, co)
			end
		end
	end
end
-- 정면에서 볼 때만 모서리가 둥근 판 (줄무늬, 띠)
function Kit.slab(x, y, z, w, h, d, r, c, o)
	Kit.box(x, y, z, w - 2 * r, h, d, c, o)
	Kit.box(x, y, z, w, h - 2 * r, d, c, o)
	o = table.clone(o or {})
	o.shape = "Cylinder"
	for _, i in { -1, 1 } do
		for _, j in { -1, 1 } do
			Kit.raw(CFrame.new(x + i * (w / 2 - r), y + j * (h / 2 - r), z) * CFrame.Angles(0, math.pi / 2, 0), V(d, 2 * r, 2 * r), c, o)
		end
	end
end
-- 두 점을 잇는 원기둥
function Kit.rod(a, b, d, c, o)
	o = table.clone(o or {})
	o.shape = "Cylinder"
	local cf = aim((a + b) / 2, b) * CFrame.Angles(0, math.pi / 2, 0)
	return Kit.raw(cf, V((b - a).Magnitude, d, d), c, o)
end
-- 양 끝이 둥근 막대
function Kit.capsule(a, b, d, c, o)
	Kit.rod(a, b, d, c, o)
	Kit.ball(a.X, a.Y, a.Z, d, c, o)
	Kit.ball(b.X, b.Y, b.Z, d, c, o)
end
-- 세 점을 지나는 휘어진 뿔/꼬리. d0 굵기에서 d1 굵기로 가늘어진다.
function Kit.curve(a, m, b, d0, d1, c, o)
	o = o or {}
	local n = o.n or 9
	if Kit.lite then
		n = if math.max(d0, d1) < 0.4 then 2 else 3
	end
	for i = 0, n - 1 do
		local t = i / (n - 1)
		local p = a * (1 - t) ^ 2 + m * (2 * t * (1 - t)) + b * t ^ 2
		local q = (m - a) * (2 * (1 - t)) + (b - m) * (2 * t)
		local k = d0 + (d1 - d0) * t
		local long = ((m - a).Magnitude + (b - m).Magnitude) / n * (if Kit.lite then 1.9 else Kit.over)
		local color = if o.tip then mix(c, o.tip, t) else c
		local cf = aim(p, p + q)
		local oo = table.clone(o)
		oo.ellipsoid, oo.n, oo.tip, oo.flat = true, nil, nil, nil
		-- flat: 좌우로 납작하게(지느러미), wide: 위아래로 납작하게(리본)
		Kit.raw(cf, V(k * (o.flat or 1), k * (o.wide and 0.3 or 1), math.max(long, k)), color, oo)
	end
end
-- 얇은 삼각형 (날개 막, 결정 면)
function Kit.tri(a, b, c, thick, color, o)
	local edges = { { c - a, b - a, a }, { a - b, c - b, b }, { b - c, a - c, c } }
	local e = edges[1]
	for i = 2, 3 do
		if edges[i][1].Magnitude > e[1].Magnitude then
			e = edges[i]
		end
	end
	local long, other, origin = e[1], e[2], e[3]
	local back = long.Unit
	local w1 = other:Dot(back)
	local h = math.sqrt(math.max(other.Magnitude ^ 2 - w1 ^ 2, 0))
	local w2 = long.Magnitude - w1
	local right = long:Cross(other).Unit
	local up = right:Cross(long).Unit
	local p1, p2 = origin + other * 0.5, origin + long + (other - long) * 0.5
	o = table.clone(o or {})
	o.class = "WedgePart"
	if w1 > 0.02 then
		Kit.raw(CFrame.new(p1.X, p1.Y, p1.Z, -right.X, up.X, back.X, -right.Y, up.Y, back.Y, -right.Z, up.Z, back.Z), V(thick, h, w1), color, o)
	end
	if w2 > 0.02 then
		Kit.raw(CFrame.new(p2.X, p2.Y, p2.Z, right.X, up.X, -back.X, right.Y, up.Y, -back.Y, right.Z, up.Z, -back.Z), V(thick, h, w2), color, o)
	end
end
-- 끝이 뾰족한 결정. 아래 중심 a에서 b 방향으로
function Kit.crystal(a, b, w, c, o)
	local cf = aim(a, b)
	local long = (b - a).Magnitude
	local body = long * 0.62
	Kit.raw(cf * CFrame.new(0, 0, -body / 2) * CFrame.Angles(0, 0, math.rad(45)), V(w, w, body), c, o)
	local r = w * 0.7071
	local ring = {}
	for i = 0, 3 do
		local t = i * math.pi / 2
		ring[i] = (cf * CFrame.new(math.cos(t) * r, math.sin(t) * r, -body)).Position
	end
	for i = 0, 3 do
		Kit.tri(ring[i], ring[(i + 1) % 4], b, 0.06, if i % 2 == 0 then c else Kit.light(c, 0.35), o)
	end
end
-- 별 모양 (정면을 봄)
function Kit.star(x, y, z, r, c, o)
	for i = 0, 4 do
		local t = math.rad(90 + i * 72)
		local tip = V(x + math.cos(t) * r, y + math.sin(t) * r, z)
		local l, k = math.rad(90 + i * 72 - 72), math.rad(90 + i * 72 + 72)
		local a = V(x + math.cos(l) * r * 0.42, y + math.sin(l) * r * 0.42, z)
		local b = V(x + math.cos(k) * r * 0.42, y + math.sin(k) * r * 0.42, z)
		Kit.tri(a, b, tip, 0.16, c, o)
	end
end
-- 고리 (후광, 행성 띠). tilt = 기울기
function Kit.ring(x, y, z, r, d, c, o)
	o = table.clone(o or {})
	local cf = pose(x, y, z, o)
	o.rot = nil
	local n = if Kit.lite then 8 else o.n or 18
	o.n = nil
	local len = 2 * math.pi * r / n * 1.12
	for i = 1, n do
		local t = i / n * math.pi * 2
		local oo = table.clone(o)
		oo.shape = "Cylinder"
		Kit.raw(cf * CFrame.Angles(0, t, 0) * CFrame.new(0, 0, r), V(len, d, d), c, oo)
	end
end

-- 따로 움직이는 부분(날개, 궤도)을 하위 모델로 묶는다.
function Kit.group(name, pivot, f)
	local parent = Kit.parent
	local m = Instance.new("Model")
	m.Name = name
	m.Parent = parent
	Kit.parent = m
	local core = Kit.raw(CFrame.new(pivot), V(0.2, 0.2, 0.2), Color3.new(1, 1, 1), { name = "Pivot", transparency = 1, noShadow = true })
	f()
	m.PrimaryPart = core
	Kit.parent = parent
end

function Kit.dump(root)
	local parts = {}
	for _, inst in root:GetDescendants() do
		if inst:IsA("BasePart") then
			local attrs = {}
			for k, v in inst:GetAttributes() do
				attrs[k] = if type(v) == "userdata" then { v.X, v.Y, v.Z } else v
			end
			local shape = "Block"
			if inst.ClassName == "WedgePart" then
				shape = "Wedge"
			elseif inst:FindFirstChildOfClass("SpecialMesh") then
				shape = "Ellipsoid"
			elseif inst.ClassName == "Part" or inst.ClassName == "SpawnLocation" then
				shape = inst.Shape.Name
			end
			table.insert(parts, {
				name = inst.Name, parent = inst.Parent.Name, class = inst.ClassName, shape = shape,
				size = { inst.Size.X, inst.Size.Y, inst.Size.Z }, cf = { inst.CFrame:GetComponents() },
				color = { inst.Color.R, inst.Color.G, inst.Color.B }, material = inst.Material.Name,
				transparency = inst.Transparency, collide = inst.CanCollide, attrs = attrs,
			})
		end
	end
	return parts
end
function Kit.json(value)
	return serde.encode("json", value)
end

return Kit
