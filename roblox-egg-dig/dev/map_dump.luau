-- 맵을 진짜 코드로 만들어서 미리보기용 JSON 으로 저장
local fs, serde, roblox, luau = require("@lune/fs"), require("@lune/serde"), require("@lune/roblox"), require("@lune/luau")
local Shim = require("./shim")
local env = { Random = Shim }
for _, n in { "Vector3", "CFrame", "Color3", "Enum", "Instance", "UDim2", "UDim" } do env[n] = roblox[n] end
local Map = luau.load(fs.readFile("src/server/MapBuilder.luau"), { debugName = "MapBuilder", injectGlobals = true, environment = env })()
local root = Map.build(roblox.Instance.new("Folder"))
local out, n = {}, 0
local SH = { Part = "Block", WedgePart = "Wedge", CornerWedgePart = "CornerWedge" }
for _, p in root:GetDescendants() do
	if p:IsA("BasePart") then
		n += 1
		local c = { p.CFrame:GetComponents() }
		for i, v in c do c[i] = math.round(v * 1000) / 1000 end
		local a = {}
		table.insert(out, { sh = SH[p.ClassName], s = { p.Size.X, p.Size.Y, p.Size.Z }, m = c, c = p.Color:ToHex(), t = p.Transparency, n = p.Material == roblox.Enum.Material.Neon, st = p.TopSurface == roblox.Enum.SurfaceType.Studs })
	end
end
fs.writeFile("out/map.json", serde.encode("json", { parts = out }))
print("맵 파트", n)
