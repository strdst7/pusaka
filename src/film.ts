export const scenes=[
 ['senja','Pembukaan','Pesona','Kelantan','Warisan Nusantara','Bingkai buluh dan hiasan sobek bermotif flora mengilhamkan wau bulan yang membuka cerita ini.','696'],
 ['kelir','Wayang Kulit','Wayang','Kulit','Teater Bayang Kelantan','Dalang menggerakkan patung kulit di belakang kelir. Cahaya menampilkan bayang watak dalam penceritaan berloghat Kelantan.','https://thalhah.my/seni'],
 ['tari','Mak Yong','Mak','Yong','Teater Tari Melayu','Mak Yong menyatukan tarian, lakonan dan nyanyian dengan iringan rebab, gendang dan gong.','836'],
 ['batik','Batik Canting','Batik','Canting','Seni Tekstil Kelantan','Garis lilin yang dilukis dengan canting memisahkan warna pada kain. Motif bunga menghubungkan babak ini dengan busana seterusnya.','https://www.kraftangan.gov.my/'],
 ['busana','Peranakan','Sarung','Kebaya','Cina Peranakan Kelantan','Untuk acara rasmi, sarung kebaya dipadankan dengan kerongsang tiga serangkai. Busana ini berkongsi unsur budaya masyarakat serantau.','https://www.peranakan.org.sg/theperanakanmagazine/the-peranakan-chinese-of-terengganu-and-kelantan/'],
 ['menora','Menora','Tari','Menora','Masyarakat Siam Kelantan','Teater tari rentas sempadan ini menonjolkan hiasan manik, mahkota tinggi dan canggai yang memanjangkan garis gerak jari.','808'],
 ['sungai','Penutup','Pesona','Kelantan','Warisan Nusantara','Kampung di tebing sungai menjadi latar pertemuan pelbagai budaya. Ilustrasi ini bukan gambaran lokasi tertentu.','https://ppckelantan.wixsite.com/ppckelantan/20150817sh']]
