--!strict
-- 서버의 중심: 접속, 섬 배정, 수입, 잠금, 버튼 요청 처리
local PhysicsService = game:GetService("PhysicsService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Format = require(ReplicatedStorage.Shared.Format)
local Layout = require(ReplicatedStorage.Shared.Layout)
local Monsters = require(ReplicatedStorage.Shared.Monsters)
local Rules = require(ReplicatedStorage.Shared.Rules)
local Events = require(script.Parent.Events)
local Leaderboards = require(script.Parent.Leaderboards)
local PlayerData = require(script.Parent.PlayerData)
local Shop = require(script.Parent.Shop)
local Steal = require(script.Parent.Steal)
local Train = require(script.Parent.Train)
local World = require(script.Parent.World)
local Zones = require(script.Parent.Zones)

type Session = World.Session

local Remotes = ReplicatedStorage.Remotes
local AUTOSAVE = 60
local RESPAWN = 2

PhysicsService:RegisterCollisionGroup("Players")
PhysicsService:CollisionGroupSetCollidable("Players", "Players", false)

-- ───────────── 로봇 섬 ─────────────
local botRefill: { [number]: number } = {}

local function botMonster(base: World.Base)
	local session = World.anySession()
	if not session then
		return
	end
	for k = 1, Config.BotSlots do
		if not base.slots[tostring(k)] then
			local tier = Rules.tier(session.data, session.passes, World.now()) - math.random(1, 3)
			local id = Monsters.list[math.max(tier, 1)].id
			base.slots[tostring(k)] = { id = id, mu = Rules.rollMutation(1, World.random), st = 1, hatch = 0, pend = 0 }
			base.dirty = true
			return
		end
	end
end

local function resetBot(base: World.Base)
	base.owner, base.slots = nil, {}
	base.lockUntil, base.coolUntil, base.graceUntil = 0, 0, 0
	base.dirty = true
	for _ = 1, Config.BotSlots do
		botMonster(base)
	end
end

local function stepBots()
	local now = World.now()
	for i, base in World.bases do
		if not base.owner and now >= (botRefill[i] or 0) then
			botRefill[i] = now + Config.BotRefill
			botMonster(base)
		end
	end
end

-- ───────────── 수입과 부화 ─────────────
local function earn(session: Session)
	local data, now = session.data, World.now()
	data.playTime += 1
	data.lastSeen = now
	local multiplier = Rules.multiplier(data, session.passes) * World.multiplier()
	for _, slot in data.slots do
		if slot.hatch <= now then
			if slot.egg then
				slot.egg = nil
				Rules.count(data, "hatch")
				local new = Rules.discover(data, slot)
				World.changed(session)
				World.effect(session.player, "Hatch", { id = slot.id, mu = slot.mu, new = new })
				if Monsters.byId[slot.id].rarity >= 6 or slot.mu == 4 then
					World.toastAll(`🌈 {session.player.DisplayName}님이 {World.monsterName(slot.id, slot.mu)}를 부화시켰어요!`)
				end
			end
			if not slot.busy then
				local amount = Rules.income(slot) * multiplier
				if session.passes.Collect then
					Rules.addEarnings(data, amount)
				else
					slot.pend += amount
				end
			end
		end
	end
	if Rules.openGift(data, session.passes, now) then
		World.changed(session)
	end
	if data.playTime == Config.NewbieSeconds then
		World.changed(session)
		World.toast(session.player, "🛡️ 새내기 보호가 끝났어요! 나가기 전에 빨간 발판을 밟아 문을 잠그세요.", false)
	end
	if data.questDay ~= World.today() then
		Rules.rollQuests(data, World.today(), World.random)
		session.dirty = true
	end
	World.sendState(session)
end

local function lock(session: Session, base: World.Base)
	local now = World.now()
	base.lockUntil = now + Config.LockTime + Rules.upgradeValue(session.data, "lock")
	base.coolUntil = base.lockUntil + Config.LockCooldown
	base.dirty = true
	Steal.dropFrom(base, "문이 잠겨서 놓쳤어요!")
	World.toast(session.player, `🔒 {math.floor(base.lockUntil - now)}초 동안 문을 잠갔어요!`)
	World.effect(session.player, "Lock", nil)
end

-- 발판 위에 서 있는지 위치로 확인한다. (0.2초마다)
local padHint: { [Player]: number } = {}
local function stepPads()
	local now = World.now()
	for player, session in PlayerData.all() do
		local at = World.position(player)
		local base = World.baseOf(session)
		if not at or not base then
			continue
		end
		local lx, lz = Layout.toLocal(session.plot, at.X, at.Z)
		if at.Y < 12 and Layout.inside(session.plot, at.X, at.Z) then
			local k = Layout.slotAt(lx, lz)
			local slot = if k then session.data.slots[tostring(k)] else nil
			if slot and slot.pend >= 1 then
				local amount = math.floor(slot.pend)
				slot.pend = 0
				Rules.addEarnings(session.data, amount)
				World.effect(player, "Collect", { key = tostring(k), amount = amount })
				World.sendState(session)
			end
			if (lx - Layout.LockPad[1]) ^ 2 + (lz - Layout.LockPad[2]) ^ 2 < 10 then
				if now >= base.coolUntil then
					lock(session, base)
				elseif now >= base.lockUntil and now - (padHint[player] or 0) > 4 then
					padHint[player] = now
					World.toast(player, `잠금은 {Format.clock(base.coolUntil - now)} 뒤에 다시 쓸 수 있어요.`, false)
				end
			end
		end
		-- 잠긴 섬에 남아 있는 사람은 길로 내보낸다.
		for i, other in World.bases do
			if other ~= base and now < other.lockUntil and at.Y < 40 and Layout.inside(i, at.X, at.Z, -0.5) then
				local x, z = Layout.toWorld(i, 0, -7)
				World.moveTo(player, x, 4.5, z)
				World.toast(player, "🔒 잠긴 섬이에요!", false)
				break
			end
		end
	end
end

-- ───────────── 버튼 요청 ─────────────
local actions: { [string]: (Session, any) -> () } = {}

actions.buy = function(session, n)
	Train.buy(session, n)
end
actions.hold = Steal.hold
actions.steal = Steal.take

local lastSwing: { [Player]: number } = {}
function actions.hit(session)
	local _, root = World.alive(session.player)
	local now = World.now()
	if not root or now - (lastSwing[session.player] or 0) < Config.HammerCooldown or Steal.isCarrying(session.player) then
		return
	end
	lastSwing[session.player] = now
	if Events.hitBoss(session, root.Position) or Steal.hammer(session, root.Position, root.CFrame.LookVector) then
		World.effect(session.player, "Hit", nil)
	end
end

function actions.sell(session, key)
	if type(key) == "string" then
		local slot = session.data.slots[key]
		local ok, value = Rules.sell(session.data, key, World.now())
		if ok then
			World.toast(session.player, `{World.monsterName(slot.id, slot.mu)}를 {Format.short(value)}에 팔았어요.`)
			World.changed(session)
		end
	end
end

function actions.merge(session, key)
	if type(key) == "string" then
		if Rules.merge(session.data, key, World.now()) then
			local slot = session.data.slots[key]
			World.toast(session.player, `✨ 합체 성공! {World.monsterName(slot.id, slot.mu)} {string.rep("⭐", slot.st)}`)
			World.effect(session.player, "Merge", { key = key })
			World.changed(session)
		else
			World.toast(session.player, "같은 큐비, 같은 별이 3마리 있어야 해요!", false)
		end
	end
end

function actions.partner(session, key)
	if type(key) == "string" and Rules.setPartner(session.data, key, World.now()) then
		World.toast(session.player, "💖 짝꿍으로 정했어요! 도둑맞지 않고 환생해도 함께해요.")
		World.changed(session)
	end
end

function actions.rebirth(session)
	local base = World.baseOf(session)
	if not base then
		return
	end
	if session.data.cash < Rules.rebirthCost(session.data.rebirths) then
		World.toast(session.player, "환생하려면 돈이 더 필요해요!", false)
		return
	end
	Steal.dropFrom(base, "주인이 환생해서 큐비가 사라졌어요!")
	Rules.rebirth(session.data)
	base.slots = session.data.slots
	World.changed(session)
	World.effect(session.player, "Rebirth", { rebirths = session.data.rebirths })
	World.toastAll(`♻️ {session.player.DisplayName}님이 {session.data.rebirths}번째 환생을 했어요!`)
	Leaderboards.submit("rebirths", session.player, session.data.rebirths)
	task.spawn(PlayerData.save, session)
end

function actions.upgrade(session, key)
	if type(key) == "string" then
		local ok, message = Rules.buyUpgrade(session.data, key)
		World.toast(session.player, message, ok)
		Steal.applySpeed(session)
		session.dirty = true
	end
end

function actions.quest(session, i)
	if type(i) == "number" then
		local reward = Rules.claimQuest(session.data, i)
		if reward > 0 then
			World.toast(session.player, `🔷 별조각 {reward}개를 받았어요!`)
			session.dirty = true
		end
	end
end

function actions.daily(session)
	local reward = Rules.claimDaily(session.data, session.passes, World.today())
	if reward > 0 then
		World.toast(session.player, `🎁 출석 보상으로 별조각 {reward}개!`)
		session.dirty = true
	end
end

function actions.index(session)
	if Rules.claimIndex(session.data) then
		World.toast(session.player, `📖 도감 보상! 수입 +4%, 별조각 {Config.IndexShards}개`)
		session.dirty = true
	end
end

function actions.home(session)
	if Steal.isCarrying(session.player) then
		World.toast(session.player, "큐비를 들고는 순간이동할 수 없어요!", false)
	else
		World.sendHome(session)
	end
end

local budget: { [Player]: { at: number, count: number } } = {}
Remotes.Action.OnServerEvent:Connect(function(player: Player, name: any, argument: any)
	local session = PlayerData.get(player)
	local action = if type(name) == "string" then actions[name] else nil
	if not session or session.plot == 0 or session.released or not action then
		return
	end
	-- 1초에 12번까지만 받는다.
	local now = os.clock()
	local old = budget[player]
	local b = if old and now - old.at <= 1 then old else { at = now, count = 0 }
	budget[player] = b
	b.count += 1
	if b.count <= 12 then
		action(session, argument)
	end
end)

-- ───────────── 캐릭터 ─────────────
local function respawn(player: Player)
	if player.Parent then
		local ok, err = pcall(function()
			player:LoadCharacterAsync()
		end)
		if not ok then
			warn(`[부활] {player.Name}: {err}`)
		end
	end
end

local function giveHammer(player: Player)
	local backpack = player:FindFirstChildOfClass("Backpack")
	if backpack and not backpack:FindFirstChild("Hammer") then
		ReplicatedStorage.Models.Hammer:Clone().Parent = backpack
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
		Steal.drop(player)
		task.wait(RESPAWN)
		if player.Character == character then
			respawn(player)
		end
	end)
	character:WaitForChild("HumanoidRootPart", 10)
	task.wait() -- 로블록스가 스폰 위치로 옮긴 다음에 내 섬으로 데려온다.
	World.sendHome(session)
	Steal.applySpeed(session)
	giveHammer(player)
