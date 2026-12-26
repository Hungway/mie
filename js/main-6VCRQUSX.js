/* three.js: Copyright 2010-2026 Three.js Authors, MIT (vendor/three.LICENSE) */
import{a as ls,b as cs}from"./chunk-4LCCYL5K.js";import{a as st,b as rs,c as Lt}from"./chunk-T35KCSNW.js";import{a as is,b as qt,c as W,d as et,e as ut,f as as,g as io}from"./chunk-VMHGX5HB.js";import{A as Qo,B as ke,D as ie,E as ae,F as Et,G as Jo,H as rt,L as Ut,N as ts,O as Me,P as es,Q as Se,S as ht,T as be,U as os,V as ss,W as ns,X as Re,a as Wo,b as oo,d as zt,e as Uo,f as Go,h as so,j as no,k as jo,l as It,m as xe,n as Ko,o as $o,p as Yo,s as Zo,t as Ee,u as xt,v as Dt,x as k,y as Xo,z as Te}from"./chunk-HW6MKEC7.js";var H={cy:6.4,rx:5.3,ry:3.4};var ao={ROUND:0,OVAL:1,TALL:2,BELL:3},ce="\u798F\u6625\u5B89\u559C\u5409\u548C\u4E50\u5B81",le={at:[2.45,4.98,3.45],text:"\u963F\u8521\u2661\u6C81\u6C81",glyph:8},Gt=new k(0,1,0),Jn=new k(1,0,0),ti=2.399963229728653,ze=class{constructor(t,o,s,n){this.pts=t,this.r0=o,this.r1=s,this.level=n,this.cum=[0];for(let i=1;i<t.length;i++)this.cum.push(this.cum[i-1]+t[i].distanceTo(t[i-1]));this.length=this.cum[this.cum.length-1],this.pathStart=0}at(t,o=new k){let s=W(t,0,1)*this.length,n=0,i=this.cum.length-1;for(;i-n>1;){let a=n+i>>1;this.cum[a]<s?n=a:i=a}let c=this.cum[i]-this.cum[n]||1;return o.copy(this.pts[n]).lerp(this.pts[i],(s-this.cum[n])/c)}tangent(t,o=new k){let s=this.at(Math.max(0,t-.015)),n=this.at(Math.min(1,t+.015));return o.copy(n).sub(s).normalize()}radius(t){return et(this.r0,this.r1,Math.pow(W(t,0,1),.8))}};function ms(e,t){let o=[],s=e.length;for(let n=0;n<t;n++){let i=n/(t-1)*(s-1),c=Math.min(Math.floor(i),s-2),a=i-c,l=e[Math.max(c-1,0)],r=e[c],h=e[c+1],u=e[Math.min(c+2,s-1)],f=a*a,w=f*a,p=(g,y,d,b)=>.5*(2*y+(-g+d)*a+(2*g-5*y+4*d-b)*f+(-g+3*y-3*d+b)*w);o.push(new k(p(l.x,r.x,h.x,u.x),p(l.y,r.y,h.y,u.y),p(l.z,r.z,h.z,u.z)))}return o}function ei(e,t,o,s,n){let i=n*n,c=i*n,a=2*c-3*i+1,l=c-2*i+n,r=-2*c+3*i,h=c-i;return new k(a*e.x+l*t.x+r*o.x+h*s.x,a*e.y+l*t.y+r*o.y+h*s.y,a*e.z+l*t.z+r*o.z+h*s.z)}function ro(e){let t=Math.abs(e.y)<.92?Gt:Jn,o=new k().crossVectors(e,t).normalize(),s=new k().crossVectors(e,o).normalize();return[o,s]}function oi(e,t,o){let[s,n]=ro(e),i=s.multiplyScalar(Math.cos(o)).addScaledVector(n,Math.sin(o));return e.clone().multiplyScalar(Math.cos(t)).addScaledVector(i,Math.sin(t)).normalize()}function re(e,t,o,s,n){let i=t.distanceTo(s),c=s.clone().sub(t).normalize(),a=c.clone().addScaledVector(Gt,n.curl??.2).normalize(),l=o.clone().multiplyScalar(i*.95),r=a.multiplyScalar(i*.7),h=n.anchors??5,[u,f]=ro(c),w=[];for(let p=0;p<=h;p++){let g=p/h,y=ei(t,l,s,r,g);if(p>0&&p<h){let d=i*(n.gnarl??.08)*Math.sin(Math.PI*g);y.addScaledVector(u,e.range(-1,1)*d).addScaledVector(f,e.range(-1,1)*d)}w.push(y)}return new ze(ms(w,n.samples??32),n.r0,n.r1,n.level)}function hs(e,t){let{cy:o,rx:s,ry:n}=H,i=e.x/s,c=(e.y-o)/n,a=e.z/s,l=t.x/s,r=t.y/n,h=t.z/s,u=l*l+r*r+h*h,f=2*(i*l+c*r+a*h),w=i*i+c*c+a*a-1,p=f*f-4*u*w;return p<0?0:Math.max(0,(-f+Math.sqrt(p))/(2*u))}function us(e){let t=e.x/H.rx,o=(e.y-H.cy)/H.ry,s=e.z/H.rx;return Math.sqrt(t*t+o*o+s*s)}function si(e,t){let o=2.2+11.5*Math.pow(e.next(),.8),n=e.int(3)*(Math.PI*2/3)+Math.log(o/2.2)*1.85+e.normal()*.38;return t.set(Math.cos(n)*o,5.2+e.normal()*(.55+.1*o),Math.sin(n)*o),t}function fs(e,t){let o=0;for(let n of t)o+=n;let s=e.next()*o;for(let n=0;n<t.length;n++)if(s-=t[n],s<=0)return n;return t.length-1}var ni=[.27,.15,.16,.13,.16,.13],ii=[[.45,.45,.1,0],[.65,.35,0,0],[.15,.45,0,.4],[.15,.25,.6,0],[0,.2,.8,0],[.5,.5,0,0]];function ds({seed:e=2027,density:t=1,lanternCount:o=84}={}){let s=new qt(e),n=[],i=(m,M,L)=>(m.kind=M,m.pathStart=L,n.push(m),m),c=[new k(0,0,0),new k(.12,.85,.05),new k(-.05,1.75,-.05),new k(.08,2.7,.04)],a=i(new ze(ms(c,48),.46,.3,0),"trunk",0),l=[],r=a.at(1),h=new k(s.range(-.3,.3),H.cy+.7,s.range(-.3,.3));l.push(i(re(s,r,Gt,h,{r0:.24,r1:.09,level:1,gnarl:.08,anchors:5,curl:0,samples:44}),"limb",a.length));let u=5,f=s.range(0,Math.PI*2);for(let m=0;m<u;m++){let M=f+m/u*Math.PI*2+s.range(-.28,.28),L=s.range(.72,1),q=new k(Math.cos(M),0,Math.sin(M)),A=q.clone().multiplyScalar(Math.cos(L)).addScaledVector(Gt,Math.sin(L)).normalize(),B=s.range(.74,.97),j=a.at(B).addScaledVector(q,a.radius(B)*.55),K=W(hs(j,A)*s.range(.5,.6),1.6,4.2),tt=j.clone().addScaledVector(A,K),ot=A.clone().lerp(Gt,.4).normalize();l.push(i(re(s,j,ot,tt,{r0:s.range(.19,.24),r1:.1,level:1,gnarl:.07,anchors:5,curl:.12,samples:48}),"limb",B*a.length))}let w=(m,M,L,q,A,B,O)=>{let j=[];for(let K of m){let tt=L(K),ot=s.range(0,Math.PI*2);for(let X=0;X<tt;X++){let ct=X===tt-1,at=ct?1:s.range(.42,.86),Ct=K.at(at),se=K.tangent(Math.min(at,.985)),mt=oi(se,ct?s.range(.12,.32):s.range(q[0],q[1]),ot+X*ti),ne=new k(Ct.x,0,Ct.z);ne.lengthSq()>1e-6&&mt.addScaledVector(ne.normalize(),.22),mt.addScaledVector(Gt,.16).normalize(),mt.y<-.08&&(mt.y=-.08,mt.normalize());let Wt=hs(Ct,mt);if(Wt<.35)continue;let _e=W(Wt*s.range(A[0],A[1]),.35,3.4),Zn=Ct.clone().addScaledVector(mt,_e),Xn=Math.max(K.radius(at)*.72,B*1.6),Qn=re(s,Ct,mt,Zn,{r0:Xn,r1:B,level:O,gnarl:.1,anchors:4,curl:.15,samples:Math.max(12,Math.round(_e*16))});j.push(i(Qn,M,K.pathStart+at*K.length))}}return j},p=w(l,"branch",()=>3,[.45,.8],[.5,.68],.05,2),g=w(p,"twig",m=>m.length>1.4?3:2,[.5,.85],[.72,.95],.018,3),y=[],d=new k;for(let m=0;m<4e4&&y.length<175;m++){s.dir(d);let M=Math.cbrt(et(.58**3,.97**3,s.next())),L=d.y*M;if(L<-.52||L<-.1&&M<.84)continue;let q=new k(d.x*H.rx*M,H.cy+d.y*H.ry*M,d.z*H.rx*M),A=s.range(.55,.85)*(.8+.3*M),B=!0;for(let O of y)if(O.p.distanceTo(q)<(O.R+A)*.62){B=!1;break}B&&y.push({p:q,R:A,rho:M,ny:L})}let b=[];for(let m of[...l,...p,...g]){let M=Math.max(.22/m.length,.02);for(let L=.25;L<=1.0001;L+=M)b.push({p:m.at(L),path:m,u:L})}for(let m of y){let M=b[0],L=1/0;for(let O of b){let j=O.p.distanceToSquared(m.p)*(O.path.level===1?1.6:1);j<L&&(L=j,M=O)}let q=M.path.pathStart+M.u*M.path.length,A=M.p.clone(),B=m.p.clone().addScaledVector(d.subVectors(A,m.p).normalize(),m.R*.2);if(A.distanceTo(B)>.15){let O=M.path.tangent(Math.min(M.u,.985)).lerp(new k().subVectors(B,A).normalize(),.6).normalize(),j=re(s,A,O,B,{r0:.024,r1:.01,level:4,gnarl:.12,anchors:3,curl:.1,samples:14});i(j,"sprig",q),m.pathEnd=q+j.length}else m.pathEnd=q}for(let m=0;m<6;m++){let M=m*(Math.PI*2/6)+s.range(-.3,.3),L=new k(Math.cos(M),0,Math.sin(M)),q=new k(L.x*.3,.4,L.z*.3),A=s.range(1.3,2.1),B=new k(L.x*A,.03,L.z*A),O=L.clone().multiplyScalar(.75).add(new k(0,-.65,0)).normalize();i(re(s,q,O,B,{r0:.2,r1:.02,level:1,gnarl:.1,anchors:4,curl:-.15,samples:24}),"root",0)}let P=0;for(let m of n)P=Math.max(P,m.pathStart+m.length);for(let m of y)P=Math.max(P,m.pathEnd);let z=[];for(let m of b){let M=Math.hypot(m.p.x,m.p.z);m.p.y<3||m.p.y>H.cy+1.6||M<.7||z.push({hang:m.p,path:(m.path.pathStart+m.u*m.path.length)/P,long:!0})}for(let m of y){if(m.ny>.75)continue;let M=m.p.clone().add(new k(s.range(-.2,.2),-m.R*.55,s.range(-.2,.2)));z.push({hang:M,path:m.pathEnd/P,long:!1})}for(let m=z.length-1;m>0;m--){let M=s.int(m+1);[z[m],z[M]]=[z[M],z[m]]}let v=[];for(let m of z){if(v.length>=o)break;let L=s.chance(.12)?s.range(1.12,1.36):.62+.42*Math.pow(s.next(),1.3),q=m.long?.12+1.1*Math.pow(s.next(),1.6):s.range(.04,.4),A=m.hang.clone();if(A.y-=q+.49*L,A.y-.49*L<1.25)continue;let B=!0;for(let tt of v){let ot=tt.center.x-A.x,X=tt.center.y-A.y,ct=tt.center.z-A.z,at=.42*(L+tt.S);if(ot*ot+ct*ct+X*X*.8<at*at){B=!1;break}}if(!B)continue;let O=fs(s,ni),j=fs(s,ii[O]),K=j<=ao.OVAL&&O!==4&&O!==2&&s.chance(.3)?s.int(ce.length):-1;v.push({hang:m.hang,center:A,S:L,L:q,path:m.path,group:O,shape:j,glyph:K,I:(L/.86)**2})}let x=null,T=1/0,S=new k(...le.at);for(let m of v){let M=m.center.distanceToSquared(S);M<T&&([x,T]=[m,M])}if(x){let m=Math.max(x.S,1.28);x.center.y-=.49*(m-x.S),Object.assign(x,{shape:ao.TALL,group:3,glyph:le.glyph,S:m,I:(m/.86)**2})}ri(v),v.map((m,M)=>({i:M,k:m.center.y+s.range(-.8,.8)})).sort((m,M)=>m.k-M.k).forEach((m,M)=>v[m.i].rank=M/Math.max(1,v.length-1));let C=(m,M,L)=>{let q=[0,0,0,0,0,0];for(let A of v){let B=m.x-A.center.x,O=m.y-A.center.y,j=m.z-A.center.z,K=B*B+O*O+j*j;K>6.25||(q[A.group]+=A.I*Math.exp(-K/.77))}M.push(q[0],q[1],q[2]),L.push(q[3],q[4],q[5])},R={pos:[],scatter:[],a:[],b:[],la:[],lb:[]},N=new k,V=(m,M,L,q,A,B,O)=>{R.pos.push(m.x,m.y,m.z),si(s,N),R.scatter.push(N.x,N.y,N.z),R.a.push(M,L,q,s.next()),R.b.push(A,W(B,0,1),s.range(.4,1.6),O),C(m,R.la,R.lb)},nt={trunk:950,limb:400,branch:200,twig:100,sprig:50,root:230},J={trunk:[.04,.064],limb:[.036,.058],branch:[.032,.05],twig:[.03,.045],sprig:[.028,.04],root:[.034,.052]},St={trunk:[.16,.36],limb:[.22,.42],branch:[.25,.45],twig:[.26,.48],sprig:[.28,.5],root:[.2,.4]};for(let m of n){let M=Math.round(m.length*nt[m.kind]*t),[L,q]=J[m.kind],[A,B]=St[m.kind],O=Math.max(m.r0,m.r1),j=0,K=0;for(;j<M&&K++<M*6;){let tt=s.next(),ot=m.radius(tt);if(s.next()>ot/O)continue;let X=m.at(tt);m.kind==="trunk"&&(ot*=1+.5*Math.exp(-X.y*2.4));let ct=m.tangent(tt),[at,Ct]=ro(ct),se=s.range(0,Math.PI*2);if(m.kind==="trunk"){let Wt=.5+.5*Math.sin(se*7+X.y*2.3+Math.sin(X.y*1.7)*2);if(s.next()>.45+.55*Wt)continue}let mt=.55+.45*Math.sqrt(s.next());X.addScaledVector(at,Math.cos(se)*ot*mt).addScaledVector(Ct,Math.sin(se)*ot*mt);let ne=(m.pathStart+tt*m.length)/P;if(s.chance(m.kind==="trunk"?.012:.03))V(X,2,0,s.range(1.1,2),s.range(.045,.07),ne,.45);else{let Wt=s.chance(m.kind==="trunk"?.55:.3),_e=1-.45*ut(.55,.85,us(X));V(X,1,Wt?1:0,s.range(A,B)*.8*_e,s.range(L,q),ne,0)}j++}}let bt=R.pos.length/3;for(let m of y){let M=[{p:m.p.clone(),r:m.R*.72}],L=3+s.int(3);for(let B=0;B<L;B++)s.dir(d),d.y=Math.abs(d.y)*.6+.1,d.normalize(),M.push({p:m.p.clone().addScaledVector(d,m.R*s.range(.25,.5)),r:m.R*s.range(.42,.62)});let q=Math.round(et(260,520,W((m.R-.45)/.5,0,1))*t),A=m.pathEnd/P;for(let B=0;B<q;B++){let O=M[s.int(M.length)];s.dir(d);let j=O.r*Math.pow(s.next(),.45),K=new k(O.p.x+d.x*j,O.p.y+d.y*j*.8,O.p.z+d.z*j),ot=.55+.45*W((K.y-m.p.y)/m.R,-1,1),X=.42+.58*ut(.5,1,us(K)),ct=A+s.range(0,.05),at=s.next();at<.012?V(K,8,4,s.range(.7,1.4),s.range(.05,.07),ct,0):at<.035?V(K,7,3,s.range(.7,1.1)*X,s.range(.055,.075),ct,.15):at<.25?V(K,7,s.chance(.5)?3:2,s.range(.28,.55)*ot*X,s.range(.045,.065),ct,s.range(0,.25)):V(K,7,s.chance(.4)?3:2,s.range(.1,.22)*ot*X,s.range(.035,.055),ct,s.range(0,.25))}}let Rt=new qt(e+101),lt={pos:[],scatter:[],l:[],t:[],center:[]};for(let m of v){lt.pos.push(m.hang.x,m.hang.y,m.hang.z);let M=Rt.range(0,Math.PI*2),L=Rt.range(3.5,12.5);lt.scatter.push(Math.cos(M)*L,Rt.range(5.5,14),Math.sin(M)*L),lt.l.push(m.L,m.S,Rt.next(),m.rank),lt.t.push(m.shape,m.group,m.glyph,Rt.next()),lt.center.push(m.center.x,m.center.y,m.center.z)}let it=m=>new Float32Array(m);return{maxPath:P,points:{pos:it(R.pos),scatter:it(R.scatter),a:it(R.a),b:it(R.b),la:it(R.la),lb:it(R.lb)},lanterns:{pos:it(lt.pos),scatter:it(lt.scatter),l:it(lt.l),t:it(lt.t),center:it(lt.center)},counts:{wood:bt,leaves:R.pos.length/3-bt,clumps:y.length,lanterns:v.length}}}var Pt=["\u96F7\u5CF0\u5915\u7167","\u65AD\u6865\u6B8B\u96EA","\u4E09\u6F6D\u5370\u6708","\u62F1\u5BB8\u6865","\u826F\u6E1A\u53E4\u57CE","\u6653\u98CE\u6B8B\u6708","\u82CF\u5824\u6625\u6653","\u94B1\u5858\u6F6E\u6D8C"],ps=[0,1,2,4,7],ai=9,lo={size:1024,cols:4,rows:2},gs=[.49,.49,.38,.48,.45,.5,.36,.39];function ri(e){let t=e.filter(r=>r.shape===ao.TALL&&r.glyph<0).sort((r,h)=>h.S-r.S),o=Math.floor(t.length/Pt.length),s=t.length%Pt.length,n=Pt.map((r,h)=>o+(ps.indexOf(h)>=0&&ps.indexOf(h)<s?1:0));for(let r=0,h=t.length-n.reduce((u,f)=>u+f,0);h>0;r++,h--)n[r%Pt.length]++;let i=Pt.map(()=>[]);for(let r of t){let h=0,u=-1;for(let f=0;f<Pt.length;f++){if(i[f].length>=n[f])continue;let w=1e3;for(let g of i[f])w=Math.min(w,g.center.distanceTo(r.center));let p=w-i[f].length*.001;p>u&&([h,u]=[f,p])}i[h].push(r),r.scene=h}let c=t.length,a=t.map(r=>t.map(h=>Math.max(r.center.distanceToSquared(h.center),.001))),l=(r,h)=>{let u=0;for(let f=0;f<c;f++)f!==r&&t[f].scene===h&&(u+=1/a[r][f]);return u};for(let r=0,h=!0;h&&r<12;r++){h=!1;for(let u=0;u<c;u++)for(let f=u+1;f<c;f++){let w=t[u].scene,p=t[f].scene;if(w===p)continue;let g=l(u,w)+l(f,p);t[u].scene=p,t[f].scene=w,l(u,p)+l(f,w)<g-1e-9?h=!0:[t[u].scene,t[f].scene]=[w,p]}}for(let r of t)r.glyph=ai+r.scene}var _="255,0,0",_t="0,255,0",dt="0,0,255",G="0,255,255",li='"Zhi Mang Xing", "Kaiti SC", "STKaiti", "KaiTi", serif';function ci(e,t){let o=(i,c)=>`rgba(${i},${c})`,s=i=>{e.lineTo(i[0][0],i[0][1]);for(let a=1;a<i.length-1;a++)e.quadraticCurveTo(i[a][0],i[a][1],(i[a][0]+i[a+1][0])/2,(i[a][1]+i[a+1][1])/2);let c=i[i.length-1];e.lineTo(c[0],c[1])},n={ctx:e,rng:t,shape(i,c,a,l="nonzero"){e.fillStyle=o(i,c),e.beginPath(),a(e),e.fill(l)},poly(i,c,a){n.shape(i,c,()=>a.forEach(([l,r],h)=>h?e.lineTo(l,r):e.moveTo(l,r)))},rect(i,c,a,l,r,h){e.fillStyle=o(i,c),e.fillRect(a,l,r,h)},disc(i,c,a,l,r){n.shape(i,c,()=>e.arc(a,l,r,0,Math.PI*2))},line(i,c,a,l,r=!1){e.strokeStyle=o(i,c),e.lineWidth=a,e.lineCap=e.lineJoin="round",e.beginPath(),e.moveTo(l[0][0],l[0][1]),r?s(l):l.forEach(([h,u])=>e.lineTo(h,u)),e.stroke()},taper(i,c,a,l,r){for(let h=1;h<r.length;h++)n.line(i,c,et(a,l,h/(r.length-1)),[r[h-1],r[h]])},glow(i,c,a,l,r){let h=e.createRadialGradient(a,l,0,a,l,r);h.addColorStop(0,o(i,c)),h.addColorStop(1,o(i,0)),e.fillStyle=h,e.fillRect(a-r,l-r,r*2,r*2)},wash(i,c,a,l,r=0){let h=e.createLinearGradient(0,a,0,l);h.addColorStop(0,o(i,c)),h.addColorStop(1,o(i,r)),e.fillStyle=h,e.fillRect(0,Math.min(a,l),100,Math.abs(l-a))},hill(i,c,a,l){n.shape(i,c,()=>{e.moveTo(l[0][0],a),s(l),e.lineTo(l[l.length-1][0],a),e.closePath()})},ripples(i,c,a,l,r=4,h=96){for(let u=0;u<l;u++){let f=et(c,a,(u+t.next())/l),w=t.range(r,h),p=t.range(5,16);n.line(_,i,.8,[[w-p/2,f],[w+p/2,f+t.range(-.3,.3)]])}},title(i,c,a,l){e.font=`${l}px ${li}`,e.textAlign="center",e.textBaseline="middle",e.fillStyle=o(_,.9);let r=[...i];r.forEach((f,w)=>e.fillText(f,c,a+l*(w+.5)*1.02));let h=l*.78,u=a+l*r.length*1.02+l*.3;n.rect(_t,1,c-h/2,u,h,h*1.12),e.strokeStyle=o(dt,.85),e.lineWidth=.55,e.strokeRect(c-h/2+1,u+1,h-2,h*1.12-2),n.line(dt,.85,.6,[[c,u+2],[c,u+h*1.12-2]]),n.line(dt,.85,.6,[[c-h/2+2,u+h*.56],[c+h/2-2,u+h*.56]])}};return n}function hi(e,t,o,s,n,i=5,c=.7){e.rect(_,1,t-n*.6,o-s*.05,n*1.2,s*.05),o-=s*.05;let a=s*.8/i;for(let l=0;l<i;l++){let r=n*(.66-l*.065),h=a*.66,u=r*.22,f=h*.55;e.rect(_,1,t-r/2,o-h,r/2-u/2,h),e.rect(_,1,t+u/2,o-h,r/2-u/2,h),e.rect(_,1,t-u/2,o-h,u,h-f),e.rect(_t,c,t-u/2,o-f,u,f),o-=h;let w=r*1.62,p=a*.2;e.poly(_,1,[[t-w/2-2.2,o-p-2],[t-w/2+1.5,o+.4],[t+w/2-1.5,o+.4],[t+w/2+2.2,o-p-2],[t+r*.4,o-p-a*.14],[t-r*.4,o-p-a*.14]]),o-=p+a*.14}e.line(_,1,1.3,[[t,o+1],[t,o-s*.15]]);for(let l=0;l<3;l++)e.disc(_,1,t,o-s*(.035+l*.035),1.5-l*.25)}function vs(e){let{size:t,cols:o,rows:s}=lo,n=t/o,i=t/s;e.setTransform(1,0,0,1,0,0),e.globalCompositeOperation="source-over",e.fillStyle="#000",e.fillRect(0,0,t,t),e.globalCompositeOperation="lighter",ui.forEach((c,a)=>{let l=a%o*n,r=Math.floor(a/o)*i;e.save(),e.beginPath(),e.rect(l+3,r+3,n-6,i-6),e.clip(),e.setTransform(n/100,0,0,i/176,l,r),c(ci(e,new qt(31+a))),e.restore()}),e.globalCompositeOperation="source-over"}var ui=[e=>{e.glow(_t,.6,24,82,60),e.glow(_t,.35,24,82,22),e.disc(_t,.4,24,82,10.5),e.disc(G,.9,24,82,9),e.hill(_,.24,140,[[0,118],[12,110],[26,116],[40,108],[100,108]]),e.hill(_,.75,152,[[-2,150],[18,142],[38,132],[56,128],[74,131],[92,138],[102,142]]),hi(e,56,131,116,36),e.rect(_,.8,0,151,100,2.4);for(let t=0;t<5;t++){let o=157+t*3.2,s=12-t*1.8;e.line(G,.6,1.3,[[24-s/2,o],[24+s/2,o]]),e.line(_t,.4,2,[[24-s*.8,o+1],[24+s*.8,o+1]])}e.ripples(.25,156,170,6,44,96),e.title("\u96F7\u5CF0\u5915\u7167",88,12,8)},e=>{let{ctx:t}=e,o=132;e.wash(_,.32,0,100);let s=[[0,80],[12,70],[24,76],[40,58],[54,70],[68,63],[84,73],[100,66]];e.hill(_,.5,104,s),t.save(),t.translate(0,1.8);for(let[r,h]of[[0,3],[4,7]])e.line(G,.95,2.6,s.slice(r,h+1),!0);t.restore(),e.hill(_,.3,106,[[0,96],[12,90],[28,95],[40,106]]);let n=[[-2,122],[18,115],[50,104],[82,115],[102,122]],i=r=>e.shape(_,r?.3:1,()=>{let h=u=>r?2*o-u:u;t.moveTo(-2,h(o)),t.lineTo(n[0][0],h(n[0][1]));for(let u=1;u<n.length-1;u++)t.quadraticCurveTo(n[u][0],h(n[u][1]),(n[u][0]+n[u+1][0])/2,h((n[u][1]+n[u+1][1])/2));t.lineTo(102,h(n[n.length-1][1])),t.lineTo(102,h(o)),t.closePath(),t.moveTo(67,h(o)),t.arc(50,h(o),17,0,Math.PI,!r),t.closePath()},"evenodd");i(!1),i(!0);let c=r=>{let h=Math.abs(r-50)/52;return et(104,122,h*h*.35+h*.65)},a=[];for(let r=-2;r<=102;r+=4)a.push([r,c(r)-4.2]);e.line(_,.9,1.3,a,!0);for(let r=4;r<=96;r+=8)e.line(_,.9,1.3,[[r,c(r)-4.2],[r,c(r)]]);let l=(r,h)=>{let u=[];for(let f=r;f<=h;f+=3)u.push([f,c(f)-.6]);e.line(G,1,3.4,u,!0)};l(-2,36),l(64,102);for(let r of[-2,4,10,20,70,84,92])e.line(G,.95,1.6,[[r,c(r)-4.4],[r+3,c(r+3)-4.4]]);e.taper(_,.95,3,1,[[8,118],[9,102],[7,88],[11,76]]),e.taper(_,.95,1.6,.5,[[8,98],[17,88],[21,81]]),e.taper(_,.95,1.4,.5,[[8,91],[2,82]]);for(let[r,h]of[[17,87],[11,76],[3,82],[9,95]])e.disc(G,.9,r,h-.8,1.5);e.ripples(.24,150,170,7),e.title("\u65AD\u6865\u6B8B\u96EA",88,12,8)},e=>{let{ctx:t}=e;e.wash(_,.55,0,96,.14),e.glow(G,.3,46,40,28),e.disc(G,1,46,40,15),e.hill(_,.6,100,[[0,93],[16,86],[30,91],[46,83],[64,90],[80,84],[100,91]]),e.wash(_,.18,100,170,.06);for(let s=104;s<170;s+=4){let n=et(14,5,(s-104)/66)*e.rng.range(.6,1.1),i=48+e.rng.range(-1.5,1.5);(s<104||s>156)&&e.line(G,.8,1.4,[[i-n/2,s],[i+n/2,s]])}let o=(s,n,i,c,a)=>{let l=p=>a?n+p*i*.5:n-p*i,r=p=>p*i,h=(p,g,y)=>e.rect(_,c,s-r(p),Math.min(l(g),l(y)),r(p*2),Math.abs(l(y)-l(g))),u=(p,g)=>e.shape(_,c,()=>t.ellipse(s,l(g),r(p),r(p)*(a?.5:1),0,0,Math.PI*2));h(5.8,0,2.6),h(2.8,2.6,5.6);let f=l(12.8),w=[-3.9,0,3.9].map(p=>[s+r(p),f]);if(e.shape(_,c,()=>{if(t.ellipse(s,f,r(7.8),r(7.8)*(a?.5:1),0,0,Math.PI*2),!a)for(let[p,g]of w)t.moveTo(p+r(1.4),g),t.arc(p,g,r(1.4),0,Math.PI*2)},"evenodd"),!a)for(let[p,g]of w)e.disc(_t,.85,p,g,r(1.4)),e.disc(G,.4,p,g,r(.9));h(5,20.4,22.2),u(3.2,25.2),u(2.1,29.8),e.line(_,c,r(1.3),[[s,l(28)],[s,l(35)]])};for(let[s,n,i]of[[17,146,1.05],[48,154,1.3],[81,146,1.05]])o(s,n,i,1,!1),o(s,n,i,.3,!0);e.title("\u4E09\u6F6D\u5370\u6708",89,12,7.5)},e=>{let{ctx:t}=e,o=-2;for(;o<100;){let r=e.rng.range(9,15),h=e.rng.range(6,11),u=100;e.rect(_,.24,o+1,u-h,r-2,h),e.poly(_,.32,[[o-1.5,u-h-.5],[o+r*.5,u-h-5],[o+r+1.5,u-h-.5],[o+r+2.2,u-h-2.2],[o+r*.5,u-h-6.6],[o-2.2,u-h-2.2]]),o+=r+e.rng.range(1,4)}let s=118;e.wash(dt,.34,s,170,.1);let n=[[-2,104],[12,98],[30,80],[50,70],[70,80],[88,98],[102,104]],i=[[50,19],[18,12.5],[82,12.5]],c=r=>e.shape(_,r?.34:1,()=>{let h=u=>r?2*s-u:u;t.moveTo(-2,h(s)),t.lineTo(n[0][0],h(n[0][1]));for(let u=1;u<n.length-1;u++)t.quadraticCurveTo(n[u][0],h(n[u][1]),(n[u][0]+n[u+1][0])/2,h((n[u][1]+n[u+1][1])/2));t.lineTo(102,h(n[n.length-1][1])),t.lineTo(102,h(s)),t.closePath();for(let[u,f]of i)t.moveTo(u+f,h(s)),t.arc(u,h(s),f,0,Math.PI,!r),t.closePath()},"evenodd");c(!1),c(!0);let a=r=>{let h=Math.abs(r-50)/52;return et(70,104,h<.4?h*h*1.6:h*1.25-.256)},l=[];for(let r=-2;r<=102;r+=4)l.push([r,a(r)-4]);e.line(_,.9,1.3,l,!0);for(let r=2;r<=98;r+=8)e.line(_,.9,1.1,[[r,a(r)-4],[r,a(r)+.5]]);for(let[r,h]of i)t.strokeStyle=`rgba(${G},0.3)`,t.lineWidth=1,t.beginPath(),t.arc(r,s,h+2,Math.PI,0),t.stroke();e.shape(_,.95,()=>{t.moveTo(4,152),t.quadraticCurveTo(17,158,32,151),t.lineTo(30,155),t.quadraticCurveTo(17,161,6,155),t.closePath()}),e.shape(_,.8,()=>{t.moveTo(10,153.6),t.quadraticCurveTo(17,144.5,25,153.2),t.closePath()}),e.ripples(.26,146,170,8,36,96),e.title("\u62F1\u5BB8\u6865",88,12,8.5)},e=>{let{ctx:t,rng:o}=e;e.wash(_,.26,0,98,.06);let s=44,n=33,i=15.5,c=21,a=(y,d)=>d+2.9*(1-Math.abs(y-s)/i),l=n+2+(c-2)/2,r=(y,d,b,P)=>[[y,a(y,b)],[d,a(d,b)],[d,a(d,P)],[y,a(y,P)]],h=r(s-i,s,n+2,n+c),u=r(s,s+i,n+2,n+c),f=()=>{t.rect(s-9,n-1.6,18,3.6),t.moveTo(s+9,n-1.6),t.ellipse(s,n-1.6,9,2.4,0,0,Math.PI*2)},w=()=>t.rect(s-8.1,n+c+2,16.2,3);for(let y of[f,w])e.shape(dt,.9,y),e.shape(_,.4,y);e.poly(dt,.9,h),e.poly(dt,.9,u),e.poly(_,.4,h),e.poly(_,.62,u),e.line(G,.3,.9,[[s-i+2.6,a(s-i+2.6,n+2)+1.5],[s-i+2.6,a(s-i+2.6,n+c)-1.5]]),t.strokeStyle=`rgba(${_},0.8)`,t.lineWidth=1.1,t.lineJoin="round",t.beginPath(),[...h.slice(0,1),[s,a(s,n+2)],[s+i,a(s+i,n+2)],[s+i,a(s+i,n+c)],[s,a(s,n+c)],[s-i,a(s-i,n+c)]].forEach(([y,d],b)=>b?t.lineTo(y,d):t.moveTo(y,d)),t.closePath(),t.moveTo(s+9,n-1.6),t.ellipse(s,n-1.6,9,2.4,0,0,Math.PI*2),t.moveTo(s-9,n-1.6),t.lineTo(s-9,n+2),t.moveTo(s+9,n-1.6),t.lineTo(s+9,n+2),t.rect(s-8.1,n+c+2,16.2,3),t.stroke(),e.line(_,.7,.8,[[s,a(s,n+2)],[s,a(s,n+c)]]),e.line(_,1,1.5,[[s-i,a(s-i,l)],[s,a(s,l)],[s+i,a(s+i,l)]]),e.shape(_,1,()=>t.ellipse(s,n-1.6,5.4,1.4,0,0,Math.PI*2)),e.hill(_,.2,104,[[-2,82],[14,76],[30,80],[52,74],[72,79],[102,76]]),e.hill(_,.42,108,[[-2,92],[16,86],[34,90],[50,85],[66,89],[84,84],[102,88]]);let p=[[4,127],[16,111],[84,111],[96,127]];e.poly(_,1,p),e.poly(_,1,[[30,111.4],[34,106.6],[62,106.6],[66,111.4]]);for(let[y,d]of[[36,6.5],[40.5,4.5],[47,7],[55,3.5],[60,6],[20,4],[26,2.6],[76,4.4]]){let b=y>30&&y<66?106.8:111.2;e.line(_,1,1.5,[[y,b],[y,b-d]])}e.shape(_,.72,()=>{t.moveTo(-2,132),t.lineTo(-2,128.4),t.quadraticCurveTo(50,125.6,102,128.4),t.lineTo(102,132),t.closePath()}),e.poly(_,.26,[[4,133],[16,145],[84,145],[96,133]]),e.ripples(.3,136,148,6),e.line(G,.4,1,[[30,140],[44,140]]),e.line(G,.35,1,[[54,143],[64,143]]);let g=[[150,-8,108],[156,-14,114],[163,-20,120]];for(let[y,d,b]of g)e.line(_,.55,1.1,[[d,y+2],[50,y],[b,y+2]],!0);for(let y=0;y<3;y++){let d=152.6+y*6.4;for(let b=3+y%2*2.5;b<98;b+=5)e.line(dt,.42,.9,[[b,d+1],[b+.5,d-1.4]])}e.line(_,.5,.9,[[50,149.4],[44,172]]);for(let[y,d]of[[3,1],[97,-1]])for(let b=0;b<6;b++){let P=y+d*b*1.6,z=o.range(16,26),v=d*o.range(1,4);e.line(_,.85,.9,[[P,174],[P+v*.4,174-z*.6],[P+v,174-z]],!0),e.line(_,.85,1.8,[[P+v,174-z],[P+v*1.3,174-z-3.4]])}e.title("\u826F\u6E1A\u53E4\u57CE",88,12,8)},e=>{let{ctx:t,rng:o}=e;e.wash(_,.38,0,104),t.save(),t.beginPath(),t.arc(68,36,12.5,0,Math.PI*2),t.clip(),e.shape(G,1,()=>{t.rect(50,18,36,36),t.moveTo(73.5+11.5,33),t.arc(73.5,33,11.5,0,Math.PI*2)},"evenodd"),t.restore(),e.glow(G,.18,66,37,24),e.hill(_,.36,118,[[30,118],[44,112],[62,113],[80,110],[102,112]]);for(let s=124;s<148;s+=4){let n=et(10,3,(s-124)/24);e.line(G,.55,1.1,[[66-n/2,s],[66+n/2,s]])}e.ripples(.2,122,150,6,40,96),e.shape(_,.9,()=>{t.moveTo(-2,178),t.lineTo(-2,142),t.quadraticCurveTo(24,135,46,146),t.quadraticCurveTo(72,156,102,158),t.lineTo(102,178),t.closePath()});for(let s=0;s<14;s++){let n=o.range(2,60),i=n<24?140-(24-n)*.1:140+(n-24)*.3;e.line(_,.85,.8,[[n,i+1],[n+o.range(1,3),i-o.range(3,6)]])}e.glow(dt,.55,32,84,34),e.glow(_,.2,32,84,28),e.taper(_,1,7,3,[[14,146],[20,124],[18,104],[24,82],[28,64]]),e.taper(_,1,3.4,1.1,[[20,104],[38,76],[52,62]]),e.taper(_,1,3,1,[[24,84],[11,66],[4,56]]),e.taper(_,1,2,.8,[[28,66],[30,48]]);for(let s=0;s<30;s++){let n=et(2,58,s/29)+o.range(-2,2),i=48+Math.abs(n-30)*.45+o.range(0,8),c=o.range(48,84),a=o.range(10,20)*(c/64),l=[[n,i],[n+1,i+c*.45],[n+a*.55,i+c*.8],[n+a,i+c]];e.line(dt,.6,2.8,l,!0),e.line(_,.75,1.2,l,!0)}e.title("\u6653\u98CE\u6B8B\u6708",89,58,7.5)},e=>{let{ctx:t,rng:o}=e;e.hill(_,.22,106,[[-2,88],[12,80],[26,86],[40,92],[52,106]]),e.hill(_,.6,106,[[26,106],[42,96],[56,88],[68,85],[84,89],[102,96]]),e.poly(_,1,[[62.4,88],[69.6,88],[67.6,42],[64.4,42]]);for(let i=84;i>44;i-=5){let c=et(5,2.8,(88-i)/46);e.line(_,1,1.3,[[66-c,i],[66+c,i]])}e.line(_,1,1.3,[[66,43],[66,30]]),e.disc(_,1,66,36,1.4),e.ripples(.16,108,118,4),e.shape(_,.7,()=>{t.moveTo(-2,138),t.lineTo(-2,131),t.lineTo(40,130.6),t.quadraticCurveTo(50,121,60,130.6),t.lineTo(102,130.2),t.lineTo(102,138),t.closePath(),t.moveTo(55,138),t.arc(50,138,5,0,Math.PI,!0),t.closePath()},"evenodd"),e.wash(_,.18,139,150);let s=i=>{e.taper(_,.9,2,1,[[i,131],[i-.5,110]]);for(let c=0;c<8;c++){let a=i-7+c*2,l=[[a,105+Math.abs(a-i)*.45],[a+1.6,127-o.range(0,5)]];e.line(dt,.7,2,l),e.line(_,.45,.8,l)}},n=i=>{e.taper(_,.9,2,1,[[i,131],[i+.6,116],[i+3,110]]);for(let c=0;c<18;c++){let a=o.range(0,Math.PI*2),l=Math.sqrt(o.next())*6.5;e.disc(_t,.8,i+Math.cos(a)*l,111+Math.sin(a)*l*.75,2)}};[5,36,64,95].forEach(s),[20.5,79.5].forEach(n),e.ripples(.2,150,170,6),e.taper(_,1,3.6,1.2,[[-2,18],[12,26],[26,29],[40,40],[48,52]]),e.taper(_,1,1.8,.7,[[22,28],[28,16],[34,10]]),e.taper(_,1,1.5,.6,[[36,37],[46,33]]);for(let[i,c,a]of[[14,23,3.4],[27,18,3],[34,10,2.8],[30,33,3.4],[45,33,2.8],[42,44,3.2],[48,52,2.6],[7,27,2.8],[20,31,2.4]]){for(let l=0;l<5;l++){let r=l/5*Math.PI*2+i;e.disc(_t,.9,i+Math.cos(r)*a*.55,c+Math.sin(r)*a*.55,a*.55)}e.disc(_,.85,i,c,a*.22)}e.title("\u82CF\u5824\u6625\u6653",89,12,7.5)},e=>{let{ctx:t,rng:o}=e;e.wash(_,.46,0,92,.12),e.glow(_t,.22,66,86,34),e.glow(G,.16,26,32,16),e.disc(G,.85,26,32,7),e.hill(_,.24,92,[[-2,82],[14,78],[30,82],[46,86],[62,84],[102,86]]),e.hill(_,.5,94,[[40,94],[56,86],[70,80],[82,81],[94,85],[102,88]]);let s=75,n=81;e.poly(_,.42,[[s-2.2,n],[s+2.2,n],[s+1.1,n-10.5],[s-1.1,n-10.5]]);for(let a=0;a<6;a++){let l=n-1.3-a*1.7,r=et(3.2,1.9,a/5);e.line(_,.42,.6,[[s-r,l],[s+r,l]])}e.line(_,.42,.6,[[s,n-10.5],[s,n-13.5]]),e.rect(_,.5,0,93.6,100,1.2),e.ripples(.22,96,104,5);let i=a=>112-a*.1+Math.sin(a*.45)*.8+Math.sin(a*1.3+1)*.4,c=[];for(let a=0;a<26;a++){let l=o.range(-2,100),r=et(102,i(l)-4,Math.sqrt(o.next()));c.push([l,r,o.range(4,11)*(.5+(r-100)/20)])}e.shape(_,.55,()=>{t.moveTo(-2,100),t.lineTo(102,100);for(let a=102;a>=-2;a-=4)t.lineTo(a,i(a)-1);t.closePath()});for(let[a,l,r]of c)e.line(G,.55,.9,[[a,l],[a+r,l-r*.06]],!1);for(let a=0;a<14;a++){let l=o.range(0,96),r=et(104,i(l)-3,o.next());e.line(_,.7,1.1,[[l,r+.6],[l+o.range(3,7)/2,r-.4],[l+o.range(4,8),r+.4]],!0)}for(let a=0;a<10;a++){let l=2+a*1.3,r=l+1.3;e.shape(_,a<3?1:(1-(a-3)/7)**1.3,()=>{t.moveTo(-2,i(-2)+l);for(let h=-2;h<=102;h+=2)t.lineTo(h,i(h)+l+(a?Math.sin(h*.31+a)*.25*a:0));for(let h=102;h>=-2;h-=2)t.lineTo(h,i(h)+r+Math.sin(h*.31+a+1)*.25*(a+1));t.closePath()})}e.shape(G,1,()=>{t.moveTo(-2,i(-2)+2.6);for(let a=-2;a<=102;a+=2)t.lineTo(a,i(a)-1.4-Math.abs(Math.sin(a*.9))*1.4);for(let a=102;a>=-2;a-=2)t.lineTo(a,i(a)+2.6);t.closePath()});for(let a=0;a<70;a++){let l=o.range(-2,102),r=Math.pow(o.next(),1.6)*7;e.disc(G,o.range(.5,.95),l,i(l)-1.6-r,o.range(.4,1.1)*(1-r/10))}for(let a=0;a<16;a++){let l=o.range(0,100);e.line(G,.45,.8,[[l,i(l)+2.4],[l+o.range(-.6,.6),i(l)+o.range(4,7)]])}e.ripples(.2,124,150,8),e.line(G,.3,.8,[[18,132],[34,132]]),e.line(G,.25,.8,[[56,140],[70,140]]),e.shape(_,.9,()=>{t.moveTo(-2,178),t.lineTo(-2,150),t.lineTo(44,158),t.lineTo(102,170),t.lineTo(102,178),t.closePath()});for(let[a,l,r,h]of[[-2,156,40,163.4],[-2,162,36,168.6],[-2,168,30,173.4]])e.line(_,1,.6,[[a,l],[r,h]]);e.line(G,.3,.7,[[-2,150.6],[44,158.6],[102,170.6]]),e.title("\u94B1\u5858\u6F6E\u6D8C",88,12,8)}];var Bt={DISK:0,RIPPLE:3,STAR:4,SKYLANTERN:6,RISE:7,BAND:8},gt=Math.PI/180;function fi(e){let t=.012*Math.sin(e*2.3+.7)+.006*Math.sin(e*5.1),o=.015+.006*Math.sin(e*3.7+1.3),s=.55+.45*Math.sin(e*1.9+2.1);return{c:t,w:o,s}}var co=(e,t)=>{var o;return(o=performance.measure)==null?void 0:o.call(performance,"glt:"+e,{start:t,end:performance.now()})};function ys({seed:e=1229,density:t=1}={}){let o=new qt(e),s=[],n=[],i=[],c=(v,x,T,S,D,C,R,N=0,V=1,nt=0)=>{s.push(v,x,T),n.push(S,D,C,o.next()),i.push(R,N,V,nt)},a=Math.round(36e3*t);for(let v=0;v<a;v++){let x=.5+13.8*Math.pow(o.next(),2.05),T;o.chance(.66)?T=o.int(3)*(Math.PI*2/3)+Math.log(x/.5)*1.9+o.normal()*(.1+.014*x):o.chance(.35)?T=(o.int(3)+.5)*(Math.PI*2/3)+Math.log(x/.5)*1.9+o.normal()*.07:T=o.range(0,Math.PI*2);let S=o.normal()*(.02+.01*x),D=o.next(),C=D<.66?0:D<.82?1:D<.89?2:D<.96?4:3,R=Math.max(.2,1.22-.072*x),N=o.range(.2,.58)*R*(o.chance(.045)?2.6:1),V=o.chance(.08)?1:0;c(Math.cos(T)*x,S,Math.sin(T)*x,Bt.DISK,C,N,o.range(.028,.055),V,o.range(.5,1.5))}let l=Math.round(4200*t);for(let v=0;v<l;v++){let x=.42+Math.abs(o.normal())*1.25,T=o.range(0,Math.PI*2),S=Math.abs(o.normal())*.05*Math.exp(-x*.6);c(Math.cos(T)*x,S,Math.sin(T)*x,Bt.DISK,o.chance(.72)?0:o.chance(.5)?3:4,o.range(.22,.58),o.range(.026,.048),o.chance(.06)?1:0,o.range(.6,1.4))}let r=7,h=Math.round(640*t);for(let v=0;v<r;v++)for(let x=0;x<h;x++){let T=x/h*Math.PI*2+o.range(-.01,.01);s.push(T,v/r,o.normal()*.04),n.push(Bt.RIPPLE,o.chance(.75)?0:4,o.range(.45,.85),o.next()),i.push(o.range(.028,.042),0,1,0)}let u=Math.round(320*Math.max(.5,t));for(let v=0;v<u;v++){let x=.5+4.2*Math.pow(o.next(),1.6);c(o.range(0,Math.PI*2),o.next(),x,Bt.RISE,o.chance(.8)?0:3,o.range(.5,1),o.range(.035,.055),0,o.range(.12,.3))}let f=performance.now(),w=Math.max(.6,t),p=Math.round(6500*w),g=v=>{let x=o.range(0,Math.PI*2),T=Math.sqrt(1-v*v)*Math.cos(x),S=Math.sqrt(1-v*v)*Math.sin(x),D=o.range(95,120),C=Math.pow(o.next(),3.4),R=o.next(),N=R<.6?3:R<.82?0:4;c(T*D,v*D,S*D,Bt.STAR,N,.25+C*1.9,o.range(.35,.7)*(.8+C*.9),0,o.range(.4,1.8),.6)};for(let v=0;v<p;v++)g(o.range(-.2,1));co("sky-stars",f),f=performance.now();let y=Math.max(.5,t),d=Math.round(9e3*y),b=v=>Math.atan2(Math.sin(v),Math.cos(v)),P=(v,x,T)=>{let S=Array.from({length:Math.round(40*(T-x)/3.7)},()=>({u:o.range(x,T),v:o.normal()*.035,s:o.range(.012,.035)})),D=0;for(let C=0;D<v&&C<v*4;C++){let R,N;if(o.chance(.35)){let m=S[o.int(S.length)];R=m.u+o.normal()*m.s*1.6,N=m.v+o.normal()*m.s}else R=o.range(x,T),N=o.normal()*(o.chance(.7)?.045:.1);R=b(R);let V=fi(R),nt=Math.exp(-(((N-V.c)/V.w)**2))*(1-ut(1.2,1.9,Math.abs(R)));if(o.next()<.85*V.s*nt)continue;let J=.5+.5*Math.cos(R);if(o.next()>.55+.45*J)continue;let St=Math.cos(N),bt=Math.pow(o.next(),4)*(.7+.3*J),Rt=o.next(),lt=Rt<.55?3:Rt<.8?4:0,it=o.range(100,115);c(St*Math.cos(R),St*Math.sin(R),Math.sin(N),Bt.BAND,lt,.22+bt*1.2,o.range(.16,.3)*(.8+bt),it,o.range(.4,1.8),.7),D++}};P(d,1.3,5),co("milky-way",f),f=performance.now(),o=new qt(e+7);let z=Math.round(6500*w*(.8/1.2));for(let v=0;v<z;v++)g(o.range(-1,-.2));P(Math.round(d*(2.58/3.7)),5,Math.PI*2+1.3);for(let v of xs){let x=Tt(v.ra*15,v.dec),T=ho(uo(x,[0,1,0])),S=uo(x,T),D=Math.round(v.n*w);for(let C=0;C<D;C++){let R=Math.abs(o.normal())*v.r*(o.chance(.3)?.45:1),N=o.range(0,Math.PI*2),V=Math.cos(N)*R*v.e,nt=Math.sin(N)*R,J=ho([x[0]+T[0]*V+S[0]*nt,x[1]+T[1]*V+S[1]*nt,x[2]+T[2]*V+S[2]*nt]),St=o.range(100,118),bt=Math.pow(o.next(),4);c(J[0]*St,J[1]*St,J[2]*St,Bt.STAR,o.chance(.6)?3:4,.2+bt*.9,o.range(.22,.4)*(.8+bt),0,o.range(.4,1.8),.75)}}return co("south-sky",f),{main:{pos:new Float32Array(s),a:new Float32Array(n),b:new Float32Array(i)}}}var Ot={lat:32,lon:118.8,utc:Date.UTC(2027,1,5,13,0),facing:180,eggs:!0},_s={landscape:155,portrait:157},xs=[{ra:5.39,dec:-69.75,r:.075,e:1.35,n:900},{ra:.877,dec:-72.83,r:.04,e:1.5,n:380}];function fo(){return xs.map(e=>Tt(e.ra*15,e.dec))}var pi=.35,ho=e=>{let t=Math.hypot(e[0],e[1],e[2]);return[e[0]/t,e[1]/t,e[2]/t]},uo=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]];function mi(){return((280.46061837+360.98564736629*(Ot.utc/864e5+24405875e-1-2451545)+Ot.lon)%360+360)%360}function di(e,t){let o=(mi()-e)*gt,s=t*gt,n=Ot.lat*gt,i=Math.asin(Math.sin(n)*Math.sin(s)+Math.cos(n)*Math.cos(s)*Math.cos(o)),c=Math.atan2(-Math.cos(s)*Math.sin(o),Math.sin(s)*Math.cos(n)-Math.cos(s)*Math.sin(n)*Math.cos(o));return{alt:i,az:c}}function gi(e,t){let o=t+Math.PI-pi-Ot.facing*gt;return[-Math.sin(o)*Math.cos(e),Math.sin(e),Math.cos(o)*Math.cos(e)]}function Tt(e,t){let{alt:o,az:s}=di(e,t);return gi(o,s)}function Le(e,t){let o=192.85948*gt,s=27.12825*gt,n=122.93192*gt,i=e*gt,c=t*gt,a=Math.asin(Math.sin(s)*Math.sin(c)+Math.cos(s)*Math.cos(c)*Math.cos(n-i)),l=Math.cos(c)*Math.sin(n-i),r=Math.cos(s)*Math.sin(c)-Math.sin(s)*Math.cos(c)*Math.cos(n-i);return[((o+Math.atan2(l,r))/gt+360)%360,a/gt]}function Es(){let e=Tt(...Le(0,0)),t=ho(Tt(...Le(0,90))),o=uo(t,e);return[e,o,t]}var ws=[1.95,1.98,2.1],vi=[[11.062,61.751,1.8,[2.2,1.9,1.5]],[11.031,56.382,2.35],[11.897,53.695,2.4],[12.257,57.033,3.3],[12.9,55.96,1.75],[13.399,54.925,2.2],[13.792,49.313,1.85],[13.42,54.988,4],[5.919,7.407,.45,[2.45,1.45,.85]],[5.242,-8.202,.13,[1.7,1.9,2.5]],[5.419,6.35,1.64,[1.8,1.95,2.4]],[5.796,-9.67,2.06,[1.8,1.95,2.4]],[5.679,-1.943,1.75,[1.8,1.95,2.4]],[5.604,-1.202,1.7,[1.8,1.95,2.4]],[5.533,-.299,2.2,[1.8,1.95,2.4]],[6.752,-16.716,-1.46,[1.55,1.85,2.6]],[6.399,-52.696,.4,[2.4,1.85,1.3]],[7.655,5.225,.34,[2.15,2.05,1.85]],[4.599,16.509,.86,[2.45,1.6,1]],[5.278,45.998,.08,[2.3,2.1,1.6]],[7.577,31.888,1.58],[7.755,28.026,1.14,[2.3,1.95,1.45]],[12.443,-63.099,.76,[1.7,1.9,2.5]],[12.795,-59.689,1.25,[1.7,1.9,2.5]],[12.519,-57.113,1.64,[2.45,1.5,.95]],[12.252,-58.749,2.79],[12.356,-60.401,3.59,[2.3,1.9,1.4]],[14.66,-60.834,-.27,[2.3,2.05,1.6]],[14.064,-60.373,.61,[1.7,1.9,2.5]],[1.629,-57.237,.46,[1.7,1.9,2.5]],[22.961,-29.622,1.16],[16.49,-26.432,.96,[2.45,1.45,.85]],[17.56,-37.104,1.62,[1.75,1.95,2.45]],[20.427,-56.735,1.94,[1.75,1.95,2.45]],[22.137,-46.961,1.74,[1.75,1.95,2.45]],[9.22,-69.717,1.68],[16.811,-69.028,1.91,[2.4,1.7,1.1]],[8.375,-59.51,1.86,[2.3,1.8,1.3]],[5.585,9.934,3.4],[6.378,-17.956,1.98,[1.75,1.95,2.45]],[7.14,-26.393,1.84,[2.3,2.1,1.85]],[6.977,-28.972,1.5,[1.75,1.95,2.45]],[7.401,-29.303,2.45,[1.75,1.95,2.45]],[7.05,-23.834,3,[2.3,2,1.6]],[7.453,8.289,2.9,[1.75,1.95,2.45]],[4.477,19.18,3.53,[2.4,1.85,1.3]],[4.382,17.543,3.76,[2.4,1.85,1.3]],[4.33,15.628,3.65,[2.4,1.85,1.3]],[5.438,28.607,1.65,[1.75,1.95,2.45]],[5.627,21.143,3,[1.75,1.95,2.45]],[6.732,25.131,3,[2.4,1.85,1.3]],[6.383,22.514,2.88,[2.4,1.6,1]],[7.335,21.982,3.53],[7.068,20.57,3.9,[2.3,2.1,1.7]],[6.629,16.399,1.93],[5.992,44.948,1.9],[5.995,37.213,2.62],[4.95,33.166,2.69,[2.4,1.7,1.1]],[13.665,-53.466,2.3,[1.75,1.95,2.45]],[12.692,-48.96,2.17],[14.111,-36.37,2.06,[2.4,1.85,1.3]],[13.926,-47.288,3.4,[1.75,1.95,2.45]],[3.791,24.105,2.87,[1.75,1.95,2.5]],[3.819,24.053,3.62,[1.75,1.95,2.5]],[3.748,24.113,3.7,[1.75,1.95,2.5]],[3.763,24.368,3.87,[1.75,1.95,2.5]],[3.772,23.948,4.18,[1.75,1.95,2.5]],[3.754,24.467,4.3,[1.75,1.95,2.5]],[16.091,-19.806,2.6,[1.75,1.95,2.45]],[16.006,-22.622,2.3,[1.75,1.95,2.45]],[15.981,-26.114,2.9,[1.75,1.95,2.45]],[15.949,-29.214,3.9],[16.353,-25.593,2.9,[1.75,1.95,2.45]],[16.598,-28.216,2.8,[1.75,1.95,2.45]],[16.836,-34.293,2.3,[2.4,1.75,1.15]],[16.865,-38.047,3,[1.75,1.95,2.45]],[16.91,-42.362,3.6,[2.4,1.75,1.15]],[17.203,-43.239,3.3],[17.622,-42.998,1.86,[2.3,2.1,1.7]],[17.793,-40.127,3,[2.3,2.1,1.7]],[17.708,-39.03,2.4,[1.75,1.95,2.45]],[17.513,-37.296,2.7,[1.75,1.95,2.45]],[14.261,19.18,-.05,[2.45,1.75,1.15]],[13.42,-11.161,.97,[1.7,1.9,2.5]],[20.69,45.28,1.25],[7.186,30.245,4.41,[2.4,1.65,1.05]],[6.248,22.507,3.31,[2.4,1.65,1.05]],[7.599,26.896,4.06,[2.4,1.65,1.05]],[8.778,28.76,4.03,[2.4,1.85,1.3]],[8.721,21.468,4.66],[8.745,18.154,3.94,[2.4,1.85,1.3]],[8.975,11.858,4.26],[8.275,9.185,3.53,[2.4,1.65,1.05]],[9.764,23.774,2.97,[2.4,1.85,1.3]],[9.879,26.007,3.88,[2.4,1.85,1.3]],[10.278,23.417,3.43],[10.333,19.841,2.01,[2.4,1.85,1.3]],[10.122,16.763,3.48,[1.75,1.95,2.45]],[10.14,11.967,1.36,[1.75,1.95,2.45]],[11.237,15.43,3.33],[11.818,14.572,2.14],[11.235,20.524,2.56],[11.845,1.765,3.59,[2.3,2.1,1.7]],[12.332,-.667,3.89],[12.694,-1.449,2.74],[12.927,3.397,3.39,[2.4,1.65,1.05]],[13.036,10.959,2.85,[2.4,1.85,1.3]],[13.166,-5.539,4.38],[13.578,-.596,3.38],[14.848,-16.042,2.75],[15.283,-9.383,2.61,[1.75,1.95,2.45]],[15.592,-14.79,3.91,[2.4,1.85,1.3]],[15.068,-25.282,3.25,[2.4,1.65,1.05]],[18.097,-30.424,2.98,[2.4,1.85,1.3]],[18.403,-34.385,1.79,[1.75,1.95,2.45]],[18.35,-29.828,2.72,[2.4,1.65,1.05]],[18.466,-25.422,2.82,[2.4,1.85,1.3]],[18.761,-26.991,3.17,[1.75,1.95,2.45]],[18.921,-26.297,2.05,[1.75,1.95,2.45]],[19.116,-27.67,3.32,[2.4,1.85,1.3]],[19.044,-29.88,2.6],[20.301,-12.545,3.58,[2.4,1.85,1.3]],[20.35,-14.781,3.05,[2.3,2.1,1.7]],[20.768,-25.271,4.13,[2.3,2.1,1.7]],[20.864,-26.919,4.12,[2.4,1.65,1.05]],[21.444,-22.411,3.77,[2.4,1.85,1.3]],[21.784,-16.127,2.85],[21.668,-16.662,3.69],[21.371,-16.834,4.28,[2.4,1.85,1.3]],[21.099,-17.233,4.08],[20.795,-9.496,3.78],[21.526,-5.571,2.9,[2.4,1.85,1.3]],[22.096,-.32,2.95,[2.4,1.85,1.3]],[22.361,-1.387,3.86,[1.75,1.95,2.45]],[22.481,-.02,3.65,[2.3,2.1,1.7]],[22.589,-.117,4.04,[1.75,1.95,2.45]],[22.281,-7.783,4.17,[2.4,1.85,1.3]],[22.877,-7.58,3.73,[2.4,1.65,1.05]],[22.911,-15.821,3.27],[23.286,3.282,3.7,[2.4,1.85,1.3]],[23.466,6.379,4.27,[2.4,1.85,1.3]],[23.666,5.626,4.13,[2.3,2.1,1.7]],[23.701,1.78,4.49],[23.449,1.256,4.95],[23.989,6.863,4.03,[2.3,2.1,1.7]],[.811,7.585,4.44,[2.4,1.65,1.05]],[1.049,7.89,4.27,[2.4,1.85,1.3]],[1.691,5.488,4.45,[2.4,1.65,1.05]],[2.034,2.764,3.82],[1.757,9.158,4.26,[2.4,1.85,1.3]],[1.525,15.346,3.62,[2.4,1.85,1.3]],[1.229,24.584,4.67,[2.4,1.85,1.3]],[1.194,30.09,4.51,[2.4,1.85,1.3]],[1.892,19.294,3.88,[1.75,1.95,2.45]],[1.911,20.808,2.64],[2.12,23.462,2.01,[2.4,1.85,1.3]],[2.833,27.261,3.61,[1.75,1.95,2.45]],[.153,59.15,2.28],[.675,56.537,2.24,[2.4,1.85,1.3]],[.945,60.717,2.15,[1.75,1.95,2.45]],[1.43,60.235,2.66],[1.907,63.67,3.35,[1.75,1.95,2.45]],[2.845,55.895,3.77,[2.4,1.65,1.05]],[3.08,53.506,2.91,[2.3,2.1,1.7]],[3.405,49.861,1.79,[2.3,2.1,1.7]],[3.715,47.788,3.01,[1.75,1.95,2.45]],[3.964,40.01,2.9,[1.75,1.95,2.45]],[3.902,31.884,2.84],[3.136,40.956,2.09],[2.53,89.264,1.97,[2.3,2.1,1.7]],[17.537,86.587,4.35],[16.766,82.037,4.21,[2.4,1.85,1.3]],[15.734,77.794,4.29],[16.292,75.755,4.95],[15.345,71.834,3],[14.845,74.156,2.07,[2.4,1.65,1.05]],[23.079,15.205,2.49],[23.063,28.083,2.44,[2.4,1.65,1.05]],[.14,29.09,2.07,[1.75,1.95,2.45]],[.221,15.184,2.83,[1.75,1.95,2.45]],[22.691,10.831,3.41,[1.75,1.95,2.45]],[22.17,6.198,3.52],[21.736,9.875,2.38,[2.4,1.65,1.05]],[.655,30.861,3.27,[2.4,1.65,1.05]],[1.162,35.621,2.07,[2.4,1.65,1.05]],[2.065,42.33,2.1,[2.4,1.65,1.05]],[20.37,40.257,2.23,[2.3,2.1,1.7]],[19.938,35.083,3.89,[2.4,1.85,1.3]],[19.512,27.96,3.05,[2.4,1.85,1.3]],[19.75,45.131,2.86],[20.77,33.97,2.48,[2.4,1.85,1.3]],[19.09,13.864,2.99],[19.425,3.115,3.36],[19.104,-4.883,3.43,[1.75,1.95,2.45]],[14.75,27.074,2.35,[2.4,1.85,1.3]],[15.258,33.315,3.46,[2.4,1.85,1.3]],[15.032,40.391,3.49,[2.4,1.85,1.3]],[14.535,38.308,3.04],[14.53,30.371,3.57,[2.4,1.65,1.05]],[9.46,-8.659,1.99,[2.4,1.65,1.05]],[.726,-17.987,2.04,[2.4,1.85,1.3]],[17.943,51.489,2.24,[2.4,1.65,1.05]],[12.934,38.318,2.89,[1.75,1.95,2.45]],[15.578,26.715,2.22],[12.263,-17.542,2.58,[1.75,1.95,2.45]],[8.159,-47.337,1.75,[1.75,1.95,2.45]],[14.215,-10.274,4.18,[2.4,1.65,1.05]],[8.923,5.946,3.11,[2.4,1.85,1.3]],[9.858,-14.847,4.11,[2.4,1.85,1.3]],[10.996,-18.299,4.08,[2.4,1.85,1.3]],[5.588,-5.39,3.4,[2.3,1.7,1.9]],[.712,41.269,3.6,[2,1.95,1.9]],[8.673,19.67,3.9]],wi=[[18.616,38.784,.03,[1.7,1.9,2.5]],[18.746,37.605,4.3],[18.908,36.899,4.3],[18.982,32.69,3.25],[18.835,33.363,3.5],[19.846,8.868,.77,[2.1,2.05,2]],[19.771,10.613,2.7],[19.922,6.407,3.7]],yi=.6;function Ts(){let e=vi.map(([n,i,c,a])=>({d:Tt(n*15,i),m:c,c:a||ws}));wi.forEach(([n,i,c,a],l)=>{let r=Ot.eggs&&(l===0||l===5)?yi:0;e.push({d:Tt(n*15,i),m:c-r,c:a||ws})});let t=new Float32Array(e.length*3),o=new Float32Array(e.length),s=new Float32Array(e.length*3);return e.forEach((n,i)=>{t.set(n.d,i*3),o[i]=n.m,s.set(n.c,i*3)}),{d:t,m:o,c:s,count:e.length}}var he=4,ks=92,_i=".title-block, .poem, .letter, .top-right",xi=`
// Dim what lies behind the crown: how close the camera ray to P passes to the crown's centre,
// in crown radii (the crown is a cloud of lights, so it never hides completely).
float crownVis(vec3 P) {
  vec3 rad = vec3(${H.rx.toFixed(2)}, ${H.ry.toFixed(2)}, ${H.rx.toFixed(2)});
  vec3 o = (cameraPosition - vec3(0.0, ${H.cy.toFixed(2)}, 0.0)) / rad;
  vec3 d = (P - cameraPosition) / rad;
  float t = clamp(-dot(o, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
  return smoothstep(0.85, 1.1, length(o + d * t));
}
`,Ei=`
#define SLOTS ${he}
uniform float u_time;
uniform float u_fade;
uniform float u_dpr;
uniform vec2 u_res;
uniform float u_skyRot;
uniform vec3 u_pal[6];
uniform vec4 u_mA[SLOTS]; // start xyz (sky frame, from the camera), birth time
uniform vec4 u_mB[SLOTS]; // velocity xyz, life
uniform vec4 u_mC[SLOTS]; // train time, gain, head half width (css px), -

varying vec2 vQ;    // px from the head
varying vec2 vSeg;  // px from the head to the end of the train
varying vec4 vT;    // age, time the head reached, time the end of the train was laid, train time
varying vec4 vL;    // life, half width px, head radius px, gain
varying vec3 vHW;   // world head / train end, for the crown test
varying vec3 vTW;
varying vec3 vHead;
varying vec3 vTail;
varying float vSky;

vec3 toWorld(vec3 q) {
  float c = cos(u_skyRot);
  float s = sin(u_skyRot);
  return cameraPosition + vec3(c * q.x - s * q.z, q.y, s * q.x + c * q.z);
}

#define HIDE { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

void main() {
  int i = int(position.z + 0.5);
  vec4 A = u_mA[i];
  vec4 B = u_mB[i];
  vec4 C = u_mC[i];
  float age = u_time - A.w;
  float life = B.w;
  float tau = C.x;
  if (age < 0.0 || age > life + tau) HIDE
  float th = min(age, life);
  float tt = clamp(age - tau, 0.0, life);
  vec3 H = toWorld(A.xyz + B.xyz * th);
  vec3 T = toWorld(A.xyz + B.xyz * tt);
  mat4 mvp = projectionMatrix * modelViewMatrix;
  vec4 cH = mvp * vec4(H, 1.0);
  vec4 cT = mvp * vec4(T, 1.0);
  if (cH.w < 0.5 || cT.w < 0.5) HIDE
  vec2 hres = 0.5 * u_res;
  vec2 sH = cH.xy / cH.w * hres;
  vec2 sT = cT.xy / cT.w * hres;
  vec2 d = sH - sT;
  float len = length(d);
  vec2 dir;
  if (len > 0.5) {
    dir = d / len;
  } else {
    vec4 cN = mvp * vec4(toWorld(A.xyz + B.xyz * (th + 0.05)), 1.0);
    vec2 m = cN.xy / cN.w * hres - sH;
    dir = m / max(length(m), 1e-4);
  }
  vec2 nrm = vec2(-dir.y, dir.x);
  float w = C.z * u_dpr;
  float rh = 1.3 * w + 0.35 * u_dpr;
  float halo = 8.0 * u_dpr;
  vec2 a = sT - dir * 2.0;
  vec2 b = sH + dir * halo;
  vec2 s = mix(a, b, position.x) + nrm * position.y * halo;
  gl_Position = vec4(s / hres * cH.w, cH.z, cH.w);
  vQ = s - sH;
  vSeg = sT - sH;
  vT = vec4(age, th, tt, tau);
  vL = vec4(life, w, rh, C.y * u_fade);
  vHW = H;
  vTW = T;
  // only well above the horizon (the tree's trunk and the floor lie below it)
  float elev = min(normalize(H - cameraPosition).y, normalize(T - cameraPosition).y);
  vSky = smoothstep(0.02, 0.045, elev);
  // warm white with a hint of the theme's glint colour
  vec3 warm = vec3(2.25, 2.0, 1.66);
  vHead = mix(warm, u_pal[4], 0.2);
  vTail = mix(warm, u_pal[4], 0.42) * 0.85;
}
`,Ti=`
uniform float u_dpr;
varying vec2 vQ;
varying vec2 vSeg;
varying vec4 vT;
varying vec4 vL;
varying vec3 vHW;
varying vec3 vTW;
varying vec3 vHead;
varying vec3 vTail;
varying float vSky;
${xi}
// Brightness over the flight: quick to light, a slight swell, gone at the end.
float env(float t, float life) {
  float x = clamp(t / life, 0.0, 1.0);
  return smoothstep(0.0, 0.15, x) * (1.0 - smoothstep(0.65, 1.0, x)) * (0.7 + 0.5 * smoothstep(0.15, 0.6, x));
}
void main() {
  vec2 d = vSeg;
  float L2 = dot(d, d);
  float h = L2 > 0.25 ? clamp(dot(vQ, d) / L2, 0.0, 1.0) : 0.0;
  float dist = length(vQ - d * h);
  float age = vT.x;
  // each bit of the train glows as bright as the head was when it passed, then fades
  float te = mix(vT.y, vT.z, h);
  float fresh = clamp(1.0 - (age - te) / max(vT.w, 1e-3), 0.0, 1.0);
  float train = env(te, vL.x) * pow(fresh, 1.6);
  float w = vL.y * (0.3 + 0.7 * fresh);
  float wd = max(w, 0.6);
  float core = clamp(wd + 0.5 - dist, 0.0, 1.0) * (w / wd);
  float gs = 1.7 * u_dpr;
  float glow = exp(-dist * dist / (2.0 * gs * gs)) * 0.16;
  vec3 col = vTail * train * (core + glow);
  if (age < vL.x) {
    float e = env(age, vL.x);
    float r = length(vQ);
    float hs = 2.6 * u_dpr;
    float hc = clamp(vL.z + 0.5 - r, 0.0, 1.0);
    col += vHead * e * (hc * 1.5 + exp(-r * r / (2.0 * hs * hs)) * 0.28);
  }
  col *= crownVis(mix(vHW, vTW, h)) * vL.w * vSky;
  if (col.r + col.g + col.b < 1e-4) discard;
  gl_FragColor = vec4(col, 1.0);
}
`;function ki(e,t){let o=e.x/H.rx,s=(e.y-H.cy)/H.ry,n=e.z/H.rx,i=(t.x-e.x)/H.rx,c=(t.y-e.y)/H.ry,a=(t.z-e.z)/H.rx,l=W(-(o*i+s*c+n*a)/(i*i+c*c+a*a),0,1);return Math.hypot(o+i*l,s+c*l,n+a*l)}var Pe=class{constructor(t,{force:o=null}={}){let s=a=>Array.from({length:he},()=>new Te(0,0,0,a));this.uniforms={u_time:t.u_time,u_fade:t.u_fade,u_dpr:t.u_dpr,u_res:t.u_res,u_skyRot:t.u_skyRot,u_pal:t.u_pal,u_mA:{value:s(-1e6)},u_mB:{value:s(1)},u_mC:{value:s(0)}};let n=[],i=[];for(let a=0;a<he;a++)n.push(0,-1,a,1,-1,a,1,1,a,0,1,a),i.push(a*4,a*4+1,a*4+2,a*4,a*4+2,a*4+3);let c=new rt;c.setAttribute("position",new Et(n,3)),c.setIndex(i),c.setDrawRange(0,0),this.geometry=c,this.material=new ht({uniforms:this.uniforms,vertexShader:Ei,fragmentShader:Ti,blending:zt,transparent:!0,depthTest:!0,depthWrite:!1,side:Wo}),this.object=new Ut(c,this.material),this.object.frustumCulled=!1,this.ends=new Array(he).fill(-1/0),this.next=null,this.queue=[],this.force=o,this.rand=Math.random,this.stillRand=is(20260217),this._p=new k}update(t,o,{live:s=!0,quiet:n=!1,frozen:i=!1}={}){if(!s)this.next=null,this.queue.length=0;else{if(this.next===null&&(this.next=t+1.5+this.rand()*3),!n&&!document.hidden){for(;this.queue.length&&this.queue[0].at<=t;)this._spawn(t,o,this.rand,this.queue.shift().like);if(t>=this.next){let c=this._spawn(t,o,this.rand);c&&this.rand()<.2&&this.queue.push({at:t+.18+this.rand()*.5,like:c}),this.next=t+(c?Math.min(16,2.5-Math.log(1-this.rand())*3.5):1)}}else t>=this.next&&(this.next=t+1.5);this.force!==null&&!this._busy(t)&&this._spawn(t,o,i?this.stillRand:this.rand,null,i?this.force:0)}this.geometry.setDrawRange(0,this._busy(t)?he*6:0)}get active(){return this.geometry.drawRange.count>0}_busy(t){return this.ends.some(o=>o>t)}_spawn(t,o,s,n=null,i=0){let c=this.ends.findIndex(g=>g<=t);if(c<0)return null;let a=this._plan(o,s,n)||(this.force!==null&&!n?this._plan(o,s,null,!1):null);if(!a)return null;let l=-this.uniforms.u_skyRot.value,r=Math.cos(l),h=Math.sin(l),u=o.position;for(let g of[a.p0,a.p1]){g.sub(u);let y=r*g.x-h*g.z;g.z=h*g.x+r*g.z,g.x=y}let f=t-i*a.life,w=a.life*a.tail/a.travel,p=this.uniforms;return p.u_mA.value[c].set(a.p0.x,a.p0.y,a.p0.z,f),p.u_mB.value[c].set((a.p1.x-a.p0.x)/a.life,(a.p1.y-a.p0.y)/a.life,(a.p1.z-a.p0.z)/a.life,a.life),p.u_mC.value[c].set(w,a.gain,a.width,0),this.ends[c]=f+a.life+w,a}_plan(t,o,s,n=!0){let i=n?this._textBoxes():[],c=typeof window>"u"?1:window.innerWidth,a=typeof window>"u"?1:window.innerHeight,l=Math.min(c,a),r=2*l/c,h=2*l/a,u=o(),f=u<.14?"long":u<.3?"short":"medium";for(let w=0;w<90;w++){let p=f==="long"&&w>=50?"medium":f,g,y,d,b,P,z;if(s){d=s.ang+(o()-.5)*.1;let C=(.05+o()*.08)*(o()<.5?-1:1),R=(o()-.3)*.12;g=s.x0+(-Math.sin(d)*C+Math.cos(d)*R)*r,y=s.y0+(Math.cos(d)*C+Math.sin(d)*R)*h,b=s.travel*(.75+o()*.3),P=s.tail*(.8+o()*.3),z=s.life*(.7+o()*.35)}else if(p==="long"){let C=o()<.5;g=(C?-1:1)*(.78+o()*.16),y=.6+o()*.34;let R=(5+20*o())*Math.PI/180;d=C?-R:Math.PI+R;let N=Math.min((.94+Math.abs(g))/(Math.cos(R)*r),(y-.14)/(Math.sin(R)*h));if(b=Math.min(1.6,N*(.82+o()*.16)),b<.85)continue;P=b*(.4+o()*.2),z=1.5+o()*.7}else{let C=o()<.7;g=(o()*2-1)*.88,y=C?.68+o()*.27:.25+o()*.6;let R=g<-.25?!0:g>.25?!1:o()<.5,N=(C?6+18*o():18+30*o())*Math.PI/180;d=R?-N:Math.PI+N;let V=p==="short";b=V?.2+o()*.12:.35+o()*.3,P=b*(.38+o()*.17),z=V?.5+o()*.3:.7+o()*.5+b*.4}let v=g+Math.cos(d)*b*r,x=y+Math.sin(d)*b*h;if(!this._clear(t,g,y,v,x,i))continue;let T=this._sky(t,g,y,new k),S=this._sky(t,v,x,new k),D=p==="long"?1.2+o()*.2:o()<.12?1.35:.75+o()*.35;return{x0:g,y0:y,ang:d,travel:b,tail:P,life:z,p0:T,p1:S,gain:D,width:(p==="long"?.72:.62)+o()*.2,size:p}}return null}_sky(t,o,s,n){return n.set(o,s,.5).unproject(t).sub(t.position).normalize(),n.multiplyScalar(ks).add(t.position)}_clear(t,o,s,n,i,c){let a=0;for(let l=0;l<=6;l++){let r=l/6,h=o+(n-o)*r,u=s+(i-s)*r;if(Math.abs(h)>.96||u>.96||u<.12)return!1;for(let w of c)if(h>w[0]&&h<w[2]&&u>w[1]&&u<w[3])return!1;let f=this._sky(t,h,u,this._p);if(f.y<t.position.y+ks*.045)return!1;ki(t.position,f)<1.12&&a++}return a===0}_textBoxes(){let t=[];if(typeof document>"u")return t;let o=window.innerWidth,s=window.innerHeight,n=12;for(let i of document.querySelectorAll(_i)){let c=i.getBoundingClientRect();c.width<4||c.height<4||t.push([(c.left-n)/o*2-1,1-(c.bottom+n)/s*2,(c.right+n)/o*2-1,1-(c.top-n)/s*2])}return t}};var He=140,mo=[["\u5929\u72FC\u661F",6.752,-16.716],["\u53C2\u5BBF\u56DB",5.919,7.407],["\u53C2\u5BBF\u4E03",5.242,-8.202],["\u5357\u6CB3\u4E09",7.655,5.225],["\u6BD5\u5BBF\u4E94",4.599,16.509],["\u4E94\u8F66\u4E8C",5.278,45.998],["\u5317\u6CB3\u4E8C",7.577,31.888],["\u5317\u6CB3\u4E09",7.755,28.026],["\u8001\u4EBA\u661F\uFF08\u5BFF\u661F\uFF09",6.399,-52.696],["\u7EC7\u5973\u661F",18.616,38.784],["\u725B\u90CE\u661F",19.846,8.868],["\u5357\u95E8\u4E8C\uFF08\u534A\u4EBA\u9A6C\u5EA7 \u03B1\uFF09",14.66,-60.834],["\u5317\u6781\u661F",2.53,89.264],["\u5927\u89D2\u661F",14.261,19.182],["\u89D2\u5BBF\u4E00",13.42,-11.161],["\u5FC3\u5BBF\u4E8C\uFF08\u5927\u706B\uFF09",16.49,-26.432],["\u8F69\u8F95\u5341\u56DB",10.14,11.967],["\u4E94\u5E1D\u5EA7\u4E00",11.818,14.572],["\u5317\u843D\u5E08\u95E8",22.961,-29.622],["\u5929\u6D25\u56DB",20.691,45.28],["\u5341\u5B57\u67B6\u4E8C",12.443,-63.099],["\u661F\u5BBF\u4E00",9.46,-8.659],["\u5927\u9675\u4E94",3.136,40.956],["\u5E1D\u661F",14.845,74.156],["\u5929\u67A2",11.062,61.751],["\u5929\u7487",11.031,56.382],["\u5929\u7391",11.897,53.695],["\u5929\u6743",12.257,57.033],["\u7389\u8861",12.9,55.96],["\u5F00\u9633",13.399,54.925],["\u6447\u5149",13.792,49.313],["\u8D2F\u7D22\u56DB",15.578,26.715],["\u5C3E\u5BBF\u516B",17.56,-37.104],["\u6597\u5BBF\u56DB",18.921,-26.297],["\u53C2\u5BBF\u4E09\u661F\uFF08\u798F\u7984\u5BFF\uFF09",5.533,-.299],["\u6C34\u59D4\u4E00",1.629,-57.237,1],["\u9A6C\u8179\u4E00",14.064,-60.373,1],["\u5341\u5B57\u67B6\u4E09",12.795,-59.689,1],["\u53C2\u5BBF\u4E94",5.419,6.35,1],["\u53C2\u5BBF\u516D",5.796,-9.67,1],["\u4E94\u8F66\u4E94",5.438,28.608,1],["\u4E94\u8F66\u4E09",5.992,44.947,1],["\u4E95\u5BBF\u4E09",6.629,16.399,1],["\u519B\u5E02\u4E00",6.378,-17.956,1],["\u5F27\u77E2\u4E03",6.977,-28.972,1],["\u5A04\u5BBF\u4E09",2.12,23.462,1],["\u571F\u53F8\u7A7A",.726,-17.987,1],["\u58C1\u5BBF\u4E8C",.14,29.09,1],["\u594E\u5BBF\u4E5D",1.162,35.621,1],["\u5929\u5927\u5C06\u519B\u4E00",2.065,42.33,1],["\u5BA4\u5BBF\u4E00",23.079,15.205,1],["\u5BA4\u5BBF\u4E8C",23.063,28.083,1],["\u5371\u5BBF\u4E09",21.736,9.875,1],["\u5929\u8239\u4E09",3.405,49.861,1],["\u738B\u826F\u4E00",.153,59.15,1],["\u738B\u826F\u56DB",.675,56.537,1],["\u5929\u68D3\u56DB",17.943,51.489,1],["\u8F87\u9053\u589E\u4E03",19.512,27.96,1],["\u5E38\u9648\u4E00",12.934,38.318,1],["\u6897\u6CB3\u4E00",14.75,27.074,1],["\u6C10\u5BBF\u56DB",15.283,-9.383,1],["\u6C10\u5BBF\u4E00",14.848,-16.042,1],["\u623F\u5BBF\u56DB",16.091,-19.805,1],["\u7B95\u5BBF\u4E09",18.403,-34.385,1],["\u5792\u58C1\u9635\u56DB",21.784,-16.127,1],["\u865A\u5BBF\u4E00",21.526,-5.571,1],["\u5371\u5BBF\u4E00",22.096,-.32,1],["\u8F78\u5BBF\u4E00",12.263,-17.542,1],["\u5929\u793E\u4E00",8.159,-47.337,1],["\u5357\u8239\u4E94",9.22,-69.717,1],["\u6D77\u77F3\u4E00",8.375,-59.51,1],["\u5B54\u96C0\u5341\u4E00",20.427,-56.735,1],["\u9E64\u4E00",22.137,-46.961,1],["\u4E09\u89D2\u5F62\u4E09",16.811,-69.028,1],["\u5916\u5C4F\u4E03",2.034,2.764,1],["\u4EA2\u5BBF\u4E00",14.215,-10.274,1],["\u725B\u5BBF\u4E00",20.35,-14.781,1],["\u5973\u5BBF\u4E00",20.795,-9.496,1],["\u80C3\u5BBF\u4E09",2.833,27.261,1],["\u89DC\u5BBF\u4E00",5.586,9.934,1],["\u9B3C\u5BBF\u56DB",8.745,18.154,1],["\u67F3\u5BBF\u516D",8.923,5.946,1],["\u5F20\u5BBF\u4E00",9.858,-14.847,1],["\u7FFC\u5BBF\u4E00",10.996,-18.299,1],["\u8F69\u8F95\u5341\u4E8C",10.333,19.841,1],["\u89D2\u5BBF\u4E8C",13.578,-.596,1],["\u623F\u5BBF\u4E09",16.006,-22.622,1],["\u4E94\u8F66\u4E00",4.95,33.166,1],["\u6CB3\u9F13\u4E09",19.771,10.613,1],["\u5929\u6D25\u4E00",20.37,40.257,1],["\u5929\u6D25\u4E5D",20.77,33.97,1],["\u6E10\u53F0\u4E8C",18.835,33.363,1],["\u592A\u5B50",15.345,71.834,1],["\u5929\u8239\u4E00",2.845,55.895,1],["\u58C1\u5BBF\u4E00",.221,15.184,1]],Mi=[{name:"\u730E\u6237\u5EA7",stars:[[5.919,7.407],[5.419,6.35],[5.585,9.934],[5.679,-1.943],[5.604,-1.202],[5.533,-.299],[5.796,-9.67],[5.242,-8.202]],lines:[[2,0],[2,1],[0,3],[1,5],[3,4],[4,5],[3,6],[5,7]]},{name:"\u5927\u72AC\u5EA7",stars:[[6.752,-16.716],[6.378,-17.956],[7.14,-26.393],[6.977,-28.972],[7.401,-29.303],[7.05,-23.834]],lines:[[1,0],[0,5],[5,2],[2,3],[2,4]]},{name:"\u5C0F\u72AC\u5EA7",stars:[[7.655,5.225],[7.453,8.289]],lines:[[0,1]]},{name:"\u91D1\u725B\u5EA7",stars:[[4.599,16.509],[4.477,19.18],[4.382,17.543],[4.33,15.628],[5.438,28.607],[5.627,21.143]],lines:[[3,2],[2,1],[1,4],[3,0],[0,5]]},{name:"\u5FA1\u592B\u5EA7",stars:[[5.278,45.998],[5.992,44.948],[5.995,37.213],[5.438,28.607],[4.95,33.166]],lines:[[0,1],[1,2],[2,3],[3,4],[4,0]]},{name:"\u5317\u6597\u4E03\u661F\uFF08\u5927\u718A\u5EA7\uFF09",stars:[[11.062,61.751],[11.031,56.382],[11.897,53.695],[12.257,57.033],[12.9,55.96],[13.399,54.925],[13.792,49.313]],lines:[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]]},{name:"\u5357\u5341\u5B57\u5EA7",stars:[[12.443,-63.099],[12.519,-57.113],[12.795,-59.689],[12.252,-58.749]],lines:[[0,1],[2,3]]},{name:"\u5929\u874E\u5EA7",stars:[[16.091,-19.806],[16.006,-22.622],[15.981,-26.114],[15.949,-29.214],[16.353,-25.593],[16.49,-26.432],[16.598,-28.216],[16.836,-34.293],[16.865,-38.047],[16.91,-42.362],[17.203,-43.239],[17.622,-42.998],[17.793,-40.127],[17.708,-39.03],[17.56,-37.104],[17.513,-37.296]],lines:[[0,1],[1,2],[2,3],[1,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15]]},{name:"\u534A\u4EBA\u9A6C\u5EA7",stars:[[14.66,-60.834],[14.064,-60.373],[13.665,-53.466],[12.692,-48.96],[14.111,-36.37],[13.926,-47.288]],lines:[[0,1],[1,2],[2,3],[2,5],[5,4]]},{name:"\u53CC\u5B50\u5EA7",stars:[[7.577,31.888],[7.186,30.245],[6.732,25.131],[6.383,22.514],[6.248,22.507],[7.755,28.026],[7.599,26.896],[7.335,21.982],[7.068,20.57],[6.629,16.399]],lines:[[0,1],[1,2],[2,3],[3,4],[1,6],[5,6],[6,7],[7,8],[8,9]]},{name:"\u5DE8\u87F9\u5EA7",stars:[[8.778,28.76],[8.721,21.468],[8.745,18.154],[8.975,11.858],[8.275,9.185]],lines:[[0,1],[1,2],[2,3],[2,4]]},{name:"\u72EE\u5B50\u5EA7",stars:[[9.764,23.774],[9.879,26.007],[10.278,23.417],[10.333,19.841],[10.122,16.763],[10.14,11.967],[11.237,15.43],[11.818,14.572],[11.235,20.524]],lines:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,3],[8,6]]},{name:"\u5904\u5973\u5EA7",stars:[[11.845,1.765],[12.332,-.667],[12.694,-1.449],[12.927,3.397],[13.036,10.959],[13.166,-5.539],[13.42,-11.161],[13.578,-.596]],lines:[[0,1],[1,2],[2,3],[3,4],[2,5],[5,6],[3,7],[7,6]]},{name:"\u5929\u79E4\u5EA7",stars:[[14.848,-16.042],[15.283,-9.383],[15.592,-14.79],[15.068,-25.282]],lines:[[0,1],[1,2],[0,3]]},{name:"\u5C04\u624B\u5EA7",stars:[[18.097,-30.424],[18.403,-34.385],[18.35,-29.828],[18.466,-25.422],[18.761,-26.991],[18.921,-26.297],[19.116,-27.67],[19.044,-29.88]],lines:[[0,1],[0,2],[1,2],[2,3],[2,4],[3,4],[4,5],[5,6],[6,7],[7,4],[7,1]]},{name:"\u6469\u7FAF\u5EA7",stars:[[20.301,-12.545],[20.35,-14.781],[20.768,-25.271],[20.864,-26.919],[21.444,-22.411],[21.784,-16.127],[21.668,-16.662],[21.371,-16.834],[21.099,-17.233]],lines:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,0]]},{name:"\u6C34\u74F6\u5EA7",stars:[[20.795,-9.496],[21.526,-5.571],[22.096,-.32],[22.361,-1.387],[22.481,-.02],[22.589,-.117],[22.281,-7.783],[22.877,-7.58],[22.911,-15.821]],lines:[[0,1],[1,2],[2,3],[3,4],[4,5],[2,6],[6,7],[7,8]]},{name:"\u53CC\u9C7C\u5EA7",stars:[[23.286,3.282],[23.466,6.379],[23.666,5.626],[23.701,1.78],[23.449,1.256],[23.989,6.863],[.811,7.585],[1.049,7.89],[1.691,5.488],[2.034,2.764],[1.757,9.158],[1.525,15.346],[1.229,24.584],[1.194,30.09]],lines:[[0,1],[1,2],[2,3],[3,4],[4,0],[2,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13]]},{name:"\u767D\u7F8A\u5EA7",stars:[[1.892,19.294],[1.911,20.808],[2.12,23.462],[2.833,27.261]],lines:[[0,1],[1,2],[2,3]]},{name:"\u4ED9\u540E\u5EA7",stars:[[.153,59.15],[.675,56.537],[.945,60.717],[1.43,60.235],[1.907,63.67]],lines:[[0,1],[1,2],[2,3],[3,4]]},{name:"\u82F1\u4ED9\u5EA7",stars:[[2.845,55.895],[3.08,53.506],[3.405,49.861],[3.715,47.788],[3.964,40.01],[3.902,31.884],[3.136,40.956]],lines:[[0,1],[1,2],[2,3],[3,4],[4,5],[2,6]]},{name:"\u5C0F\u718A\u5EA7",stars:[[2.53,89.264],[17.537,86.587],[16.766,82.037],[15.734,77.794],[16.292,75.755],[15.345,71.834],[14.845,74.156]],lines:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]},{name:"\u98DE\u9A6C\u5EA7",stars:[[23.079,15.205],[23.063,28.083],[.14,29.09],[.221,15.184],[22.691,10.831],[22.17,6.198],[21.736,9.875]],lines:[[0,1],[1,2],[2,3],[3,0],[0,4],[4,5],[5,6]]},{name:"\u4ED9\u5973\u5EA7",stars:[[.14,29.09],[.655,30.861],[1.162,35.621],[2.065,42.33]],lines:[[0,1],[1,2],[2,3]]},{name:"\u5929\u9E45\u5EA7",stars:[[20.691,45.28],[20.37,40.257],[19.938,35.083],[19.512,27.96],[19.75,45.131],[20.77,33.97]],lines:[[0,1],[1,2],[2,3],[4,1],[1,5]]},{name:"\u5929\u7434\u5EA7",stars:[[18.616,38.784],[18.746,37.605],[18.835,33.363],[18.982,32.69],[18.908,36.899]],lines:[[0,1],[1,2],[2,3],[3,4],[4,1]]},{name:"\u5929\u9E70\u5EA7",stars:[[19.771,10.613],[19.846,8.868],[19.922,6.407],[19.09,13.864],[19.425,3.115],[19.104,-4.883]],lines:[[0,1],[1,2],[1,4],[4,3],[4,5]]},{name:"\u7267\u592B\u5EA7",stars:[[14.261,19.182],[14.75,27.074],[15.258,33.315],[15.032,40.391],[14.535,38.308],[14.53,30.371]],lines:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]]}],Si=[["\u94F6\u6CB3","gal",240,0],["\u94F6\u6CB3","gal",150,0],["\u94F6\u6CB3\uFF08\u9E4A\u6865\uFF09","gal",56,0],["\u94F6\u6CB3","gal",305,0],["\u5927\u9EA6\u54F2\u4F26\u4E91","eq",5.39,-69.75],["\u5C0F\u9EA6\u54F2\u4F26\u4E91","eq",.877,-72.83],["\u6634\u661F\u56E2","eq",3.791,24.105],["\u9B3C\u661F\u56E2","eq",8.673,19.67],["\u730E\u6237\u5EA7\u5927\u661F\u4E91","eq",5.588,-5.39],["\u4ED9\u5973\u5EA7\u5927\u661F\u7CFB","eq",.712,41.269]],bi=[".title-block",".poem","#letter-to","#letter-lines",".top-right",".brand",".hint"],Ms=5,Ri=7,go=.05,Ss=[0,0,0],jt=(e,t)=>Tt(e*15,t),Kt=(e,t,o)=>{let s=Math.min(1,Math.max(0,(o-e)/(t-e)));return s*s*(3-2*s)},zi=e=>{let t=parseInt(e.slice(1),16);return[t>>16&255,t>>8&255,t&255].map(o=>Math.pow(o/255,2.2))},Li=`
uniform float u_skyRot;
uniform float u_floorSee;
attribute vec3 aD;
varying vec3 vP;
varying float vSky;
float pastFloor(vec3 d) {
  if (d.y >= 0.0) return smoothstep(-0.01, 0.05, d.y);
  vec2 hit = cameraPosition.xz + d.xz * (cameraPosition.y / -d.y);
  return max(smoothstep(14.0, 18.0, length(hit)), u_floorSee * 0.8 * smoothstep(7.0, 12.5, length(hit))) * smoothstep(0.01, 0.06, -d.y);
}
void main() {
  vec3 d = aD;
  float c = cos(u_skyRot);
  float s = sin(u_skyRot);
  d.xz = vec2(c * d.x - s * d.z, s * d.x + c * d.z);
  vP = cameraPosition + d * ${He.toFixed(1)};
  vSky = pastFloor(d);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`,Pi=`
uniform vec3 u_col;
uniform float u_alpha;
varying vec3 vP;
varying float vSky;
float crownVis(vec3 P) {
  vec3 rad = vec3(${H.rx.toFixed(2)}, ${H.ry.toFixed(2)}, ${H.rx.toFixed(2)});
  vec3 o = (cameraPosition - vec3(0.0, ${H.cy.toFixed(2)}, 0.0)) / rad;
  vec3 d = (P - cameraPosition) / rad;
  float t = clamp(-dot(o, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
  return smoothstep(1.0, 1.25, length(o + d * t));
}
void main() {
  gl_FragColor = vec4(u_col * u_alpha * vSky * crownVis(vP), 1.0);
}
`,Ae=class{constructor(t){this.exp=t,this.on=!1,this.alpha=0,this.items=[],this._v=new k;let o=[],s=mo.map(([,c,a])=>new k(...jt(c,a)));for(let c of Mi){let a=c.stars.map(([l,r])=>jt(l,r));for(let[l,r]of c.lines){let h=new k(...a[l]),u=new k(...a[r]),f=h.angleTo(u),w=Math.min(.012,f*.2),p=h.clone().lerp(u,w/f).normalize(),g=u.clone().lerp(h,w/f).normalize();o.push(p.x,p.y,p.z,g.x,g.y,g.z)}this.items.push({text:c.name,d:c.at?jt(...c.at):Hi(a,c.lines,s),kind:"figure"})}for(let[c,a,l,r]of mo)r||this.items.push({text:c,d:jt(a,l),kind:"star"});for(let[c,a,l,r]of Si){let h=a==="gal"?Tt(...Le(l,r)):jt(l,r);this.items.push({text:c,d:h,kind:"area",below:a==="gal"?0:20})}for(let[c,a,l,r]of mo)r&&this.items.push({text:c,d:jt(a,l),kind:"star",minor:r});this._taken=[],this._page=[],this._pageAt=-1/0;let n=new rt;n.setAttribute("position",new Et(new Float32Array(o.length),3)),n.setAttribute("aD",new Et(o,3)),this.uniforms={u_skyRot:t.u.u_skyRot,u_floorSee:t.u.u_floorSee,u_col:{value:new k},u_alpha:{value:0}},this.lines=new Me(n,new ht({uniforms:this.uniforms,vertexShader:Li,fragmentShader:Pi,blending:zt,transparent:!0,depthTest:!1,depthWrite:!1})),this.lines.frustumCulled=!1,this.lines.renderOrder=-1,this.lines.visible=!1,t.scene.add(this.lines);let i=document.createElement("div");i.className="star-names",i.setAttribute("aria-hidden","true"),Object.assign(i.style,{position:"absolute",left:"0",top:"0",width:"100%",height:"100%",overflow:"hidden",pointerEvents:"none",display:"none"});for(let c of this.items){let a=document.createElement("span");a.textContent=c.text;let l=c.kind==="figure";Object.assign(a.style,{position:"absolute",left:"0",top:"0",whiteSpace:"nowrap",color:"var(--ui)",fontSize:l?"13px":c.minor?"11px":"12px",letterSpacing:l?"0.22em":"0.08em",lineHeight:"1",textShadow:"0 0 6px rgba(4, 6, 12, 0.95), 0 0 2px rgba(4, 6, 12, 0.9)",opacity:"0",willChange:"transform, opacity"}),c.el=a,c.shown=-1,c.room=0,c.left=!1,i.appendChild(a)}t.canvas.after(i),this.layer=i,new URLSearchParams(location.search).has("stars")&&this.setOn(!0,!0)}measure(){for(let t of this.items)t.w=0}setOn(t,o=!1){this.on=!!t,o&&(this.alpha=this.on?1:0)}update(t){var g,y;let o=this.exp,s=this.on&&!((g=o.fireworks)!=null&&g.showPlaying)?1:0;this.alpha+=(s-this.alpha)*(t>0?1-Math.exp(-t*5):1),s===0&&this.alpha<.01&&(this.alpha=0);let n=this.alpha>0;if(this.lines.visible=n,this.layer.style.display=n?"":"none",!n)return;let i=((y=st[o.themeId])==null?void 0:y.ui)||"#f2d29b";if(i!==this._ui){this._ui=i;let d=zi(i);this.uniforms.u_col.value.set(d[0],d[1],d[2]).multiplyScalar(.15)}this.uniforms.u_alpha.value=this.alpha;let c=o.camera,a=c.position,l=o.u.u_skyRot.value,r=Math.cos(l),h=Math.sin(l),{w:u,h:f}=o.viewSize(),w=this._taken;w.length=0;for(let d of this._pageRects())w.push(d);let p=t>0?1-Math.exp(-t*7):1;for(let d of this.items){let[b,P,z]=this._at(d.d,a,r,h,c,u,f),v=b*this.alpha*(d.kind==="figure"?.66:d.kind==="area"?.55:d.minor?.6:.82),x=0,T=0;if(v>=.01){d.w||=d.el.offsetWidth||60,T=z-6.5+(d.below||0);let S=d.room>0?Ms:Ms+Ri,D=R=>this._free(R-S,T-S,R+d.w+S,T+13+S),C;if(d.kind==="star"){let R=V=>V?P-9-d.w:P+9,N=V=>R(V)>10&&R(V)+d.w<u-10&&D(R(V));C=N(d.left),!C&&N(!d.left)&&(d.left=!d.left,d.room=0,C=!0),x=R(d.left)}else x=P-d.w/2,C=D(x);C&&w.push([x,T,x+d.w,T+13]),d.room+=((C?1:0)-d.room)*p,!C&&d.room<.02&&(d.room=0),v*=d.room*Kt(0,36,Math.min(x,u-x-d.w,T-4,f-T-16))}else d.room=0;if(v<.01){d.shown!==0&&(d.el.style.opacity="0",d.shown=0);continue}d.el.style.transform=`translate(${x.toFixed(1)}px, ${T.toFixed(1)}px)`,d.el.style.opacity=v.toFixed(3),d.shown=1}}_at(t,o,s,n,i,c,a){let l=s*t[0]-n*t[2],r=n*t[0]+s*t[2],h=t[1],u=this._skyVis(o,l,h,r);if(u<=0)return Ss;let f=this._v.set(o.x+l*He,o.y+h*He,o.z+r*He).project(i);return f.z>1||Math.abs(f.x)>1.2||Math.abs(f.y)>1.2?Ss:[u*Kt(.98,1.18,Ai(o,l,h,r)),(f.x+1)/2*c,(1-f.y)/2*a]}_free(t,o,s,n){for(let i of this._taken)if(t<i[2]&&s>i[0]&&o<i[3]&&n>i[1])return!1;return!0}_pageRects(){var o;let t=performance.now();if(t-this._pageAt<500)return this._page;this._pageAt=t,this._page=[];for(let s of bi){let n=document.querySelector(s);if(!((o=n==null?void 0:n.checkVisibility)!=null&&o.call(n,{opacityProperty:!0,visibilityProperty:!0})))continue;let i=n.getBoundingClientRect();if(i.width<4||i.height<4)continue;let[c,a]=this.exp.toView(i.left,i.top),[l,r]=this.exp.toView(i.right,i.bottom);this._page.push([Math.min(c,l),Math.min(a,r),Math.max(c,l),Math.max(a,r)])}return this._page}_skyVis(t,o,s,n){if(s>=0)return Kt(.005,.05,s);let i=t.y/-s,c=Math.hypot(t.x+o*i,t.z+n*i);return Math.max(Kt(14,18,c),this.exp.u.u_floorSee.value*.8*Kt(7,12.5,c))*Kt(.01,.06,-s)}};function Hi(e,t,o){let s=e.map(f=>new k(...f)),n=s.reduce((f,w)=>f.add(w),new k).normalize(),i=Math.max(...s.map(f=>f.angleTo(n))),c=[...s,...o.filter(f=>f.angleTo(n)<i+go)];for(let[f,w]of t)for(let p=1;p<8;p++)c.push(s[f].clone().lerp(s[w],p/8).normalize());let a=new k(0,1,0).cross(n).normalize(),l=n.clone().cross(a),r=new k,h=-1/0,u=n;for(let f=0;f<97;f++){let w=.55*i*Math.ceil(f/16)/6,p=f%16*Math.PI/8;r.copy(n).addScaledVector(a,w*Math.cos(p)).addScaledVector(l,w*Math.sin(p)).normalize();let g=go;for(let d of c)g=Math.min(g,d.angleTo(r));let y=g/go-.6*w/i;y>h&&(h=y,u=r.clone())}return[u.x,u.y,u.z]}function Ai(e,t,o,s){let n=e.x/H.rx,i=(e.y-H.cy)/H.ry,c=e.z/H.rx,a=t/H.rx,l=o/H.ry,r=s/H.rx,h=Math.max(0,-(n*a+i*l+c*r)/(a*a+l*l+r*r));return Math.hypot(n+a*h,i+l*h,c+r*h)}var ue=`
vec2 rot2(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}
float treeSway(vec3 p, float t) {
  return sin(t * 0.55 + p.y * 0.35) * 0.016 * max(p.y - 2.5, 0.0);
}
`,bs=`
float lightKernel(vec2 q, float px) {
  float rr = dot(q, q);
  float r = sqrt(rr);
  float w = 1.0 / max(px, 1.0);
  float crisp = 1.0 - smoothstep(0.45 - w, 0.45 + w, r);
  crisp += 0.2 * exp(-rr * 6.0);
  float soft = exp(-rr * 4.2);
  return mix(soft, crisp, smoothstep(2.6, 5.0, px));
}
`,Rs=`
uniform float u_floorSee;
float floorPass(float r) {
  return max(smoothstep(14.0, 18.0, r), u_floorSee * 0.8 * smoothstep(7.0, 12.5, r));
}
`,zs=`
${Rs}
float pastFloor(vec3 d) {
  if (d.y >= 0.0) return mix(0.6, 1.0, smoothstep(-0.03, 0.12, d.y));
  vec2 hit = cameraPosition.xz + d.xz * (cameraPosition.y / -d.y);
  return floorPass(length(hit)) * mix(0.6, 1.0, smoothstep(0.06, 0.25, -d.y));
}
`,Ls=`
uniform float u_time;
uniform float u_pixelScale;
uniform float u_sizeBoost;
uniform float u_dpr;
uniform float u_diskIn;
uniform float u_fade;
uniform mat3 u_bandFrame;
uniform float u_skyRot; // turns the whole sky about the vertical (the tree's facing, scenery.js FACING)
uniform float u_skyMag; // the sky's zoom (experience.js): its sprites grow less than the view
uniform vec3 u_pal[6];
uniform vec3 u_lanTop[6];
uniform vec4 u_pulse; // xyz origin, w age (seconds, <0 = off)

attribute vec4 aA; // kind, role, gain, phase
attribute vec4 aB; // size, path, speed, tint

// a many-coloured theme (themes.js hues): the colour of a light by its place t (turns), six hues
// round a ring, one flowing into the next; u_multi 0 leaves a theme's own colours alone
uniform vec3 u_hues[6];
uniform float u_multi;
uniform vec2 u_hueMix; // white mixed in, gain
vec3 hueAt(float t) {
  float x = fract(t) * 6.0;
  int i = int(min(floor(x), 5.0));
  int j = i > 4 ? 0 : i + 1;
  float f = fract(x);
  return mix(u_hues[i], u_hues[j], f * f * (3.0 - 2.0 * f));
}
varying vec3 vColor;
varying float vKind;
varying float vPx;
${ue}
${zs}
void main() {
  float kind = aA.x;
  float gain = aA.z;
  float phase = aA.w;
  float speed = aB.z;
  float tint = aB.w;
  vec3 p = position;
  float vis = 1.0;
  float boost = 0.0;
  bool sky = false;

  if (kind < 0.5) {
    // galaxy floor: differential rotation, spiral inflow during the intro
    float r = length(p.xz);
    float spin = u_time * 0.075 / (0.55 + r * 0.16);
    float k = u_diskIn;
    p.xz = rot2(p.xz * mix(2.3, 1.0, k), spin + (1.0 - k) * 2.8);
    p.y *= k;
    vis = smoothstep(0.0, 0.6, k);
    float tw = 0.5 + 0.5 * sin(u_time * (0.8 + speed) + phase * 40.0);
    // most grains breathe softly, the sparkling ones flash now and then
    gain *= aB.y > 0.5 ? 0.25 + 2.2 * pow(tw, 10.0) : 0.8 + 0.2 * tw;
  } else if (kind < 3.5) {
    // ripples spreading over the floor
    float span = 12.0;
    float r = 1.7 + mod(u_time * 0.42 + p.y * span, span);
    float ang = p.x + u_time * 0.02;
    float rr = r + p.z;
    vis = smoothstep(1.7, 3.2, r) * (1.0 - smoothstep(7.5, 13.7, r)) * u_diskIn;
    p = vec3(cos(ang) * rr, 0.015, sin(ang) * rr);
  } else if (kind < 4.5) {
    sky = true;
    vec3 d = normalize(p);
    d.xz = rot2(d.xz, u_skyRot);
    p = cameraPosition + d * length(position);
    vis = u_fade * pastFloor(d);
    gain *= 0.62 + 0.38 * sin(u_time * (0.8 + speed * 1.7) + phase * 60.0);
  } else if (kind < 6.5) {
    // far sky lanterns rising
    float y = mod(p.y + u_time * speed, 70.0) - 4.0;
    p.y = y;
    p.x += sin(u_time * 0.2 + phase * 20.0) * 1.6;
    p.z += cos(u_time * 0.17 + phase * 13.0) * 1.6;
    vis = u_fade * smoothstep(-2.0, 8.0, y) * (1.0 - smoothstep(48.0, 64.0, y));
    gain *= 0.85 + 0.15 * sin(u_time * 7.0 + phase * 30.0) * sin(u_time * 3.1 + phase * 11.0);
  } else if (kind < 7.5) {
    // sparks rising slowly around the roots, curling with the floor's swirl
    float life = fract(p.y + u_time * speed * 0.18);
    float h = life * 4.2;
    float ang = p.x + u_time * 0.05 + life * 1.2;
    float r = p.z * (1.0 + 0.12 * life);
    p = vec3(cos(ang) * r, 0.05 + h, sin(ang) * r);
    p.x += sin(u_time * 0.7 + phase * 30.0) * 0.12;
    vis = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.55, 1.0, life)) * smoothstep(0.5, 1.0, u_diskIn);
    gain *= 0.7 + 0.3 * sin(u_time * 3.0 + phase * 50.0);
  } else {
    // Milky Way dust, in band coordinates
    sky = true;
    vec3 d = u_bandFrame * p;
    d.xz = rot2(d.xz, u_skyRot);
    p = cameraPosition + d * aB.y;
    vis = u_fade * pastFloor(d);
    gain *= 0.7 + 0.3 * sin(u_time * (0.6 + speed) + phase * 60.0);
  }

  if (u_pulse.w >= 0.0 && kind < 3.5) {
    vec3 d = p - u_pulse.xyz;
    float dist = length(d);
    float wr = u_pulse.w * 9.0;
    float band = exp(-pow((dist - wr) * 1.1, 2.0)) * exp(-u_pulse.w * 1.4);
    p += (dist > 0.001 ? d / dist : vec3(0.0, 1.0, 0.0)) * band * 0.3;
    boost += band * 1.6;
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = -mv.z;
  float px = aB.x * u_pixelScale * u_sizeBoost / max(gl_Position.w, 0.1);
  if (sky) px *= pow(u_skyMag, -0.5);
  float fade = 1.0;
  if (px < 1.5) {
    fade = (px / 1.5) * (px / 1.5);
    px = 1.5;
  }
  // Nothing near the camera may bloom into a big blob: hard size caps, and fade out up close.
  float cap = sky ? 42.0 : (kind > 5.5 && kind < 6.5 ? 14.0 * u_dpr : 3.2 * u_dpr);
  gl_PointSize = min(px, cap);
  vPx = gl_PointSize;
  if (!sky) fade *= smoothstep(2.0, 5.0, depth);

  vec3 base = u_pal[int(aA.y + 0.5)];
  float l = dot(base, vec3(0.3333));
  vec3 col = mix(base, vec3(l * 1.25 + 0.35), tint);
  if (u_multi > 0.001 && kind < 3.5) {
    float at = atan(position.x, position.z) / 6.28318 + length(position.xz) * 0.06 + phase * 0.10;
    vec3 h = hueAt(kind < 0.5 ? at : phase);
    col = mix(col, mix(h, vec3(dot(h, vec3(0.3333)) * 1.3), 0.12 + 0.5 * tint) * (0.55 + 0.45 * l), u_multi * 0.6);
  }
  if (kind > 5.5 && kind < 6.5) col = mix(u_lanTop[0], vec3(2.6, 1.9, 1.0), 0.35);
  float haze = sky ? 1.0 : mix(1.1, 0.68, clamp((depth - 10.0) / 30.0, 0.0, 1.0));
  vColor = col * gain * vis * fade * haze * (1.0 + boost);
  vKind = kind;
  // sky behind the floor costs no pixels
  if (sky && vis < 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`,Ps=`
varying vec3 vColor;
varying float vKind;
varying float vPx;
${bs}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float rr = dot(q, q);
  if (rr > 1.0) discard;
  float g;
  if (vKind > 5.5 && vKind < 6.5) {
    vec2 s = q * vec2(1.75, 1.2);
    g = exp(-dot(s, s) * 3.0) * 1.2 + 0.12 * exp(-rr * 3.0);
  } else if (vKind > 3.5 && vKind < 4.5 || vKind > 7.5) {
    g = exp(-rr * 22.0) + 0.03 * exp(-rr * 3.0);
  } else {
    g = lightKernel(q, vPx);
  }
  gl_FragColor = vec4(vColor * g, 1.0);
}
`,Hs=`
uniform float u_time;
uniform float u_pixelScale;
uniform float u_sizeBoost;
uniform float u_dpr;
uniform float u_grow;
uniform float u_scatter;
uniform float u_flow;
uniform float u_ignite;
uniform float u_lanLight;
uniform vec3 u_pal[6];
uniform vec3 u_lanTop[6];
uniform vec4 u_pulse;

attribute vec3 aScatter;
attribute vec4 aA; // kind, palette slot, gain, phase
attribute vec4 aB; // size, path, speed, tint
attribute vec3 aLa; // lantern light, colour groups 0-2
attribute vec3 aLb; // lantern light, colour groups 3-5

// a many-coloured theme (themes.js hues): the colour of a light by its place t (turns), six hues
// round a ring, one flowing into the next; u_multi 0 leaves a theme's own colours alone
uniform vec3 u_hues[6];
uniform float u_multi;
uniform vec2 u_hueMix; // white mixed in, gain
vec3 hueAt(float t) {
  float x = fract(t) * 6.0;
  int i = int(min(floor(x), 5.0));
  int j = i > 4 ? 0 : i + 1;
  float f = fract(x);
  return mix(u_hues[i], u_hues[j], f * f * (3.0 - 2.0 * f));
}
varying vec3 vColor;
varying float vPx;
${ue}
void main() {
  float kind = aA.x;
  float gain = aA.z;
  float phase = aA.w;
  float path = aB.y;
  float speed = aB.z;
  vec3 p = position;

  // grow from the roots to the twig tips, foliage opens last
  float front = u_grow * 1.13 - 0.05;
  float appear = smoothstep(path - 0.035, path + 0.005, front);
  if (appear <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float boost = (1.0 - smoothstep(0.0, 0.09, front - path)) * 2.0 * (1.0 - smoothstep(0.95, 1.1, front));
  float wave = fract(u_time * 0.07) * 1.6 - 0.3;
  boost += exp(-pow((wave - path) * 9.0, 2.0)) * 0.5 * u_flow;
  if ((kind > 1.5 && kind < 2.5) || kind > 7.5) {
    float tw = pow(0.5 + 0.5 * sin(u_time * (1.4 + speed * 2.2) + phase * 37.0), 8.0);
    gain *= 0.15 + 1.6 * tw;
  } else if (kind > 6.5) {
    gain *= 0.84 + 0.16 * sin(u_time * (0.9 + speed) + phase * 50.0);
  }
  float sw = treeSway(p, u_time);
  p.x += sw;
  p.z += sw * 0.6;

  if (u_scatter > 0.001) {
    float m = smoothstep(0.0, 1.0, clamp(u_scatter * 1.25 - phase * 0.25, 0.0, 1.0));
    vec3 s = aScatter;
    s.xz = rot2(s.xz, u_time * 0.03 + speed * 0.02);
    s.y += 0.2 * sin(u_time * 0.6 + phase * 20.0);
    p = mix(p, s, m);
    p.xz = rot2(p.xz, sin(m * 3.14159) * 1.2);
    // keep the scattered galaxy airy: most foliage lights dim to dust, a few stay as stars
    if (kind > 6.5 && kind < 7.5) gain *= mix(1.0, fract(phase * 7.31) < 0.26 ? 1.3 : 0.035, m);
    else if (kind < 1.5) gain *= mix(1.0, 0.7, m);
  }

  if (u_pulse.w >= 0.0) {
    vec3 d = p - u_pulse.xyz;
    float dist = length(d);
    float wr = u_pulse.w * 9.0;
    float band = exp(-pow((dist - wr) * 1.1, 2.0)) * exp(-u_pulse.w * 1.4);
    p += (dist > 0.001 ? d / dist : vec3(0.0, 1.0, 0.0)) * band * 0.3;
    boost += band * 1.6;
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float px = aB.x * u_pixelScale * u_sizeBoost / max(gl_Position.w, 0.1);
  float fade = 1.0;
  if (px < 1.5) {
    fade = (px / 1.5) * (px / 1.5);
    px = 1.5;
  }
  // Points stay small and sharp when the camera comes close; they brighten a little instead.
  float cap = u_dpr * ((kind > 7.5 || (kind > 1.5 && kind < 2.5)) ? 4.4 : 3.2);
  if (px > cap) {
    fade *= sqrt(px / cap);
    px = cap;
  }
  gl_PointSize = px;
  vPx = px;

  vec3 base = u_pal[int(aA.y + 0.5)];
  vec3 col = mix(base, vec3(dot(base, vec3(0.3333)) * 1.2 + 0.25), aB.w);
  if (u_multi > 0.001) {
    // the crown in drifts of colour; the wood keeps its gold, with a little of the colour near it
    float at = atan(position.x, position.z) / 6.28318 * 2.0 + position.y * 0.035 + 0.09 * sin(position.x * 1.5 + position.y * 2.1) * sin(position.z * 1.7 + 0.8) + (phase - 0.5) * 0.17;
    vec3 h = hueAt(at);
    float lite = aA.y > 2.5 && aA.y < 3.5 ? u_hueMix.x : 0.0;
    h = mix(h, vec3(dot(h, vec3(0.3333)) * 1.45), lite + 0.2 * aB.w) * u_hueMix.y;
    col = mix(col, h, u_multi * (kind > 6.5 && kind < 7.5 ? 1.0 : kind > 7.5 ? 0.35 : 0.12));
  }
  vec3 lan = aLa.x * u_lanTop[0] + aLa.y * u_lanTop[1] + aLa.z * u_lanTop[2]
           + aLb.x * u_lanTop[3] + aLb.y * u_lanTop[4] + aLb.z * u_lanTop[5];
  col += min(lan, vec3(4.0)) * u_lanLight * smoothstep(0.0, 1.0, u_ignite) * (1.0 - u_scatter);
  float depth = -mv.z;
  float haze = mix(1.08, 0.7, clamp((depth - 10.0) / 30.0, 0.0, 1.0));
  vColor = col * gain * appear * fade * haze * (1.0 + boost);
}
`,As=`
uniform float u_treeDim; // lights down for the fireworks countdown (1 = normal)
varying vec3 vColor;
varying float vPx;
${bs}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  if (dot(q, q) > 1.0) discard;
  gl_FragColor = vec4(vColor * (lightKernel(q, vPx) * u_treeDim), 1.0);
}
`,Fs=`
uniform float u_time;
uniform float u_ignite;
uniform float u_scatter;
uniform float u_wind;
attribute vec4 aL; // thread length, sprite size, phase, ignite order
attribute vec4 aSw; // fling from turning the tree (world x, z offsets per unit drop), tassel lag x, z
vec3 swingDir(float phase, float len, out float tilt) {
  float w = 1.25 / sqrt(max(len, 0.15) + 0.6);
  float ax = 0.07 * sin(u_time * w + phase * 6.2831) + u_wind * 0.1 * sin(u_time * 0.4 + phase * 3.0);
  float az = 0.055 * sin(u_time * w * 0.83 + phase * 11.0) + u_wind * 0.07;
  vec3 d = vec3(0.0, -1.0, 0.0);
  d.yz = rot2(d.yz, ax);
  d.xy = rot2(d.xy, az);
  tilt = az;
  // the fling: the lantern leans out and back as if the tree were spinning (Experience._swing)
  d = normalize(d / max(-d.y, 0.3) + vec3(aSw.x, 0.0, aSw.y));
  return d;
}
float litAmount() {
  return clamp((u_ignite - aL.w * 0.85) / 0.15, 0.0, 1.0);
}
vec3 floatUp(vec3 p, vec3 target, float phase) {
  float m = smoothstep(0.0, 1.0, clamp(u_scatter * 1.3 - phase * 0.3, 0.0, 1.0));
  vec3 t = target;
  t.xz = rot2(t.xz, u_time * 0.02);
  t.y += sin(u_time * 0.5 + phase * 20.0) * 0.35;
  return mix(p, t, m);
}
`,Cs=`
uniform float u_pixelScale;
uniform vec3 u_pal[6];
uniform vec3 u_lanTop[6];
uniform vec3 u_lanBot[6];
attribute vec3 aScatter;
attribute vec4 aT; // shape, colour group, glyph (-1 none, 8 the personal one, 9+ a scene), seed
varying vec3 vTop;
varying vec3 vBot;
varying vec3 vGold;
varying vec3 vTassel;
varying vec4 vInfo; // shape, glyph, seed, opacity
varying float vTilt;
varying float vBend;
varying float vPx;
uniform vec2 u_res;
${ue}
${Fs}
// Screen angle (counter-clockwise from straight down) of the world direction d hanging from p.
float screenAngle(vec3 p, vec3 d, vec4 cP, float fallback) {
  vec4 cQ = projectionMatrix * modelViewMatrix * vec4(p + d * 0.3, 1.0);
  vec2 v = (cQ.xy / cQ.w - cP.xy / cP.w) * u_res;
  return dot(v, v) > 1e-6 ? atan(v.x, -v.y) : fallback;
}
void main() {
  float lit = litAmount();
  if (lit <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float tilt;
  vec3 d = swingDir(aL.z, aL.x, tilt);
  vec3 p = position + d * (aL.x + aL.y * 0.49);
  float sw = treeSway(position, u_time);
  p.x += sw;
  p.z += sw * 0.6;
  if (u_scatter > 0.001) p = floatUp(p, aScatter, aL.z);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // turn the sprite so its hook points back up the thread as seen on screen
  float ang = screenAngle(p, d, gl_Position, tilt);
  vec3 dl = normalize(d + vec3(aSw.z, 0.0, aSw.w));
  vBend = clamp(screenAngle(p, dl, gl_Position, ang) - ang, -0.7, 0.7);
  tilt = mix(ang, tilt, smoothstep(0.0, 1.0, u_scatter));
  gl_PointSize = clamp(aL.y * u_pixelScale / max(gl_Position.w, 0.1), 2.0, 480.0);
  float flick = lit < 1.0
    ? (0.45 + 0.55 * lit) * (0.8 + 0.2 * sin(u_time * 41.0 + aL.z * 90.0))
    : 0.95 + 0.05 * sin(u_time * 2.3 + aL.z * 30.0) * sin(u_time * 5.1 + aL.z * 13.0);
  int g = int(aT.y + 0.5);
  float depth = -mv.z;
  float haze = mix(1.0, 0.8, clamp((depth - 12.0) / 30.0, 0.0, 1.0));
  vTop = u_lanTop[g] * flick * haze;
  vBot = u_lanBot[g] * flick * haze;
  vGold = u_pal[0] * haze;
  vTassel = u_pal[5] * haze * (0.6 + 0.4 * flick);
  vInfo = vec4(aT.x, aT.z, aT.w, smoothstep(0.0, 0.35, lit));
  vTilt = -tilt;
  vPx = gl_PointSize;
}
`,Is=`
uniform sampler2D u_glyphs;
uniform sampler2D u_note;
uniform sampler2D u_scenes;
uniform float u_sceneInk[8]; // per-scene ink level (tree.js SCENE_INK)
uniform float u_treeDim;
varying vec3 vTop;
varying vec3 vBot;
varying vec3 vGold;
varying vec3 vTassel;
varying vec4 vInfo;
varying float vTilt;
varying float vBend;
varying float vPx;

// Coverage of a signed distance with a one-pixel edge at any zoom.
float fill(float sd) {
  return clamp(0.5 - sd / max(fwidth(sd), 1e-5), 0.0, 1.0);
}
float sdBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
vec4 over(vec4 dst, vec3 col, float a) {
  return vec4(col * a, a) + dst * (1.0 - a);
}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  q.y = -q.y;
  // the sprite sits on the lantern's centre, so it turns about the centre (everything it draws
  // lies inside the unit circle, so nothing is cut off)
  vec2 pivot = vec2(0.0, 0.0);
  float cs = cos(vTilt);
  float sn = sin(vTilt);
  vec2 rq = q - pivot;
  q = vec2(cs * rq.x - sn * rq.y, sn * rq.x + cs * rq.y) + pivot;

  float shape = vInfo.x;
  float W = 0.6;
  float H = 0.45;
  float P = 2.0;
  float capW = 0.21;
  if (shape > 0.5 && shape < 1.5) {
    W = 0.45; H = 0.54; capW = 0.19;
  } else if (shape > 1.5 && shape < 2.5) {
    W = 0.33; H = 0.58; P = 3.2; capW = 0.3;
  } else if (shape > 2.5) {
    W = 0.44; H = 0.52; capW = 0.17;
  }
  float detail = smoothstep(10.0, 28.0, vPx);

  // silk body
  float v = q.y / H;
  float flare = shape > 2.5 ? 1.0 - 0.3 * v : 1.0;
  float xs = q.x / (W * flare);
  float f = pow(pow(abs(xs), P) + pow(abs(v), P), 1.0 / P) - 1.0;
  float bodyA = fill(f);
  float hw = W * flare * pow(max(1.0 - pow(min(abs(v), 1.0), P), 0.0), 1.0 / P);
  float nx = clamp(q.x / max(hw, 1e-3), -1.0, 1.0);
  vec3 silk = mix(vBot, vTop, smoothstep(-0.85, 0.85, v));
  float core = max(1.0 - nx * nx, 0.0) * max(1.0 - 0.55 * v * v, 0.0);
  vec3 hot = mix(silk, vec3(2.3, 2.0, 1.6), 0.55) * 1.15;
  vec3 col = silk * (0.62 + 0.45 * core) + hot * pow(core, 3.0) * 0.4;
  col *= mix(1.0, 0.76, smoothstep(0.55, 1.0, abs(nx))) * (1.0 - 0.26 * smoothstep(0.78, 1.0, abs(v)));

  if (shape < 1.5 || shape > 2.5) {
    // ribs of the silk panels, converging at the caps
    float ribs = shape < 0.5 ? 10.0 : 8.0;
    float lon = (asin(nx) / 3.14159 + 0.5) * ribs;
    float dSeam = 0.5 - abs(fract(lon) - 0.5);
    float seam = 1.0 - clamp(dSeam / max(fwidth(lon), 1e-4) - 0.4, 0.0, 1.0);
    seam *= (1.0 - smoothstep(0.7, 0.98, abs(v))) * (1.0 - smoothstep(0.9, 1.0, abs(nx)));
    float panel = sin(3.14159 * fract(lon));
    col *= (1.0 - 0.4 * seam * detail) * mix(1.0, 0.9 + 0.1 * panel, detail);
  } else if (vInfo.y > 8.5) {
    // a Hangzhou scene on the tall lanterns (tree.js SCENES, painted into u_scenes): ink, a warm and
    // a cool wash scaled by the silk's own light, so they swing and flicker with it, then the
    // highlights (moon, snow, sun) a little brighter than the silk
    float xw = clamp(q.x / W, -1.0, 1.0);
    float pu = clamp(0.5 + 0.5 * mix(xw, asin(xw) * 0.63662, 0.5), 0.0, 1.0);
    float pt = clamp(0.5 + 0.5 * v, 0.0, 1.0);
    float pid = vInfo.y - 9.0;
    float pc = mod(pid, 4.0);
    float pr = floor(pid / 4.0 + 0.01);
    vec4 sc = texture2D(u_scenes, vec2((pc + pu) * 0.25, (1.0 - pr + pt) * 0.5));
    float hl = min(sc.g, sc.b);
    float lum = dot(col, vec3(0.3, 0.5, 0.2));
    col = mix(col, lum * vec3(0.46, 0.84, 0.68), (sc.b - hl) * 0.72 * detail);
    col = mix(col, lum * vec3(1.35, 0.42, 0.26), (sc.g - hl) * 0.85 * detail);
    // a soft grey ink, each scene at its own level (tree.js SCENE_INK), so the darkest strokes of
    // all eight read about as faintly as the single characters \u5B89 and \u5B81
    // (picked with constant indices: GLSL ES 1.00 cannot index a uniform array dynamically)
    float inkK = u_sceneInk[0];
    if (pid > 0.5) inkK = u_sceneInk[1];
    if (pid > 1.5) inkK = u_sceneInk[2];
    if (pid > 2.5) inkK = u_sceneInk[3];
    if (pid > 3.5) inkK = u_sceneInk[4];
    if (pid > 4.5) inkK = u_sceneInk[5];
    if (pid > 5.5) inkK = u_sceneInk[6];
    if (pid > 6.5) inkK = u_sceneInk[7];
    col = mix(col, col * inkK * vec3(1.0, 0.89, 0.81), sc.r * detail);
    col = mix(col, max(col, lum * vec3(1.45, 1.38, 1.22) + 0.15), hl * detail);
  }

  // a calligraphy character on some lanterns
  float gs = shape < 0.5 ? 0.3 : 0.27;
  vec2 gq = clamp(q / (2.0 * gs) + 0.5, 0.0, 1.0);
  float inG = step(abs(q.x), gs) * step(abs(q.y), gs) * step(-0.5, vInfo.y) * step(vInfo.y, 7.5);
  float glyph = texture2D(u_glyphs, vec2((min(max(vInfo.y, 0.0), 7.0) + gq.x) / 8.0, gq.y)).a * inG;
  col = mix(col, col * 0.16, glyph * 0.92 * smoothstep(8.0, 18.0, vPx));
  if (vInfo.y > 7.5 && vInfo.y < 8.5) {
    // the personal lantern (tree.js NOTE): its column of characters down the middle (a 1:4
    // texture), a soft warm-brown brush ink (a faint wash, like the scenes) and a heart in a
    // gentle rouge tint of the silk
    vec2 nh = vec2(0.13, 0.52);
    vec2 nq = q / (2.0 * nh) + 0.5;
    float inN = step(abs(q.x), nh.x) * step(abs(q.y), nh.y);
    vec3 nt = texture2D(u_note, vec2(nq.x, nq.y)).rgb * inN;
    float seen = smoothstep(10.0, 24.0, vPx);
    // ink: warm brown, scaled by the silk so it dims and flickers with the lantern
    col = mix(col, col * vec3(0.36, 0.28, 0.23), nt.r * seen);
    col = mix(col, col * vec3(0.92, 0.52, 0.56), nt.g * 0.8 * seen);
  }

  // caps, hook and tassel
  float topY = H + 0.035;
  float botY = -H - 0.03;
  float capT = fill(sdBox(q - vec2(0.0, topY), vec2(capW, 0.038), 0.014));
  float bw = shape > 2.5 ? capW * 1.6 : capW * 0.85;
  float capB = fill(sdBox(q - vec2(0.0, botY), vec2(bw, 0.034), 0.012));
  float hookW = max(0.011, 0.6 * fwidth(q.x));
  float hook = fill(sdBox(q - vec2(0.0, (topY + 0.99) * 0.5), vec2(hookW, (0.99 - topY) * 0.5), 0.0));
  float knotY = botY - 0.075;
  float knot = fill(length(q - vec2(0.0, knotY)) - 0.038);
  // the tassel trails the swing a little (secondary motion about the knot)
  vec2 kq = q - vec2(0.0, knotY);
  float bc = cos(-vBend);
  float bs = sin(-vBend);
  q = vec2(bc * kq.x - bs * kq.y, bs * kq.x + bc * kq.y) + vec2(0.0, knotY);
  float fLen = min(0.36, knotY + 0.94);
  float fy = clamp((knotY - 0.03 - q.y) / fLen, 0.0, 1.0);
  float fw = 0.022 + 0.05 * fy;
  float fr = fill(max(abs(q.x) - fw, max(q.y - (knotY - 0.02), (knotY - 0.03 - fLen) - q.y)));
  fr *= mix(1.0, 0.6 + 0.4 * sin(q.x * 150.0), detail * 0.8);
  vec3 tas = vTassel * (1.15 - 0.5 * fy);

  vec4 acc = vec4(0.0);
  acc = over(acc, vGold * 0.45, hook);
  acc = over(acc, tas, max(knot, fr));
  acc = over(acc, col, bodyA);
  acc = over(acc, vGold * 0.5 + silk * 0.12, max(capT, capB));
  acc *= vInfo.w;
  if (acc.a < 0.004) discard;
  gl_FragColor = vec4(acc.rgb * u_treeDim, acc.a);
}
`,Ds=`
uniform vec3 u_pal[6];
attribute float aEnd;
varying vec3 vColor;
${ue}
${Fs}
void main() {
  float lit = litAmount();
  float tilt;
  vec3 d = swingDir(aL.z, aL.x, tilt);
  vec3 p = position + d * aL.x * aEnd;
  float sw = treeSway(position, u_time);
  p.x += sw;
  p.z += sw * 0.6;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  vColor = u_pal[0] * 0.2 * min(lit * 2.0, 1.0) * (1.0 - smoothstep(0.0, 0.3, u_scatter));
}
`,qs=`
uniform float u_treeDim;
varying vec3 vColor;
void main() {
  gl_FragColor = vec4(vColor * u_treeDim, 1.0);
}
`,Bs=`
uniform float u_time;
uniform float u_fade;
uniform float u_dpr;
uniform float u_skyDim;
uniform float u_skyRot;
uniform float u_skyMag; // the sky's zoom (experience.js): the stars grow a little with it
attribute vec3 aD; // world direction
attribute float aM; // magnitude
attribute vec3 aC;
varying vec3 vColor;
varying float vHalo;
${ue}
${zs}
void main() {
  vec3 d = aD;
  d.xz = rot2(d.xz, u_skyRot);
  vec4 mv = modelViewMatrix * vec4(cameraPosition + d * 150.0, 1.0);
  gl_Position = projectionMatrix * mv;
  float flux = pow(2.512, -aM);
  // the core is ~0.2 of the sprite: about 6 css px wide for Sirius, 2.5 for the 2nd magnitude
  gl_PointSize = clamp(10.0 + 11.0 * pow(flux, 0.45), 9.0, 32.0) * u_dpr * pow(u_skyMag, 0.3);
  float tw;
  if (aM < 0.0) {
    // Sirius scintillates: a quick, uneven shimmer
    tw = 0.86 + 0.1 * sin(u_time * 9.0) * sin(u_time * 5.3 + 1.0) + 0.06 * sin(u_time * 17.0);
  } else {
    tw = 0.93 + 0.07 * sin(u_time * (1.3 + aD.x) + aD.z * 30.0);
  }
  float gain = 1.0 + 1.1 * pow(flux, 0.5);
  // dimmed into the haze near the horizon; below it only seen past the floor's rim
  float vis = d.y >= 0.0 ? smoothstep(-0.005, 0.06, d.y) : pastFloor(d) * smoothstep(0.005, 0.06, -d.y);
  vColor = aC * gain * tw * u_fade * u_skyDim * vis;
  vHalo = clamp(0.25 + 0.35 * pow(flux, 0.5), 0.0, 1.0);
  if (vis < 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`,Os=`
varying vec3 vColor;
varying float vHalo;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float rr = dot(q, q);
  if (rr > 1.0) discard;
  float core = exp(-rr * 16.0);
  float halo = exp(-rr * 3.5) * 0.1 * vHalo;
  gl_FragColor = vec4(vColor * (core + halo), 1.0);
}
`,Fe=`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,Ns=`
uniform mat4 u_invViewProj;
uniform vec3 u_camPos;
uniform vec3 u_skyTop;
uniform vec3 u_skyHorizon;
uniform vec3 u_horizonGlow;
uniform vec3 u_band;
uniform float u_time;
uniform float u_fade;
uniform mat3 u_bandFrame;
uniform float u_skyRot;
uniform vec3 u_lmc; // the Magellanic Clouds, in the sky frame (scenery.js magellanicDirs)
uniform vec3 u_smc;
varying vec2 vUv;
${Rs}
float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    s += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return s;
}
void main() {
  vec4 wp = u_invViewProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 dir = normalize(wp.xyz / wp.w - u_camPos);
  float h = dir.y;
  // below the horizon the sky is seen only past the floor's rim (from high up): there it darkens
  // again away from the horizon, as the sky above does
  float past = 1.0;
  if (h < 0.0) past = floorPass(length(u_camPos.xz + dir.xz * (u_camPos.y / -h)));
  vec3 col = mix(u_skyHorizon, u_skyTop, min(1.0, smoothstep(-0.05, 0.55, h) + past * smoothstep(0.05, 0.6, -h)));
  col += u_horizonGlow * exp(-abs(h - 0.02) * 9.0);
  // The Milky Way in galactic coordinates (u = longitude, v = latitude): a soft glow that follows
  // the star dust, grainy clouds, the dark rift (same curve as laneAt in scenery.js) on the
  // Cygnus side only; the winter half, towards the anticentre, is the fainter one.
  vec3 ld = dir;
  float sc = cos(u_skyRot);
  float ss = sin(u_skyRot);
  ld.xz = vec2(sc * dir.x + ss * dir.z, -ss * dir.x + sc * dir.z);
  vec3 bl = transpose(u_bandFrame) * ld;
  float v = asin(clamp(bl.z, -1.0, 1.0));
  float u = atan(bl.y, bl.x);
  // atan() jumps from +pi to -pi at the anticentre, which stands nearly overhead that night: every
  // term must agree on both sides of it, or the zenith shows a hard seam. So the width wobble uses
  // whole frequencies of u, and the noise is sampled on the band's circle (bl.xy is cos/sin of u)
  // rather than on u itself; arc length along the band matches u, so the look is the same.
  float wob = 1.0 + 0.25 * sin(u * 3.0 + 0.4) + 0.15 * sin(u * 7.0);
  float vw = v / wob;
  float glow = exp(-vw * vw / (2.0 * 0.045 * 0.045)) + 0.3 * exp(-vw * vw / (2.0 * 0.11 * 0.11));
  vec2 ring = bl.xy / max(length(bl.xy), 1e-4);
  float cloud = fbm(vec3(ring * 9.0, v * 22.0 + 3.0));
  float grain = fbm(vec3(ring * 30.0, v * 60.0 + 7.0));
  float lc = 0.012 * sin(u * 2.3 + 0.7) + 0.006 * sin(u * 5.1);
  float lw = 0.015 + 0.006 * sin(u * 3.7 + 1.3);
  float ls = 0.55 + 0.45 * sin(u * 1.9 + 2.1);
  float lane = exp(-pow((v - lc) / lw, 2.0)) * ls * smoothstep(0.35, 0.6, fbm(vec3(ring * 14.0, v * 30.0 + 1.0)) + 0.25);
  lane *= 1.0 - smoothstep(1.2, 1.9, abs(u));
  float rich = 0.45 + 0.55 * (0.5 + 0.5 * cos(u));
  float mw = glow * (0.25 + 1.5 * cloud * cloud) * (0.75 + 0.5 * grain) * (1.0 - 0.8 * lane) * rich;
  // the Magellanic Clouds: two faint, grainy patches of the far southern sky
  float lmc = exp(-(1.0 - dot(ld, u_lmc)) / (0.5 * 0.08 * 0.08));
  float smc = 0.7 * exp(-(1.0 - dot(ld, u_smc)) / (0.5 * 0.045 * 0.045));
  mw += (lmc + smc) * (0.35 + 0.5 * grain) * 0.6;
  col += u_band * mw * 4.0 * past * mix(0.6, 1.0, h >= 0.0 ? smoothstep(-0.03, 0.12, h) : smoothstep(0.06, 0.25, -h));
  col *= mix(0.2, 1.0, u_fade);
  gl_FragColor = vec4(col, 1.0);
}
`,Vs=`
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uPrefilter;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
vec3 S(vec2 o) { return texture2D(tSrc, vUv + o * uTexel).rgb; }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void main() {
  vec3 a = S(vec2(-2.0, 2.0));
  vec3 b = S(vec2(0.0, 2.0));
  vec3 c = S(vec2(2.0, 2.0));
  vec3 d = S(vec2(-2.0, 0.0));
  vec3 e = S(vec2(0.0, 0.0));
  vec3 f = S(vec2(2.0, 0.0));
  vec3 g = S(vec2(-2.0, -2.0));
  vec3 h = S(vec2(0.0, -2.0));
  vec3 i = S(vec2(2.0, -2.0));
  vec3 j = S(vec2(-1.0, 1.0));
  vec3 k = S(vec2(1.0, 1.0));
  vec3 l = S(vec2(-1.0, -1.0));
  vec3 m = S(vec2(1.0, -1.0));
  vec3 res;
  if (uPrefilter > 0.5) {
    vec3 g0 = (j + k + l + m) * 0.25;
    vec3 g1 = (a + b + d + e) * 0.25;
    vec3 g2 = (b + c + e + f) * 0.25;
    vec3 g3 = (d + e + g + h) * 0.25;
    vec3 g4 = (e + f + h + i) * 0.25;
    float w0 = 0.5 / (1.0 + luma(g0));
    float w1 = 0.125 / (1.0 + luma(g1));
    float w2 = 0.125 / (1.0 + luma(g2));
    float w3 = 0.125 / (1.0 + luma(g3));
    float w4 = 0.125 / (1.0 + luma(g4));
    res = (g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / (w0 + w1 + w2 + w3 + w4);
    float br = max(res.r, max(res.g, res.b));
    float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
    soft = soft * soft / (4.0 * uKnee + 1e-4);
    res *= max(soft, br - uThreshold) / max(br, 1e-4);
  } else {
    res = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  gl_FragColor = vec4(res, 1.0);
}
`,Ws=`
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uRadius;
uniform float uWeight;
varying vec2 vUv;
void main() {
  vec2 d = uTexel * uRadius;
  vec3 s = texture2D(tSrc, vUv + vec2(-d.x, d.y)).rgb
    + texture2D(tSrc, vUv + vec2(0.0, d.y)).rgb * 2.0
    + texture2D(tSrc, vUv + d).rgb
    + texture2D(tSrc, vUv + vec2(-d.x, 0.0)).rgb * 2.0
    + texture2D(tSrc, vUv).rgb * 4.0
    + texture2D(tSrc, vUv + vec2(d.x, 0.0)).rgb * 2.0
    + texture2D(tSrc, vUv - d).rgb
    + texture2D(tSrc, vUv + vec2(0.0, -d.y)).rgb * 2.0
    + texture2D(tSrc, vUv + vec2(d.x, -d.y)).rgb;
  gl_FragColor = vec4(s * (uWeight / 16.0), 1.0);
}
`,Us=`
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform float uExposure;
uniform float uBloom;
uniform float uTime;
uniform float uAspect;
uniform float uVignette;
uniform float uBlack;
varying vec2 vUv;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 toSRGB(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
void main() {
  vec3 hdr = texture2D(tScene, vUv).rgb;
  vec3 bloom = texture2D(tBloom, vUv).rgb;
  vec3 c = max(hdr + bloom * uBloom - uBlack, 0.0);
  vec3 pc = 1.0 - exp(-c * uExposure);
  float L = max(c.r, max(c.g, c.b));
  vec3 hp = c * ((1.0 - exp(-L * uExposure)) / max(L, 1e-4));
  c = mix(hp, pc, 0.45);
  vec2 v = (vUv - 0.5) * vec2(uAspect, 1.0);
  c *= mix(1.0, smoothstep(1.2, 0.3, length(v)), uVignette);
  c = toSRGB(clamp(c, 0.0, 1.0));
  c += (hash12(gl_FragCoord.xy + fract(uTime * 7.0) * 131.0) - 0.5) * (1.6 / 255.0);
  gl_FragColor = vec4(c, 1.0);
}
`;var Gs=5,Fi=[1,.9,.68,.42,.2];function Ci(e){let t=e.getContext(),o=e.extensions;if(!o.has("EXT_color_buffer_float")&&!o.has("EXT_color_buffer_half_float"))return!1;let s=null,n=null,i=null;try{return s=t.createTexture(),n=t.createFramebuffer(),i=t.createRenderbuffer(),!s||!n||!i?!1:(t.bindTexture(t.TEXTURE_2D,s),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA16F,4,4,0,t.RGBA,t.HALF_FLOAT,null),t.bindRenderbuffer(t.RENDERBUFFER,i),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24||t.DEPTH_COMPONENT16,4,4),t.bindFramebuffer(t.FRAMEBUFFER,n),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,s,0),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,i),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE)}catch{return!1}finally{t.bindFramebuffer(t.FRAMEBUFFER,null),t.bindRenderbuffer(t.RENDERBUFFER,null),t.bindTexture(t.TEXTURE_2D,null),n&&t.deleteFramebuffer(n),i&&t.deleteRenderbuffer(i),s&&t.deleteTexture(s),e.resetState()}}function js(e,t,o=!1,s=!0){return new Qo(e,t,{type:s?$o:Ko,format:Yo,depthBuffer:o,stencilBuffer:!1,minFilter:It,magFilter:It,generateMipmaps:!1})}var Ce=class{constructor(t){this.renderer=t,this.hdr=!new URLSearchParams(location.search).has("ldr")&&Ci(t),this.hdr||console.warn("[glt] half-float render targets unavailable: 8-bit post targets"),this.camera=new be,this.scene=new ie;let o=new rt;o.setAttribute("position",new Et([-1,-1,0,3,-1,0,-1,3,0],3)),this.quad=new Ut(o),this.quad.frustumCulled=!1,this.scene.add(this.quad);let s={vertexShader:Fe,depthTest:!1,depthWrite:!1};this.downMat=new ht({...s,fragmentShader:Vs,uniforms:{tSrc:{value:null},uTexel:{value:new Dt},uPrefilter:{value:0},uThreshold:{value:this.hdr?1:.62},uKnee:{value:.3}},blending:oo}),this.upMat=new ht({...s,fragmentShader:Ws,uniforms:{tSrc:{value:null},uTexel:{value:new Dt},uRadius:{value:1},uWeight:{value:1}},blending:zt,transparent:!0}),this.compMat=new ht({...s,fragmentShader:Us,uniforms:{tScene:{value:null},tBloom:{value:null},uExposure:{value:.92},uBloom:{value:.4},uTime:{value:0},uAspect:{value:1},uVignette:{value:.4},uBlack:{value:6e-4}},blending:oo}),this.main=null,this.mips=[],this.cheap=!1}setCheap(t){t=!!t,t!==this.cheap&&(this.cheap=t,this.main&&this.setSize(this.main.width,this.main.height))}setSize(t,o){var c;(c=this.main)==null||c.dispose(),this.mips.forEach(a=>a.dispose()),this.main=js(t,o,!0,this.hdr),this.mips=[];let s=t,n=o,i=this.cheap?Gs-1:Gs;for(let a=0;a<i;a++){let l=this.cheap&&a===0?4:2;s=Math.max(1,Math.floor(s/l)),n=Math.max(1,Math.floor(n/l)),this.mips.push(js(s,n,!1,this.hdr))}this.compMat.uniforms.uAspect.value=t/o}begin(){let t=this.renderer;t.setRenderTarget(this.main),t.setClearColor(0,1),t.clear(!0,!0,!1)}_pass(t,o){this.quad.material=t,this.renderer.setRenderTarget(o),this.renderer.render(this.scene,this.camera)}end(t){let o=this.renderer,s=this.downMat.uniforms,n=this.main,i=this.mips.length,c=this.cheap?1:0;for(let r=0;r<i;r++){let h=this.cheap&&r===0?2:1;s.tSrc.value=n.texture,s.uTexel.value.set(h/n.width,h/n.height),s.uPrefilter.value=r===0?1:0,this._pass(this.downMat,this.mips[r]),n=this.mips[r]}let a=this.upMat.uniforms;for(let r=i-1;r>0;r--){let h=this.mips[r];a.tSrc.value=h.texture,a.uTexel.value.set(1/h.width,1/h.height),a.uWeight.value=Fi[r+c]??1,this._pass(this.upMat,this.mips[r-1])}let l=this.compMat.uniforms;l.tScene.value=this.main.texture,l.tBloom.value=this.mips[0].texture,l.uTime.value=t,this.quad.material=this.compMat,o.setRenderTarget(null),o.render(this.scene,this.camera)}};var vo=.75,ft=.1,Ie=.15,wo=ft-1.3,$t=.15,Ks=[.22,.68],$s=8,Ys=12,Ii=100,Zs=.7,Di=1,yo=[.06,.36],qi=300,Bi=250,Oi=10,De=class{constructor(t,{onTap:o,toView:s}={}){this.dom=t,this.onTap=o,this.toView=s||((n,i)=>[n,i]),this.azimuth=.35,this.pitch=$t,this.distance=20,this.baseDistance=20,this.zoom=1,this.vAz=0,this.vEl=0,this.autoRotate=!0,this.autoSpeed=.06,this.idle=0,this.pointers=new Map,this.pinchStart=0,this.zoomStart=1,this.taps=new Map,this.lookMode=!1,this.drag=null,this.skyZoom=1,this.skyZoomRange=[.3,1.9],this.skyZoomable=!1,this.pinchSky=!1,this.skyZoomStart=1,this.topBack=0,this.topPinch=0,this._wheel={t:-1/0,sky:!1},this._bind()}_bind(){let t=this.dom;t.addEventListener("pointerdown",s=>{var c;try{(c=t.setPointerCapture)==null||c.call(t,s.pointerId)}catch{}let[n,i]=this.toView(s.clientX,s.clientY);this.pointers.set(s.pointerId,{x:n,y:i}),this.taps.set(s.pointerId,{x:n,y:i,t:performance.now(),far:!1}),this.pointers.size===1?(this.drag={sx:n,sy:i,lock:null,mayLook:!0,grab:this.lookMode},this.vAz=0,this.vEl=0):(this._startPinch(),this._endDrag()),this.idle=0}),t.addEventListener("pointermove",s=>{let n=this.pointers.get(s.pointerId);if(!n)return;let[i,c]=this.toView(s.clientX,s.clientY),a=i-n.x,l=c-n.y;n.x=i,n.y=c;let r=this.taps.get(s.pointerId);if(r&&!r.far&&Math.hypot(i-r.x,c-r.y)>Oi&&(r.far=!0),this.pointers.size>=2){let d=this._pinchDist();this.pinchStart>0&&(this.pinchSky?this.skyZoom=W(this.skyZoomStart*(this.pinchStart/d),...this.skyZoomRange):this.zoom=W(this.zoomStart*(this.pinchStart/d),.55,1.8));return}let h=this.drag||={sx:i-a,sy:c-l,lock:null,mayLook:!1,grab:this.lookMode};this.idle=0;let u=a,f=l,w=i-h.sx,p=c-h.sy,g=Math.hypot(w,p);if(h.grab){if(!h.lock){if(g<Ys)return;u=w,f=p,h.lock="grab"}this._grabSky(u,f);return}if(h.lock)h.lock==="v"&&g<Ii&&Math.abs(p)<.5*Zs*Math.abs(w)&&(h.lock="h",u=w);else{if(g<Ys)return;u=w,f=p,h.lock=Math.abs(p)>Zs*Math.abs(w)?"v":"h"}let y=1/Math.max(320,Math.min(window.innerWidth,window.innerHeight));if(h.lock==="h"){this.vAz=-u*y*3.2,this.vEl=0,this.azimuth+=this.vAz;return}this.vAz=-u*y*3.2,this.azimuth+=this.vAz,this.vEl=-f*y*1.6,this._dragPitch(h,f,this.vEl)});let o=s=>{var i;if(!this.pointers.has(s.pointerId))return;let n=this.taps.get(s.pointerId);this.taps.delete(s.pointerId),this.pointers.delete(s.pointerId),s.type==="pointerup"&&n&&!n.far&&performance.now()-n.t<Bi&&((i=this.onTap)==null||i.call(this,n.x,n.y)),this.pointers.size>=2?this._startPinch():this.pinchStart=0,this.pointers.size===0&&this._endDrag()};t.addEventListener("pointerup",o),t.addEventListener("pointercancel",o),t.addEventListener("wheel",s=>{s.preventDefault();let n=performance.now(),i=this._wheel;n-i.t>qi&&(i.sky=this.lookMode&&this.skyZoomable),i.t=n;let c=Math.exp(s.deltaY*.0012);i.sky&&this.lookMode?this.skyZoom=W(this.skyZoom*c,...this.skyZoomRange):this.zoom=W(this.zoom*c,.55,1.8),this.idle=0},{passive:!1}),t.addEventListener("touchmove",s=>s.cancelable&&s.preventDefault(),{passive:!1})}_dragPitch(t,o,s){if(!t.mayLook||s>=0||this.pitch+s>=ft){this.pitch=W(this.pitch+s,Math.min(this.pitch,ft),vo);return}o*=1-Math.max(0,this.pitch-ft)/-s,this.pitch=Math.min(this.pitch,ft),this.lookMode=!0,t.grab=!0,t.lock="grab",this._grabSky(0,o)}_grabSky(t,o){let s=Di*this.skyZoom/Math.max(1,this._viewH()),n=this.look+this.elevation;this.vAz=t*s/Math.max(.4,Math.cos(n)),this.azimuth+=this.vAz,this.vEl=-o*s;let i=W(this.pitch+this.vEl,wo,Math.max(this.pitch,$t));this.vEl=i-this.pitch,this.pitch=i,this.lookMode=this.pitch<ft,this.lookMode||(this.vEl=0)}_startPinch(){this.pinchStart=this._pinchDist(),this.zoomStart=this.zoom,this.skyZoomStart=this.skyZoom,this.pinchSky=this.lookMode&&this.skyZoomable}_viewH(){let[,t]=this.toView(0,0),[,o]=this.toView(0,window.innerHeight),[,s]=this.toView(window.innerWidth,0);return Math.max(Math.abs(o-t),Math.abs(s-t))||window.innerHeight}_endDrag(){this.drag=null}_pinchDist(){let t=[...this.pointers.values()];return Math.hypot(t[0].x-t[1].x,t[0].y-t[1].y)||1}update(t){if(this.idle+=t,this.pointers.size===0){this.azimuth+=this.vAz;let s=this.lookMode?wo:Math.min(ft,this.pitch);this.pitch=W(this.pitch+this.vEl,s,vo),this.pitch<=s&&this.vEl<0&&(this.vEl=0),this.lookMode&&this.pitch>=ft&&(this.lookMode=!1,this.vEl=0);let n=Math.exp(-t*3.5);if(this.vAz*=n,this.vEl*=n,this.autoRotate&&this.idle>1.5){let i=W((this.idle-1.5)/2,0,1);this.azimuth+=this.autoSpeed*t*i}this.idle>$s&&this.pitch<$t&&(this.pitch+=($t-this.pitch)*(1-Math.exp(-t*.35))),this.idle>$s&&(this.skyZoom=Math.exp(Math.log(this.skyZoom)*Math.exp(-t*.7)))}this._settleSkyZoom(t);let o=this.baseDistance*this.zoom;this.distance+=(o-this.distance)*(1-Math.exp(-t*6))}_settleSkyZoom(t){if(this.skyZoom===1)return;let o=Math.log(this.skyZoom),s=W((this.look-yo[0])/(yo[1]-yo[0]),0,1),n=s*s*(3-2*s),[i,c]=this.skyZoomRange;o=W(o,Math.log(i)*n,Math.log(c)*n),this.lookMode||(o*=Math.exp(-t*5)),this.skyZoom=Math.abs(o)<1e-4?1:Math.exp(o)}get elevation(){let t=ft-this.pitch;return t<=0?this.pitch:ft-Ie*(1-Math.exp(-t/Ie))}set elevation(t){this.pitch=W(t,wo,vo),this.lookMode=this.pitch<ft}get look(){let t=ft-this.pitch;return t<=0?0:t-Ie*(1-Math.exp(-t/Ie))}resetLook(){this.skyZoom=1,this.pinchSky=!1,this.pitch<$t&&(this.pitch=$t,this.vEl=0),this.lookMode=!1}apply(t,o){let s=this.elevation,n=Math.cos(s),i=ut(Ks[0],Ks[1],s),c=this.distance*(1+this.topBack*i)+Math.max(0,this.baseDistance-this.distance)*this.topPinch*i;t.position.set(o.x+c*n*Math.sin(this.azimuth),o.y+c*Math.sin(s),o.z+c*n*Math.cos(this.azimuth)),t.lookAt(o);let a=this.look;a>0&&t.rotateX(a)}};var Xs=new k(0,4.8,0),Ni=7.4,Vi={low:.45},Yt={low:{capacity:1e5,density:.7},full:{capacity:13e4,density:1}},_o={high:"medium",medium:"low"},Wi=25;function Z(e,t,o,s){e.setAttribute(t,new ae(o,s))}var Nt=e=>e.map(t=>new k(...t)),Qs=.12,fe=40,Js=[.3,.55],Ui=64,tn=[.3,.6],en={wide:.38,portrait:0},on={wide:0,portrait:.65},sn=[12,70],Gi=new k(0,6.4,0),nn=5.6,ji=.8,qe=class{constructor(t,o={}){var r;this.canvas=t,this.opts=o,this.params=new URLSearchParams(location.search);let s=Lt[this.params.get("q")]||Lt[o.quality];this.quality=s||this._autoQuality(),this._tierLocked=!!s,this._dprCap=1/0,this._ft=1e3/60,this._slowFor=0,this._stepAt=-1/0,this._stepFt=0;let n=this.params.get("theme");this.themeId=st[n]?n:st[o.theme]?o.theme:"gilded",this.time=Number(this.params.get("t")||0),this.introTime=this.time,this.frozen=this.params.has("still"),this.waiting=!!o.gate&&!this.params.has("t")&&!this.params.has("nogate"),this.scatterTarget=0,this.scatter=0,this.pulse=new Te(0,0,0,-1),this.listeners={},this._contextLost=!1,this._contextLostCount=0,this._contextLostTimer=0,this.renderer=this._createRenderer(t),(r=window.__gltDiag)==null||r.mark("renderer"),t.addEventListener("webglcontextlost",h=>{var u,f;h.preventDefault(),this._contextLost=!0,this._contextLostCount++,(f=(u=window.__gltDiag)==null?void 0:u.push)==null||f.call(u,"error","webglcontextlost (#"+this._contextLostCount+", frames="+(this._frames||0)+")"),clearTimeout(this._contextLostTimer),this._frames>0&&(this._contextLostTimer=setTimeout(()=>{var w,p;this._contextLost&&((p=(w=window.__gltDiag)==null?void 0:w.onContextLost)==null||p.call(w))},3500))}),t.addEventListener("webglcontextrestored",()=>{var h,u,f,w,p,g,y;clearTimeout(this._contextLostTimer),this._contextLost=!1,(u=(h=window.__gltDiag)==null?void 0:h.push)==null||u.call(h,"mark","contextrestored"),(w=(f=window.__gltDiag)==null?void 0:f.onContextRestored)==null||w.call(f),(p=this.post)==null||p.setSize(this.u.u_res.value.x||1,this.u.u_res.value.y||1);for(let d of["u_glyphs","u_note","u_scenes"])(y=(g=this.u)==null?void 0:g[d])!=null&&y.value&&(this.u[d].value.needsUpdate=!0)}),this.renderer.autoClear=!1,this.renderer.outputColorSpace=Zo,this.renderer.toneMapping=jo,this.camera=new os(40,1,.1,500),this.scene=new ie,this.post=new Ce(this.renderer),this.orbit=new De(t,{onTap:(h,u)=>this._tap(h,u),toView:(h,u)=>this.toView(h,u)}),this.params.has("az")&&(this.orbit.azimuth=Number(this.params.get("az"))),this.params.has("el")&&(this.orbit.elevation=Number(this.params.get("el"))),this.params.has("zoom")&&(this.orbit.zoom=Number(this.params.get("zoom"))),this._frustum=new ts,this._crown=new Jo(Gi.clone(),nn),this._pv=new ke,this._homeEl=this.orbit.elevation,this._stage=null,this._initUniforms(),this._initGlyphs(),this.params.has("bloom")&&(this.post.compMat.uniforms.uBloom.value=Number(this.params.get("bloom"))),this.post.setCheap(this.quality.id==="low"),this.debugNoScene=this.params.get("layers")==="sky",this._initSky(),this._build();let i=this.params.get("meteor");this.meteors=new Pe(this.u,{force:i===null?null:W(Number(i)||.45,0,1)}),this.scene.add(this.meteors.object),this._resize(),this._initFireworks();let{innerWidth:c,innerHeight:a}=window;window.addEventListener("resize",()=>{({innerWidth:c,innerHeight:a}=window),this._resize()});let l=()=>{(c!==window.innerWidth||a!==window.innerHeight)&&window.dispatchEvent(new Event("resize"))};if(navigator.standalone||matchMedia("(display-mode: standalone)").matches)for(let h of[400,900,1500,3e3])setTimeout(l,h);document.addEventListener("visibilitychange",l),this.clock=new ns,this._loop=this._loop.bind(this),requestAnimationFrame(this._loop)}_createRenderer(t){var i,c,a,l;let o={canvas:t,antialias:!1,alpha:!1},s=null;try{return new Re({...o,powerPreference:"high-performance"})}catch(r){s=r,(c=(i=window.__gltDiag)==null?void 0:i.push)==null||c.call(i,"warn","WebGLRenderer(high-performance) failed, retrying default: "+((r==null?void 0:r.message)||r))}try{return new Re(o)}catch(r){(l=(a=window.__gltDiag)==null?void 0:a.push)==null||l.call(a,"warn","WebGLRenderer(default) failed, trying bare webgl2: "+((r==null?void 0:r.message)||r))}let n=t.getContext("webgl2",{antialias:!1,alpha:!1})||t.getContext("webgl2");if(n)return new Re({...o,context:n});throw s}on(t,o){(this.listeners[t]||=[]).push(o)}_emit(t,...o){(this.listeners[t]||[]).forEach(s=>s(...o))}get turned(){return document.body.classList.contains("fake-landscape")}viewSize(){let t=window.innerWidth,o=window.innerHeight;return this.turned?{w:o,h:t}:{w:t,h:o}}toView(t,o){return this.turned?[o,window.innerWidth-t]:[t,o]}_isMobile(){return matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<760}_autoQuality(){return this._isMobile()?Lt.medium:Lt.high}_initUniforms(){let t=st[this.themeId];this.pal=Nt(t.palette),this.lanTop=Nt(t.lanTop),this.lanBot=Nt(t.lanBot),this.flake=new k(...t.flake),this.targets={pal:Nt(t.palette),lanTop:Nt(t.lanTop),lanBot:Nt(t.lanBot),flake:new k(...t.flake),lanLight:t.lanLight,multi:t.hues?1:0},this.u={u_time:{value:0},u_pixelScale:{value:800},u_sizeBoost:{value:this.quality.sizeBoost},u_dpr:{value:1},u_grow:{value:0},u_diskIn:{value:0},u_fade:{value:0},u_scatter:{value:0},u_flow:{value:0},u_ignite:{value:0},u_wind:{value:0},u_res:{value:new Dt(1,1)},u_pal:{value:this.pal},u_lanTop:{value:this.lanTop},u_lanBot:{value:this.lanBot},u_lanLight:{value:t.lanLight},u_flake:{value:this.flake},u_hues:{value:Nt(t.hues||t.palette)},u_hueMix:{value:new Dt(...t.hueMix||[.1,1.4])},u_multi:{value:t.hues?1:0},u_pulse:{value:this.pulse},u_glyphs:{value:null},u_note:{value:null},u_scenes:{value:null},u_sceneInk:{value:new Float32Array(gs)},u_skyRot:{value:0},u_bandFrame:{value:new Xo().set(...(([o,s,n])=>[o[0],s[0],n[0],o[1],s[1],n[1],o[2],s[2],n[2]])(Es()))},u_skyDim:{value:1},u_skyMag:{value:1},u_treeDim:{value:1}}}_initGlyphs(){var b,P,z;let o=document.createElement("canvas");o.width=128*ce.length,o.height=128;let s=new Se(o);s.generateMipmaps=!0,s.minFilter=xe,s.magFilter=It,this.u.u_glyphs.value=s;let n=document.createElement("canvas"),i=[...le.text],c=v=>v==="\u2661"?128:224;n.width=256,n.height=i.reduce((v,x)=>v+c(x),0);let a=new Se(n);a.generateMipmaps=!0,a.minFilter=xe,a.magFilter=It,a.anisotropy=4,this.u.u_note.value=a;let l=null,r=0,h=()=>{clearTimeout(r),r=setTimeout(()=>requestAnimationFrame(()=>{if(!l){let v=document.createElement("canvas");v.width=v.height=lo.size,l=new Se(v),l.generateMipmaps=!0,l.minFilter=xe,l.magFilter=It,l.anisotropy=4}vs(l.image.getContext("2d")),l.needsUpdate=!0,this.u.u_scenes.value=l}),120)},u=v=>`${v}px "Zhi Mang Xing", "Kaiti SC", "STKaiti", "KaiTi", serif`,f=v=>`${v}px "Ma Shan Zheng", "Kaiti SC", "STKaiti", "KaiTi", serif`,w={brush:!((b=document.fonts)!=null&&b.load),note:!((P=document.fonts)!=null&&P.load)},p=(v,x,T,S)=>{v.beginPath(),v.moveTo(x,T+S*.92),v.bezierCurveTo(x-S*.28,T+S*.62,x-S*1.08,T+S*.22,x-S*1,T-S*.3),v.bezierCurveTo(x-S*.94,T-S*.86,x-S*.2,T-S*.96,x,T-S*.42),v.bezierCurveTo(x+S*.2,T-S*.96,x+S*.94,T-S*.86,x+S*1,T-S*.3),v.bezierCurveTo(x+S*1.08,T+S*.22,x+S*.28,T+S*.62,x,T+S*.92),v.closePath(),v.fill()},g=()=>{let v=o.getContext("2d");v.clearRect(0,0,o.width,o.height),v.fillStyle="#fff",v.textAlign="center",v.textBaseline="middle",v.font=u(Math.round(128*.8)),w.brush&&[...ce].forEach((S,D)=>v.fillText(S,128*(D+.5),128*.53)),s.needsUpdate=!0;let x=n.getContext("2d");x.fillStyle="#000",x.fillRect(0,0,n.width,n.height),x.textAlign="center",x.textBaseline="middle",x.font=f(200),x.lineWidth=12,x.lineJoin="round";let T=0;for(let S of i){let D=c(S);S==="\u2661"?(x.fillStyle="#0f0",p(x,n.width*.5,T+D*.5,50)):w.note&&(x.fillStyle=x.strokeStyle="#f00",x.strokeText(S,n.width*.5,T+D*.53),x.fillText(S,n.width*.5,T+D*.53)),T+=D}a.needsUpdate=!0,w.brush&&h()};if(g(),!((z=document.fonts)!=null&&z.load))return;let y={brush:['96px "Zhi Mang Xing"',ce+Pt.join("")],note:['96px "Ma Shan Zheng"',le.text.replace("\u2661","")]},d=()=>{for(let v of Object.keys(y))w[v]||document.fonts.load(...y[v]).then(x=>{w[v]||!x.length||(w[v]=!0,g())},()=>{w[v]||(w[v]=!0,g())})};d(),document.fonts.ready.then(d),document.readyState!=="complete"&&window.addEventListener("load",d,{once:!0})}_initFireworks(){Promise.resolve(this.opts.later).then(()=>import("./fireworks-ZAPNYWP4.js")).then(({Fireworks:t})=>{let o=Yt[this.quality.id]??Yt.full,s=new t({...o,dpr:this.u.u_dpr.value});return s.setPalette(st[this.themeId].fireworks),s.object.frustumCulled=!1,(this.renderer.compileAsync?this.renderer.compileAsync(s.object,this.camera,this.scene):Promise.resolve()).catch(()=>{}).then(()=>{s.setQuality(Yt[this.quality.id]??Yt.full),s.setDpr(this.u.u_dpr.value),this.scene.add(s.object),this.fireworks=s,this._emit("fireworksready",s)})}).catch(t=>console.warn("fireworks unavailable:",t.message))}_material(t,o,s={}){return new ht({uniforms:this.u,vertexShader:t,fragmentShader:o,blending:zt,transparent:!0,depthTest:!0,depthWrite:!1,...s})}_initSky(){let t=st[this.themeId];this.skyUniforms={u_invViewProj:{value:new ke},u_camPos:{value:new k},u_skyTop:{value:new k(...t.skyTop)},u_skyHorizon:{value:new k(...t.skyHorizon)},u_horizonGlow:{value:new k(...t.horizonGlow)},u_band:{value:new k(...t.band)},u_time:this.u.u_time,u_fade:this.u.u_fade,u_bandFrame:this.u.u_bandFrame,u_skyRot:this.u.u_skyRot,u_floorSee:this.u.u_floorSee||={value:0},u_lmc:{value:new k(...fo()[0])},u_smc:{value:new k(...fo()[1])}},this.skyTargets={u_skyTop:new k(...t.skyTop),u_skyHorizon:new k(...t.skyHorizon),u_horizonGlow:new k(...t.horizonGlow),u_band:new k(...t.band)};let o=new rt;o.setAttribute("position",new Et([-1,-1,0,3,-1,0,-1,3,0],3));let s=new Ut(o,new ht({uniforms:this.skyUniforms,vertexShader:Fe,fragmentShader:Ns,depthTest:!1,depthWrite:!1}));s.frustumCulled=!1,this.skyScene=new ie,this.skyScene.add(s),this.skyCam=new be;let n=performance.now();this.starNames=new Ae(this),performance.measure("glt:star-names",{start:n,end:performance.now()})}_build(){var P;for(let z of this._layers||[])this.scene.remove(z),(P=z.geometry)==null||P.dispose();this._layers=[];let t=Math.min(this.quality.density,Vi[this.quality.id]??1/0),o=performance.now(),s=ds({density:t});performance.measure("glt:tree",{start:o,end:performance.now()}),o=performance.now();let n=ys({density:t});performance.measure("glt:scenery",{start:o,end:performance.now()});let i=(z,v,x=es)=>{let T=new x(z,v);return T.frustumCulled=!1,this.scene.add(T),this._layers.push(T),T};this.mainMat||=this._material(Ls,Ps);let c=new rt;Z(c,"position",n.main.pos,3),Z(c,"aA",n.main.a,4),Z(c,"aB",n.main.b,4),i(c,this.mainMat),this.treeMat||=this._material(Hs,As);let a=new rt;Z(a,"position",s.points.pos,3),Z(a,"aScatter",s.points.scatter,3),Z(a,"aA",s.points.a,4),Z(a,"aB",s.points.b,4),Z(a,"aLa",s.points.la,3),Z(a,"aLb",s.points.lb,3),i(a,this.treeMat);let l=s.counts.lanterns,r=new Float32Array(l*6),h=new Float32Array(l*8),u=new Float32Array(l*2),f=new ae(new Float32Array(l*8),4).setUsage(Ee),w=new ae(new Float32Array(Math.max(l,1)*4),4).setUsage(Ee);for(let z=0;z<l;z++)for(let v=0;v<2;v++)r.set(s.lanterns.pos.subarray(z*3,z*3+3),(z*2+v)*3),h.set(s.lanterns.l.subarray(z*4,z*4+4),(z*2+v)*4),u[z*2+v]=v;this.threadMat||=this._material(Ds,qs);let p=new rt;Z(p,"position",r,3),Z(p,"aL",h,4),Z(p,"aEnd",u,1),p.setAttribute("aSw",f),i(p,this.threadMat,Me),this.lanternMat||=new ht({uniforms:this.u,vertexShader:Cs,fragmentShader:Is,transparent:!1,depthTest:!0,depthWrite:!0,blending:Uo,blendEquation:Go,blendSrc:so,blendDst:no,blendSrcAlpha:so,blendDstAlpha:no});let g=new rt;Z(g,"position",s.lanterns.pos,3),Z(g,"aScatter",s.lanterns.scatter,3),Z(g,"aL",s.lanterns.l,4),Z(g,"aT",s.lanterns.t,4),g.setAttribute("aSw",w);let y=new ae(new Uint16Array(Math.max(l,1)),1);y.setUsage(Ee);for(let z=0;z<l;z++)y.array[z]=z;g.setIndex(y),g.setDrawRange(0,l),i(g,this.lanternMat),this.lanternGeo=g,this.lanternCenters=s.lanterns.center,this.lanternScatter=s.lanterns.scatter,this.lanternOrder=Array.from({length:l},(z,v)=>v),this.lanternDepth=new Float32Array(l),this._initSwing(s.lanterns,w,f),this.skyStarMat||=this._material(Bs,Os);let d=Ts(),b=new rt;Z(b,"position",new Float32Array(d.count*3),3),Z(b,"aD",d.d,3),Z(b,"aM",d.m,1),Z(b,"aC",d.c,3),i(b,this.skyStarMat).renderOrder=-1,this.counts={...s.counts,floor:n.main.pos.length/3},this.particleCount=n.main.pos.length/3+s.points.pos.length/3+l+d.count,console.log("[glt] q="+this.quality.id+" counts "+JSON.stringify(this.counts)+" total "+this.particleCount)}_initSwing(t,o,s){let n=t.l.length/4,i=this.swing,c=new Float32Array(n*6);i&&i.n===n&&c.set(i.st);let a=new Float32Array(n*5),l=r=>{let h=Math.sin(r*127.1+311.7)*43758.5453;return h-Math.floor(h)};for(let r=0;r<n;r++){let h=t.pos[r*3],u=t.pos[r*3+2],f=Math.hypot(h,u)||1,w=t.l[r*4],p=t.l[r*4+1];a.set([h/f,u/f,f,2.7/Math.sqrt(w+.49*p+.3),(.8+.45*l(r))/(.75+.3*p)],r*5)}this.swing={n,st:c,info:a,lSw:o,tSw:s,spin:0,lastAz:null}}_swing(t){let o=this.swing;if(!o||t<=0)return;let s=this.orbit.azimuth;o.lastAz===null&&(o.lastAz=s);let n=-(s-o.lastAz)/t;o.lastAz=s,o.spin+=(W(n,-14,14)-o.spin)*(1-Math.exp(-t*12));let i=o.spin,c=1-this.scatter,{st:a,info:l,n:r}=o,h=o.lSw.array,u=o.tSw.array,f=t>.02?2:1,w=t/f;for(let p=0;p<r;p++){let g=p*6,y=p*5,d=l[y],b=l[y+1],P=l[y+2],z=l[y+3],v=l[y+4],x=.5*Math.tanh(.0075*i*i*P*v/.5)*c,T=-.5*Math.tanh(.032*i*P*v/.5)*c,S=.16;for(let J=0;J<f;J++)a[g+1]+=(z*z*(x-a[g])-2*S*z*a[g+1])*w,a[g]+=a[g+1]*w,a[g+3]+=(z*z*(T-a[g+2])-2*S*z*a[g+3])*w,a[g+2]+=a[g+3]*w;let D=d*a[g]+b*a[g+2],C=b*a[g]-d*a[g+2],R=d*a[g+1]+b*a[g+3],N=b*a[g+1]-d*a[g+3],V=.35*D-.22*R,nt=.35*C-.22*N;h[p*4]=D,h[p*4+1]=C,h[p*4+2]=V,h[p*4+3]=nt;for(let J=0;J<2;J++)u[p*8+J*4]=D,u[p*8+J*4+1]=C}o.lSw.needsUpdate=!0,o.tSw.needsUpdate=!0}_updateSky(t){var r;let o=_s[this.camera.aspect<.8?"portrait":"landscape"];this.u.u_skyRot.value=-(o-Ot.facing)*(Math.PI/180);let s=!!((r=this.fireworks)!=null&&r.showPlaying);s&&!this._showSeen&&this.orbit.resetLook(),this._showSeen=s;let n=s?.35:1;this.u.u_skyDim.value+=(n-this.u.u_skyDim.value)*(1-Math.exp(-t*1.5));let i=this.orbit.elevation;this.u.u_floorSee.value=ut(Js[0],Js[1],i);let c=this.portrait?fe+(Ui-fe)*ut(tn[0],tn[1],i):fe;{let h=Math.tan(xt.degToRad(fe)/2),u=Math.tan(xt.degToRad(sn[0])/2)/Math.min(1,this.camera.aspect);this.orbit.skyZoomRange=[u/h,Math.tan(xt.degToRad(sn[1])/2)/h]}let a=this.orbit.skyZoom;a!==1&&(c=xt.radToDeg(2*Math.atan(Math.tan(xt.degToRad(c)/2)*a))),Math.abs(c-this.camera.fov)>.001&&(this.camera.fov=c,this.camera.updateProjectionMatrix(),this.u.u_pixelScale.value=this.u.u_res.value.y/(2*Math.tan(xt.degToRad(c)/2))),this.u.u_skyMag.value=1/a;let l=this.orbit;l.lookMode?(this._pv.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse),this._frustum.setFromProjectionMatrix(this._pv),this._crown.radius=nn+(l.skyZoomable?0:ji),l.skyZoomable=!this._frustum.intersectsSphere(this._crown)):l.skyZoomable=!1,this.starNames.update(t)}_sortLanterns(){let t=this.lanternDepth.length;if(!t)return;let o=this.camera.matrixWorldInverse.elements,s=this.lanternCenters,n=this.lanternScatter,i=this.scatter;for(let l=0;l<t;l++){let r=s[l*3]+(n[l*3]-s[l*3])*i,h=s[l*3+1]+(n[l*3+1]-s[l*3+1])*i,u=s[l*3+2]+(n[l*3+2]-s[l*3+2])*i;this.lanternDepth[l]=o[2]*r+o[6]*h+o[10]*u+o[14]}this.lanternOrder.sort((l,r)=>this.lanternDepth[l]-this.lanternDepth[r]);let c=this.lanternGeo.index,a=!1;for(let l=0;l<t;l++)c.array[l]!==this.lanternOrder[l]&&(c.array[l]=this.lanternOrder[l],a=!0);a&&(c.needsUpdate=!0)}_resize(){var u;let{w:t,h:o}=this.viewSize(),s=Math.min(window.devicePixelRatio||1,this.quality.maxDpr,this._dprCap);s>1.3&&!this._tierLocked&&(s=Math.min(s,Math.max(1.3,Math.sqrt(3e6/(t*o))))),this._dpr=s;let n=1;this.params.has("ss")?n=Number(this.params.get("ss"))||1:this.quality.id==="high"&&s<1.3&&!this._ssOff&&(n=Math.min(2,Math.sqrt(6e6/(t*o*s*s))),n<1.3&&(n=1)),this._ss=n,this.renderer.setPixelRatio(s),this.renderer.setSize(t,o,!1);let i=Math.round(t*s*n),c=Math.round(o*s*n);this.post.setSize(i,c),this.camera.aspect=t/o,this.shortLand=t>o&&o<500,this.shortLand?this.camera.setViewOffset(t,o,-Qs*t*(this._shiftK??1),0,t,o):this.camera.clearViewOffset(),this.camera.updateProjectionMatrix(),this.u.u_pixelScale.value=c/(2*Math.tan(xt.degToRad(this.camera.fov)/2));let a=Math.tan(xt.degToRad(fe)/2);this.u.u_dpr.value=s*n,this.u.u_res.value.set(i,c),(u=this.fireworks)==null||u.setDpr(s*n);let l=t/o,r=l<.8?12.6:14.4,h=l<.8?11.4:17;this.orbit.baseDistance=Math.max(r/(2*a),h/(2*a*l)),this._sized||(this.orbit.distance=this.orbit.baseDistance*this.orbit.zoom,this._sized=!0),this.portrait=l<.8,this.orbit.topBack=this.portrait?en.portrait:en.wide,this.orbit.topPinch=this.portrait?on.portrait:on.wide}setTheme(t){var s;if(!st[t])return;this.themeId=t;let o=st[t];o.palette.forEach((n,i)=>this.targets.pal[i].set(...n)),o.lanTop.forEach((n,i)=>this.targets.lanTop[i].set(...n)),o.lanBot.forEach((n,i)=>this.targets.lanBot[i].set(...n)),this.targets.flake.set(...o.flake),this.targets.lanLight=o.lanLight,this.targets.multi=o.hues?1:0,o.hues&&(o.hues.forEach((n,i)=>this.u.u_hues.value[i].set(...n)),this.u.u_hueMix.value.set(...o.hueMix)),(s=this.fireworks)==null||s.setPalette(o.fireworks);for(let n of Object.keys(this.skyTargets)){let i=n.replace("u_","");this.skyTargets[n].set(...o[i])}}stageCamera(t){let o=this.orbit;this._stage=t?{t:0,zoom:o.zoom,el:o.elevation}:null}_stageFrame(t){let o=this._stage,s=o?0:1;if(this.shortLand&&(this._shiftK??1)!==s){let c=this._shiftK??1;this._shiftK=Math.abs(s-c)<.002?s:c+(s-c)*(1-Math.exp(-t*3));let{w:a,h:l}=this.viewSize();this.camera.setViewOffset(a,l,-Qs*a*this._shiftK,0,a,l),this.camera.updateProjectionMatrix()}if(!o)return;let n=this.orbit;o.t+=t;let i=io(W(o.t/1,0,1));if(i<1)n.zoom=o.zoom+(1-o.zoom)*i,n.elevation=o.el+(this._homeEl-o.el)*i;else{let c=1-Math.exp(-t*5);n.zoom=W(n.zoom+(1-n.zoom)*c,.94,1.06),n.elevation=W(n.elevation+(this._homeEl-n.elevation)*c,this._homeEl-.05,this._homeEl+.05)}n.vEl=0,n.distance=n.baseDistance*n.zoom}distanceTo(t){return this.camera.position.distanceTo(t)}panFor(t){let o=t.clone().project(this.camera);return Math.max(-1,Math.min(1,o.x))}setScatter(t){this.scatterTarget=t?1:0}setQuality(t){let o=t==="auto"||!Lt[t];if(o&&!this._tierLocked)return!1;this._tierLocked=!o,this._ssOff=!1,this._dprCap=1/0,this._autoStop=!1,this._stepFt=0,this._lastStep=null,this._slowFor=0,this._stepAt=performance.now();let s=o?this._autoQuality():Lt[t];return s!==this.quality?this._applyQuality(s):this._resize(),this._emit("qualitychange",{id:this.quality.id,auto:!1}),!0}_applyQuality(t){var o;this.quality=t,(o=this.fireworks)==null||o.setQuality(Yt[t.id]??Yt.full),this.u.u_sizeBoost.value=t.sizeBoost,this.post.setCheap(t.id==="low"),this._build(),this._resize()}stats(){var s,n;let t=(n=(s=this.fireworks)==null?void 0:s.stats)==null?void 0:n.call(s),o=t&&t.busyFor>0?t.used:0;return{quality:this.quality.id,particles:this.particleCount+o,fps:Math.round(1e3/this._ft)}}start(){this.waiting&&(this.waiting=!1,this.introTime=0,this._emit("introstart"))}replayIntro(){this.introTime=0,this._introDone=!1,this._revealSent=!1,this._emit("introstart")}_hitsTree(t){if(this.scatter>.5)return!1;let{cy:o,rx:s,ry:n}=H,i=t.origin,c=t.direction,a=i.x/s,l=(i.y-o)/n,r=i.z/s,h=c.x/s,u=c.y/n,f=c.z/s,w=h*h+u*u+f*f,p=2*(a*h+l*u+r*f),g=a*a+l*l+r*r-1;if(p*p-4*w*g>0&&-p>0)return!0;let y=new k,d=new k;return t.distanceSqToSegment(new k(0,0,0),new k(0,3.2,0),d,y),d.distanceTo(y)<.7}_tap(t,o){var r,h;if(this.tapAllowed&&!this.tapAllowed())return;let{w:s,h:n}=this.viewSize(),i=new Dt(t/s*2-1,-(o/n)*2+1),c=new ss;if(c.setFromCamera(i,this.camera),(r=this.figures)!=null&&r.tapped(i)){this._emit("tap",{x:t,y:o,ndc:i,onFigures:!0});return}let a=this._hitsTree(c.ray),l=new k;a?(c.ray.closestPointToPoint(Xs,l),this.pulse.set(l.x,l.y,l.z,0)):(h=this.fireworks)==null||h.launchAtScreen(i.x,i.y,this.camera),this._emit("tap",{x:t,y:o,ndc:i,point:l,onTree:a})}_watchSpeed(t){if(!(t>0&&t<250)||document.hidden||(this._ft+=(t-this._ft)*(1-Math.exp(-t/500)),this.waiting||this.frozen||this._autoStop||this._frames<90))return;this._slowFor=this._ft>Wi?this._slowFor+t:0;let o=performance.now();if(this._slowFor<3e3||o-this._stepAt<1e4)return;let s=!1;if(this._stepFt&&this._ft>this._stepFt*.9){if(this._lastStep==="tier"||this._tierLocked||!_o[this.quality.id]||!this._introDone){this._autoStop=!0,console.log("[glt] auto quality: the last step did not help, frame rate looks capped; stopping");return}s=!0}let n=this.quality.id,i=s?this._stepTier():this._stepDown();this._lastStep=i,i&&(this._stepAt=o,this._stepFt=this._ft,this._slowFor=0,console.log(`[glt] auto quality: ${i} at ${this._ft.toFixed(1)} ms -> ${this.quality.id}, dpr ${this._dpr}, ss ${this._ss.toFixed(2)}`),this.quality.id!==n&&this._emit("qualitychange",{id:this.quality.id,auto:!0}))}_stepDown(){return this._ss>1&&!this._ssOff&&!this.params.has("ss")?(this._ssOff=!0,this._resize(),"supersampling off"):this._introDone?this._dpr>1.01?(this._dprCap=this._dpr>1.6?1.5:1,this._resize(),"pixel ratio"):this._stepTier():null}_stepTier(){return this._tierLocked||!_o[this.quality.id]?null:(this._applyQuality(Lt[_o[this.quality.id]]),"tier")}_loop(t=performance.now()){var h,u,f,w;if(requestAnimationFrame(this._loop),this._contextLost||this.renderer.getContext().isContextLost())return;let o=this._lastFrame?t-this._lastFrame:0;this._lastFrame=t;let s=Math.min(this.clock.getDelta(),.05);this.frozen||(this.time+=s,this.waiting||(this.introTime+=s));let n=this.introTime,i=this.u;i.u_time.value=this.time,i.u_fade.value=ut(0,1.6,n),i.u_diskIn.value=as((n-.2)/2.6),i.u_grow.value=io((n-1.1)/4.6),i.u_ignite.value=W((n-5.5)/.8,0,1.2),i.u_flow.value=ut(5.8,8,n),!this._introDone&&n>Ni&&(this._introDone=!0,this._emit("introdone")),!this._revealSent&&n>6.1&&(this._revealSent=!0,this._emit("reveal")),n<.05&&(this._introDone=!1,this._revealSent=!1);let c=1-Math.exp(-s*2.2);this.scatter+=(this.scatterTarget-this.scatter)*(1-Math.exp(-s*1.4)),i.u_scatter.value=this.scatter;let a=this.targets;this.pal.forEach((p,g)=>p.lerp(a.pal[g],c)),this.lanTop.forEach((p,g)=>p.lerp(a.lanTop[g],c)),this.lanBot.forEach((p,g)=>p.lerp(a.lanBot[g],c)),this.flake.lerp(a.flake,c),i.u_lanLight.value+=(a.lanLight-i.u_lanLight.value)*c,i.u_multi.value+=(a.multi-i.u_multi.value)*c;for(let p of Object.keys(this.skyTargets))this.skyUniforms[p].value.lerp(this.skyTargets[p],c);i.u_wind.value=.5+.5*Math.sin(this.time*.13)*Math.sin(this.time*.07),this.pulse.w>=0&&(this.pulse.w+=s,this.pulse.w>3.5&&(this.pulse.w=-1)),this.orbit.update(this.frozen?0:s),this._stageFrame(this.frozen?0:s),this.orbit.apply(this.camera,Xs),this.camera.updateMatrixWorld(),this._updateSky(this.frozen?0:s),this._swing(this.frozen?0:s),this._sortLanterns();let l=new ke().multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse);this.skyUniforms.u_invViewProj.value.copy(l).invert(),this.skyUniforms.u_camPos.value.copy(this.camera.position),(h=this.fireworks)==null||h.update(this.time,this.camera,this.u.u_pixelScale.value),this.meteors.update(this.time,this.camera,{live:this._revealSent,quiet:!!((u=this.fireworks)!=null&&u.showPlaying)||this.orbit.pointers.size>0,frozen:this.frozen});let r=performance.now();if(this.post.begin(),this.renderer.render(this.skyScene,this.skyCam),this.debugNoScene||this.renderer.render(this.scene,this.camera),this.post.end(this.time),!(this._contextLost||this.renderer.getContext().isContextLost())&&(this._frames=(this._frames||0)+1,this._frames===1&&((f=window.__gltDiag)==null||f.mark("firstframe"),!this.waiting&&!this.frozen&&((w=window.__gltDiag)==null||w.mark("intro"))),this._frames<=2&&performance.measure("glt:render"+this._frames,{start:r,end:performance.now()}),this._frames===2&&this._emit("firstframe"),this._watchSpeed(o),this.params.has("fps"))){let p=performance.now();this._frames===30&&(this._fpsStart=p),this._frames===270&&console.log("[glt] avg frame ms "+((p-this._fpsStart)/240).toFixed(2))}}};var xo=new URLSearchParams(location.search),Ki=e=>new Promise(t=>setTimeout(t,e)),$i=200*1024,Ht=null;function At(){if(Ht!==null)return Ht;if(xo.has("slow"))return Ht=!0;let e="glt.slow",t=0,o=1/0,s=0;try{for(let n of performance.getEntriesByType("resource"))!(n.transferSize>1e3)||!n.responseEnd||!/\.(js|woff2)(\?|$)/.test(n.name)||(t+=n.transferSize,o=Math.min(o,n.startTime),s=Math.max(s,n.responseEnd))}catch{}Ht=!1;try{t>6e4?(Ht=t/Math.max(1,s-o)*1e3<$i,Ht?localStorage.setItem(e,String(Date.now())):localStorage.removeItem(e)):Ht=Date.now()-Number(localStorage.getItem(e)||0)<6*36e5}catch{}return Ht}var pe=null;function rn(){return pe||(pe=new Promise(e=>{try{let t=document.createElement("link");t.rel="stylesheet",t.href=new URL("../fonts/fonts-more.css",import.meta.url).href,t.onload=t.onerror=()=>e(),(document.head||document.documentElement).appendChild(t)}catch{e()}}),pe)}function me(){return rn().then(()=>document.fonts.load('400 14px "LXGW WenKai"',"\u663E\u793A")).then(e=>e.length&&document.body.classList.remove("fonts-late")).catch(()=>{})}function ln(){return me().then(()=>document.fonts.load('400 12px "LXGW WenKai"',"\u6C10")).then(e=>e.length&&document.body.classList.remove("stars-late")).catch(()=>{})}function Eo(e,t,o=5e3){var i;let s=null;try{s=(i=document.fonts)==null?void 0:i.load}catch{}if(!s)return Promise.resolve();let n=(At()&&!pe?Promise.resolve():rn()).then(()=>document.fonts.load(e,t)).catch(()=>{});return Promise.race([n,Ki(o)])}var an=!1;function cn(e=Promise.resolve()){var i,c,a;if(an)return;an=!0;let t=null;try{t=navigator.serviceWorker}catch{}if(!t||!window.isSecureContext)return;let o=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);if(xo.has("nosw")||o&&!xo.has("sw")){try{(i=t.getRegistrations)==null||i.call(t).then(l=>l.forEach(r=>r.unregister())).catch(()=>{})}catch{}try{(c=window.caches)==null||c.keys().then(l=>l.filter(r=>r.startsWith("glt-")).forEach(r=>caches.delete(r))).catch(()=>{})}catch{}return}let s=((a=document.querySelector('meta[name="glt-build"]'))==null?void 0:a.content)||"dev",n=l=>{try{l&&l.postMessage({type:"glt-activate",build:s})}catch{}};e.then(()=>t.register(new URL("../sw.js",import.meta.url).href)).then(l=>{n(l.waiting),l.addEventListener("updatefound",()=>{let r=l.installing;r==null||r.addEventListener("statechange",()=>r.state==="installed"&&n(r))})}).catch(()=>{})}var Ke=e=>{var t;return(t=window.__gltDiag)==null?void 0:t.mark(e)};Ke("module");var Jt={title:"\u65B0\u6625\u5FEB\u4E50",showTitle:!0,showPoem:!0,showBrand:!0,to:"\u4EB2\u7231\u7684\u6731\u5973\u58EB\uFF1A",lines:["\u8FD9\u4E00\u6811\u706F\u706B\uFF0C\u4E00\u76CF\u4E00\u76CF\u4E3A\u4F60\u70B9\u4EAE\u3002","\u613F\u6211\u4EEC\u7EC8\u4F1A\u627E\u5230\u81EA\u7531\uFF0C","\u505A\u4E24\u9635\u5E76\u80A9\u7684\u98CE\uFF0C\u5439\u8FC7\u5C71\u6D77\uFF0C","\u5439\u5411\u6CA1\u770B\u8FC7\u7684\u96EA\u5C71\u4E0E\u661F\u6CB3"],showLetter:!0},F=e=>document.getElementById(e),Q=new URLSearchParams(location.search),$=document.body;{let e=document.createElement("div");e.className="sb-probe",e.style.cssText="position:absolute;top:-99px;width:50px;height:50px;overflow:scroll;visibility:hidden",$.appendChild(e),e.offsetWidth-e.clientWidth>0&&document.documentElement.classList.add("classic-scrollbars"),e.remove()}var wt={get(e){try{return localStorage.getItem(e)}catch{return null}},set(e,t){try{t==null?localStorage.removeItem(e):localStorage.setItem(e,t)}catch{}}},Qt=(e,t)=>[...String(e??"")].slice(0,t).join(""),Yi="\u8FD9\u4E00\u6811\u706F\u706B\uFF0C\u4E00\u76CF\u4E00\u76CF\u4E3A\u4F60\u70B9\u4EAE\u3002|\u613F\u6211\u4EEC\u90FD\u627E\u5230\u60F3\u8981\u7684\u81EA\u7531\uFF0C|\u505A\u4E24\u9635\u5E76\u80A9\u7684\u98CE\uFF0C|\u5439\u8FC7\u5C71\u6D77\uFF0C\u5439\u5411\u6CA1\u770B\u8FC7\u7684\u96EA\u5C71\u4E0E\u661F\u6CB3\u3002";function Zi(){let e={...Jt,lines:[...Jt.lines]};try{let t=JSON.parse(wt.get("glt.card")||"null");t&&typeof t=="object"&&(Array.isArray(t.lines)&&t.lines.join("|")===Yi&&delete t.lines,e={...e,...t})}catch{}return Q.has("title")&&(e.title=Q.get("title")),Q.has("notitle")&&(e.showTitle=!1),Q.has("nopoem")&&(e.showPoem=!1),Q.has("nobrand")&&(e.showBrand=!1),Q.has("to")&&(e.to=Q.get("to")),Q.has("msg")&&(e.lines=Q.get("msg").split("|")),Q.has("noletter")&&(e.showLetter=!1),e.title=Qt(e.title,14),e.to=Qt(e.to,20),e.lines=(Array.isArray(e.lines)?e.lines:[]).slice(0,10).map(t=>Qt(t,24)),e}var Y=Zi(),$e=()=>wt.set("glt.card",JSON.stringify(Y)),we=[["showTitle","no-title","tg-title"],["showPoem","no-poem","tg-poem"],["showBrand","no-brand","tg-brand"],["showLetter","no-letter","tg-letter"]],Ye=()=>we.forEach(([e,t])=>$.classList.toggle(t,!Y[e])),En=()=>we.every(([e,,t])=>!Y[e]||getComputedStyle(F(t)).display==="none");function Ao(){let e=Y.title.trim()||Jt.title,t=F("greeting");t.textContent=e,t.dataset.text=e;let o=[...e].length;document.documentElement.style.setProperty("--title-k",o<=4?"1":Math.max(.5,4.4/(o+.4)).toFixed(3))}Ao();Ye();At()||me();Eo('400 16px "LXGW WenKai"',Y.to+Y.lines.join(""));wt.set("glt.quality",null);var Tn=()=>{},Ne=At()?new Promise(e=>Tn=e):null,te=e=>{if(!Ne)return e();let t=Ne.then(()=>I.spare(8e3)).then(e);return Ne=t.catch(()=>{}),t},kn,E=new qe(F("scene"),{gate:!1,later:new Promise(e=>kn=e),theme:wt.get("glt.theme")});E.on("introstart",()=>Ke("intro"));E.on("reveal",()=>Ke("title"));E.on("introdone",()=>Ke("introdone"));function Xi(){let e=ls.length,t=Number(Q.get("track"));if(Number.isInteger(t)&&t>=1&&t<=e)return t-1;let o=Number(wt.get("glt.track"));return Number.isInteger(o)&&o>=0&&o<e?o:0}var I=new cs("./audio/",{track:Xi(),defer:!0,slow:At});E.on("firstframe",()=>I.load());setTimeout(()=>I.load(),6e3);window.__exp=E;window.__sound=I;I.first(7e3,2).then(Tn);var Qi=matchMedia("(pointer: coarse)").matches?"\u5355\u6307\u65CB\u8F6C \xB7 \u53CC\u6307\u7F29\u653E \xB7 \u8F7B\u70B9\u591C\u7A7A\u653E\u70DF\u82B1":"\u62D6\u52A8\u65CB\u8F6C \xB7 \u6EDA\u8F6E\u7F29\u653E \xB7 \u8F7B\u70B9\u591C\u7A7A\u653E\u70DF\u82B1",Mn=["pointerdown","touchend","click","keydown"],Sn={capture:!0,passive:!0},Fo=()=>I.unlock(),We=!1;function bn(e){$.classList.toggle("music-pending",e),F("hint").textContent=Qi,Rn()}var Ji=8800,So=0;function Rn(){So||!$.classList.contains("revealed")||$.classList.contains("music-pending")||(So=setTimeout(()=>$.classList.add("hint-off"),Ji))}function zn(){We||(We=!0,I.startMusic(performance.now()-E.introTime*1e3),bn(!1),Mn.forEach(e=>window.removeEventListener(e,Fo,Sn)))}bn(!0);I.onrunning=zn;E.on("introdone",()=>I.preloadRest());var ta=At()?Promise.race([Promise.all([I.lineFree(),new Promise(e=>E.on("fireworksready",e))]),new Promise(e=>setTimeout(()=>!We&&e(),6e4))]):Promise.resolve(),bo=!1,Ln=0;window.addEventListener("pointerdown",()=>{bo=$.classList.contains("music-pending"),bo&&Ln++},{capture:!0,passive:!0});E.tapAllowed=()=>!(bo&&Ln===1);Mn.forEach(e=>window.addEventListener(e,Fo,Sn));I.unlock(!1);I.running&&zn();var ea=/MicroMessenger/i.test(navigator.userAgent||""),xn;if(ea){let e=()=>{try{window.WeixinJSBridge.invoke("getNetworkType",{},()=>{We||Fo()})}catch{}},t=!1;try{t=!!((xn=window.WeixinJSBridge)!=null&&xn.invoke)}catch{t=!1}t?e():document.addEventListener("WeixinJSBridgeReady",e,{once:!0})}var Ro=0;function oa(){Ro++,F("letter-to").textContent="",F("letter-lines").replaceChildren()}async function Ze(e=!1){let t=++Ro,o=F("letter-to"),s=F("letter-lines");o.textContent="",s.replaceChildren();let n=Y.lines.filter(a=>a.trim()!==""),i=[o,...n.map(()=>s.appendChild(document.createElement("div")))],c=[Y.to,...n];for(let a=0;a<i.length;a++){i[a].classList.add("caret");let l=null;for(let r of c[a]){if(t!==Ro)return;a===0?i[a].textContent+=r:(l||(l=i[a].appendChild(document.createElement("span"))),l.textContent+=r,/[，、；：]/.test(r)&&(l=null)),e||await new Promise(h=>setTimeout(h,/[，。、！？；：—]/.test(r)?300:115))}e||await new Promise(r=>setTimeout(r,360)),(a<i.length-1||e)&&i[a].classList.remove("caret")}}var zo=0;E.on("reveal",()=>{let e=zo;Eo('600 40px "Noto Serif SC"',F("greeting").textContent).then(()=>{e===zo&&($.classList.add("revealed"),Rn())})});cn(Promise.all([new Promise(e=>E.on("introdone",e)),ta]));E.on("introdone",()=>{var e;Ze(E.frozen),(e=E.fireworks)==null||e.setAmbient(!0)});E.on("introstart",()=>{zo++,So&&$.classList.add("hint-off"),$.classList.remove("revealed"),oa()});E.on("tap",()=>{$.classList.add("hint-off")});var U=(e,t)=>e+Math.random()*(t-e),sa=e=>e[Math.floor(Math.random()*e.length)],Zt=e=>Math.min(1,Math.max(.14,Math.pow(20/Math.max(e,1),1.15))),na=/willow|brocade|palm|chrysanthemum|text|horsetail|jelly/,Ve=(e,t=0)=>Math.max(0,(e.delay||0)+Math.min(t/240,.5)),Lo=e=>e>30?Math.max(1400,9e3*Math.pow(30/e,2.5)):0,Xe=1.35,To=0,kt=!1,Xt=e=>e.ambient?.45:kt?Xe:1.2,ia={willow:{g:.95,at:.35,len:e=>Math.min(e-.4,4.6)},brocade:{g:.85,at:.3,len:e=>Math.min(e-.4,4.2)},horsetail:{g:.9,at:.55,len:e=>Math.min(e-.5,4.4)},jellyfish:{g:.72,at:.6,len:e=>Math.min(e-.8,4.6)},moonjelly:{g:.55,at:.6,len:e=>Math.min(e-.8,3.4)},jellyswarm:{g:.72,at:.6,len:e=>Math.min(e-.8,4.6)},palm:{g:.6,at:.3,len:e=>Math.min(e*.7,3)},chrysanthemum:{g:.32,at:.3,len:()=>2.2},peony:{g:.18,at:.25,len:()=>1.5},ring:{g:.18,at:.25,len:()=>1.5},saturn:{g:.2,at:.25,len:()=>1.6}},aa=4,ra=1.25,la=.9,ca=2,ha=.12,ua=.85,fa=.55,hn=5,pa=.5,ma=.7,Vt={boom:[],tail:[]},Co=()=>performance.now()/1e3;function Po(e,t,o,s=Co(),n){for(let c=e.length-1;c>=0;c--)e[c][1]<s&&e.splice(c,1);let i=0;for(let[c,a,l]of e)(n===void 0||l===n)&&c<t+o&&a>t&&i++;return i}function ko(e,t,o){if(!kt||e.ambient)return 1;let s=Co()+t,n=Po(Vt.tail,s,Math.min(o,1.5));if(n>=hn&&e.minor)return 0;let i=e.minor?pa:n>=hn?.7:1;return Vt.tail.push([s,s+o]),i}var un="";function da(e,t,o){var a,l;let s=((a=I.ctx)==null?void 0:a.currentTime)??Co(),n=s+t,i=(l=E.fireworks)==null?void 0:l.showTextIn,c=i!=null&&Math.abs(i-t)<ma;return e.minor?c||Po(Vt.boom,n,o,s)>=ca||Vt.boom.some(([r])=>Math.abs(r-n)<ha)?0:(Vt.boom.push([n,n+o,1]),fa):Po(Vt.boom,n,o,s,0)>=aa-1?0:(Vt.boom.push([n,n+o,0]),ua*(c?.5:1))}function ga(e,t,o){let s=Ve(e,t),n=kt&&e.type!=="text"&&e.type!=="countdown",i=n?e.minor?la:ra:0,c=o?U(.9,1.06):U(.92,1.1),a=n?da(e,s,(i+.01)/c):1;if(a<=0)return;let l=o?["firework-burst-big","firework-burst-big-2"]:["firework-burst-small","firework-burst-small-2"],r=sa(l);r===un&&Math.random()<.7&&(r=l[1-l.indexOf(r)]),un=r;let h=/strobe|senrin/.test(e.type||"")?.8:1;I.play(r,{delay:s,gain:Zt(t)*U(.8,1)*Xt(e)*h*a,rate:c,duration:i,pan:.7*E.panFor(e.position),lp:Lo(t)})}function va(e){To>0&&I.want("firework-lift"),e.on("launch",t=>{if(!t.ambient&&!kt&&I.duckForShell(4),To<=0)return;let o=E.distanceTo(t.position);I.play("firework-lift",{delay:Ve(t),gain:.7*To*Zt(o)*Xt(t),rate:U(.96,1.04),pan:.7*E.panFor(t.position)})}),e.on("burst",t=>{let o=t.distance??E.distanceTo(t.position),s=t.type||"",n=na.test(s)||(t.scale??1)>=.9;ga(t,o,n);let i=Ve(t,o),c=.7*E.panFor(t.position),a=Lo(o),l=t.life||2.5,r=ia[s],h=r&&(r.g>.3||!t.ambient)&&(!t.minor||r.g>.5)?ko(t,i+r.at,Math.max(.8,r.len(l))):0;if(h>0){let f=Math.max(.8,r.len(l));I.play("firework-fall",{delay:i+r.at*U(.85,1.15),gain:r.g*Zt(o)*Xt(t)*U(.8,1.05)*h,rate:U(.9,1.1),offset:U(0,.3),duration:f,fade:Math.min(1.4,f*.45),pan:c*U(.7,1.2),lp:a})}let u=s==="strobe"?ko(t,i+.4,Math.max(1.2,Math.min(l-.4,2.9))):0;if(u>0){let f=Math.max(1.2,Math.min(l-.4,2.9));I.play("firework-strobe",{delay:i+U(.38,.5),gain:.95*Zt(o)*Xt(t)*U(.85,1.05)*u,rate:U(.9,1.1),offset:U(0,.25),duration:f,fade:.6,pan:c,lp:a})}if(s==="text"){let f=t.fallAt??3.3;I.play("firework-fall",{delay:i+f+.2,gain:.55*Xt(t)*Zt(o),rate:U(.95,1.05),offset:.1,duration:2.6,fade:1.2,pan:c}),kt&&I.play("firecracker-string",{delay:i+.35,gain:.3*Xe,pan:-.35})}}),e.on("crackle",t=>{let o=t.distance??E.distanceTo(t.position),s={delay:Ve(t,o),pan:.7*E.panFor(t.position),lp:Lo(o)},n=ko(t,s.delay,1.2);if(n<=0)return;let i=Zt(o)*Xt(t)*n;switch(t.type){case"crackle":I.play("firework-dragon",{...s,gain:1*i*U(.85,1.05),rate:U(.9,1.1),offset:U(0,.05)});break;case"senrin":I.play("firework-pops",{...s,gain:.95*i*U(.85,1.05),rate:U(.88,1.12)});break;case"multibreak":I.play("firework-pops",{...s,gain:.8*i*U(.85,1.05),rate:U(1.45,1.75)});break;case"crossette":I.play("firework-split",{...s,gain:.95*i*U(.85,1.05),rate:U(.9,1.12)});break;default:I.play("firework-crackle",{...s,gain:.8*i*U(.85,1.05),rate:U(.92,1.08)})}})}var Mo=5,fn=.5,wa=.32,pn=-1;function mn({position:e,strength:t=1,delay:o=0,pan:s}={}){let n=Math.floor(Math.random()*Mo);n===pn&&(n=(n+1+Math.floor(Math.random()*(Mo-1)))%Mo),pn=n;let i=e?E.distanceTo(e):18;I.play("pegasus-hoof",{delay:o,offset:n*fn,duration:fn,fade:.18,gain:wa*Xe*Math.min(1.2,Math.max(.2,Number(t)||1))*Math.min(1.1,Math.pow(18/Math.max(i,1),.9))*U(.85,1.05),rate:U(.94,1.06),pan:s??(e?.8*E.panFor(e):0)})}var dn=!1;function ya(){let e=E.animals;if(!e)return;if(typeof e.onHoof=="function"){dn||e.onHoof(s=>mn(s||{})),dn=!0;return}let t=1/2.25,o=[[0,1],[.12,.85],[.34,1],[.46,.8]];for(let s=.5;s<3.45;s+=t)for(let[n,i]of o){let c=s+n*t;if(c>3.5)break;let a=(c-.5)/3;mn({delay:c,strength:i,pan:-.75+1.5*a})}}var Ho=!1;E.on("fireworksready",e=>{va(e),e.bindDimmer(E.u.u_treeDim),E._introDone&&e.setAmbient(!0),(Q.has("show")||Ho)&&setTimeout(Pn,300),Ho=!1});var Be=e=>new Promise(t=>setTimeout(t,e)),_a=()=>new Promise(e=>requestAnimationFrame(e)),gn=7.5;async function xa(e=1){if(E.scatterTarget>0&&qo(!1),E._introDone||E.frozen||E.introTime>=gn)return;let t=E.introTime,o=performance.now();for(let s=0;s<1&&!E._introDone;){await _a(),s=Math.min(1,(performance.now()-o)/(e*1e3));let n=s*s*(3-2*s);E.introTime=Math.max(E.introTime,t+(gn-t)*n)}}async function Pn(){var r,h,u,f,w,p;let e=E.fireworks;if(!e){Ho=!0,F("btn-fireworks").classList.add("busy");return}if(kt)return;kt=!0,yt(null),E.orbit.resetLook(),I.duckForShow(!0);let t=F("btn-fireworks");t.classList.add("busy"),(r=E.stageCamera)==null||r.call(E,!0),$.classList.add("fw-show"),await xa();let o=e.countdown?await e.countdown({distance:(h=E.orbit)==null?void 0:h.baseDistance}).catch(()=>0):0,s=F("countdown");o||$.classList.add("counting");let n=["\u4E09","\u4E8C","\u4E00"];for(let g=0;g<n.length;g++){if(!o){let y=document.createElement("span");y.textContent=n[g],y.dataset.text=n[g],s.replaceChildren(y)}if(I.play("ui-chime",{gain:.8,rate:[1,1.12,1.26][g]}),!o)await Be(1e3);else for(let y=0;e.countdownTime>=0&&e.countdownTime<(g+1)*(o/3)&&y<200;y++)await Be(20)}s.replaceChildren(),$.classList.remove("counting");let i=Y.title.trim(),c=i&&[...i].length<=6?i:Jt.title,a=e.playShow({text:c});(f=(u=E.animals)==null?void 0:u.playShow)==null||f.call(u),ya(),await Be(4e3);let l=4;for(;(e.showPlaying||(w=E.animals)!=null&&w.playing)&&l<a+15;)await Be(250),document.hidden||(l+=.25);$.classList.remove("fw-show"),(p=E.stageCamera)==null||p.call(E,!1),t.classList.remove("busy"),I.duckForShow(!1),kt=!1}F("btn-fireworks").addEventListener("click",()=>{I.unlock(),Pn()});var Io=F("panel"),Hn=F("btn-settings"),An=F("btn-music"),Fn=document.querySelector(".top-right"),vt=null,ee=()=>!Io.classList.contains("hidden"),oe=()=>!!(vt!=null&&vt.isOpen);function Ea(){let e=ee();Hn.setAttribute("aria-expanded",String(e)),$.classList.toggle("panel-open",e||oe())}function yt(e){Io.classList.toggle("hidden",e!=="panel"),e&&At()&&me(),e==="music"?vt==null||vt.open():oe()&&vt.close(),Ea()}Hn.addEventListener("click",()=>yt(ee()?null:"panel"));var Cn=matchMedia("(pointer: coarse)").matches&&Math.min(screen.width,screen.height)<600,Do=()=>ee()&&yt(null),Qe=()=>Cn&&Do();An.addEventListener("click",()=>yt(oe()?null:"music"));window.addEventListener("pointerdown",e=>{var o;if(!ee()&&!oe())return;let t=e.target;Io.contains(t)||Fn.contains(t)||(o=vt==null?void 0:vt.el)!=null&&o.contains(t)||(yt(null),t===E.canvas&&e.stopPropagation())},{capture:!0});window.addEventListener("keydown",e=>{e.key==="Escape"&&(ee()||oe())&&yt(null)});te(()=>import("./music-ui-ECMWZJPF.js")).then(({initMusicUI:e})=>{vt=e({sound:I,button:An}),Q.has("music")&&yt("music")}).catch(e=>console.warn("music popover unavailable:",e.message));var In=F("themes"),vn=[11,13,23],Ta=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)),ka=e=>"#"+e.map(t=>Math.round(t).toString(16).padStart(2,"0")).join(""),wn=(e,t)=>ka(e.map((o,s)=>vn[s]+(o-vn[s])*t)),Ft=(e,t)=>`rgba(${e.join(", ")}, ${t})`;function Ma(e){let t=e.uiTone||st.gilded.uiTone,o=Ta(e.ui),s={"--ui":e.ui,"--ui-bright":t.bright,"--ui-soft":wn(o,.72),"--ui-faint":wn(o,.62),"--ui-line":Ft(t.line,.24),"--ui-line-strong":Ft(t.line,.56),"--ui-dim":Ft(t.line,.34),"--ui-fill":Ft(t.line,.15),"--ui-glow":Ft(t.glow,.38),"--ui-glow-soft":Ft(t.glow,.2),"--text":t.text,"--title-hi":t.title[0],"--title-mid":t.title[1],"--title-lo":t.title[2],"--title-glow":Ft(t.titleGlow,.42),"--title-glow-soft":Ft(t.titleGlow,.2)},n=document.documentElement.style;for(let i in s)n.setProperty(i,s[i])}function Dn(){let e=st[E.themeId];for(let t of In.children)t.classList.toggle("active",t.dataset.theme===E.themeId);F("theme-name").textContent=e.name,Ma(e)}for(let e of rs){let t=st[e],o=document.createElement("button");o.type="button",o.className="swatch",o.dataset.theme=e,o.style.setProperty("--sw",t.swatch),o.title=t.name,o.setAttribute("aria-label",t.name),o.addEventListener("click",()=>{E.setTheme(e),wt.set("glt.theme",e),document.documentElement.classList.add("ui-ease"),Dn()}),In.appendChild(o)}Dn();function qo(e){let t=F("btn-scatter");t.classList.toggle("active",e),t.textContent=e?"\u805A\u6210\u706F\u6811":"\u661F\u6CB3\u6563\u5F00",E.setScatter(e)}F("btn-scatter").addEventListener("click",e=>{Do(),qo(!e.currentTarget.classList.contains("active"))});F("btn-replay").addEventListener("click",()=>{Do(),E.replayIntro(),I.running&&I.startMusic(performance.now(),{fromStart:!0})});var de=document.documentElement,Mt=()=>document.fullscreenElement||document.webkitFullscreenElement||null,Sa=()=>!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);function qn(){if(!Sa()||Mt())return Promise.resolve(!!Mt());let e=de.requestFullscreen||de.webkitRequestFullscreen;try{return Promise.resolve(e.call(de,{navigationUI:"hide"})).then(()=>!0,()=>!1)}catch{return Promise.resolve(!1)}}function Bo(){if(Mt())try{Promise.resolve((document.exitFullscreen||document.webkitExitFullscreen).call(document)).catch(()=>{})}catch{}}function ye(e){$.classList.toggle("immersive",e),e&&yt(null),Je()}var Bn=F("btn-full"),ba=8e3,ge=!1,yn=0,ve=()=>ge&&!!Mt()&&!$.classList.contains("immersive");function Je(){Bn.textContent=ve()?"\u9000\u51FA\u5168\u5C4F":"\u5168\u5C4F",clearTimeout(yn),ve()&&(yn=setTimeout(Ra,ba))}function Ra(){var e,t;ve()&&(ee()||oe()||Fn.contains(((t=(e=document.activeElement)==null?void 0:e.closest)==null?void 0:t.call(e,":focus-visible"))||null)?Je():ye(!0))}window.addEventListener("pointerdown",()=>ve()&&Je(),{capture:!0,passive:!0});Bn.addEventListener("click",()=>{if(ve()){ge=!1,Bo();return}ge=!0,ye(!0),qn()});F("btn-unfold").addEventListener("click",()=>ye(!1));var On=()=>{Mt()||(ge=!1),!Mt()&&!pt.locked&&ye(!1),Je(),!Mt()&&pt.locked&&Wn()};document.addEventListener("fullscreenchange",On);document.addEventListener("webkitfullscreenchange",On);window.addEventListener("keydown",e=>{e.key==="Escape"&&$.classList.contains("immersive")&&!Mt()&&ye(!1)});var Ue=F("btn-turn"),za=Cn,pt={locked:!1,faked:!1},Nn=()=>{let{w:e,h:t}=E.viewSize();$.classList.toggle("short-land",e>t&&t<500)};Nn();window.addEventListener("resize",Nn);function Vn(){de.style.setProperty("--tw",`${window.innerWidth}px`),de.style.setProperty("--th",`${window.innerHeight}px`)}function Oo(){let e=pt.locked||pt.faked;Ue.textContent=e?"\u7AD6\u5C4F":"\u6A2A\u5C4F",Ue.setAttribute("aria-pressed",String(e))}function No(e){pt.faked!==e&&(pt.faked=e,e&&Vn(),$.classList.toggle("fake-landscape",e),Oo(),window.dispatchEvent(new Event("resize")))}async function La(){var t;if(yt(null),(t=screen.orientation)==null?void 0:t.lock){let o=!!Mt();await qn();try{await screen.orientation.lock("landscape"),pt.locked=!0,Oo();return}catch{o||Bo()}}No(!0)}function Wn(){var e,t;if(pt.locked){pt.locked=!1;try{(t=(e=screen.orientation).unlock)==null||t.call(e)}catch{}ge||Bo()}No(!1),Oo()}za?(Ue.addEventListener("click",()=>pt.locked||pt.faked?Wn():La()),window.addEventListener("resize",()=>{pt.faked&&(window.innerWidth>window.innerHeight?No(!1):Vn())})):Ue.remove();var Ge=F("in-title"),to=F("in-to"),eo=F("in-letter");function Un(){Ge.value=Y.title,to.value=Y.to,eo.value=Y.lines.join(`
`),Vo()}function Vo(){for(let[t,,o]of we){let s=F(o);s.setAttribute("aria-pressed",String(Y[t])),s.closest(".show-row")||(s.textContent=Y[t]?"\u663E\u793A":"\u9690\u85CF")}let e=En();F("tg-all").setAttribute("aria-pressed",String(!e)),F("tg-all").textContent=e?"\u663E\u793A\u5168\u90E8":"\u9690\u85CF\u5168\u90E8"}Un();Ge.addEventListener("input",()=>{Y.title=Qt(Ge.value,14),Ao(),$e()});for(let[e,,t]of we)F(t).addEventListener("click",()=>{Qe(),Y[e]=!Y[e],Ye(),Vo(),$e()});F("tg-all").addEventListener("click",()=>{let e=En();Qe();for(let[t]of we)Y[t]=e;Ye(),Vo(),$e()});var Gn=F("tg-figures"),Pa=Q.has("figures")?!/^(0|off|false|no)$/i.test(Q.get("figures")):null,Oe=null,je=!1,_n=null,jn=e=>{je=e,Gn.setAttribute("aria-pressed",String(e)),Oe?Oe.setOn(e):e&&!_n&&(_n=te(()=>import("./figures-N5K2B4RT.js")).then(({Figures:t})=>{Oe=E.figures=new t(E),Oe.setOn(je,E.introTime<1)}).catch(t=>console.warn("figures unavailable:",t.message)))};E.on("play",({kind:e,at:t,seconds:o})=>{let s=e==="cracker",[n,i,c]=s?["firecracker-string",3.4,.3]:["firework-strobe",3,.07];for(let a=0;a<o;a+=i)I.play(n,{delay:t+a,gain:c*(kt?Xe:1),pan:-.35,duration:Math.min(i+.2,o-a+.3),fade:.4,rate:s?1:1.15})});jn(Pa??wt.get("glt.people")!=="0");Gn.addEventListener("click",()=>{Qe(),jn(!je),wt.set("glt.people",je?"1":"0")});var Kn=F("tg-stars"),$n=e=>{E.starNames.setOn(e),Kn.setAttribute("aria-pressed",String(e))};$n(wt.get("glt.stars")!=="0"||Q.has("stars"));Kn.addEventListener("click",()=>{Qe(),$n(!E.starNames.on),wt.set("glt.stars",E.starNames.on?"1":"0")});var Yn=()=>{Y.to=Qt(to.value,20),Y.lines=eo.value.split(`
`).slice(0,10).map(e=>Qt(e,24)),$e(),E._introDone&&Ze(!0)};to.addEventListener("input",Yn);eo.addEventListener("input",Yn);F("btn-retype").addEventListener("click",()=>{yt(null),Ze(!1)});F("btn-reset-text").addEventListener("click",()=>{Y={...Jt,lines:[...Jt.lines]},wt.set("glt.card",null),Ao(),Ye(),Un(),Ze(!0)});for(let e of[Ge,to,eo])e.addEventListener("keydown",t=>t.stopPropagation());E.params.has("scatter")&&(qo(!0),E.scatter=1);var Ha=e=>e instanceof Element&&!!e.closest("input, textarea");for(let e of["selectstart","contextmenu"])document.addEventListener(e,t=>{Ha(t.target)||t.preventDefault()});for(let e of["gesturestart","gesturechange"])document.addEventListener(e,t=>t.preventDefault());{let e=null,t=o=>o instanceof Element?o.closest("#panel, #music-pop"):null;window.addEventListener("touchstart",o=>{var n,i;let s=$.classList.contains("fake-landscape")&&o.touches.length===1?t(o.target):null;if(!s||(i=(n=o.target).closest)!=null&&i.call(n,"input[type=range]"))return e=null;e={el:s,x:o.touches[0].clientX,v:0,t:performance.now()}},{passive:!0}),window.addEventListener("touchmove",o=>{if(!e)return;let s=o.touches[0].clientX,n=performance.now(),i=e.x-s;e.el.scrollTop-=i,e.v=-i/Math.max(n-e.t,1)*.8+e.v*.2,e.x=s,e.t=n,o.preventDefault()},{passive:!1}),window.addEventListener("touchend",()=>{if(!e)return;let{el:o}=e,s=e.v*16;e=null;let n=()=>{Math.abs(s)<.3||(o.scrollTop+=s,s*=.93,requestAnimationFrame(n))};requestAnimationFrame(n)},{passive:!0})}Q.has("panel")&&yt("panel");te(()=>(kn(),Ne&&Promise.race([new Promise(e=>E.on("fireworksready",e)),new Promise(e=>setTimeout(e,15e3))])));At()&&te(me);te(ln).then(()=>E.starNames.measure());te(()=>import("./animals-5D6IHLPP.js")).then(({Animals:e})=>{E.animals=new e(E)}).catch(()=>{});
