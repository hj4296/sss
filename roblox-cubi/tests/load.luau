-- src/shared 모듈을 스튜디오 밖에서 불러온다.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local cache = {}
local parent = setmetatable({}, { __index = function(_, name)
	return name
end })
local function load(name)
	if not cache[name] then
		local env = { script = { Parent = parent }, require = function(target)
			return load(target)
		end }
		cache[name] = luau.load(fs.readFile(`src/shared/{name}.luau`), { debugName = name, environment = env, injectGlobals = true })()
	end
	return cache[name]
end
return load