end

-- ───────────── 접속과 퇴장 ─────────────
local joined: { [Player]: boolean } = {}

local function assignPlot(session: Session): World.Base?
	for _, i in { 2, 3, 6, 7, 1, 4, 5, 8 } do -- 가운데 섬부터
		local base = World.bases[i]
		if not base.owner then
			Steal.dropFrom(base, "섬 주인이 돌아왔어요!")
			session.plot = i
			base.owner, base.slots = session, session.data.slots
			base.lockUntil = World.now() + Config.LockTime
			base.coolUntil = base.lockUntil + 5
			base.graceUntil = 0
			base.dirty = true
			return base
		end
	end
	return nil
end

local function onJoin(player: Player)
	if joined[player] then
		return
	end
	joined[player] = true
	local stats = Instance.new("Folder")
	stats.Name = "leaderstats"
	for _, info in { { "돈", "StringValue" }, { "환생", "IntValue" }, { "도둑질", "IntValue" } } do
		local value = Instance.new(info[2] :: any) :: any
		value.Name = info[1]
		value.Parent = stats
	end
	stats.Parent = player

	local session = PlayerData.load(player)
	-- 오프라인 수입에 VIP 같은 효과가 들어가도록, 섬을 주기 전에 게임패스부터 확인한다.
	Shop.loadPasses(session, function()
		World.changed(session)
	end)
	if not player.Parent then
		PlayerData.close(player)
		return
	end
	if not assignPlot(session) then
		player:Kick("이 서버는 섬이 모두 찼어요. 다시 들어와 주세요!")
		return
	end
	Rules.rollQuests(session.data, World.today(), World.random)
	local now = World.now()
	local offline, away = Rules.offline(session.data, session.passes, now)
	local first = session.data.lastSeen == 0
	session.data.lastSeen = now
	player.CharacterAdded:Connect(function(character)
		onCharacter(player, character)
	end)
	World.sendBases(player)
	Train.send(player)
	Steal.sendCarries(player)
	Events.send(player)
	World.sendProfile(session)
	respawn(player)
	if offline > 0 then
		Rules.addEarnings(session.data, offline)
		World.effect(player, "Offline", { amount = offline, away = away })
	elseif first then
		World.effect(player, "Welcome", nil)
	end
	World.sendState(session)
	-- 로봇 섬이 비어 있으면(서버의 첫 손님) 바로 채운다.
	for _, base in World.bases do
		if not base.owner and not next(base.slots) then
			resetBot(base)
		end
	end
	if not session.persistent then
		World.toast(player, "지금은 저장이 안 되는 상태예요. (스튜디오 테스트 중이면 정상)", false)
	end
