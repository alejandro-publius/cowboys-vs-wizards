import hashlib,json,pathlib,subprocess,sys
d=pathlib.Path('.artifacts/reel-check')
def load(name): return json.loads((d/name).read_text())
def digest(name): return hashlib.sha256((d/name).read_bytes()).hexdigest()
def save(name,v): (d/name).write_text(json.dumps(v,indent=2)+'\n')
pin='8d913d14622f83d00e876b079f58d957e8c66f44'
def inspect():
 clip=load('singularity.json')
 browser=load('browser.json')
 assert clip['build']['commit']==browser['revision']==pin
 assert clip['build']['indexHtmlSha256']==browser['page']['sha256'] and browser['pass']
 assert not browser['consoleErrors'] and not browser['exceptions']
 assert clip['videoSha256']==digest('singularity.mp4')
 streams=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=codec_name,width,height,avg_frame_rate,nb_read_frames','-of','json',str(d/'singularity.mp4')]))['streams']
 assert len(streams)==1
 media={k:streams[0][k] for k in ('codec_name','width','height','avg_frame_rate','nb_read_frames')}
 assert media=={'codec_name':'h264','width':1280,'height':720,'avg_frame_rate':'60/1','nb_read_frames':str(clip['frames'])}
 v=clip['verification']
 e=v['event']; expect=v['expected']; seen=v['observed']
 assert clip['scene']=='singularity' and e['type']=='spell' and e['side']=='wizard'
 assert e['cardId']=='wizard-singularity-71' and e['target']=='cowboy-sheriff-0'
 assert seen['before']['orbs']==expect['before']==[3] and seen['contact']['orbs']==seen['after']['orbs']==expect['after']==[2]
 assert seen['before']['ms']<expect['scheduledContactMs']<=seen['contact']['ms'] and seen['contact']['frame']==137
 assert e['left']==2 and seen['after']['phase'] is None
 return {'captureRevision':pin,'page':browser['page'],'videoSha256':clip['videoSha256'],'renderRoute':clip['scene'],'fixture':'Singularity against one Sheriff in the captured clip','renderedAction':v,'decodedMedia':media,'inputSha256':{n:digest(n) for n in ('singularity.json','browser.json','singularity.mp4')}}
def judge(offer,actual):
 if offer['captureRevision']!=actual['captureRevision']: return 'refused build mismatch'
 if offer!=actual: return 'refused evidence mismatch'
 return 'accepted'
if sys.argv[1]=='produce':
 evidence=inspect()
 save('handoff.json',evidence)
 print(json.dumps({'captureRevision':pin,'handoffSha256':digest('handoff.json')}))
else:
 offer=load('handoff.json'); actual=inspect()
 positive=judge(offer,actual)
 control=judge({**offer,'captureRevision':'732bf6a63ef2d621f47dda56b147961ef769c77f'},actual)
 assert (positive,control)==('accepted','refused build mismatch')
 result={'matching':positive,'stale':control,'handoffSha256':digest('handoff.json'),'evidence':actual}
 save('review.json',result)
 print(json.dumps(result))
