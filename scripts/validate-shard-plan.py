#!/usr/bin/env python3
"""SyDent — validate-shard-plan.py: توزيع فحوص validate.sh على أجهزة متوازية، والتحقّق بعدها.

الأوامر:
  plan i/N            مفاتيح فحوص القسم i من N (سطرٌ لكل مفتاح) — يقرؤها validate.sh.
  show N              جدولُ الخطة: حِملُ كل قسم المتوقَّع وعددُ فحوصه.
  census N DIR        بعد التشغيل: يقرأ DIR/**/manifest.tsv من الأقسام ويتحقّق أن
                      (١) كل فحص بـvalidate.sh شُغّل مرةً واحدة بالضبط عبر الأقسام كلها
                      (٢) لا فحص فشل (٣) لا فحص تخطّى نفسه بصمت (عدا المسموح أدناه)
                      (٤) كل سطر فحصٍ بـvalidate.sh يمرّ بـsy — لا فحصَ خارج التقسيم.
                      ويطبع أوقات الفحوص بصيغة validate-weights.tsv لإعادة الموازنة.
  weights DIR         يطبع validate-weights.tsv جديداً من سجلات تشغيلةٍ خضراء.
  --self-test         طفراتٌ تعضّ: كل كسرٍ للضمانات أعلاه يجب أن يُحمِّر census/plan.

التوزيع: «أطول فحص أولاً إلى أخفّ قسم» (LPT) على أوزان validate-weights.tsv بالثواني.
حتميّ تماماً (الترتيب بالوزن ثم بالمفتاح، والتعادل لأصغر رقم قسم) فكل جهاز يحسب
الخطة نفسها بلا تنسيق بينها. فحصٌ جديد بلا وزن يأخذ وزناً تقديرياً حسب نوعه.
"""
import os
import re
import subprocess
import sys

ROOT = subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True, text=True).stdout.strip() or os.getcwd()
VALIDATE = os.path.join(ROOT, 'scripts', 'validate.sh')
WEIGHTS = os.path.join(ROOT, 'scripts', 'validate-weights.tsv')

# فحوصٌ يُسمح أن تتخطّى نفسها على البوابة — بالتصميم لا بالخطأ.
# check-responsive.js: لا Playwright لـNode بهذا الـjob؛ workflow «Responsive» يشغّله إلزامياً.
ALLOWED_SKIPS = {'node "$S/check-responsive.js" | tail -1'}


def list_keys(validate=VALIDATE):
    env = {k: v for k, v in os.environ.items() if not k.startswith('SY_')}
    env['SY_SHARD_LIST'] = '1'
    r = subprocess.run(['bash', validate], capture_output=True, text=True, env=env, cwd=ROOT)
    keys = [l.split('\t', 1)[1] for l in r.stdout.splitlines() if l.startswith('SYKEY\t')]
    if r.returncode not in (0, 1) or not keys:
        raise SystemExit('⛔ تعذّر سرد فحوص validate.sh:\n' + r.stderr[-2000:])
    return keys


def default_weight(key):
    browser = 'dom-smoke/' in key or key.startswith('bash "$S/') and '-db/' in key
    selftest = '--self-test' in key
    if browser:
        return 90 if selftest else 60
    return 15 if selftest else 5


def load_weights(path=WEIGHTS):
    w = {}
    if os.path.exists(path):
        for l in open(path, encoding='utf-8'):
            l = l.rstrip('\n')
            if not l or l.startswith('#'):
                continue
            secs, key = l.split('\t', 1)
            w[key] = int(secs)
    return w


def plan(keys, n, weights):
    dup = sorted({k for k in keys if keys.count(k) > 1})
    if dup:
        raise SystemExit('⛔ مفتاحُ فحصٍ مكرّر بـvalidate.sh (لا يُوزَّع بلا لبس): ' + ' | '.join(dup))
    wt = {k: weights.get(k, default_weight(k)) for k in keys}
    loads = [0] * n
    shards = [[] for _ in range(n)]
    for k in sorted(keys, key=lambda k: (-wt[k], k)):
        i = min(range(n), key=lambda j: (loads[j], j))
        shards[i].append(k)
        loads[i] += wt[k]
    order = {k: i for i, k in enumerate(keys)}
    return [sorted(s, key=order.get) for s in shards], loads


def parse_shard(arg):
    m = re.fullmatch(r'(\d+)/(\d+)', arg)
    if not m or not 1 <= int(m[1]) <= int(m[2]):
        raise SystemExit(f'⛔ صيغة القسم يجب i/N: {arg}')
    return int(m[1]), int(m[2])


