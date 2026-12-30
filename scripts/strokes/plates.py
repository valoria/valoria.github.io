"""Select typical observed examples for three fixed, side-by-side pose diagrams."""
from pathlib import Path
import json, sys
import numpy as np
import pandas as pd
from prepare import matches, short

here = Path(__file__).resolve().parent
data = here if (here/'motion.csv').exists() else here.parent
if not (data/'motion.csv').exists():
    data = here.parents[1] / 'strokes'
sys.path.insert(0,str(data))
from methods import clean

labels = {short(v):v['inputs'][0]['path'] for v in matches}
phases = [-160,0,160]

def collect():
    # Keep intact triples, excluding returns. Use backhand volleys for both players.
    d = clean(pd.read_csv(data/'motion.csv'),returns=False)
    d = d[d.ms.isin(phases) & ((d.stroke != 'Volley') | (d.side == 'backhand'))].copy()
    d = d[d[['hand_score','foot_score']].min(axis=1)>=.18]
    d = d[d.groupby('event').ms.transform('size')==3]
    for (stroke,player),s in d.groupby(['stroke','player']):
        records = []
        for event,r in s.groupby('event'):
            a = r.sort_values('ms').iloc[0]
            with np.load(here/'poses'/f'{a["clip"]}.npz') as f:
                pts = np.stack([f[str(a.frame+ms//40)][1:].astype(float) for ms in phases])
            hip = pts[:,11:13,:2].mean(axis=1,keepdims=True)
            coords = (pts[:,:,0:2]-hip)/a.scale
            records.append((event,pts,coords,a.scale))
        xy = np.stack([rec[2] for rec in records])
        center = np.median(xy,axis=0)
        # Compare a whole stroke with the median configuration at the same phases.
        # Equal weight per phase. Each elbow and wrist counts twice.
        weights = np.array([1,1,2,2,2,2,1,1,1,1,1,1])
        diff = np.linalg.norm(xy[:,:,5:] - center[:,5:],axis=-1)
        distance = np.average(diff,axis=-1,weights=weights).mean(axis=1)
        # Avoid showing a very uncertain exemplar if a clearer one is available.
        quality=np.array([rec[1][:,5:,2].min() for rec in records])
        clear = quality>=.22
        if stroke in ["Forehand","Backhand"]:
            # Avoid merging both ankles in the featured projection.
            j = 2 if stroke == "Backhand" else 1
            clear &= (abs(xy[:,j,15,0]-xy[:,j,16,0])>=.35)
        if stroke == "Serve":
            # Require two distinct arms at the serve mark to reject duplicated wrists.
            separate = (xy[:,1,9,1]-xy[:,1,10,1] > 1)
            clear &= separate
        assert clear.any()
        rank = np.argsort(np.where(clear,distance,np.inf),kind='stable')
        choice = records[rank[0]]
        event,pts,xy1,scale = choice
        print(stroke,player,len(records),int(clear.sum()),len(s["clip"].unique()),event,
              'min score',round(quality[rank[0]],2),'error',round(distance[rank[0]],3))
        print(' wrist span',np.round(np.linalg.norm(xy1[:,9]-xy1[:,10],axis=-1),2),
              'height',np.round(xy1[:,5:7,1].mean(axis=1)-xy1[:,10,1],2))
        # For the small volley sample, use this only as an illustration.
        yield stroke,player,dict(event=event,n=len(records),clips=int(s["clip"].nunique()),clear=int(clear.sum()),
            path=labels[event.split('-')[0]],scale=round(scale,5),points=pts.round(4).tolist())
        
def build():
    groups={}
    for stroke,player,item in collect():
        groups.setdefault(stroke,{})[player]=item
    (data/'examples.json').write_text(json.dumps(groups,separators=(',',':'))+'\n')

if __name__=='__main__':
    build()