export const pics=scenes.map(([s])=>{const p=new Image();p.crossOrigin='anonymous';p.src=`./${s}.jpg`;return p})
export const initial=[0,8,15,23,30,37,45,53]
export function chapter(t:number,cuts:number[]){return cuts.slice(1,-1).filter(x=>x<=t).length}
export function music(ac:AudioContext){
 const r=24000,b=ac.createBuffer(1,r*55,r),d=b.getChannelData(0)
 function bell(t:number,hz:number,v:number,len:number){for(let i=0;i<len*r;i++){const x=i/r,a=x*hz*6.28318;d[Math.round(t*r)+i]+=v*Math.min(1,x*150)*Math.exp(-6*x/len)*(Math.sin(a)+.27*Math.sin(a*2.01)+.12*Math.sin(a*4.17))}}
 for(let n=0;n<106;n++){const t=2+n*.5,k=n%16,f=[293.66,369.99,440,493.88,554.37,587.32,739.98,880],m=[0,2,3,5,4,2,1,0,2,3,5,7,6,5,3,2][k];if(k%4===0){bell(t,f[[0,3,2,1][Math.floor(k/4)]]/4,.27,2.6);bell(t,147,.12,2)}if(n%2===0||n>12&&n<94)bell(t,f[m],.16,1.3);if(n>13&&n<90){bell(t,k%3?124:88,.18,.26);bell(t+.25,880,.043,.15);if(n>58)bell(t+.25,f[(m+2)%8],.09,.45)}}return b
}
export function analyze(b:AudioBuffer){const d=b.getChannelData(0),r=b.sampleRate,e:number[]=[],hits:number[]=[];for(let i=0;i<2650;i++){let a=0;for(let j=0;j<r*.02;j+=8)a+=d[Math.floor((2+i*.02)*r+j)]**2;e.push(Math.sqrt(a));hits.push(Math.max(0,e[i]-(e[i-1]||0)*.75-(e[i-2]||0)*.25))}
 const peak=Math.max(...hits,.001),max=Math.max(...e,.001);return {cuts:initial.map(x=>{if(!x||x===53)return x;let best=x,score=0;for(let i=x*50-40;i<x*50+40;i++){const s=hits[i]*(1-Math.abs(i/50-x)*.55);if(s>score){best=i/50;score=s}}return best}),energy:e.map((a,i)=>[a/max,Math.max(...hits.slice(Math.max(0,i-5),i+1))/peak])}}
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
export function render(c:CanvasRenderingContext2D,t:number,cuts:number[],energy:number[][]){
 const idx=chapter(t,cuts),[vol,hit]=energy[Math.floor(t*50)]||[.35,.5*Math.exp(-10*(t%.5))];c.fillStyle='#091718';c.fillRect(0,0,1920,1080)
 function scene(i:number,alpha:number){const p=pics[i];if(!p.naturalWidth)return;const dt=t-cuts[i],u=clamp(dt/(cuts[i+1]-cuts[i])),z=1.01+.11*(i%2?1-u:u)+hit*.009;
 c.save();c.globalAlpha=alpha;c.translate(1920*(1-z)*(.56+.18*Math.sin(i)),1080*(1-z)*.45);c.scale(z,z);c.drawImage(p,0,0,1920,1080);c.restore();
 c.save();c.globalAlpha=alpha;const g=c.createLinearGradient(0,0,1300,0);g.addColorStop(0,`rgba(3,13,17,${i?.72:.2})`);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(0,0,1320,1080);
 c.translate(535,500);c.textAlign='center';c.shadowColor='#061518ad';c.shadowBlur=18;
 const progress=i?1-Math.pow(1-clamp(dt/1.35),4):1; c.translate(0,50*(1-progress)-14*u);c.scale(1+u*.04,1+u*.04)
 c.fillStyle='#f6cd86';c.font='italic 500 158px "Cormorant Garamond"';c.fillText(scenes[i][2],0,-48,790);c.fillStyle='#fff5da';c.font='500 218px "Cormorant Garamond"';c.fillText(scenes[i][3],0,117,910)
 c.fillStyle='#ffe2a7';c.font='600 26px "DM Sans"';c.letterSpacing='10px';c.fillText(scenes[i][4].toUpperCase(),5,220,870);c.letterSpacing='0px';c.shadowBlur=0;
 c.translate(0,-232);c.fillStyle='#f3cb80';c.strokeStyle='#f6ce86';c.lineWidth=2;
 for(const a of [-1,1]){c.save();c.scale(a,1);c.beginPath();c.moveTo(54,0);c.lineTo(200*progress+42,0);c.stroke();c.beginPath();c.moveTo(7,0);c.quadraticCurveTo(42,-18,65,0);c.quadraticCurveTo(30,-7,7,0);c.fill();c.restore()}
 c.rotate(u*.785);for(let a=0;a<8;a++){c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-14,-15,0,-33);c.quadraticCurveTo(14,-15,0,0);c.fill()}c.restore()}
 const q=clamp((t-cuts[idx])/.87);if(idx&&q<1)scene(idx-1,1);scene(idx,idx?q*q*(3-2*q):1)
 c.save();c.globalCompositeOperation='lighter';for(let j=0;j<105;j++){const x=(j*719+t*24+Math.sin(t+j)*19)%1920,y=1080-((j*193+t*(13+j%17))%1080);c.fillStyle=`rgba(255,191,88,${(.19+.3*vol+.27*hit)*(1+Math.sin(j+t*2))*.65})`;c.beginPath();c.arc(x,y,1+j%4*.55,0,7);c.fill()}
 if(idx&&q<1){c.translate(2450*q-230,540);c.rotate(.4);const g=c.createLinearGradient(-300,0,300,0);g.addColorStop(0,'transparent');g.addColorStop(.5,'#ffbb603b');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(-300,-1100,600,2200)}c.restore();if(t>52){c.fillStyle=`rgba(0,0,0,${clamp(t-52)})`;c.fillRect(0,0,1920,1080)}
}
