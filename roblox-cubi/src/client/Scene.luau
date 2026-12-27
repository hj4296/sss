--!strict
--[[
	세상에 보이는 것: 섬마다 있는 큐비와 알, 알 열차, 들고 가는 큐비, 로봇 경비, 보스, 잠금 문
	가까운 큐비만 자세한 모델로, 먼 큐비는 간단한 모델로 보여 줘서 휴대폰에서도 가볍게 한다.
]]
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Format = require(ReplicatedStorage.Shared.Format)
local Layout = require(ReplicatedStorage.Shared.Layout)
local Monsters = require(ReplicatedStorage.Shared.Monsters)
local Rules = require(ReplicatedStorage.Shared.Rules)
local Fx = require(script.Parent.Fx)
local Models = require(script.Parent.Models)

export type SlotView = { id: string, mu: number, st: number, hatch: number, partner: boolean?, busy: boolean? }
export type BaseView = {
	owner: number, name: string, count: number, rebirths: number,
	lock: number, cool: number, newbie: boolean, slots: { [string]: SlotView }, premium: { [string]: boolean },
}
type Giant = { pass: Config.Pass, frame: CFrame, anchor: BasePart, detail: string, body: Models.Body? }
type View = {
	plot: number, key: string, slot: SlotView, sign: string, frame: CFrame, phase: number,
	anchor: BasePart, prompt: ProximityPrompt, board: BillboardGui, title: TextLabel, info: TextLabel, extra: TextLabel,
	detail: string, body: Models.Body?,
}
type Egg = { n: number, id: string, mu: number, born: number, anchor: BasePart, bodies: { { body: Models.Body, offset: CFrame } } }

-- 휴대폰에서는 자세한 모델을 덜 보여 준다.
local TOUCH = game:GetService("UserInputService").TouchEnabled
local FULL_COUNT, FULL_RANGE, LITE_RANGE = if TOUCH then 7 else 12, 75, 260
local GIANT_COUNT, GIANT_RANGE = if TOUCH then 1 else 3, 130

local player = Players.LocalPlayer
local Action = ReplicatedStorage.Remotes.Action
local Scene = {
	bases = {} :: { [number]: BaseView },
	myPlot = 0,
	pend = {} :: { [string]: number },
	holdTime = Config.StealHold,
	onManage = nil :: ((string) -> ())?,
}
local folder: Folder
local views: { [number]: { [string]: View } } = {}
local giants: { [number]: { [string]: Giant } } = {}
local eggs: { [number]: Egg } = {}
local carried: { [number]: Models.Body } = {}
local guards: { [number]: { body: Models.Body, target: Vector3, at: Vector3 } } = {}
local boss: Models.Body? = nil
local bossJump = 0
local plots: { [number]: any } = {}

local function now(): number
	return workspace:GetServerTimeNow()
end

-- ───────────── 이름표 ─────────────
local function label(parent: Instance, y: number, h: number, color: Color3): TextLabel
	local text = Instance.new("TextLabel")
	text.BackgroundTransparency = 1
	text.Position, text.Size = UDim2.fromScale(0, y), UDim2.fromScale(1, h)
	text.Font = Enum.Font.GothamBlack
	text.TextScaled = true
	text.TextColor3 = color
	text.Text = ""
	local stroke = Instance.new("UIStroke")
	stroke.Thickness = 2
	stroke.Color = Color3.fromRGB(30, 26, 60)
	stroke.Parent = text
	text.Parent = parent
	return text
end

local function billboard(anchor: BasePart, height: number, range: number): BillboardGui
	local board = Instance.new("BillboardGui")
	board.Size = UDim2.fromScale(9, 3.6)
	board.StudsOffsetWorldSpace = Vector3.new(0, height, 0)
	board.MaxDistance = range
	board.LightInfluence = 0
	board.Parent = anchor
	return board
end

local function point(cf: CFrame): BasePart
	local part = Instance.new("Part")
	part.Name = "Anchor"
	part.Anchored, part.CanCollide, part.CanTouch, part.CanQuery = true, false, false, false
	part.Transparency = 1
	part.Size = Vector3.new(1, 1, 1)
	part.CFrame = cf
	part.Parent = folder
	return part
end

local function prompt(anchor: BasePart, range: number): ProximityPrompt
	local p = Instance.new("ProximityPrompt")
	p.RequiresLineOfSight = false
	p.MaxActivationDistance = range
	p.Parent = anchor
	return p
end

local function starText(st: number): string
	return if st > 1 then " " .. string.rep("⭐", st - 1) else ""
end

