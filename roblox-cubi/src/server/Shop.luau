--!strict
-- 게임패스와 개발자 상품(로벅스 결제) 처리

local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Rules = require(ReplicatedStorage.Shared.Rules)
local PlayerData = require(script.Parent.PlayerData)

local Shop = {}

type Callbacks = {
	passChanged: (PlayerData.Session, Config.Pass) -> (),
	granted: (PlayerData.Session, Config.Product) -> (),
}

-- 가진 게임패스를 모두 확인할 때까지 기다린다. (느리면 4초까지만, 늦게 온 답도 적용된다)
function Shop.loadPasses(session: PlayerData.Session, onOwned: (Config.Pass) -> ())
	local waiting = 0
	for _, pass in Config.Passes do
		if pass.cubi and Config.StudioPreview and RunService:IsStudio() then
			session.passes[pass.key] = true
			onOwned(pass)
		elseif pass.id ~= 0 then
			waiting += 1
			task.spawn(function()
				for attempt = 1, 3 do
					local ok, owns = pcall(function()
						return MarketplaceService:UserOwnsGamePassAsync(session.player.UserId, pass.id)
					end)
					if ok then
						if owns and not session.passes[pass.key] then
							session.passes[pass.key] = true
							onOwned(pass)
						end
						break
					end
					task.wait(attempt)
				end
				waiting -= 1
			end)
		end
	end
	local start = os.clock()
	while waiting > 0 and os.clock() - start < 4 do
		task.wait(0.05)
	end
end

local function findSession(player: Player): PlayerData.Session?
	-- 접속 직후라면 데이터가 준비될 때까지 잠깐 기다린다.
	for _ = 1, 40 do
		local session = PlayerData.get(player)
		if session or not player.Parent then
			return session
		end
		task.wait(0.5)
	end
	return nil
end

function Shop.start(callbacks: Callbacks)
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, passId, purchased)
		if not purchased then
			return
		end
		local session = PlayerData.get(player :: Player)
		for _, pass in Config.Passes do
			if session and pass.id == passId and pass.id ~= 0 and not session.passes[pass.key] then
				session.passes[pass.key] = true
				callbacks.passChanged(session, pass)
			end
		end
	end)

	-- 지급과 저장이 모두 끝났을 때만 "지급 완료"라고 알린다.
	-- 그 전에는 로블록스가 나중에 다시 호출하고, 영수증 번호로 중복 지급을 막는다.
	MarketplaceService.ProcessReceipt = function(receipt)
		local retry = Enum.ProductPurchaseDecision.NotProcessedYet
		local player = Players:GetPlayerByUserId(receipt.PlayerId)
		local session = if player then findSession(player) else nil
		if not session or session.released then
			return retry
		end
		if not session.persistent and not RunService:IsStudio() then
			return retry
		end
		for _, product in Config.Products do
			if product.id ~= 0 and product.id == receipt.ProductId then
				if Rules.grantProduct(session.data, session.passes, product, receipt.PurchaseId, workspace:GetServerTimeNow()) then
					callbacks.granted(session, product)
				end
				if session.persistent and not PlayerData.save(session) then
					return retry
				end
				return Enum.ProductPurchaseDecision.PurchaseGranted
			end
		end
		warn(`[상점] Config에 없는 상품이에요: {receipt.ProductId}`)
		return retry
	end
end

return Shop