end

local function onLeave(player: Player)
	local session = PlayerData.get(player)
	Steal.leave(player)
	Events.leave(player)
	Zones.leave(player)
	if session then
		local base = World.bases[session.plot]
		if base and base.owner == session then
			Steal.dropFrom(base, "섬 주인이 나갔어요!")
			session.data.lastSeen = World.now()
			PlayerData.close(player)
			resetBot(base)
		else
			PlayerData.close(player)
		end
	end
	joined[player], budget[player], lastSwing[player], padHint[player] = nil, nil, nil, nil
end

Shop.start({
	passChanged = function(session, pass)
		World.toast(session.player, `{pass.icon} {pass.name} 구매 완료! 고마워요!`)
		if pass.cubi then
			World.effect(session.player, "Premium", { key = pass.key })
			World.toastAll(`👑 {session.player.DisplayName}님의 섬에 전용 큐비 등장! {pass.icon} {pass.name}`)
		end
		World.changed(session)
	end,
	granted = function(session, product)
		World.toast(session.player, `{product.icon} {product.name} 지급 완료! 고마워요!`)
		if product.key == "ServerBoost" then
			World.boostUntil = math.max(World.boostUntil, World.now()) + (product.minutes or 0) * 60
			World.toastAll(`🎉 {session.player.DisplayName}님 덕분에 모두 {product.minutes}분 동안 수입 2배!`)
		end
		World.changed(session)
	end,
})
Leaderboards.start()

