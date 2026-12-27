--!strict
-- 서버의 중심: 접속, 부활, 체크포인트, 코인, 버튼 요청 처리

local CollectionService = game:GetService("CollectionService")
local PhysicsService = game:GetService("PhysicsService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Rules = require(ReplicatedStorage.Shared.Rules)
local Leaderboards = require(script.Parent.Leaderboards)
local PlayerData = require(script.Parent.PlayerData)
local Shop = require(script.Parent.Shop)

type Session = PlayerData.Session

local Remotes = ReplicatedStorage.Remotes
local AUTOSAVE = 60
local KOREA = 9 * 3600 -- 출석 날짜는 한국 시간 자정 기준

local spawns: { [number]: SpawnLocation } = {}
for _, pad in CollectionService:GetTagged("Checkpoint") do
	spawns[pad:GetAttribute("Stage") :: number] = pad :: SpawnLocation
end

-- 플레이어끼리는 서로 밀치지 않게 한다.
PhysicsService:RegisterCollisionGroup("Players")
PhysicsService:CollisionGroupSetCollidable("Players", "Players", false)

-- ───────────── 알림과 화면 갱신 ─────────────
local function today(): number
	return (os.time() + KOREA) // 86400
end

local function toast(player: Player, text: string, good: boolean?)
	Remotes.Toast:FireClient(player, text, good ~= false)
end

local function sync(session: Session)
	local data, player = session.data, session.player
	Remotes.State:FireClient(player, {
		coins = data.coins,
		stage = data.stage,
		wins = data.wins,
		best = data.best,
		skips = data.skips,
		trails = data.trails,
		equipped = data.equipped,
		collected = data.collected,
		daily = Rules.dailyIndex(data, today()),
		streak = data.dailyStreak,
		passes = session.passes,
		runStart = session.clock,
		runTime = data.runTime,
	})
	local stats = player:FindFirstChild("leaderstats")
	if stats then
		(stats:FindFirstChild("스테이지") :: IntValue).Value = math.min(data.stage, Config.StageCount);
		(stats:FindFirstChild("코인") :: IntValue).Value = data.coins;
		(stats:FindFirstChild("완주") :: IntValue).Value = data.wins
	end
end

local function multiplier(session: Session): number
	return if session.passes.DoubleCoins then 2 else 1
end

-- 진행 중인 도전의 시간을 데이터에 반영한다.
local function tickClock(session: Session)
	if session.clock then
		session.data.runTime = workspace:GetServerTimeNow() - session.clock
	end
end

-- ───────────── 캐릭터 ─────────────
local function alive(player: Player): (Model?, BasePart?, Humanoid?)
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if root and humanoid and humanoid.Health > 0 then
		return character, root, humanoid
	end
	return nil, nil, nil
end

local function respawn(player: Player)
	local session = PlayerData.get(player)
	if not session or not player.Parent then
		return
	end
	player.RespawnLocation = spawns[session.data.stage]
	local ok, err = pcall(function()
		player:LoadCharacterAsync()
	end)
	if not ok then
		warn(`[부활] {player.Name}: {err}`)
	end
end

local function sendToStage(session: Session)
	session.player.RespawnLocation = spawns[session.data.stage]
	local character = alive(session.player)
	if character then
		character:PivotTo(spawns[session.data.stage].CFrame * CFrame.new(0, 4, 0))
	end
end

local function applyTrail(session: Session)
	local _, root = alive(session.player)
	if not root then
		return
	end
	for _, name in { "ObbyTrail", "TrailTop", "TrailBottom" } do
		local old = root:FindFirstChild(name)
		if old then
			old:Destroy()
		end
	end
	local info = Config.findTrail(session.data.equipped)
	if not info then
		return
	end
	local top, bottom = Instance.new("Attachment"), Instance.new("Attachment")
	top.Name, bottom.Name = "TrailTop", "TrailBottom"
	top.Position, bottom.Position = Vector3.new(0, 0.9, 0.4), Vector3.new(0, -1.4, 0.4)
	top.Parent, bottom.Parent = root, root
	local keys = {}
	for i, color in info.colors do
		table.insert(keys, ColorSequenceKeypoint.new((i - 1) / (#info.colors - 1), color))
	end
	local trail = Instance.new("Trail")
	trail.Name = "ObbyTrail"
	trail.Attachment0, trail.Attachment1 = top, bottom
	trail.Color = ColorSequence.new(keys)
	trail.Transparency = NumberSequence.new(0.1, 1)
	trail.Lifetime = 0.9
	trail.LightEmission = 0.5
	trail.FaceCamera = true
	trail.Parent = root
end

-- 게임패스 코일: 들고 있는 동안만 능력이 바뀌고, 그 도전은 기록에서 빠진다.
local function giveCoil(session: Session, key: string)
	local backpack = session.player:FindFirstChildOfClass("Backpack")
	local character = session.player.Character
	if not backpack or backpack:FindFirstChild(key) or (character and character:FindFirstChild(key)) then
		return
	end
	local speed = key == "SpeedCoil"
	local tool = Instance.new("Tool")
	tool.Name = key
	tool.ToolTip = if speed then "스피드 코일" else "점프 코일"
	tool.CanBeDropped = false
	local handle = Instance.new("Part")
	handle.Name = "Handle"
	handle.Shape = Enum.PartType.Cylinder
	handle.Size = Vector3.new(2, 1, 1)
	handle.Color = if speed then Color3.fromRGB(255, 70, 80) else Color3.fromRGB(70, 160, 255)
	handle.Material = Enum.Material.Neon
	handle.CanCollide = false
	handle.Massless = true
	handle.Parent = tool
	tool.Equipped:Connect(function()
		local _, _, humanoid = alive(session.player)
		if humanoid then
			if speed then
				humanoid.WalkSpeed = Config.SpeedCoilWalkSpeed
			else
				humanoid.JumpHeight = Config.GravityCoilJumpHeight
			end
			if not Rules.isFinished(session.data) then
				session.data.assisted = true
			end
		end
	end)
	tool.Unequipped:Connect(function()
		local _, _, humanoid = alive(session.player)
		if humanoid then
			humanoid.WalkSpeed = Config.WalkSpeed
			humanoid.JumpHeight = Config.JumpHeight
		end
	end)
	tool.Parent = backpack
end

local function giveCoils(session: Session)
	for _, key in { "SpeedCoil", "GravityCoil" } do
		if session.passes[key] then
			giveCoil(session, key)
		end
	end
end

local function onCharacter(player: Player, character: Model)
	local session = PlayerData.get(player)
	local humanoid = character:WaitForChild("Humanoid", 10) :: Humanoid?
	if not session or not humanoid then
		return
	end
	local function setGroup(inst: Instance)
		if inst:IsA("BasePart") then
			inst.CollisionGroup = "Players"
		end
	end
	character.DescendantAdded:Connect(setGroup)
	for _, inst in character:GetDescendants() do
		setGroup(inst)
	end
	humanoid.Died:Once(function()
		task.wait(Config.RespawnTime)
		if player.Character == character then
			respawn(player)
		end
	end)
	character:WaitForChild("HumanoidRootPart", 10)
	applyTrail(session)
	giveCoils(session)
	sync(session)
end

-- ───────────── 체크포인트와 코인 ─────────────
local function sessionFromPart(part: BasePart): Session?
	local character = part:FindFirstAncestorOfClass("Model")
	local player = character and Players:GetPlayerFromCharacter(character)
	if player and alive(player) then
		return PlayerData.get(player)
	end
	return nil
end

local function finishRun(session: Session)
	local data, player = session.data, session.player
	tickClock(session)
	local ok, reward, newBest = Rules.finish(data, multiplier(session))
	if not ok then
		return
	end
	session.clock = nil
	player.RespawnLocation = spawns[data.stage]
	Remotes.Effect:FireClient(player, "Finish", {
		time = data.runTime,
		reward = reward,
		newBest = newBest,
		assisted = data.assisted,
	})
	sync(session)
	Leaderboards.submit("wins", player, data.wins)
	if newBest then
		Leaderboards.submit("best", player, data.best)
	end
	for _, other in Players:GetPlayers() do
		if other ~= player then
			toast(other, `🏆 {player.DisplayName}님이 하늘섬을 완주했어요!`)
		end
	end
	PlayerData.save(session)
end

local lastHint: { [Player]: number } = {}

local function onCheckpoint(session: Session, stage: number)
	local data, player = session.data, session.player
	if stage == data.stage + 1 then
		if stage > Config.StageCount then
			finishRun(session)
			return
		end
		local ok, reward = Rules.reach(data, stage, multiplier(session))
		if ok then
			player.RespawnLocation = spawns[stage]
			Remotes.Effect:FireClient(player, "Checkpoint", { stage = stage, reward = reward })
			sync(session)
		end
	elseif stage > data.stage + 1 and os.clock() - (lastHint[player] or 0) > 3 then
		lastHint[player] = os.clock()
		toast(player, `체크포인트 {data.stage + 1}번을 먼저 밟아 주세요!`, false)
	end
end

for stage, pad in spawns do
	pad.Touched:Connect(function(hit)
		local session = sessionFromPart(hit)
		if session then
			onCheckpoint(session, stage)
		end
	end)
end

for _, inst in CollectionService:GetTagged("Coin") do
	local coin = inst :: BasePart
	local id, stage = coin:GetAttribute("CoinId") :: string, coin:GetAttribute("Stage") :: number
	coin.Touched:Connect(function(hit)
		local session = sessionFromPart(hit)
		if session and Rules.collect(session.data, id, stage, multiplier(session)) then
			Remotes.Effect:FireClient(session.player, "Coin", { id = id })
			sync(session)
		end
	end)
end

-- ───────────── 버튼 요청 ─────────────
local actions: { [string]: (Session, any) -> () } = {}

function actions.skip(session)
	if not alive(session.player) then
		return
	end
	local ok, message = Rules.skip(session.data)
	toast(session.player, message, ok)
	if ok then
		sendToStage(session)
	end
end

function actions.buySkip(session)
	local ok, message = Rules.buySkip(session.data)
	toast(session.player, message, ok)
end

function actions.trail(session, id)
	if type(id) ~= "string" then
		return
	end
	local ok, message = Rules.useTrail(session.data, id)
	toast(session.player, message, ok)
	if ok then
		applyTrail(session)
	end
end

function actions.daily(session)
	local ok, reward = Rules.claimDaily(session.data, today())
	if ok then
		toast(session.player, `출석 보상으로 코인 {reward}개를 받았어요!`)
	end
end

function actions.restart(session)
	Rules.restart(session.data)
	session.clock = nil
	sendToStage(session)
	toast(session.player, "처음부터 다시 도전! 화이팅!")
end

local lastAction: { [Player]: number } = {}

Remotes.Action.OnServerEvent:Connect(function(player: Player, name: any, argument: any)
	local session = PlayerData.get(player)
	local action = if type(name) == "string" then actions[name] else nil
	if not session or not action or os.clock() - (lastAction[player] or 0) < 0.25 then
		return
	end
	lastAction[player] = os.clock()
	action(session, argument)
	sync(session)
end)

-- ───────────── 접속과 퇴장 ─────────────
local joined: { [Player]: boolean } = {}

local function onJoin(player: Player)
	if joined[player] then
		return
	end
	joined[player] = true

	local stats = Instance.new("Folder")
	stats.Name = "leaderstats"
	for _, name in { "스테이지", "코인", "완주" } do
		local value = Instance.new("IntValue")
		value.Name = name
		value.Parent = stats
	end
	stats.Parent = player

	local session = PlayerData.load(player)
	if not player.Parent then
		PlayerData.close(player)
		return
	end
	if session.data.runTime > 0 and not Rules.isFinished(session.data) then
		session.clock = workspace:GetServerTimeNow() - session.data.runTime
	end
	player.CharacterAdded:Connect(function(character)
		onCharacter(player, character)
	end)
	Shop.loadPasses(session, function()
		giveCoils(session)
		sync(session)
	end)
	respawn(player)
	if not session.persistent then
		toast(player, "지금은 저장이 안 되는 상태예요. (스튜디오 테스트 중이면 정상)", false)
	end
end

local function onLeave(player: Player)
	local session = PlayerData.get(player)
	if session then
		tickClock(session)
		PlayerData.close(player)
	end
	joined[player], lastAction[player], lastHint[player] = nil, nil, nil
end

Shop.start({
	passChanged = function(session, pass)
		toast(session.player, `{pass.icon} {pass.name} 구매 완료! 고마워요!`)
		giveCoils(session)
		sync(session)
	end,
	granted = function(session, product)
		toast(session.player, `{product.icon} {product.name} 지급 완료! 고마워요!`)
		sync(session)
	end,
})
Leaderboards.start()

Players.PlayerAdded:Connect(onJoin)
Players.PlayerRemoving:Connect(onLeave)
for _, player in Players:GetPlayers() do
	task.spawn(onJoin, player)
end

-- 0.25초마다: 기록 시간 시작, 추락 확인, 캐릭터가 사라졌으면 되살리기
local missing: { [Player]: number } = setmetatable({}, { __mode = "k" }) :: any
task.spawn(function()
	while true do
		task.wait(0.25)
		for player, session in PlayerData.all() do
			local data = session.data
			local pad = spawns[data.stage]
			local _, root, humanoid = alive(player)
			if root and humanoid then
				missing[player] = nil
				if root.Position.Y < pad.Position.Y - Config.FallLimit * 2 then
					humanoid.Health = 0
				end
				-- 시작 섬을 벗어나는 순간부터 시간을 잰다.
				if not session.clock and not Rules.isFinished(data) then
					local away = (root.Position - spawns[1].Position) * Vector3.new(1, 0, 1)
					if data.stage > 1 or away.Magnitude > 25 then
						session.clock = workspace:GetServerTimeNow() - data.runTime
						sync(session)
					end
				end
				tickClock(session)
			else
				missing[player] = (missing[player] or 0) + 0.25
				if missing[player] > Config.RespawnTime + 5 then
					missing[player] = 0
					task.spawn(respawn, player)
				end
			end
		end
	end
end)

task.spawn(function()
	while true do
		task.wait(AUTOSAVE)
		for _, session in PlayerData.all() do
			task.spawn(PlayerData.save, session)
		end
	end
end)

game:BindToClose(function()
	local waiting = 0
	for player in PlayerData.all() do
		waiting += 1
		task.spawn(function()
			onLeave(player)
			waiting -= 1
		end)
	end
	local start = os.clock()
	while waiting > 0 and os.clock() - start < 25 do
		task.wait(0.1)
	end
end)
