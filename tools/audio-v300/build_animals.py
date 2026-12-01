"""Reproduce V300 small audio clips from credited public source files.
Usage: python tools/audio-v300/build_animals.py --sources /path/to/source-cache
Requires Python/numpy and ffmpeg. Optional --fetch downloads only the declared
CC0 / CC-BY 2.0 recordings. MP3s are runtime assets; source files remain outside repo.
"""
from pathlib import Path
import argparse, hashlib, json, subprocess, urllib.request
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'assets/audio-v300'
CC0='https://creativecommons.org/publicdomain/zero/1.0/'
CCBY='https://creativecommons.org/licenses/by/2.0/'
SOURCES={
 'rhino':dict(file='rhino.mp3',title='Indian rhinoceros (Rhinoceros unicornis)',author='Breviceps',url='https://freesound.org/people/Breviceps/sounds/535810/',downloadUrl='https://cdn.freesound.org/previews/535/535810_9159316-lq.mp3',license='CC0-1.0',licenseUrl=CC0,recording='Indian rhinoceros recorded with a mobile phone; field recording.'),
 'hyena1':dict(file='hyena1.oga',title='Giggling call of a spotted hyena — Additional file 1, Ursa',author='Nicolas Mathevon, Aaron Koralek, Mary Weldele, Stephen E. Glickman, Frédéric E. Theunissen',url='https://commons.wikimedia.org/wiki/File:Giggling_call_of_a_spotted_hyena_(Crocuta_crocuta)_-_1472-6785-10-9-S1.oga',downloadUrl='https://upload.wikimedia.org/wikipedia/commons/c/cc/Giggling_call_of_a_spotted_hyena_%28Crocuta_crocuta%29_-_1472-6785-10-9-S1.oga',license='CC-BY-2.0',licenseUrl=CCBY,recording='Spotted hyena giggle bout from Ursa; supplementary recording to What the hyena\'s laugh tells (BMC Ecology 2010), doi:10.1186/1472-6785-10-9.'),
 'hyena5':dict(file='hyena5.oga',title='Giggling call of a spotted hyena — Additional file 5, Winnie',author='Nicolas Mathevon, Aaron Koralek, Mary Weldele, Stephen E. Glickman, Frédéric E. Theunissen',url='https://commons.wikimedia.org/wiki/File:Giggling_call_of_a_spotted_hyena_(Crocuta_crocuta)_-_1472-6785-10-9-S5.oga',downloadUrl='https://upload.wikimedia.org/wikipedia/commons/0/0d/Giggling_call_of_a_spotted_hyena_%28Crocuta_crocuta%29_-_1472-6785-10-9-S5.oga',license='CC-BY-2.0',licenseUrl=CCBY,recording='Spotted hyena giggle bout from Winnie; supplementary recording to What the hyena\'s laugh tells (BMC Ecology 2010), doi:10.1186/1472-6785-10-9.'),
 'crocodile-foley':dict(file='crocodile_foley.mp3',title='CrocodilianTypeGrowl',author='Ovkovko',url='https://freesound.org/people/Ovkovko/sounds/825609/',downloadUrl='https://cdn.freesound.org/previews/825/825609_17675403-lq.mp3',license='CC0-1.0',licenseUrl=CC0,recording='Physical instrument-rubbing foley designed as a crocodilian growl. This is NOT a wild crocodile field recording, and no unrelated animal has been relabelled.')
}
# identifier, source ID, start, end, playback rate, peak target.
SPECS=[
 ('rhino-call-1','rhino',.025,.72,1,.54),
 ('rhino-call-2','rhino',1.15,1.89,1,.54),
 ('rhino-hurt-1','rhino',2.10,2.65,1.03,.52),
 ('hyena-call-1','hyena1',.065,.99,1,.52),
 ('hyena-call-2','hyena5',.10,.99,1,.52),
 ('hyena-hurt-1','hyena5',.315,.665,1.02,.50),
 ('crocodile-call-1','crocodile-foley',.06,1.28,1,.49),
 ('crocodile-call-2','crocodile-foley',2.32,3.73,1,.49),
 ('crocodile-hurt-1','crocodile-foley',.69,1.24,1.04,.49),
]

def main():
 p=argparse.ArgumentParser();p.add_argument('--sources',type=Path,required=True);p.add_argument('--fetch',action='store_true');args=p.parse_args();args.sources.mkdir(parents=True,exist_ok=True);(OUT/'animals').mkdir(parents=True,exist_ok=True)
 manifest=dict(version=300,note='Indian rhinoceros and spotted-hyena calls are real species recordings. Crocodile sounds are an explicitly credited, recorded physical-foley growl design, not a crocodile field recording. Hurt variants are short edits of ordinary calls/foley for game response, not recordings of injured animals. All clips have edge fades and are mono 44.1 kHz / 96 kbps MP3.',sources=SOURCES,files=[])
 for source in SOURCES.values():
  file=args.sources/source['file']
  if not file.exists() and args.fetch:
   file.write_bytes(urllib.request.urlopen(urllib.request.Request(source['downloadUrl'],headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read())
  source['sourceSha256']=hashlib.sha256(file.read_bytes()).hexdigest()
 for name,source_id,start,end,rate,peak in SPECS:
  source=SOURCES[source_id];length=(end-start)/rate;fade_in=.012;fade_out=min(.085,length*.20)
  filters=f'atrim=start={start}:end={end},asetpts=PTS-STARTPTS,aresample=44100,asetrate={round(44100*rate)},aresample=44100,highpass=f=55,lowpass=f=8000,afade=t=in:d={fade_in},afade=t=out:st={length-fade_out}:d={fade_out}'
  data=subprocess.check_output(['ffmpeg','-v','error','-i',str(args.sources/source['file']),'-af',filters,'-ac','1','-ar','44100','-f','f32le','-'])
  pcm=np.frombuffer(data,dtype=np.float32).copy();pcm*=peak/max(float(abs(pcm).max()),1e-6)
  dest=OUT/'animals'/(name+'.mp3')
  subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','44100','-ac','1','-i','-','-codec:a','libmp3lame','-b:a','96k','-map_metadata','-1','-y',str(dest)],input=pcm.tobytes(),check=True)
  decoded=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(dest),'-f','f32le','-ar','44100','-ac','1','-']),dtype=np.float32)
  info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=codec_name,sample_rate,channels','-of','json',str(dest)]))
  record=dict(file='animals/'+dest.name,species=name.split('-')[0],role='hurt' if '-hurt-' in name else 'call',sourceId=source_id,sourceUrl=source['url'],author=source['author'],license=source['license'],licenseUrl=source['licenseUrl'],transforms=dict(sourceStartSeconds=start,sourceEndSeconds=end,playbackRate=rate,mono=True,highpassHz=55,lowpassHz=8000,fadeInSeconds=fade_in,fadeOutSeconds=fade_out,normalizedPeak=peak),bytes=dest.stat().st_size,decodedSeconds=len(decoded)/44100,peak=float(abs(decoded).max()),rms=float(np.sqrt(np.mean(decoded**2))),sha256=hashlib.sha256(dest.read_bytes()).hexdigest(),ffprobe=info)
  assert np.isfinite(decoded).all() and .1<record['peak']<.8 and record['rms']>.008
  assert info['streams'][0]['channels']==1 and len(decoded)>1000
  manifest['files'].append(record)
 manifest['totalBytes']=sum(f['bytes'] for f in manifest['files'])
 (OUT/'animal-sources.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'files':len(manifest['files']),'bytes':manifest['totalBytes'],'maxPeak':max(f['peak'] for f in manifest['files'])}))
if __name__=='__main__':main()
