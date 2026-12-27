--!strict
--[[
	플레이어 데이터 불러오기/저장
	한 사람의 데이터를 두 서버가 동시에 쓰지 못하도록 "잠금"을 함께 저장한다.
	저장소를 쓸 수 없으면(게시 전 스튜디오 등) 이번 접속 동안만 메모리에 둔다.
]]

local DataStoreService = game:GetService("DataStoreService")
local RunService = game:GetService("RunService")

local Rules = require(game:GetService("ReplicatedStorage").Shared.Rules)

local STORE_NAME = "CubiPlayers_v1"
local LOCK_TIMEOUT = 150
local LOAD_ATTEMPTS = 6
local JOB = if game.JobId ~= "" then game.JobId else "studio"

export type Session = {
	player: Player,
	data: Rules.Data,
	persistent: boolean, -- false면 저장되지 않는 임시 접속
	released: boolean,
	plot: number, -- 배정된 섬 번호
	dirty: boolean, -- 도감·강화처럼 가끔 바뀌는 정보를 다시 보내야 하는지
	passes: { [string]: boolean },
}

local PlayerData = {}
local sessions: { [Player]: Session } = {}

local storeReady, store = pcall(function()
	return DataStoreService:GetDataStore(STORE_NAME)
end)

local function keyOf(player: Player): string
	return `player_{player.UserId}`
end

function PlayerData.get(player: Player): Session?
	return sessions[player]
end

function PlayerData.all(): { [Player]: Session }
	return sessions
end

function PlayerData.load(player: Player): Session
	local saved: any = nil
	local loaded = false
	if storeReady then
		for attempt = 1, LOAD_ATTEMPTS do
			local locked = false
			local ok, result = pcall(function()
				return store:UpdateAsync(keyOf(player), function(old: any): any
					local record = old or {}
					local lock = record.lock
					-- 다른 서버가 아직 저장 중이면 기다리고, 마지막 시도에서는 넘겨받는다.
					locked = lock ~= nil and lock.job ~= JOB and os.time() - lock.time < LOCK_TIMEOUT and attempt < LOAD_ATTEMPTS
					if locked then
						return nil
					end
					record.lock = { job = JOB, time = os.time() }
					return record
				end)
			end)
			if ok and not locked then
				saved = result and result.data
				loaded = true
				break
			elseif not ok then
				warn(`[저장] {player.Name} 불러오기 실패({attempt}): {result}`)
				if RunService:IsStudio() then
					break
				end
			end
			if not player.Parent then
				break
			end
			task.wait(if locked then 5 else 2)
		end
	end
	local session: Session = {
		player = player,
		data = Rules.reconcile(saved),
		persistent = loaded,
		released = false,
		plot = 0,
		dirty = true,
		passes = {},
	}
	sessions[player] = session
	return session
end

-- release = true 이면 잠금을 풀고 이 서버에서의 사용을 끝낸다.
function PlayerData.save(session: Session, release: boolean?): boolean
	if release then
		session.released = true
	end
	if not session.persistent then
		return false
	end
	local lost = false
	local ok, err = pcall(function()
		store:UpdateAsync(keyOf(session.player), function(old: any): any
			local lock = old and old.lock
			lost = lock ~= nil and lock.job ~= JOB
			if lost or (session.released and not release) then
				return nil
			end
			return {
				data = session.data,
				lock = if release then nil else { job = JOB, time = os.time() },
			}
		end)
	end)
	if not ok then
		warn(`[저장] {session.player.Name} 저장 실패: {err}`)
		return false
	end
	if lost then
		-- 다른 서버가 이 데이터를 넘겨받았다. 덮어쓰지 않고 여기서는 멈춘다.
		session.persistent = false
		session.player:Kick("다른 서버에서 접속해서 연결을 종료했어요. 다시 들어와 주세요!")
		return false
	end
	return not session.released or release == true
end

function PlayerData.close(player: Player)
	local session = sessions[player]
	if session and not session.released then
		-- 저장이 한 번 실패해도 몇 번 더 시도한다.
		for attempt = 1, 3 do
			if PlayerData.save(session, true) or not session.persistent then
				break
			end
			task.wait(attempt)
		end
	end
	sessions[player] = nil
end

return PlayerData
