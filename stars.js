'use strict';
const StarArt = (() => {
  const TAU = Math.PI * 2;
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const point = (x,y) => ({x,y});
  function random(seed) {
    return () => {
      seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function cross(ctx,x,y,r,color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1,r*.12);
    ctx.beginPath();
    ctx.moveTo(x-r,y); ctx.lineTo(x+r,y);
    ctx.moveTo(x,y-r*1.46); ctx.lineTo(x,y+r*1.46);
    ctx.stroke();
    ctx.fillStyle = '#fff4d7';
    ctx.beginPath(); ctx.arc(x,y,Math.max(1,r*.24),0,TAU); ctx.fill();
  }
  function tint(ctx,x,y,r,color) {
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,'transparent');
    ctx.fillStyle=gradient;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function orbit(canvas) {
    const ctx=canvas.getContext('2d');
    const size=canvas.width, center=size/2;
    ctx.save();
    ctx.scale(size/600,size/600);
    tint(ctx,300,288,229,'#a373d578');
    tint(ctx,300,307,173,'#2b184c');
    ctx.translate(300,300);
    for(const [r,color] of [[252,'#af88be77'],[231,'#e5b784a5'],[221,'#c89cda78'],[175,'#cdadd06b'],[118,'#efc28d68']]){
      ctx.strokeStyle=color;ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();
    }
    for(let i=0;i<120;i++){
      const a=i/120*TAU, r=i%5===0?244:248;
      ctx.strokeStyle=i%5===0?'#ffcf9b9b':'#d5adde51';
      ctx.beginPath();ctx.moveTo(r*Math.cos(a),r*Math.sin(a));
      ctx.lineTo(252*Math.cos(a),252*Math.sin(a));ctx.stroke();
    }
    ctx.rotate(-.28);
    ctx.strokeStyle='#eac0f497';
    ctx.beginPath();ctx.ellipse(0,0,212,65,0,0,TAU);ctx.stroke();
    ctx.strokeStyle='#f9d0a881';
    ctx.beginPath();ctx.ellipse(0,0,214,72,Math.PI/2,0,TAU);ctx.stroke();
    ctx.rotate(.28);
    const nodes=[[-125,42],[-48,-92],[26,-35],[119,-78],[130,71],[-13,118]];
    ctx.strokeStyle='#f7c7a2b5';ctx.lineWidth=1.4;
    ctx.beginPath();
    nodes.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();ctx.stroke();
    for (let i=0;i<nodes.length;i++){
      const [x,y]=nodes[i];tint(ctx,x,y,36,'#ffe0ad61');cross(ctx,x,y,i===1?11:6,'#ffce9f');
    }
    const crescent=ctx.createLinearGradient(-70,75,85,-75);
    crescent.addColorStop(0,'#edd3fc');crescent.addColorStop(.55,'#f9c791');crescent.addColorStop(1,'#fff1d7');
    ctx.fillStyle=crescent;ctx.shadowColor='#ffdbbca3';ctx.shadowBlur=27;
    ctx.beginPath();ctx.moveTo(35,-73);ctx.bezierCurveTo(-89,-115,-119,58,-16,79);
    ctx.bezierCurveTo(7,85,57,77,80,28);ctx.bezierCurveTo(18,77,-42,36,-30,-22);
    ctx.bezierCurveTo(-25,-46,8,-73,35,-73);ctx.fill();ctx.shadowBlur=0;
    for(const [x,y] of [[0,-251],[0,251],[-252,0],[252,0],[85,-112],[-151,-139],[169,125],[-174,142]]) cross(ctx,x,y,6,'#ebc597');
    ctx.restore();
  }
  function connect(points) {
    const edges=[], reached=new Set([0]);
    while(reached.size < points.length) {
      let best=[-1,-1,Infinity];
      for(const i of reached) for(let j=0;j<points.length;j++){
        if(reached.has(j))continue;
        const d=distance(points[i],points[j]);
        if(d<best[2])best=[i,j,d];
      }
      edges.push(best.slice(0,2));reached.add(best[1]);
    }
    return edges;
  }
  function fallback(answers) {
    const points=answers.map((value,i)=>{
      const angle=-Math.PI/2+i*TAU/answers.length+(value%4)*.10;
      const radius=.24+value*.018;
      return point(.5+Math.cos(angle)*radius,.5+Math.sin(angle)*radius);
    });
    return {points,edges:connect(points),name:'ประกายดาวของเธอ',detail:'กลุ่มดาวจินตนาการจากคำตอบ '+answers.length+' ข้อ',tone:'#dba6ff'};
  }
  const shapes = [
    {aliases:['จันทร์เอียง','จันทร์ลาดฟ้า','เสี้ยวเฉียง'],detail:'แนวดาวเอียงพาดผ่านภาพ'},
    {aliases:['สะพานดาว','ขอบฟ้าเรือง','พาดพราย'],detail:'แนวดาวทอดกว้างจากซ้ายไปขวา'},
    {aliases:['หางดาว','สายฝนจักรวาล','ลำแสงราตรี'],detail:'แนวดาวทอดยาวจากบนลงล่าง'},
    {aliases:['วงแหวน','มาลัยกาแล็กซี','มงกุฎนภา'],detail:'ดาวเรียงเป็นวงรอบพื้นที่ว่างตรงกลาง'},
    {aliases:['ปีกดาว','วิหคเนบิวลา','ปีกนภา'],detail:'กลุ่มดาวแผ่ออกสองข้างจากช่วงกลาง'},
    {aliases:['เข็มทิศ','ดาราทิศ','ศูนย์กลางแสง'],detail:'เส้นดาวแตกแขนงจากจุดกลางไปหลายทิศ'},
    {aliases:['ธารดาว','ริบบิ้นเนบิวลา','สายน้ำฟ้า'],detail:'ทางเดินของเส้นดาวคดต่อกันหลายช่วง'},
    {aliases:['ประตูจันทร์','ซุ้มแสงดาว','โค้งสุริยัน'],detail:'แนวดาวโค้งครอบพื้นที่ว่างตรงกลาง'},
    {aliases:['ดาวคู่','สะพานสองฟาก','ฝาแฝดนภา'],detail:'ดาวสองหย่อมเชื่อมกันด้วยเส้นยาว'},
    {aliases:['ลานดาว','กระจุกแสง','ประกายราตรี'],detail:'จุดดาวกระจายตัวใกล้กึ่งกลางภาพ'}
  ];
  const tones = [
    {name:'คราม',color:'#aabaff'},{name:'หยก',color:'#a8ead6'},
    {name:'อำพัน',color:'#ffd195'},{name:'ม่วง',color:'#dba6ff'},
    {name:'เงิน',color:'#e0daff'}
  ];
  function nameFor(shape,tone,variant) {
    return shapes[shape].aliases[variant]+tones[tone].name;
  }
  function findShape(points,edges,bounds) {
    const [left,right,top,bottom]=bounds;
    const width=right-left,height=bottom-top;
    const mx=points.reduce((sum,p)=>sum+p.x,0)/points.length;
    const my=points.reduce((sum,p)=>sum+p.y,0)/points.length;
    const cov=points.reduce((sum,p)=>sum+(p.x-mx)*(p.y-my),0)/points.length;
    const legs=points.map(()=>0);
    const lengths=edges.map(([a,b])=>{
      legs[a]++;legs[b]++;
      return distance(points[a],points[b]);
    });
    const radii=points.map(p=>distance(p,{x:mx,y:my}));
    const within=radii.filter(r=>r<Math.min(width,height)*.28).length;
    const arc=points.filter(p=>p.y<my).length;
    const low=points.filter(p=>p.y>my+height*.11);
    const mid=points.filter(p=>Math.abs(p.x-mx)<width*.16);
    if(points.some((p,i)=>legs[i]>=3&&radii[i]<Math.min(width,height)*.22))return 5;
    const meanLength=lengths.reduce((sum,length)=>sum+length,0)/lengths.length;
    if(Math.max(...lengths)>meanLength*1.73)return 8;
    if(within===0&&arc>=4&&arc<=points.length-3&&width/height<1.35&&height/width<1.35)return 3;
    if(low.some(p=>p.x<mx-width*.17)&&low.some(p=>p.x>mx+width*.17)&&
      low.every(p=>Math.abs(p.x-mx)>width*.15)&&mid.some(p=>p.y<my-height*.13))return 7;
    if(mid.some(p=>p.y>my+height*.15)&&points.some(p=>p.x<mx-width*.28&&p.y<my)&&
      points.some(p=>p.x>mx+width*.28&&p.y<my))return 4;
    if(Math.abs(cov)>.011)return 0;
    if(width>height*1.15)return 1;
    if(height>width*1.15)return 2;
    if(legs.filter(n=>n===1).length<=3)return 6;
    return 9;
  }
  function analyze(canvas) {
    const size=canvas.width;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const data=ctx.getImageData(0,0,size,size).data;
    const grey=new Float32Array(size*size);
    let rs=0,gs=0,bs=0,count=0;
    for(let i=0;i<grey.length;i++){
      const r=data[4*i],g=data[4*i+1],b=data[4*i+2];
      grey[i]=.2126*r+.7152*g+.0722*b;
      const x=i%size,y=Math.floor(i/size);
      if(x>size*.2&&x<size*.8&&y>size*.18&&y<size*.82){
        rs+=r;gs+=g;bs+=b;count++;
      }
    }
    const candidates=[];
    for(let y=4;y<size-4;y+=2) for(let x=4;x<size-4;x+=2){
      const nx=x/size,ny=y/size;
      const radius=Math.hypot((nx-.50)/.43,(ny-.51)/.47);
      if(radius>1)continue;
      const i=y*size+x;
      const dx=grey[i+1]-grey[i-1],dy=grey[i+size]-grey[i-size];
      const wideX=grey[i+3]-grey[i-3],wideY=grey[i+3*size]-grey[i-3*size];
      const strength=Math.hypot(dx,dy)*.52+Math.hypot(wideX,wideY)*.48;
      if(strength>=15){
        candidates.push({x:nx,y:ny,score:strength*(1-.38*radius)});
      }
    }
    if(candidates.length<25||(rs+gs+bs)/(count*3)<18)return null;
    candidates.sort((a,b)=>b.score-a.score);
    const points=[];
    for(const candidate of candidates){
      if(points.every(p=>distance(p,candidate)>.116))points.push(candidate);
      if(points.length===11)break;
    }
    if(points.length<9)return null;
    for(const candidate of candidates){
      if(points.length===15)break;
      if(points.every(p=>distance(p,candidate)>.092))points.push(candidate);
    }
    const bounds=points.reduce((b,p)=>[Math.min(b[0],p.x),Math.max(b[1],p.x),Math.min(b[2],p.y),Math.max(b[3],p.y)],[1,0,1,0]);
    const [left,right,top,bottom]=bounds;
    if(right-left<.31||bottom-top<.30)return null;
    const edges=connect(points);
    const shape=findShape(points,edges,bounds);
    const tone=bs>rs*1.13?0:gs>rs*1.06&&gs>bs*1.04?1:rs>bs*1.30?2:rs>gs*1.13&&bs>gs*1.08?3:4;
    const signature=points.reduce((sum,p,i)=>sum+Math.round(p.x*size)*(i+1)+Math.round(p.y*size)*(i+3),0);
    return {points,edges,name:nameFor(shape,tone,signature%3),tone:tones[tone].color,
      detail:shapes[shape].detail+' · โทน'+tones[tone].name,featured:0};
  }
  function drawGraph(ctx, graph, x,y,size, progress=1, overlay=false) {
    const pts=graph.points.map(p=>point(x+p.x*size,y+p.y*size));
    const edges=graph.edges;
    ctx.save();
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();
    for(let i=0;i<edges.length;i++){
      const amount=Math.max(0,Math.min(1,(progress-.28)*1.39*edges.length-i));
      if(!amount)continue;
      const a=pts[edges[i][0]],b=pts[edges[i][1]];
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(a.x+(b.x-a.x)*amount,a.y+(b.y-a.y)*amount);
    }
    ctx.strokeStyle=overlay?'#160c32c8':'#1a0f34';
    ctx.lineWidth=Math.max(3,size*.013);
    ctx.stroke();
    ctx.strokeStyle=graph.tone+'bd';
    ctx.lineWidth=Math.max(2,size*.0088);
    ctx.shadowColor=graph.tone;
    ctx.shadowBlur=size*.024;
    ctx.stroke();
    ctx.shadowBlur=0;
    ctx.strokeStyle='#fff6df';
    ctx.lineWidth=Math.max(1.5,size*.004);
    ctx.stroke();
    pts.forEach((p,i)=>{
      if(progress<i/pts.length*.38)return;
      const featured=i===(graph.featured??0);
      const color=featured?'#ffda79':graph.tone;
      tint(ctx,p.x,p.y,size*(featured?.105:.054),color+(overlay?'a5':'cf'));
      ctx.fillStyle='#231335';
      ctx.beginPath();ctx.arc(p.x,p.y,size*(featured?.014:.009),0,TAU);ctx.fill();
      ctx.shadowColor=color;
      ctx.shadowBlur=size*(featured?.021:.014);
      cross(ctx,p.x,p.y,size*(featured?.025:.0125),featured?'#fff2bd':'#fff8eb');
      ctx.shadowBlur=0;
      if(featured){
        ctx.strokeStyle='#ffde8ee8';ctx.lineWidth=Math.max(1.4,size*.0028);
        ctx.beginPath();ctx.arc(p.x,p.y,size*.031,0,TAU);ctx.stroke();
      }
    });
    ctx.restore();
  }
  function shootingStar(ctx,x,y,length) {
    ctx.save();
    ctx.translate(x,y);ctx.rotate(-Math.PI/6);
    const fade=ctx.createLinearGradient(0,0,length,0);
    fade.addColorStop(0,'#fff7d6');fade.addColorStop(.23,'#ffd182c4');
    fade.addColorStop(.65,'#d995ec8a');fade.addColorStop(1,'#d995ec00');
    tint(ctx,0,0,length*.43,'#ffcf9077');
    ctx.shadowColor='#ffbe68';ctx.shadowBlur=19;
    ctx.fillStyle=fade;
    ctx.beginPath();ctx.moveTo(0,-7);
    ctx.quadraticCurveTo(length*.48,-3,length,0);
    ctx.quadraticCurveTo(length*.46,4,0,6);
    ctx.closePath();ctx.fill();
    ctx.shadowColor='#fff0cc';ctx.shadowBlur=12;
    cross(ctx,0,0,14,'#ffefb8');
    ctx.restore();
  }
  function portraitSparkles(ctx,x,y,size) {
    const rand=random(171);
    for(let i=0;i<32;i++){
      const side=i%2===0;
      const fraction=rand();
      const px=x+size*(side?fraction*.15+.035:.965-fraction*.15);
      const py=y+size*(.055+rand()*.89);
      ctx.fillStyle=i%3===0?'#fff0b9c7':'#e9d7ff81';
      ctx.beginPath();ctx.arc(px,py,i%5===0?2.7:1.6,0,TAU);ctx.fill();
    }
    for(const [px,py,r] of [[.12,.16,7],[.90,.25,5],[.12,.77,5],[.89,.83,8]]){
      const dx=x+size*px,dy=y+size*py;
      tint(ctx,dx,dy,25,'#ffd17a5c');
      cross(ctx,dx,dy,r,'#ffe9ba');
    }
  }
  function lines(ctx,value,width) {
    const tokens=typeof Intl.Segmenter==='function' ?
      Array.from(new Intl.Segmenter('th',{granularity:'word'}).segment(value),part=>part.segment) :
      Array.from(value);
    const out=[];
    let line='';
    for(const token of tokens){
      if(line&&ctx.measureText(line+token).width>width){
        out.push(line.trim());line=token.trimStart();
      }else line+=token;
    }
    if(line.trim())out.push(line.trim());
    return out;
  }
  function paragraph(ctx,value,y,size,maxLines) {
    let wrapped;
    do {
      ctx.font=size+'px "Oracle Thai", Tahoma, sans-serif';
      wrapped=lines(ctx,value,844);
      if(wrapped.length<=maxLines||size<=22)break;
      size-=2;
    } while(true);
    if(wrapped.length>maxLines){
      const remaining=wrapped.slice(maxLines-1).join(' ');
      wrapped=[...wrapped.slice(0,maxLines-1),remaining];
    }
    wrapped.forEach((line,index)=>ctx.fillText(line,540,y+index*(size+13),844));
    return y+(wrapped.length-1)*(size+13);
  }
  function frame(canvas,heading) {
    canvas.width=1080;
    canvas.height=1350;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#120d27';ctx.fillRect(0,0,1080,1350);
    tint(ctx,440,410,640,'#78509b91');tint(ctx,790,620,530,'#452c739c');
    tint(ctx,240,730,420,'#653b7078');tint(ctx,568,1130,460,'#30254b9d');
    const rand=random(803);
    for(let i=0;i<380;i++){
      const x=rand()*1080,y=rand()*1350,r=rand();
      ctx.fillStyle=r>.93?'#fff1c9c9':'#c6a5ec65';
      ctx.fillRect(x,y,1+r*2,1+r*2);
    }
    ctx.strokeStyle='#e3b982ab';ctx.lineWidth=2;ctx.strokeRect(34,34,1012,1282);
    ctx.strokeStyle='#e3b9824f';ctx.strokeRect(48,48,984,1254);
    ctx.textAlign='center';ctx.fillStyle='#f7dbb0';
    ctx.font='22px Georgia, serif';ctx.fillText('C O S M I C   O R A C L E',540,91);
    ctx.font='48px "Oracle Thai", sans-serif';ctx.fillText(heading,540,151);
    return ctx;
  }
  function mountPortrait(ctx,graph,portrait,y,size) {
    const x=(1080-size)/2;
    ctx.save();
    ctx.beginPath();ctx.roundRect(x,y,size,size,29);ctx.clip();
    ctx.drawImage(portrait,x,y,size,size);
    const shade=ctx.createLinearGradient(0,y,0,y+size);
    shade.addColorStop(0,'#140c2859');shade.addColorStop(.24,'#21163214');
    shade.addColorStop(.73,'#29194610');shade.addColorStop(1,'#140c2876');
    ctx.fillStyle=shade;ctx.fillRect(x,y,size,size);
    portraitSparkles(ctx,x,y,size);
    drawGraph(ctx,graph,x,y,size,1,true);
    ctx.restore();
    ctx.strokeStyle='#f2c88fb5';ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(x,y,size,size,29);ctx.stroke();
  }
  function signature(ctx,graph,student,y) {
    ctx.fillStyle='#ffddaa';paragraph(ctx,'กลุ่มดาว'+graph.name,y,52,1);
    ctx.fillStyle='#f0e2f6';
    paragraph(ctx,student.name+'  ·  ชั้น '+student.level,y+49,36,1);
  }
  function footer(ctx) {
    ctx.fillStyle='#d8c8e1';
    ctx.font='23px "Oracle Thai", sans-serif';
    ctx.fillText('การ์ดที่ระลึกค่ายดาราศาสตร์',540,1283);
  }
  function memory(canvas,graph,result,student,portrait) {
    const ctx=frame(canvas,'การ์ดจากดวงดาว');
    if(portrait){
      mountPortrait(ctx,graph,portrait,183,650);
    }else{
      for(const [r,color] of [[256,'#ffce9b83'],[238,'#d4adf650'],[174,'#f9cdab48']]){
        ctx.strokeStyle=color;ctx.lineWidth=1.6;
        ctx.beginPath();ctx.arc(540,504,r,0,TAU);ctx.stroke();
      }
      drawGraph(ctx,graph,260,224,560);
    }
    shootingStar(ctx,874,197,159);
    signature(ctx,graph,student,898);
    ctx.strokeStyle='#e6bc987c';ctx.beginPath();ctx.moveTo(390,979);ctx.lineTo(690,979);ctx.stroke();
    tint(ctx,540,1020,235,'#ffc07530');
    ctx.fillStyle='#fff1c2';ctx.shadowColor='#e79456';ctx.shadowBlur=13;
    paragraph(ctx,'✧  แสงดาวตกของเธอ  ✧',1030,40,1);
    ctx.shadowBlur=0;
    ctx.fillStyle='#faf0e3';
    const last=paragraph(ctx,result.wish,1083,34,2);
    ctx.fillStyle='#f9dcb3';
    paragraph(ctx,'ดาวกระซิบว่า… '+result.whisper,Math.max(1176,last+53),29,2);
    footer(ctx);
  }
  function album(canvas,graph,portrait,wish,student) {
    const ctx=frame(canvas,'แผนที่ดาวของค่าย');
    mountPortrait(ctx,graph,portrait,181,794);
    shootingStar(ctx,883,228,143);
    signature(ctx,graph,student,1037);
    ctx.fillStyle='#dccde9';paragraph(ctx,graph.detail,1134,24,1);
    if(wish){
      ctx.fillStyle='#f9e3c2';
      paragraph(ctx,wish,1189,30,2);
    }else{
      ctx.strokeStyle='#eac89267';ctx.beginPath();ctx.moveTo(370,1204);ctx.lineTo(710,1204);ctx.stroke();
      cross(ctx,540,1204,11,'#ffdc9b');
    }
    footer(ctx);
  }
  return {orbit,fallback,analyze,drawGraph,memory,album,nameFor};
})();
