/* three.js: Copyright 2010-2026 Three.js Authors, MIT (vendor/three.LICENSE) */
import{a as ln,b as cn}from"./chunk-L3VXMA4A.js";import{a as nt,b as rn,c as Lt}from"./chunk-GRKWXWK7.js";import{a as sn,b as qt,c as N,d as et,e as yt,f as an,g as to}from"./chunk-VMHGX5HB.js";import{A as Xo,B as _e,D as ne,E as se,F as Et,G as Qo,H as rt,L as Ut,N as Jo,O as Ee,P as tn,Q as ke,S as ht,T as Te,U as en,V as on,W as nn,X as Me,a as Wo,b as Xe,d as zt,e as Vo,f as Uo,h as Qe,j as Je,k as Go,l as It,m as we,n as jo,o as Ko,p as $o,s as Yo,t as ye,u as _t,v as Dt,x as S,y as Zo,z as xe}from"./chunk-HW6MKEC7.js";var H={cy:6.4,rx:5.3,ry:3.4};var eo={ROUND:0,OVAL:1,TALL:2,BELL:3},re="\u798F\u6625\u5B89\u559C\u5409\u548C\u4E50\u5B81",ae={at:[2.45,4.98,3.45],text:"\u963F\u8521\u2661\u6C81\u6C81",glyph:8},Gt=new S(0,1,0),Ns=new S(1,0,0),Ws=2.399963229728653,Se=class{constructor(t,o,n,s){this.pts=t,this.r0=o,this.r1=n,this.level=s,this.cum=[0];for(let i=1;i<t.length;i++)this.cum.push(this.cum[i-1]+t[i].distanceTo(t[i-1]));this.length=this.cum[this.cum.length-1],this.pathStart=0}at(t,o=new S){let n=N(t,0,1)*this.length,s=0,i=this.cum.length-1;for(;i-s>1;){let a=s+i>>1;this.cum[a]<n?s=a:i=a}let c=this.cum[i]-this.cum[s]||1;return o.copy(this.pts[s]).lerp(this.pts[i],(n-this.cum[s])/c)}tangent(t,o=new S){let n=this.at(Math.max(0,t-.015)),s=this.at(Math.min(1,t+.015));return o.copy(s).sub(n).normalize()}radius(t){return et(this.r0,this.r1,Math.pow(N(t,0,1),.8))}};function dn(e,t){let o=[],n=e.length;for(let s=0;s<t;s++){let i=s/(t-1)*(n-1),c=Math.min(Math.floor(i),n-2),a=i-c,l=e[Math.max(c-1,0)],r=e[c],h=e[c+1],u=e[Math.min(c+2,n-1)],d=a*a,v=d*a,p=(m,w,_,x)=>.5*(2*w+(-m+_)*a+(2*m-5*w+4*_-x)*d+(-m+3*w-3*_+x)*v);o.push(new S(p(l.x,r.x,h.x,u.x),p(l.y,r.y,h.y,u.y),p(l.z,r.z,h.z,u.z)))}return o}function Vs(e,t,o,n,s){let i=s*s,c=i*s,a=2*c-3*i+1,l=c-2*i+s,r=-2*c+3*i,h=c-i;return new S(a*e.x+l*t.x+r*o.x+h*n.x,a*e.y+l*t.y+r*o.y+h*n.y,a*e.z+l*t.z+r*o.z+h*n.z)}function oo(e){let t=Math.abs(e.y)<.92?Gt:Ns,o=new S().crossVectors(e,t).normalize(),n=new S().crossVectors(e,o).normalize();return[o,n]}function Us(e,t,o){let[n,s]=oo(e),i=n.multiplyScalar(Math.cos(o)).addScaledVector(s,Math.sin(o));return e.clone().multiplyScalar(Math.cos(t)).addScaledVector(i,Math.sin(t)).normalize()}function ie(e,t,o,n,s){let i=t.distanceTo(n),c=n.clone().sub(t).normalize(),a=c.clone().addScaledVector(Gt,s.curl??.2).normalize(),l=o.clone().multiplyScalar(i*.95),r=a.multiplyScalar(i*.7),h=s.anchors??5,[u,d]=oo(c),v=[];for(let p=0;p<=h;p++){let m=p/h,w=Vs(t,l,n,r,m);if(p>0&&p<h){let _=i*(s.gnarl??.08)*Math.sin(Math.PI*m);w.addScaledVector(u,e.range(-1,1)*_).addScaledVector(d,e.range(-1,1)*_)}v.push(w)}return new Se(dn(v,s.samples??32),s.r0,s.r1,s.level)}function hn(e,t){let{cy:o,rx:n,ry:s}=H,i=e.x/n,c=(e.y-o)/s,a=e.z/n,l=t.x/n,r=t.y/s,h=t.z/n,u=l*l+r*r+h*h,d=2*(i*l+c*r+a*h),v=i*i+c*c+a*a-1,p=d*d-4*u*v;return p<0?0:Math.max(0,(-d+Math.sqrt(p))/(2*u))}function un(e){let t=e.x/H.rx,o=(e.y-H.cy)/H.ry,n=e.z/H.rx;return Math.sqrt(t*t+o*o+n*n)}function Gs(e,t){let o=2.2+11.5*Math.pow(e.next(),.8),s=e.int(3)*(Math.PI*2/3)+Math.log(o/2.2)*1.85+e.normal()*.38;return t.set(Math.cos(s)*o,5.2+e.normal()*(.55+.1*o),Math.sin(s)*o),t}function fn(e,t){let o=0;for(let s of t)o+=s;let n=e.next()*o;for(let s=0;s<t.length;s++)if(n-=t[s],n<=0)return s;return t.length-1}var js=[.27,.15,.16,.13,.16,.13],Ks=[[.45,.45,.1,0],[.65,.35,0,0],[.15,.45,0,.4],[.15,.25,.6,0],[0,.2,.8,0],[.5,.5,0,0]];function mn({seed:e=2027,density:t=1,lanternCount:o=84}={}){let n=new qt(e),s=[],i=(f,M,L)=>(f.kind=M,f.pathStart=L,s.push(f),f),c=[new S(0,0,0),new S(.12,.85,.05),new S(-.05,1.75,-.05),new S(.08,2.7,.04)],a=i(new Se(dn(c,48),.46,.3,0),"trunk",0),l=[],r=a.at(1),h=new S(n.range(-.3,.3),H.cy+.7,n.range(-.3,.3));l.push(i(ie(n,r,Gt,h,{r0:.24,r1:.09,level:1,gnarl:.08,anchors:5,curl:0,samples:44}),"limb",a.length));let u=5,d=n.range(0,Math.PI*2);for(let f=0;f<u;f++){let M=d+f/u*Math.PI*2+n.range(-.28,.28),L=n.range(.72,1),D=new S(Math.cos(M),0,Math.sin(M)),F=D.clone().multiplyScalar(Math.cos(L)).addScaledVector(Gt,Math.sin(L)).normalize(),q=n.range(.74,.97),j=a.at(q).addScaledVector(D,a.radius(q)*.55),K=N(hn(j,F)*n.range(.5,.6),1.6,4.2),tt=j.clone().addScaledVector(F,K),ot=F.clone().lerp(Gt,.4).normalize();l.push(i(ie(n,j,ot,tt,{r0:n.range(.19,.24),r1:.1,level:1,gnarl:.07,anchors:5,curl:.12,samples:48}),"limb",q*a.length))}let v=(f,M,L,D,F,q,O)=>{let j=[];for(let K of f){let tt=L(K),ot=n.range(0,Math.PI*2);for(let Y=0;Y<tt;Y++){let ct=Y===tt-1,at=ct?1:n.range(.42,.86),Ct=K.at(at),ee=K.tangent(Math.min(at,.985)),pt=Us(ee,ct?n.range(.12,.32):n.range(D[0],D[1]),ot+Y*Ws),oe=new S(Ct.x,0,Ct.z);oe.lengthSq()>1e-6&&pt.addScaledVector(oe.normalize(),.22),pt.addScaledVector(Gt,.16).normalize(),pt.y<-.08&&(pt.y=-.08,pt.normalize());let Vt=hn(Ct,pt);if(Vt<.35)continue;let ve=N(Vt*n.range(F[0],F[1]),.35,3.4),qs=Ct.clone().addScaledVector(pt,ve),Os=Math.max(K.radius(at)*.72,q*1.6),Bs=ie(n,Ct,pt,qs,{r0:Os,r1:q,level:O,gnarl:.1,anchors:4,curl:.15,samples:Math.max(12,Math.round(ve*16))});j.push(i(Bs,M,K.pathStart+at*K.length))}}return j},p=v(l,"branch",()=>3,[.45,.8],[.5,.68],.05,2),m=v(p,"twig",f=>f.length>1.4?3:2,[.5,.85],[.72,.95],.018,3),w=[],_=new S;for(let f=0;f<4e4&&w.length<175;f++){n.dir(_);let M=Math.cbrt(et(.58**3,.97**3,n.next())),L=_.y*M;if(L<-.52||L<-.1&&M<.84)continue;let D=new S(_.x*H.rx*M,H.cy+_.y*H.ry*M,_.z*H.rx*M),F=n.range(.55,.85)*(.8+.3*M),q=!0;for(let O of w)if(O.p.distanceTo(D)<(O.R+F)*.62){q=!1;break}q&&w.push({p:D,R:F,rho:M,ny:L})}let x=[];for(let f of[...l,...p,...m]){let M=Math.max(.22/f.length,.02);for(let L=.25;L<=1.0001;L+=M)x.push({p:f.at(L),path:f,u:L})}for(let f of w){let M=x[0],L=1/0;for(let O of x){let j=O.p.distanceToSquared(f.p)*(O.path.level===1?1.6:1);j<L&&(L=j,M=O)}let D=M.path.pathStart+M.u*M.path.length,F=M.p.clone(),q=f.p.clone().addScaledVector(_.subVectors(F,f.p).normalize(),f.R*.2);if(F.distanceTo(q)>.15){let O=M.path.tangent(Math.min(M.u,.985)).lerp(new S().subVectors(q,F).normalize(),.6).normalize(),j=ie(n,F,O,q,{r0:.024,r1:.01,level:4,gnarl:.12,anchors:3,curl:.1,samples:14});i(j,"sprig",D),f.pathEnd=D+j.length}else f.pathEnd=D}for(let f=0;f<6;f++){let M=f*(Math.PI*2/6)+n.range(-.3,.3),L=new S(Math.cos(M),0,Math.sin(M)),D=new S(L.x*.3,.4,L.z*.3),F=n.range(1.3,2.1),q=new S(L.x*F,.03,L.z*F),O=L.clone().multiplyScalar(.75).add(new S(0,-.65,0)).normalize();i(ie(n,D,O,q,{r0:.2,r1:.02,level:1,gnarl:.1,anchors:4,curl:-.15,samples:24}),"root",0)}let P=0;for(let f of s)P=Math.max(P,f.pathStart+f.length);for(let f of w)P=Math.max(P,f.pathEnd);let R=[];for(let f of x){let M=Math.hypot(f.p.x,f.p.z);f.p.y<3||f.p.y>H.cy+1.6||M<.7||R.push({hang:f.p,path:(f.path.pathStart+f.u*f.path.length)/P,long:!0})}for(let f of w){if(f.ny>.75)continue;let M=f.p.clone().add(new S(n.range(-.2,.2),-f.R*.55,n.range(-.2,.2)));R.push({hang:M,path:f.pathEnd/P,long:!1})}for(let f=R.length-1;f>0;f--){let M=n.int(f+1);[R[f],R[M]]=[R[M],R[f]]}let g=[];for(let f of R){if(g.length>=o)break;let L=n.chance(.12)?n.range(1.12,1.36):.62+.42*Math.pow(n.next(),1.3),D=f.long?.12+1.1*Math.pow(n.next(),1.6):n.range(.04,.4),F=f.hang.clone();if(F.y-=D+.49*L,F.y-.49*L<1.25)continue;let q=!0;for(let tt of g){let ot=tt.center.x-F.x,Y=tt.center.y-F.y,ct=tt.center.z-F.z,at=.42*(L+tt.S);if(ot*ot+ct*ct+Y*Y*.8<at*at){q=!1;break}}if(!q)continue;let O=fn(n,js),j=fn(n,Ks[O]),K=j<=eo.OVAL&&O!==4&&O!==2&&n.chance(.3)?n.int(re.length):-1;g.push({hang:f.hang,center:F,S:L,L:D,path:f.path,group:O,shape:j,glyph:K,I:(L/.86)**2})}let E=null,b=1/0,T=new S(...ae.at);for(let f of g){let M=f.center.distanceToSquared(T);M<b&&([E,b]=[f,M])}if(E){let f=Math.max(E.S,1.28);E.center.y-=.49*(f-E.S),Object.assign(E,{shape:eo.TALL,group:3,glyph:ae.glyph,S:f,I:(f/.86)**2})}Ys(g),g.map((f,M)=>({i:M,k:f.center.y+n.range(-.8,.8)})).sort((f,M)=>f.k-M.k).forEach((f,M)=>g[f.i].rank=M/Math.max(1,g.length-1));let B=(f,M,L)=>{let D=[0,0,0,0,0,0];for(let F of g){let q=f.x-F.center.x,O=f.y-F.center.y,j=f.z-F.center.z,K=q*q+O*O+j*j;K>6.25||(D[F.group]+=F.I*Math.exp(-K/.77))}M.push(D[0],D[1],D[2]),L.push(D[3],D[4],D[5])},z={pos:[],scatter:[],a:[],b:[],la:[],lb:[]},W=new S,U=(f,M,L,D,F,q,O)=>{z.pos.push(f.x,f.y,f.z),Gs(n,W),z.scatter.push(W.x,W.y,W.z),z.a.push(M,L,D,n.next()),z.b.push(F,N(q,0,1),n.range(.4,1.6),O),B(f,z.la,z.lb)},st={trunk:950,limb:400,branch:200,twig:100,sprig:50,root:230},J={trunk:[.04,.064],limb:[.036,.058],branch:[.032,.05],twig:[.03,.045],sprig:[.028,.04],root:[.034,.052]},St={trunk:[.16,.36],limb:[.22,.42],branch:[.25,.45],twig:[.26,.48],sprig:[.28,.5],root:[.2,.4]};for(let f of s){let M=Math.round(f.length*st[f.kind]*t),[L,D]=J[f.kind],[F,q]=St[f.kind],O=Math.max(f.r0,f.r1),j=0,K=0;for(;j<M&&K++<M*6;){let tt=n.next(),ot=f.radius(tt);if(n.next()>ot/O)continue;let Y=f.at(tt);f.kind==="trunk"&&(ot*=1+.5*Math.exp(-Y.y*2.4));let ct=f.tangent(tt),[at,Ct]=oo(ct),ee=n.range(0,Math.PI*2);if(f.kind==="trunk"){let Vt=.5+.5*Math.sin(ee*7+Y.y*2.3+Math.sin(Y.y*1.7)*2);if(n.next()>.45+.55*Vt)continue}let pt=.55+.45*Math.sqrt(n.next());Y.addScaledVector(at,Math.cos(ee)*ot*pt).addScaledVector(Ct,Math.sin(ee)*ot*pt);let oe=(f.pathStart+tt*f.length)/P;if(n.chance(f.kind==="trunk"?.012:.03))U(Y,2,0,n.range(1.1,2),n.range(.045,.07),oe,.45);else{let Vt=n.chance(f.kind==="trunk"?.55:.3),ve=1-.45*yt(.55,.85,un(Y));U(Y,1,Vt?1:0,n.range(F,q)*.8*ve,n.range(L,D),oe,0)}j++}}let bt=z.pos.length/3;for(let f of w){let M=[{p:f.p.clone(),r:f.R*.72}],L=3+n.int(3);for(let q=0;q<L;q++)n.dir(_),_.y=Math.abs(_.y)*.6+.1,_.normalize(),M.push({p:f.p.clone().addScaledVector(_,f.R*n.range(.25,.5)),r:f.R*n.range(.42,.62)});let D=Math.round(et(260,520,N((f.R-.45)/.5,0,1))*t),F=f.pathEnd/P;for(let q=0;q<D;q++){let O=M[n.int(M.length)];n.dir(_);let j=O.r*Math.pow(n.next(),.45),K=new S(O.p.x+_.x*j,O.p.y+_.y*j*.8,O.p.z+_.z*j),ot=.55+.45*N((K.y-f.p.y)/f.R,-1,1),Y=.42+.58*yt(.5,1,un(K)),ct=F+n.range(0,.05),at=n.next();at<.012?U(K,8,4,n.range(.7,1.4),n.range(.05,.07),ct,0):at<.035?U(K,7,3,n.range(.7,1.1)*Y,n.range(.055,.075),ct,.15):at<.25?U(K,7,n.chance(.5)?3:2,n.range(.28,.55)*ot*Y,n.range(.045,.065),ct,n.range(0,.25)):U(K,7,n.chance(.4)?3:2,n.range(.1,.22)*ot*Y,n.range(.035,.055),ct,n.range(0,.25))}}let Rt=new qt(e+101),lt={pos:[],scatter:[],l:[],t:[],center:[]};for(let f of g){lt.pos.push(f.hang.x,f.hang.y,f.hang.z);let M=Rt.range(0,Math.PI*2),L=Rt.range(3.5,12.5);lt.scatter.push(Math.cos(M)*L,Rt.range(5.5,14),Math.sin(M)*L),lt.l.push(f.L,f.S,Rt.next(),f.rank),lt.t.push(f.shape,f.group,f.glyph,Rt.next()),lt.center.push(f.center.x,f.center.y,f.center.z)}let it=f=>new Float32Array(f);return{maxPath:P,points:{pos:it(z.pos),scatter:it(z.scatter),a:it(z.a),b:it(z.b),la:it(z.la),lb:it(z.lb)},lanterns:{pos:it(lt.pos),scatter:it(lt.scatter),l:it(lt.l),t:it(lt.t),center:it(lt.center)},counts:{wood:bt,leaves:z.pos.length/3-bt,clumps:w.length,lanterns:g.length}}}var Pt=["\u96F7\u5CF0\u5915\u7167","\u65AD\u6865\u6B8B\u96EA","\u4E09\u6F6D\u5370\u6708","\u62F1\u5BB8\u6865","\u826F\u6E1A\u53E4\u57CE","\u6653\u98CE\u6B8B\u6708","\u82CF\u5824\u6625\u6653","\u94B1\u5858\u6F6E\u6D8C"],pn=[0,1,2,4,7],$s=9,no={size:1024,cols:4,rows:2},gn=[.49,.49,.38,.48,.45,.5,.36,.39];function Ys(e){let t=e.filter(r=>r.shape===eo.TALL&&r.glyph<0).sort((r,h)=>h.S-r.S),o=Math.floor(t.length/Pt.length),n=t.length%Pt.length,s=Pt.map((r,h)=>o+(pn.indexOf(h)>=0&&pn.indexOf(h)<n?1:0));for(let r=0,h=t.length-s.reduce((u,d)=>u+d,0);h>0;r++,h--)s[r%Pt.length]++;let i=Pt.map(()=>[]);for(let r of t){let h=0,u=-1;for(let d=0;d<Pt.length;d++){if(i[d].length>=s[d])continue;let v=1e3;for(let m of i[d])v=Math.min(v,m.center.distanceTo(r.center));let p=v-i[d].length*.001;p>u&&([h,u]=[d,p])}i[h].push(r),r.scene=h}let c=t.length,a=t.map(r=>t.map(h=>Math.max(r.center.distanceToSquared(h.center),.001))),l=(r,h)=>{let u=0;for(let d=0;d<c;d++)d!==r&&t[d].scene===h&&(u+=1/a[r][d]);return u};for(let r=0,h=!0;h&&r<12;r++){h=!1;for(let u=0;u<c;u++)for(let d=u+1;d<c;d++){let v=t[u].scene,p=t[d].scene;if(v===p)continue;let m=l(u,v)+l(d,p);t[u].scene=p,t[d].scene=v,l(u,p)+l(d,v)<m-1e-9?h=!0:[t[u].scene,t[d].scene]=[v,p]}}for(let r of t)r.glyph=$s+r.scene}var y="255,0,0",xt="0,255,0",dt="0,0,255",G="0,255,255",Zs='"Zhi Mang Xing", "Kaiti SC", "STKaiti", "KaiTi", serif';function Xs(e,t){let o=(i,c)=>`rgba(${i},${c})`,n=i=>{e.lineTo(i[0][0],i[0][1]);for(let a=1;a<i.length-1;a++)e.quadraticCurveTo(i[a][0],i[a][1],(i[a][0]+i[a+1][0])/2,(i[a][1]+i[a+1][1])/2);let c=i[i.length-1];e.lineTo(c[0],c[1])},s={ctx:e,rng:t,shape(i,c,a,l="nonzero"){e.fillStyle=o(i,c),e.beginPath(),a(e),e.fill(l)},poly(i,c,a){s.shape(i,c,()=>a.forEach(([l,r],h)=>h?e.lineTo(l,r):e.moveTo(l,r)))},rect(i,c,a,l,r,h){e.fillStyle=o(i,c),e.fillRect(a,l,r,h)},disc(i,c,a,l,r){s.shape(i,c,()=>e.arc(a,l,r,0,Math.PI*2))},line(i,c,a,l,r=!1){e.strokeStyle=o(i,c),e.lineWidth=a,e.lineCap=e.lineJoin="round",e.beginPath(),e.moveTo(l[0][0],l[0][1]),r?n(l):l.forEach(([h,u])=>e.lineTo(h,u)),e.stroke()},taper(i,c,a,l,r){for(let h=1;h<r.length;h++)s.line(i,c,et(a,l,h/(r.length-1)),[r[h-1],r[h]])},glow(i,c,a,l,r){let h=e.createRadialGradient(a,l,0,a,l,r);h.addColorStop(0,o(i,c)),h.addColorStop(1,o(i,0)),e.fillStyle=h,e.fillRect(a-r,l-r,r*2,r*2)},wash(i,c,a,l,r=0){let h=e.createLinearGradient(0,a,0,l);h.addColorStop(0,o(i,c)),h.addColorStop(1,o(i,r)),e.fillStyle=h,e.fillRect(0,Math.min(a,l),100,Math.abs(l-a))},hill(i,c,a,l){s.shape(i,c,()=>{e.moveTo(l[0][0],a),n(l),e.lineTo(l[l.length-1][0],a),e.closePath()})},ripples(i,c,a,l,r=4,h=96){for(let u=0;u<l;u++){let d=et(c,a,(u+t.next())/l),v=t.range(r,h),p=t.range(5,16);s.line(y,i,.8,[[v-p/2,d],[v+p/2,d+t.range(-.3,.3)]])}},title(i,c,a,l){e.font=`${l}px ${Zs}`,e.textAlign="center",e.textBaseline="middle",e.fillStyle=o(y,.9);let r=[...i];r.forEach((d,v)=>e.fillText(d,c,a+l*(v+.5)*1.02));let h=l*.78,u=a+l*r.length*1.02+l*.3;s.rect(xt,1,c-h/2,u,h,h*1.12),e.strokeStyle=o(dt,.85),e.lineWidth=.55,e.strokeRect(c-h/2+1,u+1,h-2,h*1.12-2),s.line(dt,.85,.6,[[c,u+2],[c,u+h*1.12-2]]),s.line(dt,.85,.6,[[c-h/2+2,u+h*.56],[c+h/2-2,u+h*.56]])}};return s}function Qs(e,t,o,n,s,i=5,c=.7){e.rect(y,1,t-s*.6,o-n*.05,s*1.2,n*.05),o-=n*.05;let a=n*.8/i;for(let l=0;l<i;l++){let r=s*(.66-l*.065),h=a*.66,u=r*.22,d=h*.55;e.rect(y,1,t-r/2,o-h,r/2-u/2,h),e.rect(y,1,t+u/2,o-h,r/2-u/2,h),e.rect(y,1,t-u/2,o-h,u,h-d),e.rect(xt,c,t-u/2,o-d,u,d),o-=h;let v=r*1.62,p=a*.2;e.poly(y,1,[[t-v/2-2.2,o-p-2],[t-v/2+1.5,o+.4],[t+v/2-1.5,o+.4],[t+v/2+2.2,o-p-2],[t+r*.4,o-p-a*.14],[t-r*.4,o-p-a*.14]]),o-=p+a*.14}e.line(y,1,1.3,[[t,o+1],[t,o-n*.15]]);for(let l=0;l<3;l++)e.disc(y,1,t,o-n*(.035+l*.035),1.5-l*.25)}function vn(e){let{size:t,cols:o,rows:n}=no,s=t/o,i=t/n;e.setTransform(1,0,0,1,0,0),e.globalCompositeOperation="source-over",e.fillStyle="#000",e.fillRect(0,0,t,t),e.globalCompositeOperation="lighter",Js.forEach((c,a)=>{let l=a%o*s,r=Math.floor(a/o)*i;e.save(),e.beginPath(),e.rect(l+3,r+3,s-6,i-6),e.clip(),e.setTransform(s/100,0,0,i/176,l,r),c(Xs(e,new qt(31+a))),e.restore()}),e.globalCompositeOperation="source-over"}var Js=[e=>{e.glow(xt,.6,24,82,60),e.glow(xt,.35,24,82,22),e.disc(xt,.4,24,82,10.5),e.disc(G,.9,24,82,9),e.hill(y,.24,140,[[0,118],[12,110],[26,116],[40,108],[100,108]]),e.hill(y,.75,152,[[-2,150],[18,142],[38,132],[56,128],[74,131],[92,138],[102,142]]),Qs(e,56,131,116,36),e.rect(y,.8,0,151,100,2.4);for(let t=0;t<5;t++){let o=157+t*3.2,n=12-t*1.8;e.line(G,.6,1.3,[[24-n/2,o],[24+n/2,o]]),e.line(xt,.4,2,[[24-n*.8,o+1],[24+n*.8,o+1]])}e.ripples(.25,156,170,6,44,96),e.title("\u96F7\u5CF0\u5915\u7167",88,12,8)},e=>{let{ctx:t}=e,o=132;e.wash(y,.32,0,100);let n=[[0,80],[12,70],[24,76],[40,58],[54,70],[68,63],[84,73],[100,66]];e.hill(y,.5,104,n),t.save(),t.translate(0,1.8);for(let[r,h]of[[0,3],[4,7]])e.line(G,.95,2.6,n.slice(r,h+1),!0);t.restore(),e.hill(y,.3,106,[[0,96],[12,90],[28,95],[40,106]]);let s=[[-2,122],[18,115],[50,104],[82,115],[102,122]],i=r=>e.shape(y,r?.3:1,()=>{let h=u=>r?2*o-u:u;t.moveTo(-2,h(o)),t.lineTo(s[0][0],h(s[0][1]));for(let u=1;u<s.length-1;u++)t.quadraticCurveTo(s[u][0],h(s[u][1]),(s[u][0]+s[u+1][0])/2,h((s[u][1]+s[u+1][1])/2));t.lineTo(102,h(s[s.length-1][1])),t.lineTo(102,h(o)),t.closePath(),t.moveTo(67,h(o)),t.arc(50,h(o),17,0,Math.PI,!r),t.closePath()},"evenodd");i(!1),i(!0);let c=r=>{let h=Math.abs(r-50)/52;return et(104,122,h*h*.35+h*.65)},a=[];for(let r=-2;r<=102;r+=4)a.push([r,c(r)-4.2]);e.line(y,.9,1.3,a,!0);for(let r=4;r<=96;r+=8)e.line(y,.9,1.3,[[r,c(r)-4.2],[r,c(r)]]);let l=(r,h)=>{let u=[];for(let d=r;d<=h;d+=3)u.push([d,c(d)-.6]);e.line(G,1,3.4,u,!0)};l(-2,36),l(64,102);for(let r of[-2,4,10,20,70,84,92])e.line(G,.95,1.6,[[r,c(r)-4.4],[r+3,c(r+3)-4.4]]);e.taper(y,.95,3,1,[[8,118],[9,102],[7,88],[11,76]]),e.taper(y,.95,1.6,.5,[[8,98],[17,88],[21,81]]),e.taper(y,.95,1.4,.5,[[8,91],[2,82]]);for(let[r,h]of[[17,87],[11,76],[3,82],[9,95]])e.disc(G,.9,r,h-.8,1.5);e.ripples(.24,150,170,7),e.title("\u65AD\u6865\u6B8B\u96EA",88,12,8)},e=>{let{ctx:t}=e;e.wash(y,.55,0,96,.14),e.glow(G,.3,46,40,28),e.disc(G,1,46,40,15),e.hill(y,.6,100,[[0,93],[16,86],[30,91],[46,83],[64,90],[80,84],[100,91]]),e.wash(y,.18,100,170,.06);for(let n=104;n<170;n+=4){let s=et(14,5,(n-104)/66)*e.rng.range(.6,1.1),i=48+e.rng.range(-1.5,1.5);(n<104||n>156)&&e.line(G,.8,1.4,[[i-s/2,n],[i+s/2,n]])}let o=(n,s,i,c,a)=>{let l=p=>a?s+p*i*.5:s-p*i,r=p=>p*i,h=(p,m,w)=>e.rect(y,c,n-r(p),Math.min(l(m),l(w)),r(p*2),Math.abs(l(w)-l(m))),u=(p,m)=>e.shape(y,c,()=>t.ellipse(n,l(m),r(p),r(p)*(a?.5:1),0,0,Math.PI*2));h(5.8,0,2.6),h(2.8,2.6,5.6);let d=l(12.8),v=[-3.9,0,3.9].map(p=>[n+r(p),d]);if(e.shape(y,c,()=>{if(t.ellipse(n,d,r(7.8),r(7.8)*(a?.5:1),0,0,Math.PI*2),!a)for(let[p,m]of v)t.moveTo(p+r(1.4),m),t.arc(p,m,r(1.4),0,Math.PI*2)},"evenodd"),!a)for(let[p,m]of v)e.disc(xt,.85,p,m,r(1.4)),e.disc(G,.4,p,m,r(.9));h(5,20.4,22.2),u(3.2,25.2),u(2.1,29.8),e.line(y,c,r(1.3),[[n,l(28)],[n,l(35)]])};for(let[n,s,i]of[[17,146,1.05],[48,154,1.3],[81,146,1.05]])o(n,s,i,1,!1),o(n,s,i,.3,!0);e.title("\u4E09\u6F6D\u5370\u6708",89,12,7.5)},e=>{let{ctx:t}=e,o=-2;for(;o<100;){let r=e.rng.range(9,15),h=e.rng.range(6,11),u=100;e.rect(y,.24,o+1,u-h,r-2,h),e.poly(y,.32,[[o-1.5,u-h-.5],[o+r*.5,u-h-5],[o+r+1.5,u-h-.5],[o+r+2.2,u-h-2.2],[o+r*.5,u-h-6.6],[o-2.2,u-h-2.2]]),o+=r+e.rng.range(1,4)}let n=118;e.wash(dt,.34,n,170,.1);let s=[[-2,104],[12,98],[30,80],[50,70],[70,80],[88,98],[102,104]],i=[[50,19],[18,12.5],[82,12.5]],c=r=>e.shape(y,r?.34:1,()=>{let h=u=>r?2*n-u:u;t.moveTo(-2,h(n)),t.lineTo(s[0][0],h(s[0][1]));for(let u=1;u<s.length-1;u++)t.quadraticCurveTo(s[u][0],h(s[u][1]),(s[u][0]+s[u+1][0])/2,h((s[u][1]+s[u+1][1])/2));t.lineTo(102,h(s[s.length-1][1])),t.lineTo(102,h(n)),t.closePath();for(let[u,d]of i)t.moveTo(u+d,h(n)),t.arc(u,h(n),d,0,Math.PI,!r),t.closePath()},"evenodd");c(!1),c(!0);let a=r=>{let h=Math.abs(r-50)/52;return et(70,104,h<.4?h*h*1.6:h*1.25-.256)},l=[];for(let r=-2;r<=102;r+=4)l.push([r,a(r)-4]);e.line(y,.9,1.3,l,!0);for(let r=2;r<=98;r+=8)e.line(y,.9,1.1,[[r,a(r)-4],[r,a(r)+.5]]);for(let[r,h]of i)t.strokeStyle=`rgba(${G},0.3)`,t.lineWidth=1,t.beginPath(),t.arc(r,n,h+2,Math.PI,0),t.stroke();e.shape(y,.95,()=>{t.moveTo(4,152),t.quadraticCurveTo(17,158,32,151),t.lineTo(30,155),t.quadraticCurveTo(17,161,6,155),t.closePath()}),e.shape(y,.8,()=>{t.moveTo(10,153.6),t.quadraticCurveTo(17,144.5,25,153.2),t.closePath()}),e.ripples(.26,146,170,8,36,96),e.title("\u62F1\u5BB8\u6865",88,12,8.5)},e=>{let{ctx:t,rng:o}=e;e.wash(y,.26,0,98,.06);let n=44,s=33,i=15.5,c=21,a=(w,_)=>_+2.9*(1-Math.abs(w-n)/i),l=s+2+(c-2)/2,r=(w,_,x,P)=>[[w,a(w,x)],[_,a(_,x)],[_,a(_,P)],[w,a(w,P)]],h=r(n-i,n,s+2,s+c),u=r(n,n+i,s+2,s+c),d=()=>{t.rect(n-9,s-1.6,18,3.6),t.moveTo(n+9,s-1.6),t.ellipse(n,s-1.6,9,2.4,0,0,Math.PI*2)},v=()=>t.rect(n-8.1,s+c+2,16.2,3);for(let w of[d,v])e.shape(dt,.9,w),e.shape(y,.4,w);e.poly(dt,.9,h),e.poly(dt,.9,u),e.poly(y,.4,h),e.poly(y,.62,u),e.line(G,.3,.9,[[n-i+2.6,a(n-i+2.6,s+2)+1.5],[n-i+2.6,a(n-i+2.6,s+c)-1.5]]),t.strokeStyle=`rgba(${y},0.8)`,t.lineWidth=1.1,t.lineJoin="round",t.beginPath(),[...h.slice(0,1),[n,a(n,s+2)],[n+i,a(n+i,s+2)],[n+i,a(n+i,s+c)],[n,a(n,s+c)],[n-i,a(n-i,s+c)]].forEach(([w,_],x)=>x?t.lineTo(w,_):t.moveTo(w,_)),t.closePath(),t.moveTo(n+9,s-1.6),t.ellipse(n,s-1.6,9,2.4,0,0,Math.PI*2),t.moveTo(n-9,s-1.6),t.lineTo(n-9,s+2),t.moveTo(n+9,s-1.6),t.lineTo(n+9,s+2),t.rect(n-8.1,s+c+2,16.2,3),t.stroke(),e.line(y,.7,.8,[[n,a(n,s+2)],[n,a(n,s+c)]]),e.line(y,1,1.5,[[n-i,a(n-i,l)],[n,a(n,l)],[n+i,a(n+i,l)]]),e.shape(y,1,()=>t.ellipse(n,s-1.6,5.4,1.4,0,0,Math.PI*2)),e.hill(y,.2,104,[[-2,82],[14,76],[30,80],[52,74],[72,79],[102,76]]),e.hill(y,.42,108,[[-2,92],[16,86],[34,90],[50,85],[66,89],[84,84],[102,88]]);let p=[[4,127],[16,111],[84,111],[96,127]];e.poly(y,1,p),e.poly(y,1,[[30,111.4],[34,106.6],[62,106.6],[66,111.4]]);for(let[w,_]of[[36,6.5],[40.5,4.5],[47,7],[55,3.5],[60,6],[20,4],[26,2.6],[76,4.4]]){let x=w>30&&w<66?106.8:111.2;e.line(y,1,1.5,[[w,x],[w,x-_]])}e.shape(y,.72,()=>{t.moveTo(-2,132),t.lineTo(-2,128.4),t.quadraticCurveTo(50,125.6,102,128.4),t.lineTo(102,132),t.closePath()}),e.poly(y,.26,[[4,133],[16,145],[84,145],[96,133]]),e.ripples(.3,136,148,6),e.line(G,.4,1,[[30,140],[44,140]]),e.line(G,.35,1,[[54,143],[64,143]]);let m=[[150,-8,108],[156,-14,114],[163,-20,120]];for(let[w,_,x]of m)e.line(y,.55,1.1,[[_,w+2],[50,w],[x,w+2]],!0);for(let w=0;w<3;w++){let _=152.6+w*6.4;for(let x=3+w%2*2.5;x<98;x+=5)e.line(dt,.42,.9,[[x,_+1],[x+.5,_-1.4]])}e.line(y,.5,.9,[[50,149.4],[44,172]]);for(let[w,_]of[[3,1],[97,-1]])for(let x=0;x<6;x++){let P=w+_*x*1.6,R=o.range(16,26),g=_*o.range(1,4);e.line(y,.85,.9,[[P,174],[P+g*.4,174-R*.6],[P+g,174-R]],!0),e.line(y,.85,1.8,[[P+g,174-R],[P+g*1.3,174-R-3.4]])}e.title("\u826F\u6E1A\u53E4\u57CE",88,12,8)},e=>{let{ctx:t,rng:o}=e;e.wash(y,.38,0,104),t.save(),t.beginPath(),t.arc(68,36,12.5,0,Math.PI*2),t.clip(),e.shape(G,1,()=>{t.rect(50,18,36,36),t.moveTo(73.5+11.5,33),t.arc(73.5,33,11.5,0,Math.PI*2)},"evenodd"),t.restore(),e.glow(G,.18,66,37,24),e.hill(y,.36,118,[[30,118],[44,112],[62,113],[80,110],[102,112]]);for(let n=124;n<148;n+=4){let s=et(10,3,(n-124)/24);e.line(G,.55,1.1,[[66-s/2,n],[66+s/2,n]])}e.ripples(.2,122,150,6,40,96),e.shape(y,.9,()=>{t.moveTo(-2,178),t.lineTo(-2,142),t.quadraticCurveTo(24,135,46,146),t.quadraticCurveTo(72,156,102,158),t.lineTo(102,178),t.closePath()});for(let n=0;n<14;n++){let s=o.range(2,60),i=s<24?140-(24-s)*.1:140+(s-24)*.3;e.line(y,.85,.8,[[s,i+1],[s+o.range(1,3),i-o.range(3,6)]])}e.glow(dt,.55,32,84,34),e.glow(y,.2,32,84,28),e.taper(y,1,7,3,[[14,146],[20,124],[18,104],[24,82],[28,64]]),e.taper(y,1,3.4,1.1,[[20,104],[38,76],[52,62]]),e.taper(y,1,3,1,[[24,84],[11,66],[4,56]]),e.taper(y,1,2,.8,[[28,66],[30,48]]);for(let n=0;n<30;n++){let s=et(2,58,n/29)+o.range(-2,2),i=48+Math.abs(s-30)*.45+o.range(0,8),c=o.range(48,84),a=o.range(10,20)*(c/64),l=[[s,i],[s+1,i+c*.45],[s+a*.55,i+c*.8],[s+a,i+c]];e.line(dt,.6,2.8,l,!0),e.line(y,.75,1.2,l,!0)}e.title("\u6653\u98CE\u6B8B\u6708",89,58,7.5)},e=>{let{ctx:t,rng:o}=e;e.hill(y,.22,106,[[-2,88],[12,80],[26,86],[40,92],[52,106]]),e.hill(y,.6,106,[[26,106],[42,96],[56,88],[68,85],[84,89],[102,96]]),e.poly(y,1,[[62.4,88],[69.6,88],[67.6,42],[64.4,42]]);for(let i=84;i>44;i-=5){let c=et(5,2.8,(88-i)/46);e.line(y,1,1.3,[[66-c,i],[66+c,i]])}e.line(y,1,1.3,[[66,43],[66,30]]),e.disc(y,1,66,36,1.4),e.ripples(.16,108,118,4),e.shape(y,.7,()=>{t.moveTo(-2,138),t.lineTo(-2,131),t.lineTo(40,130.6),t.quadraticCurveTo(50,121,60,130.6),t.lineTo(102,130.2),t.lineTo(102,138),t.closePath(),t.moveTo(55,138),t.arc(50,138,5,0,Math.PI,!0),t.closePath()},"evenodd"),e.wash(y,.18,139,150);let n=i=>{e.taper(y,.9,2,1,[[i,131],[i-.5,110]]);for(let c=0;c<8;c++){let a=i-7+c*2,l=[[a,105+Math.abs(a-i)*.45],[a+1.6,127-o.range(0,5)]];e.line(dt,.7,2,l),e.line(y,.45,.8,l)}},s=i=>{e.taper(y,.9,2,1,[[i,131],[i+.6,116],[i+3,110]]);for(let c=0;c<18;c++){let a=o.range(0,Math.PI*2),l=Math.sqrt(o.next())*6.5;e.disc(xt,.8,i+Math.cos(a)*l,111+Math.sin(a)*l*.75,2)}};[5,36,64,95].forEach(n),[20.5,79.5].forEach(s),e.ripples(.2,150,170,6),e.taper(y,1,3.6,1.2,[[-2,18],[12,26],[26,29],[40,40],[48,52]]),e.taper(y,1,1.8,.7,[[22,28],[28,16],[34,10]]),e.taper(y,1,1.5,.6,[[36,37],[46,33]]);for(let[i,c,a]of[[14,23,3.4],[27,18,3],[34,10,2.8],[30,33,3.4],[45,33,2.8],[42,44,3.2],[48,52,2.6],[7,27,2.8],[20,31,2.4]]){for(let l=0;l<5;l++){let r=l/5*Math.PI*2+i;e.disc(xt,.9,i+Math.cos(r)*a*.55,c+Math.sin(r)*a*.55,a*.55)}e.disc(y,.85,i,c,a*.22)}e.title("\u82CF\u5824\u6625\u6653",89,12,7.5)},e=>{let{ctx:t,rng:o}=e;e.wash(y,.46,0,92,.12),e.glow(xt,.22,66,86,34),e.glow(G,.16,26,32,16),e.disc(G,.85,26,32,7),e.hill(y,.24,92,[[-2,82],[14,78],[30,82],[46,86],[62,84],[102,86]]),e.hill(y,.5,94,[[40,94],[56,86],[70,80],[82,81],[94,85],[102,88]]);let n=75,s=81;e.poly(y,.42,[[n-2.2,s],[n+2.2,s],[n+1.1,s-10.5],[n-1.1,s-10.5]]);for(let a=0;a<6;a++){let l=s-1.3-a*1.7,r=et(3.2,1.9,a/5);e.line(y,.42,.6,[[n-r,l],[n+r,l]])}e.line(y,.42,.6,[[n,s-10.5],[n,s-13.5]]),e.rect(y,.5,0,93.6,100,1.2),e.ripples(.22,96,104,5);let i=a=>112-a*.1+Math.sin(a*.45)*.8+Math.sin(a*1.3+1)*.4,c=[];for(let a=0;a<26;a++){let l=o.range(-2,100),r=et(102,i(l)-4,Math.sqrt(o.next()));c.push([l,r,o.range(4,11)*(.5+(r-100)/20)])}e.shape(y,.55,()=>{t.moveTo(-2,100),t.lineTo(102,100);for(let a=102;a>=-2;a-=4)t.lineTo(a,i(a)-1);t.closePath()});for(let[a,l,r]of c)e.line(G,.55,.9,[[a,l],[a+r,l-r*.06]],!1);for(let a=0;a<14;a++){let l=o.range(0,96),r=et(104,i(l)-3,o.next());e.line(y,.7,1.1,[[l,r+.6],[l+o.range(3,7)/2,r-.4],[l+o.range(4,8),r+.4]],!0)}for(let a=0;a<10;a++){let l=2+a*1.3,r=l+1.3;e.shape(y,a<3?1:(1-(a-3)/7)**1.3,()=>{t.moveTo(-2,i(-2)+l);for(let h=-2;h<=102;h+=2)t.lineTo(h,i(h)+l+(a?Math.sin(h*.31+a)*.25*a:0));for(let h=102;h>=-2;h-=2)t.lineTo(h,i(h)+r+Math.sin(h*.31+a+1)*.25*(a+1));t.closePath()})}e.shape(G,1,()=>{t.moveTo(-2,i(-2)+2.6);for(let a=-2;a<=102;a+=2)t.lineTo(a,i(a)-1.4-Math.abs(Math.sin(a*.9))*1.4);for(let a=102;a>=-2;a-=2)t.lineTo(a,i(a)+2.6);t.closePath()});for(let a=0;a<70;a++){let l=o.range(-2,102),r=Math.pow(o.next(),1.6)*7;e.disc(G,o.range(.5,.95),l,i(l)-1.6-r,o.range(.4,1.1)*(1-r/10))}for(let a=0;a<16;a++){let l=o.range(0,100);e.line(G,.45,.8,[[l,i(l)+2.4],[l+o.range(-.6,.6),i(l)+o.range(4,7)]])}e.ripples(.2,124,150,8),e.line(G,.3,.8,[[18,132],[34,132]]),e.line(G,.25,.8,[[56,140],[70,140]]),e.shape(y,.9,()=>{t.moveTo(-2,178),t.lineTo(-2,150),t.lineTo(44,158),t.lineTo(102,170),t.lineTo(102,178),t.closePath()});for(let[a,l,r,h]of[[-2,156,40,163.4],[-2,162,36,168.6],[-2,168,30,173.4]])e.line(y,1,.6,[[a,l],[r,h]]);e.line(G,.3,.7,[[-2,150.6],[44,158.6],[102,170.6]]),e.title("\u94B1\u5858\u6F6E\u6D8C",88,12,8)}];var Ot={DISK:0,RIPPLE:3,STAR:4,SKYLANTERN:6,RISE:7,BAND:8},mt=Math.PI/180;function ti(e){let t=.012*Math.sin(e*2.3+.7)+.006*Math.sin(e*5.1),o=.015+.006*Math.sin(e*3.7+1.3),n=.55+.45*Math.sin(e*1.9+2.1);return{c:t,w:o,s:n}}var so=(e,t)=>{var o;return(o=performance.measure)==null?void 0:o.call(performance,"glt:"+e,{start:t,end:performance.now()})};function yn({seed:e=1229,density:t=1}={}){let o=new qt(e),n=[],s=[],i=[],c=(g,E,b,T,C,B,z,W=0,U=1,st=0)=>{n.push(g,E,b),s.push(T,C,B,o.next()),i.push(z,W,U,st)},a=Math.round(36e3*t);for(let g=0;g<a;g++){let E=.5+13.8*Math.pow(o.next(),2.05),b;o.chance(.66)?b=o.int(3)*(Math.PI*2/3)+Math.log(E/.5)*1.9+o.normal()*(.1+.014*E):o.chance(.35)?b=(o.int(3)+.5)*(Math.PI*2/3)+Math.log(E/.5)*1.9+o.normal()*.07:b=o.range(0,Math.PI*2);let T=o.normal()*(.02+.01*E),C=o.next(),B=C<.66?0:C<.82?1:C<.89?2:C<.96?4:3,z=Math.max(.2,1.22-.072*E),W=o.range(.2,.58)*z*(o.chance(.045)?2.6:1),U=o.chance(.08)?1:0;c(Math.cos(b)*E,T,Math.sin(b)*E,Ot.DISK,B,W,o.range(.028,.055),U,o.range(.5,1.5))}let l=Math.round(4200*t);for(let g=0;g<l;g++){let E=.42+Math.abs(o.normal())*1.25,b=o.range(0,Math.PI*2),T=Math.abs(o.normal())*.05*Math.exp(-E*.6);c(Math.cos(b)*E,T,Math.sin(b)*E,Ot.DISK,o.chance(.72)?0:o.chance(.5)?3:4,o.range(.22,.58),o.range(.026,.048),o.chance(.06)?1:0,o.range(.6,1.4))}let r=7,h=Math.round(640*t);for(let g=0;g<r;g++)for(let E=0;E<h;E++){let b=E/h*Math.PI*2+o.range(-.01,.01);n.push(b,g/r,o.normal()*.04),s.push(Ot.RIPPLE,o.chance(.75)?0:4,o.range(.45,.85),o.next()),i.push(o.range(.028,.042),0,1,0)}let u=Math.round(320*Math.max(.5,t));for(let g=0;g<u;g++){let E=.5+4.2*Math.pow(o.next(),1.6);c(o.range(0,Math.PI*2),o.next(),E,Ot.RISE,o.chance(.8)?0:3,o.range(.5,1),o.range(.035,.055),0,o.range(.12,.3))}let d=performance.now(),v=Math.max(.6,t),p=Math.round(6500*v),m=g=>{let E=o.range(0,Math.PI*2),b=Math.sqrt(1-g*g)*Math.cos(E),T=Math.sqrt(1-g*g)*Math.sin(E),C=o.range(95,120),B=Math.pow(o.next(),3.4),z=o.next(),W=z<.6?3:z<.82?0:4;c(b*C,g*C,T*C,Ot.STAR,W,.25+B*1.9,o.range(.35,.7)*(.8+B*.9),0,o.range(.4,1.8),.6)};for(let g=0;g<p;g++)m(o.range(-.2,1));so("sky-stars",d),d=performance.now();let w=Math.max(.5,t),_=Math.round(9e3*w),x=g=>Math.atan2(Math.sin(g),Math.cos(g)),P=(g,E,b)=>{let T=Array.from({length:Math.round(40*(b-E)/3.7)},()=>({u:o.range(E,b),v:o.normal()*.035,s:o.range(.012,.035)})),C=0;for(let B=0;C<g&&B<g*4;B++){let z,W;if(o.chance(.35)){let f=T[o.int(T.length)];z=f.u+o.normal()*f.s*1.6,W=f.v+o.normal()*f.s}else z=o.range(E,b),W=o.normal()*(o.chance(.7)?.045:.1);z=x(z);let U=ti(z),st=Math.exp(-(((W-U.c)/U.w)**2))*(1-yt(1.2,1.9,Math.abs(z)));if(o.next()<.85*U.s*st)continue;let J=.5+.5*Math.cos(z);if(o.next()>.55+.45*J)continue;let St=Math.cos(W),bt=Math.pow(o.next(),4)*(.7+.3*J),Rt=o.next(),lt=Rt<.55?3:Rt<.8?4:0,it=o.range(100,115);c(St*Math.cos(z),St*Math.sin(z),Math.sin(W),Ot.BAND,lt,.22+bt*1.2,o.range(.16,.3)*(.8+bt),it,o.range(.4,1.8),.7),C++}};P(_,1.3,5),so("milky-way",d),d=performance.now(),o=new qt(e+7);let R=Math.round(6500*v*(.8/1.2));for(let g=0;g<R;g++)m(o.range(-1,-.2));P(Math.round(_*(2.58/3.7)),5,Math.PI*2+1.3);for(let g of _n){let E=kt(g.ra*15,g.dec),b=io(ao(E,[0,1,0])),T=ao(E,b),C=Math.round(g.n*v);for(let B=0;B<C;B++){let z=Math.abs(o.normal())*g.r*(o.chance(.3)?.45:1),W=o.range(0,Math.PI*2),U=Math.cos(W)*z*g.e,st=Math.sin(W)*z,J=io([E[0]+b[0]*U+T[0]*st,E[1]+b[1]*U+T[1]*st,E[2]+b[2]*U+T[2]*st]),St=o.range(100,118),bt=Math.pow(o.next(),4);c(J[0]*St,J[1]*St,J[2]*St,Ot.STAR,o.chance(.6)?3:4,.2+bt*.9,o.range(.22,.4)*(.8+bt),0,o.range(.4,1.8),.75)}}return so("south-sky",d),{main:{pos:new Float32Array(n),a:new Float32Array(s),b:new Float32Array(i)}}}var Bt={lat:32,lon:118.8,utc:Date.UTC(2027,1,5,13,0),facing:180,eggs:!0},xn={landscape:155,portrait:157},_n=[{ra:5.39,dec:-69.75,r:.075,e:1.35,n:900},{ra:.877,dec:-72.83,r:.04,e:1.5,n:380}];function ro(){return _n.map(e=>kt(e.ra*15,e.dec))}var ei=.35,io=e=>{let t=Math.hypot(e[0],e[1],e[2]);return[e[0]/t,e[1]/t,e[2]/t]},ao=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]];function oi(){return((280.46061837+360.98564736629*(Bt.utc/864e5+24405875e-1-2451545)+Bt.lon)%360+360)%360}function ni(e,t){let o=(oi()-e)*mt,n=t*mt,s=Bt.lat*mt,i=Math.asin(Math.sin(s)*Math.sin(n)+Math.cos(s)*Math.cos(n)*Math.cos(o)),c=Math.atan2(-Math.cos(n)*Math.sin(o),Math.sin(n)*Math.cos(s)-Math.cos(n)*Math.sin(s)*Math.cos(o));return{alt:i,az:c}}function si(e,t){let o=t+Math.PI-ei-Bt.facing*mt;return[-Math.sin(o)*Math.cos(e),Math.sin(e),Math.cos(o)*Math.cos(e)]}function kt(e,t){let{alt:o,az:n}=ni(e,t);return si(o,n)}function be(e,t){let o=192.85948*mt,n=27.12825*mt,s=122.93192*mt,i=e*mt,c=t*mt,a=Math.asin(Math.sin(n)*Math.sin(c)+Math.cos(n)*Math.cos(c)*Math.cos(s-i)),l=Math.cos(c)*Math.sin(s-i),r=Math.cos(n)*Math.sin(c)-Math.sin(n)*Math.cos(c)*Math.cos(s-i);return[((o+Math.atan2(l,r))/mt+360)%360,a/mt]}function En(){let e=kt(...be(0,0)),t=io(kt(...be(0,90))),o=ao(t,e);return[e,o,t]}var wn=[1.95,1.98,2.1],ii=[[11.062,61.751,1.8,[2.2,1.9,1.5]],[11.031,56.382,2.35],[11.897,53.695,2.4],[12.257,57.033,3.3],[12.9,55.96,1.75],[13.399,54.925,2.2],[13.792,49.313,1.85],[13.42,54.988,4],[5.919,7.407,.45,[2.45,1.45,.85]],[5.242,-8.202,.13,[1.7,1.9,2.5]],[5.419,6.35,1.64,[1.8,1.95,2.4]],[5.796,-9.67,2.06,[1.8,1.95,2.4]],[5.679,-1.943,1.75,[1.8,1.95,2.4]],[5.604,-1.202,1.7,[1.8,1.95,2.4]],[5.533,-.299,2.2,[1.8,1.95,2.4]],[6.752,-16.716,-1.46,[1.55,1.85,2.6]],[6.399,-52.696,.4,[2.4,1.85,1.3]],[7.655,5.225,.34,[2.15,2.05,1.85]],[4.599,16.509,.86,[2.45,1.6,1]],[5.278,45.998,.08,[2.3,2.1,1.6]],[7.577,31.888,1.58],[7.755,28.026,1.14,[2.3,1.95,1.45]],[12.443,-63.099,.76,[1.7,1.9,2.5]],[12.795,-59.689,1.25,[1.7,1.9,2.5]],[12.519,-57.113,1.64,[2.45,1.5,.95]],[12.252,-58.749,2.79],[12.356,-60.401,3.59,[2.3,1.9,1.4]],[14.66,-60.834,-.27,[2.3,2.05,1.6]],[14.064,-60.373,.61,[1.7,1.9,2.5]],[1.629,-57.237,.46,[1.7,1.9,2.5]],[22.961,-29.622,1.16],[16.49,-26.432,.96,[2.45,1.45,.85]],[17.56,-37.104,1.62,[1.75,1.95,2.45]],[20.427,-56.735,1.94,[1.75,1.95,2.45]],[22.137,-46.961,1.74,[1.75,1.95,2.45]],[9.22,-69.717,1.68],[16.811,-69.028,1.91,[2.4,1.7,1.1]],[8.375,-59.51,1.86,[2.3,1.8,1.3]],[5.585,9.934,3.4],[6.378,-17.956,1.98,[1.75,1.95,2.45]],[7.14,-26.393,1.84,[2.3,2.1,1.85]],[6.977,-28.972,1.5,[1.75,1.95,2.45]],[7.401,-29.303,2.45,[1.75,1.95,2.45]],[7.05,-23.834,3,[2.3,2,1.6]],[7.453,8.289,2.9,[1.75,1.95,2.45]],[4.477,19.18,3.53,[2.4,1.85,1.3]],[4.382,17.543,3.76,[2.4,1.85,1.3]],[4.33,15.628,3.65,[2.4,1.85,1.3]],[5.438,28.607,1.65,[1.75,1.95,2.45]],[5.627,21.143,3,[1.75,1.95,2.45]],[6.732,25.131,3,[2.4,1.85,1.3]],[6.383,22.514,2.88,[2.4,1.6,1]],[7.335,21.982,3.53],[7.068,20.57,3.9,[2.3,2.1,1.7]],[6.629,16.399,1.93],[5.992,44.948,1.9],[5.995,37.213,2.62],[4.95,33.166,2.69,[2.4,1.7,1.1]],[13.665,-53.466,2.3,[1.75,1.95,2.45]],[12.692,-48.96,2.17],[14.111,-36.37,2.06,[2.4,1.85,1.3]],[13.926,-47.288,3.4,[1.75,1.95,2.45]],[3.791,24.105,2.87,[1.75,1.95,2.5]],[3.819,24.053,3.62,[1.75,1.95,2.5]],[3.748,24.113,3.7,[1.75,1.95,2.5]],[3.763,24.368,3.87,[1.75,1.95,2.5]],[3.772,23.948,4.18,[1.75,1.95,2.5]],[3.754,24.467,4.3,[1.75,1.95,2.5]],[16.091,-19.806,2.6,[1.75,1.95,2.45]],[16.006,-22.622,2.3,[1.75,1.95,2.45]],[15.981,-26.114,2.9,[1.75,1.95,2.45]],[15.949,-29.214,3.9],[16.353,-25.593,2.9,[1.75,1.95,2.45]],[16.598,-28.216,2.8,[1.75,1.95,2.45]],[16.836,-34.293,2.3,[2.4,1.75,1.15]],[16.865,-38.047,3,[1.75,1.95,2.45]],[16.91,-42.362,3.6,[2.4,1.75,1.15]],[17.203,-43.239,3.3],[17.622,-42.998,1.86,[2.3,2.1,1.7]],[17.793,-40.127,3,[2.3,2.1,1.7]],[17.708,-39.03,2.4,[1.75,1.95,2.45]],[17.513,-37.296,2.7,[1.75,1.95,2.45]],[14.261,19.18,-.05,[2.45,1.75,1.15]],[13.42,-11.161,.97,[1.7,1.9,2.5]],[20.69,45.28,1.25]],ai=[[18.616,38.784,.03,[1.7,1.9,2.5]],[18.746,37.605,4.3],[18.908,36.899,4.3],[18.982,32.69,3.25],[18.835,33.363,3.5],[19.846,8.868,.77,[2.1,2.05,2]],[19.771,10.613,2.7],[19.922,6.407,3.7]],ri=.6;function kn(){let e=ii.map(([s,i,c,a])=>({d:kt(s*15,i),m:c,c:a||wn}));ai.forEach(([s,i,c,a],l)=>{let r=Bt.eggs&&(l===0||l===5)?ri:0;e.push({d:kt(s*15,i),m:c-r,c:a||wn})});let t=new Float32Array(e.length*3),o=new Float32Array(e.length),n=new Float32Array(e.length*3);return e.forEach((s,i)=>{t.set(s.d,i*3),o[i]=s.m,n.set(s.c,i*3)}),{d:t,m:o,c:n,count:e.length}}var le=4,Tn=92,li=".title-block, .poem, .letter, .top-right",ci=`
// Dim what lies behind the crown: how close the camera ray to P passes to the crown's centre,
// in crown radii (the crown is a cloud of lights, so it never hides completely).
float crownVis(vec3 P) {
  vec3 rad = vec3(${H.rx.toFixed(2)}, ${H.ry.toFixed(2)}, ${H.rx.toFixed(2)});
  vec3 o = (cameraPosition - vec3(0.0, ${H.cy.toFixed(2)}, 0.0)) / rad;
  vec3 d = (P - cameraPosition) / rad;
  float t = clamp(-dot(o, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
  return smoothstep(0.85, 1.1, length(o + d * t));
}
`,hi=`
#define SLOTS ${le}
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
`,ui=`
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
${ci}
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
`;function fi(e,t){let o=e.x/H.rx,n=(e.y-H.cy)/H.ry,s=e.z/H.rx,i=(t.x-e.x)/H.rx,c=(t.y-e.y)/H.ry,a=(t.z-e.z)/H.rx,l=N(-(o*i+n*c+s*a)/(i*i+c*c+a*a),0,1);return Math.hypot(o+i*l,n+c*l,s+a*l)}var Re=class{constructor(t,{force:o=null}={}){let n=a=>Array.from({length:le},()=>new xe(0,0,0,a));this.uniforms={u_time:t.u_time,u_fade:t.u_fade,u_dpr:t.u_dpr,u_res:t.u_res,u_skyRot:t.u_skyRot,u_pal:t.u_pal,u_mA:{value:n(-1e6)},u_mB:{value:n(1)},u_mC:{value:n(0)}};let s=[],i=[];for(let a=0;a<le;a++)s.push(0,-1,a,1,-1,a,1,1,a,0,1,a),i.push(a*4,a*4+1,a*4+2,a*4,a*4+2,a*4+3);let c=new rt;c.setAttribute("position",new Et(s,3)),c.setIndex(i),c.setDrawRange(0,0),this.geometry=c,this.material=new ht({uniforms:this.uniforms,vertexShader:hi,fragmentShader:ui,blending:zt,transparent:!0,depthTest:!0,depthWrite:!1,side:Wo}),this.object=new Ut(c,this.material),this.object.frustumCulled=!1,this.ends=new Array(le).fill(-1/0),this.next=null,this.queue=[],this.force=o,this.rand=Math.random,this.stillRand=sn(20260217),this._p=new S}update(t,o,{live:n=!0,quiet:s=!1,frozen:i=!1}={}){if(!n)this.next=null,this.queue.length=0;else{if(this.next===null&&(this.next=t+1.5+this.rand()*3),!s&&!document.hidden){for(;this.queue.length&&this.queue[0].at<=t;)this._spawn(t,o,this.rand,this.queue.shift().like);if(t>=this.next){let c=this._spawn(t,o,this.rand);c&&this.rand()<.2&&this.queue.push({at:t+.18+this.rand()*.5,like:c}),this.next=t+(c?Math.min(16,2.5-Math.log(1-this.rand())*3.5):1)}}else t>=this.next&&(this.next=t+1.5);this.force!==null&&!this._busy(t)&&this._spawn(t,o,i?this.stillRand:this.rand,null,i?this.force:0)}this.geometry.setDrawRange(0,this._busy(t)?le*6:0)}get active(){return this.geometry.drawRange.count>0}_busy(t){return this.ends.some(o=>o>t)}_spawn(t,o,n,s=null,i=0){let c=this.ends.findIndex(m=>m<=t);if(c<0)return null;let a=this._plan(o,n,s)||(this.force!==null&&!s?this._plan(o,n,null,!1):null);if(!a)return null;let l=-this.uniforms.u_skyRot.value,r=Math.cos(l),h=Math.sin(l),u=o.position;for(let m of[a.p0,a.p1]){m.sub(u);let w=r*m.x-h*m.z;m.z=h*m.x+r*m.z,m.x=w}let d=t-i*a.life,v=a.life*a.tail/a.travel,p=this.uniforms;return p.u_mA.value[c].set(a.p0.x,a.p0.y,a.p0.z,d),p.u_mB.value[c].set((a.p1.x-a.p0.x)/a.life,(a.p1.y-a.p0.y)/a.life,(a.p1.z-a.p0.z)/a.life,a.life),p.u_mC.value[c].set(v,a.gain,a.width,0),this.ends[c]=d+a.life+v,a}_plan(t,o,n,s=!0){let i=s?this._textBoxes():[],c=typeof window>"u"?1:window.innerWidth,a=typeof window>"u"?1:window.innerHeight,l=Math.min(c,a),r=2*l/c,h=2*l/a,u=o(),d=u<.14?"long":u<.3?"short":"medium";for(let v=0;v<90;v++){let p=d==="long"&&v>=50?"medium":d,m,w,_,x,P,R;if(n){_=n.ang+(o()-.5)*.1;let B=(.05+o()*.08)*(o()<.5?-1:1),z=(o()-.3)*.12;m=n.x0+(-Math.sin(_)*B+Math.cos(_)*z)*r,w=n.y0+(Math.cos(_)*B+Math.sin(_)*z)*h,x=n.travel*(.75+o()*.3),P=n.tail*(.8+o()*.3),R=n.life*(.7+o()*.35)}else if(p==="long"){let B=o()<.5;m=(B?-1:1)*(.78+o()*.16),w=.6+o()*.34;let z=(5+20*o())*Math.PI/180;_=B?-z:Math.PI+z;let W=Math.min((.94+Math.abs(m))/(Math.cos(z)*r),(w-.14)/(Math.sin(z)*h));if(x=Math.min(1.6,W*(.82+o()*.16)),x<.85)continue;P=x*(.4+o()*.2),R=1.5+o()*.7}else{let B=o()<.7;m=(o()*2-1)*.88,w=B?.68+o()*.27:.25+o()*.6;let z=m<-.25?!0:m>.25?!1:o()<.5,W=(B?6+18*o():18+30*o())*Math.PI/180;_=z?-W:Math.PI+W;let U=p==="short";x=U?.2+o()*.12:.35+o()*.3,P=x*(.38+o()*.17),R=U?.5+o()*.3:.7+o()*.5+x*.4}let g=m+Math.cos(_)*x*r,E=w+Math.sin(_)*x*h;if(!this._clear(t,m,w,g,E,i))continue;let b=this._sky(t,m,w,new S),T=this._sky(t,g,E,new S),C=p==="long"?1.2+o()*.2:o()<.12?1.35:.75+o()*.35;return{x0:m,y0:w,ang:_,travel:x,tail:P,life:R,p0:b,p1:T,gain:C,width:(p==="long"?.72:.62)+o()*.2,size:p}}return null}_sky(t,o,n,s){return s.set(o,n,.5).unproject(t).sub(t.position).normalize(),s.multiplyScalar(Tn).add(t.position)}_clear(t,o,n,s,i,c){let a=0;for(let l=0;l<=6;l++){let r=l/6,h=o+(s-o)*r,u=n+(i-n)*r;if(Math.abs(h)>.96||u>.96||u<.12)return!1;for(let v of c)if(h>v[0]&&h<v[2]&&u>v[1]&&u<v[3])return!1;let d=this._sky(t,h,u,this._p);if(d.y<t.position.y+Tn*.045)return!1;fi(t.position,d)<1.12&&a++}return a===0}_textBoxes(){let t=[];if(typeof document>"u")return t;let o=window.innerWidth,n=window.innerHeight,s=12;for(let i of document.querySelectorAll(li)){let c=i.getBoundingClientRect();c.width<4||c.height<4||t.push([(c.left-s)/o*2-1,1-(c.bottom+s)/n*2,(c.right+s)/o*2-1,1-(c.top-s)/n*2])}return t}};var ze=140,pi=[["\u5929\u72FC\u661F",6.752,-16.716],["\u53C2\u5BBF\u56DB",5.919,7.407],["\u53C2\u5BBF\u4E03",5.242,-8.202],["\u5357\u6CB3\u4E09",7.655,5.225],["\u6BD5\u5BBF\u4E94",4.599,16.509],["\u4E94\u8F66\u4E8C",5.278,45.998],["\u5317\u6CB3\u4E8C",7.577,31.888],["\u5317\u6CB3\u4E09",7.755,28.026],["\u8001\u4EBA\u661F\uFF08\u5BFF\u661F\uFF09",6.399,-52.696],["\u7EC7\u5973\u661F",18.616,38.784],["\u725B\u90CE\u661F",19.846,8.868],["\u5357\u95E8\u4E8C\uFF08\u534A\u4EBA\u9A6C\u5EA7 \u03B1\uFF09",14.66,-60.834]],di=[{name:"\u730E\u6237\u5EA7",stars:[[5.919,7.407],[5.419,6.35],[5.585,9.934],[5.679,-1.943],[5.604,-1.202],[5.533,-.299],[5.796,-9.67],[5.242,-8.202]],lines:[[2,0],[2,1],[0,3],[1,5],[3,4],[4,5],[3,6],[5,7]]},{name:"\u5927\u72AC\u5EA7",stars:[[6.752,-16.716],[6.378,-17.956],[7.14,-26.393],[6.977,-28.972],[7.401,-29.303],[7.05,-23.834]],lines:[[1,0],[0,5],[5,2],[2,3],[2,4]]},{name:"\u5C0F\u72AC\u5EA7",stars:[[7.655,5.225],[7.453,8.289]],lines:[[0,1]]},{name:"\u91D1\u725B\u5EA7",stars:[[4.599,16.509],[4.477,19.18],[4.382,17.543],[4.33,15.628],[5.438,28.607],[5.627,21.143]],lines:[[3,2],[2,1],[1,4],[3,0],[0,5]]},{name:"\u5FA1\u592B\u5EA7",stars:[[5.278,45.998],[5.992,44.948],[5.995,37.213],[5.438,28.607],[4.95,33.166]],lines:[[0,1],[1,2],[2,3],[3,4],[4,0]]},{name:"\u5317\u6597\u4E03\u661F\uFF08\u5927\u718A\u5EA7\uFF09",stars:[[11.062,61.751],[11.031,56.382],[11.897,53.695],[12.257,57.033],[12.9,55.96],[13.399,54.925],[13.792,49.313]],lines:[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]]},{name:"\u5357\u5341\u5B57\u5EA7",off:[0,30],stars:[[12.443,-63.099],[12.519,-57.113],[12.795,-59.689],[12.252,-58.749]],lines:[[0,1],[2,3]]},{name:"\u5929\u874E\u5EA7",stars:[[16.091,-19.806],[16.006,-22.622],[15.981,-26.114],[15.949,-29.214],[16.353,-25.593],[16.49,-26.432],[16.598,-28.216],[16.836,-34.293],[16.865,-38.047],[16.91,-42.362],[17.203,-43.239],[17.622,-42.998],[17.793,-40.127],[17.708,-39.03],[17.56,-37.104],[17.513,-37.296]],lines:[[0,1],[1,2],[2,3],[1,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15]],mid:[0,1,2,3,4,5,6]},{name:"\u534A\u4EBA\u9A6C\u5EA7",stars:[[14.66,-60.834],[14.064,-60.373],[13.665,-53.466],[12.692,-48.96],[14.111,-36.37],[13.926,-47.288]],lines:[[0,1],[1,2],[2,3],[2,5],[5,4]]}],mi=[["\u94F6\u6CB3","gal",240,0],["\u94F6\u6CB3","gal",150,0],["\u94F6\u6CB3\uFF08\u9E4A\u6865\uFF09","gal",56,0],["\u94F6\u6CB3","gal",305,0],["\u5927\u9EA6\u54F2\u4F26\u4E91","eq",5.39,-69.75],["\u5C0F\u9EA6\u54F2\u4F26\u4E91","eq",.877,-72.83],["\u6634\u661F\u56E2","eq",3.791,24.105]],gi=e=>{let t=Math.hypot(e[0],e[1],e[2]);return[e[0]/t,e[1]/t,e[2]/t]},co=(e,t)=>kt(e*15,t),jt=(e,t,o)=>{let n=Math.min(1,Math.max(0,(o-e)/(t-e)));return n*n*(3-2*n)},vi=e=>{let t=parseInt(e.slice(1),16);return[t>>16&255,t>>8&255,t&255].map(o=>Math.pow(o/255,2.2))},wi=`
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
  vP = cameraPosition + d * ${ze.toFixed(1)};
  vSky = pastFloor(d);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`,yi=`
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
`,Le=class{constructor(t){this.exp=t,this.on=!1,this.alpha=0,this.items=[],this._v=new S;let o=[];for(let i of di){let c=i.stars.map(([l,r])=>co(l,r));for(let[l,r]of i.lines){let h=new S(...c[l]),u=new S(...c[r]),d=h.angleTo(u),v=Math.min(.012,d*.2),p=h.clone().lerp(u,v/d).normalize(),m=u.clone().lerp(h,v/d).normalize();o.push(p.x,p.y,p.z,m.x,m.y,m.z)}let a=gi((i.mid?i.mid.map(l=>c[l]):c).reduce((l,r)=>[l[0]+r[0],l[1]+r[1],l[2]+r[2]],[0,0,0]));this.items.push({text:i.name,d:a,kind:"figure",off:i.off||[0,0]})}for(let[i,c,a]of pi)this.items.push({text:i,d:co(c,a),kind:"star"});for(let[i,c,a,l]of mi){let r=c==="gal"?kt(...be(a,l)):co(a,l);this.items.push({text:i,d:r,kind:"area"})}let n=new rt;n.setAttribute("position",new Et(new Float32Array(o.length),3)),n.setAttribute("aD",new Et(o,3)),this.uniforms={u_skyRot:t.u.u_skyRot,u_floorSee:t.u.u_floorSee,u_col:{value:new S},u_alpha:{value:0}},this.lines=new Ee(n,new ht({uniforms:this.uniforms,vertexShader:wi,fragmentShader:yi,blending:zt,transparent:!0,depthTest:!1,depthWrite:!1})),this.lines.frustumCulled=!1,this.lines.renderOrder=-1,this.lines.visible=!1,t.scene.add(this.lines);let s=document.createElement("div");s.className="star-names",s.setAttribute("aria-hidden","true"),Object.assign(s.style,{position:"absolute",left:"0",top:"0",width:"100%",height:"100%",overflow:"hidden",pointerEvents:"none",display:"none"});for(let i of this.items){let c=document.createElement("span");c.textContent=i.text;let a=i.kind==="figure";Object.assign(c.style,{position:"absolute",left:"0",top:"0",whiteSpace:"nowrap",color:"var(--ui)",fontSize:a?"13px":"12px",letterSpacing:a?"0.22em":"0.08em",lineHeight:"1",textShadow:"0 0 6px rgba(4, 6, 12, 0.95), 0 0 2px rgba(4, 6, 12, 0.9)",opacity:"0",willChange:"transform, opacity",fontStyle:(i.kind==="area","normal")}),i.el=c,i.shown=-1,s.appendChild(c)}t.canvas.after(s),this.layer=s,new URLSearchParams(location.search).has("stars")&&this.setOn(!0,!0)}setOn(t,o=!1){this.on=!!t,o&&(this.alpha=this.on?1:0)}update(t){var p,m,w,_;let o=this.exp,n=this.on&&!((p=o.fireworks)!=null&&p.showPlaying)?1:0;this.alpha+=(n-this.alpha)*(t>0?1-Math.exp(-t*5):1),n===0&&this.alpha<.01&&(this.alpha=0);let s=this.alpha>0;if(this.lines.visible=s,this.layer.style.display=s?"":"none",!s)return;let i=((m=nt[o.themeId])==null?void 0:m.ui)||"#f2d29b";if(i!==this._ui){this._ui=i;let x=vi(i);this.uniforms.u_col.value.set(x[0],x[1],x[2]).multiplyScalar(.15)}this.uniforms.u_alpha.value=this.alpha;let c=o.camera,a=c.position,l=o.u.u_skyRot.value,r=Math.cos(l),h=Math.sin(l),{w:u,h:d}=o.viewSize(),v=this._v;for(let x of this.items){let P=r*x.d[0]-h*x.d[2],R=h*x.d[0]+r*x.d[2],g=x.d[1],E=this._skyVis(a,P,g,R);E>0&&(v.set(a.x+P*ze,a.y+g*ze,a.z+R*ze).project(c),v.z>1||Math.abs(v.x)>1.2||Math.abs(v.y)>1.2?E=0:E*=jt(.98,1.18,xi(a,P,g,R)));let b=E*this.alpha*(x.kind==="figure"?.62:x.kind==="area"?.55:.8);if(b<.01){x.shown!==0&&(x.el.style.opacity="0",x.shown=0);continue}let T=(v.x+1)/2*u+(((w=x.off)==null?void 0:w[0])||0),C=(1-v.y)/2*d+(((_=x.off)==null?void 0:_[1])||0);x.w||=x.el.offsetWidth||60;let B=x.kind==="star"&&T+9+x.w>u-10,z=x.kind==="star"?B?T-9-x.w:T+9:T-x.w/2,W=Math.min(z,u-z-x.w,C-10,d-C-10),U=b*jt(0,36,W);if(U<.01){x.shown!==0&&(x.el.style.opacity="0",x.shown=0);continue}x.el.style.transform=x.kind==="star"?`translate(${z.toFixed(1)}px, ${(C-6).toFixed(1)}px)`:`translate(${T.toFixed(1)}px, ${C.toFixed(1)}px) translate(-50%, -50%)`,x.el.style.opacity=U.toFixed(3),x.shown=1}}_skyVis(t,o,n,s){if(n>=0)return jt(.005,.05,n);let i=t.y/-n,c=Math.hypot(t.x+o*i,t.z+s*i);return Math.max(jt(14,18,c),this.exp.u.u_floorSee.value*.8*jt(7,12.5,c))*jt(.01,.06,-n)}};function xi(e,t,o,n){let s=e.x/H.rx,i=(e.y-H.cy)/H.ry,c=e.z/H.rx,a=t/H.rx,l=o/H.ry,r=n/H.rx,h=Math.max(0,-(s*a+i*l+c*r)/(a*a+l*l+r*r));return Math.hypot(s+a*h,i+l*h,c+r*h)}var ce=`
vec2 rot2(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}
float treeSway(vec3 p, float t) {
  return sin(t * 0.55 + p.y * 0.35) * 0.016 * max(p.y - 2.5, 0.0);
}
`,Mn=`
float lightKernel(vec2 q, float px) {
  float rr = dot(q, q);
  float r = sqrt(rr);
  float w = 1.0 / max(px, 1.0);
  float crisp = 1.0 - smoothstep(0.45 - w, 0.45 + w, r);
  crisp += 0.2 * exp(-rr * 6.0);
  float soft = exp(-rr * 4.2);
  return mix(soft, crisp, smoothstep(2.6, 5.0, px));
}
`,Sn=`
uniform float u_floorSee;
float floorPass(float r) {
  return max(smoothstep(14.0, 18.0, r), u_floorSee * 0.8 * smoothstep(7.0, 12.5, r));
}
`,bn=`
${Sn}
float pastFloor(vec3 d) {
  if (d.y >= 0.0) return mix(0.6, 1.0, smoothstep(-0.03, 0.12, d.y));
  vec2 hit = cameraPosition.xz + d.xz * (cameraPosition.y / -d.y);
  return floorPass(length(hit)) * mix(0.6, 1.0, smoothstep(0.06, 0.25, -d.y));
}
`,Rn=`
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
${ce}
${bn}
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
`,zn=`
varying vec3 vColor;
varying float vKind;
varying float vPx;
${Mn}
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
`,Ln=`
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
${ce}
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
`,Pn=`
uniform float u_treeDim; // lights down for the fireworks countdown (1 = normal)
varying vec3 vColor;
varying float vPx;
${Mn}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  if (dot(q, q) > 1.0) discard;
  gl_FragColor = vec4(vColor * (lightKernel(q, vPx) * u_treeDim), 1.0);
}
`,Hn=`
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
`,Fn=`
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
${ce}
${Hn}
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
`,An=`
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
`,Cn=`
uniform vec3 u_pal[6];
attribute float aEnd;
varying vec3 vColor;
${ce}
${Hn}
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
`,In=`
uniform float u_treeDim;
varying vec3 vColor;
void main() {
  gl_FragColor = vec4(vColor * u_treeDim, 1.0);
}
`,Dn=`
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
${ce}
${bn}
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
`,qn=`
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
`,Pe=`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,On=`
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
${Sn}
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
`,Bn=`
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
`,Nn=`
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
`,Wn=`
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
`;var Vn=5,_i=[1,.9,.68,.42,.2];function Ei(e){let t=e.getContext(),o=e.extensions;if(!o.has("EXT_color_buffer_float")&&!o.has("EXT_color_buffer_half_float"))return!1;let n=null,s=null,i=null;try{return n=t.createTexture(),s=t.createFramebuffer(),i=t.createRenderbuffer(),!n||!s||!i?!1:(t.bindTexture(t.TEXTURE_2D,n),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA16F,4,4,0,t.RGBA,t.HALF_FLOAT,null),t.bindRenderbuffer(t.RENDERBUFFER,i),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24||t.DEPTH_COMPONENT16,4,4),t.bindFramebuffer(t.FRAMEBUFFER,s),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,n,0),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,i),t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE)}catch{return!1}finally{t.bindFramebuffer(t.FRAMEBUFFER,null),t.bindRenderbuffer(t.RENDERBUFFER,null),t.bindTexture(t.TEXTURE_2D,null),s&&t.deleteFramebuffer(s),i&&t.deleteRenderbuffer(i),n&&t.deleteTexture(n),e.resetState()}}function Un(e,t,o=!1,n=!0){return new Xo(e,t,{type:n?Ko:jo,format:$o,depthBuffer:o,stencilBuffer:!1,minFilter:It,magFilter:It,generateMipmaps:!1})}var He=class{constructor(t){this.renderer=t,this.hdr=!new URLSearchParams(location.search).has("ldr")&&Ei(t),this.hdr||console.warn("[glt] half-float render targets unavailable: 8-bit post targets"),this.camera=new Te,this.scene=new ne;let o=new rt;o.setAttribute("position",new Et([-1,-1,0,3,-1,0,-1,3,0],3)),this.quad=new Ut(o),this.quad.frustumCulled=!1,this.scene.add(this.quad);let n={vertexShader:Pe,depthTest:!1,depthWrite:!1};this.downMat=new ht({...n,fragmentShader:Bn,uniforms:{tSrc:{value:null},uTexel:{value:new Dt},uPrefilter:{value:0},uThreshold:{value:this.hdr?1:.62},uKnee:{value:.3}},blending:Xe}),this.upMat=new ht({...n,fragmentShader:Nn,uniforms:{tSrc:{value:null},uTexel:{value:new Dt},uRadius:{value:1},uWeight:{value:1}},blending:zt,transparent:!0}),this.compMat=new ht({...n,fragmentShader:Wn,uniforms:{tScene:{value:null},tBloom:{value:null},uExposure:{value:.92},uBloom:{value:.4},uTime:{value:0},uAspect:{value:1},uVignette:{value:.4},uBlack:{value:6e-4}},blending:Xe}),this.main=null,this.mips=[],this.cheap=!1}setCheap(t){t=!!t,t!==this.cheap&&(this.cheap=t,this.main&&this.setSize(this.main.width,this.main.height))}setSize(t,o){var c;(c=this.main)==null||c.dispose(),this.mips.forEach(a=>a.dispose()),this.main=Un(t,o,!0,this.hdr),this.mips=[];let n=t,s=o,i=this.cheap?Vn-1:Vn;for(let a=0;a<i;a++){let l=this.cheap&&a===0?4:2;n=Math.max(1,Math.floor(n/l)),s=Math.max(1,Math.floor(s/l)),this.mips.push(Un(n,s,!1,this.hdr))}this.compMat.uniforms.uAspect.value=t/o}begin(){let t=this.renderer;t.setRenderTarget(this.main),t.setClearColor(0,1),t.clear(!0,!0,!1)}_pass(t,o){this.quad.material=t,this.renderer.setRenderTarget(o),this.renderer.render(this.scene,this.camera)}end(t){let o=this.renderer,n=this.downMat.uniforms,s=this.main,i=this.mips.length,c=this.cheap?1:0;for(let r=0;r<i;r++){let h=this.cheap&&r===0?2:1;n.tSrc.value=s.texture,n.uTexel.value.set(h/s.width,h/s.height),n.uPrefilter.value=r===0?1:0,this._pass(this.downMat,this.mips[r]),s=this.mips[r]}let a=this.upMat.uniforms;for(let r=i-1;r>0;r--){let h=this.mips[r];a.tSrc.value=h.texture,a.uTexel.value.set(1/h.width,1/h.height),a.uWeight.value=_i[r+c]??1,this._pass(this.upMat,this.mips[r-1])}let l=this.compMat.uniforms;l.tScene.value=this.main.texture,l.tBloom.value=this.mips[0].texture,l.uTime.value=t,this.quad.material=this.compMat,o.setRenderTarget(null),o.render(this.scene,this.camera)}};var ho=.75,ut=.1,Fe=.15,uo=ut-1.3,Kt=.15,Gn=8,jn=12,ki=100,Kn=.7,Ti=1,fo=[.06,.36],Mi=300,Si=250,bi=10,Ae=class{constructor(t,{onTap:o,toView:n}={}){this.dom=t,this.onTap=o,this.toView=n||((s,i)=>[s,i]),this.azimuth=.35,this.pitch=Kt,this.distance=20,this.baseDistance=20,this.zoom=1,this.vAz=0,this.vEl=0,this.autoRotate=!0,this.autoSpeed=.06,this.idle=0,this.pointers=new Map,this.pinchStart=0,this.zoomStart=1,this.taps=new Map,this.lookMode=!1,this.drag=null,this.skyZoom=1,this.skyZoomRange=[.3,1.9],this.skyZoomable=!1,this.pinchSky=!1,this.skyZoomStart=1,this._wheel={t:-1/0,sky:!1},this._bind()}_bind(){let t=this.dom;t.addEventListener("pointerdown",n=>{var c;try{(c=t.setPointerCapture)==null||c.call(t,n.pointerId)}catch{}let[s,i]=this.toView(n.clientX,n.clientY);this.pointers.set(n.pointerId,{x:s,y:i}),this.taps.set(n.pointerId,{x:s,y:i,t:performance.now(),far:!1}),this.pointers.size===1?(this.drag={sx:s,sy:i,lock:null,mayLook:!0,grab:this.lookMode},this.vAz=0,this.vEl=0):(this._startPinch(),this._endDrag()),this.idle=0}),t.addEventListener("pointermove",n=>{let s=this.pointers.get(n.pointerId);if(!s)return;let[i,c]=this.toView(n.clientX,n.clientY),a=i-s.x,l=c-s.y;s.x=i,s.y=c;let r=this.taps.get(n.pointerId);if(r&&!r.far&&Math.hypot(i-r.x,c-r.y)>bi&&(r.far=!0),this.pointers.size>=2){let _=this._pinchDist();this.pinchStart>0&&(this.pinchSky?this.skyZoom=N(this.skyZoomStart*(this.pinchStart/_),...this.skyZoomRange):this.zoom=N(this.zoomStart*(this.pinchStart/_),.55,1.8));return}let h=this.drag||={sx:i-a,sy:c-l,lock:null,mayLook:!1,grab:this.lookMode};this.idle=0;let u=a,d=l,v=i-h.sx,p=c-h.sy,m=Math.hypot(v,p);if(h.grab){if(!h.lock){if(m<jn)return;u=v,d=p,h.lock="grab"}this._grabSky(u,d);return}if(h.lock)h.lock==="v"&&m<ki&&Math.abs(p)<.5*Kn*Math.abs(v)&&(h.lock="h",u=v);else{if(m<jn)return;u=v,d=p,h.lock=Math.abs(p)>Kn*Math.abs(v)?"v":"h"}let w=1/Math.max(320,Math.min(window.innerWidth,window.innerHeight));if(h.lock==="h"){this.vAz=-u*w*3.2,this.vEl=0,this.azimuth+=this.vAz;return}this.vAz=-u*w*3.2,this.azimuth+=this.vAz,this.vEl=-d*w*1.6,this._dragPitch(h,d,this.vEl)});let o=n=>{var i;if(!this.pointers.has(n.pointerId))return;let s=this.taps.get(n.pointerId);this.taps.delete(n.pointerId),this.pointers.delete(n.pointerId),n.type==="pointerup"&&s&&!s.far&&performance.now()-s.t<Si&&((i=this.onTap)==null||i.call(this,s.x,s.y)),this.pointers.size>=2?this._startPinch():this.pinchStart=0,this.pointers.size===0&&this._endDrag()};t.addEventListener("pointerup",o),t.addEventListener("pointercancel",o),t.addEventListener("wheel",n=>{n.preventDefault();let s=performance.now(),i=this._wheel;s-i.t>Mi&&(i.sky=this.lookMode&&this.skyZoomable),i.t=s;let c=Math.exp(n.deltaY*.0012);i.sky&&this.lookMode?this.skyZoom=N(this.skyZoom*c,...this.skyZoomRange):this.zoom=N(this.zoom*c,.55,1.8),this.idle=0},{passive:!1}),t.addEventListener("touchmove",n=>n.cancelable&&n.preventDefault(),{passive:!1})}_dragPitch(t,o,n){if(!t.mayLook||n>=0||this.pitch+n>=ut){this.pitch=N(this.pitch+n,Math.min(this.pitch,ut),ho);return}o*=1-Math.max(0,this.pitch-ut)/-n,this.pitch=Math.min(this.pitch,ut),this.lookMode=!0,t.grab=!0,t.lock="grab",this._grabSky(0,o)}_grabSky(t,o){let n=Ti*this.skyZoom/Math.max(1,this._viewH()),s=this.look+this.elevation;this.vAz=t*n/Math.max(.4,Math.cos(s)),this.azimuth+=this.vAz,this.vEl=-o*n;let i=N(this.pitch+this.vEl,uo,Math.max(this.pitch,Kt));this.vEl=i-this.pitch,this.pitch=i,this.lookMode=this.pitch<ut,this.lookMode||(this.vEl=0)}_startPinch(){this.pinchStart=this._pinchDist(),this.zoomStart=this.zoom,this.skyZoomStart=this.skyZoom,this.pinchSky=this.lookMode&&this.skyZoomable}_viewH(){let[,t]=this.toView(0,0),[,o]=this.toView(0,window.innerHeight),[,n]=this.toView(window.innerWidth,0);return Math.max(Math.abs(o-t),Math.abs(n-t))||window.innerHeight}_endDrag(){this.drag=null}_pinchDist(){let t=[...this.pointers.values()];return Math.hypot(t[0].x-t[1].x,t[0].y-t[1].y)||1}update(t){if(this.idle+=t,this.pointers.size===0){this.azimuth+=this.vAz;let n=this.lookMode?uo:Math.min(ut,this.pitch);this.pitch=N(this.pitch+this.vEl,n,ho),this.pitch<=n&&this.vEl<0&&(this.vEl=0),this.lookMode&&this.pitch>=ut&&(this.lookMode=!1,this.vEl=0);let s=Math.exp(-t*3.5);if(this.vAz*=s,this.vEl*=s,this.autoRotate&&this.idle>1.5){let i=N((this.idle-1.5)/2,0,1);this.azimuth+=this.autoSpeed*t*i}this.idle>Gn&&this.pitch<Kt&&(this.pitch+=(Kt-this.pitch)*(1-Math.exp(-t*.35))),this.idle>Gn&&(this.skyZoom=Math.exp(Math.log(this.skyZoom)*Math.exp(-t*.7)))}this._settleSkyZoom(t);let o=this.baseDistance*this.zoom;this.distance+=(o-this.distance)*(1-Math.exp(-t*6))}_settleSkyZoom(t){if(this.skyZoom===1)return;let o=Math.log(this.skyZoom),n=N((this.look-fo[0])/(fo[1]-fo[0]),0,1),s=n*n*(3-2*n),[i,c]=this.skyZoomRange;o=N(o,Math.log(i)*s,Math.log(c)*s),this.lookMode||(o*=Math.exp(-t*5)),this.skyZoom=Math.abs(o)<1e-4?1:Math.exp(o)}get elevation(){let t=ut-this.pitch;return t<=0?this.pitch:ut-Fe*(1-Math.exp(-t/Fe))}set elevation(t){this.pitch=N(t,uo,ho),this.lookMode=this.pitch<ut}get look(){let t=ut-this.pitch;return t<=0?0:t-Fe*(1-Math.exp(-t/Fe))}resetLook(){this.skyZoom=1,this.pinchSky=!1,this.pitch<Kt&&(this.pitch=Kt,this.vEl=0),this.lookMode=!1}apply(t,o){let n=Math.cos(this.elevation);t.position.set(o.x+this.distance*n*Math.sin(this.azimuth),o.y+this.distance*Math.sin(this.elevation),o.z+this.distance*n*Math.cos(this.azimuth)),t.lookAt(o);let s=this.look;s>0&&t.rotateX(s)}};var $n=new S(0,4.8,0),Ri=7.4,zi={low:.45},$t={low:{capacity:1e5,density:.7},full:{capacity:13e4,density:1}},po={high:"medium",medium:"low"},Li=25;function $(e,t,o,n){e.setAttribute(t,new se(o,n))}var Nt=e=>e.map(t=>new S(...t)),Yn=.12,he=40,Zn=[.3,.55],Pi=64,Xn=[.3,.6],Qn=[12,70],Hi=new S(0,6.4,0),Jn=5.6,Fi=.8,Ce=class{constructor(t,o={}){var r;this.canvas=t,this.opts=o,this.params=new URLSearchParams(location.search);let n=Lt[this.params.get("q")]||Lt[o.quality];this.quality=n||this._autoQuality(),this._tierLocked=!!n,this._dprCap=1/0,this._ft=1e3/60,this._slowFor=0,this._stepAt=-1/0,this._stepFt=0;let s=this.params.get("theme");this.themeId=nt[s]?s:nt[o.theme]?o.theme:"gilded",this.time=Number(this.params.get("t")||0),this.introTime=this.time,this.frozen=this.params.has("still"),this.waiting=!!o.gate&&!this.params.has("t")&&!this.params.has("nogate"),this.scatterTarget=0,this.scatter=0,this.pulse=new xe(0,0,0,-1),this.listeners={},this._contextLost=!1,this._contextLostCount=0,this._contextLostTimer=0,this.renderer=this._createRenderer(t),(r=window.__gltDiag)==null||r.mark("renderer"),t.addEventListener("webglcontextlost",h=>{var u,d;h.preventDefault(),this._contextLost=!0,this._contextLostCount++,(d=(u=window.__gltDiag)==null?void 0:u.push)==null||d.call(u,"error","webglcontextlost (#"+this._contextLostCount+", frames="+(this._frames||0)+")"),clearTimeout(this._contextLostTimer),this._frames>0&&(this._contextLostTimer=setTimeout(()=>{var v,p;this._contextLost&&((p=(v=window.__gltDiag)==null?void 0:v.onContextLost)==null||p.call(v))},3500))}),t.addEventListener("webglcontextrestored",()=>{var h,u,d,v,p,m,w;clearTimeout(this._contextLostTimer),this._contextLost=!1,(u=(h=window.__gltDiag)==null?void 0:h.push)==null||u.call(h,"mark","contextrestored"),(v=(d=window.__gltDiag)==null?void 0:d.onContextRestored)==null||v.call(d),(p=this.post)==null||p.setSize(this.u.u_res.value.x||1,this.u.u_res.value.y||1);for(let _ of["u_glyphs","u_note","u_scenes"])(w=(m=this.u)==null?void 0:m[_])!=null&&w.value&&(this.u[_].value.needsUpdate=!0)}),this.renderer.autoClear=!1,this.renderer.outputColorSpace=Yo,this.renderer.toneMapping=Go,this.camera=new en(40,1,.1,500),this.scene=new ne,this.post=new He(this.renderer),this.orbit=new Ae(t,{onTap:(h,u)=>this._tap(h,u),toView:(h,u)=>this.toView(h,u)}),this.params.has("az")&&(this.orbit.azimuth=Number(this.params.get("az"))),this.params.has("el")&&(this.orbit.elevation=Number(this.params.get("el"))),this.params.has("zoom")&&(this.orbit.zoom=Number(this.params.get("zoom"))),this._frustum=new Jo,this._crown=new Qo(Hi.clone(),Jn),this._pv=new _e,this._homeEl=this.orbit.elevation,this._stage=null,this._initUniforms(),this._initGlyphs(),this.params.has("bloom")&&(this.post.compMat.uniforms.uBloom.value=Number(this.params.get("bloom"))),this.post.setCheap(this.quality.id==="low"),this.debugNoScene=this.params.get("layers")==="sky",this._initSky(),this._build();let i=this.params.get("meteor");this.meteors=new Re(this.u,{force:i===null?null:N(Number(i)||.45,0,1)}),this.scene.add(this.meteors.object),this._resize(),this._initFireworks();let{innerWidth:c,innerHeight:a}=window;window.addEventListener("resize",()=>{({innerWidth:c,innerHeight:a}=window),this._resize()});let l=()=>{(c!==window.innerWidth||a!==window.innerHeight)&&window.dispatchEvent(new Event("resize"))};if(navigator.standalone||matchMedia("(display-mode: standalone)").matches)for(let h of[400,900,1500,3e3])setTimeout(l,h);document.addEventListener("visibilitychange",l),this.clock=new nn,this._loop=this._loop.bind(this),requestAnimationFrame(this._loop)}_createRenderer(t){var i,c,a,l;let o={canvas:t,antialias:!1,alpha:!1},n=null;try{return new Me({...o,powerPreference:"high-performance"})}catch(r){n=r,(c=(i=window.__gltDiag)==null?void 0:i.push)==null||c.call(i,"warn","WebGLRenderer(high-performance) failed, retrying default: "+((r==null?void 0:r.message)||r))}try{return new Me(o)}catch(r){(l=(a=window.__gltDiag)==null?void 0:a.push)==null||l.call(a,"warn","WebGLRenderer(default) failed, trying bare webgl2: "+((r==null?void 0:r.message)||r))}let s=t.getContext("webgl2",{antialias:!1,alpha:!1})||t.getContext("webgl2");if(s)return new Me({...o,context:s});throw n}on(t,o){(this.listeners[t]||=[]).push(o)}_emit(t,...o){(this.listeners[t]||[]).forEach(n=>n(...o))}get turned(){return document.body.classList.contains("fake-landscape")}viewSize(){let t=window.innerWidth,o=window.innerHeight;return this.turned?{w:o,h:t}:{w:t,h:o}}toView(t,o){return this.turned?[o,window.innerWidth-t]:[t,o]}_isMobile(){return matchMedia("(pointer: coarse)").matches||Math.min(screen.width,screen.height)<760}_autoQuality(){return this._isMobile()?Lt.medium:Lt.high}_initUniforms(){let t=nt[this.themeId];this.pal=Nt(t.palette),this.lanTop=Nt(t.lanTop),this.lanBot=Nt(t.lanBot),this.flake=new S(...t.flake),this.targets={pal:Nt(t.palette),lanTop:Nt(t.lanTop),lanBot:Nt(t.lanBot),flake:new S(...t.flake),lanLight:t.lanLight,multi:t.hues?1:0},this.u={u_time:{value:0},u_pixelScale:{value:800},u_sizeBoost:{value:this.quality.sizeBoost},u_dpr:{value:1},u_grow:{value:0},u_diskIn:{value:0},u_fade:{value:0},u_scatter:{value:0},u_flow:{value:0},u_ignite:{value:0},u_wind:{value:0},u_res:{value:new Dt(1,1)},u_pal:{value:this.pal},u_lanTop:{value:this.lanTop},u_lanBot:{value:this.lanBot},u_lanLight:{value:t.lanLight},u_flake:{value:this.flake},u_hues:{value:Nt(t.hues||t.palette)},u_hueMix:{value:new Dt(...t.hueMix||[.1,1.4])},u_multi:{value:t.hues?1:0},u_pulse:{value:this.pulse},u_glyphs:{value:null},u_note:{value:null},u_scenes:{value:null},u_sceneInk:{value:new Float32Array(gn)},u_skyRot:{value:0},u_bandFrame:{value:new Zo().set(...(([o,n,s])=>[o[0],n[0],s[0],o[1],n[1],s[1],o[2],n[2],s[2]])(En()))},u_skyDim:{value:1},u_skyMag:{value:1},u_treeDim:{value:1}}}_initGlyphs(){var x,P,R;let o=document.createElement("canvas");o.width=128*re.length,o.height=128;let n=new ke(o);n.generateMipmaps=!0,n.minFilter=we,n.magFilter=It,this.u.u_glyphs.value=n;let s=document.createElement("canvas"),i=[...ae.text],c=g=>g==="\u2661"?128:224;s.width=256,s.height=i.reduce((g,E)=>g+c(E),0);let a=new ke(s);a.generateMipmaps=!0,a.minFilter=we,a.magFilter=It,a.anisotropy=4,this.u.u_note.value=a;let l=null,r=0,h=()=>{clearTimeout(r),r=setTimeout(()=>requestAnimationFrame(()=>{if(!l){let g=document.createElement("canvas");g.width=g.height=no.size,l=new ke(g),l.generateMipmaps=!0,l.minFilter=we,l.magFilter=It,l.anisotropy=4}vn(l.image.getContext("2d")),l.needsUpdate=!0,this.u.u_scenes.value=l}),120)},u=g=>`${g}px "Zhi Mang Xing", "Kaiti SC", "STKaiti", "KaiTi", serif`,d=g=>`${g}px "Ma Shan Zheng", "Kaiti SC", "STKaiti", "KaiTi", serif`,v={brush:!((x=document.fonts)!=null&&x.load),note:!((P=document.fonts)!=null&&P.load)},p=(g,E,b,T)=>{g.beginPath(),g.moveTo(E,b+T*.92),g.bezierCurveTo(E-T*.28,b+T*.62,E-T*1.08,b+T*.22,E-T*1,b-T*.3),g.bezierCurveTo(E-T*.94,b-T*.86,E-T*.2,b-T*.96,E,b-T*.42),g.bezierCurveTo(E+T*.2,b-T*.96,E+T*.94,b-T*.86,E+T*1,b-T*.3),g.bezierCurveTo(E+T*1.08,b+T*.22,E+T*.28,b+T*.62,E,b+T*.92),g.closePath(),g.fill()},m=()=>{let g=o.getContext("2d");g.clearRect(0,0,o.width,o.height),g.fillStyle="#fff",g.textAlign="center",g.textBaseline="middle",g.font=u(Math.round(128*.8)),v.brush&&[...re].forEach((T,C)=>g.fillText(T,128*(C+.5),128*.53)),n.needsUpdate=!0;let E=s.getContext("2d");E.fillStyle="#000",E.fillRect(0,0,s.width,s.height),E.textAlign="center",E.textBaseline="middle",E.font=d(200),E.lineWidth=12,E.lineJoin="round";let b=0;for(let T of i){let C=c(T);T==="\u2661"?(E.fillStyle="#0f0",p(E,s.width*.5,b+C*.5,50)):v.note&&(E.fillStyle=E.strokeStyle="#f00",E.strokeText(T,s.width*.5,b+C*.53),E.fillText(T,s.width*.5,b+C*.53)),b+=C}a.needsUpdate=!0,v.brush&&h()};if(m(),!((R=document.fonts)!=null&&R.load))return;let w={brush:['96px "Zhi Mang Xing"',re+Pt.join("")],note:['96px "Ma Shan Zheng"',ae.text.replace("\u2661","")]},_=()=>{for(let g of Object.keys(w))v[g]||document.fonts.load(...w[g]).then(E=>{v[g]||!E.length||(v[g]=!0,m())},()=>{v[g]||(v[g]=!0,m())})};_(),document.fonts.ready.then(_),document.readyState!=="complete"&&window.addEventListener("load",_,{once:!0})}_initFireworks(){Promise.resolve(this.opts.later).then(()=>import("./fireworks-IWGH44MD.js")).then(({Fireworks:t})=>{let o=$t[this.quality.id]??$t.full,n=new t({...o,dpr:this.u.u_dpr.value});return n.setPalette(nt[this.themeId].fireworks),n.object.frustumCulled=!1,(this.renderer.compileAsync?this.renderer.compileAsync(n.object,this.camera,this.scene):Promise.resolve()).catch(()=>{}).then(()=>{n.setQuality($t[this.quality.id]??$t.full),n.setDpr(this.u.u_dpr.value),this.scene.add(n.object),this.fireworks=n,this._emit("fireworksready",n)})}).catch(t=>console.warn("fireworks unavailable:",t.message))}_material(t,o,n={}){return new ht({uniforms:this.u,vertexShader:t,fragmentShader:o,blending:zt,transparent:!0,depthTest:!0,depthWrite:!1,...n})}_initSky(){let t=nt[this.themeId];this.skyUniforms={u_invViewProj:{value:new _e},u_camPos:{value:new S},u_skyTop:{value:new S(...t.skyTop)},u_skyHorizon:{value:new S(...t.skyHorizon)},u_horizonGlow:{value:new S(...t.horizonGlow)},u_band:{value:new S(...t.band)},u_time:this.u.u_time,u_fade:this.u.u_fade,u_bandFrame:this.u.u_bandFrame,u_skyRot:this.u.u_skyRot,u_floorSee:this.u.u_floorSee||={value:0},u_lmc:{value:new S(...ro()[0])},u_smc:{value:new S(...ro()[1])}},this.skyTargets={u_skyTop:new S(...t.skyTop),u_skyHorizon:new S(...t.skyHorizon),u_horizonGlow:new S(...t.horizonGlow),u_band:new S(...t.band)};let o=new rt;o.setAttribute("position",new Et([-1,-1,0,3,-1,0,-1,3,0],3));let n=new Ut(o,new ht({uniforms:this.skyUniforms,vertexShader:Pe,fragmentShader:On,depthTest:!1,depthWrite:!1}));n.frustumCulled=!1,this.skyScene=new ne,this.skyScene.add(n),this.skyCam=new Te;let s=performance.now();this.starNames=new Le(this),performance.measure("glt:star-names",{start:s,end:performance.now()})}_build(){var P;for(let R of this._layers||[])this.scene.remove(R),(P=R.geometry)==null||P.dispose();this._layers=[];let t=Math.min(this.quality.density,zi[this.quality.id]??1/0),o=performance.now(),n=mn({density:t});performance.measure("glt:tree",{start:o,end:performance.now()}),o=performance.now();let s=yn({density:t});performance.measure("glt:scenery",{start:o,end:performance.now()});let i=(R,g,E=tn)=>{let b=new E(R,g);return b.frustumCulled=!1,this.scene.add(b),this._layers.push(b),b};this.mainMat||=this._material(Rn,zn);let c=new rt;$(c,"position",s.main.pos,3),$(c,"aA",s.main.a,4),$(c,"aB",s.main.b,4),i(c,this.mainMat),this.treeMat||=this._material(Ln,Pn);let a=new rt;$(a,"position",n.points.pos,3),$(a,"aScatter",n.points.scatter,3),$(a,"aA",n.points.a,4),$(a,"aB",n.points.b,4),$(a,"aLa",n.points.la,3),$(a,"aLb",n.points.lb,3),i(a,this.treeMat);let l=n.counts.lanterns,r=new Float32Array(l*6),h=new Float32Array(l*8),u=new Float32Array(l*2),d=new se(new Float32Array(l*8),4).setUsage(ye),v=new se(new Float32Array(Math.max(l,1)*4),4).setUsage(ye);for(let R=0;R<l;R++)for(let g=0;g<2;g++)r.set(n.lanterns.pos.subarray(R*3,R*3+3),(R*2+g)*3),h.set(n.lanterns.l.subarray(R*4,R*4+4),(R*2+g)*4),u[R*2+g]=g;this.threadMat||=this._material(Cn,In);let p=new rt;$(p,"position",r,3),$(p,"aL",h,4),$(p,"aEnd",u,1),p.setAttribute("aSw",d),i(p,this.threadMat,Ee),this.lanternMat||=new ht({uniforms:this.u,vertexShader:Fn,fragmentShader:An,transparent:!1,depthTest:!0,depthWrite:!0,blending:Vo,blendEquation:Uo,blendSrc:Qe,blendDst:Je,blendSrcAlpha:Qe,blendDstAlpha:Je});let m=new rt;$(m,"position",n.lanterns.pos,3),$(m,"aScatter",n.lanterns.scatter,3),$(m,"aL",n.lanterns.l,4),$(m,"aT",n.lanterns.t,4),m.setAttribute("aSw",v);let w=new se(new Uint16Array(Math.max(l,1)),1);w.setUsage(ye);for(let R=0;R<l;R++)w.array[R]=R;m.setIndex(w),m.setDrawRange(0,l),i(m,this.lanternMat),this.lanternGeo=m,this.lanternCenters=n.lanterns.center,this.lanternScatter=n.lanterns.scatter,this.lanternOrder=Array.from({length:l},(R,g)=>g),this.lanternDepth=new Float32Array(l),this._initSwing(n.lanterns,v,d),this.skyStarMat||=this._material(Dn,qn);let _=kn(),x=new rt;$(x,"position",new Float32Array(_.count*3),3),$(x,"aD",_.d,3),$(x,"aM",_.m,1),$(x,"aC",_.c,3),i(x,this.skyStarMat).renderOrder=-1,this.counts={...n.counts,floor:s.main.pos.length/3},this.particleCount=s.main.pos.length/3+n.points.pos.length/3+l+_.count,console.log("[glt] q="+this.quality.id+" counts "+JSON.stringify(this.counts)+" total "+this.particleCount)}_initSwing(t,o,n){let s=t.l.length/4,i=this.swing,c=new Float32Array(s*6);i&&i.n===s&&c.set(i.st);let a=new Float32Array(s*5),l=r=>{let h=Math.sin(r*127.1+311.7)*43758.5453;return h-Math.floor(h)};for(let r=0;r<s;r++){let h=t.pos[r*3],u=t.pos[r*3+2],d=Math.hypot(h,u)||1,v=t.l[r*4],p=t.l[r*4+1];a.set([h/d,u/d,d,2.7/Math.sqrt(v+.49*p+.3),(.8+.45*l(r))/(.75+.3*p)],r*5)}this.swing={n:s,st:c,info:a,lSw:o,tSw:n,spin:0,lastAz:null}}_swing(t){let o=this.swing;if(!o||t<=0)return;let n=this.orbit.azimuth;o.lastAz===null&&(o.lastAz=n);let s=-(n-o.lastAz)/t;o.lastAz=n,o.spin+=(N(s,-14,14)-o.spin)*(1-Math.exp(-t*12));let i=o.spin,c=1-this.scatter,{st:a,info:l,n:r}=o,h=o.lSw.array,u=o.tSw.array,d=t>.02?2:1,v=t/d;for(let p=0;p<r;p++){let m=p*6,w=p*5,_=l[w],x=l[w+1],P=l[w+2],R=l[w+3],g=l[w+4],E=.5*Math.tanh(.0075*i*i*P*g/.5)*c,b=-.5*Math.tanh(.032*i*P*g/.5)*c,T=.16;for(let J=0;J<d;J++)a[m+1]+=(R*R*(E-a[m])-2*T*R*a[m+1])*v,a[m]+=a[m+1]*v,a[m+3]+=(R*R*(b-a[m+2])-2*T*R*a[m+3])*v,a[m+2]+=a[m+3]*v;let C=_*a[m]+x*a[m+2],B=x*a[m]-_*a[m+2],z=_*a[m+1]+x*a[m+3],W=x*a[m+1]-_*a[m+3],U=.35*C-.22*z,st=.35*B-.22*W;h[p*4]=C,h[p*4+1]=B,h[p*4+2]=U,h[p*4+3]=st;for(let J=0;J<2;J++)u[p*8+J*4]=C,u[p*8+J*4+1]=B}o.lSw.needsUpdate=!0,o.tSw.needsUpdate=!0}_updateSky(t){var r;let o=xn[this.camera.aspect<.8?"portrait":"landscape"];this.u.u_skyRot.value=-(o-Bt.facing)*(Math.PI/180);let n=!!((r=this.fireworks)!=null&&r.showPlaying);n&&!this._showSeen&&this.orbit.resetLook(),this._showSeen=n;let s=n?.35:1;this.u.u_skyDim.value+=(s-this.u.u_skyDim.value)*(1-Math.exp(-t*1.5));let i=this.orbit.elevation;this.u.u_floorSee.value=yt(Zn[0],Zn[1],i);let c=this.portrait?he+(Pi-he)*yt(Xn[0],Xn[1],i):he;{let h=Math.tan(_t.degToRad(he)/2),u=Math.tan(_t.degToRad(Qn[0])/2)/Math.min(1,this.camera.aspect);this.orbit.skyZoomRange=[u/h,Math.tan(_t.degToRad(Qn[1])/2)/h]}let a=this.orbit.skyZoom;a!==1&&(c=_t.radToDeg(2*Math.atan(Math.tan(_t.degToRad(c)/2)*a))),Math.abs(c-this.camera.fov)>.001&&(this.camera.fov=c,this.camera.updateProjectionMatrix(),this.u.u_pixelScale.value=this.u.u_res.value.y/(2*Math.tan(_t.degToRad(c)/2))),this.u.u_skyMag.value=1/a;let l=this.orbit;l.lookMode?(this._pv.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse),this._frustum.setFromProjectionMatrix(this._pv),this._crown.radius=Jn+(l.skyZoomable?0:Fi),l.skyZoomable=!this._frustum.intersectsSphere(this._crown)):l.skyZoomable=!1,this.starNames.update(t)}_sortLanterns(){let t=this.lanternDepth.length;if(!t)return;let o=this.camera.matrixWorldInverse.elements,n=this.lanternCenters,s=this.lanternScatter,i=this.scatter;for(let l=0;l<t;l++){let r=n[l*3]+(s[l*3]-n[l*3])*i,h=n[l*3+1]+(s[l*3+1]-n[l*3+1])*i,u=n[l*3+2]+(s[l*3+2]-n[l*3+2])*i;this.lanternDepth[l]=o[2]*r+o[6]*h+o[10]*u+o[14]}this.lanternOrder.sort((l,r)=>this.lanternDepth[l]-this.lanternDepth[r]);let c=this.lanternGeo.index,a=!1;for(let l=0;l<t;l++)c.array[l]!==this.lanternOrder[l]&&(c.array[l]=this.lanternOrder[l],a=!0);a&&(c.needsUpdate=!0)}_resize(){var u;let{w:t,h:o}=this.viewSize(),n=Math.min(window.devicePixelRatio||1,this.quality.maxDpr,this._dprCap);n>1.3&&!this._tierLocked&&(n=Math.min(n,Math.max(1.3,Math.sqrt(3e6/(t*o))))),this._dpr=n;let s=1;this.params.has("ss")?s=Number(this.params.get("ss"))||1:this.quality.id==="high"&&n<1.3&&!this._ssOff&&(s=Math.min(2,Math.sqrt(6e6/(t*o*n*n))),s<1.3&&(s=1)),this._ss=s,this.renderer.setPixelRatio(n),this.renderer.setSize(t,o,!1);let i=Math.round(t*n*s),c=Math.round(o*n*s);this.post.setSize(i,c),this.camera.aspect=t/o,this.shortLand=t>o&&o<500,this.shortLand?this.camera.setViewOffset(t,o,-Yn*t*(this._shiftK??1),0,t,o):this.camera.clearViewOffset(),this.camera.updateProjectionMatrix(),this.u.u_pixelScale.value=c/(2*Math.tan(_t.degToRad(this.camera.fov)/2));let a=Math.tan(_t.degToRad(he)/2);this.u.u_dpr.value=n*s,this.u.u_res.value.set(i,c),(u=this.fireworks)==null||u.setDpr(n*s);let l=t/o,r=l<.8?12.6:14.4,h=l<.8?11.4:17;this.orbit.baseDistance=Math.max(r/(2*a),h/(2*a*l)),this._sized||(this.orbit.distance=this.orbit.baseDistance*this.orbit.zoom,this._sized=!0),this.portrait=l<.8}setTheme(t){var n;if(!nt[t])return;this.themeId=t;let o=nt[t];o.palette.forEach((s,i)=>this.targets.pal[i].set(...s)),o.lanTop.forEach((s,i)=>this.targets.lanTop[i].set(...s)),o.lanBot.forEach((s,i)=>this.targets.lanBot[i].set(...s)),this.targets.flake.set(...o.flake),this.targets.lanLight=o.lanLight,this.targets.multi=o.hues?1:0,o.hues&&(o.hues.forEach((s,i)=>this.u.u_hues.value[i].set(...s)),this.u.u_hueMix.value.set(...o.hueMix)),(n=this.fireworks)==null||n.setPalette(o.fireworks);for(let s of Object.keys(this.skyTargets)){let i=s.replace("u_","");this.skyTargets[s].set(...o[i])}}stageCamera(t){let o=this.orbit;this._stage=t?{t:0,zoom:o.zoom,el:o.elevation}:null}_stageFrame(t){let o=this._stage,n=o?0:1;if(this.shortLand&&(this._shiftK??1)!==n){let c=this._shiftK??1;this._shiftK=Math.abs(n-c)<.002?n:c+(n-c)*(1-Math.exp(-t*3));let{w:a,h:l}=this.viewSize();this.camera.setViewOffset(a,l,-Yn*a*this._shiftK,0,a,l),this.camera.updateProjectionMatrix()}if(!o)return;let s=this.orbit;o.t+=t;let i=to(N(o.t/1,0,1));if(i<1)s.zoom=o.zoom+(1-o.zoom)*i,s.elevation=o.el+(this._homeEl-o.el)*i;else{let c=1-Math.exp(-t*5);s.zoom=N(s.zoom+(1-s.zoom)*c,.94,1.06),s.elevation=N(s.elevation+(this._homeEl-s.elevation)*c,this._homeEl-.05,this._homeEl+.05)}s.vEl=0,s.distance=s.baseDistance*s.zoom}distanceTo(t){return this.camera.position.distanceTo(t)}panFor(t){let o=t.clone().project(this.camera);return Math.max(-1,Math.min(1,o.x))}setScatter(t){this.scatterTarget=t?1:0}setQuality(t){let o=t==="auto"||!Lt[t];if(o&&!this._tierLocked)return!1;this._tierLocked=!o,this._ssOff=!1,this._dprCap=1/0,this._autoStop=!1,this._stepFt=0,this._lastStep=null,this._slowFor=0,this._stepAt=performance.now();let n=o?this._autoQuality():Lt[t];return n!==this.quality?this._applyQuality(n):this._resize(),this._emit("qualitychange",{id:this.quality.id,auto:!1}),!0}_applyQuality(t){var o;this.quality=t,(o=this.fireworks)==null||o.setQuality($t[t.id]??$t.full),this.u.u_sizeBoost.value=t.sizeBoost,this.post.setCheap(t.id==="low"),this._build(),this._resize()}stats(){var n,s;let t=(s=(n=this.fireworks)==null?void 0:n.stats)==null?void 0:s.call(n),o=t&&t.busyFor>0?t.used:0;return{quality:this.quality.id,particles:this.particleCount+o,fps:Math.round(1e3/this._ft)}}start(){this.waiting&&(this.waiting=!1,this.introTime=0,this._emit("introstart"))}replayIntro(){this.introTime=0,this._introDone=!1,this._revealSent=!1,this._emit("introstart")}_hitsTree(t){if(this.scatter>.5)return!1;let{cy:o,rx:n,ry:s}=H,i=t.origin,c=t.direction,a=i.x/n,l=(i.y-o)/s,r=i.z/n,h=c.x/n,u=c.y/s,d=c.z/n,v=h*h+u*u+d*d,p=2*(a*h+l*u+r*d),m=a*a+l*l+r*r-1;if(p*p-4*v*m>0&&-p>0)return!0;let w=new S,_=new S;return t.distanceSqToSegment(new S(0,0,0),new S(0,3.2,0),_,w),_.distanceTo(w)<.7}_tap(t,o){var r,h;if(this.tapAllowed&&!this.tapAllowed())return;let{w:n,h:s}=this.viewSize(),i=new Dt(t/n*2-1,-(o/s)*2+1),c=new on;if(c.setFromCamera(i,this.camera),(r=this.figures)!=null&&r.tapped(i)){this._emit("tap",{x:t,y:o,ndc:i,onFigures:!0});return}let a=this._hitsTree(c.ray),l=new S;a?(c.ray.closestPointToPoint($n,l),this.pulse.set(l.x,l.y,l.z,0)):(h=this.fireworks)==null||h.launchAtScreen(i.x,i.y,this.camera),this._emit("tap",{x:t,y:o,ndc:i,point:l,onTree:a})}_watchSpeed(t){if(!(t>0&&t<250)||document.hidden||(this._ft+=(t-this._ft)*(1-Math.exp(-t/500)),this.waiting||this.frozen||this._autoStop||this._frames<90))return;this._slowFor=this._ft>Li?this._slowFor+t:0;let o=performance.now();if(this._slowFor<3e3||o-this._stepAt<1e4)return;let n=!1;if(this._stepFt&&this._ft>this._stepFt*.9){if(this._lastStep==="tier"||this._tierLocked||!po[this.quality.id]||!this._introDone){this._autoStop=!0,console.log("[glt] auto quality: the last step did not help, frame rate looks capped; stopping");return}n=!0}let s=this.quality.id,i=n?this._stepTier():this._stepDown();this._lastStep=i,i&&(this._stepAt=o,this._stepFt=this._ft,this._slowFor=0,console.log(`[glt] auto quality: ${i} at ${this._ft.toFixed(1)} ms -> ${this.quality.id}, dpr ${this._dpr}, ss ${this._ss.toFixed(2)}`),this.quality.id!==s&&this._emit("qualitychange",{id:this.quality.id,auto:!0}))}_stepDown(){return this._ss>1&&!this._ssOff&&!this.params.has("ss")?(this._ssOff=!0,this._resize(),"supersampling off"):this._introDone?this._dpr>1.01?(this._dprCap=this._dpr>1.6?1.5:1,this._resize(),"pixel ratio"):this._stepTier():null}_stepTier(){return this._tierLocked||!po[this.quality.id]?null:(this._applyQuality(Lt[po[this.quality.id]]),"tier")}_loop(t=performance.now()){var h,u,d,v;if(requestAnimationFrame(this._loop),this._contextLost||this.renderer.getContext().isContextLost())return;let o=this._lastFrame?t-this._lastFrame:0;this._lastFrame=t;let n=Math.min(this.clock.getDelta(),.05);this.frozen||(this.time+=n,this.waiting||(this.introTime+=n));let s=this.introTime,i=this.u;i.u_time.value=this.time,i.u_fade.value=yt(0,1.6,s),i.u_diskIn.value=an((s-.2)/2.6),i.u_grow.value=to((s-1.1)/4.6),i.u_ignite.value=N((s-5.5)/.8,0,1.2),i.u_flow.value=yt(5.8,8,s),!this._introDone&&s>Ri&&(this._introDone=!0,this._emit("introdone")),!this._revealSent&&s>6.1&&(this._revealSent=!0,this._emit("reveal")),s<.05&&(this._introDone=!1,this._revealSent=!1);let c=1-Math.exp(-n*2.2);this.scatter+=(this.scatterTarget-this.scatter)*(1-Math.exp(-n*1.4)),i.u_scatter.value=this.scatter;let a=this.targets;this.pal.forEach((p,m)=>p.lerp(a.pal[m],c)),this.lanTop.forEach((p,m)=>p.lerp(a.lanTop[m],c)),this.lanBot.forEach((p,m)=>p.lerp(a.lanBot[m],c)),this.flake.lerp(a.flake,c),i.u_lanLight.value+=(a.lanLight-i.u_lanLight.value)*c,i.u_multi.value+=(a.multi-i.u_multi.value)*c;for(let p of Object.keys(this.skyTargets))this.skyUniforms[p].value.lerp(this.skyTargets[p],c);i.u_wind.value=.5+.5*Math.sin(this.time*.13)*Math.sin(this.time*.07),this.pulse.w>=0&&(this.pulse.w+=n,this.pulse.w>3.5&&(this.pulse.w=-1)),this.orbit.update(this.frozen?0:n),this._stageFrame(this.frozen?0:n),this.orbit.apply(this.camera,$n),this.camera.updateMatrixWorld(),this._updateSky(this.frozen?0:n),this._swing(this.frozen?0:n),this._sortLanterns();let l=new _e().multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse);this.skyUniforms.u_invViewProj.value.copy(l).invert(),this.skyUniforms.u_camPos.value.copy(this.camera.position),(h=this.fireworks)==null||h.update(this.time,this.camera,this.u.u_pixelScale.value),this.meteors.update(this.time,this.camera,{live:this._revealSent,quiet:!!((u=this.fireworks)!=null&&u.showPlaying)||this.orbit.pointers.size>0,frozen:this.frozen});let r=performance.now();if(this.post.begin(),this.renderer.render(this.skyScene,this.skyCam),this.debugNoScene||this.renderer.render(this.scene,this.camera),this.post.end(this.time),!(this._contextLost||this.renderer.getContext().isContextLost())&&(this._frames=(this._frames||0)+1,this._frames===1&&((d=window.__gltDiag)==null||d.mark("firstframe"),!this.waiting&&!this.frozen&&((v=window.__gltDiag)==null||v.mark("intro"))),this._frames<=2&&performance.measure("glt:render"+this._frames,{start:r,end:performance.now()}),this._frames===2&&this._emit("firstframe"),this._watchSpeed(o),this.params.has("fps"))){let p=performance.now();this._frames===30&&(this._fpsStart=p),this._frames===270&&console.log("[glt] avg frame ms "+((p-this._fpsStart)/240).toFixed(2))}}};var mo=new URLSearchParams(location.search),Ai=e=>new Promise(t=>setTimeout(t,e)),Ci=200*1024,Ht=null;function Ft(){if(Ht!==null)return Ht;if(mo.has("slow"))return Ht=!0;let e="glt.slow",t=0,o=1/0,n=0;try{for(let s of performance.getEntriesByType("resource"))!(s.transferSize>1e3)||!s.responseEnd||!/\.(js|woff2)(\?|$)/.test(s.name)||(t+=s.transferSize,o=Math.min(o,s.startTime),n=Math.max(n,s.responseEnd))}catch{}Ht=!1;try{t>6e4?(Ht=t/Math.max(1,n-o)*1e3<Ci,Ht?localStorage.setItem(e,String(Date.now())):localStorage.removeItem(e)):Ht=Date.now()-Number(localStorage.getItem(e)||0)<6*36e5}catch{}return Ht}var ue=null;function es(){return ue||(ue=new Promise(e=>{try{let t=document.createElement("link");t.rel="stylesheet",t.href=new URL("../fonts/fonts-more.css",import.meta.url).href,t.onload=t.onerror=()=>e(),(document.head||document.documentElement).appendChild(t)}catch{e()}}),ue)}function Ie(){return es().then(()=>document.fonts.load('400 14px "LXGW WenKai"',"\u663E\u793A")).then(e=>e.length&&document.body.classList.remove("fonts-late")).catch(()=>{})}function go(e,t,o=5e3){var i;let n=null;try{n=(i=document.fonts)==null?void 0:i.load}catch{}if(!n)return Promise.resolve();let s=(Ft()&&!ue?Promise.resolve():es()).then(()=>document.fonts.load(e,t)).catch(()=>{});return Promise.race([s,Ai(o)])}var ts=!1;function os(e=Promise.resolve()){var i,c,a;if(ts)return;ts=!0;let t=null;try{t=navigator.serviceWorker}catch{}if(!t||!window.isSecureContext)return;let o=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);if(mo.has("nosw")||o&&!mo.has("sw")){try{(i=t.getRegistrations)==null||i.call(t).then(l=>l.forEach(r=>r.unregister())).catch(()=>{})}catch{}try{(c=window.caches)==null||c.keys().then(l=>l.filter(r=>r.startsWith("glt-")).forEach(r=>caches.delete(r))).catch(()=>{})}catch{}return}let n=((a=document.querySelector('meta[name="glt-build"]'))==null?void 0:a.content)||"dev",s=l=>{try{l&&l.postMessage({type:"glt-activate",build:n})}catch{}};e.then(()=>t.register(new URL("../sw.js",import.meta.url).href)).then(l=>{s(l.waiting),l.addEventListener("updatefound",()=>{let r=l.installing;r==null||r.addEventListener("statechange",()=>r.state==="installed"&&s(r))})}).catch(()=>{})}var Ge=e=>{var t;return(t=window.__gltDiag)==null?void 0:t.mark(e)};Ge("module");var Qt={title:"\u65B0\u6625\u5FEB\u4E50",showTitle:!0,showPoem:!0,showBrand:!0,to:"\u4EB2\u7231\u7684\u6731\u5973\u58EB\uFF1A",lines:["\u8FD9\u4E00\u6811\u706F\u706B\uFF0C\u4E00\u76CF\u4E00\u76CF\u4E3A\u4F60\u70B9\u4EAE\u3002","\u613F\u6211\u4EEC\u7EC8\u4F1A\u627E\u5230\u81EA\u7531\uFF0C","\u505A\u4E24\u9635\u5E76\u80A9\u7684\u98CE\uFF0C\u5439\u8FC7\u5C71\u6D77\uFF0C","\u5439\u5411\u6CA1\u770B\u8FC7\u7684\u96EA\u5C71\u4E0E\u661F\u6CB3"],showLetter:!0},I=e=>document.getElementById(e),Q=new URLSearchParams(location.search),X=document.body;{let e=document.createElement("div");e.className="sb-probe",e.style.cssText="position:absolute;top:-99px;width:50px;height:50px;overflow:scroll;visibility:hidden",X.appendChild(e),e.offsetWidth-e.clientWidth>0&&document.documentElement.classList.add("classic-scrollbars"),e.remove()}var vt={get(e){try{return localStorage.getItem(e)}catch{return null}},set(e,t){try{t==null?localStorage.removeItem(e):localStorage.setItem(e,t)}catch{}}},Xt=(e,t)=>[...String(e??"")].slice(0,t).join(""),Ii="\u8FD9\u4E00\u6811\u706F\u706B\uFF0C\u4E00\u76CF\u4E00\u76CF\u4E3A\u4F60\u70B9\u4EAE\u3002|\u613F\u6211\u4EEC\u90FD\u627E\u5230\u60F3\u8981\u7684\u81EA\u7531\uFF0C|\u505A\u4E24\u9635\u5E76\u80A9\u7684\u98CE\uFF0C|\u5439\u8FC7\u5C71\u6D77\uFF0C\u5439\u5411\u6CA1\u770B\u8FC7\u7684\u96EA\u5C71\u4E0E\u661F\u6CB3\u3002";function Di(){let e={...Qt,lines:[...Qt.lines]};try{let t=JSON.parse(vt.get("glt.card")||"null");t&&typeof t=="object"&&(Array.isArray(t.lines)&&t.lines.join("|")===Ii&&delete t.lines,e={...e,...t})}catch{}return Q.has("title")&&(e.title=Q.get("title")),Q.has("notitle")&&(e.showTitle=!1),Q.has("nopoem")&&(e.showPoem=!1),Q.has("nobrand")&&(e.showBrand=!1),Q.has("to")&&(e.to=Q.get("to")),Q.has("msg")&&(e.lines=Q.get("msg").split("|")),Q.has("noletter")&&(e.showLetter=!1),e.title=Xt(e.title,14),e.to=Xt(e.to,20),e.lines=(Array.isArray(e.lines)?e.lines:[]).slice(0,10).map(t=>Xt(t,24)),e}var Z=Di(),Ro=()=>vt.set("glt.card",JSON.stringify(Z)),zo=[["showTitle","no-title","tg-title"],["showPoem","no-poem","tg-poem"],["showBrand","no-brand","tg-brand"],["showLetter","no-letter","tg-letter"]],Lo=()=>zo.forEach(([e,t])=>X.classList.toggle(t,!Z[e]));function Po(){let e=Z.title.trim()||Qt.title,t=I("greeting");t.textContent=e,t.dataset.text=e;let o=[...e].length;document.documentElement.style.setProperty("--title-k",o<=4?"1":Math.max(.5,4.4/(o+.4)).toFixed(3))}Po();Lo();Ft()||Ie();go('400 16px "LXGW WenKai"',Z.to+Z.lines.join(""));vt.set("glt.quality",null);var ms=()=>{},Oe=Ft()?new Promise(e=>ms=e):null,me=e=>{if(!Oe)return e();let t=Oe.then(()=>A.spare(8e3)).then(e);return Oe=t.catch(()=>{}),t},gs,k=new Ce(I("scene"),{gate:!1,later:new Promise(e=>gs=e),theme:vt.get("glt.theme")});k.on("introstart",()=>Ge("intro"));k.on("reveal",()=>Ge("title"));k.on("introdone",()=>Ge("introdone"));function qi(){let e=ln.length,t=Number(Q.get("track"));if(Number.isInteger(t)&&t>=1&&t<=e)return t-1;let o=Number(vt.get("glt.track"));return Number.isInteger(o)&&o>=0&&o<e?o:0}var A=new cn("./audio/",{track:qi(),defer:!0,slow:Ft});k.on("firstframe",()=>A.load());setTimeout(()=>A.load(),6e3);window.__exp=k;window.__sound=A;A.first(7e3,2).then(ms);var Oi=matchMedia("(pointer: coarse)").matches?"\u5355\u6307\u65CB\u8F6C \xB7 \u53CC\u6307\u7F29\u653E \xB7 \u8F7B\u70B9\u591C\u7A7A\u653E\u70DF\u82B1":"\u62D6\u52A8\u65CB\u8F6C \xB7 \u6EDA\u8F6E\u7F29\u653E \xB7 \u8F7B\u70B9\u591C\u7A7A\u653E\u70DF\u82B1",vs=["pointerdown","touchend","click","keydown"],ws={capture:!0,passive:!0},Ho=()=>A.unlock(),Ne=!1;function ys(e){X.classList.toggle("music-pending",e),I("hint").textContent=Oi}function xs(){Ne||(Ne=!0,A.startMusic(performance.now()-k.introTime*1e3),ys(!1),vs.forEach(e=>window.removeEventListener(e,Ho,ws)))}ys(!0);A.onrunning=xs;k.on("introdone",()=>A.preloadRest());var Bi=Ft()?Promise.race([Promise.all([A.lineFree(),new Promise(e=>k.on("fireworksready",e))]),new Promise(e=>setTimeout(()=>!Ne&&e(),6e4))]):Promise.resolve(),xo=!1,_s=0;window.addEventListener("pointerdown",()=>{xo=X.classList.contains("music-pending"),xo&&_s++},{capture:!0,passive:!0});k.tapAllowed=()=>!(xo&&_s===1);vs.forEach(e=>window.addEventListener(e,Ho,ws));A.unlock(!1);A.running&&xs();var Ni=/MicroMessenger/i.test(navigator.userAgent||""),ds;if(Ni){let e=()=>{try{window.WeixinJSBridge.invoke("getNetworkType",{},()=>{Ne||Ho()})}catch{}},t=!1;try{t=!!((ds=window.WeixinJSBridge)!=null&&ds.invoke)}catch{t=!1}t?e():document.addEventListener("WeixinJSBridgeReady",e,{once:!0})}var _o=0;function Wi(){_o++,I("letter-to").textContent="",I("letter-lines").replaceChildren()}async function je(e=!1){let t=++_o,o=I("letter-to"),n=I("letter-lines");o.textContent="",n.replaceChildren();let s=Z.lines.filter(a=>a.trim()!==""),i=[o,...s.map(()=>n.appendChild(document.createElement("div")))],c=[Z.to,...s];for(let a=0;a<i.length;a++){i[a].classList.add("caret");let l=null;for(let r of c[a]){if(t!==_o)return;a===0?i[a].textContent+=r:(l||(l=i[a].appendChild(document.createElement("span"))),l.textContent+=r,/[，、；：]/.test(r)&&(l=null)),e||await new Promise(h=>setTimeout(h,/[，。、！？；：—]/.test(r)?300:115))}e||await new Promise(r=>setTimeout(r,360)),(a<i.length-1||e)&&i[a].classList.remove("caret")}}var Eo=0;k.on("reveal",()=>{let e=Eo;go('600 40px "Noto Serif SC"',I("greeting").textContent).then(()=>e===Eo&&X.classList.add("revealed"))});os(Promise.all([new Promise(e=>k.on("introdone",e)),Bi]));k.on("introdone",()=>{var e;je(k.frozen),(e=k.fireworks)==null||e.setAmbient(!0)});k.on("introstart",()=>{Eo++,X.classList.remove("revealed","hint-off"),Wi()});k.on("tap",()=>{X.classList.add("hint-off")});var V=(e,t)=>e+Math.random()*(t-e),Vi=e=>e[Math.floor(Math.random()*e.length)],Yt=e=>Math.min(1,Math.max(.14,Math.pow(20/Math.max(e,1),1.15))),Ui=/willow|brocade|palm|chrysanthemum|text|horsetail|jellyfish/,Be=(e,t=0)=>Math.max(0,(e.delay||0)+Math.min(t/240,.5)),ko=e=>e>30?Math.max(1400,9e3*Math.pow(30/e,2.5)):0,Ke=1.35,vo=0,Tt=!1,Zt=e=>e.ambient?.45:Tt?Ke:1.2,Gi={willow:{g:.95,at:.35,len:e=>Math.min(e-.4,4.6)},brocade:{g:.85,at:.3,len:e=>Math.min(e-.4,4.2)},horsetail:{g:.9,at:.55,len:e=>Math.min(e-.5,4.4)},jellyfish:{g:.72,at:.6,len:e=>Math.min(e-.8,4.6)},palm:{g:.6,at:.3,len:e=>Math.min(e*.7,3)},chrysanthemum:{g:.32,at:.3,len:()=>2.2},peony:{g:.18,at:.25,len:()=>1.5},ring:{g:.18,at:.25,len:()=>1.5},saturn:{g:.2,at:.25,len:()=>1.6}},ji=4,Ki=1.25,$i=.9,Yi=2,Zi=.12,Xi=.85,Qi=.55,ns=5,Ji=.5,ta=.7,Wt={boom:[],tail:[]},Fo=()=>performance.now()/1e3;function To(e,t,o,n=Fo(),s){for(let c=e.length-1;c>=0;c--)e[c][1]<n&&e.splice(c,1);let i=0;for(let[c,a,l]of e)(s===void 0||l===s)&&c<t+o&&a>t&&i++;return i}function wo(e,t,o){if(!Tt||e.ambient)return 1;let n=Fo()+t,s=To(Wt.tail,n,Math.min(o,1.5));if(s>=ns&&e.minor)return 0;let i=e.minor?Ji:s>=ns?.7:1;return Wt.tail.push([n,n+o]),i}var ss="";function ea(e,t,o){var a,l;let n=((a=A.ctx)==null?void 0:a.currentTime)??Fo(),s=n+t,i=(l=k.fireworks)==null?void 0:l.showTextIn,c=i!=null&&Math.abs(i-t)<ta;return e.minor?c||To(Wt.boom,s,o,n)>=Yi||Wt.boom.some(([r])=>Math.abs(r-s)<Zi)?0:(Wt.boom.push([s,s+o,1]),Qi):To(Wt.boom,s,o,n,0)>=ji-1?0:(Wt.boom.push([s,s+o,0]),Xi*(c?.5:1))}function oa(e,t,o){let n=Be(e,t),s=Tt&&e.type!=="text"&&e.type!=="countdown",i=s?e.minor?$i:Ki:0,c=o?V(.9,1.06):V(.92,1.1),a=s?ea(e,n,(i+.01)/c):1;if(a<=0)return;let l=o?["firework-burst-big","firework-burst-big-2"]:["firework-burst-small","firework-burst-small-2"],r=Vi(l);r===ss&&Math.random()<.7&&(r=l[1-l.indexOf(r)]),ss=r;let h=/strobe|senrin/.test(e.type||"")?.8:1;A.play(r,{delay:n,gain:Yt(t)*V(.8,1)*Zt(e)*h*a,rate:c,duration:i,pan:.7*k.panFor(e.position),lp:ko(t)})}function na(e){vo>0&&A.want("firework-lift"),e.on("launch",t=>{if(!t.ambient&&!Tt&&A.duckForShell(4),vo<=0)return;let o=k.distanceTo(t.position);A.play("firework-lift",{delay:Be(t),gain:.7*vo*Yt(o)*Zt(t),rate:V(.96,1.04),pan:.7*k.panFor(t.position)})}),e.on("burst",t=>{let o=t.distance??k.distanceTo(t.position),n=t.type||"",s=Ui.test(n)||(t.scale??1)>=.9;oa(t,o,s);let i=Be(t,o),c=.7*k.panFor(t.position),a=ko(o),l=t.life||2.5,r=Gi[n],h=r&&(r.g>.3||!t.ambient)&&(!t.minor||r.g>.5)?wo(t,i+r.at,Math.max(.8,r.len(l))):0;if(h>0){let d=Math.max(.8,r.len(l));A.play("firework-fall",{delay:i+r.at*V(.85,1.15),gain:r.g*Yt(o)*Zt(t)*V(.8,1.05)*h,rate:V(.9,1.1),offset:V(0,.3),duration:d,fade:Math.min(1.4,d*.45),pan:c*V(.7,1.2),lp:a})}let u=n==="strobe"?wo(t,i+.4,Math.max(1.2,Math.min(l-.4,2.9))):0;if(u>0){let d=Math.max(1.2,Math.min(l-.4,2.9));A.play("firework-strobe",{delay:i+V(.38,.5),gain:.95*Yt(o)*Zt(t)*V(.85,1.05)*u,rate:V(.9,1.1),offset:V(0,.25),duration:d,fade:.6,pan:c,lp:a})}if(n==="text"){let d=t.fallAt??3.3;A.play("firework-fall",{delay:i+d+.2,gain:.55*Zt(t)*Yt(o),rate:V(.95,1.05),offset:.1,duration:2.6,fade:1.2,pan:c}),Tt&&A.play("firecracker-string",{delay:i+.35,gain:.3*Ke,pan:-.35})}}),e.on("crackle",t=>{let o=t.distance??k.distanceTo(t.position),n={delay:Be(t,o),pan:.7*k.panFor(t.position),lp:ko(o)},s=wo(t,n.delay,1.2);if(s<=0)return;let i=Yt(o)*Zt(t)*s;switch(t.type){case"crackle":A.play("firework-dragon",{...n,gain:1*i*V(.85,1.05),rate:V(.9,1.1),offset:V(0,.05)});break;case"senrin":A.play("firework-pops",{...n,gain:.95*i*V(.85,1.05),rate:V(.88,1.12)});break;case"multibreak":A.play("firework-pops",{...n,gain:.8*i*V(.85,1.05),rate:V(1.45,1.75)});break;case"crossette":A.play("firework-split",{...n,gain:.95*i*V(.85,1.05),rate:V(.9,1.12)});break;default:A.play("firework-crackle",{...n,gain:.8*i*V(.85,1.05),rate:V(.92,1.08)})}})}var yo=5,is=.5,sa=.32,as=-1;function rs({position:e,strength:t=1,delay:o=0,pan:n}={}){let s=Math.floor(Math.random()*yo);s===as&&(s=(s+1+Math.floor(Math.random()*(yo-1)))%yo),as=s;let i=e?k.distanceTo(e):18;A.play("pegasus-hoof",{delay:o,offset:s*is,duration:is,fade:.18,gain:sa*Ke*Math.min(1.2,Math.max(.2,Number(t)||1))*Math.min(1.1,Math.pow(18/Math.max(i,1),.9))*V(.85,1.05),rate:V(.94,1.06),pan:n??(e?.8*k.panFor(e):0)})}var ls=!1;function ia(){let e=k.animals;if(!e)return;if(typeof e.onHoof=="function"){ls||e.onHoof(n=>rs(n||{})),ls=!0;return}let t=1/2.25,o=[[0,1],[.12,.85],[.34,1],[.46,.8]];for(let n=.5;n<3.45;n+=t)for(let[s,i]of o){let c=n+s*t;if(c>3.5)break;let a=(c-.5)/3;rs({delay:c,strength:i,pan:-.75+1.5*a})}}var Mo=!1;k.on("fireworksready",e=>{na(e),e.bindDimmer(k.u.u_treeDim),k._introDone&&e.setAmbient(!0),(Q.has("show")||Mo)&&setTimeout(Es,300),Mo=!1});var De=e=>new Promise(t=>setTimeout(t,e)),aa=()=>new Promise(e=>requestAnimationFrame(e)),cs=7.5;async function ra(e=1){if(k.scatterTarget>0&&Do(!1),k._introDone||k.frozen||k.introTime>=cs)return;let t=k.introTime,o=performance.now();for(let n=0;n<1&&!k._introDone;){await aa(),n=Math.min(1,(performance.now()-o)/(e*1e3));let s=n*n*(3-2*n);k.introTime=Math.max(k.introTime,t+(cs-t)*s)}}async function Es(){var r,h,u,d,v,p;let e=k.fireworks;if(!e){Mo=!0,I("btn-fireworks").classList.add("busy");return}if(Tt)return;Tt=!0,wt(null),k.orbit.resetLook(),A.duckForShow(!0);let t=I("btn-fireworks");t.classList.add("busy"),(r=k.stageCamera)==null||r.call(k,!0),X.classList.add("fw-show"),await ra();let o=e.countdown?await e.countdown({distance:(h=k.orbit)==null?void 0:h.baseDistance}).catch(()=>0):0,n=I("countdown");o||X.classList.add("counting");let s=["\u4E09","\u4E8C","\u4E00"];for(let m=0;m<s.length;m++){if(!o){let w=document.createElement("span");w.textContent=s[m],w.dataset.text=s[m],n.replaceChildren(w)}if(A.play("ui-chime",{gain:.8,rate:[1,1.12,1.26][m]}),!o)await De(1e3);else for(let w=0;e.countdownTime>=0&&e.countdownTime<(m+1)*(o/3)&&w<200;w++)await De(20)}n.replaceChildren(),X.classList.remove("counting");let i=Z.title.trim(),c=i&&[...i].length<=6?i:Qt.title,a=e.playShow({text:c});(d=(u=k.animals)==null?void 0:u.playShow)==null||d.call(u),ia(),await De(4e3);let l=4;for(;(e.showPlaying||(v=k.animals)!=null&&v.playing)&&l<a+15;)await De(250),document.hidden||(l+=.25);X.classList.remove("fw-show"),(p=k.stageCamera)==null||p.call(k,!1),t.classList.remove("busy"),A.duckForShow(!1),Tt=!1}I("btn-fireworks").addEventListener("click",()=>{A.unlock(),Es()});var Ao=I("panel"),ks=I("btn-settings"),Ts=I("btn-music"),Ms=document.querySelector(".top-right"),gt=null,Jt=()=>!Ao.classList.contains("hidden"),te=()=>!!(gt!=null&&gt.isOpen);function la(){let e=Jt();ks.setAttribute("aria-expanded",String(e)),X.classList.toggle("panel-open",e||te())}function wt(e){Ao.classList.toggle("hidden",e!=="panel"),e&&Ft()&&Ie(),e==="music"?gt==null||gt.open():te()&&gt.close(),la()}ks.addEventListener("click",()=>wt(Jt()?null:"panel"));var Ss=matchMedia("(pointer: coarse)").matches&&Math.min(screen.width,screen.height)<600,Co=()=>Jt()&&wt(null),Io=()=>Ss&&Co();Ts.addEventListener("click",()=>wt(te()?null:"music"));window.addEventListener("pointerdown",e=>{var o;if(!Jt()&&!te())return;let t=e.target;Ao.contains(t)||Ms.contains(t)||(o=gt==null?void 0:gt.el)!=null&&o.contains(t)||(wt(null),t===k.canvas&&e.stopPropagation())},{capture:!0});window.addEventListener("keydown",e=>{e.key==="Escape"&&(Jt()||te())&&wt(null)});me(()=>import("./music-ui-YTJEYCRC.js")).then(({initMusicUI:e})=>{gt=e({sound:A,button:Ts}),Q.has("music")&&wt("music")}).catch(e=>console.warn("music popover unavailable:",e.message));var bs=I("themes"),hs=[11,13,23],ca=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)),ha=e=>"#"+e.map(t=>Math.round(t).toString(16).padStart(2,"0")).join(""),us=(e,t)=>ha(e.map((o,n)=>hs[n]+(o-hs[n])*t)),At=(e,t)=>`rgba(${e.join(", ")}, ${t})`;function ua(e){let t=e.uiTone||nt.gilded.uiTone,o=ca(e.ui),n={"--ui":e.ui,"--ui-bright":t.bright,"--ui-soft":us(o,.72),"--ui-faint":us(o,.62),"--ui-line":At(t.line,.24),"--ui-line-strong":At(t.line,.56),"--ui-dim":At(t.line,.34),"--ui-fill":At(t.line,.15),"--ui-glow":At(t.glow,.38),"--ui-glow-soft":At(t.glow,.2),"--text":t.text,"--title-hi":t.title[0],"--title-mid":t.title[1],"--title-lo":t.title[2],"--title-glow":At(t.titleGlow,.42),"--title-glow-soft":At(t.titleGlow,.2)},s=document.documentElement.style;for(let i in n)s.setProperty(i,n[i])}function Rs(){let e=nt[k.themeId];for(let t of bs.children)t.classList.toggle("active",t.dataset.theme===k.themeId);I("theme-name").textContent=e.name,ua(e)}for(let e of rn){let t=nt[e],o=document.createElement("button");o.type="button",o.className="swatch",o.dataset.theme=e,o.style.setProperty("--sw",t.swatch),o.title=t.name,o.setAttribute("aria-label",t.name),o.addEventListener("click",()=>{k.setTheme(e),vt.set("glt.theme",e),document.documentElement.classList.add("ui-ease"),Rs()}),bs.appendChild(o)}Rs();function Do(e){let t=I("btn-scatter");t.classList.toggle("active",e),t.textContent=e?"\u805A\u6210\u706F\u6811":"\u661F\u6CB3\u6563\u5F00",k.setScatter(e)}I("btn-scatter").addEventListener("click",e=>{Co(),Do(!e.currentTarget.classList.contains("active"))});I("btn-replay").addEventListener("click",()=>{Co(),k.replayIntro(),A.running&&A.startMusic(performance.now(),{fromStart:!0})});var fe=document.documentElement,Mt=()=>document.fullscreenElement||document.webkitFullscreenElement||null,fa=()=>!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);function zs(){if(!fa()||Mt())return Promise.resolve(!!Mt());let e=fe.requestFullscreen||fe.webkitRequestFullscreen;try{return Promise.resolve(e.call(fe,{navigationUI:"hide"})).then(()=>!0,()=>!1)}catch{return Promise.resolve(!1)}}function qo(){if(Mt())try{Promise.resolve((document.exitFullscreen||document.webkitExitFullscreen).call(document)).catch(()=>{})}catch{}}function ge(e){X.classList.toggle("immersive",e),e&&wt(null),$e()}var Ls=I("btn-full"),pa=8e3,pe=!1,fs=0,de=()=>pe&&!!Mt()&&!X.classList.contains("immersive");function $e(){Ls.textContent=de()?"\u9000\u51FA\u5168\u5C4F":"\u5168\u5C4F",clearTimeout(fs),de()&&(fs=setTimeout(da,pa))}function da(){var e,t;de()&&(Jt()||te()||Ms.contains(((t=(e=document.activeElement)==null?void 0:e.closest)==null?void 0:t.call(e,":focus-visible"))||null)?$e():ge(!0))}window.addEventListener("pointerdown",()=>de()&&$e(),{capture:!0,passive:!0});Ls.addEventListener("click",()=>{if(de()){pe=!1,qo();return}pe=!0,ge(!0),zs()});I("btn-unfold").addEventListener("click",()=>ge(!1));var Ps=()=>{Mt()||(pe=!1),!Mt()&&!ft.locked&&ge(!1),$e(),!Mt()&&ft.locked&&As()};document.addEventListener("fullscreenchange",Ps);document.addEventListener("webkitfullscreenchange",Ps);window.addEventListener("keydown",e=>{e.key==="Escape"&&X.classList.contains("immersive")&&!Mt()&&ge(!1)});var We=I("btn-turn"),ma=Ss,ft={locked:!1,faked:!1},Hs=()=>{let{w:e,h:t}=k.viewSize();X.classList.toggle("short-land",e>t&&t<500)};Hs();window.addEventListener("resize",Hs);function Fs(){fe.style.setProperty("--tw",`${window.innerWidth}px`),fe.style.setProperty("--th",`${window.innerHeight}px`)}function Oo(){let e=ft.locked||ft.faked;We.textContent=e?"\u7AD6\u5C4F":"\u6A2A\u5C4F",We.setAttribute("aria-pressed",String(e))}function Bo(e){ft.faked!==e&&(ft.faked=e,e&&Fs(),X.classList.toggle("fake-landscape",e),Oo(),window.dispatchEvent(new Event("resize")))}async function ga(){var t;if(wt(null),(t=screen.orientation)==null?void 0:t.lock){let o=!!Mt();await zs();try{await screen.orientation.lock("landscape"),ft.locked=!0,Oo();return}catch{o||qo()}}Bo(!0)}function As(){var e,t;if(ft.locked){ft.locked=!1;try{(t=(e=screen.orientation).unlock)==null||t.call(e)}catch{}pe||qo()}Bo(!1),Oo()}ma?(We.addEventListener("click",()=>ft.locked||ft.faked?As():ga()),window.addEventListener("resize",()=>{ft.faked&&(window.innerWidth>window.innerHeight?Bo(!1):Fs())})):We.remove();var Ve=I("in-title"),Ye=I("in-to"),Ze=I("in-letter");function No(){Ve.value=Z.title,Ye.value=Z.to,Ze.value=Z.lines.join(`
`);for(let[e,,t]of zo)I(t).setAttribute("aria-pressed",String(Z[e])),I(t).textContent=Z[e]?"\u663E\u793A":"\u9690\u85CF"}No();Ve.addEventListener("input",()=>{Z.title=Xt(Ve.value,14),Po(),Ro()});for(let[e,,t]of zo)I(t).addEventListener("click",()=>{Io(),Z[e]=!Z[e],Lo(),No(),Ro()});var So=I("tg-figures"),va=Q.has("figures")?!/^(0|off|false|no)$/i.test(Q.get("figures")):null,qe=null,Ue=!1,ps=null,Cs=e=>{Ue=e,So.setAttribute("aria-pressed",String(e)),So.textContent=e?"\u663E\u793A":"\u9690\u85CF",qe?qe.setOn(e):e&&!ps&&(ps=me(()=>import("./figures-XOPBWMJA.js")).then(({Figures:t})=>{qe=k.figures=new t(k),qe.setOn(Ue,k.introTime<1)}).catch(t=>console.warn("figures unavailable:",t.message)))};k.on("play",({kind:e,at:t,seconds:o})=>{let n=e==="cracker",[s,i,c]=n?["firecracker-string",3.4,.3]:["firework-strobe",3,.07];for(let a=0;a<o;a+=i)A.play(s,{delay:t+a,gain:c*(Tt?Ke:1),pan:-.35,duration:Math.min(i+.2,o-a+.3),fade:.4,rate:n?1:1.15})});Cs(va??vt.get("glt.people")!=="0");So.addEventListener("click",()=>{Io(),Cs(!Ue),vt.set("glt.people",Ue?"1":"0")});var bo=I("tg-stars"),Is=e=>{k.starNames.setOn(e),bo.setAttribute("aria-pressed",String(e)),bo.textContent=e?"\u663E\u793A":"\u9690\u85CF"};Is(vt.get("glt.stars")!=="0"||Q.has("stars"));bo.addEventListener("click",()=>{Io(),Is(!k.starNames.on),vt.set("glt.stars",k.starNames.on?"1":"0")});var Ds=()=>{Z.to=Xt(Ye.value,20),Z.lines=Ze.value.split(`
`).slice(0,10).map(e=>Xt(e,24)),Ro(),k._introDone&&je(!0)};Ye.addEventListener("input",Ds);Ze.addEventListener("input",Ds);I("btn-retype").addEventListener("click",()=>{wt(null),je(!1)});I("btn-reset-text").addEventListener("click",()=>{Z={...Qt,lines:[...Qt.lines]},vt.set("glt.card",null),Po(),Lo(),No(),je(!0)});for(let e of[Ve,Ye,Ze])e.addEventListener("keydown",t=>t.stopPropagation());setTimeout(()=>X.classList.add("hint-off"),2e4);k.params.has("scatter")&&(Do(!0),k.scatter=1);var wa=e=>e instanceof Element&&!!e.closest("input, textarea");for(let e of["selectstart","contextmenu"])document.addEventListener(e,t=>{wa(t.target)||t.preventDefault()});for(let e of["gesturestart","gesturechange"])document.addEventListener(e,t=>t.preventDefault());{let e=null,t=o=>o instanceof Element?o.closest("#panel, #music-pop"):null;window.addEventListener("touchstart",o=>{var s,i;let n=X.classList.contains("fake-landscape")&&o.touches.length===1?t(o.target):null;if(!n||(i=(s=o.target).closest)!=null&&i.call(s,"input[type=range]"))return e=null;e={el:n,x:o.touches[0].clientX,v:0,t:performance.now()}},{passive:!0}),window.addEventListener("touchmove",o=>{if(!e)return;let n=o.touches[0].clientX,s=performance.now(),i=e.x-n;e.el.scrollTop-=i,e.v=-i/Math.max(s-e.t,1)*.8+e.v*.2,e.x=n,e.t=s,o.preventDefault()},{passive:!1}),window.addEventListener("touchend",()=>{if(!e)return;let{el:o}=e,n=e.v*16;e=null;let s=()=>{Math.abs(n)<.3||(o.scrollTop+=n,n*=.93,requestAnimationFrame(s))};requestAnimationFrame(s)},{passive:!0})}Q.has("panel")&&wt("panel");me(()=>(gs(),Oe&&Promise.race([new Promise(e=>k.on("fireworksready",e)),new Promise(e=>setTimeout(e,15e3))])));Ft()&&me(Ie);me(()=>import("./animals-5D6IHLPP.js")).then(({Animals:e})=>{k.animals=new e(k)}).catch(()=>{});
