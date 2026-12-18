# 철자 녹음 만들기: Kokoro로 여러 후보를 만들고, 음성 인식(sherpa-onnx whisper small.en)이 단어를 정확히 알아듣는 첫 후보를 골라요.
# 필요: pip install kokoro-onnx sherpa-onnx scipy, /tmp/kokoro 모델, github k2-fsa/sherpa-onnx asr-models 의 sherpa-onnx-whisper-small.en
# ---- asr.py ----
# import sys,json,subprocess,re,glob,os
# import numpy as np, sherpa_onnx
# d='sherpa-onnx-whisper-small.en/'
# R=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'small.en-encoder.int8.onnx',decoder=d+'small.en-decoder.int8.onnx',tokens=d+'small.en-tokens.txt',num_threads=2)
# def load(f):
#     raw=subprocess.run(['ffmpeg','-v','0','-i',f,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout
#     return np.frombuffer(raw,dtype=np.float32)
# def hear(f):
#     s=R.create_stream(); a=load(f); s.accept_waveform(16000,np.concatenate([np.zeros(4800,np.float32),a,np.zeros(8000,np.float32)])); R.decode_stream(s); return s.result.text.strip()
# norm=lambda t:re.sub('[^a-z0-9]+',' ',t.lower()).strip()
# if __name__=='__main__':
#     folder,out=sys.argv[1],sys.argv[2]
# ---- regen.py ----
import json,re,subprocess,os,sys
import numpy as np
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
import asr
tts=Kokoro('/tmp/kokoro/kokoro-v1.0.onnx','/tmp/kokoro/voices-v1.0.bin')
L=json.load(open('/home/claude/bandup/data/listening.json'))
words=[w[0] for c in L['categories'] for w in c['words']]
norm=lambda t:re.sub('[^a-z0-9]+',' ',(t or '').lower()).strip()
EQ={'forty':['40'],'ninety':['90'],'eighth':['8th'],'twelfth':['12th'],'thirteen':['13'],'thirty':['30'],'fortnight':['fortnite'],'licence':['license'],'centre':['center'],
'court':['caught'],'prey':['pray'],'sea':['c','see'],'coal':['cole'],'dam':['damn'],'law':['lore'],'bush fires':['bushfires'],'aluminum':['aluminium'],"bachelor's":['bachelors'],"master's":['masters'],
'hundred':['100'],'thousand':['1000','1 000'],'way':['weigh'],'east':[],'past':['passed'],'pass':[],'source':['sauce'],'art':[],'oval':[],'car':[],'check up':['checkup','check-up'],'percentage':[]}
def us(t): return re.sub(r'isation','ization',re.sub(r'our\b','or',re.sub(r'ise\b','ize',t)))
def ok(w,t):
    a,b=norm(w),norm(t)
    return a==b or a.replace(' ','')==b.replace(' ','') or us(a)==us(b) or b in [norm(x) for x in EQ.get(w.lower(),[])]
def hear(a24):
    a=resample_poly(a24,2,3).astype(np.float32)
    s=asr.R.create_stream(); s.accept_waveform(16000,np.concatenate([np.zeros(4800,np.float32),a,np.zeros(8000,np.float32)])); asr.R.decode_stream(s); return s.result.text.strip()
def make(w,voice,txt,lang):
    a,sr=tts.create(txt,voice=voice,speed=0.92,lang=lang); a=np.asarray(a,dtype=np.float32)
    idx=np.flatnonzero(np.abs(a)>np.abs(a).max()*0.01); a=a[max(0,idx[0]-int(.02*sr)):idx[-1]+int(.06*sr)]
    n=int(.012*sr); a[:n]*=np.linspace(0,1,n); a[-n:]*=np.linspace(1,0,n)
    a=a*(0.8/np.abs(a).max())
    return np.concatenate([np.zeros(int(.08*sr),np.float32),a,np.zeros(int(.15*sr),np.float32)]),sr
C=[('bf_emma','{}.','en-gb'),('bf_emma','{}','en-gb'),('bf_isabella','{}.','en-gb'),('bf_emma','{}!','en-gb'),('bf_alice','{}.','en-gb'),('bf_lily','{}.','en-gb'),('bf_isabella','{}','en-gb'),('af_heart','{}.','en-us'),('bm_george','{}.','en-gb'),('af_bella','{}.','en-us')]
os.makedirs('out',exist_ok=True); res={}
if os.path.exists('regen.json'): res=json.load(open('regen.json'))
for i,w in enumerate(words):
    if w in res: continue
    got=None; tried=[]
    for v,f,lang in C:
        try: a,sr=make(w,v,f.format(w),lang)
        except Exception as e: tried.append([v,f,'ERR']); continue
        t=hear(a); tried.append([v,f,t])
        if ok(w,t): got=(v,f); break
    if not got: a,sr=make(w,*[(C[0][0]),C[0][1].format(w),C[0][2]])
    name=re.sub('[^a-z0-9]+','-',w.lower()).strip('-')
    subprocess.run(['ffmpeg','-v','0','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k',f'out/{name}.mp3'],input=a.tobytes(),check=True)
    res[w]={'ok':bool(got),'pick':got,'tried':tried}
    if i%20==0: json.dump(res,open('regen.json','w'),ensure_ascii=False); print(i,flush=True)
json.dump(res,open('regen.json','w'),ensure_ascii=False,indent=0)
print('done',sum(1 for r in res.values() if not r['ok']))
