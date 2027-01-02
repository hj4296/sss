-- 펫 모델을 JSON 으로 내보내기 (미리보기 렌더링용)
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local roblox = require("@lune/roblox")
local process = require("@lune/process")
local Loader = require("./loader")

-- Lune 에 없는 타입 대체
local mathRandom = { new = function() return { NextNumber = function(_, a, b) a = a or 0; b = b or 1; return a + math.random() * (b - a) end } end }
local game = roblox.deserializePlace(fs.readFile("out/game.rbxl"))
local L = Loader.new({ Random = mathRandom, game = game })
local Shared = game:GetService("ReplicatedStorage"):FindFirstChild("Shared")
local PetData = L.require(Shared:FindFirstChild("PetData"))
local PetBuilder = L.require(Shared:FindFirstChild("PetBuilder"))

local function dump(model)
	local out = {}
	for _, p in model:GetDescendants() do
		if p:IsA("BasePart") and p.Transparency < 1 then
			local m = { p.CFrame:GetComponents() }
			table.insert(out, { s = { p.Size.X, p.Size.Y, p.Size.Z }, m = m, c = p.Color:ToHex(), t = p.Transparency, n = p.Material == roblox.Enum.Material.Neon, st = p.TopSurface == roblox.Enum.SurfaceType.Studs, sh = p.Shape.Name })
		end
	end
	return out
end

local res, stats = {}, {}
for _, pet in PetData.List do
	local ok, m = pcall(PetBuilder.build, pet.name, 0)
	if not ok then
		print("FAIL", pet.name, m)
		continue
	end
	local parts = dump(m)
	table.insert(res, { name = pet.name, rarity = pet.rarity, odds = pet.odds, income = pet.income, premium = pet.premium, parts = parts })
	local r = if pet.premium then 9 else pet.rarity
	stats[r] = stats[r] or { n = 0, sum = 0, max = 0 }
	stats[r].n += 1
	stats[r].sum += #parts
	stats[r].max = math.max(stats[r].max, #parts)
end
for i = 1, 3 do
	for _, name in { "강아지", "아기 용", "창조의 드래곤" } do
		table.insert(res, { name = name .. " 변이" .. i, rarity = 9, odds = 0, income = 0, parts = dump(PetBuilder.build(name, i)) })
	end
end
for i = 1, 9 do print(i, stats[i].n, "avg parts", stats[i].sum / stats[i].n, "max", stats[i].max) end
print("total", #PetData.List)
fs.writeFile("out/pets.json", serde.encode("json", res))
