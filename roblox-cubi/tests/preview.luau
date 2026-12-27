--[[ 게임 장면을 그림으로 확인하기 위한 파트 목록 저장:  lune run tests/preview.luau
	접속한 뒤 섬에 큐비를 채우고, 클라이언트가 만든 모델을 build/out/scene.json 으로 내보낸다. ]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local Mock = require("./mock")
local CFrame = Mock.roblox.CFrame

local game, workspace = Mock.boot({}, nil)
local me = Mock.join(1, true)
Mock.step(2)
local server = game:GetService("ServerScriptService").Server
local World, PlayerData = Mock.module(server.World), Mock.module(server.PlayerData)
local Events = Mock.module(server.Events)
local mine = PlayerData.get(me)
mine.data.rebirths = 4
local ids = { "bunny", "robot", "fox", "wizard", "unicorn", "moonrabbit", "emperor", "titan", "golem", "cat", "ghost", "turtle" }
local list = Mock.module(game:GetService("ReplicatedStorage").Shared.Monsters).list
for k = 1, 12 do
	local info = list[({ 3, 20, 14, 30, 35, 38, 40, 39, 33, 4, 26, 12 })[k]]
	mine.data.slots[tostring(k)] = { id = info.id, mu = ({ 1, 1, 2, 1, 1, 1, 1, 1, 3, 4, 1, 1 })[k], st = 1, hatch = 0, pend = 1000 }
end
mine.data.slots["13"] = { id = list[15].id, mu = 2, st = 1, hatch = Mock.now + 999, pend = 0, egg = true }
mine.passes.Kitsune, mine.passes.Mecha, mine.passes.Aurora = true, true, true
for k in mine.data.slots do
	if process.args[1] == "stage" and tonumber(k) > 4 then
		mine.data.slots[k] = nil
	end
end
World.changed(mine)
if game then
	Events.begin("boss")
end
local x = mine.plot
workspace.CurrentCamera.CFrame = CFrame.new(-30, 20, 60)
for _ = 1, 6 do
	Mock.step(4)
end
print("섬", x, "오류", #Mock.errors, Mock.errors[1])

local out, full, lite = {}, 0, 0
local function export(p, cf)
	if p.Transparency >= 1 then
		return
	end
	local shape = "Block"
	if p.ClassName == "WedgePart" then
		shape = "Wedge"
	elseif p:FindFirstChildOfClass("SpecialMesh") then
		shape = "Ellipsoid"
	else
		shape = p.Shape.Name
	end
	table.insert(out, {
		name = p.Name, parent = "Cubis", class = p.ClassName, shape = shape,
		size = { p.Size.X, p.Size.Y, p.Size.Z }, cf = { cf:GetComponents() },
		color = { p.Color.R, p.Color.G, p.Color.B }, material = p.Material.Name, transparency = p.Transparency, attrs = {},
	})
end
for _, model in workspace.Cubis:GetChildren() do
	if model.ClassName == "Model" then
		local parts = {}
		for _, p in model:GetDescendants() do
			if p:IsA("BasePart") then
				table.insert(parts, p)
			end
		end
		if #parts > 72 then
			full += 1
		else
			lite += 1
		end
		-- 용접을 따라가며 실제 위치를 계산한다. (로블록스에서는 엔진이 해 주는 일)
		local function place(p)
			local weld = p:FindFirstChildOfClass("Weld")
			return if weld then place(weld.Part0) * weld.C0 else p.CFrame
		end
		for _, p in parts do
			export(p, place(p))
		end
	end
end
print(`자세한 모델 {full}, 간단한 모델 {lite}, 파트 {#out}`)
fs.writeFile("build/out/scene.json", serde.encode("json", out))
