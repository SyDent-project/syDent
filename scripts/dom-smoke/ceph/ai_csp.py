"""م2 (ج4) — «✨ اقتراح النقاط» تحت الـCSP الحقيقية (vercel.json) بمتصفحٍ حقيقي.

يخدم ceph-ai.js والمكتبة والنموذج من مجلدٍ مؤقت مع ترويسة Content-Security-Policy نفسِها المنشورة، ثم:
  1) النموذجُ يُحمَّل ويعمل (WASM تحت 'wasm-unsafe-eval' وحدها، لا eval) من رابط صورة → 13 نقطة؛
  2) ويعمل من عنصر صورة محمّل من رابط blob: (صورةُ DICOM المحوّلة) → 13 نقطة؛
  3) وfetch لرابط blob: ممنوعٌ فعلاً تحت هذه السياسة — لذلك يُعطى ceph.js عنصرَ الصورة لا الرابط.
  --self-test: CSP بلا 'wasm-unsafe-eval' ⇒ يحمرّ.
"""
import functools
import http.server
import json
import os
import shutil
import socket
import sys
import tempfile
import threading

import random
import struct
import zlib
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))


def csp_of(text):
    v = json.loads(text)
    return [h['value'] for r in v['headers'] for h in r['headers'] if h['key'].lower() == 'content-security-policy'][0]


def png_gray(w, h):
    """صورةٌ رمادية بلا مكتبات (CI لا يثبّت Pillow/numpy): ضجيجٌ مع كتلةٍ ساطعة."""
    rnd = random.Random(3); rows = bytearray()
    for y in range(h):
        rows.append(0)
        for x in range(w):
            rows.append(200 if (300 <= y < 900 and 350 <= x < 800) else max(0, min(255, int(rnd.gauss(90, 30)))))
    def chunk(t, b): return struct.pack('>I', len(b)) + t + b + struct.pack('>I', zlib.crc32(t + b) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 0, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(bytes(rows), 6)) + chunk(b'IEND', b'')


def serve(d, csp):
    class H(http.server.SimpleHTTPRequestHandler):
        def end_headers(self):
            self.send_header('Content-Security-Policy', csp); super().end_headers()

        def log_message(self, *a):
            pass
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=d))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, port


def run(csp):
    d = tempfile.mkdtemp()
    try:
        for f in ('ceph-ai.js',):
            shutil.copy(os.path.join(ROOT, f), d)
        shutil.copytree(os.path.join(ROOT, 'vendor', 'ort-1.31.1'), os.path.join(d, 'vendor', 'ort-1.31.1'))
        shutil.copytree(os.path.join(ROOT, 'models', 'ceph-v1'), os.path.join(d, 'models', 'ceph-v1'))
        open(os.path.join(d, 'index.html'), 'w').write('<!doctype html><meta charset="utf-8"><script src="ceph-ai.js"></script><body>ok</body>')
        open(os.path.join(d, 'x.png'), 'wb').write(png_gray(1000, 1200))
        srv, port = serve(d, csp)
        try:
            with sync_playwright() as p:
                b = p.chromium.launch(); pg = b.new_page()
                pg.goto('http://127.0.0.1:%d/index.html' % port)
                r = pg.evaluate("""async () => { const o = {};
                  try { o.url = Object.keys((await SyCephAI.suggest('/x.png', { minConf: 0 })).raw).length; } catch (e) { o.url = 'ERR ' + e.message; }
                  try { const b = await (await fetch('/x.png')).blob(); const im = new Image(); im.src = URL.createObjectURL(b); await im.decode();
                        o.img = Object.keys((await SyCephAI.suggest(im, { minConf: 0 })).raw).length; } catch (e) { o.img = 'ERR ' + e.message; }
                  try { const b = await (await fetch('/x.png')).blob(); await fetch(URL.createObjectURL(b)); o.blob = 'allowed'; } catch (e) { o.blob = 'blocked'; }
                  return o; }""")
                b.close()
        finally:
            srv.shutdown()
        return r
    finally:
        shutil.rmtree(d, ignore_errors=True)


def check(r):
    return [('النموذجُ يعمل من رابط صورة تحت الـCSP', r.get('url') == 13),
            ('ويعمل من عنصر صورة (blob: — صورةُ DICOM)', r.get('img') == 13),
            ('وfetch لـblob: ممنوعٌ تحت هذه السياسة (سببُ تمرير العنصر)', r.get('blob') == 'blocked')]


def main():
    csp = csp_of(open(os.path.join(ROOT, 'vercel.json'), encoding='utf-8').read())
    r = run(csp); res = check(r)
    bad = [n for n, ok in res if not ok]
    for n in bad:
        print('FAIL', n, r)
    if '--self-test' in sys.argv:
        r2 = run(csp.replace(" 'wasm-unsafe-eval'", ''))
        bit = not all(ok for _, ok in check(r2))
        print(('✅' if not bad and bit else '❌') + ' ai-csp: %d/%d · بلا wasm-unsafe-eval يحمرّ: %s' % (len(res) - len(bad), len(res), 'نعم' if bit else 'لا'))
        sys.exit(0 if not bad and bit else 1)
    print(('✅' if not bad else '❌') + ' ai-csp: %d/%d' % (len(res) - len(bad), len(res)))
    sys.exit(0 if not bad else 1)


if __name__ == '__main__':
    main()
