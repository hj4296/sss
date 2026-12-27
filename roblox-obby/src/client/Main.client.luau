--!strict
-- 클라이언트의 시작점: 서버 신호를 각 모듈에 연결한다.

local Remotes = game:GetService("ReplicatedStorage"):WaitForChild("Remotes")

local Fx = require(script.Parent.Fx)
local Hud = require(script.Parent.Hud)
local Obstacles = require(script.Parent.Obstacles)

workspace:WaitForChild("Map")
Obstacles.start()
Obstacles.onBounce = function()
	Fx.play("Bounce")
end
Fx.start()
Hud.start() -- UI가 복사될 때까지 기다린다. 그동안 온 신호는 아래에서 연결할 때 차례로 받는다.

Remotes.Toast.OnClientEvent:Connect(Hud.toast)

Remotes.State.OnClientEvent:Connect(function(state: Hud.State)
	Obstacles.setStage(state.stage)
	Fx.setStage(state.stage)
	Fx.setCollected(state.collected)
	Hud.update(state)
end)

Remotes.Effect.OnClientEvent:Connect(function(name: string, info: any)
	if name == "Coin" then
		Fx.play("Coin")
	elseif name == "Checkpoint" then
		Fx.play("Checkpoint")
		Hud.checkpoint(info.stage, info.reward)
	elseif name == "Finish" then
		Fx.play("Checkpoint")
		Fx.celebrate()
		Hud.finish(info)
	end
end)
