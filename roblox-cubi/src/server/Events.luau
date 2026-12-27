--!strict
-- 7분마다 돌아가며 열리는 이벤트: 유성우, 황금 시간, 보스
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Layout = require(ReplicatedStorage.Shared.Layout)
local Monsters = require(ReplicatedStorage.Shared.Monsters)
local Rules = require(ReplicatedStorage.Shared.Rules)
local PlayerData = require(script.Parent.PlayerData)
local World = require(script.Parent.World)

local Remotes = ReplicatedStorage.Remotes
local Events = {}
local current: any = nil
local turn = 0
local nextAt = 0
local damage: { [Player]: number } = {}
local slamAt = 0

local function broadcast(player: Player?)
	local info = if current then { key = current.key, ends = current.ends, hp = current.hp, max = current.max } else { nextAt = nextAt }
	if player then
		Remotes.Event:FireClient(player, info)
	else
		Remotes.Event:FireAllClients(info)
	end
end
Events.send = broadcast

local function finish(win: boolean)
	local ended = current
	current = nil
	World.eventLuck, World.eventMultiplier = 1, 1
	nextAt = World.now() + Config.EventGap
	broadcast()
	if ended.key ~= "boss" then
		return
	elseif not win then
		World.toastAll("👹 보스가 도망갔어요... 다음에는 꼭 잡아요!", false)
		return
	end
	for player, hits in damage do
		local session = PlayerData.get(player)
		if session and hits >= 5 then
			local tier = Rules.tier(session.data, session.passes, World.now())
			local id = Monsters.list[math.min(tier + 1, Rules.maxSpecies(session.data))].id
			local mu = math.max(2, Rules.rollMutation(8, World.random))
			Rules.gift(session.data, id, mu)
			session.data.shards += 8
			World.changed(session)
			World.toast(player, `👑 보스 격파! {World.monsterName(id, mu)} 알 + 별조각 8개!`)
		end
	end
	World.toastAll("🎊 모두 힘을 합쳐 보스를 물리쳤어요!")
end

function Events.begin(key: string)
	for _, info in Config.Events do
		if info.key == key then
			current = { key = key, ends = World.now() + info.time }
			if key == "meteor" then
				World.eventLuck = 6
			elseif key == "gold" then
				World.eventMultiplier = 2
			else
				local players = 0
				for _ in PlayerData.all() do
					players += 1
				end
				damage = {}
				current.max = 45 + 35 * math.max(1, players)
				current.hp = current.max
				slamAt = World.now() + 6
			end
			World.toastAll(`{info.icon} {info.name}! {info.desc}`)
			broadcast()
		end
	end
end

-- 보스 근처에서 망치질. 맞았으면 true
function Events.hitBoss(session: World.Session, position: Vector3): boolean
	if not current or current.key ~= "boss" then
		return false
	end
	local dx, dz = position.X - Layout.Arena[1], position.Z - Layout.Arena[2]
	if dx * dx + dz * dz > 19 ^ 2 then
		return false
	end
	current.hp -= 1
	damage[session.player] = (damage[session.player] or 0) + 1
	Rules.count(session.data, "boss")
	session.dirty = true
	if current.hp <= 0 then
		finish(true)
	else
		broadcast()
	end
	return true
end

function Events.leave(player: Player)
	damage[player] = nil
end

local function slam()
	for player in PlayerData.all() do
		local position = World.position(player)
		if position then
			local offset = Vector3.new(position.X - Layout.Arena[1], 0, position.Z - Layout.Arena[2])
			-- 뛰어 있으면(높이 5 이상) 충격파를 피한다.
			if offset.Magnitude < 24 and position.Y < 5 then
				World.effect(player, "Knock", { direction = offset })
			end
		end
	end
end

function Events.step()
	local now = World.now()
	if nextAt == 0 then
		nextAt = now + 150 -- 서버가 열리고 첫 이벤트는 조금 빨리
		broadcast()
	end
	if current then
		if now >= current.ends then
			finish(false)
		elseif current.key == "boss" and now >= slamAt then
			slamAt = now + 7
			Remotes.Effect:FireAllClients("Slam", { at = now + 1.2 })
			task.delay(1.2, slam)
		end
	elseif now >= nextAt then
		turn = turn % #Config.Events + 1
		Events.begin(Config.Events[turn].key)
	end
end

return Events
