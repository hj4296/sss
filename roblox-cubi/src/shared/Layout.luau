--!strict
--[[
	맵 배치 숫자. 맵 생성기, 서버, 클라이언트가 모두 이 파일을 본다.
	섬 안의 위치는 "섬 좌표"(lx = 좌우, lz = 대문에서 안쪽으로)로 계산한다.
]]
local Layout = {}

Layout.Plots = 8
Layout.Street = 22 -- 길 한가운데서 대문까지
Layout.PlotHalf = 24
Layout.PlotDepth = 62
Layout.TrackHalf = 131 -- 열차가 나오고 들어가는 터널 위치
Layout.FloorY = 0.5 -- 섬 바닥 윗면
Layout.PedestalY = 1.1 -- 큐비가 서는 받침 윗면
Layout.TrackY = 1.2
Layout.LockPad = { 0, 5.5 }
Layout.BaseSpawn = { 0, 10 }
Layout.Plaza = { -168, 0 }
Layout.Arena = { 170, 0 }
Layout.ArenaRadius = 27
Layout.Portals = { { -192, -22 }, { -196, 0 }, { -192, 22 } }
Layout.Zones = { { -420, 60, 900 }, { 0, 60, 900 }, { 420, 60, 900 } } -- 탐험 섬 출발점 (앞 = -Z)
Layout.Nests = { {}, {}, {} } :: { { number } } -- 아래에서 채운다: 둥지 위치
Layout.NestForward = { 176, 186, 196 }
Layout.NestHeight = { 14, 18, 24 }
-- 전용 큐비가 서는 곳 (섬 좌표): { 좌우, 안쪽으로, 받침 높이, 크기 배율 }
Layout.StageDepth = 38 -- 섬 뒤로 이어지는 "왕의 무대" 길이
Layout.Premium = {
	kitsune = { -14, 71, 2.5, 1.5 },
	mecha = { 14, 71, 2.5, 1.5 },
	aurora = { 0, 88, 7, 1.9 },
} :: { [string]: { number } }
for i, z in Layout.Zones do
	Layout.Nests[i] = { z[1], z[2] + Layout.NestHeight[i], z[3] - Layout.NestForward[i] }
end

function Layout.plot(i: number): (number, number) -- 대문 한가운데의 x, 길의 어느 쪽인지(1 / -1)
	return ((i - 1) % 4 - 1.5) * 60, if i <= 4 then 1 else -1
end

function Layout.toWorld(i: number, lx: number, lz: number): (number, number)
	local x, side = Layout.plot(i)
	return x + lx * side, side * (Layout.Street + lz)
end

function Layout.toLocal(i: number, x: number, z: number): (number, number)
	local px, side = Layout.plot(i)
	return (x - px) * side, z * side - Layout.Street
end

function Layout.inside(i: number, x: number, z: number, margin: number?): boolean
	local lx, lz = Layout.toLocal(i, x, z)
	local m = margin or 0
	return math.abs(lx) < Layout.PlotHalf + m and lz > -m and lz < Layout.PlotDepth + m
end

local COLUMNS = { -7.5, 7.5, -18, 18 }
function Layout.slot(k: number): (number, number)
	return COLUMNS[(k - 1) % 4 + 1], 14 + ((k - 1) // 4) * 10.5
end

-- 발판 위에 있는 칸 번호. 없으면 nil
function Layout.slotAt(lx: number, lz: number): number?
	for k = 1, 20 do
		local sx, sz = Layout.slot(k)
		if math.abs(lx - sx) < 3.8 and lz > sz - 6.6 and lz < sz + 3.6 then
			return k
		end
	end
	return nil
end

return Layout
