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
	config.Products[1].id, config.Products[3].id = 21, 23
end

print("▶ 접속")
local game, workspace = Mock.boot(stores, configure)
local me = Mock.join(1, true)
local other = Mock.join(2, false)
Mock.step(2)
noErrors("접속")
local hud = me.PlayerGui.HUD
local pads, coins = {}, {}
for _, p in game:GetService("CollectionService"):GetTagged("Checkpoint") do
	pads[p:GetAttribute("Stage")] = p
end
for _, c in game:GetService("CollectionService"):GetTagged("Coin") do
	table.insert(coins, c)
end
local function record()
	return stores["SkyObbyPlayers_v1"].player_1
end
local function stat(name)
	return me.leaderstats[name].Value
end
local function place(cf)
	me.Character.HumanoidRootPart.CFrame = cf
end
local function onPad(i)
	place(pads[i].CFrame * CFrame.new(0, 3.3, 0))
	Mock.touch(pads[i], me)
	Mock.step(0.3)
end
local function toastText()
	local t = hud.Toasts:GetChildren()
	return t[#t].Text
end
check("체크포인트 21개, 코인 배치됨", #pads == 21 and #coins >= 55, `{#pads}/{#coins}`)
check("시작 스테이지 1", stat("스테이지") == 1 and hud.Top.Bar.Stage.Text == "스테이지 1 / 20", hud.Top.Bar.Stage.Text)
check("출석 창이 자동으로 열림", hud.DailyWindow.Visible)
dump(hud, "daily")
Mock.click(hud.DailyWindow.Claim)
Mock.step(0.5)
check("출석 보상 50코인", stat("코인") == 50 and not hud.DailyWindow.Visible, stat("코인"))
game:GetService("ReplicatedStorage").Remotes.Action:FireServer("daily")
Mock.step(0.5)
check("출석 보상은 하루 한 번", stat("코인") == 50)

print("▶ 체크포인트와 코인")
check("출발 전에는 시간이 안 흐름", hud.Top.Time.Text.Text == "⏱️ 0:00.0", hud.Top.Time.Text.Text)
onPad(3)
check("건너뛴 체크포인트는 인정 안 됨", stat("스테이지") == 1 and string.find(toastText(), "2번") ~= nil, toastText())
onPad(2)
check("2번 체크포인트 + 보상 10", stat("스테이지") == 2 and stat("코인") == 60, stat("코인"))
Mock.touch(coins[1], me)
Mock.touch(coins[1], me)
Mock.step(0.3)
check("코인은 한 번만 먹힘 (+5)", stat("코인") == 65, stat("코인"))
check("먹은 코인은 안 보임", coins[1].Transparency == 1)
Mock.step(3)
check("출발하면 시간이 흐름", hud.Top.Time.Text.Text ~= "⏱️ 0:00.0", hud.Top.Time.Text.Text)
dump(hud, "hud")

print("▶ 장애물")
local function find(stage, name)
	return workspace.Map.Stages[string.format("Stage%02d", stage)][name]
end
onPad(3)
local char = me.Character
check("빨간 블록은 통과됨 (옆에서 닿아도 판정)", not find(3, "KillBrick").CanCollide)
place(find(3, "KillBrick").CFrame * CFrame.new(0, 1, 0))
Mock.step(0.1)
check("빨간 블록에 닿으면 죽음", char.Humanoid.Health == 0)
Mock.step(2)
local d = (me.Character.HumanoidRootPart.Position - pads[3].Position).Magnitude
check("마지막 체크포인트에서 부활", me.Character ~= char and me.Character.Humanoid.Health > 0 and d < 5, d)
place(pads[3].CFrame * CFrame.new(0, -60, 0))
Mock.step(0.1)
check("떨어지면 죽음", me.Character.Humanoid.Health == 0)
Mock.step(2)
local mover = find(5, "MovingPlatform")
place(mover.CFrame * CFrame.new(0, 40, 0))
workspace.CurrentCamera.CFrame = mover.CFrame
Mock.step(0.5)
local a = mover.Position
Mock.step(0.2)
local moved = (mover.Position - a).Magnitude
local speed = mover.AssemblyLinearVelocity.Magnitude * 0.2
check("움직이는 발판: 이동량과 속도가 일치", moved > 0.2 and math.abs(moved - speed) < 0.6, `{moved} / {speed}`)
local jelly = find(7, "Trampoline")
place(CFrame.new(jelly.Position + Vector3.new(0, 3.8, 0)))
Mock.step(0.04)
check("트램펄린이 튕겨 줌", me.Character.HumanoidRootPart.AssemblyLinearVelocity.Y == 92)
workspace.CurrentCamera.CFrame = pads[8].CFrame
local cookie = find(8, "FadePlatform")
place(cookie.CFrame * CFrame.new(0, 3.5, 0))
Mock.step(0.2)
check("과자 발판: 밟은 직후에는 단단함", cookie.CanCollide)
Mock.step(0.8)
check("과자 발판: 곧 사라짐", not cookie.CanCollide and cookie.Transparency == 1)
place(pads[8].CFrame * CFrame.new(0, 3.3, 0))
Mock.step(2.6)
check("과자 발판: 다시 돌아옴", cookie.CanCollide and cookie.Transparency == 0)
workspace.CurrentCamera.CFrame = pads[17].CFrame
place(pads[17].CFrame * CFrame.new(0, 3.3, 0))
local laser, blink = find(17, "Laser"), {}
for _ = 1, 40 do
	Mock.step(0.1)
	blink[if laser.Transparency < 0.5 then "on" else "off"] = true
	assert(not laser.CanCollide)
end
check("레이저가 켜졌다 꺼짐", blink.on and blink.off)
noErrors("장애물")

print("▶ 상점과 스킵")
Mock.click(hud.Left.Shop)
Mock.step(0.5)
dump(hud, "shop")
check("트레일 카드 8개", #hud.ShopWindow.List:GetChildren() == 8 + 2, #hud.ShopWindow.List:GetChildren())
Mock.click(hud.ShopWindow.List.Card1.Buy)
Mock.step(0.5)
check("코인이 부족하면 못 삼", string.find(toastText(), "부족") ~= nil, toastText())
for i = 4, 7 do
	onPad(i)
end
local before = stat("코인")
Mock.click(hud.ShopWindow.List.Card1.Buy)
Mock.step(0.5)
check("트레일 구매 + 바로 착용", stat("코인") == before - 100 and me.Character.HumanoidRootPart:FindFirstChild("ObbyTrail") ~= nil, stat("코인"))
Mock.click(hud.ShopWindow.TabRobux)
Mock.step(0.1)
check("ID 없는 상품은 준비 중", hud.ShopWindow.List.Card3.Buy.Text == "준비 중", hud.ShopWindow.List.Card3.Buy.Text)
Mock.click(hud.ShopWindow.List.Card3.Buy)
check("준비 중 버튼은 결제창을 안 띄움", #Mock.prompts == 0)
Mock.click(hud.ShopWindow.List.Card4.Buy)
check("ID 있는 상품은 결제창을 띄움", Mock.prompts[1] == 21)
dump(hud, "robux")
Mock.click(hud.ShopWindow.Close)
Mock.click(hud.Left.Skip)
Mock.step(0.5)
check("스킵 확인 창", hud.ConfirmWindow.Visible)
dump(hud, "confirm")
Mock.click(hud.ConfirmWindow.Yes)
Mock.step(0.5)
check("스킵 사용 -> 8스테이지로 이동", stat("스테이지") == 8 and (me.Character.HumanoidRootPart.Position - pads[8].Position).Magnitude < 6, stat("스테이지"))
Mock.click(hud.Left.Skip)
Mock.step(0.5)
check("스킵권이 없으면 상점이 열림", hud.ShopWindow.Visible)
Mock.click(hud.ShopWindow.Close)
noErrors("상점")

print("▶ 휴대폰 화면")
do
	local camera, V2 = workspace.CurrentCamera, Mock.roblox.Vector2
	local function resize(w, h)
		camera.ViewportSize = V2.new(w, h)
		camera:GetPropertyChangedSignal("ViewportSize"):Fire()
	end
	resize(844, 390)
	Mock.click(hud.Left.Shop)
	Mock.step(0.5)
	local fits = true
	for _, name in { "ShopWindow", "DailyWindow", "WinWindow", "ConfirmWindow" } do
		local w = hud[name]
		fits = fits and w.Size.X.Offset * w.AutoScale.Scale <= 844 and w.Size.Y.Offset * w.AutoScale.Scale <= 390
	end
	check("모든 창이 휴대폰 화면 안에 들어감", fits)
	dump(hud, "phone_shop")
	Mock.click(hud.ShopWindow.Close)
	dump(hud, "phone_hud")
	resize(1280, 720)
end

print("▶ 로벅스 결제")
local market = game:GetService("MarketplaceService")
local function receipt(id, product)
	local result
	local call = coroutine.wrap(function()
		result = market.ProcessReceipt({ PlayerId = 1, ProductId = product, PurchaseId = id })
	end)
	call()
	Mock.step(1)
	return result and result.Name
end
before = stat("코인")
check("상품 지급", receipt("r1", 23) == "PurchaseGranted" and stat("코인") == before + 1000, stat("코인"))
check("같은 영수증은 중복 지급 안 함", receipt("r1", 23) == "PurchaseGranted" and stat("코인") == before + 1000)
check("결제 직후 저장됨", record().data.coins == before + 1000)
Mock.storeFails = true
check("저장 실패 시 완료 처리 안 함", receipt("r2", 23) == "NotProcessedYet")
Mock.storeFails = false
check("재시도하면 한 번만 지급된 채 완료", receipt("r2", 23) == "PurchaseGranted" and stat("코인") == before + 2000, stat("코인"))
check("모르는 상품은 완료 처리 안 함", receipt("r3", 999) == "NotProcessedYet")
market.PromptGamePassPurchaseFinished:Fire(me, 11, true)
market.PromptGamePassPurchaseFinished:Fire(me, 12, true)
Mock.step(0.3)
before = stat("코인")
onPad(9)
check("코인 2배 게임패스 적용 (15 -> 30)", stat("코인") == before + 30, stat("코인") - before)
local coil = me.Backpack:FindFirstChild("SpeedCoil")
check("스피드 코일 지급", coil ~= nil)
coil.Equipped:Fire()
check("코일을 들면 빨라짐", me.Character.Humanoid.WalkSpeed == 24)
coil.Unequipped:Fire()
check("코일을 내리면 원래 속도", me.Character.Humanoid.WalkSpeed == 16)
noErrors("결제")

print("▶ 완주")
for i = 10, 20 do
	onPad(i)
end
check("20스테이지 도착", stat("스테이지") == 20)
game:GetService("ReplicatedStorage").Remotes.Action:FireServer("buySkip")
Mock.step(0.5)
game:GetService("ReplicatedStorage").Remotes.Action:FireServer("skip")
Mock.step(0.5)
check("마지막 스테이지는 스킵 불가", stat("스테이지") == 20 and string.find(toastText(), "직접") ~= nil, toastText())
onPad(21)
Mock.step(1)
check("완주 1회 + 축하 창", stat("완주") == 1 and hud.WinWindow.Visible)
dump(hud, "win")
Mock.touch(pads[21], me)
Mock.step(0.3)
check("결승점을 또 밟아도 1회", stat("완주") == 1)
check("스킵을 쓴 도전은 최고 기록 제외", record().data.best == 0)
Mock.click(hud.WinWindow.Again)
Mock.step(0.5)
check("다시 도전 -> 1스테이지, 코인 다시 생김", stat("스테이지") == 1 and coins[1].Transparency == 0)
for i = 2, 21 do
	onPad(i)
end
Mock.step(1)
check("깨끗한 도전은 최고 기록 등록", record().data.best > 0 and stores["SkyObbyTimes_v1"]["1"] == record().data.best, record().data.best)
Mock.step(95)
check("순위판에 이름 표시", string.find(workspace.Map.WinsBoard.Gui.Row1.Text, "Player1") ~= nil, workspace.Map.WinsBoard.Gui.Row1.Text)
noErrors("완주")

print("▶ 잘못된 요청 (해킹 시도)")
local action = game:GetService("ReplicatedStorage").Remotes.Action
before = stat("코인")
for _, args in { { "없는기능" }, { 123 }, { {} }, { "trail", {} }, { "trail", "없음" }, { "trail" }, {} } do
	action:FireServer(table.unpack(args))
	Mock.step(0.3)
end
check("이상한 요청은 무시됨", stat("코인") == before)
noErrors("잘못된 요청")

print("▶ 나갔다 들어오기")
local coinsBefore = stat("코인")
Mock.leave(me)
Mock.step(2)
check("나갈 때 저장 + 잠금 해제", record().data.coins == coinsBefore and record().lock == nil)
Mock.shutdown()
noErrors("서버 종료")
check("서버 종료 시 남은 사람도 저장", stores["SkyObbyPlayers_v1"].player_2.lock == nil)

game, workspace = Mock.boot(stores, configure)
me = Mock.join(1, true)
Mock.step(2)
check("다른 서버에서 이어짐", stat("코인") == coinsBefore and stat("완주") == 2, stat("코인"))
check("같은 날 출석 창은 안 뜸", not me.PlayerGui.HUD.DailyWindow.Visible)
Mock.now += 86400
Mock.step(1)
noErrors("재접속")

print("▶ 두 서버에 동시에 접속")
local fresh = me.leaderstats
record().lock = { job = "다른서버", time = math.floor(Mock.now) }
record().data.coins = 777
Mock.step(65)
check("남의 데이터를 덮어쓰지 않고 내보냄", record().data.coins == 777 and Mock.kicked ~= nil and fresh ~= nil, record().data.coins)

print("▶ 저장소를 못 쓸 때 (게시 전 스튜디오)")
Mock.boot({}, configure)
Mock.storeFails = true
me = Mock.join(3, true)
Mock.step(20)
check("저장 없이도 플레이 가능", me.Character ~= nil and me.leaderstats["스테이지"].Value == 1)
noErrors("저장소 없음")

print(`\n통과 {passed} / 실패 {failed}`)
process.exit(if failed == 0 then 0 else 1)
