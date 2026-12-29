#!/usr/bin/env bash
# pod.sh: run tools/steer.py on the ONE pod tools/pod.py rented. usage: tools/pod.sh <ip> <port> setup|run dev|run test|log dev|log test|pull
# Only the questions, the skills and the script go up. The pod gives itself back after an hour, whatever happens here.
set -euo pipefail
IP=$1; PORT=$2; CMD=$3; MODE=${4:-}; ONLY=${5:-}
O="-o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR -o ConnectTimeout=15"
S="ssh $O -p $PORT root@$IP"; C="scp $O -P $PORT"
case $CMD in
  setup) $S 'mkdir -p /root/fs/out; nvidia-smi --query-gpu=name,memory.total --format=csv,noheader'
         $C tools/pod-timer.sh root@$IP:/root/fs/
         $S 'nohup bash /root/fs/pod-timer.sh 3600 > /root/fs/timer.log 2>&1 < /dev/null & sleep 3; cat /root/fs/timer.log; grep -q armed /root/fs/timer.log'
         $C tools/steer.py data/questions.json data/skills.json root@$IP:/root/fs/
         $S 'cd /root/fs && pip install -q "transformers==4.46.3" > pip.log 2>&1; python -c "import torch,transformers;print(torch.__version__,transformers.__version__,torch.cuda.is_available())"' ;;
  run)   $S "cd /root/fs && nohup sh -c 'python steer.py $MODE Qwen/Qwen2.5-0.5B-Instruct small $ONLY > out/small-$MODE.log 2>&1; echo exit \$? >> out/small-$MODE.log' >/dev/null 2>&1 < /dev/null & cd /root/fs && nohup sh -c 'python steer.py $MODE Qwen/Qwen2.5-1.5B-Instruct large $ONLY > out/large-$MODE.log 2>&1; echo exit \$? >> out/large-$MODE.log' >/dev/null 2>&1 < /dev/null & sleep 1; echo started" ;;
  log)   $S "cd /root/fs/out && tail -n 5 small-$MODE.log | cut -c1-300; echo ----; tail -n 5 large-$MODE.log | cut -c1-300; nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader" ;;
  pull)  mkdir -p out/pod; $C "root@$IP:/root/fs/out/*" out/pod/ ;;
esac
