function bindFloatingPet(dock,handle){
  let drag=null;
  const inset=8;
  const header=document.querySelector('header'),main=document.querySelector('main');

  function place(left,top){
    const {width,height}=dock.getBoundingClientRect();
    const maxLeft=Math.max(inset,innerWidth-width-inset);
    const maxTop=Math.max(inset,innerHeight-height-inset);
    const minTop=Math.min(maxTop,header.getBoundingClientRect().bottom+inset);
    dock.style.left=Math.min(maxLeft,Math.max(inset,left))+'px';
    dock.style.top=Math.min(maxTop,Math.max(minTop,top))+'px';
    dock.style.right='auto';
  }

  handle.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    const rect=dock.getBoundingClientRect();
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:rect.left,top:rect.top};
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    const x=event.clientX-drag.x,y=event.clientY-drag.y;
    if(!drag.moved&&Math.hypot(x,y)<4)return;
    drag.moved=true;
    place(drag.left+x,drag.top+y);
  });
  // Keep the native touch gesture from suppressing a tap immediately after a drag.
  handle.addEventListener('touchmove',event=>{
    if(drag?.moved&&event.cancelable)event.preventDefault();
  },{passive:false});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(type,event=>{
    if(drag?.id===event.pointerId)drag=null;
  });
  handle.addEventListener('keydown',event=>{
    const offset={ArrowUp:[0,-12],ArrowDown:[0,12],ArrowLeft:[-12,0],ArrowRight:[12,0]}[event.key];
    if(!offset)return;
    const rect=dock.getBoundingClientRect();
    event.preventDefault();
    place(rect.left+offset[0],rect.top+offset[1]);
  });
  function keepInView(){
    if(dock.style.left){
      const rect=dock.getBoundingClientRect();
      place(rect.left,rect.top);
      return;
    }
    const anchor=main.querySelector('.scan-camera-button,.practice-subject-tools');
    const top=header.offsetHeight,padding=parseFloat(getComputedStyle(main).paddingTop);
    dock.style.top=anchor?(top+padding)+'px':'';
  }
  window.addEventListener('resize',keepInView);
  const observer=new ResizeObserver(keepInView);
  observer.observe(dock);
  observer.observe(header);
  return keepInView;
}

function bindFishFeeding(source,target,feed){
  let drag=null;
  const available=()=>source.getAttribute('aria-disabled')!=='true';
  const overHead=event=>{
    const {left,top,width,height}=target.getBoundingClientRect();
    return Math.hypot(event.clientX-left-width/2,event.clientY-top-height/2)<=Math.min(width,height)/2;
  };

  source.addEventListener('pointerdown',event=>{
    if(drag||!event.isPrimary||event.button!==0||!available())return;
    event.preventDefault();
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,preview:null};
    source.setPointerCapture(event.pointerId);
  });
  source.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    if(!drag.preview){
      if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<4)return;
      drag.preview=source.querySelector('.fish-normal').cloneNode(true);
      drag.preview.classList.add('fish-drag-preview');
      document.body.append(drag.preview);
      source.classList.add('is-dragging');
    }
    drag.preview.style.left=event.clientX+'px';
    drag.preview.style.top=event.clientY+'px';
    target.classList.toggle('is-drop-target',available()&&overHead(event));
  });

  function finish(event){
    if(drag?.id!==event.pointerId)return;
    const canFeed=event.type==='pointerup'&&drag.preview&&available()&&overHead(event);
    drag.preview?.remove();
    drag=null;
    source.classList.remove('is-dragging');
    target.classList.remove('is-drop-target');
    if(canFeed)feed();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])source.addEventListener(type,finish);
}
