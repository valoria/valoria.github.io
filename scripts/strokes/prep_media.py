"""Optional source retrieval. Run before tracking.py to repeat video inference."""
from pathlib import Path
from urllib.request import urlopen
from hashlib import sha256
import json
import time

def fetch(path, url, checksum=None):
    path=Path(path)
    if not path.exists():
        with urlopen(url, timeout=120) as response:
            content=response.read()
        if checksum and sha256(content).hexdigest()!=checksum:
            raise ValueError('Source changed for '+str(path))
        path.write_bytes(content)
    if checksum and sha256(path.read_bytes()).hexdigest()!=checksum:
        raise ValueError('Checksum mismatch')
if __name__=='__main__':
    fetch('hf_test.json','https://huggingface.co/datasets/OpenSportsLab/soccernetpro-localization-tennis/resolve/main/annotations-localization-test.json',
          '4c6c88216f3526b365c094e5c38066564a05032db825017bcd59a2ce62bba303')
    fetch('rtm.onnx','https://huggingface.co/bukuroo/RTMPose-ONNX/resolve/main/rtmpose-m.onnx',
          '8ed9cd4724582d00e7978c297472365946277185ecc448d4ad47f4f376ae3208')
    from prepare import matches,vid,url
    Path('vid').mkdir(exist_ok=True)
    hashes=json.loads(Path('clips.json').read_text())
    for i,v in enumerate(matches):
        print(i+1,vid(v))
        fetch(vid(v),url(v),hashes[vid(v)])
