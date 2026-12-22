"""Character sprite pipeline: python3 tools/chars.py jobs|spec <charnames...>"""
import json, sys, os
CHARS = {
 'hero': dict(model='models/mannequinMedium.glb', w=64, h=64, ppm=23.7, yaw=90, pitch=6, light='moon', colors=24, outline=[16,10,26],
   box=[[-1.35,0,-1.35],[1.35,2.7,1.35]], anims={
    'idle':['Idle_A',0,1.07,6,1], 'run':['Running_A',0,0.8,8,1], 'rise':['Jump_Start',0.40,0.55,2,0], 'fall':['Jump_Idle',0.2,0.8,2,1],
    'land':['Jump_Land',0,0.3,2,0], 'atk1':['Melee_1H_Attack_Slice_Diagonal',0.15,0.75,5,0], 'atk2':['Melee_1H_Attack_Slice_Horizontal',0.25,0.95,5,0],
    'atk3':['Melee_1H_Attack_Jump_Chop',0.35,1.15,6,0], 'dash':['Dodge_Forward',0,0.4,4,0], 'hurt':['Hit_A',0,0.5,3,0],
    'die':['Death_A',0,0.8,6,0], 'skill':['Melee_2H_Attack_Spin',0.2,1.6,8,0], 'air':['Melee_1H_Attack_Slice_Horizontal',0.25,0.95,4,0]}),
 'fox': dict(model='models/redFox.glb', w=56, h=40, ppm=30, yaw=90, pitch=6, light='moon', colors=16, outline=[20,8,14],
   box=[[-0.93,0,-0.93],[0.93,1.33,0.93]], anims={
    'idle':['Idle',0,2.0,4,1], 'run':['Run',0,0.8,6,1], 'walk':['Walk',0,1.2,6,1]}),
 'bossph': dict(model='models/mannequinMedium.glb', w=112, h=112, ppm=40, yaw=-90, pitch=6, light='warm', colors=28, outline=[24,6,18],
   box=[[-1.4,0,-1.4],[1.4,2.8,1.4]], anims={
    'idle':['Idle_B',0,2.1,6,1], 'cast':['Ranged_Magic_Spellcasting',0,0.67,4,1], 'raise':['Ranged_Magic_Raise',0,2.1,6,0],
    'shoot':['Ranged_Magic_Shoot',0,0.93,5,0], 'claw':['Melee_Dualwield_Attack_Slice',0.1,1.0,6,0], 'hurt':['Hit_B',0,0.6,3,0],
    'die':['Death_B',0,2.6,8,0], 'float':['Skeletons_Idle',0,4.2,6,1]}),
}
def frames(c):
    for an,(clip,t0,t1,n,loop) in c['anims'].items():
        for i in range(n):
            t = t0 + (t1-t0)*(i/(n if loop else max(1,n-1)))
            yield an,i,clip,t
if __name__=='__main__':
    mode=sys.argv[1]; names=sys.argv[2:] or list(CHARS)
    if mode=='jobs':
        jobs=[]
        for nm in names:
            c=CHARS[nm]
            for an,i,clip,t in frames(c):
                jobs.append(dict(out=f'out/chars/{nm}/{an}_{i}.png',url=c['model'],skinned=True,clip=clip,time=t,w=c['w'],h=c['h'],ppm=c['ppm'],
                                 yaw=c['yaw'],pitch=c['pitch'],light=c['light'],box=c['box']))
        json.dump(jobs,open('jobs_chars.json','w')); print(len(jobs),'jobs')
    else:
        for nm in names:
            c=CHARS[nm]; items=[]
            for an,i,clip,t in frames(c):
                items.append(dict(name=f'{an}_{i}',src=f'out/chars/{nm}/{an}_{i}.png',colors=c['colors'],outline=c['outline'],group=nm,grade={"sat":1.1,"con":1.08}))
            json.dump(dict(atlas=f'out/atlas/{nm}',items=items,maxw=512),open(f'spec_{nm}.json','w'))
            anims={an:dict(n=v[3],loop=v[4]) for an,v in c['anims'].items()}
            json.dump(anims,open(f'out/atlas/{nm}_anims.json','w'))
