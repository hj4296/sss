-- Lune 에서 로블록스 ModuleScript 를 그대로 불러오기 위한 작은 로더 (개발용)
local roblox = require("@lune/roblox")
local luau = require("@lune/luau")

local Loader = {}

local GLOBALS = {
	"Axes", "BrickColor", "CFrame", "Color3", "ColorSequence", "ColorSequenceKeypoint", "Faces", "Font", "NumberRange",
	"NumberSequence", "NumberSequenceKeypoint", "PhysicalProperties", "Ray", "Rect", "Region3", "UDim", "UDim2",
	"Vector2", "Vector3", "Enum", "Instance",
}

function Loader.new(extra)
	local self = { cache = {}, env = {} }
	for _, name in GLOBALS do
		self.env[name] = roblox[name]
	end
	for k, v in extra or {} do
		self.env[k] = v
	end
	function self.run(inst)
		local env = table.clone(self.env)
		env.script = inst
		env.require = self.require
		local fn = luau.load(inst.Source, { debugName = inst:GetFullName(), environment = env, injectGlobals = true })
		return fn()
	end
	function self.require(inst)
		local key = inst:GetFullName()
		if self.cache[key] == nil then
			self.cache[key] = { self.run(inst) }
		end
		return self.cache[key][1]
	end
	return self
end

return Loader
