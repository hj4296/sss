--!strict
-- ============================================================
--  펫 도감 데이터
--  한 줄 = 펫 한 마리:  이름 | 몸 종류 | 색1,색2,색3 | 꾸미기 옵션들
--  새 펫을 추가하려면 원하는 등급 목록에 줄을 하나 추가하면 됩니다.
--  (이름으로 저장되기 때문에, 이미 있는 펫의 이름은 바꾸지 마세요)
--
--  몸 종류: quad biped bird blob fish bug serp crab turtle ghost golem dragon cube octo dino orb
-- ============================================================
local Config = require(script.Parent.Config)

local LISTS: { [number]: string } = {}

-- 1. 일반 (42)
LISTS[1] = [[
강아지|quad|C98A52,F4DFB8,6E4324|ears=flop tail=up face=snout pat=belly
고양이|quad|F2A65A,FFF1DC,D9782D|ears=cat tail=thin face=whisker pat=stripe
토끼|quad|F4F1EC,FFC4D2,E8DFD6|ears=bunny tail=puff face=whisker
병아리|bird|FFE066,FFB02E,FFD23F|hat=tuft face=beak
아기돼지|quad|FFB3C1,FF8FA6,F2748F|ears=pig tail=curl face=pig
젖소|quad|F7F7F2,3B3B40,FFB7C0|ears=flop horn=small tail=thin face=pig pat=patch
양|quad|FBF7EE,57504C,E6DFD0|ears=flop back=wool face=dark
오리|bird|FDFDF8,FFA62B,E9E4D4|face=bill
생쥐|quad|A7A9B5,F2B8C6,8B8D99|ears=big tail=thin face=whisker
개구리|blob|63C74D,CFF09E,3E8948|eyes=pop face=wide legs
햄스터|biped|E9A860,FFF3DD,C77F3B|ears=round pat=belly face=whisker
다람쥐|biped|B5652B,F4D3A3,7C3F16|ears=cat tail=fluffy pat=belly
고슴도치|quad|D9B58B,7A5A42,54392A|back=spikes face=snout
지렁이|serp|E58F8F,F4B6B0,C96B72|plain
달팽이|blob|E8C694,B5713D,8A4F25|back=snail eyes=stalk
무당벌레|bug|E43B44,2A2A33,FFFFFF|pat=spot hat=ant
꿀벌|bug|FFC93C,33302E,DFF6FF|wing=bee pat=stripe hat=ant
개미|bug|7A3B2E,5B2A20,C0634B|hat=ant
두더지|quad|6F5B54,F2A7A0,4A3B36|face=snout claws
참새|bird|A8754A,F2E2C8,6B4528|wing=bird face=beak tail=feather1
비둘기|bird|9DA9BA,6C7A90,5EC2A8|wing=bird face=beak tail=feather1
금붕어|fish|FF8C2B,FFD28A,F25C1F|tail=fish
올챙이|fish|4B5A52,7F9284,2E3A35|tail=thinfish
새끼염소|quad|E9DFD0,B89B7A,8A6E50|ears=long horn=goat face=beard tail=puff
당나귀|quad|9A8F8A,E5DCD3,5B524E|ears=bunny tail=thin face=snout
새끼오소리|quad|5C5F68,F4F4F4,2F3138|ears=round face=mask tail=fluffy
도마뱀|quad|8BBF4F,D8E8A0,5E8F2F|tail=lizard legs=low
꽃게|crab|F26B4E,FFD0B0,C8432B|plain
당근이|cube|FF8A2A,49B04C,E06A12|hat=leaf legs
감자돌이|cube|C79A5E,A87A42,8A5F30|hat=sprout legs
버섯돌이|cube|F5E6CF,E0413B,FFFFFF|hat=mushroom legs
돌멩이|cube|9AA0A8,7B818A,C2C7CD|legs eyes=sleepy
흙덩이|cube|8B5E3C,5FAE46,6D4528|hat=sprout legs
통나무|cube|9C6B3F,E2B77E,6E4826|hat=sprout legs pat=ringwood
물방울|blob|6EC6FF,C7ECFF,3A9BE0|hat=drop
젤리|blob|FF8AC2,FFD0E6,E85CA0|plain
푸딩|blob|FFE29A,A65A1E,FFF4CF|hat=pudding
식빵이|cube|F0C27B,FFF0CF,B97A3A|legs pat=bread
참외|cube|FFD93B,FFF8C4,E0B010|hat=leaf legs pat=stripe
거북이|turtle|7BC46B,8A6A3E,5D4526|plain
메추라기|bird|B09372,EFE0C4,6E5640|hat=tuft face=beak pat=spot
벽돌이|cube|C65A42,E9D9C8,8F3A2A|legs pat=brick eyes=angry
]]

