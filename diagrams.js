const DIAGRAM_MAX_EDGE=800;

function diagramArea(box,image){
  if(!Array.isArray(box)||box.length!==4||!box.every(Number.isFinite))return null;
  const [left,top,right,bottom]=box.map(n=>Math.min(1000,Math.max(0,n)));
  const width=right-left,height=bottom-top;
  if(width<=0||height<=0||width*height>850000)return null;

  const marginX=Math.min(10,width*.035),marginY=Math.min(10,height*.035);
  const x=Math.floor(Math.max(0,left-marginX)*image.naturalWidth/1000);
  const y=Math.floor(Math.max(0,top-marginY)*image.naturalHeight/1000);
  const endX=Math.ceil(Math.min(1000,right+marginX)*image.naturalWidth/1000);
  const endY=Math.ceil(Math.min(1000,bottom+marginY)*image.naturalHeight/1000);
  if(endX-x<2||endY-y<2)return null;
  return [x,y,endX-x,endY-y];
}

function encodeDiagram(image,area,canvas){
  const longest=Math.max(area[2],area[3]);
  for(let edge=Math.min(DIAGRAM_MAX_EDGE,longest);edge>=1;edge=Math.floor(edge*.8)){
    canvas.width=Math.max(1,Math.round(area[2]*edge/longest));
    canvas.height=Math.max(1,Math.round(area[3]*edge/longest));
    const context=canvas.getContext('2d');
    context.fillStyle='#fff';
    context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(image,...area,0,0,canvas.width,canvas.height);
    const png=canvas.toDataURL('image/png');
    const compressed=[canvas.toDataURL('image/webp',.9),canvas.toDataURL('image/jpeg',.88)]
      .filter(isQuestionDiagram).sort((a,b)=>a.length-b.length)[0];
    if(isQuestionDiagram(png)&&(!compressed||png.length<=compressed.length*1.15))return png;
    if(compressed)return compressed;
  }
  return '';
}

function cropQuestionDiagrams(image,boxes){
  if(!boxes.length)return [];
  const canvas=document.createElement('canvas'),images=[];
  for(const box of boxes){
    const area=diagramArea(box,image);
    if(!area)continue;
    const diagram=encodeDiagram(image,area,canvas);
    if(diagram&&!images.includes(diagram))images.push(diagram);
    if(images.length===MAX_QUESTION_DIAGRAMS)break;
  }
  return images;
}
