# kaggle_run.py: run tools/steer.py on Kaggle's free GPUs, one model on each card, in a private notebook.
#   python tools/kaggle_run.py push dev|test | status dev|test | pull dev|test | quota
# The token is read from ~/.kar/inference.env and is never printed or uploaded. Only this folder's own files go up.
import sys, os, re, json, base64, subprocess, pathlib, shutil
ROOT = pathlib.Path(__file__).resolve().parent.parent
HOME = pathlib.Path.home()
USER = 'simongant'
MODELS = {'small': 'Qwen/Qwen2.5-0.5B-Instruct', 'large': 'Qwen/Qwen2.5-1.5B-Instruct'}
TOKEN = re.search(r'^KAGGLE_API_TOKEN=["\']?([^\s"\']+)', (HOME / '.kar/inference.env').read_text(), re.M).group(1)

def kaggle(*a):
    r = subprocess.run([sys.executable, '-c', 'import sys; from kaggle.cli import main; sys.argv=["kaggle"]+sys.argv[1:]; main()', *a],
                       env={**os.environ, 'KAGGLE_API_TOKEN': TOKEN, 'PYTHONUTF8': '1'}, capture_output=True, text=True, encoding='utf8', errors='replace')
    return (r.stdout + r.stderr).replace(TOKEN, '***').strip()

RUNNER = '''
import base64, os, subprocess, sys, glob, shutil
FILES = %s
MODE, MODELS = %r, %r
os.makedirs('out', exist_ok=True)
for n, b in FILES.items(): open(n, 'wb').write(base64.b64decode(b))
for f in glob.glob('/kaggle/input/**/*-vec.pt', recursive=True) + glob.glob('/kaggle/input/**/*-dev.json', recursive=True): shutil.copy(f, 'out/')
subprocess.run('nvidia-smi -L; python -c "import torch,transformers;print(torch.__version__,transformers.__version__)"', shell=True)
jobs = [(t, subprocess.Popen([sys.executable, 'steer.py', MODE, m, t], env={**os.environ, 'CUDA_VISIBLE_DEVICES': str(i), 'TOKENIZERS_PARALLELISM': 'false'}, stdout=open(f'out/{t}-{MODE}.log', 'w'), stderr=subprocess.STDOUT)) for i, (t, m) in enumerate(MODELS.items())]
codes = {t: p.wait() for t, p in jobs}
for t in codes: print('=====', t, codes[t]); print(open(f'out/{t}-{MODE}.log').read()[-3500:])
for n in FILES: os.remove(n)
sys.exit(max(codes.values()))
'''

cmd, mode = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else '')
slug = f'fallstate-{mode}'
if cmd == 'push':
    d = ROOT / 'out' / slug
    shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True)
    files = {n: base64.b64encode((ROOT / p).read_bytes()).decode() for n, p in {'steer.py': 'tools/steer.py', 'questions.json': 'data/questions.json', 'skills.json': 'data/skills.json'}.items()}
    (d / 'run.py').write_text(RUNNER % (json.dumps(files), mode, MODELS), encoding='utf8')
    (d / 'kernel-metadata.json').write_text(json.dumps({'id': f'{USER}/{slug}', 'title': slug, 'code_file': 'run.py', 'language': 'python', 'kernel_type': 'script', 'is_private': 'true', 'enable_gpu': 'true', 'enable_internet': 'true',
        'dataset_sources': [], 'competition_sources': [], 'model_sources': [], 'kernel_sources': [f'{USER}/fallstate-dev'] if mode == 'test' else []}))
    print(kaggle('kernels', 'push', '-p', str(d), '--accelerator', 'NvidiaTeslaT4'))
elif cmd == 'status': print(kaggle('kernels', 'status', f'{USER}/{slug}'))
elif cmd == 'pull':
    d = ROOT / 'out' / f'{slug}-got'; d.mkdir(parents=True, exist_ok=True)
    print(kaggle('kernels', 'output', f'{USER}/{slug}', '-p', str(d), '-o')[-600:])
elif cmd == 'quota': print(kaggle('quota'))