local function fullName(id: string, mu: number): string
	local prefix = Config.Mutations[mu].name
	return (if prefix ~= "" then prefix .. " " else "") .. Monsters.byId[id].name
end
Scene.fullName = fullName

-- ───────────── 섬 위의 큐비 ─────────────
local function signature(slot: SlotView): string
	return `{slot.id}|{slot.mu}|{slot.st}|{slot.hatch > now()}|{slot.busy == true}`
end

local function clearBody(view: View)
	if view.body then
		view.body.model:Destroy()
		view.body = nil
	end
	view.detail = "none"
end

local function removeView(plot: number, key: string)
	local view = views[plot][key]
	if view then
		clearBody(view)
		view.anchor:Destroy()
		views[plot][key] = nil
	end
end

local function updateLabels(view: View)
	local slot = view.slot
	local mine = view.plot == Scene.myPlot
	local base = Scene.bases[view.plot]
	local time = now()
	local egg = slot.hatch > time
	view.title.Text = (if slot.partner then "💖 " else "") .. fullName(slot.id, slot.mu) .. starText(slot.st)
	view.title.TextColor3 = if slot.mu > 1 then Models.mutationColor(slot.mu) else Color3.new(1, 1, 1)
	if egg then
		view.info.Text = `🥚 {Format.clock(slot.hatch - time)}`
		view.extra.Text = ""
	else
		view.info.Text = `💵 {Format.short(Rules.income(slot))}/초`
		local pend = if mine then Scene.pend[view.key] or 0 else 0
		view.extra.Text = if pend >= 1 then `+{Format.short(pend)} 모였어요` else ""
	end
	view.prompt.ObjectText = fullName(slot.id, slot.mu)
	if mine then
		view.prompt.ActionText = "관리하기"
		view.prompt.HoldDuration = 0
		view.prompt.Enabled = not egg and not slot.busy
	else
		view.prompt.ActionText = "훔치기 (꾹)"
		view.prompt.HoldDuration = Scene.holdTime
		view.prompt.Enabled = not egg and not slot.busy and not slot.partner and time >= base.lock and not base.newbie
	end
	view.board.Enabled = not slot.busy
end

local function createView(plot: number, key: string, slot: SlotView): View
	local lx, lz = Layout.slot(tonumber(key) or 1)
	local x, z = Layout.toWorld(plot, lx, lz)
	local _, side = Layout.plot(plot)
	local frame = CFrame.new(x, Layout.PedestalY, z) * CFrame.Angles(0, if side > 0 then 0 else math.pi, 0)
	local anchor = point(frame * CFrame.new(0, 2, 0))
	local tall = Models.height(slot.id) * Models.scale(slot.id, slot.st)
	local board = billboard(anchor, tall + 1.2, 62)
	local view: View = {
		plot = plot, key = key, slot = slot, sign = signature(slot), frame = frame, phase = (tonumber(key) or 1) * 1.7,
		anchor = anchor, prompt = prompt(anchor, 9), board = board,
		title = label(board, 0, 0.36, Color3.new(1, 1, 1)),
		info = label(board, 0.36, 0.32, Color3.fromRGB(140, 250, 160)),
		extra = label(board, 0.68, 0.3, Color3.fromRGB(255, 226, 110)),
		detail = "none", body = nil,
	}
	view.prompt.PromptButtonHoldBegan:Connect(function()
		if view.plot ~= Scene.myPlot then
			Action:FireServer("hold", { plot = view.plot, key = view.key })
		end
	end)
	view.prompt.Triggered:Connect(function()
		if view.plot == Scene.myPlot then
			if Scene.onManage then
				Scene.onManage(view.key)
			end
		else
			Action:FireServer("steal", { plot = view.plot, key = view.key })
		end
	end)
	return view
end

-- ───────────── 왕의 무대의 전용 큐비 ─────────────
local function clearGiant(giant: Giant)
	if giant.body then
		giant.body.model:Destroy()
		giant.body = nil
	end
	giant.detail = "none"
end

local function giantFrame(plot: number, cubi: string): CFrame
	local place = Layout.Premium[cubi]
	local x, z = Layout.toWorld(plot, place[1], place[2])
	local _, side = Layout.plot(plot)
	return CFrame.new(x, place[3], z) * CFrame.Angles(0, if side > 0 then 0 else math.pi, 0)
end

