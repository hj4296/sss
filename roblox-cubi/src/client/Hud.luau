--!strict
-- 화면 UI: 돈, 버튼, 상점, 도감, 환생, 강화, 할 일, 큐비 관리, 안내
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Format = require(ReplicatedStorage.Shared.Format)
local Monsters = require(ReplicatedStorage.Shared.Monsters)
local Rules = require(ReplicatedStorage.Shared.Rules)
local Fx = require(script.Parent.Fx)
local Models = require(script.Parent.Models)
local Scene = require(script.Parent.Scene)

export type State = { cash: number, rate: number, base: number, pend: { [string]: number }, boost: number }
export type Profile = {
	plot: number, shards: number, rebirths: number, index: { [string]: boolean }, indexClaimed: number, upgrades: { [string]: number },
	quests: { Rules.Quest }, daily: number?, streak: number, passes: { [string]: boolean }, starter: boolean, gifts: number,
	nests: { [string]: number }, steals: number,
}
export type Event = { key: string?, ends: number?, hp: number?, max: number?, nextAt: number? }

local player = Players.LocalPlayer
local Action = ReplicatedStorage.Remotes.Action
local GREEN, GRAY, PINK = Color3.fromRGB(64, 200, 110), Color3.fromRGB(105, 116, 170), Color3.fromRGB(255, 98, 160)
local ORANGE = Color3.fromRGB(255, 160, 50)
local CARD, LINE, GOLD = Color3.fromRGB(52, 62, 118), Color3.fromRGB(110, 125, 200), Color3.fromRGB(255, 214, 80)

local Hud = {}
local gui: any
local state: State? = nil
local profile: Profile? = nil
local event: Event = {}
local windows: { any } = {}
local indexTab = 1
local managed: string? = nil
local confirmAction: (() -> ())? = nil
local beam: Beam? = nil
local beamEnd: Attachment

local function now(): number
	return workspace:GetServerTimeNow()
end

-- ───────────── 창 ─────────────
local function closeAll()
	for _, window in windows do
		window.Visible = false
	end
end
local function open(window: any)
	closeAll()
	window.Visible = true
	window.Position = UDim2.fromScale(0.5, 0.54)
	TweenService:Create(window, TweenInfo.new(0.25, Enum.EasingStyle.Back), { Position = UDim2.fromScale(0.5, 0.5) }):Play()
end
local function onClick(button: any, callback: () -> ())
	button.Activated:Connect(function()
		Fx.play("Click")
		callback()
	end)
end
local function ask(message: string, callback: () -> ())
	gui.ConfirmWindow.Message.Text = message
	confirmAction = callback
	open(gui.ConfirmWindow)
end
function Hud.notice(title: string, message: string)
	gui.NoticeWindow.Header.Title.Text = title
	gui.NoticeWindow.Message.Text = message
	open(gui.NoticeWindow)
end

function Hud.toast(text: string, good: boolean?)
	local label = gui.Toasts.Template:Clone()
	label.Name = "Toast"
	label.Text = text
	label.LayoutOrder = math.floor(os.clock() * 100) % 1000000
	label.Stroke.Color = if good == false then Color3.fromRGB(255, 120, 130) else Color3.fromRGB(130, 235, 160)
	label.Visible = true
	label.Parent = gui.Toasts
	-- 한꺼번에 많이 쌓이면 오래된 것부터 지운다.
	local list = {}
	for _, child in gui.Toasts:GetChildren() do
		if child.Name == "Toast" then
			table.insert(list, child)
		end
	end
	if #list > 4 then
		list[1]:Destroy()
	end
	task.delay(3, function()
		if label.Parent then
			local fade = TweenInfo.new(0.35)
			TweenService:Create(label, fade, { TextTransparency = 1, BackgroundTransparency = 1 }):Play()
			TweenService:Create(label.Stroke, fade, { Transparency = 1 }):Play()
			task.wait(0.4)
			label:Destroy()
		end
	end)
end

local function clearCards(list: any)
	for _, child in list:GetChildren() do
		if child:IsA("Frame") then
			child:Destroy()
		end
	end
end

-- ───────────── 상점 ─────────────
local function robuxText(robux: number): string
	return `R$ {robux}`
end

