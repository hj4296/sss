-- 움직임 검사 + 미리보기용 프레임 저장
local fs, serde, roblox, luau, process = require("@lune/fs"), require("@lune/serde"), require("@lune/roblox"), require("@lune/luau"), require("@lune/process")
local Shim = require("./shim")
local function load(path)
	return luau.load(fs.readFile(path), { debugName = path, injectGlobals = true, environment = { Vector3 = roblox.Vector3, CFrame = roblox.CFrame, Random = Shim } })()
end
local Rig, Brain = load("src/shared/PetRig.luau"), load("src/shared/PetBrain.luau")
local pets = serde.decode("json", fs.readFile("out/pets2.json"))
local V3, CF = roblox.Vector3.new, roblox.CFrame.new
local secs, fps = tonumber(process.args[1] or "8"), 20
local pick = process.args[2]
local A = { -62, -48, 62, 48 }
local list, brains = {}, {}
local n = 0
for i, p in pets do
	if pick and not string.find(pick, p.name, 1, true) then continue end
	n += 1
	local gs = {}
	for _, g in p.groups do
		table.insert(gs, { name = g.n, pivot = V3(g.p[1], g.p[2], g.p[3]), parent = g.o + 1 })
	end
	local rig = Rig.new(gs, p.kind, p.hi[2], i)
	local r = math.clamp(math.max(p.hi[1], p.hi[3] - p.lo[3]) * 0.5, 2, 12)
	local x, z = -50 + ((n - 1) % 4) * 33, if n <= 4 then -28 else 20
	local b = Brain.new(A, r, rig.reach, x, z, i * 13)
	b.rest = 0.2 * n
	table.insert(list, { p = p, rig = rig, b = b, frames = {} })
	table.insert(brains, b)
end
local sub = 3
local worst = {}
for f = 1, secs * fps do
	for _ = 1, sub do
		for _, o in list do
			local dt = 1 / fps / sub
			o.b:update(dt, brains)
			local out = o.rig:update(dt, o.b.v, o.b.w)
			local root = CF(o.b.x, 0, o.b.z) * roblox.CFrame.Angles(0, o.b.yaw, 0)
			o.root = root
			for li, leg in o.rig.legs do
				if o.rig.kind == "hover" then break end
				local w = root * out[leg.f]
				local a = w:PointToWorldSpace(leg.A)
				local key = "w" .. li
				local low = a.Y - leg.A.Y
				worst[o.p.name] = worst[o.p.name] or { slide = 0, sink = 0, n = 0 }
				local W = worst[o.p.name]
				W.sink = math.min(W.sink, low)
				if o[key] and low < 0.0015 * o.rig.reach and o[key].low < 0.0015 * o.rig.reach then
					local d = (a - o[key].a).Magnitude / dt
					W.slide += d
					W.n += 1
				end
				o[key] = { a = a, low = low }
			end
			for gi, c in out do
				assert(c.X == c.X and math.abs(c.X) < 200, "숫자 오류 " .. o.p.name)
			end
		end
	end
	for _, o in list do
		local fr = {}
		for gi = 1, #o.rig.out do
			local c = o.root * o.rig.out[gi]
			for _, v in { c:GetComponents() } do
				table.insert(fr, math.round(v * 1000) / 1000)
			end
		end
		table.insert(o.frames, fr)
	end
end
for name, W in worst do
	print(name, "발 미끄러짐 평균(스터드/초)", string.format("%.3f", W.slide / math.max(1, W.n)), "땅 파고듦", string.format("%.3f", W.sink))
end
local out = {}
for _, o in list do
	table.insert(out, { name = o.p.name, frames = o.frames })
end
fs.writeFile("out/anim.json", serde.encode("json", { fps = fps, area = A, pets = out }))