local function setGiants(plot: number, owned: { [string]: boolean })
	local list = giants[plot] or {}
	giants[plot] = list
	for _, pass in Config.Passes do
		local cubi = pass.cubi
		local giant = list[pass.key]
		if cubi and owned[pass.key] and not giant then
			local frame = giantFrame(plot, cubi)
			local tall = Models.height(cubi) * Layout.Premium[cubi][4]
			local anchor = point(frame * CFrame.new(0, tall * 0.5, 0))
			local board = billboard(anchor, tall * 0.5 + 3, 170)
			board.Size = UDim2.fromScale(22, 6)
			label(board, 0, 0.6, Color3.fromRGB(255, 232, 130)).Text = `{pass.icon} {pass.name}`
			label(board, 0.6, 0.4, Color3.fromRGB(140, 250, 160)).Text = `섬 수입 +{math.floor((pass.bonus or 0) * 100 + 0.5)}%`
			list[pass.key] = { pass = pass, frame = frame, anchor = anchor, detail = "none", body = nil }
		elseif giant and not owned[pass.key] then
			clearGiant(giant)
			giant.anchor:Destroy();
			(list :: any)[pass.key] = nil
		end
	end
end

function Scene.giantPosition(key: string): Vector3?
	local giant = giants[Scene.myPlot] and giants[Scene.myPlot][key]
	return if giant then giant.frame.Position else nil
end

local function refreshGiants(eye: Vector3)
	local list = {}
	for _, group in giants do
		for _, giant in group do
			table.insert(list, { giant = giant, distance = (giant.frame.Position - eye).Magnitude })
		end
	end
	table.sort(list, function(a, b)
		return a.distance < b.distance
	end)
	for i, item in list do
		local giant = item.giant
		local want = if item.distance > 420 then "none" elseif i <= GIANT_COUNT and item.distance < GIANT_RANGE then "full" else "lite"
		if want ~= giant.detail then
			clearGiant(giant)
			giant.detail = want
			local cubi = giant.pass.cubi
			if want ~= "none" and cubi then
				local body = Models.make(cubi, want, 1, Layout.Premium[cubi][4])
				body.root.CFrame = giant.frame
				body.model.Parent = folder
				giant.body = body
				return -- 커서 한 번에 하나씩만 만든다.
			end
		end
	end
end

function Scene.setBase(plot: number, base: BaseView)
	Scene.bases[plot] = base
	setGiants(plot, base.premium)
	views[plot] = views[plot] or {}
	for key in table.clone(views[plot]) do
		if not base.slots[key] then
			removeView(plot, key)
		end
	end
	for key, slot in base.slots do
		local view = views[plot][key]
		if view and (view.slot.id ~= slot.id or view.slot.st ~= slot.st) then
			removeView(plot, key)
			view = nil :: any
		end
		if not view then
			view = createView(plot, key, slot)
			views[plot][key] = view
		end
		view.slot = slot
		local sign = signature(slot)
		if sign ~= view.sign then
			view.sign = sign
			clearBody(view)
		end
		updateLabels(view)
	end
end

-- 보이는 자세함을 정한다. 한 번에 몇 개씩만 새로 만들어서 버벅이지 않게 한다.
local function refreshBodies(eye: Vector3)
	local list = {}
	for _, group in views do
		for _, view in group do
			table.insert(list, { view = view, distance = (view.frame.Position - eye).Magnitude })
		end
	end
	table.sort(list, function(a, b)
		return a.distance < b.distance
	end)
	local budget = 5
	for i, item in list do
		local view = item.view
		local sign = signature(view.slot)
		if sign ~= view.sign then -- 방금 부화했다
			view.sign = sign
			clearBody(view)
			Fx.burst(view.frame.Position + Vector3.new(0, 3, 0), Models.rarityColor(view.slot.id), 24)
		end
		local egg = view.slot.hatch > now()
		local want = if view.slot.busy or item.distance > LITE_RANGE
			then "none"
			elseif egg then "egg"
			elseif i <= FULL_COUNT and item.distance < FULL_RANGE then "full"
			else "lite"
		if want ~= view.detail and (budget > 0 or want == "none") then
			clearBody(view)
			view.detail = want
			if want ~= "none" then
				budget -= 1
				local slot = view.slot
				local body = if want == "egg"
					then Models.egg(slot.id, slot.mu, 0.9 + Monsters.byId[slot.id].rarity * 0.08)
					else Models.make(slot.id, want, slot.mu, Models.scale(slot.id, slot.st))
				body.root.CFrame = view.frame
				body.model.Parent = folder
				view.body = body
			end
		end
		if item.distance < 80 then
			updateLabels(view)
		end
	end
end

-- ───────────── 알 열차 ─────────────
local function removeEgg(n: number)
	local egg = eggs[n]
	if egg then
		for _, item in egg.bodies do
			item.body.model:Destroy()
		end
		egg.anchor:Destroy()
		eggs[n] = nil
	end
end

