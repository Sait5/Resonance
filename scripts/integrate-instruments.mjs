import fs from 'node:fs';
const path='app/page.tsx';let s=fs.readFileSync(path,'utf8');
s=s.replace('import { Canvas, useFrame } from "@react-three/fiber";','import { InstrumentStage } from "@/components/instrument-stage";\nimport { useInstrument } from "@/hooks/use-instrument";\nimport { PLAYABLE, noteName } from "@/lib/instrument-engine";');
s=s.replace('import { Bounds, Center, ContactShadows, Html, OrbitControls, useGLTF } from "@react-three/drei";','');
s=s.replace(/const PIANO: Note\[\] = .*?;\n/,'const PIANO: Note[] = PLAYABLE.piano.map(midi=>({note:noteName(midi),midi,key:PIANO_KEYS[midi-48]??"",black:[1,3,6,8,10].includes(midi%12)}));\n');
s=s.replace(/  electric: \[.*?\],\n/,'  electric: PLAYABLE.electric.map((midi,i)=>({note:noteName(midi),midi,key:"ASDFGH"[i]})),\n');
s=s.replace(/  bass: \[.*?\],\n/,'  bass: PLAYABLE.bass.map((midi,i)=>({note:noteName(midi),midi,key:"ASDF"[i]})),\n');
s=s.replace(/  violin: \[.*?\],\n/,'  violin: PLAYABLE.violin.map((midi,i)=>({note:noteName(midi),midi,key:"ASDF"[i]})),\n');
s=s.replace(/  saxophone: \[.*?\],\n/,'  saxophone: PLAYABLE.saxophone.map((midi,i)=>({note:noteName(midi),midi,key:"ASDFGHJK"[i]})),\n');
s=s.replace(/  trumpet: \[.*?\],\n/,'  trumpet: PLAYABLE.trumpet.map((midi,i)=>({note:noteName(midi),midi,key:"ASDFGHJKL;Q"[i]})),\n');
s=s.replace('{note:"Crash",key:"K",midi:49}', '{note:"Crash",key:"K",midi:49},{note:"Floor Tom",key:"L",midi:43}');
s=s.slice(0,s.indexOf('const MODEL:'))+s.slice(s.indexOf('const SONGS ='));
s=s.slice(0,s.indexOf('function useInstrumentAudio'))+`function useInstrumentAudio(id:InstrumentId){const {engine}=useInstrument(id);return useCallback((midi:number)=>engine.pulse(midi),[engine]);}\n\n`+s.slice(s.indexOf('function Controls'));
const home=`function InstrumentHome({id,locale,openCatalog}:{id:InstrumentId;locale:Locale;openCatalog:()=>void}){
  const t=COPY[locale],info=INSTRUMENTS.find(x=>x.id===id)!,notes=SETS[id];
  const {engine,midiConnected,active}=useInstrument(id);
  const [playing,setPlaying]=useState(false),[speed,setSpeed]=useState(1),[songIndex,setSongIndexState]=useState(0),[elapsed,setElapsed]=useState(0);
  const play=useCallback((midi:number)=>engine.pulse(midi),[engine]);
  useEffect(()=>{
    const down=(e:KeyboardEvent)=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable]')))return;
      const note=notes.find(n=>n.key&&n.key.toLowerCase()===e.key.toLowerCase());if(note){e.preventDefault();void engine.noteOn(note.midi,'keyboard:'+e.code);}};
    const up=(e:KeyboardEvent)=>engine.noteOff('keyboard:'+e.code);
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);engine.stopPrefix('keyboard:');};
  },[engine,notes]);
  useEffect(()=>{
    if(!playing||!engine.ready)return;
    const started=performance.now(),offset=elapsed;let beat=Math.floor(offset/.56)-1;
    const timer=setInterval(()=>{
      const time=offset+(performance.now()-started)/1000*speed;
      if(time>=SONGS[songIndex].duration){setPlaying(false);setElapsed(0);return;}
      setElapsed(time);const next=Math.floor(time/.56);
      if(next!==beat){beat=next;const requested=SONGS[songIndex].sequence[beat%SONGS[songIndex].sequence.length];const mapped=notes.reduce((a,b)=>Math.abs(a.midi-requested)<Math.abs(b.midi-requested)?a:b);engine.pulse(mapped.midi,.45/speed);}
    },20);
    return()=>{clearInterval(timer);engine.stopPrefix('auto:');};
  },[playing,speed,songIndex,engine,engine.ready,notes]);
  const setSong=(i:number)=>{setSongIndexState(i);setElapsed(0);setPlaying(false);};
  return <main className="instrument-home v3-home"><section className="hero-scene light-hero real-hero"><div className="scene-copy dark-copy"><div className="eyebrow"><i/>INSTRUMENT {String(INSTRUMENTS.findIndex(x=>x.id===id)+1).padStart(2,"0")} / 08</div><h1>{info[locale]}</h1><p>{locale==="ru"?"Нажимайте на детали инструмента. Удерживайте клавиши, чтобы играть вместе.":"Touch the instrument parts. Hold keys to play together."}</p><div className="hero-actions"><button className="primary-action" disabled={!engine.ready} onClick={()=>play(notes.find(n=>n.midi===60)?.midi??notes[0].midi)}><Play size={15} fill="currentColor"/>{t.play}</button><button className="text-action dark-action" onClick={openCatalog}>{t.all}<span>08</span></button></div><a className="model-credit" href={info.source} target="_blank" rel="noreferrer">{t.model}: {info.author} · {info.author==="3D Assets"?"CC0":"CC BY"}</a></div>
  <InstrumentStage engine={engine} drag={t.drag}/><div className={\`note-readout dark-readout \${active.length?"visible":""}\`}><span>{t.now}</span><strong>{active.map(m=>notes.find(n=>n.midi===m)?.note??noteName(m)).join(' · ')||"—"}</strong></div></section>
  <section className="play-dock"><div className="dock-title"><span>PLAY / 3D + KEYBOARD</span><small>{id==='saxophone'?(locale==='ru'?'Альт-саксофон E♭ · концертный строй':'Eb alto · concert pitch'):id==='trumpet'?(locale==='ru'?'Труба B♭ · концертный строй':'Bb trumpet · concert pitch'):t.hint}</small></div>
  {!engine.ready?<div className="sample-progress" role="status">{engine.error?(locale==='ru'?'Не удалось загрузить звук. Обновите страницу.':'Audio could not load. Reload the page.'):\`\${locale==='ru'?'Загрузка семплов':'Loading samples'} · \${Math.round(engine.progress*100)}%\`}<progress value={engine.progress} max={1}/></div>:<div className="note-buttons">{notes.filter(n=>n.key).map(n=><button key={n.midi} aria-label={\`Play \${n.note}\`} aria-pressed={active.includes(n.midi)} className={active.includes(n.midi)?'is-active':''} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);void engine.noteOn(n.midi,'button:'+e.pointerId);}} onPointerUp={e=>engine.noteOff('button:'+e.pointerId)} onPointerCancel={e=>engine.noteOff('button:'+e.pointerId)} onLostPointerCapture={e=>engine.noteOff('button:'+e.pointerId)} onKeyDown={e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();void engine.noteOn(n.midi,'accessibility:'+n.midi);}}} onKeyUp={()=>engine.noteOff('accessibility:'+n.midi)}><kbd>{n.key}</kbd><span>{n.note}</span></button>)}</div>}
  <div className={\`midi-status \${midiConnected?"connected":""}\`}><i/>MIDI<span>{midiConnected?(locale==="ru"?"Подключено":"Connected"):"Web MIDI"}</span><a href="/audio/licenses/credits.html" target="_blank" rel="noreferrer">{locale==='ru'?'Источники звука':'Audio credits'}</a></div></section><WatchPanel locale={locale} id={id} playing={playing} setPlaying={setPlaying} speed={speed} setSpeed={setSpeed} songIndex={songIndex} setSongIndex={setSong} elapsed={elapsed}/></main>
}

`;
s=s.slice(0,s.indexOf('function InstrumentHome'))+home+s.slice(s.indexOf('function Catalog'));
s=s.replace('const[loaded,setLoaded]=useState(false),[locale','const[locale');
s=s.replace('{!loaded&&<LoadingScreen done={()=>setLoaded(true)}/>}','');
s=s.replace('<InstrumentHome id={instrument}', '<InstrumentHome key={instrument} id={instrument}');
s=s.replace('<Trainer id={id}', '<Trainer key={id} id={id}');
fs.writeFileSync(path,s);

