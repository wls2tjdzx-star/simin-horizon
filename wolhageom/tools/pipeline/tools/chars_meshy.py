"""Meshy 캐릭터 → 도트 아틀라스: python3 tools/chars_meshy.py jobs|spec <names...>
anims: name -> (clip 파일, [시간들], loop, 추가옵션)"""
import json, sys
SW = dict(dir=[0.68, 0, 0.73], pos=[-0.02, 0.08, 0.02])  # 엄지 쪽으로 칼날 (손 메시에서 계산)
H = 'models/meshy/hero_'; B = 'models/meshy/boss_'
def span(t0, t1, n, loop):
    return [round(t0 + (t1 - t0) * i / (n if loop else max(1, n - 1)), 3) for i in range(n)]
CHARS = {
 'hero': dict(w=96, h=72, ppm=24, yaw=75, pitch=6, light='moon', colors=26, outline=[12, 8, 22],
   box=[[-2, -0.05, -2], [2, 2.95, 2]], sword=SW,
   grade={"sat": 1.25, "con": 1.12, "bri": 28}, rim=[[170, 205, 255], 0.68],
   anims={
    'idle': ('idle', span(0, 1.67, 6, 1), 1, {}),
    'run': ('run', span(0, 0.633, 8, 1), 1, {}),
    'rise': ('jump', [1.75, 1.85], 1, {'pinY': 0}),
    'fall': ('jump', [2.2, 2.3], 1, {'pinY': 0}),
    'land': ('jump', [2.4, 2.55], 0, {}),
    'atk1': ('charged', [0.95, 1.12, 1.2, 1.3, 1.45], 0, {}),
    'atk2': ('combo', [1.3, 1.45, 1.55, 1.65, 1.8], 0, {}),
    'atk3': ('combo', [2.1, 2.25, 2.35, 2.45, 2.6, 2.8], 0, {}),
    'dash': ('run', [0.08, 0.24, 0.4, 0.56], 0, {'tilt': 20}),
    'hurt': ('hit', [0.12, 0.3, 0.45], 0, {}),
    'die': ('die', [0.3, 0.55, 0.8, 1.0, 1.2, 1.45, 1.7, 2.0], 0, {}),
    'skill': ('charged', [0.6, 0.8, 1.0, 1.15, 1.2, 1.3, 1.45, 1.65], 0, {}),
    'air': ('charged', [1.1, 1.2, 1.3, 1.4], 0, {}),
   }),
 'boss': dict(w=112, h=112, ppm=40, yaw=-75, pitch=6, light='warm', colors=30, outline=[22, 6, 16],
   box=[[-1.4, -0.05, -1.4], [1.4, 2.75, 1.4]], sword=None,
   grade={"sat": 1.12, "con": 1.1, "bri": 10}, rim=[[255, 200, 170], 0.45],
   anims={
    'idle': ('idle', span(0, 1.867, 6, 1), 1, {}),
    'float': ('idle', span(0, 1.867, 6, 1), 1, {}),
    'cast': ('cast', [0.6, 0.75, 0.9, 1.05], 1, {}),
    'raise': ('charge', [0.3, 0.6, 1.2, 1.8, 1.95, 2.1], 0, {}),
    'shoot': ('cast', [0.75, 0.9, 1.05, 1.2, 1.35], 0, {}),
    'claw': ('charge', [1.2, 1.8, 1.9, 2.0, 2.1, 2.3], 0, {}),
    'hurt': ('hit', [0.15, 0.3, 0.45], 0, {}),
    'die': ('die', [0.3, 0.6, 0.9, 1.05, 1.2, 1.4, 1.7, 2.1], 0, {}),
   }),
}
if __name__ == '__main__':
    mode = sys.argv[1]; names = sys.argv[2:] or list(CHARS)
    if mode == 'jobs':
        jobs = []
        for nm in names:
            c = CHARS[nm]; pre = H if nm == 'hero' else B
            for an, (clip, ts, loop, extra) in c['anims'].items():
                for i, t in enumerate(ts):
                    j = dict(out=f'out/meshy/{nm}/{an}_{i}.png', url=pre + clip + '.glb', skinned=True, clip=0, time=t, w=c['w'], h=c['h'], ppm=c['ppm'],
                             yaw=c['yaw'], pitch=c['pitch'], light=c['light'], box=c['box'], inPlace='mixamorigHips')
                    if c['sword']: j['sword'] = c['sword']
                    j.update(extra); jobs.append(j)
        json.dump(jobs, open('jobs_meshy.json', 'w')); print(len(jobs), 'jobs')
    else:
        for nm in names:
            c = CHARS[nm]; items = []
            for an, (clip, ts, loop, extra) in c['anims'].items():
                for i in range(len(ts)):
                    items.append(dict(name=f'{an}_{i}', src=f'out/meshy/{nm}/{an}_{i}.png', colors=c['colors'], outline=c['outline'], group=nm, grade=c['grade'], rim=c['rim']))
            json.dump(dict(atlas=f'out/atlas/{nm}', items=items, maxw=512), open(f'spec_m_{nm}.json', 'w'))
            print(nm, len(items))
