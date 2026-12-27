--!strict
--[[
	큐비 모델 꺼내기: 크기 조절, 변종 색, 날개·궤도 움직임, 도감 그림
	모든 부위를 Root에 용접해 두고 Root만 움직여서 파트가 많아도 가볍다.
]]
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Monsters = require(ReplicatedStorage.Shared.Monsters)

export type Wing = { weld: Weld, base: CFrame, side: number }
export type Body = { model: Model, root: BasePart, wings: { Wing }, orbit: Weld?, orbitBase: CFrame, calm: boolean }

local SPARKLE = "rbxasset://textures/particles/sparkles_main.dds"
local source = ReplicatedStorage:WaitForChild("Models")
local lite = source:WaitForChild("Lite")
local Models = {}
local templates: { [string]: Model } = {}
local mainColors: { [string]: Color3 } = {}
local premium: { [string]: Config.Pass } = {}
for _, pass in Config.Passes do
	if pass.cubi then
		premium[pass.cubi] = pass
	end
end

local function rgb(c: { number }): Color3
	return Color3.fromRGB(c[1], c[2], c[3])
end
function Models.rarityColor(id: string): Color3
	return rgb(Config.Rarities[Monsters.byId[id].rarity].color)
end
function Models.mutationColor(mu: number): Color3
	return rgb(Config.Mutations[mu].color)
end

function Models.height(id: string): number
	return source[id]:GetAttribute("Height") or 6
end

-- 등급이 높을수록 크게
function Models.scale(id: string, st: number): number
	return (0.82 + Monsters.byId[id].rarity * 0.045) * (1 + 0.14 * (st - 1))
end

local function join(anchor: BasePart, part: BasePart)
	local weld = Instance.new("Weld")
	weld.Part0, weld.Part1 = anchor, part
	weld.C0 = anchor.CFrame:Inverse() * part.CFrame
	weld.Parent = part
end

local function template(id: string, detail: string, scale: number): Model
	local key = `{id}|{detail}|{math.floor(scale * 100 + 0.5)}`
	if templates[key] then
		return templates[key]
	end
	local model = (if detail == "lite" then lite[id] else source[id]):Clone() :: Model
	local root = model:FindFirstChild("Root") :: BasePart
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			part.Size *= scale
			part.CFrame = CFrame.new(part.CFrame.Position * scale) * part.CFrame.Rotation
		end
	end
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") and part ~= root then
			local group = part.Parent
			local pivot = if group ~= model and group then group:FindFirstChild("Pivot") :: BasePart? else nil
			join(if pivot and pivot ~= part then pivot else root, part)
			part.Massless = true
			part.Anchored = false
		end
	end
	templates[key] = model
	return model
end

-- 알 무늬 등에 쓰는 대표 색
function Models.mainColor(id: string): Color3
	if not mainColors[id] then
		local skin = source[id]:FindFirstChild("Skin") :: BasePart?
		mainColors[id] = if skin then skin.Color else Color3.new(1, 1, 1)
	end
	return mainColors[id]
end

local function paint(model: Model, mu: number)
	if mu <= 1 then
		return
	end
	local color = Models.mutationColor(mu)
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") and part.Name == "Skin" then
			if mu == 4 then
				part.Color = Color3.fromHSV((part.CFrame.Position.Y * 0.14) % 1, 0.55, 1)
			else
				part.Color = part.Color:Lerp(color, 0.78)
			end
			part.Reflectance = if mu == 3 then 0.28 else 0.12
		end
	end
end

local function sparkle(root: BasePart, color: Color3, rate: number, size: number)
	local emitter = Instance.new("ParticleEmitter")
	emitter.Texture = SPARKLE
	emitter.Color = ColorSequence.new(color)
	emitter.Rate = rate
	emitter.Lifetime = NumberRange.new(1, 1.8)
	emitter.Speed = NumberRange.new(2, 4)
	emitter.SpreadAngle = Vector2.new(35, 35)
	emitter.Size = NumberSequence.new(size, 0)
	emitter.LightEmission = 0.8
	emitter.Parent = root
end

