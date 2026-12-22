#!/usr/bin/env bash
# İnternetsiz de çalışması gereken dış dosyaları (Firebase girişi ve yazı tipleri) APK için hazırlar.
set -euo pipefail
cd "$(dirname "$0")"
OUT=app/src/main/assets/vendor
rm -rf "$OUT"; mkdir -p "$OUT/firebase" "$OUT/font"
V=$(grep -o "const V='[0-9.]*'" ../dev/webfb.html | grep -o '[0-9.]*[0-9]')
T=$(mktemp -d)
curl -fsSL "https://registry.npmjs.org/firebase/-/firebase-$V.tgz" | tar xz -C "$T" package/firebase-app.js package/firebase-auth.js
cp "$T"/package/firebase-app.js "$T"/package/firebase-auth.js "$OUT/firebase/"
echo -n "$V" > "$OUT/firebase/surum.txt"
URL=$(grep -o 'https://fonts.googleapis.com/css2[^"]*' ../dev/src.html | head -1)
curl -fsSL -A 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' "$URL" > "$T/font.css"
# Yalnızca Türkçe ve Latin harfleri
python3 -I - "$T/font.css" "$OUT/font" <<'P'
import re,sys,urllib.request,os
css=open(sys.argv[1]).read();out=sys.argv[2];keep=[]
for name,block in re.findall(r'/\* ([\w-]+) \*/\s*(@font-face \{.*?\})',css,re.S):
    if name not in('latin','latin-ext'):continue
    u=re.search(r'url\((https://fonts\.gstatic\.com/[^)]+)\)',block).group(1)
    f=u.rsplit('/',1)[1];p=os.path.join(out,f)
    if not os.path.exists(p):open(p,'wb').write(urllib.request.urlopen(u).read())
    keep.append(block)
assert keep
open(os.path.join(out,'font.css'),'w').write('\n'.join(keep))
P
rm -rf "$T"
ls -R "$OUT" | tail -40