-- 2. 희귀 (38)
LISTS[2] = [[
여우|quad|F2792B,FFF4E4,43281A|ears=cat tail=fluffy face=snout pat=socks
늑대|quad|7D8798,DDE3EA,4A5262|ears=cat tail=fluffy face=snout pat=belly eyes=angry
곰|biped|8A5A36,D9B48A,5E3A20|ears=round pat=belly face=snout
판다|biped|F8F8F4,2C2C33,8FCB6B|ears=round face=mask pat=socks
코알라|biped|A3ACB8,F0F2F4,6D7684|ears=big pat=belly face=bignose
펭귄|bird|2F3E5C,FFFFFF,FFA927|pat=belly face=beak wing=flip
부엉이|bird|8C6444,E9D2A8,FFC93C|ears=cat face=beak wing=bird eyes=big
너구리|quad|8C8378,3A3430,D8CFC0|ears=round tail=ring face=mask
원숭이|biped|8B5A3C,F0C9A0,5C3722|ears=big tail=curl pat=belly
사슴|quad|C08552,F7E6CC,7A4E2A|ears=long horn=antler tail=puff pat=spot legs=high
얼룩말|quad|F8F8F8,2A2A30,CFCFD6|ears=long tail=thin pat=stripe back=mane legs=high
기린|quad|FFCB52,A8642A,FFF0C4|ears=long horn=small tail=thin pat=spot neck legs=high
코끼리|quad|94A3B8,CBD5E1,F8FAFC|ears=elephant face=trunk tail=thin
하마|quad|9C7F9E,E5B8C4,6F5672|ears=round face=pig legs=low
코뿔소|quad|8E959E,C5CAD0,F5EFE0|ears=long horn=rhino face=snout
악어|quad|4E8A3A,C8DC94,2F5C22|tail=lizard back=spikes face=croc legs=low
수달|biped|84583A,E9CFAE,54351F|ears=round tail=beaver pat=belly face=whisker
비버|biped|9C6236,DDB483,4B3324|ears=round tail=beaver face=teeth
앵무새|bird|F0433A,2E8BE8,FFD02E|wing=bird face=beak hat=tuft tail=feather
플라밍고|bird|FF8FB8,FFC9DC,33262B|wing=bird face=beak neck legs=high
문어|octo|E85A8A,FFB3CC,B8356A|plain
해파리|octo|9FD8FF,E6C7FF,6FA8F5|hat=dome glow
복어|fish|F7D154,FFF8DC,C99A1E|back=spikes tail=fish
가재|crab|D8352A,FF9A76,9C1F18|tail=lobster
나비|bug|3C3C4A,4FB7FF,FFE46B|wing=fly hat=ant
장수풍뎅이|bug|6B3E24,3F2416,A86B3C|horn=beetle
사슴벌레|bug|2F2B33,57505E,8A3B3B|horn=stag
전갈|bug|C98A3A,8A5620,F0C070|tail=scorpion claws
선인장|cube|4FAE56,2F7E3C,FF7FB0|hat=flower legs back=spikes arms
옥수수|cube|FFD84A,6CBF4B,F2B81C|hat=leaf legs pat=grid
수박이|cube|3FA34D,1F6B33,FF5A64|hat=leaf legs pat=stripe
도넛|cube|F7B9D7,D99A5B,8ADFFF|hat=ring legs pat=sprinkle
석탄이|cube|3A3B44,23242B,FF8A3C|legs eyes=glow pat=crack
소금결정|cube|F4FAFF,CFE6F5,A9CBE2|hat=crystal legs
눈사람|biped|FFFFFF,FF8A2A,E43B44|hat=top face=carrot back=scarf
허수아비|biped|D9A441,8C5A2B,3F7CC4|hat=straw arms
광부 두더지|biped|6E5A52,F2A7A0,FFCB2E|hat=miner face=snout claws back=pack
청개구리|blob|3FD07A,E4FFC2,FF6B3D|eyes=pop face=wide legs hat=sprout
]]

