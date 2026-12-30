"""Run RTMPose on the near-side player. Expects OpenSportsLab clips in vid/."""
from pathlib import Path
import os, json, cv2, numpy as np
import onnxruntime as ort
from multiprocessing import Pool
from prepare import matches, short, vid
cv2.setNumThreads(1)
offsets = [-8,-6,-4,-2,0,2,4,6,8]
def init(model='rtm.onnx'):
    global session
    options=ort.SessionOptions()
    options.intra_op_num_threads=1
    options.inter_op_num_threads=1
    session=ort.InferenceSession(model,options,providers=['CPUExecutionProvider'])
def locate(im,near_net):
    # Both competitors wore white. Smooth the near-side white-pixel response
    # to suppress isolated lines. Avoid the umpire, scoreboard and the net.
    h,w=im.shape[:2]
    assert (h,w)==(144,256)
    mn=im.min(2).astype('float32')
    sat=im.max(2)-mn
    mask=np.clip((mn-140)/56,0,1)*np.clip((47-sat)/28,0,1)
    mask[:69,:]=0
    mask[69:88,210:]=0
    mask[69:85,:40]=0
    mask[:, :3]=mask[:,-3:]=0
    if not near_net:mask[:80,:]=0
    prob=cv2.GaussianBlur(mask,(11,15),2.2,sigmaY=3.4)
    _,score,_,(x,y)=cv2.minMaxLoc(prob)
    # The brightest patch is generally a shirt or shorts.
    return x,y+3,score
def pose(im,net):
    x,y,white=locate(im,net)
    height=np.clip(0.42*y+9,38,62)
    a=256/height
    mat=np.float32([[a,0,96-a*x],[0,a,128-a*y]])
    crop=cv2.warpAffine(im,mat,(192,256),flags=cv2.INTER_CUBIC)
    rgb = cv2.cvtColor(crop,cv2.COLOR_BGR2RGB)
    z=(rgb.astype(np.float32)-np.float32([123.675,116.28,103.53]))/np.float32([58.395,57.12,57.375])
    X,Y=session.run(None,{'input':np.ascontiguousarray(z.transpose(2,0,1)[None])})
    k=np.column_stack([x+(X[0].argmax(1)*.5-96)/a,y+(Y[0].argmax(1)*.5-128)/a,
                      np.minimum(X[0].max(1),Y[0].max(1))])
    return np.vstack(([x,y,white],k))
def track(i):
    v=matches[i]
    dest=Path('poses')/(short(v)+'.npz')
    if not Path(vid(v)).exists() or dest.exists():return
    events=[e for e in v['events'] if e['label'].startswith('near_court_s') and
            e.get('comment','') in ('serve','forehand_topspin','backhand_topspin','forehand_volley','backhand_volley','backhand_slice','forehand_slice')]
    frames={int(e['position_ms'])//40+dt:('volley' in e['comment']) for e in events for dt in offsets}
    cap=cv2.VideoCapture(vid(v))
    coords={}
    frame=0
    while cap.grab():
        if frame in frames:
            im=cap.retrieve()[1]
            if im is not None:coords[str(frame)]=pose(im,frames[frame])
        frame+=1
    cap.release()
    np.savez_compressed(dest,**coords)
    return i
if __name__=='__main__':
    from time import time
    Path('poses').mkdir(exist_ok=True)
    start=time()
    with Pool(4,initializer=init) as pool:
        for i in pool.imap_unordered(track,range(len(matches))):
            if i is not None:print(i,round(time()-start,1),flush=True)
