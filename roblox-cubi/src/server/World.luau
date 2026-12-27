--!strict
--[[
	서버 모듈이 함께 쓰는 상태와 도우미
	섬 8개는 항상 주인이 있다: 플레이어가 없으면 로봇이 지키는 "로봇 섬"이 된다.
]]
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Format = require(ReplicatedStorage.Shared.Format)
local Layout = require(ReplicatedStorage.Shared.Layout)
local Monsters = require(ReplicatedStorage.Shared.Monsters)
local Rules = require(ReplicatedStorage.Shared.Rules)
local PlayerData = require(script.Parent.PlayerData)

export type Session = PlayerData.Session
export type Base = {
	plot: number,
	owner: Session?, -- nil이면 로봇 섬
	slots: { [string]: Rules.Slot },
	lockUntil: number,
	coolUntil: number,
	graceUntil: number,
	dirty: boolean,
}

local Remotes = ReplicatedStorage.Remotes
local World = {}
World.bases = {} :: { Base }
World.boostUntil = 0 -- "모두에게 2배!" 상품
World.eventMultiplier = 1
World.eventLuck = 1

for i = 1, Layout.Plots do
	World.bases[i] = { plot = i, owner = nil, slots = {}, lockUntil = 0, coolUntil = 0, graceUntil = 0, dirty = true }
end

function World.now(): number
	return workspace:GetServerTimeNow()
end

function World.random(): number
	return math.random()
end

function World.toast(player: Player, text: string, good: boolean?)
	Remotes.Toast:FireClient(player, text, good ~= false)
end

function World.toastAll(text: string, good: boolean?)
	for _, player in Players:GetPlayers() do
		World.toast(player, text, good)
	end
end

function World.effect(player: Player, name: string, info: any)
	Remotes.Effect:FireClient(player, name, info)
end

function World.alive(player: Player): (Model?, BasePart?, Humanoid?)
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if root and humanoid and humanoid.Health > 0 then
		return character, root, humanoid
	end
	return nil, nil, nil
end

function World.position(player: Player): Vector3?
	local _, root = World.alive(player)
	return if root then root.Position else nil
end

function World.moveTo(player: Player, x: number, y: number, z: number, look: Vector3?)
	local character = World.alive(player)
	if character then
		local at = Vector3.new(x, y, z)
		character:PivotTo(if look then CFrame.lookAt(at, at + look) else CFrame.new(at))
	end
end

function World.sendHome(session: Session)
	if session.plot > 0 then
		local x, z = Layout.toWorld(session.plot, Layout.BaseSpawn[1], Layout.BaseSpawn[2])
		local _, side = Layout.plot(session.plot)
		World.moveTo(session.player, x, 4.5, z, Vector3.new(0, 0, -side))
	end
end

function World.baseOf(session: Session): Base?
	return World.bases[session.plot]
end

-- 접속한 사람 중 아무나 한 명
function World.anySession(): Session?
	local list = {}
	for _, session in PlayerData.all() do
		if session.plot > 0 then
			table.insert(list, session)
		end
	end
	return if #list > 0 then list[math.random(#list)] else nil
end

-- 새내기 보호: 환생 전, 처음 10분
function World.isNewbie(base: Base): boolean
	local owner = base.owner
	return owner ~= nil and owner.data.rebirths == 0 and owner.data.playTime < Config.NewbieSeconds
end

function World.multiplier(): number
	return World.eventMultiplier * (if World.now() < World.boostUntil then 2 else 1)
end

-- ───────────── 화면 갱신 ─────────────
local function baseView(base: Base): any
	local slots = {}
	for key, slot in base.slots do
		slots[key] = { id = slot.id, mu = slot.mu, st = slot.st, hatch = slot.hatch, partner = slot.partner, busy = slot.busy }
	end
	local owner = base.owner
	local premium = {}
	for _, pass in Config.Passes do
		if pass.cubi and owner and owner.passes[pass.key] then
			premium[pass.key] = true
		end
	end
	return {
		premium = premium,
		owner = if owner then owner.player.UserId else 0,
		name = if owner then owner.player.DisplayName else "로봇",
		count = if owner then Rules.slotCount(owner.data, owner.passes) else Config.BotSlots,
		rebirths = if owner then owner.data.rebirths else 0,
		lock = base.lockUntil,
		cool = base.coolUntil,
		newbie = World.isNewbie(base),
		slots = slots,
	}
end

function World.sendBases(player: Player)
	for i, base in World.bases do
		Remotes.Base:FireClient(player, i, baseView(base))
	end
end

function World.flush()
	for i, base in World.bases do
		if base.dirty then
			base.dirty = false
			Remotes.Base:FireAllClients(i, baseView(base))
		end
	end
	for _, session in PlayerData.all() do
		if session.dirty and session.plot > 0 then
			session.dirty = false
			World.sendProfile(session)
			World.sendState(session)
		end
	end
end

function World.today(): number
	return math.floor((os.time() + 9 * 3600) / 86400) -- 한국 시간 자정 기준
end

-- 자주 바뀌는 정보 (1초마다)
function World.sendState(session: Session)
	local data, now = session.data, World.now()
	local pend = {}
	for key, slot in data.slots do
		pend[key] = math.floor(slot.pend)
	end
	Remotes.State:FireClient(session.player, {
		cash = math.floor(data.cash),
		rate = Rules.rate(data, session.passes, now) * World.multiplier(),
		base = Rules.rate(data, session.passes, now), -- 이벤트를 뺀 수입 (돈 묶음 계산용)
		pend = pend,
		boost = World.boostUntil,
	})
	local stats = session.player:FindFirstChild("leaderstats")
	if stats then
		(stats:FindFirstChild("돈") :: StringValue).Value = Format.short(data.cash);
		(stats:FindFirstChild("환생") :: IntValue).Value = data.rebirths;
		(stats:FindFirstChild("도둑질") :: IntValue).Value = data.stats.steal or 0
	end
end

-- 가끔 바뀌는 정보
function World.sendProfile(session: Session)
	local data = session.data
	Remotes.Profile:FireClient(session.player, {
		plot = session.plot,
		shards = data.shards,
		rebirths = data.rebirths,
		index = data.index,
		indexClaimed = data.indexClaimed,
		upgrades = data.upgrades,
		quests = data.quests,
		daily = Rules.dailyIndex(data, World.today()),
		streak = data.dailyStreak,
		passes = session.passes,
		starter = data.starter,
		gifts = #data.gifts,
		nests = data.nests,
		steals = data.stats.steal or 0,
	})
end

-- 섬 내용이 바뀌었을 때 부른다.
function World.changed(session: Session)
	session.dirty = true
	local base = World.baseOf(session)
	if base then
		base.dirty = true
	end
end

function World.monsterName(id: string, mu: number): string
	local prefix = Config.Mutations[mu].name
	return (if prefix ~= "" then prefix .. " " else "") .. Monsters.byId[id].name
end

return World