local function renderShop()
	local window = gui.ShopWindow
	if not window.Visible or not profile or not state then
		return
	end
	clearCards(window.List)
	local order = 0
	local function add(icon: string, title: string, desc: string, text: string, color: Color3, click: (() -> ())?)
		order += 1
		local card = window.CardTemplate:Clone()
		card.Name = "Card" .. order
		card.LayoutOrder = order
		card.Icon.Text, card.Title.Text, card.Desc.Text = icon, title, desc
		card.Buy.Text, card.Buy.BackgroundColor3, card.Buy.AutoButtonColor = text, color, click ~= nil
		if click then
			onClick(card.Buy, click)
		end
		card.Visible = true
		card.Parent = window.List
	end
	local function product(info: Config.Product)
		local desc = info.desc
		if info.floor then
			desc = `{info.desc}\n지금 사면 💵 {Format.short(math.max(info.floor, state.base * (info.minutes or 0) * 60))}`
		end
		local ready = info.id ~= 0
		add(info.icon, info.name, desc, if ready then robuxText(info.robux) else "준비 중", if ready then GREEN else GRAY, if ready
			then function()
				MarketplaceService:PromptProductPurchase(player, info.id)
			end
			else nil)
	end
	for _, info in Config.Products do
		if info.once and not profile.starter then
			product(info)
		end
	end
	for _, pass in Config.Passes do
		if pass.cubi then
			continue -- 전용 큐비는 따로 있는 창에서 판다.
		end
		local owned, ready = profile.passes[pass.key], pass.id ~= 0
		add(pass.icon, pass.name, pass.desc, if owned then "보유 중" elseif ready then robuxText(pass.robux) else "준비 중", if ready and not owned then GREEN else GRAY, if ready and not owned
			then function()
				MarketplaceService:PromptGamePassPurchase(player, pass.id)
			end
			else nil)
	end
	for _, info in Config.Products do
		if not info.once then
			product(info)
		end
	end
end

-- ───────────── 전용 큐비 ─────────────
local premiumDrawn = false
local function renderPremium()
	local window = gui.PremiumWindow
	if not window.Visible or not profile then
		return
	end
	local i = 0
	for _, pass in Config.Passes do
		local cubi = pass.cubi
		if cubi then
			i += 1
			local card = window["Card" .. i]
			local owned, ready = profile.passes[pass.key], pass.id ~= 0
			card.Title.Text = `{pass.icon} {pass.name}`
			card.Desc.Text = pass.desc
			card.Bonus.Text = `💵 섬 수입 +{math.floor((pass.bonus or 0) * 100 + 0.5)}%`
			card.Buy.Text = if owned then "💖 함께하는 중" elseif ready then robuxText(pass.robux) else "준비 중"
			card.Buy.BackgroundColor3 = if ready and not owned then GREEN else GRAY
			if not premiumDrawn then
				Models.thumbnail(card.View, cubi, "full", 1, false)
				onClick(card.Buy, function()
					if pass.id ~= 0 and profile and not profile.passes[pass.key] then
						MarketplaceService:PromptGamePassPurchase(player, pass.id)
					end
				end)
			end
		end
	end
	premiumDrawn = true
end

-- ───────────── 도감 ─────────────
local indexShown = ""
local function renderIndex()
	local window = gui.IndexWindow
	if not window.Visible or not profile then
		return
	end
	local total = 0
	for _ in profile.index do
		total += 1
	end
	local goal = Config.IndexGoals[profile.indexClaimed + 1]
	window.Progress.Text = if goal
		then `📖 {total} / {goal}칸  →  수입 +{Config.IndexBonus * 100}%, 별조각 {Config.IndexShards}개\n지금 도감 보너스: 수입 +{math.floor(profile.indexClaimed * Config.IndexBonus * 100 + 0.5)}%`
		else `📖 {total}칸! 도감 보상을 모두 받았어요. 대단해요!`
	local ready = goal ~= nil and total >= goal
	window.Claim.BackgroundColor3 = if ready then GREEN else GRAY
	for i = 1, 4 do
		window["Tab" .. i].BackgroundColor3 = if i == indexTab then PINK else CARD
	end
	local sign = `{indexTab}|{total}`
	if sign == indexShown then
		return -- 그림을 다시 그릴 필요가 없다.
	end
	indexShown = sign
	clearCards(window.List)
	for order, info in Monsters.list do
		local found = profile.index[`{info.id}:{indexTab}`] == true
		local card = window.CardTemplate:Clone()
		card.Name = "Card" .. order
		card.LayoutOrder = order
		card.Title.Text = if found then info.name else "???"
		card.Info.Text = if found
			then `💵 {Format.short(Rules.income({ id = info.id, mu = indexTab, st = 1 }))}/초`
			else Config.Rarities[info.rarity].name
		card.Stroke.Color = Models.rarityColor(info.id)
		card.Visible = true
		card.Parent = window.List
		Models.thumbnail(card.View, info.id, "lite", indexTab, not found)
	end
