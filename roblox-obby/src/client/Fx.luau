--!strict
-- 소리, 코인 회전, 깃발, 월드별 하늘색과 날씨, 폭죽

local CollectionService = game:GetService("CollectionService")
local Lighting = game:GetService("Lighting")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)

local SPARKLE = "rbxasset://textures/particles/sparkles_main.dds"

local Fx = {}
local sounds: { [string]: Sound } = {}
local coins: { [string]: { part: BasePart, base: CFrame } } = {}
local currentWorld = 0
local weather: ParticleEmitter

function Fx.play(name: string)
	local sound = sounds[name]
	if sound then
		sound:Play()
	end
end

function Fx.setCollected(collected: { [string]: boolean })
	for id, coin in coins do
		coin.part.Transparency = if collected[id] then 1 else 0
	end
end

function Fx.setStage(stage: number)
	for _, flag in CollectionService:GetTagged("Flag") do
		local index = flag:GetAttribute("Stage") :: number
		(flag :: BasePart).Color = if index <= stage
			then Config.Worlds[Config.worldOf(index)].accent
			else Color3.fromRGB(150, 155, 170)
	end
	local index = Config.worldOf(stage)
	if index == currentWorld then
		return
	end
	currentWorld = index
	local world = Config.Worlds[index]
	local slow = TweenInfo.new(3, Enum.EasingStyle.Sine)
	TweenService:Create(Lighting, slow, { ClockTime = world.clock, OutdoorAmbient = world.ambient }):Play()
	local atmosphere = Lighting:FindFirstChildOfClass("Atmosphere")
	if atmosphere then
		TweenService:Create(atmosphere, slow, { Color = world.haze, Density = world.density }):Play()
	end
	weather.Color = ColorSequence.new(world.particle)
	local rising = index == 4 -- 화산의 불티는 위로, 나머지는 아래로
	weather.Acceleration = Vector3.new(0.6, if rising then 2.5 else -2.5, 0)
end

function Fx.celebrate()
	for _, pole in CollectionService:GetTagged("Firework") do
		local emitter = pole:FindFirstChild("Confetti") :: ParticleEmitter?
		if emitter then
			for burst = 0, 3 do
				task.delay(burst * 0.6, function()
					emitter:Emit(30)
				end)
			end
		end
	end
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

	for _, inst in CollectionService:GetTagged("Coin") do
		local part = inst :: BasePart
		coins[part:GetAttribute("CoinId") :: string] = { part = part, base = part.CFrame }
	end

	for _, pole in CollectionService:GetTagged("Firework") do
		local confetti = Instance.new("ParticleEmitter")
		confetti.Name = "Confetti"
		confetti.Enabled = false
		confetti.Texture = SPARKLE
		confetti.Color = ColorSequence.new((pole :: BasePart).Color)
		confetti.Speed = NumberRange.new(35, 55)
		confetti.SpreadAngle = Vector2.new(25, 25)
		confetti.EmissionDirection = Enum.NormalId.Right
		confetti.Acceleration = Vector3.new(0, -40, 0)
		confetti.Lifetime = NumberRange.new(1.5, 2.5)
		confetti.Size = NumberSequence.new(1.2, 0)
		confetti.LightEmission = 0.7
		confetti.Parent = pole
	end

	-- 카메라를 따라다니는 날씨 입자
	local cloud = Instance.new("Part")
	cloud.Name = "Weather"
	cloud.Anchored = true
	cloud.CanCollide, cloud.CanTouch, cloud.CanQuery = false, false, false
	cloud.Transparency = 1
	cloud.Size = Vector3.new(90, 40, 90)
	weather = Instance.new("ParticleEmitter")
	weather.Texture = SPARKLE
	weather.Rate = 28
	weather.Lifetime = NumberRange.new(5, 8)
	weather.Speed = NumberRange.new(0, 1.5)
	weather.Size = NumberSequence.new(0.35)
	weather.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 1),
		NumberSequenceKeypoint.new(0.2, 0.25),
		NumberSequenceKeypoint.new(0.8, 0.25),
		NumberSequenceKeypoint.new(1, 1),
	})
	weather.Parent = cloud
	cloud.Parent = workspace

	RunService.Heartbeat:Connect(function()
		local camera = workspace.CurrentCamera
		if not camera then
			return
		end
		local eye = camera.CFrame.Position
		cloud.CFrame = CFrame.new(eye)
		local t = os.clock()
		for _, coin in coins do
			if (coin.base.Position - eye).Magnitude < 200 then
				coin.part.CFrame = CFrame.new(0, math.sin(t * 2) * 0.25, 0) * CFrame.new(coin.base.Position) * CFrame.Angles(0, t * 2.5, 0)
			end
		end
	end)
end

return Fx
