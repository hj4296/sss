--!strict
-- 화면 UI: 진행도, 코인, 상점, 출석, 완주 창

local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Format = require(ReplicatedStorage.Shared.Format)
local Fx = require(script.Parent.Fx)

export type State = {
	coins: number,
	stage: number,
	wins: number,
	best: number,
	skips: number,
	trails: { [string]: boolean },
	equipped: string,
	collected: { [string]: boolean },
	daily: number?,
	streak: number,
	passes: { [string]: boolean },
	runStart: number?,
	runTime: number,
}

local player = Players.LocalPlayer
local Action = ReplicatedStorage.Remotes.Action

local GREEN, GRAY, PINK, BLUE = Color3.fromRGB(64, 200, 110), Color3.fromRGB(105, 116, 170), Color3.fromRGB(255, 98, 160), Color3.fromRGB(62, 146, 255)
local CARD, CARD_LINE, GOLD = Color3.fromRGB(52, 62, 118), Color3.fromRGB(110, 125, 200), Color3.fromRGB(255, 214, 80)

local Hud = {}
local gui: any
local state: State? = nil
local tab = "Trails"
local windows: { any } = {}
local confirmAction: (() -> ())? = nil

-- ───────────── 창 열고 닫기 ─────────────
local function closeAll()
	for _, window in windows do
		window.Visible = false
	end
end

local function open(window: any)
	local wasOpen = window.Visible
	closeAll()
	if not wasOpen then
		window.Visible = true
		window.Position = UDim2.fromScale(0.5, 0.54)
		TweenService:Create(window, TweenInfo.new(0.25, Enum.EasingStyle.Back), { Position = UDim2.fromScale(0.5, 0.5) }):Play()
	end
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
	gui.ConfirmWindow.Visible = false
	open(gui.ConfirmWindow)
end

function Hud.toast(text: string, good: boolean?)
	local label = gui.Toasts.Template:Clone()
	label.Name = "Toast"
	label.Text = text
	label.LayoutOrder = math.floor(os.clock() * 100) % 1000000
	label.Stroke.Color = if good == false then Color3.fromRGB(255, 120, 130) else Color3.fromRGB(130, 235, 160)
	label.Visible = true
	label.Parent = gui.Toasts
	task.delay(2.6, function()
		local fade = TweenInfo.new(0.35)
		TweenService:Create(label, fade, { TextTransparency = 1, BackgroundTransparency = 1 }):Play()
		TweenService:Create(label.Stroke, fade, { Transparency = 1 }):Play()
		task.wait(0.4)
		label:Destroy()
	end)
end

-- ───────────── 상점 ─────────────
type Card = {
	title: string,
	desc: string,
	icon: string?,
	colors: { Color3 }?,
	button: string,
	color: Color3,
	click: (() -> ())?,
}

local function trailCards(s: State): { Card }
	local cards = {}
	for _, trail in Config.Trails do
		local owned, worn = s.trails[trail.id], s.equipped == trail.id
		local needWins = trail.needWins or 0
		local locked = not owned and s.wins < needWins
		table.insert(cards, {
			title = trail.name,
			desc = if locked then `{needWins}번 완주하면 살 수 있어요` elseif owned then "가지고 있어요" else "달릴 때 따라오는 빛 꼬리",
			colors = trail.colors,
			button = if worn then "벗기" elseif owned then "착용" elseif locked then "🔒 잠김" else `🪙 {Format.number(trail.price)}`,
			color = if worn then PINK elseif owned then BLUE elseif locked or s.coins < trail.price then GRAY else GREEN,
			click = function()
				Action:FireServer("trail", trail.id)
			end,
		})
	end
	return cards
end

local function itemCards(s: State): { Card }
	return {
		{
			title = "스킵권 1개",
			desc = `스테이지 하나를 건너뛰어요\n지금 {s.skips}개 있어요`,
			icon = "⏭️",
			button = `🪙 {Format.number(Config.SkipPrice)}`,
			color = if s.coins >= Config.SkipPrice then GREEN else GRAY,
			click = function()
				Action:FireServer("buySkip")
			end,
		},
	}
