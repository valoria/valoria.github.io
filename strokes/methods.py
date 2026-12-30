"""Clean single-camera pose estimates and measure within-swing changes."""
import numpy as np
import pandas as pd

def clean(df, cutoff=.25, returns=True):
    d=df.copy()
    if not returns:
        d=d[d.role!='Return'].copy()
    d["event"]=d["clip"].astype(str)+"-"+d.frame.astype(str)
    assert not d.duplicated(["event","ms"]).any()
    d=d[(d.white>=.20)&(d.core_score>=.30)&d.torso.between(5,17)].copy()
    group=d.groupby("event")
    d["scale"]=group.torso.transform("median")
    d=d[group.torso.transform("size")>=5].copy()
    # Projected wrist separation, horizontal ankle gap and wrist height in projected torso lengths
    for metric in ["wrist_span","wrist_y","ankle_span","upper_arm_span"]:
        d[metric]=d[metric]/d.scale
    d.loc[(d.hand_score<cutoff)|~d.wrist_span.between(0,3.75),"wrist_span"]=np.nan
    d.loc[(d.right_score<cutoff)|~d.wrist_y.between(-2.2,2.2),"wrist_y"]=np.nan
    d.loc[(d.foot_score<cutoff)|~d.ankle_span.between(0,3.5),"ankle_span"]=np.nan
    return d

def pair(df,stroke,metric,start,end):
    data=df[df.stroke==stroke].pivot(index=["player","clip","frame"],columns="ms",values=metric)
    paired=data[[start,end]].dropna().copy()
    paired["change"]=paired[end]-paired[start]
    return paired.reset_index()

def describe_change(paired):
    return paired.groupby("player").agg(n=("change","size"),clips=("clip","nunique"),
        median_change=("change","median"),q1=("change",lambda x:x.quantile(.25)),
        q3=("change",lambda x:x.quantile(.75)),increased=("change",lambda x:(x>0).sum()))

