--!strict
local Format = {}

-- 83.45 -> "1:23.4"
function Format.time(seconds: number): string
	local tenths = math.floor(math.max(seconds, 0) * 10)
	return string.format("%d:%02d.%d", tenths // 600, tenths // 10 % 60, tenths % 10)
end

-- 12345 -> "12,345"
function Format.number(value: number): string
	local text = tostring(math.floor(value))
	local result = text:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	return (result:gsub("^,", ""))
end

return Format
