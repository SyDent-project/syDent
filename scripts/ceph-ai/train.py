"""Train, evaluate and export the ceph landmark models.

  python3 train.py --data /path/to/isbi --out /path/to/run [--e1 120 --e2 60] [--synthetic]

Training set: ISBI TrainingData + Test1Data (ids 1–300). Held out: Test2Data (301–400) — the reported numbers.
Outputs: stage1.pt · stage2.pt · ceph1.onnx · ceph2.onnx · report.json (MRE / SDR per landmark on the held-out set).
"""
import argparse
import json
import math
import os
import random
import time

import numpy as np
import torch
import torch.nn.functional as F

import data as D
from model import IN_H, IN_W, OUT_STRIDE, PATCH, NUM, ISBI, stage1, stage2, softargmax

torch.set_num_threads(max(1, os.cpu_count() or 1))


def loss_fn(h, cells, mask, sigma):
    B, K, H, W = h.shape
    tgt = torch.from_numpy(np.stack([D.gauss_maps(c, H, W, sigma) for c in cells.numpy()]))
    logp = torch.log_softmax(h.reshape(B, K, -1), -1)
    ce = -(tgt.reshape(B, K, -1) * logp).sum(-1)
    xy = softargmax(h)
    l1 = (xy - cells).abs().sum(-1)
    return ((ce + 0.5 * l1) * mask).sum() / mask.sum().clamp(min=1)


def decode(h, win=3):
    """argmax then a softmax-weighted mean in a (2win+1)² window; also the window's probability mass."""
    B, K, H, W = h.shape
    p = torch.softmax(h.reshape(B, K, -1), -1).reshape(B, K, H, W).numpy()
    out = np.zeros((B, K, 2), np.float32); conf = np.zeros((B, K), np.float32)
    for b in range(B):
        for k in range(K):
            m = p[b, k]
            i = int(m.argmax()); y0, x0 = divmod(i, W)
            ya, yb, xa, xb = max(0, y0 - win), min(H, y0 + win + 1), max(0, x0 - win), min(W, x0 + win + 1)
            w = m[ya:yb, xa:xb]; s = w.sum()
            ys, xs = np.mgrid[ya:yb, xa:xb]
            out[b, k] = [(w * xs).sum() / s, (w * ys).sum() / s]; conf[b, k] = s
    return out, conf


def run_stage1(net, it):
    D.prep(it)
    H, W = it['img'].shape
    x = ((it['c1'] - 0.5) / 0.25)[None, None].astype(np.float32)
    with torch.no_grad():
        h = net(torch.from_numpy(x))
    c, conf = decode(h)
    return D.from1(c[0] * OUT_STRIDE + 0.5, W, H), conf[0]


def run_stage2(net, it, est):
    D.prep(it)
    H, W = it['img'].shape
    q = D.toR(est, W, H)
    patches, Ms = [], []
    for k in range(NUM):
        p, M = D.cut(it['R'], q[k]); Ms.append(M)
        patches.append(((p - 0.5) / 0.25)[None])
    with torch.no_grad():
        h = net(torch.from_numpy(np.stack(patches).astype(np.float32)))
    c, conf = decode(h, win=4)
    out = np.zeros((NUM, 2), np.float32); cf = np.zeros(NUM, np.float32)
    for k in range(NUM):
        out[k] = c[k, k] - Ms[k][:, 2]; cf[k] = conf[k, k]
    return D.fromR(out, W, H), cf


def evaluate(n1, n2, items):
    n1.eval(); n2.eval() if n2 else None
    e1, e2 = [], []
    for it in items:
        est, _ = run_stage1(n1, it)
        e1.append(np.linalg.norm(est - it['pts'], axis=1) * 0.1)
        if n2:
            ref, _ = run_stage2(n2, it, est)
            e2.append(np.linalg.norm(ref - it['pts'], axis=1) * 0.1)
    def summ(e):
        e = np.array(e)
        return {'mre': float(e.mean()), 'sdr2': float((e <= 2).mean()), 'sdr25': float((e <= 2.5).mean()),
                'sdr3': float((e <= 3).mean()), 'sdr4': float((e <= 4).mean()),
                'per': {str(ISBI[k] or ('isbi' + str(k + 1))): round(float(e[:, k].mean()), 3) for k in range(NUM)},
                'p95': {str(ISBI[k] or ('isbi' + str(k + 1))): round(float(np.percentile(e[:, k], 95)), 3) for k in range(NUM)}}
    return summ(e1), (summ(e2) if n2 else None)


def train1(items, epochs, bs, log):
    net = stage1(); opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=1e-4)
    steps = epochs * math.ceil(len(items) / bs); sched = torch.optim.lr_scheduler.OneCycleLR(opt, 2e-3, total_steps=steps, pct_start=0.1)
    rng = np.random.default_rng(1)
    for ep in range(epochs):
        net.train(); random.shuffle(items); t = time.time(); tot = 0
        for i in range(0, len(items), bs):
            b = [D.sample1(it, rng) for it in items[i:i + bs]]
            x = torch.from_numpy(np.stack([s[0] for s in b])); c = torch.from_numpy(np.stack([s[1] for s in b]))
            m = torch.from_numpy(np.stack([s[2] for s in b]))
            l = loss_fn(net(x), c, m, sigma=1.5); opt.zero_grad(); l.backward(); opt.step(); sched.step(); tot += l.item()
        log(f'stage1 ep {ep + 1}/{epochs} loss {tot / math.ceil(len(items) / bs):.3f} {time.time() - t:.0f}s')
    return net


