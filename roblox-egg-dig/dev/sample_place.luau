-- 펫 샘플을 진짜 로블록스 스터드파트로 저장 (lune run dev/sample_place)
local fs, serde, roblox = require("@lune/fs"), require("@lune/serde"), require("@lune/roblox")
local Instance, Enum, Vector3, CFrame, Color3 = roblox.Instance, roblox.Enum, roblox.Vector3, roblox.CFrame, roblox.Color3
local UDim2 = roblox.UDim2
local CLASS = { Block = "Part", Wedge = "WedgePart", CornerWedge = "CornerWedgePart" }
local FACES = { "TopSurface", "BottomSurface", "LeftSurface", "RightSurface", "FrontSurface", "BackSurface" }
local RN = { "일반", "희귀", "에픽", "레전더리", "신화", "시크릿", "이터널", "디바인" }
local function hex(c)
	return Color3.fromRGB(tonumber(string.sub(c, 1, 2), 16), tonumber(string.sub(c, 3, 4), 16), tonumber(string.sub(c, 5, 6), 16))
end
local function new(class, size, cf, color, stud, neon)
	local p = Instance.new(class)
	p.Size, p.CFrame, p.Color, p.Anchored = size, cf, color, true
	p.Material = if neon then Enum.Material.Neon else Enum.Material.Plastic
	for _, f in FACES do
		p[f] = if stud then Enum.SurfaceType.Studs else Enum.SurfaceType.Smooth
	end
	return p
end
local game = Instance.new("DataModel")
local ws = game:GetService("Workspace")
local L = game:GetService("Lighting")
L.ClockTime, L.Brightness, L.Ambient, L.OutdoorAmbient = 14, 2.5, Color3.fromRGB(130, 130, 145), Color3.fromRGB(150, 150, 165)
local base = new("Part", Vector3.new(420, 2, 160), CFrame.new(150, -1, 0), Color3.fromRGB(98, 190, 84), true, false)
base.Name = "바닥"
base.Parent = ws
local spawn = Instance.new("SpawnLocation")
spawn.Size, spawn.CFrame, spawn.Anchored = Vector3.new(8, 1, 8), CFrame.new(20, 0.5, -45), true
spawn.Parent = ws
local x = 0
for _, pet in serde.decode("json", fs.readFile("out/pets2.json")) do
	local lo, hi, top = 1e9, -1e9, 0
	for _, q in pet.parts do
		lo, hi, top = math.min(lo, q.m[1]), math.max(hi, q.m[1]), math.max(top, q.m[2])
	end
	x += -lo + 5
	local m = Instance.new("Model")
	m.Name = pet.name
	for _, q in pet.parts do
		local a = q.m
		local p = new(CLASS[q.sh], Vector3.new(q.s[1], q.s[2], q.s[3]), CFrame.new(a[1] + x, a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], a[12]), hex(q.c), q.st, q.n)
		p.CanCollide = false
		p.Parent = m
	end
	local tag = new("Part", Vector3.new(1, 1, 1), CFrame.new(x, top + 4, 0), Color3.new(1, 1, 1), false, false)
	tag.Name, tag.Transparency, tag.CanCollide = "이름표", 1, false
	local g = Instance.new("BillboardGui")
	g.Size, g.AlwaysOnTop = UDim2.new(0, 260, 0, 50), true
	local t = Instance.new("TextLabel")
	t.Size, t.BackgroundTransparency, t.TextScaled, t.TextColor3, t.TextStrokeTransparency = UDim2.new(1, 0, 1, 0), 1, true, Color3.new(1, 1, 1), 0
	t.Text = `[{RN[pet.rarity]}] {pet.name}`
	t.Parent = g
	g.Parent = tag
	tag.Parent = m
	m.Parent = ws
	x += hi
end
fs.writeFile("out/펫_샘플.rbxl", roblox.serializePlace(game))
-- 다시 열어서 확인
local back = roblox.deserializePlace(fs.readFile("out/펫_샘플.rbxl"))
local n, st = 0, 0
for _, d in back:GetService("Workspace"):GetDescendants() do
	if d:IsA("BasePart") then
		n += 1
		if d.TopSurface == Enum.SurfaceType.Studs then
			st += 1
		end
	end
end
print("파트", n, "스터드 표면", st, "너비", x)
