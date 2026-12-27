--[[
	가짜 로블록스 환경
	CubiTrain.rbxl 을 읽어서 객체 트리를 만들고, 게임 스크립트를 가상 시간 위에서 실행한다.
	속성 읽기/쓰기는 Lune의 실제 로블록스 속성 정보로 검사하므로 이름이나 형식이 틀리면 오류가 난다.
]]
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local roblox = require("@lune/roblox")

local Mock = { errors = {}, warnings = {}, log = {}, now = 1_800_000_000 }

-- ───────────── 가상 시간 스케줄러 ─────────────
local START = Mock.now
local queue = {}
local function resume(thread, ...)
	local ok, err = coroutine.resume(thread, ...)
	if not ok then
		table.insert(Mock.errors, `{err}\n{debug.traceback(thread)}`)
	end
end
local function spawn(f, ...)
	local thread = if type(f) == "thread" then f else coroutine.create(f)
	resume(thread, ...)
	return thread
end
local function schedule(delay, f, ...)
	table.insert(queue, { at = Mock.now + delay, f = f, args = table.pack(...) })
end
local task = {
	spawn = spawn,
	defer = function(f, ...)
		schedule(0, f, ...)
	end,
	delay = schedule,
	wait = function(delay)
		local thread, from = coroutine.running(), Mock.now
		schedule(math.max(delay or 0, 1 / 60), thread)
		coroutine.yield()
		return Mock.now - from
	end,
}

-- ───────────── 신호 ─────────────
local Signal = {}
Signal.__index = Signal
function Signal.new()
	return setmetatable({ list = {} }, Signal)
end
function Signal:Connect(f)
	local c = { f = f, Connected = true }
	function c.Disconnect()
		c.Connected = false
		local i = table.find(self.list, c)
		if i then
			table.remove(self.list, i)
		end
	end
	table.insert(self.list, c)
	for _, args in self.pending or {} do
		spawn(f, table.unpack(args, 1, args.n))
	end
	self.pending = nil
	return c
end
function Signal:Once(f)
	local c
	c = self:Connect(function(...)
		c.Disconnect()
		f(...)
	end)
	return c
end
function Signal:Fire(...)
	for _, c in table.clone(self.list) do
		spawn(c.f, ...)
	end
end

-- ───────────── 객체 ─────────────
local Obj = {}
local methods = {}
local REFS = { Attachment0 = true, Attachment1 = true, RespawnLocation = true, Character = true, CurrentCamera = true, LocalPlayer = true, Part0 = true, Part1 = true, PrimaryPart = true }
local SIGNALS = {
	Touched = true, Activated = true, Died = true, CharacterAdded = true, PlayerAdded = true, PlayerRemoving = true, DescendantAdded = true,
	OnServerEvent = true, OnClientEvent = true, Heartbeat = true, PreSimulation = true, PostSimulation = true, Equipped = true, Unequipped = true,
	PromptGamePassPurchaseFinished = true, ChildAdded = true, Triggered = true, PromptButtonHoldBegan = true,
}
local SERVICE_PROPS = { ProcessReceipt = true }

local function signal(self, name)
	local s = self.signals[name]
	if not s then
		s = Signal.new()
		self.signals[name] = s
	end
	return s
end
local function findChild(self, name)
	for _, c in self.children do
		if c.Name == name then
			return c
		end
	end
	return nil
end
local function setParent(self, parent)
	local d = rawget(self, "d")
	if d.parent then
		local list = rawget(d.parent, "d").children
		table.remove(list, table.find(list, self))
	end
	d.parent = parent
	if parent then
		table.insert(rawget(parent, "d").children, self)
		local added = rawget(parent, "d").signals.ChildAdded
		if added then
			added:Fire(self)
		end
		local p = parent
		while p do
			local s = rawget(p, "d").signals.DescendantAdded
			if s then
				s:Fire(self)
			end
			p = rawget(p, "d").parent
		end
	end
end
Obj.__index = function(self, key)
	local d = rawget(self, "d")
	if key == "Parent" then
		return d.parent
	elseif key == "ClassName" then
		return d.class
	elseif methods[key] then
		return methods[key]
	elseif d.extra[key] ~= nil then
		return d.extra[key]
	elseif SIGNALS[key] then
		return signal(d, key)
	elseif REFS[key] then
		return d.refs[key]
	end
	if key == "Position" and d.isPart then
		return d.inst.CFrame.Position -- Lune 속성 정보에 없는 별칭
	end
	if d.inst then
		local ok, value = pcall(function()
			return d.inst[key]
		end)
		if ok and value ~= nil and typeof(value) ~= "Instance" then
			return value
		end
	end
	local child = findChild(d, key)
	if child then
		return child
	end
	error(`{key} is not a valid member of {d.class} "{d.name or (d.inst and d.inst.Name)}"`, 2)
