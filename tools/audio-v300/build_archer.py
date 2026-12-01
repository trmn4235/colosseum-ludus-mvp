"""Rebuild V300 bow clips; --sources is a scratch cache. Add --fetch to download credited CC0 previews."""
from pathlib import Path
import json,subprocess,hashlib,argparse,urllib.request
import numpy as np
repo=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser();parser.add_argument('--sources',type=Path,required=True);parser.add_argument('--fetch',action='store_true');args=parser.parse_args()
root=args.sources;root.mkdir(parents=True,exist_ok=True)
out=repo/'assets/audio-v300/archer';out.mkdir(parents=True,exist_ok=True)
sources={k.removeprefix('bow-'):v for k,v in json.loads((out.parent/'archer-sources.json').read_text())['sources'].items()}
for k,source in sources.items():
 file=root/(k+'-source.mp3')
 if args.fetch and not file.exists():file.write_bytes(urllib.request.urlopen(urllib.request.Request(source['downloadUrl'],headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read())
specs=[('bow-draw-1','draw',0,1.3,1.3,5000,.46),('bow-release-1','release',.185,.54,1,9000,.58),('arrow-flight-1','flight',0,.46,1,6000,.38),('arrow-hit-1','hit',.275,.68,1,9000,.60)]
files=[]
for name,key,start,end,tempo,low,peak in specs:
 duration=(end-start)/tempo
 af=f'atrim=start={start}:end={end},asetpts=PTS-STARTPTS,atempo={tempo},highpass=f=85,lowpass=f={low},afade=t=in:d=0.004,afade=t=out:st={max(0,duration-.055)}:d=0.055'
 x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(root/(key+'-source.mp3')),'-af',af,'-ar','44100','-ac','1','-f','f32le','-']),np.float32).copy()
 x*=peak/max(1e-8,float(max(abs(x))))
 file=out/(name+'.mp3')
 subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','44100','-ac','1','-i','-','-map_metadata','-1','-codec:a','libmp3lame','-b:a','96k','-y',str(file)],input=x.tobytes(),check=True)
 decoded=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(file),'-ar','44100','-ac','1','-f','f32le','-']),np.float32)
 info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=codec_name,sample_rate,channels','-of','json',str(file)]))
 r={'file':'archer/'+file.name,'role':key,'sourceId':'bow-'+key,'sourceUrl':sources[key]['url'],'author':sources[key]['author'],'license':sources[key]['license'],'licenseUrl':sources[key]['licenseUrl'],'transforms':{'sourceStartSeconds':start,'sourceEndSeconds':end,'tempo':tempo,'mono':True,'highpassHz':85,'lowpassHz':low,'fadeInSeconds':.004,'fadeOutSeconds':.055,'normalizedPeak':peak},'bytes':file.stat().st_size,'decodedSeconds':len(decoded)/44100,'peak':float(max(abs(decoded))),'rms':float(np.sqrt(np.mean(decoded**2))),'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'ffprobe':info}
 assert np.isfinite(decoded).all() and r['peak']<.8 and r['rms']>.005 and info['streams'][0]['channels']==1
 files.append(r)
for k,s in sources.items():s['sourceSha256']=hashlib.sha256((root/(k+'-source.mp3')).read_bytes()).hexdigest()
manifest={'version':300,'note':'Bow/arrow sound recordings and recorded whip foley. Arrow-flight is deliberately a foley design, not a field recording of an arrow. Publicly served Freesound preview MP3s were trimmed, filtered, normalized and converted to mono 44.1kHz MP3 96kbps.','sources':{'bow-'+k:v for k,v in sources.items()},'files':files,'totalBytes':sum(r['bytes'] for r in files)}
(out.parent/'archer-sources.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps({'files':len(files),'bytes':manifest['totalBytes']}))
