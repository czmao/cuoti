function createScanCamera({capturePhoto,openLibrary,openNative}){
  const dialog=document.getElementById('scanCameraDialog');
  const video=document.getElementById('scanCameraPreview');
  const status=document.getElementById('scanCameraStatus');
  const shutter=document.getElementById('scanCameraShutter');
  const retry=document.getElementById('scanCameraRetry');
  const sample=document.createElement('canvas');
  sample.width=16;sample.height=12;
  const sampler=sample.getContext('2d',{willReadFrequently:true});
  let stream,request=0,previewTimer,darkTimer;

  function message(text,canRetry=false){
    status.textContent=text;
    retry.hidden=!canRetry;
  }

  function stop(){
    request++;
    clearTimeout(previewTimer);clearTimeout(darkTimer);
    stream?.getTracks().forEach(track=>track.stop());
    stream=null;
    video.srcObject=null;
    shutter.disabled=true;
  }

  function close(){
    stop();
    if(dialog.open)dialog.close();
  }

  function nearlyBlack(){
    sampler.drawImage(video,0,0,sample.width,sample.height);
    const pixels=sampler.getImageData(0,0,sample.width,sample.height).data;
    let lit=0;
    for(let i=0;i<pixels.length;i+=4){
      if(Math.max(pixels[i],pixels[i+1],pixels[i+2])>16&&++lit>2)return false;
    }
    return true;
  }

  function cameraError(text){
    stop();
    message(text,true);
  }

  async function start(){
    stop();
    const current=request;
    message('正在打开相机…');
    try{
      const next=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}}});
      if(current!==request||!dialog.open){next.getTracks().forEach(track=>track.stop());return}
      stream=next;
      if(document.hidden){cameraError('相机已暂停，点重试继续。');return}
      stream.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{
        if(current===request)cameraError('相机已断开，请重试。');
      },{once:true}));
      previewTimer=setTimeout(()=>{
        if(current===request)cameraError('相机还没有出画面，请重试或从相册选图。');
      },10000);
      video.srcObject=stream;
      await video.play();
    }catch(error){
      if(current!==request)return;
      cameraError(error.name==='NotAllowedError'?'请允许浏览器使用相机，或从相册选图。':'无法打开相机，请重试或从相册选图。');
    }
  }

  video.addEventListener('playing',()=>{
    if(!stream||!dialog.open||!video.videoWidth)return;
    clearTimeout(previewTimer);clearTimeout(darkTimer);
    shutter.disabled=false;
    message('');
    darkTimer=setTimeout(()=>{
      if(stream&&video.readyState>=2&&nearlyBlack())message('画面太暗，可以重试或从相册选图。',true);
    },900);
  });

  shutter.addEventListener('click',async()=>{
    if(!stream||video.readyState<2)return;
    const current=request;
    shutter.disabled=true;
    try{
      if(nearlyBlack()){
        message('画面太暗，可以重试或从相册选图。',true);
        return;
      }
      const canvas=document.createElement('canvas');
      canvas.width=video.videoWidth;canvas.height=video.videoHeight;
      canvas.getContext('2d').drawImage(video,0,0);
      const photo=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));
      if(current!==request)return;
      if(!photo)throw new Error('拍照失败');
      close();
      await capturePhoto(photo);
    }catch{
      if(current===request)message('没能拍下照片，请重试。',true);
    }finally{
      if(current===request)shutter.disabled=false;
    }
  });

  retry.addEventListener('click',start);
  document.getElementById('scanCameraLibrary').addEventListener('click',()=>{close();openLibrary()});
  document.getElementById('scanCameraCancel').addEventListener('click',close);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close()});
  dialog.addEventListener('close',()=>{if(!dialog.open)stop()});
  window.addEventListener('pagehide',close);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&dialog.open&&stream)cameraError('相机已暂停，点重试继续。');
  });

  return ()=>{
    if(dialog.open)return;
    if(!navigator.mediaDevices?.getUserMedia||typeof dialog.showModal!=='function'){openNative();return}
    dialog.showModal();
    void start();
  };
}
