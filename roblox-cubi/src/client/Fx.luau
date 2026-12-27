--!strict
-- 소리, 반짝이 폭발, 카메라 흔들림, 이벤트 하늘 효과, 밀려나기
local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Layout = require(ReplicatedStorage.Shared.Layout)

local SPARKLE = "rbxasset://textures/particles/sparkles_main.dds"
local player = Players.LocalPlayer
local Fx = {}
local sounds: { [string]: Sound } = {}
local shake = 0
local eventKey: string? = nil

function Fx.play(name: string)
	local sound = sounds[name]
	if sound then
		sound:Play()
	end
end

function Fx.shake(power: number)
	shake = math.max(shake, power)
end

function Fx.burst(position: Vector3, color: Color3, count: number)
	local part = Instance.new("Part")
	part.Name = "Burst"
	part.Anchored, part.CanCollide, part.CanTouch, part.CanQuery = true, false, false, false
	part.Transparency = 1
	part.Size = Vector3.new(1, 1, 1)
	part.CFrame = CFrame.new(position)
	local emitter = Instance.new("ParticleEmitter")
	emitter.Enabled = false
	emitter.Texture = SPARKLE
	emitter.Color = ColorSequence.new(color)
	emitter.Speed = NumberRange.new(10, 22)
	emitter.SpreadAngle = Vector2.new(180, 180)
	emitter.Acceleration = Vector3.new(0, -22, 0)
	emitter.Lifetime = NumberRange.new(0.6, 1.3)
	emitter.Size = NumberSequence.new(1.3, 0)
	emitter.LightEmission = 0.7
	emitter.Parent = part
	part.Parent = workspace
	emitter:Emit(count)
	task.delay(1.6, function()
		part:Destroy()
	end)
end

-- 바닥에 퍼지는 고리
function Fx.wave(position: Vector3, radius: number, color: Color3)
	local ring = Instance.new("Part")
	ring.Name = "Wave"
	ring.Shape = Enum.PartType.Cylinder
	ring.Anchored, ring.CanCollide, ring.CanTouch, ring.CanQuery, ring.CastShadow = true, false, false, false, false
	ring.Material = Enum.Material.Neon
	ring.Color = color
	ring.Transparency = 0.35
	ring.Size = Vector3.new(0.4, 4, 4)
	ring.CFrame = CFrame.new(position) * CFrame.Angles(0, 0, math.pi / 2)
	ring.Parent = workspace
	TweenService:Create(ring, TweenInfo.new(0.55), { Size = Vector3.new(0.4, radius * 2, radius * 2), Transparency = 1 }):Play()
	task.delay(0.7, function()
		ring:Destroy()
	end)
end

function Fx.knock(direction: Vector3)
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if root then
		local flat = if direction.Magnitude > 0.1 then direction.Unit else Vector3.new(0, 0, 1)
		root.AssemblyLinearVelocity = flat * 46 + Vector3.new(0, 42, 0)
		Fx.play("Hit")
		Fx.shake(0.8)
	end
end

function Fx.setEvent(key: string?)
	if key == eventKey then
		return
	end
	eventKey = key
	local tint = Lighting:FindFirstChildOfClass("ColorCorrectionEffect")
	local slow = TweenInfo.new(2, Enum.EasingStyle.Sine)
	TweenService:Create(Lighting, slow, { ClockTime = if key == "meteor" then 19.2 elseif key == "boss" then 17.6 else 14 }):Play()
	if tint then
		local color = if key == "gold" then Color3.fromRGB(255, 240, 190) elseif key == "boss" then Color3.fromRGB(255, 214, 224) else Color3.new(1, 1, 1)
		TweenService:Create(tint, slow, { TintColor = color }):Play()
	end
end

local function meteor()
	local color = Color3.fromHSV(math.random(), 0.5, 1)
	local x, z = math.random(-180, 180), math.random(-85, 85)
	local ball = Instance.new("Part")
	ball.Name = "Meteor"
	ball.Shape = Enum.PartType.Ball
	ball.Material = Enum.Material.Neon
	ball.Color = color
	ball.Anchored, ball.CanCollide, ball.CanTouch, ball.CanQuery = true, false, false, false
	ball.Size = Vector3.new(2.6, 2.6, 2.6)
	ball.CFrame = CFrame.new(x - 70, 130, z - 30)
	local a, b = Instance.new("Attachment"), Instance.new("Attachment")
	a.Position, b.Position = Vector3.new(0, 1.1, 0), Vector3.new(0, -1.1, 0)
	a.Parent, b.Parent = ball, ball
	local trail = Instance.new("Trail")
	trail.Attachment0, trail.Attachment1 = a, b
	trail.Color = ColorSequence.new(color)
	trail.Transparency = NumberSequence.new(0.1, 1)
	trail.Lifetime = 0.7
	trail.LightEmission = 0.8
	trail.Parent = ball
	ball.Parent = workspace
	TweenService:Create(ball, TweenInfo.new(1.3, Enum.EasingStyle.Linear), { CFrame = CFrame.new(x, 1, z) }):Play()
	task.delay(1.3, function()
		Fx.burst(Vector3.new(x, 2, z), color, 14)
		ball:Destroy()
	end)
end

function Fx.start()
	for name, id in Config.Sounds :: { [string]: string } do
		if id ~= "" then
			local sound = Instance.new("Sound")
			sound.Name = name
			sound.SoundId = id
			sound.Volume = if name == "Music" then 0.25 else 0.4
			sound.Looped = name == "Music"
			sound.Parent = SoundService
			sounds[name] = sound
		end
	end
	Fx.play("Music")

	local nextMeteor = 0
	RunService.Heartbeat:Connect(function(dt)
		if shake > 0.02 then
			shake *= math.exp(-dt * 7)
			local character = player.Character
			local humanoid = character and character:FindFirstChildOfClass("Humanoid")
			if humanoid then
				humanoid.CameraOffset = if shake > 0.03
					then Vector3.new(math.random() - 0.5, math.random() - 0.5, 0) * shake
					else Vector3.zero
			end
		end
		if eventKey == "meteor" and os.clock() > nextMeteor then
			nextMeteor = os.clock() + 0.45
			meteor()
		end
	end)
end

Fx.arena = Vector3.new(Layout.Arena[1], 0.8, Layout.Arena[2])

return Fx
