--!strict
-- 숫자를 보기 좋게 바꿔주는 도구
local Fmt = {}

local UNITS = { "", "K", "M", "B", "T", "Qa", "Qi", "Sx" }

local function trim(n: number): string
	local s = if n >= 100 then string.format("%d", math.floor(n)) elseif n >= 10 then string.format("%.1f", math.floor(n * 10) / 10) else string.format("%.2f", math.floor(n * 100) / 100)
	if string.find(s, "%.") then
		s = string.gsub(string.gsub(s, "0+$", ""), "%.$", "")
	end
	return s
end

function Fmt.comma(n: number): string
	local s = string.format("%d", math.floor(n))
	local out = string.gsub(string.reverse(s), "(%d%d%d)", "%1,")
	out = string.reverse(out)
	return (string.gsub(out, "^,", ""))
end

-- 1234 -> 1.23K
function Fmt.short(n: number): string
	if n < 1000 then
		return trim(n)
	end
	local i = 1
	while n >= 1000 and i < #UNITS do
		n /= 1000
		i += 1
	end
	return trim(n) .. UNITS[i]
end

function Fmt.money(n: number): string
	return "$" .. Fmt.short(n)
end

-- 깊이: 1km 까지는 m, 그 뒤로는 km
function Fmt.depth(m: number): string
	if m < 10000 then
		return Fmt.comma(m) .. "m"
	elseif m < 100000 then
		return string.format("%.1fkm", math.floor(m / 100) / 10)
	end
	return Fmt.comma(m / 1000) .. "km"
end

function Fmt.luck(l: number): string
	if l < 10 then
		return string.format("x%.1f", l)
	elseif l < 10000 then
		return "x" .. Fmt.comma(l)
	end
	return "x" .. Fmt.short(l)
end

-- 확률 표시: 1000/1
function Fmt.odds(n: number): string
	return Fmt.comma(n) .. "/1"
end

return Fmt
