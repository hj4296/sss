--!strict
-- 훔치기: 집기, 들고 뛰기, 내 섬에 내려놓기, 망치에 맞아 놓치기, 로봇 경비
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Format = require(ReplicatedStorage.Shared.Format)
local Layout = require(ReplicatedStorage.Shared.Layout)
local Rules = require(ReplicatedStorage.Shared.Rules)
local PlayerData = require(script.Parent.PlayerData)
local World = require(script.Parent.World)

type Session = World.Session
type Carry = { base: World.Base, key: string, slot: Rules.Slot, since: number, from: Vector3 }
type Guard = { x: number, z: number, thief: Player, stun: number }

local Remotes = ReplicatedStorage.Remotes
local Steal = {}
local carrying: { [Player]: Carry } = {}
local holds: { [Player]: { plot: number, key: string, at: number } } = {}
local guards: { [number]: Guard } = {}

function Steal.isCarrying(player: Player): boolean
	return carrying[player] ~= nil
end

function Steal.applySpeed(session: Session)
	local _, _, humanoid = World.alive(session.player)
	if humanoid then
		local speed = Config.WalkSpeed * (1 + Rules.upgradeValue(session.data, "speed"))
		humanoid.WalkSpeed = speed * (if carrying[session.player] then Config.CarryRate else 1)
	end
end

local function showCarry(player: Player, slot: Rules.Slot?)
	Remotes.Carry:FireAllClients(player.UserId, if slot then { id = slot.id, mu = slot.mu, st = slot.st } else nil)
end

function Steal.sendCarries(player: Player)
	for thief, carry in carrying do
		Remotes.Carry:FireClient(player, thief.UserId, { id = carry.slot.id, mu = carry.slot.mu, st = carry.slot.st })
	end
end

local function slotPosition(base: World.Base, key: string): Vector3
	local lx, lz = Layout.slot(tonumber(key) or 1)
	local x, z = Layout.toWorld(base.plot, lx, lz)
	return Vector3.new(x, 3, z)
end

-- 훔칠 수 없는 이유. 가능하면 nil
local function blocked(session: Session, base: World.Base, key: string): string?
	local now = World.now()
	local slot = base.slots[key]
	local leaving = base.owner ~= nil and base.owner.released -- 나가면서 저장 중이면 복사될 수 있다.
	if base.owner == session or leaving or not slot or slot.busy or slot.hatch > now then
		return "지금은 훔칠 수 없어요."
	elseif slot.partner then
		return "짝꿍 큐비는 훔칠 수 없어요!"
	elseif now < base.lockUntil then
		return "잠겨 있는 섬이에요! 문이 열릴 때까지 기다려요."
	elseif World.isNewbie(base) then
		return "새내기 보호 중인 섬이에요."
	elseif now < base.graceUntil then
		return "방금 털린 섬이라 잠깐 보호받고 있어요."
	elseif carrying[session.player] then
		return "이미 한 마리 들고 있어요!"
	elseif not Rules.freeSlot(session.data, session.passes) then
		return "내 섬에 빈자리가 없어요!"
	end
	local position = World.position(session.player)
	if not position or ((position - slotPosition(base, key)) * Vector3.new(1, 0, 1)).Magnitude > 13 then
		return "너무 멀어요."
	end
	return nil
end

local function parse(argument: any): (World.Base?, string)
	if type(argument) ~= "table" or type(argument.plot) ~= "number" or type(argument.key) ~= "string" then
		return nil, ""
	end
	return World.bases[argument.plot], argument.key
end

function Steal.hold(session: Session, argument: any)
	local base, key = parse(argument)
	if base then
		holds[session.player] = { plot = base.plot, key = key, at = World.now() }
	end
end

function Steal.take(session: Session, argument: any)
	local player = session.player
	local base, key = parse(argument)
	if not base then
		return
	end
	local reason = blocked(session, base, key)
	if reason then
		World.toast(player, reason, false)
		return
	end
	-- 버튼을 끝까지 누르고 있었는지 서버에서도 확인한다.
	local hold = holds[player]
	local need = Config.StealHold * (1 - Rules.upgradeValue(session.data, "steal")) * 0.8
	if not hold or hold.plot ~= base.plot or hold.key ~= key or World.now() - hold.at < need then
		return
	end
	holds[player] = nil
	local slot = base.slots[key]
	slot.busy = true
	base.dirty = true
	carrying[player] = { base = base, key = key, slot = slot, since = World.now(), from = slotPosition(base, key) }
	showCarry(player, slot)
	Steal.applySpeed(session)
	World.toast(player, `{World.monsterName(slot.id, slot.mu)} 획득! 내 섬까지 뛰어요!`)
	local owner = base.owner
	if owner then
		owner.dirty = true
		World.toast(owner.player, `🚨 {player.DisplayName}님이 {World.monsterName(slot.id, slot.mu)}를 훔쳐 가요! 망치로 막아요!`, false)
		World.effect(owner.player, "Alarm", { thief = player.UserId })
	else
		local x, z = Layout.toWorld(base.plot, 0, 52)
		guards[base.plot] = { x = x, z = z, thief = player, stun = World.now() + 0.8 }
	end
end

function Steal.drop(player: Player, reason: string?)
	local carry = carrying[player]
	if not carry then
		return
	end
	carrying[player] = nil
	carry.slot.busy = nil
	carry.base.dirty = true
	if carry.base.owner then
		carry.base.owner.dirty = true
	end
	showCarry(player, nil)
	local session = PlayerData.get(player)
	if session then
		Steal.applySpeed(session)
		if reason then
			World.toast(player, reason, false)
		end
	end
