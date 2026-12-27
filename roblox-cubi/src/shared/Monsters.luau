--!strict
--[[
	큐비 40종 목록. 순서가 곧 등급이고, 수입과 가격은 Rules가 순서로 계산한다.
	새 큐비를 넣으려면 여기에 한 줄 추가하고 ReplicatedStorage > Models 에 같은 id의 모델을 넣으면 된다.
]]
export type Monster = { id: string, name: string, rarity: number }

local list: { { any } } = {
	{ "jelly", "말랑젤리", 1 }, { "chick", "삐약이", 1 }, { "bunny", "깡총이", 1 }, { "cat", "야옹이", 1 },
	{ "pig", "꿀꿀이", 1 }, { "frog", "개굴이", 1 }, { "sprout", "새싹이", 1 }, { "mushroom", "버섯콩", 1 },
	{ "panda", "꼬마판다", 2 }, { "fox", "여우불", 2 }, { "penguin", "뒤뚱펭", 2 }, { "turtle", "거북성", 2 },
	{ "bee", "붕붕이", 2 }, { "cactus", "선인장군", 2 }, { "octopus", "먹물이", 2 }, { "pumpkin", "호박등", 2 },
	{ "sheep", "번개양", 3 }, { "icebear", "얼음곰", 3 }, { "ghost", "유령베개", 3 }, { "robot", "깡통로봇", 3 },
	{ "bat", "박쥐망토", 3 }, { "skull", "달그락뼈", 3 }, { "shark", "아기상어", 3 }, { "snake", "모래뱀", 3 },
	{ "golem", "용암골렘", 4 }, { "deer", "수정사슴", 4 }, { "hawk", "천둥매", 4 }, { "wolf", "눈보라늑대", 4 },
	{ "knight", "투구기사", 4 }, { "wizard", "마법모자", 4 },
	{ "dragon", "불꽃드래곤", 5 }, { "seadragon", "바다용", 5 }, { "lion", "황금사자", 5 }, { "shadow", "그림자용", 5 }, { "unicorn", "별빛유니콘", 5 },
	{ "whale", "구름고래", 6 }, { "phoenix", "태양불사조", 6 }, { "moon", "달토끼신", 6 },
	{ "titan", "태초의 거인", 7 }, { "emperor", "은하 황제", 7 },
}

local Monsters = { list = {} :: { Monster }, byId = {} :: { [string]: Monster }, order = {} :: { [string]: number } }
for i, row in ipairs(list) do
	local monster = { id = row[1], name = row[2], rarity = row[3] }
	Monsters.list[i] = monster
	Monsters.byId[monster.id] = monster
	Monsters.order[monster.id] = i
end

return Monsters
