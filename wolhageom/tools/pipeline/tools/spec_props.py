import json, glob, os
FAR=[38,40,84,0.55]; MID=[44,40,86,0.28]; BOSS=[40,34,80,0.12]
items=[]
for f in sorted(glob.glob('out/props/*.png')):
    n=os.path.basename(f)[:-4]
    if n.startswith('far_'): items.append(dict(name=n,src=f,fade=FAR,colors=12,outline=None,grade={"sat":0.6}))
    elif n.startswith('mid_'): items.append(dict(name=n,src=f,fade=MID,colors=20,outline=[22,16,40],grade={"sat":0.85}))
    elif n.startswith('boss_'): items.append(dict(name=n,src=f,fade=BOSS,colors=28,outline=[18,12,30]))
    else: items.append(dict(name=n,src=f,fade=None,colors=24,outline=[18,10,24]))
json.dump(dict(atlas='out/atlas/props',items=items),open('spec_props.json','w'))
