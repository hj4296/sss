--!strict
--[[
	장애물 움직임 공식 (순수 계산)
	서버 시각만으로 위치가 정해져서 모든 플레이어가 같은 장면을 봅니다.
]]

local Motion = {}

local TAU = math.pi * 2

-- 0~1 사이를 부드럽게 왕복. 두 번째 값은 초당 변화량(발판 위 사람을 같이 움직이는 데 사용).
function Motion.slide(t: number, period: number, phase: number): (number, number)
	local angle = TAU * ((t / period + phase) % 1)
	return 0.5 * (1 - math.cos(angle)), 0.5 * math.sin(angle) * TAU / period
end

-- 깜빡이는 물체가 지금 켜져 있는지, 그리고 바뀌기까지 남은 시간.
function Motion.blink(t: number, on: number, off: number, phase: number): (boolean, number)
	local cycle = on + off
	local now = (t + phase * cycle) % cycle
	if now < on then
		return true, on - now
	end
	return false, cycle - now
end

function Motion.spin(t: number, degreesPerSecond: number): number
	return math.rad((t * degreesPerSecond) % 360)
end

return Motion
