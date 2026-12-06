set -u
S=/d/Claude/rb/scripts; O=/d/Claude/rb/out
G=$1; if [ $G = m ]; then D=$O/pipeline; PRE=t20; else D=$O/wpipe; PRE=w20; fi
cd $O
for s in ps dna extra pq mu vn mx; do python -I $S/$s.py $G > prof/$G/$s.log 2>&1 || echo "FAIL $G $s"; done
python -I $S/ap/rec.py $PRE $D $O/prof/$G/rc_b64.txt $O/players/styles_$G.pkl $O/prof/$G/pe_b64.txt > prof/$G/rec.log 2>&1 || echo "FAIL $G rec"
python -I $S/ap/xi.py $PRE $D $O/prof/$G/xi > prof/$G/xi.log 2>&1 || echo "FAIL $G xi"
cd $D
if [ $G = w ]; then for f in ratings war qrt pbw jq; do [ -f w20_$f.pkl ] && cp -f w20_$f.pkl t20_$f.pkl; done; W2=world2_w; else W2=world2; fi
python -I $S/lab.py > lab.log 2>&1 || echo "FAIL $G lab"
python -I $S/$W2.py > w2.log 2>&1 || echo "FAIL $G w2"
python -I $S/ext.py > ext.log 2>&1 || echo "FAIL $G ext"
echo done $G
