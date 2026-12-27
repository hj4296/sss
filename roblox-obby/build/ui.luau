--[[
	UI 생성기:  lune run build/ui.luau   ->  assets/HUD.rbxm
	크기는 1280x720 화면 기준이고, 실제 화면에 맞춘 확대/축소는 클라이언트의 Hud 모듈이 한다.
]]
local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local Instance, Color3, UDim2, UDim, Vector2, Enum = roblox.Instance, roblox.Color3, roblox.UDim2, roblox.UDim, roblox.Vector2, roblox.Enum
local rgb = Color3.fromRGB

local GOTHAM = "rbxasset://fonts/families/GothamSSm.json"
local BOLD = roblox.Font.new(GOTHAM, Enum.FontWeight.Bold, Enum.FontStyle.Normal)
local BLACK = roblox.Font.new(GOTHAM, Enum.FontWeight.Heavy, Enum.FontStyle.Normal)

local NAVY, PANEL, CARD, WHITE = rgb(27, 33, 68), rgb(38, 46, 92), rgb(52, 62, 118), rgb(255, 255, 255)
local BLUE, GREEN, PINK, ORANGE, RED, GOLD = rgb(62, 146, 255), rgb(64, 200, 110), rgb(255, 98, 160), rgb(255, 160, 50), rgb(245, 80, 95), rgb(255, 214, 80)
local MUTED = rgb(190, 200, 235)

local function e(class, name, props, children)
	local inst = Instance.new(class)
	inst.Name = name
	if inst:IsA("GuiObject") then
		inst.BorderSizePixel = 0
		if class == "TextLabel" then
			inst.BackgroundTransparency = 1
		end
		if class == "TextLabel" or class == "TextButton" then
			inst.FontFace = BOLD
			inst.TextColor3 = WHITE
			inst.TextSize = 20
			inst.Text = ""
		end
		if class == "TextButton" then
			inst.AutoButtonColor = true
		end
	end
	for key, value in props or {} do
		inst[key] = value
	end
	for _, child in children or {} do
		child.Parent = inst
	end
	return inst
end
local function corner(px)
	return e("UICorner", "Corner", { CornerRadius = UDim.new(0, px) })
end
local function stroke(thickness, color, onText)
	return e("UIStroke", "Stroke", {
		Thickness = thickness,
		Color = color or NAVY,
		ApplyStrokeMode = if onText then Enum.ApplyStrokeMode.Contextual else Enum.ApplyStrokeMode.Border,
	})
end
local function autoScale()
	return e("UIScale", "AutoScale", { Scale = 1 })
end
local function px(x, y, w, h)
	return { Position = UDim2.fromOffset(x, y), Size = UDim2.fromOffset(w, h) }
end
local function with(a, b)
	for k, v in b do
		a[k] = v
	end
	return a
end
local function label(name, x, y, w, h, text, size, extra)
	return e("TextLabel", name, with(with(px(x, y, w, h), { Text = text, TextSize = size, TextWrapped = true }), extra or {}))
end
local LEFT = Enum.TextXAlignment.Left

-- ───────────── 위쪽: 진행 상황 ─────────────
local top = e("Frame", "Top", {
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.new(0.5, 0, 0, 8),
	Size = UDim2.fromOffset(400, 104),
	BackgroundTransparency = 1,
}, {
	autoScale(),
	e("Frame", "Bar", with(px(0, 0, 400, 66), { BackgroundColor3 = NAVY, BackgroundTransparency = 0.12 }), {
		corner(18),
		stroke(2.5, WHITE),
		label("World", 18, 8, 150, 24, "🌳 초원 섬", 17, { TextXAlignment = LEFT, TextColor3 = MUTED }),
		label("Stage", 150, 8, 232, 24, "스테이지 1 / 20", 20, { TextXAlignment = Enum.TextXAlignment.Right, FontFace = BLACK }),
		e("Frame", "Track", with(px(16, 40, 368, 14), { BackgroundColor3 = rgb(14, 18, 42) }), {
			corner(7),
			e("Frame", "Fill", { Size = UDim2.fromScale(0.05, 1), BackgroundColor3 = GREEN }, { corner(7) }),
		}),
	}),
	e("Frame", "Time", with(px(70, 73, 260, 30), { BackgroundColor3 = NAVY, BackgroundTransparency = 0.25 }), {
		corner(15),
		label("Text", 0, 0, 260, 30, "⏱️ 0:00.0", 17),
	}),
})