end
Obj.__newindex = function(self, key, value)
	local d = rawget(self, "d")
	if key == "Parent" then
		setParent(self, value)
	elseif REFS[key] then
		d.refs[key] = value
	elseif SERVICE_PROPS[key] or d.extra[key] ~= nil then
		local old = d.extra[key]
		d.extra[key] = value
		if key == "Health" and d.class == "Humanoid" and old > 0 and value <= 0 then
			signal(d, "Died"):Fire()
		end
	else
		d.inst[key] = value
	end
end
Obj.__tostring = function(self)
	return self.Name
end

-- 껍데기를 만든 뒤에 바뀌었을 수 있는 속성
local PART = { "Name", "Size", "CFrame", "Color", "Reflectance", "Transparency", "Anchored", "Massless" }
local SYNC = { Part = PART, WedgePart = PART, Weld = { "Name", "C0" }, other = { "Name" } }

local function new(class, inst)
	local self = setmetatable({}, Obj)
	rawset(self, "d", { class = class, inst = inst or roblox.Instance.new(class), children = {}, signals = {}, refs = {}, extra = {} })
	local extra = rawget(self, "d").extra
	-- 저장되지 않는 실행 중 전용 속성
	if self:IsA("BasePart") then
		rawget(self, "d").isPart = true
		extra.AssemblyLinearVelocity = roblox.Vector3.new()
	elseif class == "Humanoid" then
		extra.Health, extra.RigType, extra.HipHeight = 100, roblox.Enum.HumanoidRigType.R15, 2
	elseif class == "Camera" then
		extra.ViewportSize = roblox.Vector2.new(1280, 720)
	end
	return self
end
local function wrap(inst)
	local self = new(inst.ClassName, inst)
	for _, c in inst:GetChildren() do
		setParent(wrap(c), self)
	end
	return self
end

function methods:IsA(class)
	return rawget(self, "d").inst:IsA(class)
end
function methods:GetChildren()
	return table.clone(rawget(self, "d").children)
end
function methods:GetDescendants()
	local out = {}
	local function walk(o)
		for _, c in rawget(o, "d").children do
			table.insert(out, c)
			walk(c)
		end
	end
	walk(self)
	return out
end
function methods:FindFirstChild(name)
	return findChild(rawget(self, "d"), name)
end
function methods:WaitForChild(name, timeout)
	local from = Mock.now
	while true do
		local c = self:FindFirstChild(name)
		if c or Mock.now - from > (timeout or 200) then
			return c
		end
		task.wait(0.05)
	end
end
function methods:FindFirstChildOfClass(class)
	for _, c in rawget(self, "d").children do
		if c.ClassName == class then
			return c
		end
	end
	return nil
end
function methods:FindFirstAncestorOfClass(class)
	local p = self.Parent
	while p and p.ClassName ~= class do
		p = p.Parent
	end
	return p
end
function methods:Destroy()
	for _, c in self:GetChildren() do
		c:Destroy()
	end
	setParent(self, nil)
end
function methods:ClearAllChildren()
	for _, c in self:GetChildren() do
		c:Destroy()
	end
end
-- 진짜 로블록스처럼, 복제한 무리 안을 가리키는 연결(Part0 등)은 복제본으로 바꿔 준다.
function methods:Clone()
	local map = {}
	local copy = self:CloneTree(map)
	for original, cloned in map do
		for key, target in rawget(original, "d").refs do
			rawget(cloned, "d").refs[key] = map[target] or target
		end
	end
	return copy
end
function methods:CloneTree(map)
	local d = rawget(self, "d")
	-- 자식은 따로 복사하므로 속성만 있는 껍데기를 복사한다.
	if not d.shell then
		d.shell = d.inst:Clone()
		d.shell:ClearAllChildren()
	end
	local shell = d.shell:Clone()
	for _, key in SYNC[d.class] or SYNC.other do
		shell[key] = d.inst[key]
	end
	local copy = new(d.class, shell)
	for _, c in d.children do
		setParent(c:CloneTree(map), copy)
	end
	map[self] = copy
	return copy
end
function methods:GetAttribute(name)
	return rawget(self, "d").inst:GetAttribute(name)