-- 3. 에픽 (34)
LISTS[3] = [[
사자|quad|E9A23B,FFE3AE,9C4F1A|face=mane tail=tuft ears=round
호랑이|quad|FF8E2B,FFF5E6,2D2622|ears=round tail=thin pat=stripe face=snout eyes=angry
흑표범|quad|2E2A3E,57507A,B388FF|ears=cat tail=thin eyes=glow
북극곰|quad|F5FAFF,C4DDF0,5BB8F0|ears=round face=snout back=ice
유령|ghost|F2F0FF,C9BEFF,8D7BE8|face=wide
호박유령|ghost|FF8A1F,5B2C82,FFD23F|hat=pumpkin eyes=glow
미라|biped|E8DDBB,BCA97A,58E0C0|pat=wrap eyes=glow
좀비|biped|7FB069,4C6FA5,3D5A33|pat=patch arms hat=hair
해골|biped|F4F1E4,2B2A33,C9C3AC|pat=ribs eyes=glow
외계인|biped|86E36B,C7F7B0,3C2A6B|hat=ant eyes=big
로봇|biped|B8C4D4,4A5A70,39D0FF|hat=ant eyes=visor pat=panel arms
로봇강아지|quad|D5DEE9,5B6B82,FF5C7A|ears=cat tail=antenna eyes=visor pat=panel
박쥐|bird|4A3A66,8A6AB8,FF6B8A|wing=bat ears=cat face=fang
상어|fish|6C88A8,F2F6FA,48607C|tail=shark back=fin face=teeth eyes=angry
돌고래|fish|4FB0E8,E8F8FF,2C86C4|tail=shark back=fin
범고래|fish|23252F,FFFFFF,5A6070|tail=shark back=fin pat=belly
해마|serp|FFB84A,FF7F50,FFE7A8|back=fin hat=crownlet
코브라|serp|5FA845,E8D86A,2F5E26|hood face=fang
공작|bird|1F6FD0,18B89A,FFD24A|wing=bird face=beak tail=peacock hat=tuft
독수리|bird|6B4A30,FFFFFF,FFB627|wing=eagle face=beak tail=feather1 eyes=angry
아기공룡|dino|7ED06A,F4F0B2,3F9148|back=plates tail=lizard
트리케라톱스|quad|6FA8C9,F2D7A8,C76B4A|horn=tri tail=lizard hat=frill
스테고|quad|9CB84C,E8792B,5E7A28|back=plates tail=lizard legs=low
수정 달팽이|blob|BFA6FF,8C52FF,E8DBFF|back=crystal eyes=stalk glow
이끼 골렘|golem|8C9488,5FA048,C9D6A8|hat=sprout
모래 골렘|golem|E2BE7A,B98A42,58C8E8|eyes=glow
종유석 게|crab|B7A48C,8C7A64,E8DCC8|back=crystal
광산 수레|cube|8A5A34,6C737E,FFCB2E|hat=ore wheels pat=plank
보물상자|cube|A8652E,FFCB2E,6B3B16|hat=chest legs pat=lock
마법 모자|cube|5A37A8,FFD23F,3A2278|hat=wizard legs pat=star
컵케이크|cube|FFC2DD,C77F45,FF4B6B|hat=icing legs
도깨비불|ghost|58B8FF,D6F2FF,2470E8|hat=flame glow
꼬마 마녀|biped|3A2A5C,F3CFA8,9C5CFF|hat=wizard back=cape pat=robe
늪 도롱뇽|quad|FF8FA8,FFD7DF,E0526E|face=gills tail=lizard legs=low
]]

