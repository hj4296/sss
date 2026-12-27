--!strict
-- 알 열차: 접속한 사람들 수준에 맞는 알을 실어 나른다. 안에 누가 있는지 항상 보여 준다.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Layout = require(ReplicatedStorage.Shared.Layout)
local Rules = require(ReplicatedStorage.Shared.Rules)
local World = require(script.Parent.World)

export type Egg = { n: number, id: string, mu: number, born: number }

local Remotes = ReplicatedStorage.Remotes
local Train = {}
local eggs: { [number]: Egg } = {}
local count, last = 0, 0
local LIFE = Layout.TrackHalf * 2 / Config.TrainSpeed

function Train.x(egg: Egg, now: number): number
	return -Layout.TrackHalf + Config.TrainSpeed * (now - egg.born)
end

function Train.send(player: Player)
	for _, egg in eggs do
		Remotes.Egg:FireClient(player, "add", egg)
	end
end

function Train.step()
	local now = World.now()
	for n, egg in eggs do
		if now - egg.born > LIFE then
			eggs[n] = nil -- 클라이언트도 스스로 치운다.
		end
	end
	if now - last < Config.EggInterval then
		return
	end
	last = now
	local session = World.anySession()
	if not session then
		return
	end
	local data = session.data
	local tier = Rules.tier(data, session.passes, now)
	count += 1
	local egg = {
		n = count,
		id = Rules.rollSpecies(tier, Rules.maxSpecies(data), World.random),
		mu = Rules.rollMutation(World.eventLuck, World.random),
		born = now,
	}
	eggs[count] = egg
	Remotes.Egg:FireAllClients("add", egg)
end

function Train.buy(session: World.Session, n: any)
	local egg = if type(n) == "number" then eggs[n] else nil
	local player = session.player
	if not egg then
		World.toast(player, "앗, 다른 사람이 먼저 샀어요!", false)
		return
	end
	local now = World.now()
	local position = World.position(player)
	if not position or math.abs(position.X - Train.x(egg, now)) > 16 or math.abs(position.Z) > 16 then
		World.toast(player, "알에 더 가까이 가세요!", false)
		return
	end
	local ok, message = Rules.buyEgg(session.data, session.passes, egg.id, egg.mu, now)
	if not ok then
		World.toast(player, message, false)
		return
	end
	eggs[egg.n] = nil
	Remotes.Egg:FireAllClients("gone", { n = egg.n, by = player.UserId })
	World.changed(session)
	World.effect(player, "Bought", { id = egg.id, mu = egg.mu })
end

return Train
