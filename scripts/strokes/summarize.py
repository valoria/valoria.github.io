"""Summarize only the projected landmarks used in the analysis."""
from prepare import matches,vid,short
from tracking import offsets
from pathlib import Path
from multiprocessing import Pool
import pandas as pd
import numpy as np
import cv2
def identity(v):
    # Bottom row of the scoreboard = Federer. Indicator dot is dark on white.
    if 'serve' not in v['events'][0]['label']:return '',0
    idx=int(v['events'][0]['position_ms'])//40
    c=cv2.VideoCapture(vid(v))
    c.set(cv2.CAP_PROP_POS_FRAMES,max(0,idx-6))
    diffs=[]
    for i in range(12):
        ok,im=c.read()
        if ok: diffs.append(im[9:11,53:55].mean()-im[14:16,53:55].mean())
    c.release()
    if not diffs:return '',0
    diff=float(np.median(diffs))
    if abs(diff)<45 or np.sum(np.sign(diffs)!=np.sign(diff))>2:return '',diff
    server='Federer' if diff>0 else 'Djokovic'
    near=server if v['events'][0]['label']=='near_court_serve' else ('Djokovic' if server=='Federer' else 'Federer')
    return near,diff
def rows(i):
    v=matches[i]
    pose=Path('poses')/(short(v)+'.npz')
    if not pose.exists():return []
    who,margin=identity(v)
    if not who:return []
    shots=[e for e in v['events'] if 'bounce' not in e['label']]
    result=[]
    with np.load(pose) as frames:
        for j,e in enumerate(shots):
            if not e['label'].startswith('near_'):continue
            kind=e.get("comment",'')
            shot={'forehand_topspin':'Forehand','backhand_topspin':'Backhand','serve':'Serve','forehand_volley':'Volley','backhand_volley':'Volley'}.get(kind)
            if not shot:continue
            hit=int(e['position_ms'])//40
            for dt in offsets:
                if str(hit+dt) not in frames: continue
                a=frames[str(hit+dt)]
                k=a[1:]
                def mid(u):return (k[u,:2]+k[u+1,:2])*.5
                def span(u):return np.linalg.norm(k[u,:2]-k[u+1,:2])
                base=mid(5); hips=mid(11)
                core=min(k[[5,6,11,12],2])
                result.append(dict(clip=int(short(v)),frame=hit,player=who,stroke=shot,side=kind.split('_')[0],
                    gap_ms=(int(e['position_ms'])-int(shots[j-1]['position_ms'])
                            if j>1 and shots[j-1]['label']=='far_court_swing' else np.nan),
                    role='Serve' if j==0 else 'Return' if j==1 else 'Rally',ms=dt*40,
                    torso=np.linalg.norm(base-hips),shoulder_width=span(5),wrist_span=span(9),
                    peak_hand=base[1]-min(k[9,1],k[10,1]),ankle_span=abs(k[15,0]-k[16,0]),
                    upper_arm_span=span(7),core_score=core,hand_score=k[9:11,2].min(),
                    foot_score=k[15:17,2].min(),white=a[0,2],score_margin=abs(margin),
                    wrist_x=k[10,0]-base[0],wrist_y=base[1]-k[10,1],right_score=k[10,2],
                    wrist_other=k[9,0]-base[0],other_y=base[1]-k[9,1],center_y=hips[1]))
    return result
if __name__=='__main__':
    with Pool(4) as pool: records=pool.map(rows,range(len(matches)))
    df=pd.DataFrame(sum(records,[]))
    df.round(4).to_csv('motion.csv',index=False)
    print(df['clip'].nunique(), 'clips used',len(df),'frames')
    for i in [0,1,2,3,7,13,26]:
        print(short(matches[i]),df[df['clip']==int(short(matches[i]))].player.unique())