-- 4. 레전더리 (30)
LISTS[4] = [[
유니콘|quad|FFFFFF,FFB0E0,9ADCFF|ears=long horn=uni back=mane tail=rainbow legs=high
페가수스|quad|F4F9FF,9CC8FF,FFD86B|ears=long wing=angel back=mane tail=long legs=high
그리핀|quad|D69A4A,FFFFFF,8A5222|wing=eagle face=beak tail=tuft ears=cat
불여우|quad|FF6A1F,FFE08A,C22A0A|ears=cat tail=flame face=snout back=flame
얼음여우|quad|BFEBFF,FFFFFF,4FB4F0|ears=cat tail=fluffy face=snout back=ice glow
아기 용|dragon|4CC35A,F8E08A,2A7E3A|horn=dragon wing=dragon tail=lizard pat=belly
바위 용|dragon|8F8A84,C9B28A,5E5A56|horn=ram wing=dragon tail=lizard back=spikes pat=belly
황금 거북|turtle|FFD24A,C88A10,FFF3B0|back=crystal
폭탄 게|crab|3A3D48,FF5A36,FFD23F|back=bomb
번개 쥐|quad|FFE03A,3A3020,FF8A2A|ears=bunny tail=bolt pat=stripe back=spikes
용암 슬라임|blob|FF6A1A,FFD24A,8A1F0A|hat=flame pat=crack glow
은하 해파리|octo|7A5CFF,FF8AE8,58E8FF|hat=dome glow orbit=star
티라노|dino|B5493A,F2C79A,6E2018|tail=lizard back=spikes face=teeth eyes=angry
프테라노돈|bird|C88A5A,F2DDB8,7A4A2A|wing=dragon face=longbeak hat=crest
기사 곰|biped|8A5A36,C8D0DC,E4B23A|ears=round hat=helm pat=armor back=cape
닌자 고양이|biped|2B2D3A,E43B44,F2D8B8|ears=cat tail=thin eyes=ninja back=sword
해적 앵무|bird|27B36A,E43B44,FFD23F|wing=bird face=beak hat=pirate tail=feather
우주 비행사|biped|F2F5FA,FF8A2A,2A3A66|hat=space back=tank pat=panel
제트 펭귄|bird|2A3550,FFFFFF,FF5A3C|pat=belly face=beak wing=flip back=jet
크리스탈 사슴|quad|C9F2FF,7AD0FF,E4A8FF|horn=crystal ears=long tail=puff legs=high glow
태엽 병정|biped|C8402E,F2C94C,2E4A8A|hat=top pat=armor back=key
얼음 골렘|golem|A8E0FF,F2FCFF,4AA0E8|hat=crystal back=ice
마그마 골렘|golem|4A3A3A,FF7A1F,FFD24A|hat=flame pat=crack eyes=glow
전기 뱀장어|serp|2A6AE0,FFF04A,7AE8FF|back=fin glow orbit=bolt
벚꽃 사슴|quad|F6D8C0,FF9AC8,A8643A|horn=blossom ears=long tail=puff legs=high pat=spot
왕 개구리|blob|4AB84A,F2E88A,E43B44|eyes=pop face=wide legs hat=crown back=cape
심해 아귀|fish|2E3350,6AF0E0,8A5CC8|face=teeth hat=lure tail=fish glow
사막 스핑크스|quad|E8BE6A,2A6AC8,FFE9A8|hat=pharaoh tail=tuft back=saddle
무지개 나비|bug|FFFFFF,FF6AB8,58D8FF|wing=rainbow hat=ant glow
다이너마이트|cube|E8403A,FFF0D0,FFB81F|hat=fuse legs pat=band orbit=fire
]]

