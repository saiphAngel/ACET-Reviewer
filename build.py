import json, subprocess
subprocess.run(['python3','parse.py'],check=True,capture_output=True)
bank=open('build/bank.json').read().replace('</','<\\/')
gen=open('gen.js').read()
html=open('app.html').read().replace('/*BANK*/null',bank).replace('/*GEN*/',gen)
open('build/ACET_Practice_Center.html','w').write(html)
open('index.html','w').write(html)  # GitHub Pages entry point
print('built',len(html)//1024,'KB')