-- ───────────── 왼쪽: 코인과 버튼 ─────────────
local function sideButton(name, y, icon, text, color)
	return e("TextButton", name, with(px(0, y, 168, 52), { BackgroundColor3 = color }), {
		corner(16),
		stroke(2.5, WHITE),
		label("Icon", 10, 6, 40, 40, icon, 26),
		label("Title", 54, 0, 108, 52, text, 19, { TextXAlignment = LEFT }),
	})
end
local left = e("Frame", "Left", {
	AnchorPoint = Vector2.new(0, 0.5),
	Position = UDim2.new(0, 14, 0.46, 0),
	Size = UDim2.fromOffset(168, 292),
	BackgroundTransparency = 1,
}, {
	autoScale(),
	e("Frame", "Coins", with(px(0, 0, 168, 46), { BackgroundColor3 = NAVY, BackgroundTransparency = 0.12 }), {
		corner(23),
		stroke(2.5, GOLD),
		label("Icon", 8, 4, 38, 38, "🪙", 25),
		label("Amount", 50, 0, 110, 46, "0", 22, { TextXAlignment = LEFT, TextColor3 = GOLD, FontFace = BLACK }),
	}),
	sideButton("Shop", 58, "🛒", "상점", BLUE),
	sideButton("Skip", 118, "⏭️", "스킵 (1)", PINK),
	sideButton("Daily", 178, "🎁", "출석 보상", ORANGE),
	sideButton("Restart", 238, "🔄", "처음부터", rgb(105, 116, 170)),
})
e("TextLabel", "Badge", {
	AnchorPoint = Vector2.new(0.5, 0.5),
	Position = UDim2.new(1, -4, 0, 4),
	Size = UDim2.fromOffset(26, 26),
	BackgroundTransparency = 0,
	BackgroundColor3 = RED,
	Text = "!",
	TextSize = 18,
	Visible = false,
}, { corner(13), stroke(2, WHITE) }).Parent = left:FindFirstChild("Daily")

-- ───────────── 알림 ─────────────
local toasts = e("Frame", "Toasts", {
	AnchorPoint = Vector2.new(0.5, 0),
	Position = UDim2.new(0.5, 0, 0, 122),
	Size = UDim2.fromOffset(460, 200),
	BackgroundTransparency = 1,
}, {
	autoScale(),
	e("UIListLayout", "Layout", { Padding = UDim.new(0, 6), HorizontalAlignment = Enum.HorizontalAlignment.Center, SortOrder = Enum.SortOrder.LayoutOrder }),
	e("TextLabel", "Template", {
		Size = UDim2.fromOffset(440, 40),
		BackgroundTransparency = 0.1,
		BackgroundColor3 = NAVY,
		TextSize = 19,
		Visible = false,
	}, { corner(20), stroke(2, WHITE) }),
})

-- ───────────── 창 ─────────────
local function window(name, w, h, title, color, children)
	local frame = e("Frame", name, {
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(w, h),
		BackgroundColor3 = PANEL,
		Visible = false,
		Active = true,
		ZIndex = 5,
	}, {
		autoScale(),
		corner(24),
		stroke(4, WHITE),
		e("Frame", "Header", with(px(0, 0, w, 62), { BackgroundColor3 = color }), {
			corner(24),
			e("Frame", "Square", with(px(0, 32, w, 30), { BackgroundColor3 = color })),
			label("Title", 24, 0, w - 110, 62, title, 28, { TextXAlignment = LEFT, FontFace = BLACK, ZIndex = 2 }),
		}),
		e("TextButton", "Close", with(px(w - 56, 10, 42, 42), { BackgroundColor3 = RED, Text = "X", TextSize = 22, FontFace = BLACK, ZIndex = 3 }), { corner(14), stroke(2.5, WHITE) }),
	})
	for _, child in children do
		child.Parent = frame
	end
	return frame
end
local function button(name, x, y, w, h, text, color, size)
	return e("TextButton", name, with(px(x, y, w, h), { BackgroundColor3 = color, Text = text, TextSize = size or 20 }), { corner(14), stroke(2.5, WHITE) })
end

