const AVATAR_ACCEPT='image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif';
const AVATAR_MAX_FILE=20*1024*1024;
const AVATAR_MAX_EDGE=128;

async function isAvatarFile(file){
  const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const marker=String.fromCharCode(...bytes);
  return (bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff)
    || marker.startsWith('\x89PNG\r\n\x1a\n')
    || (marker.startsWith('RIFF')&&marker.endsWith('WEBP'))
    || /^.{4}ftyp(?:hei[cmsx]|hev[csxm]|mif1|msf1)$/s.test(marker);
}

async function cropAvatar(file,input){
  if(file.size>AVATAR_MAX_FILE)throw new Error('请选择 20 MB 以内的图片');
  if(!await isAvatarFile(file))throw new Error('请选择 JPG、PNG、WebP 或 HEIC 图片');
  const url=URL.createObjectURL(file),image=new Image();
  try{
    image.src=url;
    try{await image.decode()}catch{throw new Error('无法读取图片，请试试 JPG 或 PNG')}
    return input.isConnected?await showAvatarCrop(image):null;
  }finally{URL.revokeObjectURL(url)}
}

function paintAvatar(canvas,image,area,clip=false){
  const size=canvas.width,context=canvas.getContext('2d');
  context.fillStyle='#fff';
  context.fillRect(0,0,size,size);
  if(clip){
    context.beginPath();
    context.arc(size/2,size/2,size/2,0,2*Math.PI);
    context.clip();
  }
  context.drawImage(image,...area,0,0,size,size);
}

function showAvatarCrop(image){
  const dialog=document.getElementById('avatarCropDialog');
  const preview=document.getElementById('avatarCropPreview');
  const zoom=document.getElementById('avatarZoom');
  const width=image.naturalWidth,height=image.naturalHeight,base=Math.min(width,height);
  const controller=new AbortController(),options={signal:controller.signal};
  let x=width/2,y=height/2,drag=null;
  zoom.value='1';
  dialog.returnValue='';

  function area(){
    const side=base/Number(zoom.value),half=side/2;
    x=Math.min(width-half,Math.max(half,x));
    y=Math.min(height-half,Math.max(half,y));
    return [x-half,y-half,side,side];
  }

  function draw(){paintAvatar(preview,image,area())}
  function move(dx,dy){
    const scale=base/Number(zoom.value)/preview.getBoundingClientRect().width;
    x-=dx*scale;
    y-=dy*scale;
    draw();
  }

  draw();
  dialog.showModal();
  zoom.addEventListener('input',draw,options);
  preview.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    preview.setPointerCapture(drag.id);
  },options);
  preview.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    move(event.clientX-drag.x,event.clientY-drag.y);
    drag.x=event.clientX;
    drag.y=event.clientY;
  },options);
  preview.addEventListener('touchmove',event=>{
    if(drag&&event.cancelable)event.preventDefault();
  },{...options,passive:false});
  preview.addEventListener('lostpointercapture',()=>{drag=null},options);
  preview.addEventListener('keydown',event=>{
    const offset={ArrowUp:[0,-8],ArrowDown:[0,8],ArrowLeft:[-8,0],ArrowRight:[8,0]}[event.key];
    if(!offset)return;
    event.preventDefault();
    move(...offset);
  },options);

  return new Promise((resolve,reject)=>dialog.addEventListener('close',()=>{
    controller.abort();
    preview.getContext('2d').clearRect(0,0,preview.width,preview.height);
    if(dialog.returnValue!=='apply'){resolve(null);return}
    try{
      const selection=area(),size=Math.max(1,Math.min(AVATAR_MAX_EDGE,Math.floor(selection[2])));
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=size;
      paintAvatar(canvas,image,selection,true);
      const avatar=canvas.toDataURL('image/jpeg',.82);
      if(!isAvatarImage(avatar))throw new Error('头像生成失败，请换一张图片');
      resolve(avatar);
    }catch(error){reject(error)}
  },{once:true}));
}