end

-- ───────────── 환생 / 강화 / 할 일 ─────────────
local function renderRebirth()
	local window = gui.RebirthWindow
	if not window.Visible or not profile or not state then
		return
	end
	local cost = Rules.rebirthCost(profile.rebirths)
	local bonus = Config.RebirthBonus * 100
	window.Now.Text = `지금 환생 {profile.rebirths}번 · 수입 +{math.floor(profile.rebirths * bonus)}%`
	local good = { `✅ 수입 +{math.floor(bonus)}% 추가 (영원히)`, "✅ 별조각 15개" }
	if Config.StartSpecies + Config.SpeciesPerRebirth * profile.rebirths < #Monsters.list then
		table.insert(good, `✅ 새로운 큐비 {Config.SpeciesPerRebirth}종 등장`)
	end
	if profile.rebirths < Config.MaxBonusSlots then
		table.insert(good, "✅ 섬 자리 +1칸")
	end
	for _, zone in Config.Zones do
		if zone.rebirths == profile.rebirths + 1 then
			table.insert(good, `✅ 탐험 섬 열림: {zone.icon} {zone.name}`)
		end
	end
	window.Good.Text = table.concat(good, "\n")
	window.Bad.Text = "⚠️ 돈과 큐비는 처음으로 돌아가요.\n💖 짝꿍 1마리, 도감, 강화는 그대로 남아요."
	window.Track.Fill.Size = UDim2.fromScale(math.clamp(state.cash / cost, 0.03, 1), 1)
	window.Track.Text.Text = `💵 {Format.short(state.cash)} / {Format.short(cost)}`
	window.Go.BackgroundColor3 = if state.cash >= cost then GREEN else GRAY
end

local function renderUpgrade()
	local window = gui.UpgradeWindow
	if not window.Visible or not profile then
		return
	end
	clearCards(window.List)
	for order, info in Config.Upgrades do
		local level = profile.upgrades[info.key] or 0
		local card = window.CardTemplate:Clone()
		card.Name = info.key
		card.LayoutOrder = order
		card.Icon.Text, card.Title.Text, card.Desc.Text = info.icon, info.name, `한 단계마다\n{info.desc}`
		card.Level.Text = `{level} / {info.max}단계`
		local cost = Rules.upgradeCost(level)
		local max = level >= info.max
		card.Buy.Text = if max then "최고 단계!" else `🔷 {cost}`
		card.Buy.BackgroundColor3 = if max or profile.shards < cost then GRAY else GREEN
		onClick(card.Buy, function()
			Action:FireServer("upgrade", info.key)
		end)
		card.Visible = true
		card.Parent = window.List
	end
end

local function renderQuests()
	if not profile then
		return
	end
	local window = gui.QuestWindow
	local ready = profile.daily ~= nil
	local badge = ready
	for i, amount in Config.DailyShards do
		local day = window["Day" .. i]
		local claimed = if profile.daily then i < profile.daily else i <= profile.streak
		day.Amount.Text = tostring(amount * (if profile.passes.Vip then 2 else 1))
		day.Icon.Text = if claimed then "✅" elseif i == #Config.DailyShards then "🏆" else "🔷"
		day.Stroke.Color = if profile.daily == i then GOLD else LINE
	end
	window.Daily.Text = if ready then "출석 보상 받기!" else "내일 또 만나요"
	window.Daily.BackgroundColor3 = if ready then GREEN else GRAY
	for i = 1, 3 do
		local quest = profile.quests[i]
		local row = window["Quest" .. i]
		row.Visible = quest ~= nil
		if quest then
			local goal = Rules.questGoal(quest)
			local text = ""
			for _, info in Config.Quests do
				if info.key == quest.key then
					text = string.format(info.text, goal)
				end
			end
			local done = quest.count >= goal
			row.Text.Text = `{text}  ({quest.count}/{goal})`
			row.Track.Fill.Size = UDim2.fromScale(math.clamp(quest.count / goal, 0, 1), 1)
			row.Claim.Text = if quest.claimed then "✅ 완료" else `🔷 {Config.QuestShards[quest.level]}`
			row.Claim.BackgroundColor3 = if done and not quest.claimed then GREEN else GRAY
			badge = badge or (done and not quest.claimed)
		end
	end
	gui.Left.Quest.Badge.Visible = badge