-- 5. 신화 (26)
LISTS[5] = [[
피닉스|bird|FF5A1F,FFD23F,C81F0A|wing=flame face=beak tail=phoenix hat=flame orbit=fire
구미호|quad|FFF2E8,FF6A5A,FFD27A|ears=cat tail=nine face=snout back=flame
켈베로스|quad|2E2A33,FF4A2A,6B5A6B|ears=cat heads tail=flame eyes=glow back=spikes
히드라|dragon|2E8A6A,C8F08A,8A2AC8|heads horn=dragon tail=lizard wing=dragon
크라켄|octo|5A2A8A,FF7AB0,2A1048|eyes=angry hat=crown back=spikes glow
불꽃 드래곤|dragon|E0301F,FFC83A,7A0F0A|horn=dragon wing=dragon tail=flame back=spikes pat=belly
빙하 드래곤|dragon|7AD0FF,FFFFFF,2A6AC8|horn=crystal wing=dragon tail=ice back=ice pat=belly
번개 늑대|quad|3A4A8A,FFF04A,8AE0FF|ears=cat tail=bolt back=bolt eyes=glow orbit=bolt
대지의 거북|turtle|5A7A4A,7A5A3A,A8D86A|back=island
미노타우로스|biped|7A4528,E8C89A,FFD24A|horn=bull pat=armor tail=tuft back=axe face=pig
메두사|serp|3FA86A,F2E07A,8A2A6A|hat=snakes hood eyes=glow
화산 골렘|golem|3A2A2E,FF5A1A,FFC23A|hat=volcano pat=crack eyes=glow orbit=rock
천둥새|bird|3A3A7A,FFE84A,7ACBFF|wing=eagle face=beak tail=feather hat=bolt orbit=bolt
백호|quad|F6FAFF,2A3A5A,6AC8FF|ears=round tail=long pat=stripe back=ice eyes=glow
저승 까마귀|bird|1E1A2A,8A3AE0,E0D0FF|wing=eagle face=beak hat=crown eyes=glow orbit=ghost
유성 토끼|quad|4A3A9A,FFD86A,FF8AD8|ears=bunny tail=meteor orbit=star back=star
기계 티라노|dino|8A98AE,FF3A4A,2E3646|tail=lizard back=cannon face=teeth eyes=visor pat=panel
황금 스카라브|bug|FFC92E,1F8A9A,FFF0A8|wing=scarab horn=beetle hat=sun orbit=star
인어 공주|biped|F8D0B0,2AC8B8,FF7A5A|tail=mermaid hat=crown pat=shellbra hairlong
늑대인간|biped|5A4A4A,C8B8A8,FF5A3A|ears=cat tail=fluffy face=snout eyes=glow claws pat=belly
뱀파이어|biped|F2E4EA,2A1A2E,E0203A|back=cape wing=bat face=fang hat=hair pat=armor eyes=glow
서리 거인|golem|D8F4FF,5AA8F0,FFFFFF|hat=crystal back=ice face=beard orbit=ice
모래 지렁이|serp|D8A85A,8A5A2A,FF6A4A|face=maw back=spikes orbit=rock
용암 거북|turtle|3A2A2A,FF6A1A,FFC83A|back=volcano eyes=glow
태풍 가오리|fish|3A6AB8,D8F0FF,7AE8FF|wing=manta tail=thinfish orbit=bolt glow
사신|ghost|2A2A38,E8E4F2,9A3AFF|hat=hood back=scythe eyes=glow orbit=ghost
]]

