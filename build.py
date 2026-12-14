import json, subprocess, sys
subprocess.run(['python3','parse.py'],check=True,capture_output=True)
bank=open('build/bank.json').read().replace('</','<\\/')
gen=open('gen.js').read()
cfg=json.load(open('config.json'))
html=open('app.html').read().replace('/*BANK*/null',bank).replace('/*GEN*/',gen)
api=sys.argv[1] if len(sys.argv)>1 else cfg.get('api','')
html=html.replace("const API = '';","const API = %s;"%json.dumps(api))
if len(sys.argv)>1:
    open('build/test.html','w').write(html); print('test build',api); sys.exit()
open('build/ACET_Practice_Center.html','w').write(html)
open('index.html','w').write(html)  # GitHub Pages entry point
print('built',len(html)//1024,'KB','api',api or '(none)')
