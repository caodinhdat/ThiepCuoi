"""Original short instrumental demo music. Procedural synthesis (no sampled recordings).
Re-render with Python+NumPy+ffmpeg. Only original notes, not based on existing songs."""
from pathlib import Path
import numpy as np
import wave, subprocess,tempfile
SR=44100
OUT=Path(__file__).resolve().parents[1]/"public/music"
OUT.mkdir(exist_ok=True,parents=True)
def hz(n): return 440*2**((n-69)/12)
def render(name,bpm,chords,phrases,kind):
    beat=60/bpm; n=int((len(chords)*4*beat+1.5)*SR); mix=np.zeros((n,2)); rng=np.random.default_rng(812 if kind=="piano" else 924)
    def tone(at,midi,duration,vol,pan,voice):
        f=hz(midi); t=np.arange(min(int(duration*SR),n-int(at*SR)))/SR
        if len(t)<2:return
        # soft percussive attack and decaying harmonics. Independently voiced at each note.
        attack=np.minimum(t/(.019 if voice=="piano" else .012),1)
        end=np.minimum((t[-1]-t)/.13,1)
        if voice=="piano":
            partials=[(1,1.,1.9),(2,.32,3.4),(3,.19,4.8),(4.004,.07,6),(5.008,.045,7)]
            a=sum(v*np.exp(-dec*t)*np.sin(2*np.pi*f*k*t + rng.uniform(-.12,.12)) for k,v,dec in partials)
            a+= .13*np.exp(-t*2.4)*np.sin(2*np.pi*f*1.0018*t)
        elif voice=="pluck":
            a=sum((1/k**1.4)*np.exp(-(2.1+.7*k)*t)*np.sin(2*np.pi*f*k*t+.03*k) for k in range(1,8))
        else:
            attack=np.minimum(t/.20,1);end=np.minimum((t[-1]-t)/.25,1)
            a=(np.sin(2*np.pi*f*t)+.18*np.sin(4*np.pi*f*t))*np.exp(-t*.38)
        signal=vol*attack*end*a
        i=int(at*SR); mix[i:i+len(t),0]+=signal*np.sqrt(1-pan); mix[i:i+len(t),1]+=signal*np.sqrt(pan)
    for bar,(bass,notes) in enumerate(chords):
        start=bar*4*beat
        tone(start,bass,2.7*beat,.14,.32, "piano" if kind=="piano" else "pad")
        tone(start+2*beat,bass+12,1.9*beat,.08,.35, "piano" if kind=="piano" else "pad")
        pat=[0,1,2,1,0,2,1,2] if kind=="piano" else [0,2,1,2,0,1,2,1]
        for step,x in enumerate(pat):
            tone(start+step*beat/2,notes[x],beat*1.65,.064 if step%2 else .085,.58,kind)
        for offset,midi,length in phrases[bar]:
            tone(start+offset*beat,midi,length*beat,.115,.49,kind)
    dry=mix.copy()
    for delay,vol in [(0.063,.12),(.118,.09),(.197,.07),(.311,.04)]:
        shift=int(delay*SR);mix[shift:,0]+=vol*dry[:-shift,1];mix[shift:,1]+=vol*dry[:-shift,0]
    mix*=min(.75/(np.max(np.abs(mix))+.0001),1)
    fade=int(.7*SR);mix[:fade]*=np.linspace(0,1,fade)[:,None];mix[-int(1.5*SR):]*=np.linspace(1,0,int(1.5*SR))[:,None]
    with tempfile.TemporaryDirectory() as tmp:
      wav=Path(tmp)/"track.wav"
      with wave.open(str(wav),"wb") as f:
       f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes((mix*32767).astype("<i2").tobytes())
      subprocess.run(["ffmpeg","-loglevel","error","-y","-i",str(wav),"-codec:a","libmp3lame","-b:a","96k",str(OUT/f"{name}.mp3")],check=True)
# New melodies and voicings composed for these demos; 8-bar standalone miniatures.
render("binh-minh",74,[(48,[60,64,67]),(45,[60,64,69]),(41,[60,65,69]),(43,[59,62,67]),(48,[60,64,67]),(40,[59,64,67]),(41,[60,65,69]),(48,[60,64,67])],
 [[(0,76,1.1),(1.5,79,.8),(2.5,74,1)],[(0,72,1.4),(2,76,.9),(3,74,.7)],[(.5,77,.8),(1.5,76,1),(3,72,.8)],[(0,74,1.6),(2.25,71,1.25)],[(0,76,.8),(1,79,1.5),(3,81,.75)],[(0,79,1.5),(2,76,1.5)],[(0,77,.9),(1.25,74,.8),(2.5,72,1.35)],[(0,76,1.5),(2,72,2.75)]],"piano")
render("hen-uoc",88,[(50,[62,66,69]),(47,[59,62,66]),(43,[59,62,67]),(45,[61,64,69]),(42,[57,62,66]),(47,[59,62,66]),(43,[59,62,67]),(50,[62,66,69])],
 [[(.5,69,1.1),(2,74,1.4)],[(0,73,.75),(1.25,71,1.25),(3,66,.85)],[(0,67,.95),(1.5,71,.85),(2.75,74,.85)],[(0,73,1.25),(2,69,1.4)],[(.5,66,.8),(1.5,69,1.15),(3,74,.75)],[(0,78,.9),(1.25,76,.9),(2.5,74,1.1)],[(0,71,1.3),(2,69,1.4)],[(0,66,.95),(1,69,1.2),(2.5,74,2.3)]],"pluck")
