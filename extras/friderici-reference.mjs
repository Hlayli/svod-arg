// Reference plate, not an OCR recognizer or cipher search.
// Geometry: upper-left, upper-right, lower-left, lower-right. 0=open, 1=filled, 2=dot.
const signs=Object.entries({
 A:'0010',B:'1100',C:'1001',D:'0111',E:'0100',F:'1110',G:'0011',H:'0001',
 I:'0110',K:'1101',L:'1021',M:'1010',N:'1011',O:'1000',P:'0101',Q:'2001',
 R:'1111',S:'1002',T:'1112',U:'0112',W:'1121',X:'0000',Y:'1102',Z:'1120'
});
function tag(n,txt){const e=document.createElement(n);if(txt!==undefined)e.textContent=txt;return e;}
function p(host,t){const v=tag('p',t);v.className='svx-hint';host.append(v);}
function link(host,url,label){const a=tag('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';p(host,'');host.lastChild.append(a);}
export function mountFriderici(host){
 const c=tag('section');c.className='svx-card';host.replaceChildren(c);
 p(c,'Исторический справочник оконных знаков. В каждом окне четыре створки: пустая, закрашенная или с маленькой точкой. Положение точки важно. В таблице 24 знака: I/J и U/V используют общие формы.');
 const grid=tag('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:.45rem;max-width:52rem';c.append(grid);
 const names=['пусто','закрашено','точка'];
 for(const [letter,cells] of signs){
  const caption=letter==='I'?'I/J':letter==='U'?'U/V':letter;
  const f=tag('figure');f.style.cssText='padding:.45rem .25rem;margin:0;border:1px solid #56595b;border-radius:.3rem;display:grid;justify-items:center;gap:.25rem';
  const window=tag('div');window.style.cssText='display:grid;grid-template:repeat(2,16px)/repeat(2,16px);gap:1px;background:#777;border:1px solid #777';window.setAttribute('role','img');
  const label=[...cells].map(k=>names[Number(k)]).join(', ');window.setAttribute('aria-label',caption+': '+label);window.title=label;
  for(const x of cells){const square=tag('span');square.style.cssText='background:'+(x==='1'?'#141516':'#f1eedf')+';display:grid;place-items:center';if(x==='2'){const dot=tag('span');dot.style.cssText='width:5px;height:5px;background:#141516;border-radius:50%';square.append(dot);}window.append(square);}
  f.append(window,tag('figcaption',caption));grid.append(f);
 }
 link(c,'https://www.cipherchronicle.com/og/chart/en/friderici-windows.png','Сверить с таблицей CipherChronicle');
 link(c,'https://www.brandeis.edu/library/archives/essays/special-collections/renaissance-cryptography.html','О трактате Фридерици и изданиях 1684–1685 годов: Brandeis University');
 return ()=>c.remove();
}
export default mountFriderici;

