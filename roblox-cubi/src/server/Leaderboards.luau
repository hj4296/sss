--!strict
-- 서쪽 광장의 순위판 세 개

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")

local Format = require(game:GetService("ReplicatedStorage").Shared.Format)

local REFRESH = 90

type Board = { store: string, part: string, ascending: boolean, show: (number) -> string }

local BOARDS: { [string]: Board } = {
	earned = { store = "CubiEarned_v1", part = "EarnedBoard", ascending = false, show = function(value)
		return Format.short(value)
	end },
	rebirths = { store = "CubiRebirths_v1", part = "RebirthBoard", ascending = false, show = function(value)
		return `{value}번`
	end },
	steals = { store = "CubiSteals_v1", part = "StealBoard", ascending = false, show = function(value)
		return `{value}마리`
	end },
}

local Leaderboards = {}
local stores: { [string]: OrderedDataStore } = {}
local names: { [number]: string } = {}

local function nameOf(userId: number): string
	if not names[userId] then
		local ok, name = pcall(function()
			return Players:GetNameFromUserIdAsync(userId)
		end)
		if not ok then
			return "???"
		end
		names[userId] = name
	end
	return names[userId]
end

function Leaderboards.submit(key: string, player: Player, value: number)
	local store = stores[key]
	if not store or value <= 0 then
		return
	end
	task.spawn(function()
		local ok, err = pcall(function()
			store:SetAsync(tostring(player.UserId), math.floor(math.min(value, 9e15)))
		end)
		if not ok then
			warn(`[순위] 올리기 실패: {err}`)
		end
	end)
end

local function refresh(key: string, board: Board)
	local part = workspace.Map.Plaza:FindFirstChild(board.part)
	local gui = part and part:FindFirstChild("Gui")
	if not gui then
		return
	end
	local ok, page = pcall(function()
		return stores[key]:GetSortedAsync(board.ascending, 10):GetCurrentPage()
	end)
	if not ok then
		return
	end
	for row = 1, 10 do
		local label = gui:FindFirstChild(`Row{row}`) :: TextLabel?
		local entry = page[row]
		if label then
			label.Text = if entry
				then `{row}. {nameOf(tonumber(entry.key) or 0)}  -  {board.show(entry.value)}`
				else `{row}. -`
		end
	end
end

function Leaderboards.start()
	for key, board in BOARDS do
		local ok, store = pcall(function()
			return DataStoreService:GetOrderedDataStore(board.store)
		end)
		if ok then
			stores[key] = store
			task.spawn(function()
				while true do
					refresh(key, board)
					task.wait(REFRESH)
				end
			end)
		end
	end
end

return Leaderboards
