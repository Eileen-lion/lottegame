// Playback is unlocked only by a real user gesture; failed autoplay can be retried.
export function createMusic(audio,{read=()=>null,write=()=>{},onChange=()=>{}}={}){
 let muted=false,started=false,away=false;
 try{muted=read()==='true';}catch{}
 audio.loop=true;audio.preload='none';audio.volume=.36;
 function notify(){onChange({muted,playing:!audio.paused});}
 function play(){
  if(!started||muted||away){audio.pause();notify();return;}
  try{Promise.resolve(audio.play()).then(notify,notify);}catch{notify();}
 }
 audio.addEventListener('play',notify);audio.addEventListener('pause',notify);audio.addEventListener('error',notify);
 notify();
 return {
  start(){started=true;play();},
  toggle(){muted=muted?false:!audio.paused;started=true;try{write(String(muted));}catch{}play();},
  suspend(){away=true;audio.pause();notify();},
  resume(){away=false;play();}
 };
}
