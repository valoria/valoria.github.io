"""Export reproducible, aggregated pose measurements for the web figure."""
from pathlib import Path
import sys, json
import pandas as pd
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[2] / "strokes"))
from methods import clean, pair

def summary(frames,col):
    series=frames[col].dropna()
    if not len(series):return [0,None,None,None]
    return [len(series)]+[round(v,8) for v in series.quantile([.5,.25,.75]).tolist()]

def stats(raw):
    result={}
    for scope,include in [('all',True),('rallies',False)]:
        d=clean(raw,returns=include)
        modes={}
        for st in ['Forehand','Backhand','Serve','Volley']:
            rows=d[d.stroke==st]
            entry={}
            for metric in ['wrist_span','wrist_y','ankle_span']:
                start,end=(0,240) if st=='Serve' else (-160,160)
                paired=pair(rows,st,metric,start,end)
                out={}
                for name in ['Federer','Djokovic']:
                    player=rows[rows.player==name]
                    sub=paired[paired.player==name]
                    out[name]=dict(points=[summary(player[player.ms==t],metric) for t in range(-320,321,80)],
                                change=summary(sub,'change'),up=int((sub.change>0).sum()),total=player.event.nunique())
                entry[metric]=out
            modes[st]=entry
        result[scope]=modes
    return result
if __name__=='__main__':
    root = Path("strokes")
    data=stats(pd.read_csv(root/"motion.csv"))
    (root/"curves.json").write_text(json.dumps(data,separators=(',',':'),allow_nan=False))