function Scene.addEgg(info: { n: number, id: string, mu: number, born: number })
	local rarity = Monsters.byId[info.id].rarity
	local anchor = point(CFrame.new(-Layout.TrackHalf, 5, 0))
	local size = 0.8 + rarity * 0.07
	local bodies = {
		{ body = Models.make("wagon", "full", 1, 1), offset = CFrame.new(0, 0.9, 0) },
		{ body = Models.egg(info.id, info.mu, size), offset = CFrame.new(-1, 3.5, 0) },
		-- 알 옆에 작은 견본이 타고 있어서 누가 나오는지 바로 보인다.
		{ body = Models.make(info.id, "lite", info.mu, math.min(0.42, 2.9 / Models.height(info.id))), offset = CFrame.new(2.1, 3.5, 0) },
	}
	for _, item in bodies do
		item.body.model.Parent = folder
	end
	local board = billboard(anchor, 5 + rarity * 0.3, 70)
	label(board, 0, 0.34, if info.mu > 1 then Models.mutationColor(info.mu) else Color3.new(1, 1, 1)).Text = fullName(info.id, info.mu)
	label(board, 0.34, 0.3, Models.rarityColor(info.id):Lerp(Color3.new(1, 1, 1), if rarity == 7 then 0.6 else 0.15)).Text =
		`{Config.Rarities[rarity].name} · {Format.short(Rules.income({ id = info.id, mu = info.mu, st = 1 }))}/초`
	label(board, 0.64, 0.36, Color3.fromRGB(140, 250, 160)).Text = `💵 {Format.short(Rules.price(info.id))}`
	local buy = prompt(anchor, 13)
	buy.ActionText = `사기 {Format.short(Rules.price(info.id))}`
	buy.ObjectText = fullName(info.id, info.mu) .. " 알"
	buy.Triggered:Connect(function()
		Action:FireServer("buy", info.n)
	end)
	eggs[info.n] = { n = info.n, id = info.id, mu = info.mu, born = info.born, anchor = anchor, bodies = bodies }
end
Scene.removeEgg = removeEgg

local function updateEggs(time: number)
	for n, egg in eggs do
		local x = -Layout.TrackHalf + Config.TrainSpeed * (time - egg.born)
		if x > Layout.TrackHalf then
			removeEgg(n)
		else
			local wobble = math.sin(time * 6 + n) * 0.02
			local base = CFrame.new(x, 0, 0) * CFrame.Angles(0, 0, wobble)
			egg.anchor.CFrame = CFrame.new(x, 4, 0)
			for _, item in egg.bodies do
				item.body.root.CFrame = base * item.offset
			end
		end
	end
end

-- ───────────── 들고 가는 큐비, 경비, 보스 ─────────────
function Scene.setCarry(userId: number, slot: SlotView?)
	local old = carried[userId]
	if old then
		old.model:Destroy()
		carried[userId] = nil
	end
	if slot then
		local body = Models.make(slot.id, "lite", slot.mu, math.min(0.62, 4.6 / Models.height(slot.id)))
		body.model.Parent = folder
		carried[userId] = body
	end
end

function Scene.setGuard(plot: number, info: { x: number, z: number, stun: boolean }?)
	local guard = guards[plot]
	if not info then
		if guard then
			guard.body.model:Destroy()
			guards[plot] = nil
		end
		return
	end
	local target = Vector3.new(info.x, 0.5, info.z)
	if not guard then
		local body = Models.make("robot", "full", 1, 0.95)
		body.model.Parent = folder
		guard = { body = body, target = target, at = target }
		guards[plot] = guard
	end
	guard.target = target
end

function Scene.setBoss(active: boolean)
	if active and not boss then
		local body = Models.make("golem", "full", 1, 3.3)
		body.model.Parent = folder
		boss = body
		Fx.shake(1)
	elseif not active and boss then
		Fx.burst(Fx.arena + Vector3.new(0, 12, 0), Color3.fromRGB(255, 150, 60), 60)
		boss.model:Destroy()
		boss = nil
	end
end

function Scene.slam(at: number)
	bossJump = at
	task.delay(math.max(0, at - now()), function()
		Fx.wave(Fx.arena, 24, Color3.fromRGB(255, 120, 90))
		Fx.play("Alarm")
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root and (root.Position - Fx.arena).Magnitude < 70 then
			Fx.shake(1.2)
		end
	end)
end

