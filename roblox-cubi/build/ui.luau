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


-- ───────────── 위쪽: 이벤트 ─────────────
local top = e("Frame", "Top", {
	AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 8), Size = UDim2.fromOffset(420, 84), BackgroundTransparency = 1,
}, {
	autoScale(),
	e("Frame", "Bar", with(px(0, 0, 420, 44), { BackgroundColor3 = NAVY, BackgroundTransparency = 0.12 }), {
		corner(22), stroke(2.5, WHITE), label("Text", 10, 0, 400, 44, "⏳ 다음 이벤트 2:30", 19),
	}),
	e("Frame", "Boss", with(px(20, 52, 380, 26), { BackgroundColor3 = rgb(14, 18, 42), Visible = false }), {
		corner(13), stroke(2.5, WHITE),
		e("Frame", "Fill", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = RED }, { corner(13) }),
		label("Text", 0, 0, 380, 26, "100 / 100", 15, { ZIndex = 3 }),
	}),
})

-- ───────────── 왼쪽: 돈과 버튼 ─────────────
local function sideButton(name, col, row, icon, text, color)
	local b = e("TextButton", name, with(px(col * 98, 122 + row * 86, 90, 78), { BackgroundColor3 = color }), {
		corner(18), stroke(3, WHITE),
		label("Icon", 0, 6, 90, 42, icon, 32),
		label("Title", 0, 48, 90, 26, text, 16, { FontFace = BLACK }),
		e("TextLabel", "Badge", {
			AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(1, -4, 0, 4), Size = UDim2.fromOffset(26, 26),
			BackgroundTransparency = 0, BackgroundColor3 = RED, Text = "!", TextSize = 18, Visible = false, ZIndex = 3,
		}, { corner(13), stroke(2, WHITE) }),
	})
	return b
end
local left = e("Frame", "Left", {
	AnchorPoint = Vector2.new(0, 0.5), Position = UDim2.new(0, 14, 0.45, 0), Size = UDim2.fromOffset(188, 380), BackgroundTransparency = 1,
}, {
	autoScale(),
	e("Frame", "Cash", with(px(0, 0, 188, 66), { BackgroundColor3 = NAVY, BackgroundTransparency = 0.1 }), {
		corner(20), stroke(3, rgb(110, 230, 140)),
		label("Icon", 8, 12, 42, 42, "💵", 30),
		label("Amount", 54, 6, 128, 34, "0", 27, { TextXAlignment = LEFT, TextColor3 = rgb(130, 245, 150), FontFace = BLACK }),
		label("Rate", 54, 38, 128, 22, "+0/초", 15, { TextXAlignment = LEFT, TextColor3 = MUTED }),
	}),
	e("Frame", "Shards", with(px(0, 74, 188, 38), { BackgroundColor3 = NAVY, BackgroundTransparency = 0.1 }), {
		corner(19), stroke(2.5, rgb(120, 200, 255)),
		label("Icon", 10, 0, 36, 38, "🔷", 22),
		label("Amount", 54, 0, 128, 38, "0", 20, { TextXAlignment = LEFT, TextColor3 = rgb(150, 220, 255), FontFace = BLACK }),
	}),
	sideButton("Shop", 0, 0, "🛒", "상점", PINK),
	sideButton("Index", 1, 0, "📖", "도감", BLUE),
	sideButton("Rebirth", 0, 1, "♻️", "환생", rgb(150, 96, 245)),
	sideButton("Upgrade", 1, 1, "🔷", "강화", rgb(40, 170, 215)),
	sideButton("Quest", 0, 2, "📜", "할 일", ORANGE),
	sideButton("Home", 1, 2, "🏝️", "내 섬", GREEN),
})

