-- 개발용: Lune 에 없는 로블록스 기능 흉내
local Shim = {}
local R = {}
R.__index = R
function Shim.new(seed)
	return setmetatable({ s = (math.floor(seed or 1) * 7919 + 12345) % 2147483647 }, R)
end
function R:NextNumber(a, b)
	self.s = (self.s * 48271 + 11) % 2147483647
	local u = self.s / 2147483647
	return if a then a + (b - a) * u else u
end
function R:NextInteger(a, b)
	return math.floor(self:NextNumber(a, b + 1 - 1e-9))
end
return Shim