-- 6. 시크릿 (20)
LISTS[6] = [[
그림자 군주|biped|16141F,8A2AFF,FF3A8A|horn=devil back=cape wing=bat pat=armor eyes=glow hat=crown orbit=ghost
공허의 눈|orb|1A0F2E,C03AFF,FFFFFF|eyes=one wing=bat ring=2 orbit=cube
블랙홀 고래|fish|0F0F1E,FF8A2A,8A5AFF|tail=shark back=fin ring=2 orbit=planet glow
핏빛 드래곤|dragon|2A0A10,FF1F3A,FF8A6A|horn=dragon wing=dragon tail=devil back=spikes eyes=glow pat=crack orbit=fire
해골 드래곤|dragon|F0EAD8,3AE0A0,8A8068|horn=ram wing=bone tail=lizard eyes=glow pat=ribs orbit=ghost
네온 사이보그|biped|1E2230,2AF0FF,FF2AB8|hat=phone eyes=visor pat=panel back=jet arms orbit=cube
글리치 큐브|cube|101018,2AFF8A,FF2A6A|hat=glitch legs orbit=cube pat=glitch eyes=visor
심연의 크라켄|octo|0E1A2E,2AE0FF,6A2AE0|eyes=glow hat=crown back=crystal glow orbit=cube
용암 군주|golem|1E1214,FF4A0A,FFD23A|horn=devil hat=volcano pat=crack eyes=glow back=flame orbit=fire
달토끼|quad|E8ECFF,8A9AFF,FFE88A|ears=bunny tail=puff back=moon orbit=star hat=halo glow
시간의 부엉이|bird|3A2A1E,FFC83A,6AE8D8|ears=cat face=beak wing=eagle eyes=big back=clock ring=2
태고의 티라노|dino|2A1E3A,FF5AE0,8AFF6A|tail=lizard back=crystal face=teeth eyes=glow hat=crown pat=crack
수정 피닉스|bird|B8F0FF,FF8AF0,6AB8FF|wing=crystal face=beak tail=phoenix hat=crystal orbit=ice glow
황천 구미호|quad|1E1A2E,6A5AFF,FF5AC8|ears=cat tail=nine eyes=glow back=flame orbit=ghost
악몽의 광대|biped|F4F0F4,E01F4A,2AC86A|hat=jester face=clown pat=armor arms orbit=card eyes=glow
기계 거신|golem|4A5568,FFB81F,3AE0FF|hat=helm eyes=visor pat=panel back=cannon orbit=cube
독룡|serp|1E3A1E,8AFF2A,C82AFF|horn=dragon wing=bat face=fang back=spikes eyes=glow orbit=toxic
은하 늑대|quad|1E1A4A,8A6AFF,FFB0F8|ears=cat tail=galaxy back=star eyes=glow orbit=planet glow
얼어붙은 여왕|biped|D8EEFF,5A9AFF,FFFFFF|hat=crown back=cape pat=robe wing=crystal hairlong orbit=ice
저주받은 왕|biped|3E4A3E,FFC83A,8AFF5A|hat=crown back=cape pat=ribs eyes=glow back2=sword orbit=toxic
]]

-- 7. 이터널 (14)
LISTS[7] = [[
태양신 라|bird|FFB81F,FFF0B0,E84A0A|wing=angel4 face=beak hat=sun back=rays tail=phoenix orbit=fire ring=2
월광 여신|biped|E4E8FF,7A8AFF,FFF4C0|hat=halo back=moon wing=angel pat=robe hairlong orbit=star ring=2
세계수 사슴|quad|8A5A34,5AD06A,FFE88A|horn=tree ears=long tail=puff legs=high back=island orbit=leaf glow
천공 고래|fish|4A9AF0,FFFFFF,FFD86A|tail=shark wing=angel back=castle orbit=cloud ring=2
청룡|serp|1F8AE0,B8F4FF,FFD23A|horn=antler face=beard back=mane claws eyes=glow orbit=bolt ring=2 long
주작|bird|E81F2A,FFC23A,FF7A3A|wing=flame4 face=beak tail=phoenix hat=crown back=rays orbit=fire
현무|turtle|2A3A4A,4AE0C0,8AF0FF|back=crystalking tail=snake eyes=glow orbit=ice ring=2
황룡|dragon|FFC21F,FFF4C0,C86A0A|horn=antler wing=dragon tail=lizard back=mane pat=belly face=beard orbit=star ring=2
원소 군주|golem|5A4AE0,FF6A3A,3AF0C0|hat=crystal back=rays eyes=glow orbit=element ring=2 pat=crack
시공 드래곤|dragon|2A1E5A,3AF0E8,FF5AD0|horn=crystal wing=energy tail=galaxy back=clock eyes=glow orbit=planet ring=2
심판의 기사|biped|F0F4FA,FFC83A,3A6AE0|hat=helm wing=angel4 back=sword pat=armor eyes=glow orbit=sword ring=2
별의 고래|fish|2A1E6A,FFE06A,FF8AE8|tail=galaxy back=star wing=energy orbit=planet ring=2 glow hat=crown
영원의 불사조|bird|3AF0D0,FFFFFF,0A9A8A|wing=energy4 face=beak tail=phoenix hat=halo back=rays orbit=ice ring=2 glow
종말의 켈베로스|quad|1A0E14,FF2A4A,FFB03A|ears=cat heads tail=flame back=rays eyes=glow horn=devil orbit=fire ring=2
]]

