// Pointer Events 让鼠标和 iPad 触屏走同一套拖放流程。
function bindFishDrag(feed){
  const fish=document.getElementById('fishTreat');
  const target=document.getElementById('petTarget');
  const ghost=document.getElementById('fishGhost');
  if(!fish||fish.disabled)return;

  let drag=null,ignorePointerClick=false;
  function overCat(event){
    return target.contains(document.elementFromPoint(event.clientX,event.clientY));
  }
  function endDrag(){
    drag=null;
    ghost.hidden=true;
    target.classList.remove('is-drop-target');
  }

  fish.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    ignorePointerClick=false;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    fish.setPointerCapture(event.pointerId);
  });
  fish.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    if(!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6)return;
    drag.moved=true;
    ghost.hidden=false;
    ghost.style.left=event.clientX+'px';
    ghost.style.top=event.clientY+'px';
    target.classList.toggle('is-drop-target',overCat(event));
  });
  fish.addEventListener('pointerup',event=>{
    if(drag?.id!==event.pointerId)return;
    const moved=drag.moved;
    endDrag();
    if(!moved)return;
    ignorePointerClick=true;
    if(overCat(event))feed();
  });
  for(const type of ['pointercancel','lostpointercapture'])fish.addEventListener(type,endDrag);
  fish.addEventListener('click',event=>{
    if(ignorePointerClick&&event.detail!==0){ignorePointerClick=false;return}
    feed();
  });
}

function playPetFeeding(){
  const cat=document.getElementById('petTarget');
  if(!cat)return;
  cat.classList.add('is-feeding');
  setTimeout(()=>cat.classList.remove('is-feeding'),850);
}
