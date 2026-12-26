"""Build the PSHS-NCE Practice Center (pshs/index.html) from pshs/app.html and pshs/content."""
import json, subprocess, sys
subprocess.run(['python3', 'parse.py', 'pshs/content', 'pshs/build/bank.json'], check=True, capture_output=True)
bank = open('pshs/build/bank.json').read().replace('</', '<\\/')
gen = open('gen.js').read()
cfg = json.load(open('config.json'))
html = open('pshs/app.html').read().replace('/*BANK*/null', bank).replace('/*GEN*/', gen)
api = sys.argv[1] if len(sys.argv) > 1 else cfg.get('api', '')
html = html.replace("const API = '';", "const API = %s;" % json.dumps(api))
if len(sys.argv) > 1:
    open('pshs/build/test.html', 'w').write(html); print('test build', api); sys.exit()
open('pshs/index.html', 'w').write(html)
print('built pshs', len(html) // 1024, 'KB', 'api', api or '(none)')