local shop = window("ShopWindow", 760, 500, "🛒 상점", BLUE, {
	button("TabTrails", 24, 76, 226, 46, "✨ 트레일", PINK),
	button("TabItems", 267, 76, 226, 46, "⏭️ 아이템", CARD),
	button("TabRobux", 510, 76, 226, 46, "💎 로벅스", CARD),
	e("ScrollingFrame", "List", with(px(24, 136, 712, 344), {
		BackgroundTransparency = 1,
		ScrollBarThickness = 8,
		CanvasSize = UDim2.new(),
		AutomaticCanvasSize = Enum.AutomaticSize.Y,
		ScrollingDirection = Enum.ScrollingDirection.Y,
	}), {
		e("UIGridLayout", "Grid", { CellSize = UDim2.fromOffset(220, 164), CellPadding = UDim2.fromOffset(12, 12), SortOrder = Enum.SortOrder.LayoutOrder }),
		e("UIPadding", "Padding", { PaddingTop = UDim.new(0, 4), PaddingLeft = UDim.new(0, 4), PaddingBottom = UDim.new(0, 8) }),
	}),
	e("Frame", "CardTemplate", { Size = UDim2.fromOffset(220, 164), BackgroundColor3 = CARD, Visible = false }, {
		corner(16),
		stroke(2, rgb(110, 125, 200)),
		e("Frame", "Preview", with(px(14, 14, 192, 30), { BackgroundColor3 = WHITE }), { corner(15), e("UIGradient", "Gradient", {}) }),
		label("Icon", 14, 8, 192, 42, "", 32),
		label("Title", 8, 50, 204, 26, "이름", 20, { FontFace = BLACK }),
		label("Desc", 10, 76, 200, 36, "설명", 14, { TextColor3 = MUTED }),
		button("Buy", 14, 116, 192, 38, "100 코인", GREEN, 18),
	}),
})

local days = {}
for i = 1, 7 do
	local wide = i == 7
	local col, row = (i - 1) % 4, math.floor((i - 1) / 4)
	days[i] = e("Frame", `Day{i}`, with(px(24 + col * 128, 82 + row * 128, if wide then 244 else 116, 116), { BackgroundColor3 = CARD }), {
		corner(16),
		stroke(3, rgb(110, 125, 200)),
		label("Title", 0, 8, if wide then 244 else 116, 24, `{i}일차`, 17, { TextColor3 = MUTED }),
		label("Icon", 0, 32, if wide then 244 else 116, 44, if wide then "🏆" else "🪙", 32),
		label("Amount", 0, 80, if wide then 244 else 116, 26, "50", 19, { TextColor3 = GOLD, FontFace = BLACK }),
	})
end
table.insert(days, button("Claim", 150, 342, 248, 54, "받기!", GREEN, 24))
local daily = window("DailyWindow", 548, 416, "🎁 출석 보상", ORANGE, days)

local win = window("WinWindow", 480, 372, "🏆 완주 성공!", rgb(240, 170, 30), {
	label("Message", 20, 80, 440, 40, "하늘섬을 정복했어요!", 24, { FontFace = BLACK }),
	label("Time", 20, 130, 440, 36, "기록 0:00.0", 26, { TextColor3 = GOLD, FontFace = BLACK }),
	label("Record", 20, 170, 440, 28, "", 18, { TextColor3 = MUTED }),
	label("Reward", 20, 208, 440, 34, "🪙 +300", 24, { TextColor3 = GOLD }),
	button("Again", 40, 278, 190, 60, "다시 도전", GREEN, 22),
	button("Stay", 250, 278, 190, 60, "구경하기", BLUE, 22),
})

local confirm = window("ConfirmWindow", 440, 250, "확인", rgb(105, 116, 170), {
	label("Message", 24, 74, 392, 88, "", 19),
	button("Yes", 32, 176, 178, 52, "네!", GREEN, 21),
	button("No", 230, 176, 178, 52, "아니요", RED, 21),
})

local gui = e("ScreenGui", "HUD", { ResetOnSpawn = false, ZIndexBehavior = Enum.ZIndexBehavior.Sibling, DisplayOrder = 5 }, { top, left, toasts, shop, daily, win, confirm })

fs.writeDir("assets")
fs.writeFile("assets/HUD.rbxm", roblox.serializeModel({ gui }))
print("UI 생성 완료: 객체 " .. #gui:GetDescendants() .. "개")
