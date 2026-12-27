--!strict
-- 서쪽 광장의 문으로 가는 탐험 섬 3곳. 끝까지 가면 둥지에서 좋은 알을 얻는다.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Format = require(ReplicatedStorage.Shared.Format)
local Layout = require(ReplicatedStorage.Shared.Layout)
local Monsters = require(ReplicatedStorage.Shared.Monsters)
local Rules = require(ReplicatedStorage.Shared.Rules)
local PlayerData = require(script.Parent.PlayerData)
local Steal = require(script.Parent.Steal)
local World = require(script.Parent.World)

local Zones = {}
local lastNote: { [Player]: number } = {}
local entered: { [Player]: number } = {}
local MIN_TIME = 6 -- 이보다 빨리 둥지에 닿으면 정상적인 플레이가 아니다.

local function note(player: Player, text: string)
	if World.now() - (lastNote[player] or 0) > 3 then
		lastNote[player] = World.now()
		World.toast(player, text, false)
	end
end

local function claimNest(session: World.Session, i: number)
	local data, now = session.data, World.now()
	local left = (data.nests[tostring(i)] or 0) - now
	if left > 0 then
		note(session.player, `둥지가 비었어요. {Format.clock(left)} 뒤에 다시 채워져요!`)
		return
	end
	if now - (entered[session.player] or now) < MIN_TIME then
		return
	end
	data.nests[tostring(i)] = now + Config.NestCooldown
	local tier = Rules.tier(data, session.passes, now)
	local id = Monsters.list[math.min(tier + i, Rules.maxSpecies(data))].id
	local mu = Rules.rollMutation(4, World.random)
	Rules.gift(data, id, mu)
	Rules.count(data, "nest")
	World.changed(session)
	World.toast(session.player, `🪺 둥지 알 발견! {World.monsterName(id, mu)}가 들어 있어요!`)
	World.effect(session.player, "Nest", { zone = i })
end

function Zones.leave(player: Player)
	lastNote[player], entered[player] = nil, nil
end

-- 0.2초마다
function Zones.step()
	for player, session in PlayerData.all() do
		local at = World.position(player)
		if not at then
			continue
		end
		if at.Z < 400 then
			for i, portal in Layout.Portals do
				if (at.X - portal[1]) ^ 2 + (at.Z - portal[2]) ^ 2 < 16 and at.Y < 14 then
					local zone, start = Config.Zones[i], Layout.Zones[i]
					if session.data.rebirths < zone.rebirths then
						note(player, `{zone.name}은 환생 {zone.rebirths}번부터 갈 수 있어요!`)
					elseif Steal.isCarrying(player) then
						note(player, "큐비를 들고는 들어갈 수 없어요!")
					else
						entered[player] = World.now()
						World.moveTo(player, start[1], start[2] + 4, start[3] + 3, Vector3.new(0, 0, -1))
						World.effect(player, "Zone", { zone = i })
					end
					break
				end
			end
		else
			for i, nest in Layout.Nests do
				local dx, dy, dz = at.X - nest[1], at.Y - nest[2], at.Z - nest[3]
				if math.abs(dx) < 13 and dy > 0 and dy < 14 then
					if dx * dx + dz * dz < 49 then
						claimNest(session, i)
					elseif math.abs(dx) < 3 and math.abs(dz + 9.5) < 2.6 then
						World.effect(player, "Zone", { zone = 0 })
						World.sendHome(session)
					end
				end
			end
		end
	end
end

return Zones
