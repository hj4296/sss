--!strict
local Format = {}
local UNITS = { "", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc" }

-- 1234567 -> "1.23M"
function Format.short(value: number): string
	local v, unit = math.max(value, 0), 1
	while v >= 999.5 and unit < #UNITS do
		v /= 1000
		unit += 1
	end
	if unit == 1 then
		return tostring(math.floor(v))
	end
	local text = if v >= 100 then string.format("%.0f", v) elseif v >= 10 then string.format("%.1f", v) else string.format("%.2f", v)
	if string.find(text, "%.") then
		text = text:gsub("0+$", ""):gsub("%.$", "")
	end
	return text .. UNITS[unit]
end

function Format.clock(seconds: number): string
	local s = math.max(0, math.ceil(seconds))
	if s >= 3600 then
		return `{s // 3600}시간 {s // 60 % 60}분`
	elseif s >= 60 then
		return string.format("%d:%02d", s // 60, s % 60)
	end
	return `{s}초`
end

return Format