-- ───────────── 오른쪽: 전용 큐비 (휴대폰의 이동/점프 버튼과 겹치지 않는 자리) ─────────────
local right = e("Frame", "Right", {
	AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -14, 0.6, 0), Size = UDim2.fromOffset(188, 62), BackgroundTransparency = 1,
}, {
	autoScale(),
	e("TextButton", "Premium", with(px(0, 0, 188, 62), { BackgroundColor3 = rgb(255, 190, 46) }), {
		corner(20), stroke(3.5, rgb(255, 246, 190)),
		label("Icon", 8, 6, 46, 50, "👑", 34),
		label("Title", 52, 6, 130, 50, "전용 큐비", 22, { FontFace = BLACK, TextColor3 = rgb(92, 46, 0) }),
	}),
})

-- ───────────── 아래: 지금 할 일 안내 ─────────────
local guide = e("Frame", "Guide", {
	AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -84), Size = UDim2.fromOffset(520, 46), BackgroundColor3 = rgb(255, 224, 110), Visible = false,
}, { autoScale(), corner(23), stroke(3, WHITE), label("Text", 12, 0, 496, 46, "", 19, { TextColor3 = rgb(70, 48, 20), FontFace = BLACK }) })

-- ───────────── 알림 ─────────────
local toasts = e("Frame", "Toasts", {
	AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 98), Size = UDim2.fromOffset(560, 220), BackgroundTransparency = 1,
}, {
	autoScale(),
	e("UIListLayout", "Layout", { Padding = UDim.new(0, 6), HorizontalAlignment = Enum.HorizontalAlignment.Center, SortOrder = Enum.SortOrder.LayoutOrder }),
	e("TextLabel", "Template", {
		Size = UDim2.fromOffset(540, 40), BackgroundTransparency = 0.1, BackgroundColor3 = NAVY, TextSize = 18, Visible = false,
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


local LINE = rgb(110, 125, 200)
local function list(name, x, y, w, h, cw, ch, gap)
	return e("ScrollingFrame", name, with(px(x, y, w, h), {
		BackgroundTransparency = 1, ScrollBarThickness = 8, CanvasSize = UDim2.new(),
		AutomaticCanvasSize = Enum.AutomaticSize.Y, ScrollingDirection = Enum.ScrollingDirection.Y,
	}), {
		e("UIGridLayout", "Grid", { CellSize = UDim2.fromOffset(cw, ch), CellPadding = UDim2.fromOffset(gap, gap), SortOrder = Enum.SortOrder.LayoutOrder }),
		e("UIPadding", "Padding", { PaddingTop = UDim.new(0, 4), PaddingLeft = UDim.new(0, 4), PaddingBottom = UDim.new(0, 8) }),
	})
end
local function viewport(name, x, y, w, h)
	return e("ViewportFrame", name, with(px(x, y, w, h), {
		BackgroundTransparency = 1, Ambient = rgb(176, 172, 190), LightColor = rgb(255, 248, 236), LightDirection = roblox.Vector3.new(0.6, -1, 0.9),
	}))
end

local shop = window("ShopWindow", 780, 520, "🛒 상점", PINK, {
	list("List", 24, 76, 732, 424, 226, 176, 14),
	e("Frame", "CardTemplate", { Size = UDim2.fromOffset(226, 176), BackgroundColor3 = CARD, Visible = false }, {
		corner(18), stroke(2.5, LINE),
		label("Icon", 10, 8, 50, 50, "", 38),
		label("Title", 64, 8, 154, 50, "이름", 20, { FontFace = BLACK, TextXAlignment = LEFT }),
		label("Desc", 12, 60, 202, 56, "설명", 15, { TextColor3 = MUTED }),
		button("Buy", 14, 124, 198, 42, "", GREEN, 19),
	}),
})

local premiumCards = {
	label("Info", 24, 66, 752, 30, "섬 뒤 왕의 무대에 서는 거대한 큐비! 도둑맞지 않고 환생해도 그대로예요.", 17, { TextColor3 = rgb(255, 236, 170) }),
}
for i, tint in { rgb(255, 120, 176), rgb(70, 214, 226), rgb(164, 112, 255) } do
	table.insert(premiumCards, e("Frame", "Card" .. i, with(px(24 + (i - 1) * 254, 104, 244, 388), { BackgroundColor3 = CARD }), {
		corner(22), stroke(4, tint),
		e("Frame", "Back", with(px(10, 10, 224, 218), { BackgroundColor3 = rgb(30, 30, 74) }), { corner(18) }),
		viewport("View", 10, 10, 224, 218),
		label("Title", 6, 232, 232, 34, "", 23, { FontFace = BLACK }),
		label("Desc", 10, 264, 224, 30, "", 15, { TextColor3 = MUTED }),
		label("Bonus", 10, 294, 224, 30, "", 19, { TextColor3 = rgb(130, 245, 150), FontFace = BLACK }),
		button("Buy", 22, 330, 200, 48, "", GREEN, 21),
	}))
end
local premium = window("PremiumWindow", 800, 510, "👑 전용 큐비", rgb(235, 160, 30), premiumCards)

local tabs = {}
for i, info in { { "일반", CARD }, { "황금", CARD }, { "다이아", CARD }, { "무지개", CARD } } do
	tabs[i] = button("Tab" .. i, 24 + (i - 1) * 120, 74, 112, 40, info[1], info[2], 17)
end
table.insert(tabs, list("List", 24, 124, 732, 330, 132, 156, 10))
table.insert(tabs, e("Frame", "CardTemplate", { Size = UDim2.fromOffset(132, 156), BackgroundColor3 = CARD, Visible = false }, {
	corner(16), stroke(3, LINE), viewport("View", 6, 6, 120, 98),
	label("Title", 4, 104, 124, 24, "???", 16, { FontFace = BLACK }),
	label("Info", 4, 128, 124, 22, "", 13, { TextColor3 = MUTED }),
}))
table.insert(tabs, label("Progress", 24, 460, 480, 44, "", 18, { TextXAlignment = LEFT }))
table.insert(tabs, button("Claim", 556, 460, 200, 46, "보상 받기", GREEN, 19))
local index = window("IndexWindow", 780, 520, "📖 큐비 도감", BLUE, tabs)

local rebirth = window("RebirthWindow", 540, 420, "♻️ 환생", rgb(150, 96, 245), {
	label("Now", 24, 76, 492, 36, "", 22, { FontFace = BLACK }),
	label("Good", 34, 118, 472, 116, "", 18, { TextXAlignment = LEFT, TextColor3 = rgb(150, 245, 170) }),
	label("Bad", 34, 236, 472, 50, "", 16, { TextXAlignment = LEFT, TextColor3 = rgb(255, 176, 182) }),
	e("Frame", "Track", with(px(34, 294, 472, 28), { BackgroundColor3 = rgb(14, 18, 42) }), {
		corner(14), stroke(2, LINE), e("Frame", "Fill", { Size = UDim2.fromScale(0.3, 1), BackgroundColor3 = GREEN }, { corner(14) }),
		label("Text", 0, 0, 472, 28, "", 16, { ZIndex = 3 }),
	}),
	button("Go", 140, 340, 260, 58, "환생하기!", GREEN, 24),
})

local upgrade = window("UpgradeWindow", 700, 460, "🔷 별조각 강화", rgb(40, 170, 215), {
	list("List", 22, 76, 660, 362, 204, 170, 12),
	e("Frame", "CardTemplate", { Size = UDim2.fromOffset(204, 170), BackgroundColor3 = CARD, Visible = false }, {
		corner(18), stroke(2.5, LINE),
		label("Icon", 8, 8, 44, 44, "", 32),
		label("Title", 56, 8, 142, 26, "", 18, { FontFace = BLACK, TextXAlignment = LEFT }),
		label("Level", 56, 34, 142, 22, "", 15, { TextColor3 = GOLD, TextXAlignment = LEFT }),
		label("Desc", 10, 62, 184, 44, "", 16, { TextColor3 = MUTED }),
		button("Buy", 12, 116, 180, 42, "", GREEN, 18),
	}),
})

local quest = { label("DailyTitle", 24, 70, 600, 28, "🎁 출석 보상", 20, { FontFace = BLACK, TextXAlignment = LEFT }) }
for i = 1, 7 do
	table.insert(quest, e("Frame", "Day" .. i, with(px(24 + (i - 1) * 88, 102, 80, 92), { BackgroundColor3 = CARD }), {
		corner(14), stroke(3, LINE),
		label("Title", 0, 4, 80, 20, `{i}일차`, 14, { TextColor3 = MUTED }),
		label("Icon", 0, 24, 80, 36, if i == 7 then "🏆" else "🔷", 27),
		label("Amount", 0, 62, 80, 24, "5", 18, { TextColor3 = GOLD, FontFace = BLACK }),
	}))
end
table.insert(quest, button("Daily", 220, 204, 220, 42, "받기!", GREEN, 20))
table.insert(quest, label("QuestTitle", 24, 256, 600, 28, "📜 오늘의 할 일", 20, { FontFace = BLACK, TextXAlignment = LEFT }))
for i = 1, 3 do
	table.insert(quest, e("Frame", "Quest" .. i, with(px(24, 288 + (i - 1) * 64, 612, 56), { BackgroundColor3 = CARD }), {
		corner(16), stroke(2.5, LINE),
		label("Text", 16, 4, 430, 26, "", 18, { TextXAlignment = LEFT }),
		e("Frame", "Track", with(px(16, 34, 420, 12), { BackgroundColor3 = rgb(14, 18, 42) }), { corner(6), e("Frame", "Fill", { Size = UDim2.fromScale(0, 1), BackgroundColor3 = GREEN }, { corner(6) }) }),
		button("Claim", 456, 8, 144, 40, "🔷 6", GREEN, 18),
	}))
end
local questWindow = window("QuestWindow", 660, 496, "📜 출석과 할 일", ORANGE, quest)

local manage = window("ManageWindow", 600, 384, "큐비", GREEN, {
	e("Frame", "Back", with(px(24, 80, 230, 230), { BackgroundColor3 = rgb(72, 84, 150) }), { corner(22), stroke(3, LINE) }),
	viewport("View", 24, 80, 230, 230),
	label("Rarity", 24, 318, 230, 40, "", 20, { FontFace = BLACK }),
	label("Income", 276, 80, 300, 34, "", 24, { FontFace = BLACK, TextColor3 = rgb(130, 245, 150), TextXAlignment = LEFT }),
	label("Info", 276, 116, 300, 46, "", 15, { TextColor3 = MUTED, TextXAlignment = LEFT }),
	button("Merge", 276, 170, 300, 54, "✨ 합체", ORANGE, 20),
	button("Partner", 276, 236, 300, 54, "💖 짝꿍으로 정하기", PINK, 20),
	button("Sell", 276, 302, 300, 54, "팔기", RED, 20),
})

local notice = window("NoticeWindow", 520, 330, "안내", BLUE, {
	label("Message", 28, 78, 464, 156, "", 20),
	button("Ok", 160, 250, 200, 56, "좋아요!", GREEN, 22),
})
local confirm = window("ConfirmWindow", 460, 260, "확인", rgb(105, 116, 170), {
	label("Message", 24, 74, 412, 98, "", 19),
	button("Yes", 32, 186, 188, 52, "네!", GREEN, 21),
	button("No", 240, 186, 188, 52, "아니요", RED, 21),
})

local gui = e("ScreenGui", "HUD", { ResetOnSpawn = false, ZIndexBehavior = Enum.ZIndexBehavior.Sibling, DisplayOrder = 5 }, {
	top, left, right, guide, toasts, shop, premium, index, rebirth, upgrade, questWindow, manage, notice, confirm,
})

fs.writeDir("assets")
fs.writeFile("assets/HUD.rbxm", roblox.serializeModel({ gui }))
print("UI 생성 완료: 객체 " .. #gui:GetDescendants() .. "개")