end

-- ───────────── 큐비 관리 ─────────────
local managedShown = ""
local function renderManage()
	local window = gui.ManageWindow
	if not window.Visible or not profile then
		return
	end
	local base = Scene.bases[profile.plot]
	local slot = if base and managed then base.slots[managed] else nil
	if not slot or slot.busy then
		window.Visible = false
		return
	end
	local rarity = Config.Rarities[Monsters.byId[slot.id].rarity]
	window.Header.Title.Text = Scene.fullName(slot.id, slot.mu) .. (if slot.st > 1 then " " .. string.rep("⭐", slot.st - 1) else "")
	window.Rarity.Text = `{rarity.name} 등급`
	window.Income.Text = `💵 {Format.short(Rules.income(slot))}/초`
	local same = 0
	for _, other in base.slots do
		if other.id == slot.id and other.st == slot.st and not other.busy and other.hatch <= now() then
			same += 1
		end
	end
	local max = slot.st >= #Config.StarMult
	window.Info.Text = if max then "최고 별이에요! 더 합체할 수 없어요." else `같은 큐비 3마리를 합체하면 수입이 4배!\n지금 {math.min(same, 3)} / 3마리`
	window.Merge.Text = if max then "⭐ 최고 별" else `✨ 합체 ({math.min(same, 3)}/3)`
	window.Merge.BackgroundColor3 = if same >= 3 and not max then ORANGE else GRAY
	window.Partner.Text = if slot.partner then "💖 지금 짝꿍이에요" else "💖 짝꿍으로 정하기"
	window.Partner.BackgroundColor3 = if slot.partner then GRAY else PINK
	window.Sell.Text = if slot.partner then "짝꿍은 못 팔아요" else `팔기  💵 {Format.short(Rules.sellPrice(slot :: any))}`
	window.Sell.BackgroundColor3 = if slot.partner then GRAY else Color3.fromRGB(245, 80, 95)
	local sign = `{slot.id}|{slot.mu}`
	if sign ~= managedShown then
		managedShown = sign
		Models.thumbnail(window.View, slot.id, "full", slot.mu, false)
	end
end

function Hud.manage(key: string)
	managed = key
	open(gui.ManageWindow)
	renderManage()
end

local function renderAll()
	renderShop()
	renderPremium()
	renderIndex()
	renderRebirth()
	renderUpgrade()
	renderQuests()
	renderManage()
end

-- ───────────── 상태 반영 ─────────────
function Hud.setState(new: State)
	state = new
	Scene.pend = new.pend
	gui.Left.Cash.Amount.Text = Format.short(new.cash)
	gui.Left.Cash.Rate.Text = `+{Format.short(new.rate)}/초`
	if profile then
		gui.Left.Rebirth.Badge.Visible = new.cash >= Rules.rebirthCost(profile.rebirths)
	end
	renderRebirth()
end

function Hud.setProfile(new: Profile)
	local first = profile == nil
	profile = new
	Scene.myPlot = new.plot
	Scene.holdTime = Config.StealHold * (1 - 0.05 * (new.upgrades.steal or 0))
	gui.Left.Shards.Amount.Text = tostring(new.shards)
	local canUpgrade = false
	for _, info in Config.Upgrades do
		local level = new.upgrades[info.key] or 0
		canUpgrade = canUpgrade or (level < info.max and new.shards >= Rules.upgradeCost(level))
	end
	gui.Left.Upgrade.Badge.Visible = canUpgrade
	local total = 0
	for _ in new.index do
		total += 1
	end
	local goal = Config.IndexGoals[new.indexClaimed + 1]
	gui.Left.Index.Badge.Visible = goal ~= nil and total >= goal
	renderAll()
	if first and new.daily then
		gui.Left.Quest.Badge.Visible = true
	end
