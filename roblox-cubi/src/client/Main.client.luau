--!strict
-- 클라이언트의 시작점: 서버 신호를 각 모듈에 연결한다.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Format = require(Shared:WaitForChild("Format"))
local Layout = require(Shared:WaitForChild("Layout"))
local Models = require(script.Parent.Models)
local Fx = require(script.Parent.Fx)
local Hud = require(script.Parent.Hud)
local Obstacles = require(script.Parent.Obstacles)
local Scene = require(script.Parent.Scene)

local player = Players.LocalPlayer
local zone = 0

local function rootPart(): BasePart?
	local character = player.Character
	return character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
end

-- 탐험 섬에서 떨어지거나 장애물에 닿으면 출발점으로
local function restartZone()
	local start = Layout.Zones[zone]
	local character = player.Character
	local root = rootPart()
	if start and character and root then
		root.AssemblyLinearVelocity = Vector3.zero
		character:PivotTo(CFrame.new(start[1], start[2] + 4, start[3] + 3))
		Fx.play("Hit")
	end
end

workspace:WaitForChild("Map")
Fx.start()
Scene.start()
Obstacles.start()
Obstacles.onKill = restartZone
Obstacles.onBounce = function()
	Fx.play("Cash")
end
Hud.start() -- UI가 복사될 때까지 기다린다. 그동안 온 신호는 아래에서 연결할 때 차례로 받는다.

Remotes.Toast.OnClientEvent:Connect(Hud.toast)
Remotes.State.OnClientEvent:Connect(Hud.setState)
Remotes.Profile.OnClientEvent:Connect(Hud.setProfile)
Remotes.Base.OnClientEvent:Connect(function(plot: number, base: Scene.BaseView)
	Scene.setBase(plot, base)
	Hud.baseChanged(plot)
end)
Remotes.Egg.OnClientEvent:Connect(function(kind: string, info: any)
	if kind == "add" then
		Scene.addEgg(info)
	else
		Scene.removeEgg(info.n)
	end
end)
Remotes.Carry.OnClientEvent:Connect(Scene.setCarry)
Remotes.Guard.OnClientEvent:Connect(Scene.setGuard)
Remotes.Event.OnClientEvent:Connect(function(event: Hud.Event)
	Hud.setEvent(event)
	Fx.setEvent(event.key)
	Scene.setBoss(event.key == "boss")
end)

local effects: { [string]: (any) -> () } = {
	Collect = function(info)
		Fx.play("Cash")
		local at = Scene.slotPosition(info.key)
		if at then
			Fx.burst(at + Vector3.new(0, 1, 0), Color3.fromRGB(120, 240, 140), 8)
		end
	end,
	Bought = function()
		Fx.play("Cash")
	end,
	Hatch = function(info)
		Fx.play("Hatch")
		Hud.toast(`🐣 {Scene.fullName(info.id, info.mu)} 부화!{if info.new then "  📖 도감에 새로 등록!" else ""}`, true)
	end,
	Stolen = function()
		Fx.play("Hatch")
		local root = rootPart()
		if root then
			Fx.burst(root.Position, Color3.fromRGB(255, 220, 90), 30)
		end
	end,
	Alarm = function()
		Fx.play("Alarm")
		Fx.shake(0.6)
	end,
	Lock = function()
		Fx.play("Click")
	end,
	Hit = function()
		Fx.play("Hit")
		Fx.shake(0.25)
	end,
	Merge = function(info)
		Fx.play("Hatch")
		local at = Scene.slotPosition(info.key)
		if at then
			Fx.burst(at + Vector3.new(0, 4, 0), Color3.fromRGB(255, 200, 80), 40)
		end
	end,
	Rebirth = function(info)
		Fx.play("Hatch")
		Hud.notice("♻️ 환생 성공!", `{info.rebirths}번째 환생을 축하해요!\n이제 돈을 더 빨리 벌고 새로운 큐비를 만날 수 있어요.`)
	end,
	Premium = function(info)
		Fx.play("Hatch")
		Fx.shake(1.2)
		local at = Scene.giantPosition(info.key)
		if at then
			Fx.burst(at + Vector3.new(0, 12, 0), Color3.fromRGB(255, 226, 120), 80)
		end
		for _, pass in Config.Passes do
			if pass.key == info.key then
				Hud.notice(`{pass.icon} {pass.name}`, `전용 큐비가 내 섬에 나타났어요!\n섬 뒤 "왕의 무대"에서 만나 보세요.\n\n도둑맞지 않고, 환생해도 항상 함께해요.`)
			end
		end
	end,
	Knock = function(info)
		Fx.knock(info.direction)
	end,
	Slam = function(info)
		Scene.slam(info.at)
	end,
	Zone = function(info)
		zone = info.zone
	end,
	Nest = function()
		Fx.play("Hatch")
	end,
	Offline = function(info)
		Hud.notice("💤 어서 와요!", `{Format.clock(info.away)} 동안 쉬는 사이에\n큐비들이 💵 {Format.short(info.amount)}를 벌어 놨어요!`)
	end,
	Welcome = function()
		Hud.notice("👋 환영해요!", "🚂 열차에서 알을 사요\n🐣 부화한 큐비가 돈을 벌어요\n🧤 다른 섬에서 큐비를 훔쳐요\n🔨 망치로 내 섬을 지켜요\n\n처음 10분은 아무도 내 걸 못 훔쳐요!")
	end,
}
Remotes.Effect.OnClientEvent:Connect(function(name: string, info: any)
	local effect = effects[name]
	if effect then
		effect(info)
	end
end)

-- 망치 휘두르기
local function watchCharacter(character: Model)
	character.ChildAdded:Connect(function(tool)
		if tool:IsA("Tool") and tool.Name == "Hammer" and not tool:GetAttribute("Ready") then
			tool:SetAttribute("Ready", true)
			local rest = tool.Grip
			tool.Activated:Connect(function()
				Remotes.Action:FireServer("hit")
				TweenService:Create(tool, TweenInfo.new(0.1), { Grip = rest * CFrame.Angles(-1.5, 0, 0) }):Play()
				task.wait(0.14)
				TweenService:Create(tool, TweenInfo.new(0.2), { Grip = rest }):Play()
			end)
		end
	end)
end
player.CharacterAdded:Connect(function(character)
	zone = 0
	watchCharacter(character)
end)
if player.Character then
	watchCharacter(player.Character)
end

-- 떨어졌을 때
RunService.Heartbeat:Connect(function()
	local root = rootPart()
	if not root then
		return
	end
	local at = root.Position
	if at.Z > 400 then
		local start = Layout.Zones[zone]
		if start and at.Y < start[2] - 18 then
			restartZone()
		end
	elseif at.Y < -70 then
		local character = player.Character
		local humanoid = character and character:FindFirstChildOfClass("Humanoid")
		if humanoid and humanoid.Health > 0 then
			humanoid.Health = 0
		end
	end
end)

-- 첫 부화 때 끊기지 않게 자주 쓰는 모델을 미리 준비한다.
task.spawn(function()
	for _, id in { "jelly", "chick", "bunny", "cat", "robot" } do
		Models.make(id, "full", 1, Models.scale(id, 1)).model:Destroy()
		task.wait(0.1)
	end
end)
