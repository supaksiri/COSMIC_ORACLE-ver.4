'use strict';
(() => {
  const app=document.getElementById('app');
  const soundButton=document.getElementById('sound');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const aiEndpoint=''; // Optional HTTPS endpoint. See README for the response format.
  let finishWeave=null;
  const icons=['✧','☽','✷','✦','◎','❈','◇','✺'];
  let page,step,answers,result,graph,image,stream,version=0;
  let zoom=1,offsetX=0,offsetY=0,drag=null,memoryURL='',message='';
  const questionCount=OracleContent.questions.length;
  let albumPhoto=null,cardMode='private',includeWish=false,cardRevision=0;
  let student={name:'',level:''};
  function releaseCard() {
    if(memoryURL)URL.revokeObjectURL(memoryURL);
    memoryURL='';
    cardRevision++;
  }
  const $=id=>document.getElementById(id);
  const escapeHTML=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const button=(label,action,kind='btn')=>'<button type="button" class="'+kind+'" data-action="'+action+'">'+label+'</button>';
  const actions=html=>'<div class="actions">'+html+'</div>';
  const section=(body,kind='')=>'<section class="screen enter '+kind+'">'+body+'</section>';
  const title=(heading,eyebrow='')=>(eyebrow?'<p class="eyebrow">'+eyebrow+'</p>':'')+'<h1 tabindex="-1">'+escapeHTML(heading)+'</h1>';
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function show(name,html) {
    page=name; app.innerHTML=html;
    OracleAudio.scene(name);
    window.scrollTo(0,0);
    app.querySelector('h1')?.focus({preventScroll:true});
  }
  function announce(text) {
    if($('notice'))$('notice').textContent=text;
  }
  function stopCamera() {
    if(stream)stream.getTracks().forEach(track=>track.stop());
    stream=null;
  }
  function reset() {
    version++;
    stopCamera();
    step=0;answers=Array(questionCount).fill(null);result=null;graph=null;image=null;
    finishWeave?.();finishWeave=null;
    releaseCard();albumPhoto=null;cardMode='private';includeWish=false;student={name:'',level:''};
    zoom=1;offsetX=0;offsetY=0;drag=null;message='';
    show('home',
      '<section class="intro enter"><div><p class="eyebrow">ฐานดูดวงใต้แสงดาว</p>'+
      '<h1 class="hero-title" tabindex="-1">Cosmic <em>Oracle</em></h1>'+
      '<h2 class="hero-sub">คำทำนายจากกาแล็กซี</h2>'+
      '<p class="lede">คืนนี้ อยากให้ดวงดาวบอกอะไรกับเธอ? ตอบ 8 คำถาม เปิดดวง 9 ด้าน แล้วสร้างกลุ่มดาวจากเซลฟี่เป็นการ์ดที่ระลึกของตัวเอง</p>'+
      actions(button('เริ่มดูดวง <span aria-hidden="true">✦</span>','start','btn primary')+
        button('<span aria-hidden="true">♫</span> เริ่มพร้อมเสียง','start-sound'))+
      '</div><figure class="visual" aria-label="พระจันทร์เสี้ยวล้อมด้วยวงโคจรและกลุ่มดาว">'+
      '<canvas id="orbit" width="600" height="600" aria-hidden="true"></canvas><span class="corner left" aria-hidden="true">✧</span><span class="corner right" aria-hidden="true">✧</span></figure></section>');
    StarArt.orbit($('orbit'));
  }
  function profile() {
    show('profile',section(title('การ์ดใบนี้เป็นของใคร?','ก่อนเปิดดวง')+
      '<p class="intro-text">ใส่ชื่อและชั้นสำหรับพิมพ์บนการ์ด ใช้ชื่อเล่นได้เลย ไม่ต้องเข้าสู่ระบบ</p>'+
      '<form id="student-form" class="student-form" novalidate>'+
      '<label for="student-name">ชื่อ</label><input id="student-name" name="player-name" required maxlength="45" autocomplete="off" placeholder="เช่น นุ่น" value="'+escapeHTML(student.name)+'">'+
      '<label for="student-level">ชั้น</label><input id="student-level" name="player-level" required maxlength="14" autocomplete="off" placeholder="เช่น ม.3/1" value="'+escapeHTML(student.level)+'">'+
      '<p id="student-status" class="notice" role="status"></p>'+
      actions(button('เริ่มตอบคำถาม','confirm-student','btn primary')+button('หน้าเริ่ม','home','text-btn'))+
      '</form>','narrow'));
  }
  function normalizeField(value) {
    return value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ');
  }
  function confirmStudent() {
    const nameField=$('student-name');
    const levelField=$('student-level');
    if(page!=='profile'||!nameField||!levelField)return;
    const name=normalizeField(nameField.value);
    const level=normalizeField(levelField.value);
    nameField.setAttribute('aria-invalid',String(!name));
    levelField.setAttribute('aria-invalid',String(!level));
    if(!name||!level){
      $('student-status').textContent=!name?'ใส่ชื่อหรือชื่อเล่นก่อนค่ะ':'ใส่ชั้นของนักเรียน เช่น ม.3/1';
      (name?levelField:nameField).focus();
      return;
    }
    student={name,level};
    question();
  }
  app.addEventListener('submit',event=>{
    if(event.target.id!=='student-form')return;
    event.preventDefault();
    confirmStudent();
  });
  app.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.isComposing||event.target.tagName!=='INPUT'||page!=='profile')return;
    event.preventDefault();
    confirmStudent();
  });
  function question() {
    const [heading,options]=OracleContent.questions[step];
    const last=step===questionCount-1;
    const progress=answers.map((a,i)=>'<span aria-hidden="true" class="'+(a!==null?'lit ':'')+(i===step?'current':'')+'">✧</span>').join('');
    const buttons=options.map((option,i)=>'<button type="button" class="choice" data-action="answer" data-option="'+i+'" aria-pressed="'+(answers[step]===i)+'">'+
      '<span>'+escapeHTML(option)+'</span><span class="mark" aria-hidden="true">'+(answers[step]===i?'✓':icons[i%icons.length])+'</span></button>').join('');
    show('question',section('<div class="progress">'+progress+'<small>คำถาม '+(step+1)+' จาก '+questionCount+'</small></div>'+
      title(heading)+'<div class="choices '+(last?'wishes':step===0?'topics':'')+'">'+buttons+'</div>'+
      actions(button(step?'ย้อนกลับ':'แก้ชื่อและชั้น','back','text-btn')+
      '<button id="next" type="button" class="btn primary" data-action="next" '+(answers[step]===null?'disabled':'')+'>'+
      (last?'ถักกลุ่มดาวของฉัน':'ถัดไป')+'</button>'),'narrow'));
  }
  function onAnswer(index) {
    if(answers[step]!==index)OracleAudio.play('pick');
    answers[step]=index;
    app.querySelectorAll('.choice').forEach((element,i)=>{
      const selected=i===index;
      element.setAttribute('aria-pressed',selected);
      element.querySelector('.mark').textContent=selected?'✓':icons[i%icons.length];
    });
    const star=app.querySelectorAll('.progress span')[step];
    star.classList.add('lit');
    if(!reducedMotion.matches&&star.animate)star.animate([{opacity:.45,transform:'scale(.75)'},{opacity:1,transform:'scale(1.24)'},{opacity:1,transform:'scale(1)'}],{duration:400});
    $('next').disabled=false;
  }
  async function changeSound(value) {
    await OracleAudio.setEnabled(value);
    const enabled=OracleAudio.enabled;
    soundButton.setAttribute('aria-pressed',String(enabled));
    soundButton.setAttribute('aria-label',enabled?'ปิดเพลงและเสียงประกอบ':'เปิดเพลงและเสียงประกอบ');
    if(enabled&&value)OracleAudio.play('enter');
  }
  soundButton.addEventListener('click',()=>changeSound(!OracleAudio.enabled));
  function sparkleRing() {
    return '<span class="sparkle-ring" aria-hidden="true">'+
      Array.from({length:12},(_,i)=>'<i style="--angle:'+(i*30+8)+'deg;--delay:'+(i%4)*125+'ms">✦</i>').join('')+'</span>';
  }
  function animate(canvas,layers,time) {
    const start=performance.now();
    const key=version;
    const ctx=canvas.getContext('2d');
    function frame(now) {
      if(key!==version||!canvas.isConnected)return;
      const progress=reducedMotion.matches?1:Math.min((now-start)/time,1);
      const size=canvas.width;
      ctx.clearRect(0,0,size,size);
      StarArt.drawGraph(ctx,layers,0,0,size,progress);
      if(progress<1)requestAnimationFrame(frame);
    }
    frame(start);
  }
  function sleep(ms) {
    return new Promise(resolve=>setTimeout(resolve,ms));
  }
  async function online() {
    if(!aiEndpoint||!navigator.onLine)return null;
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),2900);
    try{
      const response=await fetch(aiEndpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({answers:answers.map((i,n)=>OracleContent.questions[n][1][i])}),signal:controller.signal});
      if(!response.ok)return null;
      const payload=await response.json();
      const valid=value=>typeof value==='string'&&value.trim().length>0&&value.length<=250;
      if(!Array.isArray(payload.readings)||payload.readings.length!==OracleContent.titles.length||!payload.readings.every(valid)||
        !valid(payload.wish)||!valid(payload.whisper)||payload.wish.length>175||payload.whisper.length>145)return null;
      return {readings:payload.readings.map(text=>text.trim()),wish:payload.wish.trim(),whisper:payload.whisper.trim()};
    }catch{return null;}
    finally{clearTimeout(timeout);}
  }
  async function weave() {
    const key=++version;
    const fallback=OracleContent.make(answers,Math.floor(Math.random()*3));
    show('weave',section(title('กลุ่มดาวกำลังก่อตัว')+
      '<div class="ritual-stage"><canvas class="ritual-graphic" id="ritual" width="480" height="480" aria-hidden="true"></canvas>'+sparkleRing()+'</div>'+
      '<p class="muted">ดาวทั้งแปดดวงกำลังเผยไพ่ของเธอ</p>'+
      actions(button('ข้ามแอนิเมชัน','skip-weave','text-btn')),'center narrow'));
    OracleAudio.play('weave');
    animate($('ritual'),StarArt.fallback(answers),1280);
    const animationDone=new Promise(resolve=>{finishWeave=resolve;});
    const [remote]=await Promise.all([online(),Promise.race([animationDone,sleep(reducedMotion.matches?0:1380)])]);
    if(key===version)finishWeave=null;
    if(key!==version||page!=='weave')return;
    result={...fallback,...(remote||{})};
    tarot();
  }
  function tarot() {
    show('tarot',section(title('ไพ่ของเธอมาถึงแล้ว')+
      '<div class="tarot-stage"><button class="tarot" type="button" data-action="flip" aria-label="พลิกไพ่"><span aria-hidden="true">✧</span></button>'+sparkleRing()+'</div>'+
      actions(button('พลิกไพ่','flip','btn primary')),'center narrow'));
  }
  function flip() {
    if(page!=='tarot'||app.querySelector('.tarot-stage').classList.contains('flipping'))return;
    const stage=app.querySelector('.tarot-stage');
    const key=version;
    OracleAudio.play('flip');
    stage.classList.add('flipping');
    if(reducedMotion.matches){read();return;}
    setTimeout(()=>{if(key===version&&page==='tarot')read();},590);
  }
  function read() {
    const list=result.readings.map((text,i)=>'<details class="reading" name="oracle-topics" '+(result.first===i?'open':'')+'>'+
      '<summary><span class="reading-star" aria-hidden="true">'+icons[i%icons.length]+'</span> &nbsp; '+OracleContent.titles[i]+'</summary><p>'+escapeHTML(text)+'</p></details>').join('');
    show('read',section('<div class="center"><p class="eyebrow">คำทำนายของเธอ</p>'+
      title('ไพ่'+result.card[0])+'<p class="muted tiny">เปิดดวง 9 ด้าน · แตะหัวข้อที่อยากอ่าน</p></div>'+
      '<div class="readings">'+list+'</div><div class="center">'+actions(button('สร้างกลุ่มดาวจากเซลฟี่','portrait','btn primary'))+'</div>','narrow'));
    app.querySelectorAll('.reading').forEach(detail=>detail.addEventListener('toggle',()=>{
      if(detail.open&&page==='read'&&detail!==app.querySelectorAll('.reading')[result.first])OracleAudio.play('pick');
    }));
  }
  function portrait() {
    const preview=image?'<div class="crop has-image" id="crop"><canvas id="preview" width="480" height="480" aria-label="ภาพตัวอย่าง เลื่อนรูปเพื่อปรับกรอบ"></canvas></div>'+
      '<label class="zoom">ซูมภาพ <input id="zoom" type="range" min="1" max="3" step="0.05" value="'+zoom+'"></label>':
      '<div class="crop empty" id="crop" aria-hidden="true">✧</div>';
    show('portrait',section(title('สร้างกลุ่มดาวจากเซลฟี่')+'<p class="intro-text">บนท้องฟ้าคืนนี้ ยังมีที่ว่างสำหรับกลุ่มดาวของเธอ</p>'+
      '<div class="portrait-actions">'+button('ถ่ายเซลฟี่','camera')+button('เลือกรูปจากเครื่อง','choose')+'</div>'+
      '<input type="file" id="file" accept="image/*" hidden><input type="file" id="capture" accept="image/*" capture="user" hidden>'+
      preview+
      (image?'<p class="muted tiny">ลากเพื่อจัดรูปให้อยู่ในวงกลมก่อนแปลง</p>':'<p class="muted tiny">รูปจะใช้สร้างลายดาวบนเครื่องนี้</p>')+
      '<p id="notice" class="notice" role="status">'+escapeHTML(message)+'</p>'+
      actions((image?button('แปลงภาพเป็นกลุ่มดาว','convert','btn primary'):'')+
        button('ใช้ดาวจากคำตอบ','fallback',image?'btn':'btn primary')+button('กลับไปอ่านคำทำนาย','read','text-btn')),'center narrow'));
    if(image)setupCrop();
  }
  function paintCrop(canvas) {
    const ctx=canvas.getContext('2d');
    const size=canvas.width;
    const scale=Math.max(1/image.naturalWidth,1/image.naturalHeight)*zoom;
    const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
    offsetX=clamp(offsetX,(1-width)/2,(width-1)/2);
    offsetY=clamp(offsetY,(1-height)/2,(height-1)/2);
    ctx.fillStyle='#191126';ctx.fillRect(0,0,size,size);
    ctx.drawImage(image,((1-width)/2+offsetX)*size,((1-height)/2+offsetY)*size,width*size,height*size);
  }
  function setupCrop() {
    const crop=$('crop');
    const preview=$('preview');
    paintCrop(preview);
    $('zoom').addEventListener('input',event=>{zoom=Number(event.target.value);paintCrop(preview);});
    crop.addEventListener('pointerdown',event=>{
      crop.setPointerCapture(event.pointerId);
      drag={x:event.clientX,y:event.clientY,offsetX,offsetY};
    });
    crop.addEventListener('pointermove',event=>{
      if(!drag)return;
      const scale=crop.clientWidth;
      offsetX=drag.offsetX+(event.clientX-drag.x)/scale;
      offsetY=drag.offsetY+(event.clientY-drag.y)/scale;
      paintCrop(preview);
    });
    ['pointerup','pointercancel','lostpointercapture'].forEach(type=>crop.addEventListener(type,()=>{drag=null;}));
  }
  async function useFile(file) {
    if(!file)return;
    const key=++version;
    const objectURL=URL.createObjectURL(file);
    const source=new Image();
    try{
      source.src=objectURL;
      await source.decode();
      if(key!==version||page!=='portrait')return;
      image=source;zoom=1;offsetX=0;offsetY=0;message='';
      portrait();
    }catch{
      if(key===version&&page==='portrait')announce('เปิดภาพนี้ไม่ได้ ลองใช้ไฟล์ JPG, PNG หรือ WebP');
    }finally{URL.revokeObjectURL(objectURL);}
  }
  app.addEventListener('change',event=>{
    if(event.target.id==='file'||event.target.id==='capture'){
      const file=event.target.files[0];
      event.target.value='';
      useFile(file);
    }
    if(page==='memory'&&event.target.id==='include-wish'){
      includeWish=event.target.checked;
      renderCard();
    }
    if(page==='memory'&&event.target.id==='featured-star'){
      graph.featured=Number(event.target.value);
      renderCard();
    }
  });
  async function openCamera() {
    if(!navigator.mediaDevices?.getUserMedia){$('capture').click();return;}
    const key=++version;
    show('camera',section(title('ถ่ายเซลฟี่')+
      '<div class="crop"><video id="video" autoplay playsinline muted aria-label="ภาพตัวอย่างจากกล้อง"></video></div>'+
      '<p id="notice" class="notice" role="status">กำลังเปิดกล้องหน้า</p>'+
      '<div class="actions"><button id="snap" class="btn primary" type="button" data-action="snap" disabled>ถ่ายภาพ</button>'+
      button('ยกเลิก','cancel-camera','text-btn')+'</div>','center narrow'));
    try{
      const opened=await navigator.mediaDevices.getUserMedia({audio:false,
        video:{facingMode:{ideal:'user'},width:{ideal:900},height:{ideal:900}}});
      if(key!==version||page!=='camera'){opened.getTracks().forEach(track=>track.stop());return;}
      stream=opened;
      const video=$('video');
      video.srcObject=stream;
      await video.play();
      if(key!==version||page!=='camera')return;
      $('snap').disabled=false;announce('จัดใบหน้าให้อยู่กลางภาพ แล้วแตะถ่าย');
    }catch{
      if(key!==version||page!=='camera')return;
      stopCamera();
      message='เปิดกล้องไม่ได้ เลือกรูปจากเครื่องหรือใช้ดาวจากคำตอบได้';
      portrait();
    }
  }
  function snap() {
    const video=$('video');
    if(!video?.videoWidth)return;
    const frame=document.createElement('canvas');
    const side=Math.min(video.videoWidth,video.videoHeight);
    frame.width=frame.height=640;
    const ctx=frame.getContext('2d');
    ctx.translate(frame.width,0);ctx.scale(-1,1);
    ctx.drawImage(video,(video.videoWidth-side)/2,(video.videoHeight-side)/2,side,side,0,0,640,640);
    const key=++version;
    stopCamera();message='';portrait();
    frame.toBlob(blob=>{if(key===version&&page==='portrait'&&blob)useFile(blob);},'image/jpeg',.92);
  }
  function convert(fromImage) {
    const source=document.createElement('canvas');
    source.width=source.height=288;
    if(fromImage){
      if(!image)return;
      paintCrop(source);
      const analyzed=StarArt.analyze(source);
      if(!analyzed){
        message='ดาวยังจับเค้าโครงไม่ชัด ลองขยับภาพหรือเปลี่ยนรูป';
        announce(message);
        return;
      }
      graph=analyzed;
      albumPhoto=document.createElement('canvas');
      albumPhoto.width=albumPhoto.height=848;
      paintCrop(albumPhoto);
    }else{
      graph=StarArt.fallback(answers);
      albumPhoto=null;
    }
    releaseCard();cardMode='private';includeWish=false;
    const key=++version;
    show('transform',section(title(fromImage?'เมื่อภาพกลายเป็นดาว':'ดาวทั้งแปดกำลังเชื่อมกัน')+
      '<div class="transform-art"><canvas class="transform-source" id="source" width="480" height="480" aria-hidden="true"></canvas>'+
      '<canvas id="transformed" width="480" height="480" aria-hidden="true"></canvas></div>'+
      '<p class="muted" id="new-name"></p>'+actions(button('เปิดการ์ด','memory','text-btn')),'center narrow'));
    if(fromImage){
      const ctx=$('source').getContext('2d');
      ctx.filter='brightness(.58) saturate(.65)';
      ctx.drawImage(source,0,0,480,480);
    }
    OracleAudio.play('transform');
    animate($('transformed'),graph,1550);
    if(reducedMotion.matches){showMemory();return;}
    setTimeout(()=>{
      if(key===version&&page==='transform')$('new-name').textContent='กลุ่มดาว'+graph.name;
    },1350);
    setTimeout(()=>{
      if(key===version&&page==='transform')showMemory();
    },2500);
  }
  function cardAlt() {
    const label='กลุ่มดาว'+graph.name+' · '+student.name+' · ชั้น '+student.level;
    return cardMode==='album'
      ? 'ดาวทับเซลฟี่ · '+label+(includeWish?' · '+result.wish:'')
      : (albumPhoto?'ดาวทับเซลฟี่ · ':'')+label+' · '+result.wish+' · ดาวกระซิบว่า '+result.whisper;
  }
  function showMemory(playReveal=true) {
    if(!graph)return;
    const options=graph.points.map((_,i)=>'<option value="'+i+'" '+((graph.featured??0)===i?'selected':'')+'>ดาวดวงที่ '+(i+1)+'</option>').join('');
    const modes=albumPhoto?'<div class="card-modes" aria-label="แบบการ์ด">'+
      '<button id="mode-private" type="button" class="btn" data-action="mode-private">การ์ดที่ระลึก</button>'+
      '<button id="mode-album" type="button" class="btn" data-action="mode-album">แบบลงอัลบั้ม</button></div>':'';
    show('memory',section(title('แสงดาวตกของเธอ')+
      '<p class="muted card-summary">กลุ่มดาว'+escapeHTML(graph.name)+' <span aria-hidden="true">·</span> '+graph.points.length+' จุดดาว</p>'+
      modes+
      '<div class="card-settings"><label>ดาวหลัก <select id="featured-star" aria-label="เลือกดาวหลัก">'+options+'</select></label>'+
      '<label id="wish-toggle" hidden><input type="checkbox" id="include-wish" '+(includeWish?'checked':'')+'> ใส่คำอวยพรบนการ์ดอัลบั้ม</label></div>'+
      '<p id="card-note" class="tiny muted card-note"></p>'+
      '<figure class="memory" id="card-frame">'+(playReveal?'<span class="meteor" aria-hidden="true"></span><span class="reveal-glow" aria-hidden="true"></span>':'')+
      '<img id="card" width="1080" height="1350" alt="" hidden><p id="card-status" class="card-status" role="status"></p></figure>'+
      actions('<a id="card-save" class="btn primary" hidden>บันทึกการ์ด PNG</a>'+
        '<button id="full-image" type="button" class="btn" data-action="open-image" disabled>เปิดภาพเต็ม</button>'+
        button('เปลี่ยนรูป','portrait')+button('จบรอบ','home','text-btn')),'center narrow'));
    if(playReveal)OracleAudio.play('reward');
    renderCard();
  }
  async function renderCard() {
    const revision=++cardRevision;
    const mode=cardMode;
    const showWish=includeWish;
    const album=mode==='album';
    if($('mode-private')){
      $('mode-private').setAttribute('aria-pressed',String(!album));
      $('mode-album').setAttribute('aria-pressed',String(album));
    }
    $('wish-toggle').hidden=!album;
    $('card-note').textContent=album
      ? 'การ์ดนี้มีเซลฟี่ของเธอ เลือกบันทึกแล้วนำไปลงอัลบั้มเองได้'
      : (albumPhoto?'เซลฟี่ซ้อนแสงดาว พร้อมคำอวยพรและคำกระซิบของเธอ':'กลุ่มดาวและคำอวยพรสำหรับเก็บเป็นที่ระลึก');
    $('card-frame').setAttribute('aria-busy','true');
    $('card-status').textContent='กำลังจัดวางการ์ด';
    $('card').hidden=true;
    $('card-save').hidden=true;
    $('full-image').disabled=true;
    if(document.fonts){
      try{await document.fonts.load('36px "Oracle Thai"');}catch{}
    }
    if(revision!==cardRevision||page!=='memory')return;
    const canvas=document.createElement('canvas');
    if(album)StarArt.album(canvas,graph,albumPhoto,showWish?result.wish:'',student);
    else StarArt.memory(canvas,graph,result,student,albumPhoto);
    const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(revision!==cardRevision||page!=='memory')return;
    if(memoryURL)URL.revokeObjectURL(memoryURL);
    memoryURL=png?URL.createObjectURL(png):canvas.toDataURL('image/png');
    $('card').src=memoryURL;
    $('card').alt=cardAlt();
    $('card').hidden=false;
    $('card-status').textContent='';
    $('card-frame').setAttribute('aria-busy','false');
    $('card-save').href=memoryURL;
    $('card-save').download=album?'COSMIC-ORACLE-Camp-Album.png':'COSMIC-ORACLE-Starfall.png';
    $('card-save').hidden=false;
    $('full-image').disabled=false;
  }
  function setMode(mode) {
    if(cardMode===mode||(mode==='album'&&!albumPhoto))return;
    cardMode=mode;
    renderCard();
  }
  function openImage() {
    if(!memoryURL)return;
    show('image',section(title('การ์ดที่ระลึก')+'<p class="muted">แตะค้างบนรูปเพื่อเปิดเมนูบันทึกภาพ</p>'+
      '<figure class="memory"><img width="1080" height="1350" src="'+memoryURL+'" alt="'+escapeHTML(cardAlt())+'"></figure>'+
      actions(button('กลับไปที่การ์ด','return-memory','btn primary')),'center narrow'));
  }
  document.addEventListener('click',event=>{
    const control=event.target.closest('[data-action]');
    if(!control)return;
    switch(control.dataset.action){
      case 'home': reset();break;
      case 'start': changeSound(false);profile();break;
      case 'start-sound': changeSound(true);profile();break;
      case 'confirm-student': confirmStudent();break;
      case 'answer': onAnswer(Number(control.dataset.option));break;
      case 'next':
        if(answers[step]===null)return;
        if(step<questionCount-1){step++;question();}else weave();
        break;
      case 'back': if(step){step--;question();}else profile();break;
      case 'skip-weave':
        finishWeave?.();control.disabled=true;break;
      case 'read': read();break;
      case 'flip': flip();break;
      case 'portrait': releaseCard();albumPhoto=null;message='';portrait();break;
      case 'choose': $('file').click();break;
      case 'camera': openCamera();break;
      case 'cancel-camera': version++;stopCamera();portrait();break;
      case 'snap': snap();break;
      case 'convert': convert(true);break;
      case 'fallback': convert(false);break;
      case 'memory': showMemory();break;
      case 'mode-private': setMode('private');break;
      case 'mode-album': setMode('album');break;
      case 'return-memory': showMemory(false);break;
      case 'open-image': openImage();break;
    }
  });
  reset();
  if('serviceWorker' in navigator&&location.protocol!=='file:'){
    navigator.serviceWorker.register('./offline.js').catch(()=>{});
  }
})();