end

function Hud.baseChanged(plot: number)
	if profile and plot == profile.plot then
		renderManage()
	end
end

function Hud.setEvent(new: Event)
	event = new
	gui.Top.Boss.Visible = new.key == "boss"
	if new.key == "boss" and new.hp and new.max then
		gui.Top.Boss.Fill.Size = UDim2.fromScale(math.clamp(new.hp / new.max, 0.02, 1), 1)
		gui.Top.Boss.Text.Text = `👹 {new.hp} / {new.max}`
	end
end

-- ───────────── 안내 ─────────────
local TOUCH = UserInputService.TouchEnabled
local function guideTarget(root: BasePart): (string?, Vector3?)
	if not state or not profile or profile.rebirths > 0 then
		return nil, nil
	end
	local base = Scene.bases[profile.plot]
	if not base then
		return nil, nil
	end
	local count, ready, money = 0, 0, nil
	for key, slot in base.slots do
		count += 1
		if slot.hatch <= now() then
			ready += 1
			if (state.pend[key] or 0) >= 5 then
				money = Scene.slotPosition(key)
			end
		end
	end
	local press = if TOUCH then "버튼을" else "E를"
	if count == 0 then
		return `🚂 열차 옆에서 {press} 눌러 알을 사 보세요!`, Vector3.new(math.clamp(root.Position.X, -110, 110), 2, 0)
	elseif ready == 0 then
		return "🥚 알이 내 섬에서 깨어나는 중이에요. 조금만 기다려요!", nil
	elseif profile.steals == 0 and count >= 4 then
		return `🧤 로봇 섬에서 큐비를 훔쳐 보세요! ({press} 꾹)`, Scene.nearestBot(root.Position)
	elseif money and count < 4 then
		return "💵 초록 발판을 밟아 돈을 모으고 알을 더 사요!", money
	elseif count < 4 then
		return "🚂 알을 더 사서 4마리를 모아 보세요!", Vector3.new(math.clamp(root.Position.X, -110, 110), 2, 0)
	end
	return nil, nil
end

local function updateGuide()
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	local text, target = nil, nil
	if root and root.Position.Z < 400 then
		text, target = guideTarget(root)
	end
	local windowOpen = false
	for _, window in windows do
		windowOpen = windowOpen or window.Visible
	end
	gui.Guide.Visible = text ~= nil and not windowOpen
	gui.Guide.Text.Text = text or ""
	if not root then
		return
	end
	if not beam or not beam.Parent then
		local start = Instance.new("Attachment")
		start.Position = Vector3.new(0, -1, 0)
		start.Parent = root
		local new = Instance.new("Beam")
		new.Attachment0, new.Attachment1 = start, beamEnd
		new.Width0, new.Width1 = 0.6, 1.4
		new.Color = ColorSequence.new(Color3.fromRGB(255, 226, 90))
		new.Transparency = NumberSequence.new(0.25)
		new.LightEmission = 0.6
		new.FaceCamera = true
		new.Parent = root
		beam = new
	end
	(beam :: Beam).Enabled = target ~= nil
	if target then
		beamEnd.Position = target
	end
end

local function updateTop()
	local time = now()
	local text = "⏳ 잠시만요..."
	if event.key then
		for _, info in Config.Events do
			if info.key == event.key then
				text = `{info.icon} {info.name}  {Format.clock((event.ends or time) - time)}`
			end
		end
	elseif event.nextAt and event.nextAt > 0 then
		text = `⏳ 다음 이벤트  {Format.clock(event.nextAt - time)}`
	end
	if state and state.boost > time then
		text ..= `   🎉 2배 {Format.clock(state.boost - time)}`
	end
	gui.Top.Bar.Text.Text = text
end

local function fitScreen()
	local camera = workspace.CurrentCamera
	if not camera then
		return
	end
	local size = camera.ViewportSize
	local scale = math.clamp(math.min(size.X / 1280, size.Y / 720), 0.5, 1.4)
	for _, inst in gui:GetDescendants() do
		if inst.Name == "AutoScale" then
			local window = inst.Parent
			if table.find(windows, window) then
				local fit = math.min(size.X * 0.94 / window.Size.X.Offset, size.Y * 0.9 / window.Size.Y.Offset)
				inst.Scale = math.min(fit, math.max(scale, 0.85))
			else
				inst.Scale = math.max(scale, 0.6)
			end
		end
	end
