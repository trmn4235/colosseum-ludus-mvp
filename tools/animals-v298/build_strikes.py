"""Sample contact markers from the shipped skeletons at their actual strike frames."""
import argparse
from glb import Model, Path, json, np

STRIKES={
 'lion':{
    'swipe':('Pençe savuruşu',(.23,.47),43,(0,.07,.09),.21,1.63,31,.32,'legs'),
    'bite':('Atılarak ısırık',(.23,.39),38,(0,-.07,.22),.2,1.80,35,.60,'chest')},
 'tiger':{
    'bite':('Yere yakın ısırık',(.41,.58),25,(0,.08,.06),.26,1.65,31,.56,'legs'),
    'swipe':('Pençe darbesi',(.44,.66),36,(0,.10,.08),.24,1.50,35,.32,'legs')},
 'jaguar':{
    'swipe':('Çapraz pençe',(.23,.45),145,(0,.04,.10),.23,1.27,28,.48,'legs'),
    'bite':('Yakın ısırık',(.34,.56),56,(0,-.08,.16),.20,1.53,33,.68,'chest')},
 'bear':{
    'swipe':('Çift pençe darbesi',(.69,1.24),52,(0,0,.13),.48,1.96,47,.36,'chest'),
    'charge':('Koşarak saldırı',(.39,.72),52,(0,.06,.13),.36,2.37,39,.68,'chest')},
 'boar':{
    'charge':('Dişlerle hücum',(.46,.87),4,(0,-.06,.22),.29,2.33,34,1.50,'legs'),
    'bite':('Kısa diş darbesi',(.39,.62),4,(0,-.05,.20),.27,1.30,27,.30,'legs')},
 'elephant':{
    'trunkWhip':('Hortum darbesi',(1.05,1.46),43,(0,0,0),.50,2.72,51,.13,'chest'),
    'sweep':('Yatay hortum savuruşu',(.69,.96),43,(0,0,0),.48,2.86,39,.28,'chest'),
    'charge':('Başla hücum',(.34,.63),26,(0,-.12,.47),.52,2.60,45,.82,'chest')},
}

def build(models):
    result={}
    for animal,entries in STRIKES.items():
        m=Model(models/(animal+'.glb'))
        result[animal]={}
        for key,(name,window,bone,offset,radius,reach,damage,lunge,region) in entries.items():
            start,end=window
            times=np.linspace(start,end,max(3,round((end-start)*36)+1))
            tracks=m.tracks(key,times)
            samples=[m.worlds(m.pose(tracks,i))[bone,:3,3]+offset for i in range(len(times))]
            result[animal][key]=dict(name=name,start=start,end=end,duration=round(m.duration(key),5),
                                     samples=np.round(samples,4).tolist(),radius=radius,reach=reach,
                                     damage=damage,lunge=lunge,region=region)
    return result

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('models',type=Path)
    p.add_argument('output',type=Path)
    args=p.parse_args()
    args.output.write_text('/* Generated from the arena GLBs by tools/animals-v298/build_strikes.py. */\n'
                           'globalThis.ArenaAnimalStrikesV298='+json.dumps(build(args.models),ensure_ascii=False,
                                                                            separators=(',',':'))+';\n')