function Models.make(id: string, detail: string, mu: number, scale: number): Body
	local model = template(id, detail, scale):Clone()
	local root = model:FindFirstChild("Root") :: BasePart
	paint(model, mu)
	local body: Body = { model = model, root = root, wings = {}, orbit = nil, orbitBase = CFrame.new(), calm = premium[id] ~= nil }
	for _, name in { "WingL", "WingR", "Orbit" } do
		local group = model:FindFirstChild(name)
		local pivot = group and group:FindFirstChild("Pivot")
		local weld = pivot and pivot:FindFirstChildOfClass("Weld") :: Weld?
		if weld then
			if name == "Orbit" then
				body.orbit, body.orbitBase = weld, weld.C0
			else
				table.insert(body.wings, { weld = weld, base = weld.C0, side = if name == "WingL" then -1 else 1 })
			end
		end
	end
	local info = Monsters.byId[id]
	if info and detail == "full" then
		if mu > 1 then
			sparkle(root, Models.mutationColor(mu), 9, 0.7)
		end
		if info.rarity >= 5 then
			sparkle(root, Models.rarityColor(id), info.rarity * 2, 0.9)
		end
	end
	local pass = premium[id]
	if pass and pass.color and detail == "full" then
		sparkle(root, rgb(pass.color), 16, 1.8)
	end
	return body
end

-- 알: 껍데기는 대표 색을 연하게, 무늬는 등급 색
function Models.egg(id: string, mu: number, scale: number): Body
	local body = Models.make("egg", "full", 1, scale)
	local shell = if mu > 1 then Models.mutationColor(mu):Lerp(Color3.new(1, 1, 1), 0.25) else Models.mainColor(id):Lerp(Color3.new(1, 1, 1), 0.55)
	local spot = Models.rarityColor(id)
	for _, part in body.model:GetChildren() do
		if part:IsA("BasePart") then
			if part.Name == "Shell" then
				part.Color = if mu == 4 then Color3.fromHSV((part.Size.X * 0.9) % 1, 0.4, 1) else shell
				part.Reflectance = if mu > 1 then 0.15 else 0
			elseif part.Name == "Spot" then
				part.Color = spot
			end
		end
	end
	if mu > 1 then
		sparkle(body.root, Models.mutationColor(mu), 8, 0.6)
	end
	return body
end

-- 살아 있는 것처럼 통통, 날갯짓, 궤도 회전
function Models.animate(body: Body, base: CFrame, t: number, phase: number)
	local swing = 0.28
	if body.calm then -- 거대한 전용 큐비는 통통 튀지 않고 느리고 웅장하게 움직인다.
		t *= 0.36
		swing = 0.15
		body.root.CFrame = base * CFrame.new(0, 0.25 + math.sin(t * 2.6 + phase) * 0.25, 0)
	else
		local wave = math.sin(t * 2.6 + phase)
		body.root.CFrame = base * CFrame.new(0, math.abs(wave) * 0.32, 0) * CFrame.Angles(0, 0, wave * 0.035)
	end
	for _, wing in body.wings do
		wing.weld.C0 = wing.base * CFrame.Angles(0, 0, wing.side * (swing * 0.4 + math.sin(t * 5 + phase) * swing))
	end
	if body.orbit then
		body.orbit.C0 = body.orbitBase * CFrame.Angles(0, t * 0.7, 0)
	end
end

-- 도감과 관리 창의 그림. hidden이면 까만 그림자
function Models.thumbnail(view: ViewportFrame, id: string, detail: string, mu: number, hidden: boolean)
	view:ClearAllChildren()
	local model = template(id, detail, 1):Clone()
	paint(model, mu)
	model.Parent = view
	local height, wide = Models.height(id), source[id]:GetAttribute("Wide") or 3
	local radius = math.max(height / 2, wide * 0.72) + 0.3
	local camera = Instance.new("Camera")
	camera.FieldOfView = 30
	local target = Vector3.new(0, height * 0.48, 0)
	camera.CFrame = CFrame.lookAt(target + Vector3.new(-0.42, 0.24, -0.9).Unit * (radius / math.tan(math.rad(15))), target)
	camera.Parent = view
	view.CurrentCamera = camera
	view.ImageColor3 = if hidden then Color3.new(0, 0, 0) else Color3.new(1, 1, 1)
end

return Models