Players.PlayerAdded:Connect(onJoin)
Players.PlayerRemoving:Connect(onLeave)
for _, player in Players:GetPlayers() do
	task.spawn(onJoin, player)
end

-- ───────────── 반복 작업 ─────────────
local function every(seconds: number, name: string, f: (number) -> ())
	task.spawn(function()
		while true do
			local dt = task.wait(seconds)
			-- 한 번 오류가 나도 게임이 멈추지 않게 한다.
			local ok, err = pcall(function()
				f(dt)
			end)
			if not ok then
				warn(`[{name}] {err}`)
			end
		end
	end)
end

every(0.1, "훔치기", function(dt)
	Steal.step(dt)
	World.flush()
end)
every(0.2, "발판", function()
	stepPads()
	Zones.step()
end)
every(0.25, "열차", function()
	Train.step()
	Events.step()
	stepBots()
end)
every(1, "수입", function()
	for _, session in PlayerData.all() do
		if session.plot > 0 and not session.released then
			earn(session)
		end
	end
end)

-- 캐릭터가 사라진 채로 있으면 되살린다.
local missing: { [Player]: number } = setmetatable({}, { __mode = "k" }) :: any
every(1, "부활 확인", function()
	for player, session in PlayerData.all() do
		if session.plot > 0 then
			missing[player] = if World.alive(player) then 0 else (missing[player] or 0) + 1
			if missing[player] > RESPAWN + 5 then
				missing[player] = 0
				task.spawn(respawn, player)
			end
		end
	end
end)

every(AUTOSAVE, "저장", function()
	for player, session in PlayerData.all() do
		task.spawn(function()
			PlayerData.save(session)
		end)
		Leaderboards.submit("earned", player, session.data.earned)
		Leaderboards.submit("steals", player, session.data.stats.steal or 0)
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