end

function Hud.start()
	gui = player:WaitForChild("PlayerGui"):WaitForChild("HUD", 120)
	windows = { gui.ShopWindow, gui.PremiumWindow, gui.IndexWindow, gui.RebirthWindow, gui.UpgradeWindow, gui.QuestWindow, gui.ManageWindow, gui.NoticeWindow, gui.ConfirmWindow }
	for _, window in windows do
		onClick(window.Close, closeAll)
	end
	local renders: { [string]: () -> () } = { Shop = renderShop, Premium = renderPremium, Index = renderIndex, Rebirth = renderRebirth, Upgrade = renderUpgrade, Quest = renderQuests }
	for name, render in renders do
		onClick(if name == "Premium" then gui.Right.Premium else gui.Left[name], function()
			local window = gui[name .. "Window"]
			if window.Visible then
				closeAll()
			else
				open(window)
				render()
			end
		end)
	end
	onClick(gui.Left.Home, function()
		Action:FireServer("home")
	end)
	for i = 1, 4 do
		onClick(gui.IndexWindow["Tab" .. i], function()
			indexTab = i
			renderIndex()
		end)
	end
	onClick(gui.IndexWindow.Claim, function()
		Action:FireServer("index")
	end)
	onClick(gui.RebirthWindow.Go, function()
		if state and profile and state.cash >= Rules.rebirthCost(profile.rebirths) then
			local hasPartner = false
			local base = Scene.bases[profile.plot]
			for _, slot in base.slots do
				hasPartner = hasPartner or slot.partner == true
			end
			ask(if hasPartner then "정말 환생할까요?\n짝꿍을 뺀 큐비와 돈이 사라져요." else "아직 짝꿍이 없어요!\n짝꿍을 정하면 한 마리는 지킬 수 있어요.\n그래도 환생할까요?", function()
				Action:FireServer("rebirth")
			end)
		end
	end)
	onClick(gui.QuestWindow.Daily, function()
		Action:FireServer("daily")
	end)
	for i = 1, 3 do
		onClick(gui.QuestWindow["Quest" .. i].Claim, function()
			Action:FireServer("quest", i)
		end)
	end
	onClick(gui.ManageWindow.Merge, function()
		Action:FireServer("merge", managed)
	end)
	onClick(gui.ManageWindow.Partner, function()
		Action:FireServer("partner", managed)
	end)
	onClick(gui.ManageWindow.Sell, function()
		local base = profile and Scene.bases[profile.plot]
		local slot = if base and managed then base.slots[managed] else nil
		if slot and not slot.partner then
			local key = managed
			if Monsters.byId[slot.id].rarity >= 4 or slot.mu > 1 or slot.st > 1 then
				ask(`{Scene.fullName(slot.id, slot.mu)}를 정말 팔까요?`, function()
					Action:FireServer("sell", key)
				end)
			else
				Action:FireServer("sell", key)
				closeAll()
			end
		end
	end)
	onClick(gui.NoticeWindow.Ok, closeAll)
	onClick(gui.ConfirmWindow.Yes, function()
		closeAll()
		if confirmAction then
			confirmAction()
			confirmAction = nil
		end
	end)
	onClick(gui.ConfirmWindow.No, closeAll)
	Scene.onManage = Hud.manage

	local guidePart = Instance.new("Part")
	guidePart.Name = "GuidePoint"
	guidePart.Anchored, guidePart.CanCollide, guidePart.CanTouch, guidePart.CanQuery, guidePart.Transparency = true, false, false, false, 1
	guidePart.CFrame = CFrame.new()
	guidePart.Parent = workspace
	beamEnd = Instance.new("Attachment")
	beamEnd.Parent = guidePart

	local function watchCamera()
		local camera = workspace.CurrentCamera
		if camera then
			camera:GetPropertyChangedSignal("ViewportSize"):Connect(fitScreen)
		end
		fitScreen()
	end
	workspace:GetPropertyChangedSignal("CurrentCamera"):Connect(watchCamera)
	watchCamera()

	local slow = 0
	RunService.Heartbeat:Connect(function(dt)
		slow += dt
		if slow > 0.25 then
			slow = 0
			updateTop()
			updateGuide()
		end
	end)
end

return Hud
