import json,collections,os
matches=sorted([v for v in json.load(open('hf_test.json'))['data'] if v['metadata']['base_video']=='wimbledon_2019_mens_final_djokovic_federer'],key=lambda v:v['metadata']['segment_start'])
def short(v):return str(v['metadata']['segment_start'])
def vid(v):return 'vid/'+short(v)+'.mp4'
def url(v):return 'https://huggingface.co/datasets/OpenSportsLab/soccernetpro-localization-tennis/resolve/main/'+v['inputs'][0]['path']
