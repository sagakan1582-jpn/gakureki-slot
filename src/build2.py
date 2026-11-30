import json
d=json.load(open('data.json')); jh=json.load(open('pref_jh.json')); un=json.load(open('pref_univ.json'))
d['pref']={p:{'jhRate':jh[p][4],'univ':un[p][4],'tan':un[p][5],'sen':un[p][6],'grad':un[p][0]} for p in jh}
sch=json.load(open('schools.json'))
head=open('v2_head.html').read(); js=open('v2_script.js').read()
out=head+'<script>\nconst DATA = '+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\nconst SCHOOLS_RAW = '+json.dumps(sch,ensure_ascii=False,separators=(',',':'))+';\n'+js+'\n</script>\n'
open('gakureki-slot.html','w').write(out); print(len(out))
