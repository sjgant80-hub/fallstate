# pod-timer.sh: runs ON the pod. After $1 seconds it gives the pod back with the pod's own key (runpodctl answers "Unauthorized" there; the API does not).
export $(tr "\0" "\n" < /proc/1/environ | grep -E "^RUNPOD_(POD_ID|API_KEY)=")
ask() { curl -s "https://api.runpod.io/graphql?api_key=$RUNPOD_API_KEY" -H 'content-type: application/json' -d "{\"query\":\"$1\"}"; }
ask "query{pod(input:{podId:\\\"$RUNPOD_POD_ID\\\"}){id}}" | grep -q "$RUNPOD_POD_ID" || { echo "TIMER NOT ARMED"; exit 9; }
echo "armed: pod $RUNPOD_POD_ID goes back in $1 seconds"
sleep "$1"; ask "mutation{podTerminate(input:{podId:\\\"$RUNPOD_POD_ID\\\"})}"
