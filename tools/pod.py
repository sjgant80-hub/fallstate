# pod.py: rent one GPU by the hour, wait until it answers, and give it back. (from femto-cube/tools/up2.py, with the lessons since)
#   python tools/pod.py up [least GB, 16] [SECURE] | wait <id> | down <id> | bal
import sys, os, time, tomllib, json
import runpod
from runpod.api.graphql import run_graphql_query as q
runpod.api_key = tomllib.load(open(os.path.expanduser('~/.runpod/config.toml'), 'rb')).get('apikey')
bal = lambda: q('query { myself { clientBalance currentSpendPerHr } }')['data']['myself']
def ports(i):
    r = (q('query { pod(input:{podId:"%s"}) { runtime { ports { ip publicPort privatePort isIpPublic } } } }' % i)['data']['pod'] or {}).get('runtime') or {}
    return next(((p['ip'], p['publicPort']) for p in (r.get('ports') or []) if p['privatePort'] == 22 and p['isIpPublic']), None)
def down(i): return q('mutation { podTerminate(input:{podId:"%s"}) }' % i)
cmd = sys.argv[1]; BIG = int((sys.argv[2:] or ['16'])[0]) if cmd == 'up' else 0
if cmd == 'up':
    print('before', bal())
    g = q('query { gpuTypes { id memoryInGb communityPrice securePrice communityCloud secureCloud } }')['data']['gpuTypes']
    want = sorted([(x['communityPrice'], 'COMMUNITY', x['id']) for x in g if x['communityCloud'] and x['memoryInGb'] >= BIG and x['communityPrice']] + [(x['securePrice'], 'SECURE', x['id']) for x in g if x['secureCloud'] and x['memoryInGb'] >= BIG and x['securePrice']])
    want = [w for w in want if w[0] <= 0.60 and w[2].startswith('NVIDIA') and not any(k in w[2] for k in ('V100', 'P100'))]
    if len(sys.argv) > 3: want = [w for w in want if w[1] == sys.argv[3]]   # round 8's first machine had bad memory: read one file twice, two fingerprints
    for price, cloud, gpu in want:
        try: pod = q('mutation { podFindAndDeployOnDemand(input:{cloudType:%s, gpuCount:1, volumeInGb:20, volumeMountPath:"/workspace", containerDiskInGb:30, gpuTypeId:"%s", name:"fallstate", templateId:"runpod-torch-v240", startSsh:true}) { id costPerHr } }' % (cloud, gpu))['data']['podFindAndDeployOnDemand']
        except Exception as e: print('no', cloud, gpu, str(e)[:50]); continue
        t = time.time(); at = None
        while time.time() - t < 150 and not at: time.sleep(5); at = ports(pod['id'])
        if at: print(json.dumps({'id': pod['id'], 'gpu': gpu, 'cost': pod['costPerHr'], 'ip': at[0], 'port': at[1]})); break
        print('never answered, given back', gpu); down(pod['id'])
elif cmd == 'down': down(sys.argv[2]); time.sleep(3); print('after', bal())
elif cmd == 'bal': print(bal())
