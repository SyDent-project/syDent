"""ISBI 2015 cephalometric data (CC BY 4.0 — figshare item 3471833, Lindner, Wang et al. 2016) → training samples for model.py.

Layout expected under ROOT (the figshare archive, unpacked; found recursively):
  *.bmp images named 001…400 · annotations in folders whose names contain «junior» / «senior», files 001.txt …
  (19 lines «x,y», then extra lines). Ground truth = mean of the two doctors. Coordinates are pixel indices.
Ids 1–300 (TrainingData + Test1Data) train; 301–400 (Test2Data) are held out.

Geometry — mirrored exactly by ceph-ai.js (change both or neither). Pixel index p ↔ continuous p+0.5.
  Stage 1: the image is shrunk (area filter) to Lw×Lh = round(W·s)×round(H·s), s = min(IN_W/W, IN_H/H), and
           pasted at (ox, oy) = floor((IN_W-Lw)/2), floor((IN_H-Lh)/2) on a black IN_W×IN_H canvas.
           canvas index u = (p+0.5)·(Lw/W, Lh/H) − 0.5 + (ox, oy). Heatmap cell c ↔ canvas index 2c+0.5.
  Stage 2: the image is shrunk to Rw×REF_H, Rw = round(W·REF_H/H): R index q = (p+0.5)·(Rw/W, REF_H/H) − 0.5.
           A patch centred on R index c has patch index i = q − c + PATCH/2 − 0.5.
  Intensity: grayscale; p1/p99 of the original image; x = clip((v−p1)/(p99−p1), 0, 1); input = (x−0.5)/0.25;
           what lies outside the image is 0 (black) after normalisation.
"""
import glob
import math
import os

import cv2
import numpy as np

from model import IN_H, IN_W, OUT_STRIDE, PATCH, REF_H, NUM


def find(root):
    imgs = {}
    for p in glob.glob(os.path.join(root, '**', '*.bmp'), recursive=True):
        imgs[os.path.splitext(os.path.basename(p))[0]] = p
    ann = {}
    for who in ('junior', 'senior'):
        for p in glob.glob(os.path.join(root, '**', '*' + who + '*', '**', '*.txt'), recursive=True):
            ann.setdefault(os.path.splitext(os.path.basename(p))[0], {})[who] = p
    out = []
    for k in sorted(imgs):
        a = ann.get(k, {})
        if 'junior' in a and 'senior' in a and k.isdigit():
            out.append((int(k), imgs[k], a['junior'], a['senior']))
    return out


def read_pts(path):
    pts = []
    with open(path, encoding='utf-8', errors='ignore') as f:
        for line in f:
            parts = line.strip().replace(' ', '').split(',')
            if len(parts) >= 2:
                try:
                    pts.append((float(parts[0]), float(parts[1])))
                except ValueError:
                    pass
            if len(pts) == NUM:
                break
    assert len(pts) == NUM, path
    return np.array(pts, np.float32)


def load(root):
    items = []
    for idx, ip, jp, sp in find(root):
        img = cv2.imread(ip, cv2.IMREAD_GRAYSCALE)
        items.append(prep({'id': idx, 'img': img, 'pts': (read_pts(jp) + read_pts(sp)) / 2.0}))
    return items


def norm_img(img):
    p1, p99 = np.percentile(img, [1, 99])
    p99 = max(p99, p1 + 1)
    return np.clip((img.astype(np.float32) - p1) / (p99 - p1), 0, 1)


def rnd(v):
    """تقريبُ النصف لأعلى — مثل Math.round في ceph-ai.js (round في بايثون يقرّب النصف للزوجي)."""
    return int(math.floor(v + 0.5))


def geom1(W, H):
    s = min(IN_W / W, IN_H / H)
    Lw, Lh = max(1, rnd(W * s)), max(1, rnd(H * s))
    return Lw, Lh, (IN_W - Lw) // 2, (IN_H - Lh) // 2


def to1(pts, W, H):
    Lw, Lh, ox, oy = geom1(W, H)
    return (pts + 0.5) * [Lw / W, Lh / H] - 0.5 + [ox, oy]


def from1(u, W, H):
    Lw, Lh, ox, oy = geom1(W, H)
    return (u - [ox, oy] + 0.5) / [Lw / W, Lh / H] - 0.5


def geomR(W, H):
    return max(1, rnd(W * REF_H / H)), REF_H


def toR(pts, W, H):
    Rw, Rh = geomR(W, H)
    return (pts + 0.5) * [Rw / W, Rh / H] - 0.5


def fromR(q, W, H):
    Rw, Rh = geomR(W, H)
    return (q + 0.5) / [Rw / W, Rh / H] - 0.5


def canvas1(x):
    """x: normalised original (0..1) → IN_H×IN_W canvas (no augmentation)."""
    H, W = x.shape
    Lw, Lh, ox, oy = geom1(W, H)
    can = np.zeros((IN_H, IN_W), np.float32)
    can[oy:oy + Lh, ox:ox + Lw] = cv2.resize(x, (Lw, Lh), interpolation=cv2.INTER_AREA)
    return can