-- 8. 디바인 (10)
LISTS[8] = [[
지구 핵의 심장|orb|FF7A1F,FFF4A8,FFFFFF|eyes=two wing=energy4 back=rays hat=crown orbit=element ring=3 glow
창조의 드래곤|dragon|FFFFFF,FFD23A,8AE8FF|horn=antler wing=angel6 tail=galaxy back=rays hat=halo face=beard orbit=planet ring=3 pat=belly
우주의 눈|orb|2A1E6A,FF8AF0,FFF4C0|eyes=one wing=angel6 back=rays hat=halo orbit=planet ring=3 glow
대천사 미카|biped|FFF8EC,FFD23A,8AD0FF|wing=angel6 hat=halo back=rays pat=robe orbit=sword ring=3 hairlong
태초의 거인|golem|FFF0C8,FFB01F,FF6A3A|hat=sun back=rays wing=energy4 eyes=glow orbit=element ring=3 pat=crack
은하를 삼킨 용|serp|1A1444,FF6AE8,6AF0FF|horn=antler wing=energy4 back=mane face=beard eyes=glow orbit=planet ring=3 long hat=crown
빛의 유니콘|quad|FFFFFF,FFE06A,FFA8F0|horn=uni wing=angel6 back=rays tail=rainbow hat=halo ears=long orbit=star ring=3 legs=high glow
시간의 지배자|biped|2A2244,FFD23A,6AF0E0|hat=crown wing=energy4 back=clockrays pat=robe eyes=glow orbit=cube ring=3
신수 백룡|dragon|F8FCFF,8ACBFF,FFE89A|horn=crystal wing=angel6 tail=phoenix back=rays hat=crown orbit=ice ring=3 pat=belly glow
만물의 왕 알황제|orb|FFF8E0,FFC21F,FF5A8A|eyes=two hat=kingcrown wing=angel6 back=rays arms orbit=star ring=3
]]

-- 로벅스 프리미엄 알 전용 펫 (확률 % 합계 = 100)
-- 이름 | 등급 | 확률% | 초당수익 | 몸 | 색 | 옵션
local PREMIUM = [[
루비 고양이|4|30|120|quad|F0304A,FFC2CC,FFD86A|ears=cat tail=thin back=crystal face=whisker hat=ribbon glow
사파이어 강아지|4|22|150|quad|2A6AF0,CFE4FF,FFD86A|ears=flop tail=up back=crystal face=snout hat=crown glow
에메랄드 토끼|4|16|190|quad|1FC87A,D4FFE4,FFD86A|ears=bunny tail=puff back=crystal hat=crown orbit=ice glow
솜사탕 유니콘|5|12|420|quad|FFC2EC,9AE0FF,FFF0A8|ears=long horn=uni wing=angel tail=rainbow back=mane legs=high orbit=star
네온 드래곤|5|8|520|dragon|1E1E38,2AF0C8,FF4AD0|horn=dragon wing=energy tail=bolt eyes=glow pat=belly orbit=cube
왕실 펭귄|5|5|650|bird|2A3A8A,FFFFFF,FFD23A|pat=belly face=beak wing=flip hat=kingcrown back=cape orbit=star
다이아 골렘|6|3.5|1600|golem|8AF0FF,FFFFFF,4AB8FF|hat=crystal back=crystal eyes=glow orbit=ice ring=2
홀로그램 호랑이|6|2|2200|quad|6A5AFF,FF8AE8,6AF8FF|ears=round tail=galaxy pat=stripe back=star eyes=visor orbit=cube ring=2 glow
무지개 불사조|7|1|7500|bird|FF5A8A,FFE04A,5AD0FF|wing=rainbow4 face=beak tail=phoenix hat=sun back=rays orbit=element ring=2 glow
로벅스 드래곤 킹|8|0.5|32000|dragon|FFD23A,FFFFFF,1FC87A|horn=antler wing=angel6 tail=galaxy back=rays hat=kingcrown face=beard orbit=star ring=3 pat=belly glow
]]