end

local function robuxCards(s: State): { Card }
	local cards = {}
	for _, pass in Config.Passes do
		local owned = s.passes[pass.key]
		table.insert(cards, {
			title = pass.name,
			desc = pass.desc,
			icon = pass.icon,
			button = if owned then "보유 중" elseif pass.id == 0 then "준비 중" else "구매하기",
			color = if owned or pass.id == 0 then GRAY else GREEN,
			click = if owned or pass.id == 0
				then nil
				else function()
					MarketplaceService:PromptGamePassPurchase(player, pass.id)
				end,
		})
	end
	for _, product in Config.Products do
		table.insert(cards, {
			title = product.name,
			desc = product.desc,
			icon = product.icon,
			button = if product.id == 0 then "준비 중" else "구매하기",
			color = if product.id == 0 then GRAY else GREEN,
			click = if product.id == 0
				then nil
				else function()
					MarketplaceService:PromptProductPurchase(player, product.id)
				end,
		})
	end
	return cards
end

local function renderShop()
	local shop = gui.ShopWindow
	if not state or not shop.Visible then
		return
	end
	for _, name in { "Trails", "Items", "Robux" } do
		shop["Tab" .. name].BackgroundColor3 = if tab == name then PINK else CARD
	end
	for _, child in shop.List:GetChildren() do
		if child:IsA("Frame") then
			child:Destroy()
		end
	end
	local cards: { Card } = if tab == "Trails" then trailCards(state) elseif tab == "Items" then itemCards(state) else robuxCards(state)
	for order, info in ipairs(cards) do
		local card = shop.CardTemplate:Clone()
		card.Name = "Card" .. order
		card.LayoutOrder = order
		card.Title.Text = info.title
		card.Desc.Text = info.desc
		card.Icon.Text = info.icon or ""
		card.Preview.Visible = info.colors ~= nil
		if info.colors then
			local keys = {}
			for i, color in info.colors do
				table.insert(keys, ColorSequenceKeypoint.new((i - 1) / (#info.colors - 1), color))
			end
			card.Preview.Gradient.Color = ColorSequence.new(keys)
		end
		card.Buy.Text = info.button
		card.Buy.BackgroundColor3 = info.color
		card.Buy.AutoButtonColor = info.click ~= nil
		if info.click then
			onClick(card.Buy, info.click)
		end
		card.Visible = true
		card.Parent = shop.List
	end
end

-- ───────────── 출석 보상 ─────────────
local function renderDaily(s: State)
	local window = gui.DailyWindow
	local ready = s.daily ~= nil
	gui.Left.Daily.Badge.Visible = ready
	for i, amount in Config.DailyRewards do
		local day = window["Day" .. i]
		local claimed = if s.daily then i < s.daily else i <= s.streak
		day.Amount.Text = tostring(amount)
		day.Icon.Text = if claimed then "✅" elseif i == #Config.DailyRewards then "🏆" else "🪙"
		day.Stroke.Color = if s.daily == i then GOLD else CARD_LINE
	end
	window.Claim.Text = if ready then "받기!" else "내일 또 만나요"
	window.Claim.BackgroundColor3 = if ready then GREEN else GRAY
end

-- ───────────── 상태 반영 ─────────────
function Hud.update(new: State)
	local previous = state
	state = new
	local finished = new.stage > Config.StageCount
	local world = Config.Worlds[Config.worldOf(new.stage)]
	local bar = gui.Top.Bar
	bar.World.Text = `{world.icon} {world.name}`
	bar.Stage.Text = if finished then "🏆 완주!" else `스테이지 {new.stage} / {Config.StageCount}`
	bar.Track.Fill.BackgroundColor3 = world.accent
	TweenService:Create(bar.Track.Fill, TweenInfo.new(0.4), {
		Size = UDim2.fromScale(math.clamp((new.stage - 1) / Config.StageCount, 0.04, 1), 1),
	}):Play()
	gui.Left.Coins.Amount.Text = Format.number(new.coins)
	gui.Left.Skip.Title.Text = `스킵 ({new.skips})`
	renderDaily(new)
	renderShop()
	if not previous and new.daily then
		open(gui.DailyWindow) -- 접속했을 때 받을 보상이 있으면 바로 보여준다.
	end
end

function Hud.checkpoint(stage: number, reward: number)
	Hud.toast(`🚩 {stage}. {Config.StageNames[stage]}  (+{reward} 코인)`)
end

function Hud.finish(info: { time: number, reward: number, newBest: boolean, assisted: boolean })
	local window = gui.WinWindow
	window.Time.Text = `기록 {Format.time(info.time)}`
	window.Record.Text = if info.newBest
		then "🎉 새로운 최고 기록!"
		elseif info.assisted then "스킵이나 코일을 쓰면 순위 기록에는 안 올라가요"
		else "다시 도전해서 기록을 줄여 보세요!"
	window.Reward.Text = `🪙 +{info.reward}`
	window.Visible = false
	open(window)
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
				-- 창은 작은 화면에서도 되도록 크게, 하지만 화면 밖으로 나가지 않게
				local fit = math.min(size.X * 0.94 / window.Size.X.Offset, size.Y * 0.88 / window.Size.Y.Offset)
				inst.Scale = math.min(fit, math.max(scale, 0.85))
			else
				inst.Scale = math.max(scale, 0.62)
			end
		end
	end
end

function Hud.start()
	gui = player:WaitForChild("PlayerGui"):WaitForChild("HUD", 120)
	windows = { gui.ShopWindow, gui.DailyWindow, gui.WinWindow, gui.ConfirmWindow }
	for _, window in windows do
		onClick(window.Close, closeAll)
	end

	onClick(gui.Left.Shop, function()
		open(gui.ShopWindow)
		renderShop()
	end)
	for _, name in { "Trails", "Items", "Robux" } do
		onClick(gui.ShopWindow["Tab" .. name], function()
			tab = name
			renderShop()
		end)
	end

	onClick(gui.Left.Skip, function()
		if not state then
			return
		end
		if state.skips > 0 and state.stage < Config.StageCount then
			ask(`스킵권 1개로 {state.stage}번 스테이지를 건너뛸까요?\n(이번 도전은 최고 기록에서 제외돼요)`, function()
				Action:FireServer("skip")
			end)
		elseif state.skips == 0 and state.stage < Config.StageCount then
			tab = "Items"
			gui.ShopWindow.Visible = false
			open(gui.ShopWindow)
			renderShop()
		else
			Action:FireServer("skip") -- 안 되는 이유를 서버가 알려준다.
		end
	end)

	onClick(gui.Left.Daily, function()
		open(gui.DailyWindow)
	end)
	onClick(gui.DailyWindow.Claim, function()
		if state and state.daily then
			Action:FireServer("daily")
			Fx.play("Coin")
		end
		closeAll()
	end)

	onClick(gui.Left.Restart, function()
		ask("1스테이지부터 다시 시작할까요?\n코인과 아이템은 그대로 남아요!", function()
			Action:FireServer("restart")
		end)
	end)
	onClick(gui.ConfirmWindow.Yes, function()
		closeAll()
		if confirmAction then
			confirmAction()
			confirmAction = nil
		end
	end)
	onClick(gui.ConfirmWindow.No, closeAll)

	onClick(gui.WinWindow.Again, function()
		closeAll()
		Action:FireServer("restart")
	end)
	onClick(gui.WinWindow.Stay, closeAll)

	local function watchCamera()
		local camera = workspace.CurrentCamera
		if camera then
			camera:GetPropertyChangedSignal("ViewportSize"):Connect(fitScreen)
		end
		fitScreen()
	end
	workspace:GetPropertyChangedSignal("CurrentCamera"):Connect(watchCamera)
	watchCamera()

	RunService.Heartbeat:Connect(function()
		if state then
			local time = if state.runStart then workspace:GetServerTimeNow() - state.runStart else state.runTime
			local best = if state.best > 0 then `   🏅 {Format.time(state.best / 1000)}` else ""
			gui.Top.Time.Text.Text = `⏱️ {Format.time(time)}{best}`
		end
	end)
end

return Hud
