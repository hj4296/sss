from lib2 import *
import r0,r1,r2
N0=('골든 리트리버','고양이','곰','젖소','말','코끼리'); N2=('상어','골렘','예티','미노타우로스','티라노사우루스','황소'); N1=('닭','부엉이','벨로시랩터','히드라')
PETS=[p for p in r0.PETS if p[0] in N0]+[p for p in r1.PETS if p[0] in N1]+[p for p in r2.PETS if p[0] in N2]; CLS=L
