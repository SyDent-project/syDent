"""SyDent — ceph AI (م2): the two small networks behind «اقتراح النقاط».

Stage 1 (global): the whole cephalogram, letterboxed to 320x256 (HxW), grayscale, percentile-normalised.
  Output: 19 heatmaps at half resolution (160x128).
Stage 2 (refine): a 64x64 patch around each stage-1 point, cut from the image rescaled so its height is
  REF_H px. Output: 19 heatmaps at patch resolution; the channel of the landmark being refined is read.

Both are plain U-Nets (conv-bn-relu), no pretrained weights (none can be downloaded here, and none are
needed at this size). Everything that the browser must reproduce (sizes, normalisation, decoding) is
defined here once and mirrored in ceph-ai.js.
"""
import torch
import torch.nn as nn
import torch.nn.functional as F

IN_H = 320                     # stage-1 input height (letterboxed, aspect kept)
IN_W = 256                     # stage-1 input width
OUT_STRIDE = 2                 # stage-1 heatmaps at 1/2
REF_H = 800                    # stage-2: the image is rescaled to this height before cutting patches
PATCH = 64                     # stage-2 patch side
NUM = 19                       # ISBI 2015 landmarks

# ISBI 2015 order → SyDent code (None: not one of the 21 SyDent points; still trained, they help context)
ISBI = ['S', 'N', 'Or', 'Po', 'A', 'B', 'Pog', 'Me', 'Gn', 'Go', 'L1', 'U1',
        None, None, None, None, None, 'ANS', None]   # 13 upper lip · 14 lower lip · 15 subnasale · 16 soft pog · 17 PNS · 19 articulare


def cbr(i, o):
    return nn.Sequential(nn.Conv2d(i, o, 3, padding=1, bias=False), nn.BatchNorm2d(o), nn.ReLU(inplace=True),
                         nn.Conv2d(o, o, 3, padding=1, bias=False), nn.BatchNorm2d(o), nn.ReLU(inplace=True))


class UNet(nn.Module):
    """depth-4 U-Net. `out_level` = how many decoder steps to run (stride of the output = 2**(4-out_level))."""

    def __init__(self, ch=(16, 32, 64, 128, 192), out=NUM, out_level=4):
        super().__init__()
        self.inc = cbr(1, ch[0])
        self.down = nn.ModuleList([cbr(ch[i], ch[i + 1]) for i in range(4)])
        self.up = nn.ModuleList([cbr(ch[i + 1] + ch[i], ch[i]) for i in reversed(range(4))])
        self.out_level = out_level
        self.head = nn.Conv2d(ch[4 - out_level], out, 1)

    def forward(self, x):
        skips = [self.inc(x)]
        for d in self.down:
            skips.append(d(F.max_pool2d(skips[-1], 2)))
        y = skips.pop()
        for k in range(self.out_level):
            s = skips.pop()
            y = F.interpolate(y, size=s.shape[-2:], mode='bilinear', align_corners=False)
            y = self.up[k](torch.cat([y, s], 1))
        return self.head(y)


def stage1():
    return UNet(out_level=3)       # 320x256 → 160x128


def stage2():
    return UNet(ch=(16, 32, 48, 64, 96), out_level=4)   # 64x64 → 64x64


def softargmax(h, beta=1.0):
    """h: (B,K,H,W) logits → (B,K,2) x,y in heatmap cells (cell centres at integer coordinates)."""
    B, K, H, W = h.shape
    p = torch.softmax(h.reshape(B, K, -1) * beta, -1).reshape(B, K, H, W)
    xs = torch.arange(W, dtype=h.dtype, device=h.device)
    ys = torch.arange(H, dtype=h.dtype, device=h.device)
    x = (p.sum(2) * xs).sum(-1)
    y = (p.sum(3) * ys).sum(-1)
    return torch.stack([x, y], -1)
