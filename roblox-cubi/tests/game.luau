--[[ 게임 전체 시나리오 테스트:  lune run tests/game.luau ]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local Mock = require("./mock")
local CFrame, Vector3 = Mock.roblox.CFrame, Mock.roblox.Vector3

local passed, failed = 0, 0
local function check(name, ok, detail)
	if ok then
		passed += 1
		print("  ✅ " .. name)
	else
		failed += 1
		print(`  ❌ {name}  {if detail ~= nil then "-> " .. tostring(detail) else ""}`)
	end
end
local function noErrors(name)
	check(`{name}: 스크립트 오류 없음`, #Mock.errors == 0, `{#Mock.errors}개, 첫 오류: {Mock.errors[1]}`)
	Mock.errors = {}
end

-- 화면 미리보기용으로 UI 트리를 저장
local function dump(gui, name)
	local props = { "Position", "Size", "AnchorPoint", "BackgroundColor3", "BackgroundTransparency", "Visible", "ZIndex", "LayoutOrder", "Text", "TextSize", "TextColor3", "TextTransparency", "TextXAlignment", "CornerRadius", "Thickness", "Transparency", "Color", "Scale", "CellSize", "CellPadding", "Padding", "PaddingTop", "PaddingLeft" }
	local function plain(v)
		if type(v) ~= "userdata" then
			return v
		end
		local kind = typeof(v)
		if kind == "UDim2" then
			return { v.X.Scale, v.X.Offset, v.Y.Scale, v.Y.Offset }
		elseif kind == "UDim" then
			return { v.Scale, v.Offset }
		elseif kind == "Vector2" then
			return { v.X, v.Y }
		elseif kind == "Color3" then
			return { v.R, v.G, v.B }
		elseif kind == "ColorSequence" then
			local out = {}
			for i, k in v.Keypoints do
				out[i] = { k.Time, k.Value.R, k.Value.G, k.Value.B }
			end
			return out
		elseif kind == "EnumItem" then
			return v.Name
		end
		return nil
	end
	local function walk(o)
		local t = { class = o.ClassName, name = o.Name, props = {}, children = {} }
		for _, p in props do
			local ok, v = pcall(function()
				return rawget(o, "d").inst[p]
			end)
			if ok and v ~= nil then
				t.props[p] = plain(v)
			end
		end
		for _, c in o:GetChildren() do
			table.insert(t.children, walk(c))
		end
		return t
	end
	fs.writeDir("build/out/ui")
	fs.writeFile(`build/out/ui/{name}.json`, serde.encode("json", walk(gui)))
end

local stores = {}
local function configure(config)
	config.Passes[1].id, config.Passes[2].id = 11, 12
	for i, pass in config.Passes do
		if pass.cubi and pass.key ~= "Mecha" then -- 메카는 "준비 중"으로 남긴다.
			pass.id = 30 + i
		end
	end
	for i, product in config.Products do
		product.id = 20 + i
	end
	config.Products[3].id = 0 -- 하나는 "준비 중"으로 남긴다.
end

print("▶ 접속")
local game, workspace = Mock.boot(stores, configure)
local server = game:GetService("ServerScriptService").Server
local shared = game:GetService("ReplicatedStorage").Shared
local me = Mock.join(1, true)
local other = Mock.join(2, false)
Mock.step(2.5)
noErrors("접속")
local function module(object)
	return Mock.module(object)
end
local PlayerData, World, Events = module(server.PlayerData), module(server.World), module(server.Events)
local Layout, Rules, Config = module(shared.Layout), module(shared.Rules), Mock.config
local Monsters = module(shared.Monsters)
local hud = me.PlayerGui.HUD
local cubis = workspace.Cubis
local mine, theirs = PlayerData.get(me), PlayerData.get(other)

local function put(player, x, y, z)
	local root = player.Character.HumanoidRootPart
	root.CFrame = CFrame.new(x, y, z)
end
local function at(player)
	return player.Character.HumanoidRootPart.Position
end
local function putLocal(player, plot, lx, lz)
	local x, z = Layout.toWorld(plot, lx, lz)
	put(player, x, 3.5, z)
end
-- 실제로 걷는 속도로 이동. 도중에 stop()이 true면 멈춘다.
local function walk(player, points, speed, stop)
	for _, p in points do
		while true do
			local from = at(player)
			local move = Vector3.new(p[1] - from.X, 0, p[2] - from.Z)
			if move.Magnitude < 0.3 then
				break
			end
			local next_ = from + move.Unit * math.min(move.Magnitude, speed / 30)
			put(player, next_.X, 3.5, next_.Z)
			Mock.step(1 / 30)
			if stop and stop() then
				return
			end
		end
	end
end
local function toastText()
	local all = {}
	for _, t in hud.Toasts:GetChildren() do
		if t.Name == "Toast" then
			table.insert(all, t.Text)
		end
	end
	return table.concat(all, " / ")
end
local function has(text)
	return string.find(toastText(), text, 1, true) ~= nil
end
local function send(player, ...)
	Mock.send(player, ...)
	Mock.step(0.15)
end
local function count(t)
	local n = 0
	for _ in t do
		n += 1
	end
	return n
end
local function slot(id, mu, st)
	return { id = id, mu = mu or 1, st = st or 1, hatch = 0, pend = 0 }
end
local function prompts(text)
	local out = {}
	for _, a in cubis:GetChildren() do
		local p = a:FindFirstChildOfClass("ProximityPrompt")
		if p and string.find(p.ActionText, text, 1, true) then
			table.insert(out, { prompt = p, part = a })
		end
	end
	return out
end

check("섬 배정이 서로 다름", mine.plot > 0 and theirs.plot > 0 and mine.plot ~= theirs.plot, `{mine.plot}/{theirs.plot}`)
do
	local lx, lz = Layout.toLocal(mine.plot, at(me).X, at(me).Z)
	check("내 섬 안에서 시작", Layout.inside(mine.plot, at(me).X, at(me).Z), `{lx},{lz}`)
end
check("환영 창이 뜸", hud.NoticeWindow.Visible)
dump(hud, "welcome")
Mock.click(hud.NoticeWindow.Ok)
local bots = 0
for _, base in World.bases do
	if not base.owner and count(base.slots) == Config.BotSlots then
		bots += 1
	end
end
check("빈 섬 6곳은 로봇 섬", bots == 6, bots)
check("망치를 받음", me.Backpack:FindFirstChild("Hammer") ~= nil)
check("시작 돈 60", mine.data.cash == Config.StartCash and hud.Left.Cash.Amount.Text == "60", hud.Left.Cash.Amount.Text)
Mock.step(0.3)
check("첫 안내: 알 사기", hud.Guide.Visible and string.find(hud.Guide.Text.Text, "열차") ~= nil, hud.Guide.Text.Text)
check("문패에 내 섬 표시", workspace.Map.Plots["Plot" .. mine.plot].Sign.Gui.Owner.Text == "🏝️ 내 섬")

print("▶ 알 사기, 부화, 수입")
Mock.step(6)
local function trainEgg(affordable)
	for _, item in prompts("사기") do
		local x = item.part.Position.X
		if x > -110 and x < 100 then
			return item
		end
	end
	return nil
end
local before = mine.data.cash
putLocal(me, mine.plot, 0, 30)
local far = trainEgg()
check("열차에 알이 보임", far ~= nil)
Mock.fire(far.prompt, "Triggered", me)
Mock.step(0.2)
check("멀리서는 못 삼", mine.data.cash == before and has("가까이"), toastText())
put(me, far.part.Position.X, 3.5, 7)
mine.data.cash = 60
Mock.fire(far.prompt, "Triggered", me)
Mock.step(0.3)
check("가까이 가면 살 수 있음", count(mine.data.slots) == 1 and mine.data.cash < 60, toastText())
check("산 알은 열차에서 사라짐", far.part.Parent == nil)
check("새로 산 알은 자동으로 부화 준비", mine.data.slots["1"].egg == true and mine.data.slots["1"].hatch > Mock.now)
dump(hud, "hud")
Mock.step(12)
check("부화하고 도감에 등록", mine.data.slots["1"].egg == nil and count(mine.data.index) == 1)
check("돈이 발판에 쌓임", mine.data.slots["1"].pend > 0, mine.data.slots["1"].pend)
do
	local lx, lz = Layout.slot(1)
	Mock.step(4)
	local cash = mine.data.cash
	putLocal(me, mine.plot, lx, lz - 5)
	Mock.step(0.5)
	check("발판을 밟으면 돈을 받음", mine.data.cash > cash and mine.data.slots["1"].pend < 2, mine.data.cash - cash)
end
mine.data.cash = 0
local poor = trainEgg()
put(me, poor.part.Position.X, 3.5, 7)
Mock.fire(poor.prompt, "Triggered", me)
Mock.step(0.2)
check("돈이 없으면 못 삼", count(mine.data.slots) == 1 and has("부족"), toastText())
noErrors("알 사기")

print("▶ 로봇 섬 훔치기")
local function nearestBot()
	local best, distance = nil, math.huge
	local x = Layout.plot(mine.plot)
	for i, base in World.bases do
		local bx, side = Layout.plot(i)
		local _, mySide = Layout.plot(mine.plot)
		if not base.owner and math.abs(bx - x) + (if side ~= mySide then 44 else 0) < distance then
			best, distance = i, math.abs(bx - x) + (if side ~= mySide then 44 else 0)
		end
	end
	return best
end
local function gate(plot, lz)
	local x, z = Layout.toWorld(plot, 0, lz)
	return { x, z }
end
local function grab(player, plot, key)
	local lx, lz = Layout.slot(tonumber(key))
	putLocal(player, plot, lx, lz - 4)
	send(player, "hold", { plot = plot, key = key })
	Mock.step(Config.StealHold)
	send(player, "steal", { plot = plot, key = key })
end
local bot = nearestBot()
local botBase = World.bases[bot]
send(me, "steal", { plot = bot, key = "1" })
check("멀리서 훔치기 거절", not botBase.slots["1"].busy and has("멀어요"), toastText())
putLocal(me, bot, -7.5, 10)
send(me, "hold", { plot = bot, key = "1" })
send(me, "steal", { plot = bot, key = "1" })
check("버튼을 끝까지 안 누르면 거절", not botBase.slots["1"].busy)
grab(me, bot, "1")
check("2초 누르면 집음", botBase.slots["1"].busy == true, toastText())
check("들고 뛰면 느려짐", math.abs(me.Character.Humanoid.WalkSpeed - 16) < 0.01, me.Character.Humanoid.WalkSpeed)
putLocal(me, mine.plot, 0, 10)
Mock.step(0.3)
check("순간이동 배달은 무효", count(mine.data.slots) == 1 and not botBase.slots["1"].busy, toastText())
grab(me, bot, "1")
walk(me, { gate(bot, 4), gate(bot, -8), { (Layout.plot(mine.plot)), gate(bot, -8)[2] }, gate(mine.plot, -8), gate(mine.plot, 6) }, 16)
Mock.step(0.3)
check("걸어서 돌아오면 훔치기 성공 (경비를 따돌림)", count(mine.data.slots) == 2 and mine.data.stats.steal == 1, toastText())
check("로봇 섬에서는 사라짐", botBase.slots["1"] == nil)
check("훔치기 보너스", mine.data.cash >= 25, mine.data.cash)
check("속도가 돌아옴", me.Character.Humanoid.WalkSpeed == Config.WalkSpeed)
grab(me, bot, "2")
Mock.step(8)
check("가만히 있으면 경비에게 잡힘", not botBase.slots["2"].busy and count(mine.data.slots) == 2, toastText())
Mock.step(Config.BotRefill + 1)
check("로봇 섬은 다시 채워짐", botBase.slots["1"] ~= nil)
noErrors("로봇 섬")

print("▶ 다른 사람 섬 훔치기와 망치")
local victim = World.bases[theirs.plot]
theirs.data.slots["1"], theirs.data.slots["2"], theirs.data.slots["3"] = slot("bunny", 2), slot("chick"), slot("cat")
theirs.data.slots["3"].partner = true
World.changed(theirs)
Mock.step(0.3)
victim.lockUntil = 0
putLocal(other, theirs.plot, 0, 30)
grab(me, theirs.plot, "1")
check("새내기 섬은 보호", not theirs.data.slots["1"].busy and has("새내기"), toastText())
theirs.data.playTime = Config.NewbieSeconds + 1
grab(me, theirs.plot, "3")
check("짝꿍은 못 훔침", not theirs.data.slots["3"].busy and has("짝꿍"), toastText())
grab(me, theirs.plot, "1")
check("다른 사람 큐비 집기", theirs.data.slots["1"].busy == true, toastText())
send(other, "sell", "1")
check("도둑맞는 중에는 주인이 팔 수 없음", theirs.data.slots["1"] ~= nil)
local p = at(me)
other.Character.HumanoidRootPart.CFrame = CFrame.lookAt(p + Vector3.new(4, 0, 0), p)
send(other, "hit")
check("망치에 맞으면 놓침", not theirs.data.slots["1"].busy and has("망치"), toastText())
putLocal(other, theirs.plot, 0, 5.5)
Mock.step(0.5)
check("발판을 밟으면 문이 잠김", victim.lockUntil > Mock.now + 30)
do
	local x, z = at(me).X, at(me).Z
	check("잠그면 도둑은 밖으로 나감", not Layout.inside(theirs.plot, x, z), `{x},{z}`)
end
grab(me, theirs.plot, "1")
check("잠긴 섬은 못 훔침", not theirs.data.slots["1"].busy)
victim.lockUntil = 0
putLocal(other, theirs.plot, 0, 40)
grab(me, theirs.plot, "1")
walk(me, { gate(theirs.plot, 4), gate(theirs.plot, -8), gate(mine.plot, -8), gate(mine.plot, 6) }, 16)
Mock.step(0.5)
check("사람 큐비 훔치기 성공", theirs.data.slots["1"] == nil and mine.data.stats.steal == 2, toastText())
do
	local got = 0
	for _, s in mine.data.slots do
		if s.id == "bunny" and s.mu == 2 then
			got += 1
		end
	end
	check("큐비는 한 마리만 옮겨짐 (복사 없음)", got == 1, got)
end
grab(me, theirs.plot, "2")
check("방금 털린 섬은 잠깐 보호", not theirs.data.slots["2"].busy, toastText())
noErrors("훔치기")

print("▶ 관리 창: 합체, 짝꿍, 판매")
for k = 1, 10 do
	mine.data.slots[tostring(k)] = nil
end
mine.data.slots["1"], mine.data.slots["2"], mine.data.slots["3"], mine.data.slots["4"] = slot("cat"), slot("cat", 3), slot("cat"), slot("chick")
World.changed(mine)
putLocal(me, mine.plot, 0, 12)
Mock.step(1)
do
	local managing = prompts("관리")
	check("내 큐비 앞에 관리 버튼 4개", #managing == 4, #managing)
	Mock.fire(managing[1].prompt, "Triggered", me)
	Mock.step(0.3)
	check("관리 창이 열림", hud.ManageWindow.Visible)
end
module(game:GetService("StarterPlayer").StarterPlayerScripts.Client.Hud).manage("1")
Mock.step(0.4)
dump(hud, "manage")
Mock.click(hud.ManageWindow.Merge)
Mock.step(0.4)
check("합체: 3마리 → 별 1개, 가장 좋은 변종", count(mine.data.slots) == 2 and mine.data.slots["1"].st == 2 and mine.data.slots["1"].mu == 3)
Mock.click(hud.ManageWindow.Partner)
Mock.step(0.3)
check("짝꿍 정하기", mine.data.slots["1"].partner == true)
Mock.click(hud.ManageWindow.Sell)
send(me, "sell", "1")
check("짝꿍은 안 팔림", mine.data.slots["1"] ~= nil)
module(game:GetService("StarterPlayer").StarterPlayerScripts.Client.Hud).manage("4")
Mock.step(0.3)
local cash = mine.data.cash
Mock.click(hud.ManageWindow.Sell)
Mock.step(0.3)
check("판매하면 돈을 받음", mine.data.slots["4"] == nil and mine.data.cash > cash)
noErrors("관리")

print("▶ 강화, 할 일, 출석, 도감")
mine.data.shards = 100
World.changed(mine)
Mock.step(0.3)
Mock.click(hud.Left.Upgrade)
Mock.step(0.4)
check("강화 카드 6개", #hud.UpgradeWindow.List:GetChildren() == 6 + 2, #hud.UpgradeWindow.List:GetChildren())
dump(hud, "upgrade")
Mock.click(hud.UpgradeWindow.List.income.Buy)
Mock.step(0.3)
check("강화 구매", mine.data.upgrades.income == 1 and mine.data.shards == 95, mine.data.shards)
Mock.click(hud.Left.Quest)
Mock.step(0.4)
dump(hud, "quest")
Mock.click(hud.QuestWindow.Daily)
Mock.click(hud.QuestWindow.Daily)
Mock.step(0.3)
check("출석 보상은 하루 한 번", mine.data.shards == 100, mine.data.shards)
mine.data.quests[1].count = 999
World.changed(mine)
Mock.step(0.3)
Mock.click(hud.QuestWindow.Quest1.Claim)
Mock.click(hud.QuestWindow.Quest1.Claim)
Mock.step(0.3)
check("할 일 보상은 한 번", mine.data.shards == 106, mine.data.shards)
for i = 1, 6 do
	mine.data.index[Monsters.list[i].id .. ":1"] = true
end
World.changed(mine)
Mock.step(0.3)
Mock.click(hud.Left.Index)
Mock.step(0.4)
dump(hud, "index")
check("도감 카드 40개", #hud.IndexWindow.List:GetChildren() == 40 + 2, #hud.IndexWindow.List:GetChildren())
local claimed = mine.data.indexClaimed
Mock.click(hud.IndexWindow.Claim)
Mock.step(0.3)
check("도감 보상", mine.data.indexClaimed == claimed + 1 and mine.data.shards == 116, mine.data.shards)
Mock.click(hud.IndexWindow.Tab2)
Mock.step(0.3)
Mock.click(hud.IndexWindow.Close)
noErrors("성장")

print("▶ 환생")
Mock.click(hud.Left.Rebirth)
Mock.step(0.4)
Mock.click(hud.RebirthWindow.Go)
Mock.step(0.3)
check("돈이 모자라면 환생 안 됨", mine.data.rebirths == 0)
mine.data.cash = 9e6
World.changed(mine)
mine.data.slots["2"] = slot("bunny")
Mock.step(1.2)
dump(hud, "rebirth")
Mock.click(hud.RebirthWindow.Go)
Mock.step(0.4)
check("환생 확인 창", hud.ConfirmWindow.Visible)
Mock.click(hud.ConfirmWindow.Yes)
Mock.step(0.5)
check("환생: 짝꿍만 남고 돈 초기화", mine.data.rebirths == 1 and count(mine.data.slots) == 1 and mine.data.slots["1"].id == "cat" and mine.data.cash < 200)
check("강화와 도감은 유지", mine.data.upgrades.income == 1 and mine.data.indexClaimed == claimed + 1)
check("서버의 섬과 데이터가 같은 표", World.bases[mine.plot].slots == mine.data.slots)
Mock.click(hud.NoticeWindow.Ok)
noErrors("환생")

print("▶ 로벅스 상점")
Mock.click(hud.Left.Shop)
Mock.step(0.4)
dump(hud, "shop")
do
	local cards, waiting = 0, nil
	for _, card in hud.ShopWindow.List:GetChildren() do
		if card.ClassName == "Frame" then
			cards += 1
			if card.Title.Text == Config.Products[3].name then
				waiting = card
			end
		end
	end
	check("상품 카드가 모두 보임 (전용 큐비는 따로)", cards == #Config.Passes - 3 + #Config.Products, cards)
	check("번호 없는 상품은 준비 중", waiting.Buy.Text == "준비 중", waiting.Buy.Text)
	Mock.click(waiting.Buy)
	check("준비 중 상품은 결제창이 안 뜸", #Mock.prompts == 0)
	Mock.click(hud.ShopWindow.List.Card1.Buy)
	check("스타터 팩은 결제창이 뜸", Mock.prompts[1] == Config.Products[1].id, Mock.prompts[1])
end
Mock.click(hud.ShopWindow.Close)
local market = game:GetService("MarketplaceService")
local function receipt(product, id, user)
	local result
	Mock.task.spawn(function()
		result = market.ProcessReceipt({ PlayerId = user or 1, ProductId = product, PurchaseId = id })
	end)
	Mock.step(0.5)
	return if result then result.Name else nil
end
local function productId(key)
	for _, info in Config.Products do
		if info.key == key then
			return info.id
		end
	end
	return 0
end
local shards = mine.data.shards
check("스타터 팩 지급", receipt(productId("Starter"), "r1") == "PurchaseGranted" and mine.data.starter and mine.data.shards == shards + 30, mine.data.shards)
check("같은 영수증은 두 번 지급 안 됨", receipt(productId("Starter"), "r1") == "PurchaseGranted" and mine.data.shards == shards + 30, mine.data.shards)
Mock.step(1.2)
do
	local fox
	for key, s in mine.data.slots do
		if s.id == "fox" and s.mu == 2 then
			fox = key
		end
	end
	check("스타터 큐비 알이 섬에 놓임", fox ~= nil)
	check("즉시 부화", receipt(productId("HatchNow"), "r2") == "PurchaseGranted" and mine.data.slots[fox].hatch <= Mock.now)
end
cash = mine.data.cash
check("돈 묶음 지급", receipt(productId("CashL"), "r3") == "PurchaseGranted" and mine.data.cash > cash)
check("2배 상품은 모두에게 적용", receipt(productId("ServerBoost"), "r4") == "PurchaseGranted" and World.multiplier() == 2)
check("모르는 상품은 지급 안 함", receipt(999, "r5") == "NotProcessedYet")
check("없는 사람 결제는 나중에", receipt(productId("CashL"), "r6", 77) == "NotProcessedYet")
Mock.storeFails = true
check("저장 실패면 지급 완료라고 안 함", receipt(productId("CashL"), "r7") == "NotProcessedYet")
Mock.storeFails = false
cash = mine.data.cash
check("다시 오면 저장만 하고 완료", receipt(productId("CashL"), "r7") == "PurchaseGranted" and mine.data.cash - cash < 1000, mine.data.cash - cash)
Mock.fire(market, "PromptGamePassPurchaseFinished", me, 11, true)
Mock.step(0.3)
check("게임패스 바로 적용", mine.passes[Config.Passes[1].key] == true)
World.boostUntil = 0
noErrors("상점")

print("▶ 전용 큐비")
do
	local kitsune, mecha, aurora
	for _, pass in Config.Passes do
		if pass.key == "Kitsune" then
			kitsune = pass
		elseif pass.key == "Mecha" then
			mecha = pass
		elseif pass.key == "Aurora" then
			aurora = pass
		end
	end
	local function giants()
		local n = 0
		for _, m in cubis:GetChildren() do
			if m.ClassName == "Model" and (m.Name == "kitsune" or m.Name == "mecha" or m.Name == "aurora") then
				n += 1
			end
		end
		return n
	end
	check("진짜 게임에서는 공짜로 안 줌", not mine.passes.Kitsune and giants() == 0)
	Mock.click(hud.Right.Premium)
	Mock.step(0.5)
	dump(hud, "premium")
	local window = hud.PremiumWindow
	check("전용 큐비 창", window.Visible and window.Card1.Title.Text == "🌸 벚꽃 구미호" and window.Card3.Buy.Text == "R$ 1299", window.Card3.Buy.Text)
	check("그림이 들어 있음", #window.Card3.View:GetChildren() == 2)
	local asked = #Mock.prompts
	Mock.click(window.Card2.Buy)
	check("준비 중이면 결제창이 안 뜸", #Mock.prompts == asked and window.Card2.Buy.Text == "준비 중")
	Mock.click(window.Card1.Buy)
	check("구매 버튼은 결제창 한 번", #Mock.prompts == asked + 1 and Mock.prompts[asked + 1] == kitsune.id)
	Mock.click(window.Close)
	local rate = Rules.multiplier(mine.data, mine.passes)
	workspace.CurrentCamera.CFrame = CFrame.new(at(me))
	Mock.fire(market, "PromptGamePassPurchaseFinished", me, kitsune.id, false)
	Mock.step(0.3)
	check("취소하면 안 줌", not mine.passes.Kitsune)
	Mock.fire(market, "PromptGamePassPurchaseFinished", me, kitsune.id, true)
	Mock.fire(market, "PromptGamePassPurchaseFinished", me, aurora.id, true)
	Mock.step(1.5)
	check("사면 왕의 무대에 나타남", giants() == 2, giants())
	check("수입 보너스 +40%", math.abs(Rules.multiplier(mine.data, mine.passes) / rate - 1.4) < 0.001)
	check("등장 안내 창", hud.NoticeWindow.Visible)
	Mock.click(hud.NoticeWindow.Ok)
	Mock.fire(market, "PromptGamePassPurchaseFinished", other, aurora.id, true)
	Mock.step(1.5)
	check("다른 사람의 전용 큐비도 보임", giants() == 3, giants())
	check("자리를 차지하지 않음", Rules.slotCount(mine.data, mine.passes) == Config.BaseSlots + 1)
	local before = mine.data.cash
	send(other, "steal", { plot = mine.plot, key = "Kitsune" })
	send(me, "sell", "Kitsune")
	check("훔치거나 팔 수 없음", mine.passes.Kitsune and math.abs(mine.data.cash - before) < 1e5)
end
noErrors("전용 큐비")

print("▶ 이벤트와 보스")
Events.begin("meteor")
Mock.step(3)
check("유성우: 변종 확률 증가", World.eventLuck == 6 and string.find(hud.Top.Bar.Text.Text, "유성우") ~= nil, hud.Top.Bar.Text.Text)
Mock.step(91)
check("유성우가 끝남", World.eventLuck == 1)
Events.begin("gold")
Mock.step(1)
check("황금 시간: 수입 2배", World.multiplier() == 2)
Mock.step(121)
Events.begin("boss")
Mock.step(1)
check("보스 체력 막대", hud.Top.Boss.Visible, hud.Top.Boss.Text.Text)
put(me, Layout.Arena[1] - 10, 3.5, 0)
workspace.CurrentCamera.CFrame = CFrame.new(140, 20, 30)
Mock.step(0.5)
dump(hud, "boss")
me.Character.HumanoidRootPart.AssemblyLinearVelocity = Vector3.new()
Mock.step(7)
check("가만히 있으면 충격파에 밀림", me.Character.HumanoidRootPart.AssemblyLinearVelocity.Y > 0)
shards = mine.data.shards
put(me, Layout.Arena[1] - 10, 3.5, 0)
for _ = 1, 100 do
	send(me, "hit")
end
check("망치는 0.6초에 한 번만", hud.Top.Boss.Visible)
for _ = 1, 130 do
	if not hud.Top.Boss.Visible then
		break
	end
	Mock.send(me, "hit")
	Mock.step(0.62)
end
check("보스를 잡으면 보상", not hud.Top.Boss.Visible and mine.data.shards == shards + 8, mine.data.shards - shards)
noErrors("이벤트")

print("▶ 탐험 섬")
local portal = Layout.Portals
put(me, portal[2][1], 3.5, portal[2][2])
Mock.step(0.3)
check("2번 섬은 환생 2번부터", at(me).Z < 400 and has("환생 2번"), toastText())
put(me, portal[1][1], 3.5, portal[1][2])
Mock.step(0.4)
check("1번 섬으로 이동", at(me).Z > 800, tostring(at(me)))
local nest = Layout.Nests[1]
put(me, nest[1], nest[2] + 3, nest[3])
Mock.step(0.4)
check("너무 빨리 도착하면 무효", not mine.data.stats.nest)
put(me, Layout.Zones[1][1], 30, Layout.Zones[1][3])
Mock.step(0.3)
check("떨어지면 출발점으로", at(me).Y > 60, at(me).Y)
Mock.step(7)
put(me, nest[1], nest[2] + 3, nest[3])
Mock.step(0.5)
check("둥지 알 획득", mine.data.stats.nest == 1, toastText())
Mock.step(4)
check("둥지는 한 번만", mine.data.stats.nest == 1 and mine.data.nests["1"] > Mock.now)
put(me, nest[1], nest[2] + 3, nest[3] - 9.5)
Mock.step(0.4)
check("돌아오는 문", Layout.inside(mine.plot, at(me).X, at(me).Z))
put(me, 0, -100, 0)
Mock.step(4)
check("떨어지면 내 섬에서 부활", me.Character.Humanoid.Health > 0 and Layout.inside(mine.plot, at(me).X, at(me).Z), tostring(at(me)))
noErrors("탐험 섬")

print("▶ 이상한 요청")
for _, args in { { "buy", "x" }, { "steal", 5 }, { "steal", { plot = 99, key = "1" } }, { "steal", { plot = 1, key = "zz" } }, { "hold", {} }, { "sell", {} }, { "merge", "99" }, { "upgrade", "없음" }, { "quest", 99 }, { "quest", 0 / 0 }, { "없는행동" }, { {} } } do
	Mock.send(me, table.unpack(args))
	Mock.step(0.2)
end
noErrors("이상한 요청")

print("▶ 휴대폰 화면")
do
	local camera, V2 = workspace.CurrentCamera, Mock.roblox.Vector2
	local function resize(w, h)
		camera.ViewportSize = V2.new(w, h)
		camera:GetPropertyChangedSignal("ViewportSize"):Fire()
	end
	resize(844, 390)
	Mock.step(0.3)
	dump(hud, "phone_hud")
	Mock.click(hud.Left.Shop)
	Mock.step(0.4)
	dump(hud, "phone_shop")
	Mock.click(hud.ShopWindow.Close)
	resize(1280, 720)
end

print("▶ 나갔다가 다시 접속")
mine.data.cash = 5000
local slots = count(mine.data.slots)
local rate = Rules.rate(mine.data, mine.passes, Mock.now + 9999)
Mock.leave(other)
Mock.step(3)
check("나간 사람 섬은 로봇 섬으로", World.bases[theirs.plot].owner == nil and count(World.bases[theirs.plot].slots) == Config.BotSlots)
Mock.shutdown()
local saved = stores["CubiPlayers_v1"].player_1
check("서버가 닫힐 때 저장되고 잠금이 풀림", saved.data.cash >= 5000 and saved.lock == nil)
noErrors("퇴장")
Mock.now += 3600
game, workspace = Mock.boot(stores, configure)
for _, pass in Mock.config.Passes do
	Mock.ownedPasses[pass.id] = pass.id ~= 0 and (pass.cubi ~= nil or pass.key == "Double" or pass.key == "Vip") -- 로블록스가 기억하는 구매 기록
end
me = Mock.join(1, true)
Mock.step(2)
server = game:GetService("ServerScriptService").Server
mine = module(server.PlayerData).get(me)
check("큐비가 그대로 있음", count(mine.data.slots) == slots, `{count(mine.data.slots)}/{slots}`)
check("환생 횟수 유지", mine.data.rebirths == 1)
check("오프라인 수입에 VIP와 패스 효과가 모두 들어감", mine.data.cash > 5000 + rate * 0.9 * 3600, `{mine.data.cash} / {rate * 3600}`)
check("전용 큐비는 다시 접속해도 확인 후 나타남", (function()
	return mine.passes.Kitsune == true and mine.passes.Aurora == true
end)())
check("오프라인 안내 창", me.PlayerGui.HUD.NoticeWindow.Visible)
dump(me.PlayerGui.HUD, "offline")
noErrors("재접속")

print("▶ 저장소가 고장 났을 때")
Mock.storeFails = true
local guest = Mock.join(3, false)
Mock.step(20)
check("데이터 없이도 임시로 플레이", module(server.PlayerData).get(guest) and not module(server.PlayerData).get(guest).persistent)
Mock.leave(guest)
Mock.step(2)
Mock.storeFails = false
check("고장 중에는 기존 저장을 건드리지 않음", stores["CubiPlayers_v1"].player_3 == nil)
Mock.errors = {}
for i = 4, 12 do
	Mock.join(i, false)
end
Mock.step(3)
check("9번째 손님은 안내 후 내보냄", Mock.kicked ~= nil and string.find(Mock.kicked, "섬") ~= nil, Mock.kicked)
noErrors("꽉 찬 서버")

print(`\n통과 {passed}, 실패 {failed}`)
if #Mock.warnings > 0 then
	print("경고 예: " .. Mock.warnings[1])
end
process.exit(if failed == 0 then 0 else 1)
