# The newest definition of each named function across migrations/ (numeric order) — the live bodies before M272.
import re,glob,os,sys
names=sys.argv[1:]
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
files=sorted(glob.glob(os.path.join(ROOT,'migrations','*.sql')),key=lambda p:int(re.match(r'(\d+)',os.path.basename(p)).group(1)) if re.match(r'\d+',os.path.basename(p)) else -1)
out={}
for f in files:
    if os.path.basename(f).startswith('272_'): continue
    s=open(f,encoding='utf-8').read()
    for n in names:
        for m in re.finditer(r'CREATE OR REPLACE FUNCTION public\.'+re.escape(n)+r'\s*\(',s):
            i=m.start()
            a=s.find('AS $',i); tag=re.match(r'AS (\$[A-Za-z_]*\$)',s[a:]).group(1)
            b=s.find(tag,a+len(tag)+3); e=s.find(';',b)+1
            out[n]=(f,s[i:e])
for n in names:
    f,body=out[n]; print('-- from',os.path.basename(f)); print(body); print()
