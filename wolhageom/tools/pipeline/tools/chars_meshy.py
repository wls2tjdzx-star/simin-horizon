"""Meshy 캐릭터 → 도트 아틀라스: python3 tools/chars_meshy.py jobs|spec <names...>
anims: name -> (clip 파일, [시간들], loop, 추가옵션)"""
import json, sys
SW = dict(dir=[0.68, 0, 0.73], pos=[-0.02, 0.08, 0.02])  # 엄지 쪽으로 칼날 (손 메시에서 계산)
H = 'models/meshy/hero_'; B = 'models/meshy/boss_'
CLUB = dict(kind='club', dir=[0.68, 0, 0.73], pos=[-0.02, 0.06, 0.02], len=1.15)
CLUB_REST = dict(kind='club', dir=[0.95, 0, 0.3], pos=[-0.02, 0.06, 0.02], len=1.15)
DARK = dict(kind='dark', dir=[0.68, 0, 0.73], pos=[-0.02, 0.08, 0.02])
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
 'dok': dict(w=144, h=128, ppm=38, yaw=75, pitch=6, light='moon', colors=30, outline=[24, 6, 10],
   box=[[-2.2, -0.05, -2.2], [2.2, 3.3, 2.2]], sword=CLUB,
   grade={"sat": 1.18, "con": 1.12, "bri": 22}, rim=[[255, 210, 160], 0.55],
   anims={
    'idle': ('idle', span(0, 1.67, 6, 1), 1, {'sword': CLUB_REST}),
    'run': ('run', span(0, 0.633, 8, 1), 1, {}),
    'swing': ('hammer', [0.55, 0.8, 1.05, 1.2, 1.3, 1.4, 1.5, 1.62], 0, {}),
    'slam': ('slam', [0.4, 0.8, 1.2, 1.4, 1.55, 1.7, 1.85, 2.1, 2.5], 0, {}),
    'crouch': ('jump', [1.3, 1.5], 0, {}),
    'leap': ('jump', [1.76, 1.95, 2.05], 0, {'pinY': 0}),
    'drop': ('jump', [2.2, 2.35], 0, {'pinY': 0}),
    'land': ('jump', [2.55, 2.64, 2.8, 3.0], 0, {}),
    'hurt': ('hit', [0.12, 0.3, 0.45], 0, {}),
    'die': ('die', [0.3, 0.55, 0.8, 1.0, 1.2, 1.45, 1.7, 2.0], 0, {}),
   }),
 'rep': dict(w=128, h=100, ppm=32, yaw=75, pitch=6, light='moon', colors=26, outline=[2, 2, 8],
   box=[[-2.2, -0.05, -2.2], [2.2, 2.9, 2.2]], sword=DARK,
   grade={"sat": 1.1, "con": 1.2, "bri": 36, "lift": [40, 46, 70]}, rim=[[200, 220, 255], 0.8],
   anims={
    'idle': ('idle', span(0, 1.67, 6, 1), 1, {}),
    'run': ('run', span(0, 0.633, 8, 1), 1, {}),
    'cut1': ('charged', [0.95, 1.12, 1.2, 1.3, 1.45], 0, {}),
    'cut2': ('combo', [1.3, 1.45, 1.55, 1.65, 1.8], 0, {}),
    'cut3': ('combo', [2.1, 2.25, 2.35, 2.45, 2.6, 2.8], 0, {}),
    'thrust': ('thrust', [0.4, 0.6, 0.75, 0.85, 0.95, 1.1], 0, {}),
    'rise': ('thrust', [1.5, 1.7, 1.9, 2.1, 2.25], 0, {}),
    'charge': ('charged', [0.6, 0.8, 1.0, 1.15], 0, {}),
    'hurt': ('hit', [0.12, 0.3, 0.45], 0, {}),
    'die': ('die', [0.3, 0.55, 0.8, 1.0, 1.2, 1.45, 1.7, 2.0], 0, {}),
   }),
 'ogre': dict(w=112, h=88, ppm=22, yaw=75, pitch=6, light='moon', colors=24, outline=[6, 10, 26], url='models/meshy/ogre.glb', hips='pelvis',
   box=[[-2.4, -0.05, -2.4], [2.4, 3.6, 2.4]], sword=dict(kind='club', bone='hand_R', dir=[0.14, 0, -0.94], pos=[0, 0.12, 0], len=1.0, color=0x4a4c58),
   grade={"hue": 150, "hue_range": [8, 150], "hue_sat": 1.9, "sat": 1.15, "con": 1.15, "bri": 22}, rim=[[170, 220, 255], 0.55],
   anims={
    'idle': ('Idle', span(0, 2.08, 6, 1), 1, {}),
    'walk': ('Walk', span(0, 1.83, 8, 1), 1, {}),
    'smash': ('Attack', [0.5, 0.75, 1.0, 1.2, 1.33, 1.5, 1.67, 1.85, 2.1, 2.5], 0, {}),
    'slam': ('GroundSlam', [0.4, 0.65, 0.85, 0.98, 1.15, 1.3, 1.5, 1.8, 2.3], 0, {}),
    'hurt': ('Hit', [0.3, 0.6, 0.9], 0, {}),
   }),
}
if __name__ == '__main__':
    mode = sys.argv[1]; names = sys.argv[2:] or list(CHARS)
    if mode == 'jobs':
        jobs = []
        for nm in names:
            c = CHARS[nm]; pre = {'hero': H, 'boss': B}.get(nm, f'models/meshy/{nm}_')
            for an, (clip, ts, loop, extra) in c['anims'].items():
                for i, t in enumerate(ts):
                    url, cl = (c['url'], clip) if c.get('url') else (pre + clip + '.glb', 0)
                    j = dict(out=f'out/meshy/{nm}/{an}_{i}.png', url=url, skinned=True, clip=cl, time=t, w=c['w'], h=c['h'], ppm=c['ppm'],
                             yaw=c['yaw'], pitch=c['pitch'], light=c['light'], box=c['box'], inPlace=c.get('hips', 'mixamorigHips'))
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