def train2(items, epochs, bs, log):
    net = stage2(); opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=1e-4)
    per = len(items) * NUM; steps = epochs * math.ceil(per / bs)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, 2e-3, total_steps=steps, pct_start=0.1)
    rng = np.random.default_rng(2)
    for ep in range(epochs):
        net.train(); t = time.time(); P, C, K = [], [], []
        for it in items:
            p, c, k = D.sample2(it, rng); P.append(p); C.append(c); K.append(k)
        P = np.concatenate(P); C = np.concatenate(C); K = np.concatenate(K)
        order = np.random.permutation(len(P)); tot = 0; n = 0
        for i in range(0, len(P), bs):
            j = order[i:i + bs]
            h = net(torch.from_numpy(P[j]))
            hk = h[torch.arange(len(j)), torch.from_numpy(K[j])][:, None]
            c = torch.from_numpy(C[j])[:, None]
            m = torch.from_numpy(((C[j] >= 0) & (C[j] < PATCH)).all(1).astype(np.float32))[:, None]
            l = loss_fn(hk, c, m, sigma=1.5); opt.zero_grad(); l.backward(); opt.step(); sched.step(); tot += l.item(); n += 1
        log(f'stage2 ep {ep + 1}/{epochs} loss {tot / n:.3f} {time.time() - t:.0f}s')
    return net


def export(n1, n2, out):
    n1.eval(); n2.eval()
    torch.onnx.export(n1, torch.zeros(1, 1, IN_H, IN_W), os.path.join(out, 'ceph1.onnx'), input_names=['x'], output_names=['h'],
                      opset_version=17, dynamo=False)
    torch.onnx.export(n2, torch.zeros(NUM, 1, PATCH, PATCH), os.path.join(out, 'ceph2.onnx'), input_names=['x'], output_names=['h'],
                      opset_version=17, dynamic_axes={'x': {0: 'n'}, 'h': {0: 'n'}}, dynamo=False)


def synthetic(n):
    """Fake cephalograms (blobs at jittered template points) — only to prove the pipeline end to end."""
    rng = np.random.default_rng(0); tpl = rng.uniform([300, 300], [1600, 2100], (NUM, 2))
    items = []
    for i in range(n):
        import cv2
        img = np.full((2400, 1935), 40, np.uint8)
        pts = (tpl + rng.normal(0, 40, tpl.shape)).astype(np.float32)
        for k, (x, y) in enumerate(pts):
            cv2.rectangle(img, (int(x) - 30 - k, int(y) - 30 - k), (int(x), int(y)), 120 + 6 * k, -1)
        items.append({'id': i + 1, 'img': img, 'pts': pts})
    return items


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--data'); ap.add_argument('--out', required=True)
    ap.add_argument('--e1', type=int, default=120); ap.add_argument('--e2', type=int, default=60)
    ap.add_argument('--bs1', type=int, default=8); ap.add_argument('--bs2', type=int, default=64)
    ap.add_argument('--synthetic', action='store_true'); ap.add_argument('--skip1', action='store_true')
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    logf = open(os.path.join(a.out, 'train.log'), 'a')
    def log(s):
        print(s, flush=True); logf.write(s + '\n'); logf.flush()
    items = synthetic(40) if a.synthetic else D.load(a.data)
    train = [it for it in items if it['id'] <= (30 if a.synthetic else 300)]
    test = [it for it in items if it['id'] > (30 if a.synthetic else 300)]
    log(f'train {len(train)} · test {len(test)}')
    if a.skip1:
        n1 = stage1(); n1.load_state_dict(torch.load(os.path.join(a.out, 'stage1.pt')))
    else:
        n1 = train1(list(train), a.e1, a.bs1, log); torch.save(n1.state_dict(), os.path.join(a.out, 'stage1.pt'))
        r1, _ = evaluate(n1, None, test); log('stage1 held-out: ' + json.dumps({k: r1[k] for k in ('mre', 'sdr2', 'sdr4')}))
    n2 = train2(list(train), a.e2, a.bs2, log); torch.save(n2.state_dict(), os.path.join(a.out, 'stage2.pt'))
    r1, r2 = evaluate(n1, n2, test)
    json.dump({'stage1': r1, 'final': r2, 'train': len(train), 'test': len(test)}, open(os.path.join(a.out, 'report.json'), 'w'), indent=1)
    log('final held-out: ' + json.dumps({k: r2[k] for k in ('mre', 'sdr2', 'sdr25', 'sdr3', 'sdr4')}))
    export(n1, n2, a.out); log('exported')


if __name__ == '__main__':
    main()