def unwrapped_guard_lines(validate=VALIDATE):
    """أسطرُ فحصٍ تستدعي سكربتاً من scripts/ دون أن تمرّ بـsy — تفلت من التقسيم والإحصاء."""
    bad = []
    for no, line in enumerate(open(validate, encoding='utf-8'), 1):
        s = line.strip()
        if not s or s.startswith('#') or '"$S/' not in s:
            continue
        if s.startswith("sy '") or 'validate-shard-plan.py" plan' in s:
            continue
        bad.append(f'{no}: {s[:120]}')
    return bad


def read_manifests(d):
    rows = []
    for base, _, files in os.walk(d):
        for f in files:
            if f == 'manifest.tsv':
                shard = os.path.relpath(base, d)
                for l in open(os.path.join(base, f), encoding='utf-8'):
                    l = l.rstrip('\n')
                    if l:
                        rc, secs, skip, key = l.split('\t', 3)
                        rows.append((shard, int(rc), int(secs), int(skip), key))
    return rows


def census(n, d, keys=None, validate=VALIDATE):
    keys = keys if keys is not None else list_keys(validate)
    rows = read_manifests(d)
    errs = []
    shards_seen = {r[0] for r in rows}
    if len(shards_seen) != n:
        errs.append(f'وصلت سجلات {len(shards_seen)} قسماً من {n}: {sorted(shards_seen)}')
    ran = {}
    for shard, rc, secs, skip, key in rows:
        ran.setdefault(key, []).append(shard)
        if rc != 0:
            errs.append(f'فشل: {key}')
        if skip and key not in ALLOWED_SKIPS:
            errs.append(f'تخطّى نفسه بصمت (⏭): {key}')
    for k in keys:
        if k not in ran:
            errs.append(f'لم يُشغَّل بأي قسم: {k}')
        elif len(ran[k]) > 1:
            errs.append(f'شُغّل {len(ran[k])} مرات ({", ".join(ran[k])}): {k}')
    for k in ran:
        if k not in keys:
            errs.append(f'شُغّل وليس بـvalidate.sh: {k}')
    for b in unwrapped_guard_lines(validate):
        errs.append(f'سطر فحصٍ خارج sy (يفلت من التقسيم): {b}')
    return errs, rows


