import json
M='models/'
props=[
 # name, model, ppm, yaw, pitch, light
 ('far_pagoda5', 'fiveTierPagoda.glb', 7, 0, 6, 'moon'),
 ('far_pagoda3', 'tieredPagoda.glb', 7, 20, 6, 'moon'),
 ('far_bell', 'templeBellTower.glb', 7, 30, 6, 'moon'),
 ('far_hall', 'buddhistTempleHall.glb', 7, 0, 6, 'moon'),
 ('mid_hall', 'buddhistTempleHall.glb', 12, 0, 7, 'moon'),
 ('mid_bell', 'templeBellTower.glb', 12, 30, 7, 'moon'),
 ('mid_tree', 'cherryBlossomTree.glb', 12, 0, 7, 'moon'),
 ('mid_shrine', 'smallShrineHall.glb', 12, 0, 7, 'moon'),
 ('mid_torii', 'toriiGate.glb', 12, 0, 5, 'moon'),
 ('mid_pagoda3', 'tieredPagoda.glb', 12, 20, 7, 'moon'),
 ('near_torii', 'toriiGate.glb', 22, 0, 3, 'warm'),
 ('near_lantern', 'andonFloorLantern.glb', 26, 30, 8, 'warm'),
 ('near_tree', 'cherryBlossomTree.glb', 20, 0, 5, 'moon'),
 ('boss_hall', 'buddhistTempleHall.glb', 19, 0, 7, 'moon'),
 ('boss_pagoda5', 'fiveTierPagoda.glb', 11, 0, 6, 'moon'),
]
jobs=[dict(out=f'out/props/{n}.png', url=M+m, ppm=p, yaw=y, pitch=pi, light=l) for n,m,p,y,pi,l in props]
json.dump(jobs, open('jobs_props.json','w'), indent=0)
print(len(jobs))