export type Pet = {
	name: string,
	rarity: number,
	index: number,
	body: string,
	colors: { Color3 },
	opts: { [string]: string },
	income: number,
	odds: number, -- 행운 1배일 때 1/odds 확률
	weight: number,
	premium: number?, -- 프리미엄 알 확률(%)
}

local PetData = {}
PetData.List = {} :: { Pet }
PetData.ByName = {} :: { [string]: Pet }
PetData.ByRarity = {} :: { { Pet } }
PetData.Premium = {} :: { Pet }

local function parseColors(text: string): { Color3 }
	local out = {}
	for _, hex in string.split(text, ",") do
		table.insert(out, Color3.fromHex(hex))
	end
	return out
end

local function parseOpts(text: string): { [string]: string }
	local out: { [string]: string } = {}
	for word in string.gmatch(text, "%S+") do
		local key, value = string.match(word, "^(%w+)=(%w+)$")
		if key and value then
			out[key] = value
		else
			out[word] = "1"
		end
	end
	return out
end

-- 보기 좋은 숫자로 반올림 (유효숫자 2자리)
local function nice(n: number): number
	local p = 10 ^ math.max(0, math.floor(math.log10(n)) - 1)
	return math.floor(n / p + 0.5) * p
end

local function add(pet: Pet)
	assert(not PetData.ByName[pet.name], "펫 이름이 겹칩니다: " .. pet.name)
	table.insert(PetData.List, pet)
	PetData.ByName[pet.name] = pet
end

for rarityId, rarity in Config.Rarities do
	local list: { Pet } = {}
	local lines: { string } = {}
	for line in string.gmatch(LISTS[rarityId], "[^\n]+") do
		table.insert(lines, line)
	end
	local count, sum = #lines, 0
	local baseChance = if rarityId == 1 then 0.75 else rarity.base
	for i, line in lines do
		local f = string.split(line, "|")
		local t = (i - 1) / math.max(1, count - 1)
		local weight = 1 - 0.75 * t -- 뒤에 있는 펫일수록 희귀하고 돈을 더 번다
		sum += weight
		table.insert(list, {
			name = f[1],
			rarity = rarityId,
			index = i,
			body = f[2],
			colors = parseColors(f[3]),
			opts = parseOpts(f[4] or ""),
			income = nice(rarity.income[1] * (rarity.income[2] / rarity.income[1]) ^ t),
			odds = 1,
			weight = weight,
		})
	end
	for _, pet in list do
		pet.odds = nice(sum / (baseChance * pet.weight))
		add(pet)
	end
	PetData.ByRarity[rarityId] = list
end

do
	local i = 0
	for line in string.gmatch(PREMIUM, "[^\n]+") do
		i += 1
		local f = string.split(line, "|")
		local percent = tonumber(f[3]) :: number
		local pet: Pet = {
			name = f[1],
			rarity = tonumber(f[2]) :: number,
			index = i,
			body = f[5],
			colors = parseColors(f[6]),
			opts = parseOpts(f[7]),
			income = tonumber(f[4]) :: number,
			odds = nice(100 / percent),
			weight = percent,
			premium = percent,
		}
		add(pet)
		table.insert(PetData.Premium, pet)
	end
end

local function pickWeighted(list: { Pet }, rng: Random): Pet
	local sum = 0
	for _, pet in list do
		sum += pet.weight
	end
	local r = rng:NextNumber() * sum
	for _, pet in list do
		r -= pet.weight
		if r <= 0 then
			return pet
		end
	end
	return list[1]
end

-- 등급별 확률표로 펫 뽑기
function PetData.roll(chances: { number }, rng: Random): Pet
	local r = rng:NextNumber()
	for i = #chances, 1, -1 do
		r -= chances[i]
		if r <= 0 then
			return pickWeighted(PetData.ByRarity[i], rng)
		end
	end
	return pickWeighted(PetData.ByRarity[1], rng)
end

function PetData.rollPremium(rng: Random): Pet
	return pickWeighted(PetData.Premium, rng)
end

return PetData
