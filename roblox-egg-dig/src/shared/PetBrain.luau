--!strict
-- 울타리 안에서 돌아다니는 길 찾기. 속도와 방향이 갑자기 바뀌지 않도록 부드럽게 움직입니다.
local PetBrain = {}
PetBrain.__index = PetBrain

local function wrap(a: number): number
	return (a + math.pi) % (math.pi * 2) - math.pi
end

-- area = { x0, z0, x1, z1 } 울타리 안쪽. radius = 몸 반지름
function PetBrain.new(area: { number }, radius: number, reach: number, x: number, z: number, seed: number)
	local self = setmetatable({}, PetBrain)
	self.rng = Random.new(seed)
	self.area, self.radius = area, radius
	self.x, self.z, self.yaw = x, z, self.rng:NextNumber(-math.pi, math.pi)
	self.v, self.w = 0, 0
	self.maxV = math.clamp(reach * 0.95, 2.2, 9) * self.rng:NextNumber(0.85, 1.1)
	self.maxW = math.clamp(2.6 - reach * 0.12, 0.9, 2.4)
	self.rest = self.rng:NextNumber(0, 3)
	self.tx, self.tz = x, z
	self.stuck = 0
	return self
end

function PetBrain.pick(self: any)
	local a, r = self.area, self.radius
	local cx, cz = (a[1] + a[3]) / 2, (a[2] + a[4]) / 2
	local hx, hz = math.max(0, (a[3] - a[1]) / 2 - r), math.max(0, (a[4] - a[2]) / 2 - r)
	local best, bx, bz = -math.huge, cx, cz
	for _ = 1, 6 do -- 너무 급하게 돌지 않는 곳을 고름
		local x, z = cx + self.rng:NextNumber(-hx, hx), cz + self.rng:NextNumber(-hz, hz)
		local d = math.sqrt((x - self.x) ^ 2 + (z - self.z) ^ 2)
		local err = math.abs(wrap(math.atan2(-(x - self.x), -(z - self.z)) - self.yaw))
		local score = math.min(d, 30) - err * 6
		if score > best then
			best, bx, bz = score, x, z
		end
	end
	self.tx, self.tz = bx, bz
	self.stuck = 0
end

-- others = 같은 울타리의 다른 펫들
function PetBrain.update(self: any, dt: number, others: { any })
	local gv, gw = 0, 0
	if self.rest > 0 then
		self.rest -= dt
		if self.rest <= 0 then
			self:pick()
		end
	else
		local dx, dz = self.tx - self.x, self.tz - self.z
		local d = math.sqrt(dx * dx + dz * dz)
		-- 다른 펫 피하기
		local px, pz = 0, 0
		for _, o in others do
			if o ~= self then
				local ox, oz = self.x - o.x, self.z - o.z
				local od = math.sqrt(ox * ox + oz * oz) + 0.01
				local need = (self.radius + o.radius) * 1.15
				if od < need then
					local k = (need - od) / need
					px += ox / od * k
					pz += oz / od * k
				end
			end
		end
		local ux, uz = dx / math.max(d, 0.01) + px * 2.2, dz / math.max(d, 0.01) + pz * 2.2
		local err = wrap(math.atan2(-ux, -uz) - self.yaw)
		gw = math.clamp(err * 2.2, -self.maxW, self.maxW)
		gv = self.maxV * math.clamp(1.15 - math.abs(err) * 0.9, 0, 1) * math.clamp(d / (self.maxV * 0.9), 0.12, 1)
		self.stuck += dt
		if d < math.max(0.8, self.radius * 0.25) or self.stuck > 14 then
			self.rest = self.rng:NextNumber(1.5, 5.5)
		end
	end
	-- 가속도 제한
	local acc, wacc = self.maxV * 1.6, self.maxW * 3.5
	self.v += math.clamp(gv - self.v, -acc * 1.3 * dt, acc * dt)
	self.w += math.clamp(gw - self.w, -wacc * dt, wacc * dt)
	self.yaw = wrap(self.yaw + self.w * dt)
	self.x += -math.sin(self.yaw) * self.v * dt
	self.z += -math.cos(self.yaw) * self.v * dt
	local a, r = self.area, math.min(self.radius, (self.area[3] - self.area[1]) / 2, (self.area[4] - self.area[2]) / 2)
	local nx, nz = math.clamp(self.x, a[1] + r, a[3] - r), math.clamp(self.z, a[2] + r, a[4] - r)
	if nx ~= self.x or nz ~= self.z then -- 울타리에 막히면 제자리걸음하지 않게
		self.v *= math.exp(-9 * dt)
		self.stuck += dt * 6
	end
	self.x, self.z = nx, nz
end

return PetBrain
