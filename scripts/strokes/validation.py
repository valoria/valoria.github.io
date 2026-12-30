"""Optional server cross-check against Zindaras' independent match chart."""
from prepare import matches,short
import re,csv,pandas as pd
from pathlib import Path
from urllib.request import urlopen
from collections import Counter

match='20190714-M-Wimbledon-F-Roger_Federer-Novak_Djokovic'
if not Path("raw_chart.csv").is_file():
    url='https://raw.githubusercontent.com/JeffSackmann/tennis_MatchChartingProject/master/charting-m-points-2010s.csv'
    with urlopen(url,timeout=120) as resp:
        Path('raw_chart.csv').write_bytes(b''.join(row for row in resp if row.startswith((match+',').encode())))
def chart_sequence(row):
    # Ignore serve, depth and errors. F/B include slices. V combines volley types.
    codes=re.findall('[fbvzsroyuijhkmlp]',row[11] or row[10])
    return ''.join('F' if c in 'frul' else 'B' if c in 'bsym' else 'V' if c in 'vzhijk' else 'O' for c in codes)
def clip_sequence(v):
    def label(s):
        if 'volley' in s:return 'V'
        return s[0].upper() if s else '?'
    return ''.join(label(e.get('comment','')) for e in v['events'] if 'swing' in e['label'])
if __name__=='__main__':
    d=pd.read_csv('motion.csv')
    with open('raw_chart.csv') as f: mcp=list(csv.reader(f))
    assert len(mcp)==422
    obs=[clip_sequence(v) for v in matches]
    exp=[chart_sequence(r) for r in mcp]
    checks=[]
    for i,v in enumerate(matches):
        seq=obs[i]
        if len(seq)<6 or obs.count(seq)!=1 or exp.count(seq)!=1: continue
        j=exp.index(seq)
        if abs(i/len(obs)-j/len(exp))>.042: continue
        server='Federer' if mcp[j][9]=='1' else 'Djokovic'
        select=d[d['clip']==int(short(v))]
        if not len(select):continue
        near=select.player.iloc[0]
        from_score=near if v['events'][0]['label']=='near_court_serve' else ('Federer' if near=='Djokovic' else 'Djokovic')
        checks.append(dict(clip=int(short(v)),point=j+1,strokes=len(seq),
                           inferred=from_score,chart=server,agree=server==from_score))
    val=pd.DataFrame(checks)
    print(len(val),'unique matches,',val.agree.sum(),'consistent servers.')
    val.to_csv('server_checks.csv',index=False)
