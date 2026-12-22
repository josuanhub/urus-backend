window.mountUrusPlanet=function(home,canvas,toggle){
  'use strict';
  if(!canvas||!window.IntersectionObserver||!window.CanvasRenderingContext2D)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const {sin,cos,sqrt,PI}=Math,tau=2*PI;
  let seed=8937;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const points=[],stars=[];
  for(let i=0;i<1100;i++)stars.push([rand(),rand(),rand(),rand()*tau]);
  // Land is sampled on the sphere so coastlines remain continuous at the seam.
  for(let i=0;i<41000;i++){
    const y=1-2*(i+.5)/41000,r=sqrt(1-y*y),a=i*2.39996323;
    const x=r*cos(a),z=r*sin(a);
    const u=x+.15*sin(9*y+z),v=y+.13*cos(7*z+2*x),w=z+.17*sin(6*x-y);
    const f=sin(5*u+3*w)*cos(4*v-2*w)+.58*sin(7*v+4*w+u)+.34*cos(13*w-8*u+3*v)
      +.18*sin(26*x-15*y)*cos(21*z)+.09*sin(56*y+19*z)+.06*cos(75*x-51*z);
    if(f>.13||rand()<.046)points.push([x,y,z,f>.13?(f<.25?1:.42+rand()*.48):.14,rand()<.007]);
  }
  let paused=false,ww,hh,R,x0,y0,background,visible=false,frame=0,stamp=0,t=0;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function halo(c,x,y,r,stops){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    stops.forEach(([at,color])=>g.addColorStop(at,color));
    c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function resize(){
    const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;
    const scale=Math.min(devicePixelRatio||1,1.75,2100/box.width);
    ww=canvas.width=Math.round(box.width*scale);hh=canvas.height=Math.round(box.height*scale);
    R=Math.min(ww*.335,hh*.365,205*scale);x0=ww/2;y0=hh*.51;
    canvas.parentElement.style.setProperty('--radius',R/scale+'px');
    background=document.createElement('canvas');background.width=ww;background.height=hh;
    const c=background.getContext('2d');
    c.fillStyle='#06080d';c.fillRect(0,0,ww,hh);
    halo(c,x0,y0,R*2.5,[[0,'#0c2429'],[.6,'#09101e'],[1,'#06080d00']]);
    for(const [x,y,b] of stars){
      c.fillStyle=b>.95?'#efdab8':'#c8e7ff';c.globalAlpha=.08+b**5*.65;
      c.fillRect(x*ww,y*hh,(.45+b)*scale,(.45+b)*scale);
    }
    c.globalAlpha=1;
    halo(c,x0,y0,R*1.36,[[0,'#03121c'],[.61,'#04131c'],[.718,'#114047'],[.735,'#44ccc5'],[.742,'#16969180'],[.79,'#006f7640'],[1,'#00283300']]);
    for(let i=0;i<750;i++){const a=i*2.4,d=R*(1+.34*Math.pow(Math.abs(sin(i*786.5)),5));c.globalAlpha=.3+.25*cos(i*3.57);c.fillStyle="#5fffea";c.fillRect(x0+d*cos(a),y0+d*sin(a),scale,scale)}
    c.globalAlpha=1;draw();
    home.classList.add('lit');
  }
  function orbit(angle,phase,front){
    ctx.save();ctx.rotate(angle);
    const a=1.27*R,b=(angle<-.2?.46:.39)*R;
    ctx.beginPath();ctx.ellipse(0,0,a,b,0,front?0:PI,front?PI:tau);
    ctx.strokeStyle=front?'#ffda91b0':'#ffda9150';ctx.lineWidth=Math.max(.85,R*.0035);ctx.stroke();
    for(let j=0;j<3;j++){
      const q=phase+j*tau/3;if((sin(q)>0)!==front)continue;
      const x=a*cos(q),y=b*sin(q);
      halo(ctx,x,y,R*.055,[[0,'#fff6d8'],[.16,'#ffcf7fa0'],[1,'#ffae3000']]);
      ctx.fillStyle='#fff9d8';ctx.beginPath();ctx.arc(x,y,R*.013,0,tau);ctx.fill();
    }
    ctx.restore();
  }
  function draw(){
    if(!background)return;
    ctx.drawImage(background,0,0);ctx.save();ctx.translate(x0,y0);
    orbit(-.48,t*.18+.25,false);orbit(-.04,-t*.14+1,false);
    halo(ctx,0,0,R,[[0,'#020b12'],[.75,'#03121b'],[.96,'#06333e'],[1,'#36edda25']]);
    const c=cos(t*.062),s=sin(t*.062),unit=R*.008;
    ctx.rotate(-.17);
    for(const [x,y,z,b,bright] of points){
      const depth=z*c-x*s;if(depth<0)continue;
      const X=(x*c+z*s)*R,Y=y*R;
      const size=unit*(bright?2.1:b+.27);
      ctx.globalAlpha=Math.min(1,b*(.70+.34*(1-depth)-.21*y));
      ctx.fillStyle=bright?'#e3fff6':b>.8?'#73fff0':'#29cdc9';
      ctx.fillRect(X,Y,size,size);
    }
    ctx.globalAlpha=1;ctx.rotate(.17);
    orbit(-.48,t*.18+.25,true);orbit(-.04,-t*.14+1,true);
    ctx.save();ctx.scale(1,.49);
    halo(ctx,0,0,R*.94,[[0,'#030910'],[.43,'#030910fa'],[.72,'#030910bd'],[1,'#03091000']]);ctx.restore();
    function title(word,font,width,baseline){
      ctx.font=font;ctx.textAlign='left';ctx.textBaseline='alphabetic';
      const sizes=[...word].map(ch=>ctx.measureText(ch).width);
      const gap=(width-sizes.reduce((a,b)=>a+b,0))/(word.length-1);
      let left=-width/2;
      for(let i=0;i<word.length;i++){ctx.fillText(word[i],left,baseline);left+=sizes[i]+gap}
    }
    ctx.fillStyle='#fff4d0';ctx.shadowBlur=R*.065;ctx.shadowColor='#ffdb7466';
    title('URUS',(R*.29)+'px Georgia, "Liberation Serif", serif',R*1.06,R*.045);
    ctx.fillStyle='#ffdf98';
    title('WORLD',Math.max(10,R*.07)+'px Arial, sans-serif',R*.52,R*.19);
    ctx.restore();
  }
  function tick(now){
    if(paused||!visible||document.hidden||motion.matches){frame=0;return}
    if(now-stamp>42){t+=Math.min(80,now-stamp)/1000;stamp=now;draw()}
    frame=requestAnimationFrame(tick);
  }
  function start(){if(!frame&&visible&&!document.hidden&&!motion.matches)frame=requestAnimationFrame(tick)}
  resize();new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start()}).observe(canvas);
  document.addEventListener('visibilitychange',start);motion.addEventListener('change',start);
  toggle.onclick=function(){
    paused=!paused;this.textContent=!paused?'Ⅱ':'▷';this.setAttribute('aria-label',!paused?'Pausar rotación':'Reanudar rotación');start()
  };
};
window.mountUrusPlanet(document.getElementById('home'),document.getElementById('planet'),document.getElementById('orbitToggle'));
