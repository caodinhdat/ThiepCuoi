"""Original short instrumental demo music. Procedural synthesis (no sampled recordings).
Re-render with Python+NumPy+ffmpeg. Only original notes, not based on existing songs."""
from pathlib import Path
import numpy as np
import wave, subprocess,tempfile, sys
SR=44100
OUT=Path(__file__).resolve().parents[1]/"public/music"
OUT.mkdir(exist_ok=True,parents=True)
def hz(n): return 440*2**((n-69)/12)
def render(name,bpm,chords,phrases,kind):
    if len(sys.argv)>1 and name not in sys.argv[1:]:return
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

# V34: four additional original miniatures, created for this project. No reference
# melody or sampled performance. Different pacing, voicing and phrasing.
render("thu-gui-nhau",76,[(53,[60,69,72]),(48,[58,64,67]),(50,[57,65,69]),(43,[58,62,67]),(46,[57,60,65]),(45,[55,60,64]),(43,[58,62,65]),(48,[55,64,67]),(50,[57,65,69]),(46,[57,60,65])],
 [[(.25,72,1.5),(2.5,74,.8)],[(0,67,1.7),(2.5,70,1)],[(.5,69,.95),(1.75,77,1.3),(3.25,76,.6)],[(0,74,1.5),(2.5,70,1.15)],[(.25,72,2),(2.75,69,.9)],[(0,67,1.2),(1.75,64,1.3)],[(0,70,1.3),(2,72,1.5)],[(.5,76,.9),(2,74,1.3)],[(0,77,1.5),(2,72,.9)],[(0,69,1.25),(2,65,2)]],"piano")
render("vuon-som",82,[(47,[59,63,66]),(44,[56,63,68]),(52,[59,64,68]),(49,[61,64,68]),(42,[58,61,66]),(44,[56,59,63]),(52,[56,59,64]),(47,[58,63,66])],
 [[(0,71,.8),(1.5,70,.7),(2.5,75,1.15)],[(.25,73,.85),(1.75,68,1.3)],[(0,76,.85),(1.25,75,.8),(2.75,71,1)],[(.5,73,.9),(2.25,68,1.25)],[(0,66,1.35),(2,70,.85),(3.25,73,.55)],[(.5,75,.9),(2,71,1.3)],[(0,76,1.15),(1.75,71,1.2)],[(.25,70,.9),(1.75,66,2)]],"pluck")
render("ngay-chung-doi",108,[(45,[57,61,64]),(40,[56,59,64]),(42,[57,61,66]),(37,[56,61,64]),(38,[57,62,66]),(40,[59,64,68]),(45,[57,61,64]),(47,[59,62,66]),(38,[57,62,66]),(40,[56,62,64]),(45,[57,61,64]),(45,[57,64,69])],
 [[(0,69,.6),(1,73,.65),(2.5,76,.8)],[(.5,71,.65),(1.75,68,.7),(3,76,.8)],[(0,78,.9),(1.75,76,.8),(3,73,.6)],[(.25,68,.75),(1.5,73,.85)],[(0,74,.9),(1.5,69,.8),(3,78,.7)],[(.5,80,.75),(2,76,1.1)],[(0,73,.65),(1,76,.55),(2.5,69,.9)],[(0,71,.8),(1.5,74,.85),(3,78,.7)],[(.25,76,.8),(1.75,74,.9)],[(0,71,.7),(1.5,68,.7),(2.75,74,.8)],[(0,73,.9),(2,76,1.15)],[(.5,81,.75),(2,69,2)]],"pluck")
render("anh-den-vang",78,[(51,[58,65,67]),(48,[58,63,67]),(44,[55,60,63]),(46,[56,60,65]),(51,[58,62,67]),(55,[58,63,67]),(48,[55,58,63]),(41,[56,60,63]),(46,[57,60,65]),(51,[58,63,67])],
 [[(.5,75,1.3),(2.75,79,.85)],[(0,77,.9),(1.5,75,1.75)],[(.25,72,1.1),(2.25,67,1.1)],[(0,70,.95),(1.5,72,.8),(2.75,77,.9)],[(0,74,1.5),(2,67,1.2)],[(.5,79,1.1),(2.25,75,1.4)],[(0,70,.9),(1.5,75,.9),(3,72,.8)],[(.75,68,1.1),(2.5,72,1.2)],[(0,77,1.1),(1.75,74,1.4)],[(0,70,1),(1.5,75,2.2)]],"piano")