local function updateActors(time: number, dt: number)
	for userId, body in carried do
		local thief = Players:GetPlayerByUserId(userId)
		local character = thief and thief.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root then
			body.root.CFrame = root.CFrame * CFrame.new(0, 3 + math.sin(time * 9) * 0.15, 0)
		end
	end
	for _, guard in guards do
		local before = guard.at
		guard.at = before:Lerp(guard.target, math.min(1, dt * 10))
		local move = guard.target - before
		local face = if move.Magnitude > 0.05 then CFrame.lookAt(guard.at, guard.at + move * Vector3.new(1, 0, 1)) else CFrame.new(guard.at)
		guard.body.root.CFrame = face * CFrame.new(0, math.abs(math.sin(time * 11)) * 0.5, 0) * CFrame.Angles(0, 0, math.sin(time * 11) * 0.08)
	end
	if boss then
		local left = bossJump - time
		local hop = if left > 0 and left < 1.2 then math.sin((1.2 - left) / 1.2 * math.pi) * 14 else 0
		Models.animate(boss, CFrame.new(Fx.arena + Vector3.new(0, hop, 0)) * CFrame.Angles(0, math.pi / 2 + math.sin(time * 0.6) * 0.5, 0), time, 0)
	end
end

-- ───────────── 문패와 잠금 문 ─────────────
local function updateGates(time: number)
	for plot, parts in plots do
		local base = Scene.bases[plot]
		if base then
			local mine = plot == Scene.myPlot
			local locked = time < base.lock
			parts.shield.Transparency = if locked then 0.15 else 1
			parts.shield.CanCollide = locked and not mine
			parts.owner.Text = if mine then "🏝️ 내 섬" elseif base.owner == 0 then "🤖 로봇 섬" else base.name
			parts.info.Text = if locked
				then `🔒 {Format.clock(base.lock - time)}`
				elseif base.newbie then "🛡️ 새내기 보호 중"
				elseif base.owner == 0 then "훔쳐 보세요! 경비를 조심하세요"
				elseif mine and time < base.cool then `잠금 준비 {Format.clock(base.cool - time)}`
				elseif mine then "빨간 발판을 밟으면 잠겨요"
				else `♻️ 환생 {base.rebirths}번`
			local ready = time >= base.cool
			parts.lock.Color = if locked then Color3.fromRGB(110, 220, 130) elseif ready then Color3.fromRGB(255, 92, 110) else Color3.fromRGB(150, 150, 170)
		end
	end
end

-- 로봇 섬 중 가장 가까운 대문 (안내 화살표용)
function Scene.nearestBot(from: Vector3): Vector3?
	local best, near = nil, math.huge
	for plot, base in Scene.bases do
		if base.owner == 0 then
			local x, z = Layout.toWorld(plot, 0, 6)
			local distance = (Vector3.new(x, from.Y, z) - from).Magnitude
			if distance < near then
				best, near = Vector3.new(x, 2, z), distance
			end
		end
	end
	return best
end

function Scene.slotPosition(key: string): Vector3?
	local view = views[Scene.myPlot] and views[Scene.myPlot][key]
	return if view then view.frame.Position else nil
end

function Scene.start()
	folder = Instance.new("Folder")
	folder.Name = "Cubis"
	folder.Parent = workspace
	local map = workspace:WaitForChild("Map"):WaitForChild("Plots")
	for i = 1, Layout.Plots do
		local plot = map:WaitForChild("Plot" .. i)
		local gui = plot:WaitForChild("Sign"):WaitForChild("Gui")
		plots[i] = { shield = plot:WaitForChild("Shield"), owner = gui:WaitForChild("Owner"), info = gui:WaitForChild("Info"), lock = plot:WaitForChild("LockTop") }
	end
	local slow = 0
	RunService.Heartbeat:Connect(function(dt)
		local time = now()
		updateEggs(time)
		updateActors(time, dt)
		for _, group in views do
			for _, view in group do
				local body = view.body
				if body and view.detail == "full" then
					Models.animate(body, view.frame, time, view.phase)
				elseif body and view.detail == "egg" then
					local left = view.slot.hatch - time
					local tilt = if left < 3 then math.sin(time * 28) * 0.13 else math.sin(time * 2 + view.phase) * 0.04
					body.root.CFrame = view.frame * CFrame.Angles(0, 0, tilt)
				end
			end
		end
		for _, group in giants do
			for _, giant in group do
				if giant.body and giant.detail == "full" then
					Models.animate(giant.body, giant.frame, time, giant.frame.Position.X)
				end
			end
		end
		slow += dt
		if slow > 0.25 then
			slow = 0
			local camera = workspace.CurrentCamera
			local eye = if camera then camera.CFrame.Position else Vector3.zero
			refreshBodies(eye)
			refreshGiants(eye)
			updateGates(time)
		end
	end)
end

return Scene