end
function methods:GetPropertyChangedSignal(name)
	return signal(rawget(self, "d"), "Changed_" .. name)
end
function methods:PivotTo(cf)
	self.HumanoidRootPart.CFrame = cf
end
function methods:ChangeState() end
function methods:Play()
	Mock.log[self.Name] = (Mock.log[self.Name] or 0) + 1
end
function methods:Emit() end

-- ───────────── 게임 ─────────────
function Mock.boot(stores, configure)
	Mock.errors, Mock.warnings, Mock.log = {}, {}, {}
	queue = {}
	local place = roblox.deserializePlace(fs.readFile("CubiTrain.rbxl"))
	local game = wrap(place)
	local gd = rawget(game, "d")
	gd.extra.JobId = "server-" .. Mock.now
	local closers = {}
	gd.extra.BindToClose = function(_, f)
		table.insert(closers, f)
	end

	local function service(name, class)
		local s = game:FindFirstChildOfClass(name)
		if not s then
			s = new(class or "Folder")
			s.Name = name
			rawget(s, "d").class = name
			setParent(s, game)
		end
		return s
	end
	gd.extra.GetService = function(_, name)
		return service(name)
	end
	local workspace = service("Workspace")
	local Players, Tags = service("Players"), service("CollectionService")
	local function extend(s, list)
		for k, v in list do
			rawget(s, "d").extra[k] = v
		end
	end

	extend(Tags, {
		GetTagged = function(_, tag)
			local out = {}
			for _, o in game:GetDescendants() do
				if rawget(o, "d").inst:HasTag(tag) then
					table.insert(out, o)
				end
			end
			return out
		end,
		GetInstanceAddedSignal = Signal.new,
		GetInstanceRemovedSignal = Signal.new,
	})
	extend(service("PhysicsService"), { RegisterCollisionGroup = function() end, CollisionGroupSetCollidable = function() end })
	extend(service("RunService"), { IsStudio = function()
		return false
	end })
	extend(service("UserInputService"), { TouchEnabled = false })
	extend(service("TweenService"), { Create = function(_, object, info, goal)
		return { Play = function()
			schedule(info.time, function()
				for k, v in goal do
					object[k] = v
				end
			end)
		end }
	end })
	extend(service("MarketplaceService"), {
		UserOwnsGamePassAsync = function(_, _, id)
			task.wait(0.3) -- 진짜처럼 답이 늦게 온다.
			return Mock.ownedPasses[id] == true
		end,
		PromptProductPurchase = function(_, _, id)
			table.insert(Mock.prompts, id)
		end,
		PromptGamePassPurchase = function(_, _, id)
			table.insert(Mock.prompts, id)
		end,
	})
	Mock.ownedPasses, Mock.prompts = {}, {}

	-- 저장소: 넣을 때 깊은 복사를 해서 진짜처럼 분리한다.
	local function copy(v)
		if type(v) ~= "table" then
			assert(type(v) ~= "userdata", "DataStore에 저장할 수 없는 값")
			return v
		end
		local t = {}
		for k, x in v do
			t[k] = copy(x)
		end
		return t
	end
	Mock.storeFails = false
	local function open(name)
		stores[name] = stores[name] or {}
		local data = stores[name]
		return {
			UpdateAsync = function(_, key, f)
				task.wait(0.1)
				if Mock.storeFails then
					error("DataStore 오류(테스트)")
				end
				local value = f(copy(data[key]))
				if value ~= nil then
					data[key] = copy(value)
				end
				return copy(data[key])
			end,
			SetAsync = function(_, key, value)
				assert(value == math.floor(value), "순위 저장소는 정수만 가능")
				data[key] = value
			end,
			GetSortedAsync = function(_, ascending, size)
				local list = {}
				for k, v in data do
					table.insert(list, { key = k, value = v })
				end
				table.sort(list, function(a, b)
					return if ascending then a.value < b.value else a.value > b.value
				end)
				return { GetCurrentPage = function()
					return table.move(list, 1, math.min(size, #list), 1, {})
				end }
			end,
		}
	end
	extend(service("DataStoreService"), {
		GetDataStore = function(_, n)
			return open(n)
		end,
		GetOrderedDataStore = function(_, n)
			return open(n)
		end,
	})

	-- 플레이어
	local function list()
		local out = {}
		for _, p in Players:GetChildren() do
			if p.ClassName == "Player" then
				table.insert(out, p)
			end
		end
		return out
	end
	extend(Players, {
		GetPlayers = list,
		GetPlayerByUserId = function(_, id)
			for _, p in list() do
				if p.UserId == id then
					return p
				end
			end
			return nil
		end,
		GetPlayerFromCharacter = function(_, model)
			for _, p in list() do
				if p.Character == model then
					return p
				end
			end
			return nil
		end,
		GetNameFromUserIdAsync = function(_, id)
			return "Player" .. id
		end,
	})
	local camera = new("Camera")
	setParent(camera, workspace)
	workspace.CurrentCamera = camera

	local partCache = {}
	extend(workspace, {
		GetServerTimeNow = function()
			return Mock.now
		end,
		GetPartBoundsInBox = function(_, box, size, params)
			local out = {}
			for _, root in params.FilterDescendantsInstances do
				-- 파트 목록을 기억해 두고, 멀리 있는 파트는 먼저 걸러낸다.
				if not partCache[root] then
					partCache[root] = {}
					for _, p in root:GetDescendants() do
						if p:IsA("BasePart") then
							table.insert(partCache[root], { part = p, at = p.Position, reach = p.Size.Magnitude / 2 + 60 })
						end
					end
				end
				for _, item in partCache[root] do
					local p = item.part
					if (item.at - box.Position).Magnitude < item.reach and p.CanQuery then
						-- 분리축 검사 (면 방향 6개)
						local rel = p.CFrame:ToObjectSpace(box)
						local x, y, z, a, b, c, d, e, f, g, h, i = rel:GetComponents()
						local P, S = p.Size / 2, size / 2
						local hit = math.abs(x) <= P.X + math.abs(a) * S.X + math.abs(b) * S.Y + math.abs(c) * S.Z
							and math.abs(y) <= P.Y + math.abs(d) * S.X + math.abs(e) * S.Y + math.abs(f) * S.Z
							and math.abs(z) <= P.Z + math.abs(g) * S.X + math.abs(h) * S.Y + math.abs(i) * S.Z
						if hit then
							local inv = rel:Inverse()
							hit = math.abs(inv.X) <= S.X + math.abs(a) * P.X + math.abs(d) * P.Y + math.abs(g) * P.Z
								and math.abs(inv.Y) <= S.Y + math.abs(b) * P.X + math.abs(e) * P.Y + math.abs(h) * P.Z
								and math.abs(inv.Z) <= S.Z + math.abs(c) * P.X + math.abs(f) * P.Y + math.abs(i) * P.Z
						end
						if hit then
							table.insert(out, p)
						end
					end
				end
			end
			return out
		end,
	})

	-- 원격 신호. 먼저 보낸 신호는 연결될 때까지 쌓아 둔다.
	for _, remote in service("ReplicatedStorage").Remotes:GetChildren() do
		extend(remote, {
			FireClient = function(_, player, ...)
				if player == Players.LocalPlayer then
					local s = signal(rawget(remote, "d"), "OnClientEvent")
					if #s.list == 0 then
						s.pending = s.pending or {}
						table.insert(s.pending, table.pack(...))
					else
						s:Fire(...)
					end
				end
			end,
			FireAllClients = function(_, ...)
				if Players.LocalPlayer then
					remote:FireClient(Players.LocalPlayer, ...)
				end
			end,
			FireServer = function(_, ...)
				signal(rawget(remote, "d"), "OnServerEvent"):Fire(Players.LocalPlayer, ...)
			end,
		})
	end

	-- ───────────── 스크립트 실행 ─────────────
	local modules = {}
	function Mock.module(object)
		return modules[object]
	end
	local env = {}
	for _, name in { "math", "string", "table", "coroutine", "bit32", "utf8", "buffer" } do
		env[name] = getfenv()[name]
	end
	for k, v in { assert = assert, error = error, pcall = pcall, xpcall = xpcall, type = type, tostring = tostring, tonumber = tonumber, ipairs = ipairs, pairs = pairs, next = next, select = select, unpack = unpack, setmetatable = setmetatable, getmetatable = getmetatable, rawget = rawget, rawset = rawset, print = print } do
		env[k] = v
	end
	for _, name in { "Vector3", "Vector2", "CFrame", "Color3", "UDim2", "UDim", "Enum", "ColorSequence", "ColorSequenceKeypoint", "NumberSequence", "NumberSequenceKeypoint", "NumberRange" } do
		env[name] = (roblox :: any)[name]
	end
	env.Vector3 = setmetatable({ new = roblox.Vector3.new, zero = roblox.Vector3.new(), one = roblox.Vector3.new(1, 1, 1) }, {})
	env.typeof = typeof
	env.warn = function(...)
		table.insert(Mock.warnings, table.concat({ ... }, " "))
	end
	env.task = task
	env.os = { clock = function()
		return Mock.now - START
	end, time = function()
		return math.floor(Mock.now)
	end }
	env.game, env.workspace = game, workspace
	env.Instance = { new = function(class)
		return new(class)
	end }
	env.TweenInfo = { new = function(time)
		return { time = time or 1 }
	end }
	env.OverlapParams = { new = function()
		return {}
	end }
	local function run(object)
		local e = table.clone(env)
		e.script = object
		e.require = function(module)
			if modules[module] == nil then
				modules[module] = run(module)
			end
			return modules[module]
		end
		return luau.load(object.Source, { debugName = object.Name, environment = e })()
	end
	local shared = service("ReplicatedStorage").Shared
	modules[shared.Config] = run(shared.Config)
	if configure then
		configure(modules[shared.Config])
	end
	Mock.config = modules[shared.Config]

	local starterGui = service("StarterGui")
	function Mock.join(userId, isLocal)
		local player = new("Player")
		player.Name = "Player" .. userId
		extend(player, { UserId = userId, DisplayName = "친구" .. userId })
		local gui, backpack = new("Folder"), nil
		gui.Name = "PlayerGui"
		setParent(gui, player)
		local first = true
		extend(player, {
			Kick = function(_, message)
				Mock.kicked = message
				Mock.leave(player)
			end,
			LoadCharacterAsync = function()
				if player.Character then
					player.Character:Destroy()
				end
				if backpack then
					backpack:Destroy()
				end
				backpack = new("Backpack")
				setParent(backpack, player)
				if first then
					first = false
					for _, g in starterGui:GetChildren() do
						setParent(g:Clone(), gui)
					end
				end
				local model, root, humanoid = new("Model"), new("Part"), new("Humanoid")
				model.Name, root.Name, humanoid.Name = player.Name, "HumanoidRootPart", "Humanoid"
				root.Size = roblox.Vector3.new(2, 2, 1)
				root.CFrame = workspace.Map.Spawn.CFrame * roblox.CFrame.new(0, 3.3, 0)
				setParent(root, model)
				setParent(humanoid, model)
				setParent(model, workspace)
				player.Character = model
				signal(rawget(player, "d"), "CharacterAdded"):Fire(model)
			end,
		})
		setParent(player, Players)
		if isLocal then
			Players.LocalPlayer = player
		end
		signal(rawget(Players, "d"), "PlayerAdded"):Fire(player)
		if isLocal then
			spawn(function()
				run(service("StarterPlayer").StarterPlayerScripts.Client.Main)
			end)
		end
		return player
	end
	function Mock.leave(player)
		setParent(player, nil)
		signal(rawget(Players, "d"), "PlayerRemoving"):Fire(player)
	end
	function Mock.step(seconds)
		local stop = Mock.now + seconds
		local run_ = rawget(service("RunService"), "d")
		while Mock.now < stop do
			Mock.now += 1 / 30
			local due = {}
			for i = #queue, 1, -1 do
				if queue[i].at <= Mock.now then
					table.insert(due, 1, table.remove(queue, i))
				end
			end
			table.sort(due, function(a, b)
				return a.at < b.at
			end)
			for _, item in due do
				spawn(item.f, table.unpack(item.args, 1, item.args.n))
			end
			for _, name in { "PreSimulation", "PostSimulation", "Heartbeat" } do
				signal(run_, name):Fire(1 / 30)
			end
		end
	end
	function Mock.shutdown()
		for _, f in closers do
			spawn(f)
		end
		Mock.step(5)
	end
	-- 다른 플레이어가 보낸 요청
	function Mock.send(player, ...)
		signal(rawget(service("ReplicatedStorage").Remotes.Action, "d"), "OnServerEvent"):Fire(player, ...)
	end
	function Mock.fire(object, name, ...)
		signal(rawget(object, "d"), name):Fire(...)
	end
	function Mock.touch(part, player)
		signal(rawget(part, "d"), "Touched"):Fire(player.Character.HumanoidRootPart)
	end
	function Mock.click(button)
		signal(rawget(button, "d"), "Activated"):Fire()
	end
	spawn(function()
		run(service("ServerScriptService").Server.Main)
	end)
	return game, workspace
end
Mock.roblox = roblox
Mock.task = task

return Mock