def self_test():
    import shutil
    import tempfile
    keys = ['node "$S/a.js"', 'python3 "$S/dom-smoke/b/run.py" | tail -1', 'node "$S/c.js" --self-test | tail -1',
            'bash "$S/d-db/run.sh" --self-test', 'node "$S/e.js"']
    w = {'node "$S/a.js"': 300}
    bites, total = 0, 0

    def expect_red(label, fn):
        nonlocal bites, total
        total += 1
        try:
            r = fn()
            red = bool(r)
        except SystemExit:
            red = True
        if red:
            bites += 1
        else:
            print(f'❌ طفرة لم تعضّ: {label}')

    # الخطة: كل فحص بقسمٍ واحد بالضبط لكل N، وحتمية
    for n in range(1, 9):
        s, _ = plan(keys, n, w)
        flat = [k for x in s for k in x]
        assert sorted(flat) == sorted(keys), f'N={n}: فحصٌ ضاع أو تكرّر بالخطة'
        assert s == plan(list(keys), n, dict(w))[0], f'N={n}: الخطة غير حتمية'
    s3, loads3 = plan(keys, 3, w)
    assert s3[0] == ['node "$S/a.js"'], 'الأثقل يجب أن يأخذ قسماً وحده'
    expect_red('مفتاحٌ مكرّر بالخطة', lambda: plan(keys + [keys[1]], 3, w))

    tmp = tempfile.mkdtemp()
    try:
        val = os.path.join(tmp, 'validate.sh')
        open(val, 'w', encoding='utf-8').write(''.join(f"sy '{k}'\n" for k in keys))

        def write(rows_by_shard, validate_text=None):
            d = tempfile.mkdtemp(dir=tmp)
            for sh, rows in rows_by_shard.items():
                os.makedirs(os.path.join(d, sh))
                with open(os.path.join(d, sh, 'manifest.tsv'), 'w', encoding='utf-8') as f:
                    for k, rc, skip in rows:
                        f.write(f'{rc}\t3\t{skip}\t{k}\n')
            v = val
            if validate_text is not None:
                v = os.path.join(d, 'validate.sh')
                open(v, 'w', encoding='utf-8').write(validate_text)
            return d, v

        good = {f'shard-{i + 1}': [(k, 0, 0) for k in part] for i, part in enumerate(s3)}
        d, v = write(good)
        errs, _ = census(3, d, keys, v)
        assert not errs, 'التشغيلة السليمة حمراء: ' + '; '.join(errs)

        def mut(fn, n=3, text=None):
            g = {sh: list(r) for sh, r in good.items()}
            fn(g)
            d2, v2 = write(g, text)
            return census(n, d2, keys, v2)[0]

        expect_red('فحصٌ ضاع من قسم', lambda: mut(lambda g: g['shard-2'].pop()))
        expect_red('فحصٌ شُغّل مرتين', lambda: mut(lambda g: g['shard-1'].append(g['shard-3'][0])))
        expect_red('قسمٌ كاملٌ غائب', lambda: mut(lambda g: g.pop('shard-3')))
        expect_red('فحصٌ فشل', lambda: mut(lambda g: g['shard-2'].__setitem__(0, (g['shard-2'][0][0], 1, 0))))
        expect_red('فحصٌ تخطّى نفسه', lambda: mut(lambda g: g['shard-2'].__setitem__(0, (g['shard-2'][0][0], 0, 1))))
        expect_red('فحصٌ غريب ليس بـvalidate.sh', lambda: mut(lambda g: g['shard-1'].append(('node "$S/zz.js"', 0, 0))))
        expect_red('سطرُ فحصٍ خارج sy', lambda: mut(lambda g: None,
                   text=''.join(f"sy '{k}'\n" for k in keys) + 'node "$S/raw.js" || FAIL=1\n'))
        expect_red('عددُ أقسامٍ خاطئ', lambda: mut(lambda g: None, n=4))
        # المسموحُ تخطّيه لا يُحمِّر
        allowed = next(iter(ALLOWED_SKIPS))
        d3, v3 = write({'shard-1': [(k, 0, 0) for k in keys] + [(allowed, 0, 1)]},
                       ''.join(f"sy '{k}'\n" for k in keys + [allowed]))
        assert not census(1, d3, keys + [allowed], v3)[0], 'التخطّي المسموح حمّر البوابة'
    finally:
        shutil.rmtree(tmp)
    # الملف الحيّ: لا سطر فحصٍ خارج sy، والخطة الحيّة تغطّي كل فحص مرةً واحدة
    live = list_keys()
    assert not unwrapped_guard_lines(), 'validate.sh الحيّ: ' + '; '.join(unwrapped_guard_lines())
    s6, _ = plan(live, 6, load_weights())
    assert sorted(k for x in s6 for k in x) == sorted(live)
    if bites != total:
        print(f'❌ validate-shard-plan: {bites}/{total} طفرة تعضّ')
        return 1
    print(f'✅ validate-shard-plan: الخطة تغطّي {len(live)} فحصاً مرةً واحدة · {bites}/{total} طفرة تعضّ')
    return 0


def main(argv):
    if not argv:
        print(__doc__)
        return 2
    cmd = argv[0]
    if cmd == '--self-test':
        return self_test()
    if cmd == 'plan':
        i, n = parse_shard(argv[1])
        shards, _ = plan(list_keys(), n, load_weights())
        print('\n'.join(shards[i - 1]))
        return 0
    if cmd == 'show':
        n = int(argv[1])
        shards, loads = plan(list_keys(), n, load_weights())
        for i, (s, ld) in enumerate(zip(shards, loads), 1):
            print(f'القسم {i}/{n}: {len(s)} فحصاً · ~{ld / 60:.1f} د')
        return 0
    if cmd == 'census':
        n, d = int(argv[1]), argv[2]
        errs, rows = census(n, d)
        per = {}
        for shard, rc, secs, skip, key in rows:
            c, t = per.get(shard, (0, 0))
            per[shard] = (c + 1, t + secs)
        for sh in sorted(per):
            print(f'🧩 {sh}: {per[sh][0]} فحصاً · {per[sh][1] / 60:.1f} د')
        print('── أوقات الفحوص (للموازنة: validate-weights.tsv) ──')
        for shard, rc, secs, skip, key in sorted(rows, key=lambda r: -r[2]):
            print(f'{secs}\t{key}')
        if errs:
            for e in errs:
                print(f'::error::{e}')
            print(f'⛔ إحصاء الأقسام: {len(errs)} مشكلة')
            return 1
        print(f'✅ إحصاء الأقسام: {len(rows)} فحصاً شُغّل كلٌّ منها مرةً واحدة بالضبط على {n} أقسام · لا فشل · لا تخطٍّ صامت · لا فحص خارج sy')
        return 0
    if cmd == 'weights':
        rows = read_manifests(argv[1])
        print('# أوزان التقسيم بالثواني (من تشغيلةٍ خضراء على GitHub) — validate-shard-plan.py weights DIR')
        for _, _, secs, _, key in sorted(rows, key=lambda r: (-r[2], r[4])):
            print(f'{max(secs, 1)}\t{key}')
        return 0
    print(__doc__)
    return 2


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