def shrinkR(x):
    H, W = x.shape
    return cv2.resize(x, geomR(W, H), interpolation=cv2.INTER_AREA)


def about(cx, cy, ang, sc, tx=0.0, ty=0.0, flip=False):
    a = math.radians(ang)
    c, s = math.cos(a) * sc, math.sin(a) * sc
    fx = -1.0 if flip else 1.0
    M = np.array([[c * fx, -s, 0], [s * fx, c, 0]], np.float64)
    M[:, 2] = [cx - (M[0, 0] * cx + M[0, 1] * cy) + tx, cy - (M[1, 0] * cx + M[1, 1] * cy) + ty]
    return M


def tf(M, pts):
    return pts @ M[:, :2].T + M[:, 2]


def intensity(x, rng):
    """x in 0..1 — device variety: gamma, contrast, blur, noise, occasional inversion."""
    if rng.random() < 0.9:
        x = np.clip(x, 0, 1) ** rng.uniform(0.6, 1.6)
    if rng.random() < 0.7:
        x = (x - 0.5) * rng.uniform(0.75, 1.3) + 0.5 + rng.uniform(-0.12, 0.12)
    if rng.random() < 0.3:
        k = int(rng.choice([3, 5]))
        x = cv2.GaussianBlur(x.astype(np.float32), (k, k), 0)
    if rng.random() < 0.4:
        x = x + rng.normal(0, rng.uniform(0.005, 0.04), x.shape).astype(np.float32)
    if rng.random() < 0.05:
        x = 1 - x
    return np.clip(x, 0, 1).astype(np.float32)


def gauss_maps(pts, H, W, sigma):
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
    out = np.zeros((len(pts), H, W), np.float32)
    for i, (x, y) in enumerate(pts):
        g = np.exp(-((xs - x) ** 2 + (ys - y) ** 2) / (2 * sigma * sigma))
        s = g.sum()
        out[i] = g / s if s > 1e-8 else g
    return out


def prep(it):
    """cache only the two small views (stage-1 canvas, stage-2 shrink) — the full image is dropped (RAM)."""
    if 'c1' not in it:
        x = norm_img(it['img'])
        it['shape'] = x.shape
        it['c1'] = canvas1(x)
        it['R'] = shrinkR(x)
        del it['img']
    return it


def sample1(it, rng, aug=True):
    prep(it)
    H, W = it['shape']
    q = to1(it['pts'], W, H)
    can = it['c1']
    if aug:
        # crops/zoom/rotation/flip about the canvas centre — the canvas is already small, so bilinear is fine
        sc = rng.uniform(0.85, 1.3)
        M = about((IN_W - 1) / 2, (IN_H - 1) / 2, rng.uniform(-12, 12), sc,
                  rng.uniform(-0.08, 0.08) * IN_W, rng.uniform(-0.08, 0.08) * IN_H, rng.random() < 0.5)
        can = cv2.warpAffine(can, M, (IN_W, IN_H), flags=cv2.INTER_LINEAR, borderValue=0)
        can = intensity(can, rng)
        q = tf(M, q)
    cells = (q - 0.5) / OUT_STRIDE
    inside = ((q[:, 0] >= 0) & (q[:, 0] <= IN_W - 1) & (q[:, 1] >= 0) & (q[:, 1] <= IN_H - 1)).astype(np.float32)
    return ((can - 0.5) / 0.25)[None].astype(np.float32), cells.astype(np.float32), inside


def cut(R, c):
    """patch PATCH×PATCH from R centred on R index c (translation only — matches ceph-ai.js drawImage)."""
    M = np.array([[1, 0, PATCH / 2 - 0.5 - c[0]], [0, 1, PATCH / 2 - 0.5 - c[1]]], np.float64)
    return cv2.warpAffine(R, M, (PATCH, PATCH), flags=cv2.INTER_LINEAR, borderValue=0), M


def sample2(it, rng, jitter_mm=3.0):
    """One training patch per landmark, centred on gt + jitter (ISBI: 0.1 mm per original pixel)."""
    prep(it)
    H, W = it['shape']
    R = it['R']; q = toR(it['pts'], W, H)
    mm = 0.1 * H / REF_H
    patches, cells = [], []
    for k in range(NUM):
        c = q[k] + np.clip(rng.normal(0, jitter_mm / mm, 2), -8 / mm, 8 / mm)
        p, M = cut(R, c)
        A = about(PATCH / 2 - 0.5, PATCH / 2 - 0.5, rng.uniform(-8, 8), rng.uniform(0.9, 1.1), flip=rng.random() < 0.5)
        p = intensity(cv2.warpAffine(p, A, (PATCH, PATCH), flags=cv2.INTER_LINEAR, borderValue=0), rng)
        patches.append(((p - 0.5) / 0.25)[None])
        cells.append(tf(A, tf(M, q[k:k + 1]))[0])
    return np.stack(patches).astype(np.float32), np.array(cells, np.float32), np.arange(NUM)
