# Copy pipeline_scripts to a scratch folder with local paths (run once before runall.sh)
# usage: bash tools/rebuild/prepare.sh <repo> <rb dir, e.g. D:/Claude/rb> <cricsheet zip>
set -e
REPO=$1; RB=$2; ZIP=$3
mkdir -p $RB/scripts $RB/out/players $RB/out/prof/m $RB/out/prof/w $RB/out/ap
cp -r $REPO/pipeline_scripts/* $RB/scripts/
cd $RB/scripts
grep -rl "/mnt/user-data" . | xargs sed -i "s#/mnt/user-data/outputs/#$RB/out/#g; s#/mnt/user-data/uploads/all_json.zip#$ZIP#g"
sed -i "s#json.load(open('$RB/out/pipeline/hub/chunks.json'))\['w2'\]#open('$RB/out/pipeline/w2_b64.txt').read()#" ap/build.py
python - "$REPO" <<'PY'
import sys
p='ap/build.py';s=open(p,encoding='utf-8').read();old="OV={'Rohit Sharma':397,'Mohammad Siraj':1488,'Abdul Samad':2057}"
s=s.replace(old,old+"\nimport json as _j,gzip as _gz,base64 as _b\nfor _t in _j.loads(_gz.decompress(_b.b64decode(open(r'%s/site/ps/ma.txt').read())))['ap']['squads'].values():\n    for _e in _t['p']:OV.setdefault(_e[0],_e[1])"%sys.argv[1])
open(p,'w',encoding='utf-8').write(s)
PY
cp profile.py $RB/out/prof/profile.py; cp ap/*.py $RB/out/ap/
echo prepared
