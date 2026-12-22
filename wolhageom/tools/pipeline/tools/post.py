"""Pixel-art post process + atlas packer.
usage: python3 -I post.py spec.json
spec: {"atlas": "out/atlas/props", "items": [{"name","src","fade":[r,g,b,amt]|null,"outline":[r,g,b]|null,"colors":32,"alpha":110,"group":"x"}],
       "shared_palette": false}
Writes <atlas>.png and <atlas>.json (Phaser JSON-hash, trimmed frames).
"""
import json, sys, os
from PIL import Image
import numpy as np

def load(src, alpha_cut):
    im = Image.open(src).convert('RGBA')
    a = np.array(im).astype(np.int32)
    m = a[..., 3] >= alpha_cut
    a[..., 3] = np.where(m, 255, 0)
    # un-premultiply-ish: transparent edges in toon renders are fine; keep rgb
    return a, m

def fade(a, m, col, amt):
    if not col: return a
    c = np.array(col[:3])
    a[..., :3] = np.where(m[..., None], (a[..., :3] * (1 - amt) + c * amt).round(), a[..., :3])
    return a

def grade(a, m, g):
    """g: {"sat":1.0,"con":1.0,"bri":0,"lift":[r,g,b]}"""
    if not g: return a
    rgb = a[..., :3].astype(np.float32)
    if 'hue' in g:  # 색상 회전(도) — 녹색 오우거를 청도깨비로
        import colorsys
        h0 = g['hue'] / 360.0; flat = rgb.reshape(-1, 3) / 255.0
        lo, hi = g.get('hue_range', [0, 360]); lo /= 360.0; hi /= 360.0; sb = g.get('hue_sat', 1.0)
        def f(hh, ss, vv):
            if lo <= hh <= hi: return colorsys.hsv_to_rgb((hh + h0) % 1.0, min(1.0, ss * sb), vv)
            return colorsys.hsv_to_rgb(hh, ss, vv)
        out = np.array([f(*colorsys.rgb_to_hsv(*px)) for px in flat])
        rgb = (out * 255.0).reshape(rgb.shape).astype(np.float32)
    lum = (rgb * [0.299, 0.587, 0.114]).sum(-1, keepdims=True)
    rgb = lum + (rgb - lum) * g.get('sat', 1.0)
    rgb = (rgb - 128) * g.get('con', 1.0) + 128 + g.get('bri', 0)
    if 'lift' in g: rgb = rgb + np.array(g['lift']) * (1 - rgb / 255.0)
    a[..., :3] = np.where(m[..., None], np.clip(rgb, 0, 255).round(), a[..., :3])
    return a

def quantize_many(arrs, masks, n):
    """shared palette across a list of frames (keeps animation colours stable)"""
    if not n: return arrs
    px = np.concatenate([a[mk][:, :3] for a, mk in zip(arrs, masks) if mk.any()]).astype(np.uint8)
    if len(px) == 0: return arrs
    strip = Image.fromarray(px.reshape(1, -1, 3), 'RGB')
    pal_im = strip.quantize(colors=n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = []
    for a, mk in zip(arrs, masks):
        rgb = Image.fromarray(a[..., :3].astype(np.uint8), 'RGB')
        q = np.array(rgb.quantize(palette=pal_im, dither=Image.Dither.NONE).convert('RGB')).astype(np.int32)
        a = a.copy(); a[..., :3] = np.where(mk[..., None], q, a[..., :3]); out.append(a)
    return out

def rim(a, m, r):
    """달빛 테두리: 왼쪽 위가 비어 있는 가장자리 픽셀을 밝힌다"""
    if not r: return a
    col, amt = np.array(r[0][:3]), r[1]
    p = np.pad(m, 1)
    e = m & (~p[:-2, 1:-1] | ~p[1:-1, :-2])   # 위 또는 왼쪽이 비었음
    a = a.copy()
    a[..., :3] = np.where(e[..., None], (a[..., :3] * (1 - amt) + col * amt).round(), a[..., :3])
    return a

def outline(a, m, col):
    if not col: return a, m
    p = np.pad(m, 1)
    nb = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    edge = nb & ~m
    a = a.copy()
    a[edge] = list(col[:3]) + [255]
    return a, m | edge

def pack(items, pad=1, maxw=1024):
    items = sorted(items, key=lambda t: -t['img'].shape[0])
    x = y = rowh = 0; W = 0
    for it in items:
        h, w = it['img'].shape[:2]
        if x + w + pad > maxw: x = 0; y += rowh + pad; rowh = 0
        it['pos'] = (x, y); x += w + pad; rowh = max(rowh, h); W = max(W, x)
    H = y + rowh
    return items, W, H

def main():
    spec = json.load(open(sys.argv[1]))
    groups = {}
    for it in spec['items']:
        a, m = load(it['src'], it.get('alpha', 110))
        a = grade(a, m, it.get('grade'))
        if it.get('fade'): a = fade(a, m, it['fade'][:3], it['fade'][3])
        it['_a'], it['_m'] = a, m
        groups.setdefault(it.get('group', it['name']), []).append(it)
    for g, lst in groups.items():
        n = lst[0].get('colors', 0)
        qs = quantize_many([i['_a'] for i in lst], [i['_m'] for i in lst], n)
        for i, q in zip(lst, qs): i['_a'] = q
    out = []
    for it in spec['items']:
        a = rim(it['_a'], it['_m'], it.get('rim'))
        a, m = outline(a, it['_m'], it.get('outline'))
        a[~m] = 0
        H0, W0 = m.shape
        if it.get('notrim'):
            x0, y0, x1, y1 = 0, 0, W0, H0
        else:
            ys, xs = np.where(m)
            if len(xs) == 0: x0 = y0 = 0; x1 = y1 = 1
            else: x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        out.append(dict(name=it['name'], img=a[y0:y1, x0:x1].astype(np.uint8), off=(int(x0), int(y0)), src=(W0, H0)))
    out, W, H = pack(out, maxw=spec.get('maxw', 1024))
    atlas = np.zeros((H, W, 4), np.uint8)
    frames = {}
    for it in out:
        x, y = it['pos']; h, w = it['img'].shape[:2]
        atlas[y:y + h, x:x + w] = it['img']
        frames[it['name']] = dict(frame=dict(x=x, y=y, w=w, h=h), rotated=False, trimmed=True,
                                  spriteSourceSize=dict(x=it['off'][0], y=it['off'][1], w=w, h=h),
                                  sourceSize=dict(w=it['src'][0], h=it['src'][1]))
    os.makedirs(os.path.dirname(spec['atlas']), exist_ok=True)
    Image.fromarray(atlas, 'RGBA').save(spec['atlas'] + '.png', optimize=True)
    json.dump(dict(frames=frames, meta=dict(image=os.path.basename(spec['atlas']) + '.png', size=dict(w=W, h=H), scale='1')),
              open(spec['atlas'] + '.json', 'w'), separators=(',', ':'))
    print('atlas', spec['atlas'], W, H, len(frames))

if __name__ == '__main__':
    main()
