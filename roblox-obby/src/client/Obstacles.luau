--!strict
--[[
	장애물 담당
	움직임과 충돌 판정을 각자의 기기에서 처리해서 렉이 있어도 억울하게 죽지 않는다.
	스튜디오에서 파트에 "Obstacle" 태그와 아래 속성을 붙이면 새 장애물도 바로 작동한다.
	  Kill        (참)       닿으면 처음 체크포인트로
	  MoveOffset  (Vector3)  이만큼 왕복   + Period(초), Phase(0~1)
	  SpinSpeed   (숫자)     초당 회전 각도
	  BlinkOn / BlinkOff (초) 깜빡임       + Phase(0~1)
	  Fade        (초)       밟으면 이 시간 뒤에 사라짐
	  Bounce      (숫자)     튀어 오르는 속도
	  Conveyor    (Vector3)  밟은 사람을 미는 속도
]]

local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Motion = require(ReplicatedStorage.Shared.Motion)

type Obstacle = {
	part: BasePart,
	base: CFrame,
	transparency: number,
	active: boolean,
	kill: boolean,
	move: Vector3?,
	period: number,
	phase: number,
	spin: number?,
	blinkOn: number?,
	blinkOff: number,
	fade: number?,
	bounce: number?,
	touchedAt: number?, -- 사라지는 발판을 밟은 시각
}

local FADE_BACK = 2.5 -- 사라진 발판이 돌아오는 시간
local UPDATE_DISTANCE = 450

local player = Players.LocalPlayer
local obstacles: { [BasePart]: Obstacle } = {}
local lastBounce = 0

local Obstacles = {
	onBounce = nil :: (() -> ())?,
	killHeight = -math.huge, -- 이 높이보다 떨어지면 다시 시작
}

local function add(inst: Instance)
	if not inst:IsA("BasePart") then
		return
	end
	local function get(name: string): any
		return inst:GetAttribute(name)
	end
	obstacles[inst] = {
		part = inst,
		base = inst.CFrame,
		transparency = inst.Transparency,
		active = true,
		kill = get("Kill") == true,
		move = get("MoveOffset"),
		period = get("Period") or 4,
		phase = get("Phase") or 0,
		spin = get("SpinSpeed"),
		blinkOn = get("BlinkOn"),
		blinkOff = get("BlinkOff") or 1,
		fade = get("Fade"),
		bounce = get("Bounce"),
	}
	if get("Kill") then
		-- 단단하면 옆에서 부딪혔을 때 막히기만 하므로 통과되게 한다.
		inst.CanCollide = false
	end
	local belt = get("Conveyor")
	if belt then
		inst.AssemblyLinearVelocity = belt
	end
end

local function setActive(o: Obstacle, active: boolean)
	if o.active ~= active then
		o.active = active
		if not o.kill then
			o.part.CanCollide = active
		end
	end
end

local function updateBlink(o: Obstacle, now: number)
	local on, left = Motion.blink(now, o.blinkOn :: number, o.blinkOff, o.phase)
	setActive(o, on)
	if o.kill then
		-- 레이저: 꺼져 있을 때 희미하게, 켜지기 직전에 미리 보이게
		o.part.Transparency = if on then 0.1 elseif left < 0.45 then 0.6 else 0.94
	elseif on then
		-- 발판: 사라지기 직전에 깜빡깜빡
		local warning = left < 0.7 and math.floor(left * 10) % 2 == 0
		o.part.Transparency = if warning then 0.55 else o.transparency
	else
		o.part.Transparency = 0.88
	end
end

local function updateFade(o: Obstacle, now: number)
	local touchedAt = o.touchedAt
	if not touchedAt then
		return
	end
	local passed, delay = now - touchedAt, o.fade :: number
	if passed < delay then
		o.part.Transparency = o.transparency + (0.7 - o.transparency) * passed / delay
		o.part.CFrame = o.base * CFrame.new(math.sin(now * 60) * 0.06, 0, math.cos(now * 53) * 0.06)
	elseif passed < delay + FADE_BACK then
		setActive(o, false)
		o.part.Transparency = 1
	else
		o.touchedAt = nil
		setActive(o, true)
		o.part.Transparency = o.transparency
		o.part.CFrame = o.base
	end
end

local function update()
	local now = workspace:GetServerTimeNow()
	local camera = workspace.CurrentCamera
	local eye = if camera then camera.CFrame.Position else Vector3.zero
	for part, o in obstacles do
		if (o.base.Position - eye).Magnitude < UPDATE_DISTANCE then
			local move, spin = o.move, o.spin
			if move then
				local position, speed = Motion.slide(now, o.period, o.phase)
				part.CFrame = o.base + move * position
				-- 고정된 파트의 속도를 정해 두면 위에 선 캐릭터가 함께 움직인다.
				part.AssemblyLinearVelocity = move * speed
			elseif spin then
				part.CFrame = CFrame.new(o.base.Position) * CFrame.Angles(0, Motion.spin(now, spin), 0) * o.base.Rotation
			end
			if o.blinkOn then
				updateBlink(o, now)
			elseif o.fade then
				updateFade(o, now)
			end
		end
	end
end

local params = OverlapParams.new()
params.FilterType = Enum.RaycastFilterType.Include

local function checkContact()
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if not root or not humanoid or humanoid.Health <= 0 then
		return
	end
	if root.Position.Y < Obstacles.killHeight then
		humanoid.Health = 0
		return
	end
	-- 발바닥 조금 아래부터 머리까지 감싸는 상자
	local legs = if humanoid.RigType == Enum.HumanoidRigType.R6 then 2 else humanoid.HipHeight
	local feet = -(root.Size.Y / 2 + legs) - 0.35
	local head = 1.9
	local box = root.CFrame * CFrame.new(0, (head + feet) / 2, 0)
	for _, part in workspace:GetPartBoundsInBox(box, Vector3.new(1.7, head - feet, 1), params) do
		local o = obstacles[part]
		if o and o.active then
			if o.kill then
				humanoid.Health = 0
				return
			elseif o.fade and not o.touchedAt then
				o.touchedAt = workspace:GetServerTimeNow()
			elseif o.bounce and os.clock() - lastBounce > 0.3 and root.Position.Y > part.Position.Y then
				lastBounce = os.clock()
				local velocity = root.AssemblyLinearVelocity
				humanoid:ChangeState(Enum.HumanoidStateType.Freefall)
				root.AssemblyLinearVelocity = Vector3.new(velocity.X, o.bounce, velocity.Z)
				if Obstacles.onBounce then
					Obstacles.onBounce()
				end
			end
		end
	end
end

function Obstacles.start()
	params.FilterDescendantsInstances = { workspace:WaitForChild("Map"):WaitForChild("Stages") }
	CollectionService:GetInstanceAddedSignal("Obstacle"):Connect(add)
	CollectionService:GetInstanceRemovedSignal("Obstacle"):Connect(function(inst)
		obstacles[inst :: BasePart] = nil
	end)
	for _, inst in CollectionService:GetTagged("Obstacle") do
		add(inst)
	end
	RunService.PreSimulation:Connect(update)
	RunService.PostSimulation:Connect(checkContact)
end

function Obstacles.setStage(stage: number)
	for _, pad in CollectionService:GetTagged("Checkpoint") do
		if pad:GetAttribute("Stage") == stage then
			Obstacles.killHeight = (pad :: BasePart).Position.Y - Config.FallLimit
		end
	end
end

return Obstacles
