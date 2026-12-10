"""Held-out evaluation for the shipped model (ISBI Test2, ids 301–400), as the doctor will meet it:
  • the 13 landmarks SyDent uses · facing right (as stored) and mirrored (facing left) · gamma-shifted (another device)
  • error vs confidence → the MIN_CONF floor (drop what is likely wrong rather than show it)

  python3 eval.py --data /path/to/isbi --run /path/to/run
Writes run/report.json (merged into the training report) and prints a table.
"""
import argparse
import json
import os

import cv2
import numpy as np
import torch

import data as D
import train as T
from model import ISBI, NUM, stage1, stage2

USED = [k for k in range(NUM) if ISBI[k]]


def variant(img, pts, kind):
    if kind == 'mirror':
        W = img.shape[1]
        return img[:, ::-1].copy(), np.c_[W - 1 - pts[:, 0], pts[:, 1]].astype(np.float32)
    if kind == 'gamma':
        return (255 * (img / 255.0) ** 1.5).astype(np.uint8), pts
    return img, pts


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--data'); ap.add_argument('--run')
    a = ap.parse_args()
    n1 = stage1(); n1.load_state_dict(torch.load(os.path.join(a.run, 'stage1.pt'))); n1.eval()
    n2 = stage2(); n2.load_state_dict(torch.load(os.path.join(a.run, 'stage2.pt'))); n2.eval()
    raw = []
    for idx, ip, jp, sp in D.find(a.data):
        if idx > 300:
            raw.append((idx, cv2.imread(ip, cv2.IMREAD_GRAYSCALE), (D.read_pts(jp) + D.read_pts(sp)) / 2.0))
    out = {}
    allE, allC = [], []
    for kind in ('as-is', 'mirror', 'gamma'):
        E, Cf = [], []
        for idx, img, pts in raw:
            im, p = variant(img, pts, kind)
            it = D.prep({'id': idx, 'img': im, 'pts': p})
            est, _ = T.run_stage1(n1, it)
            ref, cf = T.run_stage2(n2, it, est)
            E.append(np.linalg.norm(ref - p, axis=1)[USED] * 0.1); Cf.append(cf[USED])
        E = np.array(E); Cf = np.array(Cf)
        allE.append(E); allC.append(Cf)
        out[kind] = {'mre': round(float(E.mean()), 3), 'sdr2': round(float((E <= 2).mean()), 3), 'sdr25': round(float((E <= 2.5).mean()), 3),
                     'sdr3': round(float((E <= 3).mean()), 3), 'sdr4': round(float((E <= 4).mean()), 3), 'over5': round(float((E > 5).mean()), 4),
                     'per': {ISBI[k]: round(float(E[:, i].mean()), 2) for i, k in enumerate(USED)}}
        print(kind, json.dumps({k: v for k, v in out[kind].items() if k != 'per'}))
        print('   ', ' '.join('%s %.2f' % (ISBI[k], E[:, i].mean()) for i, k in enumerate(USED)))
    E = np.concatenate(allE).ravel(); C = np.concatenate(allC).ravel()
    floors = {}
    for t in (0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5):
        keep = C >= t
        floors[str(t)] = {'kept': round(float(keep.mean()), 3), 'mre_kept': round(float(E[keep].mean()), 3) if keep.any() else None,
                          'over5_kept': round(float((E[keep] > 5).mean()), 4) if keep.any() else None,
                          'mre_dropped': round(float(E[~keep].mean()), 3) if (~keep).any() else None}
        print('floor', t, floors[str(t)])
    out['floors'] = floors
    rp = os.path.join(a.run, 'report.json')
    rep = json.load(open(rp)) if os.path.exists(rp) else {}
    rep['used13'] = out
    json.dump(rep, open(rp, 'w'), indent=1)


if __name__ == '__main__':
    main()
