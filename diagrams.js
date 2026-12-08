const DIAGRAM_MAX_EDGE=800;
const PAPER_TILE_SIZE=64;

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

function paperColor(data,width,left,top,right,bottom){
  const samples=[];
  let count=0;
  for(let y=top;y<bottom;y+=4){
    for(let x=left;x<right;x+=4){
      count++;
      const i=(y*width+x)*4,r=data[i],g=data[i+1],b=data[i+2];
      const dark=Math.min(r,g,b),light=Math.max(r,g,b);
      if(dark>=112&&light-dark<=52)samples.push([r,g,b,(54*r+183*g+19*b)>>8]);
    }
  }
  if(samples.length<count*.55)return null;
  samples.sort((a,b)=>a[3]-b[3]);
  const bright=samples[Math.floor((samples.length-1)*.8)];
  const middle=samples[Math.floor((samples.length-1)*.5)];
  return bright[3]>=142&&bright[3]-middle[3]<=40?bright:null;
}

function cleanDiagramPaper(canvas,context){
  const {width,height}=canvas;
  if(Math.min(width,height)<24)return;
  const crop=context.getImageData(0,0,width,height),{data}=crop;
  const columns=Math.ceil(width/PAPER_TILE_SIZE),rows=Math.ceil(height/PAPER_TILE_SIZE);
  const paper=new Array(columns*rows),found=[];
  for(let row=0;row<rows;row++){
    for(let col=0;col<columns;col++){
      const color=paperColor(data,width,Math.floor(col*width/columns),Math.floor(row*height/rows),
        Math.floor((col+1)*width/columns),Math.floor((row+1)*height/rows));
      paper[row*columns+col]=color;
      if(color)found.push(color);
    }
  }
  // A colored or densely shaded crop can be part of the problem itself.
  if(found.length/paper.length<.7||found.every(color=>Math.min(color[0],color[1],color[2])>=245))return;
  found.sort((a,b)=>a[3]-b[3]);
  const fallback=found[Math.floor(found.length/2)];

  // Interpolate the estimated paper color across tiles to avoid visible seams.
  const grid=document.createElement('canvas');
  grid.width=columns;grid.height=rows;
  const gridContext=grid.getContext('2d');
  const map=gridContext.createImageData(columns,rows);
  paper.forEach((color,i)=>{
    const [r,g,b]=color||fallback;
    map.data.set([r,g,b,255],i*4);
  });
  gridContext.putImageData(map,0,0);
  const background=document.createElement('canvas');
  background.width=width;background.height=height;
  const backgroundContext=background.getContext('2d');
  backgroundContext.drawImage(grid,0,0,width,height);
  const white=backgroundContext.getImageData(0,0,width,height).data;
  for(let i=0;i<data.length;i+=4){
    const chroma=Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2]);
    const strength=Math.min(1,Math.max(0,(58-chroma)/26));
    if(!strength)continue;
    for(let channel=i;channel<i+3;channel++){
      const value=data[channel];
      if(value<=48)continue;
      const normalized=Math.min(255,48+(value-48)*207/(Math.max(124,white[channel])-52));
      data[channel]=value+Math.max(0,normalized-value)*strength;
    }
  }
  context.putImageData(crop,0,0);
}

function encodeDiagram(image,area,canvas){
  const longest=Math.max(area[2],area[3]),maxEdge=Math.min(DIAGRAM_MAX_EDGE,longest);
  canvas.width=Math.max(1,Math.round(area[2]*maxEdge/longest));
  canvas.height=Math.max(1,Math.round(area[3]*maxEdge/longest));
  const context=canvas.getContext('2d',{willReadFrequently:true});
  context.fillStyle='#fff';
  context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(image,...area,0,0,canvas.width,canvas.height);
  cleanDiagramPaper(canvas,context);

  let reduced;
  for(let edge=maxEdge;edge>=1;edge=Math.floor(edge*.8)){
    let encoded=canvas;
    if(edge!==maxEdge){
      reduced??=document.createElement('canvas');
      reduced.width=Math.max(1,Math.round(area[2]*edge/longest));
      reduced.height=Math.max(1,Math.round(area[3]*edge/longest));
      reduced.getContext('2d').drawImage(canvas,0,0,reduced.width,reduced.height);
      encoded=reduced;
    }
    const png=encoded.toDataURL('image/png');
    const compressed=[encoded.toDataURL('image/webp',.9),encoded.toDataURL('image/jpeg',.88)]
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