end

-- 이 섬에서 가져가던 것을 모두 되돌린다. (주인이 나가거나 문을 잠갔을 때)
function Steal.dropFrom(base: World.Base, reason: string)
	for player, carry in table.clone(carrying) do
		if carry.base == base then
			Steal.drop(player, reason)
		end
	end
end

local function deliver(session: Session, carry: Carry)
	local player, slot = session.player, carry.slot
	local now = World.now()
	if carry.base.slots[carry.key] ~= slot or not Rules.freeSlot(session.data, session.passes) then
		Steal.drop(player, "놓을 자리가 없어서 놓쳤어요!")
		return
	end
	carrying[player] = nil
	carry.base.slots[carry.key] = nil
	carry.base.dirty = true
	carry.base.graceUntil = if carry.base.owner then now + Config.VictimGrace else 0
	local bonus = Rules.stealBonus(session.data, session.passes, now)
	local key = Rules.place(session.data, session.passes, slot.id, slot.mu, slot.st, now)
	if key then
		session.data.slots[key].egg = nil
		Rules.discover(session.data, session.data.slots[key])
	end
	Rules.addEarnings(session.data, bonus)
	Rules.count(session.data, "steal")
	showCarry(player, nil)
	Steal.applySpeed(session)
	World.changed(session)
	World.toast(player, `🎉 훔치기 성공! 보너스 +{Format.short(bonus)}`)
	World.effect(player, "Stolen", { id = slot.id, mu = slot.mu })
	task.spawn(PlayerData.save, session)
	local owner = carry.base.owner
	if owner then
		owner.dirty = true
		World.toast(owner.player, `😭 {player.DisplayName}님이 {World.monsterName(slot.id, slot.mu)}를 가져갔어요. 잠깐 동안은 보호받아요.`, false)
		task.spawn(PlayerData.save, owner)
	end
end

-- 망치로 때리기. 맞은 게 있으면 true
function Steal.hammer(session: Session, position: Vector3, look: Vector3): boolean
	local best: Player?, near = nil, Config.HammerRange
	for other in PlayerData.all() do
		if other ~= session.player then
			local at = World.position(other)
			if at then
				local offset = at - position
				local inFront = offset.Magnitude < 4 or offset.Unit:Dot(look) > 0.1
				-- 도둑이나 내 섬에 들어온 사람만 맞는다. (괴롭힘 방지)
				local valid = carrying[other] ~= nil or Layout.inside(session.plot, at.X, at.Z)
				if valid and inFront and offset.Magnitude < near then
					best, near = other, offset.Magnitude
				end
			end
		end
	end
	if best then
		local at = World.position(best) :: Vector3
		if carrying[best] then
			Steal.drop(best, `💥 {session.player.DisplayName}님의 망치에 맞아 놓쳤어요!`)
			World.toast(session.player, "💥 도둑을 막았어요!")
		end
		World.effect(best, "Knock", { direction = (at - position) * Vector3.new(1, 0, 1) })
		return true
	end
	for _, guard in guards do
		if (Vector3.new(guard.x, position.Y, guard.z) - position).Magnitude < Config.HammerRange then
			guard.stun = World.now() + 2.5
			return true
		end
	end
	return false
end

function Steal.leave(player: Player)
	Steal.drop(player)
	holds[player] = nil
end

-- 0.1초마다
function Steal.step(dt: number)
	local now = World.now()
	for player, carry in table.clone(carrying) do
		local session = PlayerData.get(player)
		local position = World.position(player)
		if not session or not position then
			Steal.drop(player)
		elseif now - carry.since > Config.StealTimeout then
			Steal.drop(player, "시간이 너무 오래 걸려서 도망갔어요!")
		else
			local _, lz = Layout.toLocal(session.plot, position.X, position.Z)
			if lz > 1.5 and Layout.inside(session.plot, position.X, position.Z) then
				-- 순간이동으로 배달하는 해킹 막기: 최소한 걸릴 시간이 지나야 한다.
				local distance = ((position - carry.from) * Vector3.new(1, 0, 1)).Magnitude
				if now - carry.since >= distance / (Config.WalkSpeed * 1.7) then
					deliver(session, carry)
				else
					Steal.drop(player, "너무 빨라요! 큐비가 놀라서 돌아갔어요.")
				end
			end
		end
	end
	for plot, guard in guards do
		local carry = carrying[guard.thief]
		local position = World.position(guard.thief)
		local hx, hz = Layout.toWorld(plot, 0, 20)
		local far = math.sqrt((guard.x - hx) ^ 2 + (guard.z - hz) ^ 2) > Config.HomeLimit
		if not carry or carry.base.plot ~= plot or not position or far then
			guards[plot] = nil
			Remotes.Guard:FireAllClients(plot, nil)
		else
			local dx, dz = position.X - guard.x, position.Z - guard.z
			local distance = math.sqrt(dx * dx + dz * dz)
			if now >= guard.stun and distance > 0.1 then
				local move = math.min(distance, Config.BotGuardSpeed * dt)
				guard.x += dx / distance * move
				guard.z += dz / distance * move
			end
			Remotes.Guard:FireAllClients(plot, { x = guard.x, z = guard.z, stun = now < guard.stun })
			if distance < 4.2 and now >= guard.stun then
				Steal.drop(guard.thief, "🤖 로봇 경비에게 잡혔어요!")
				World.effect(guard.thief, "Knock", { direction = Vector3.new(dx, 0, dz) })
			end
		end
	end
end

return Steal
