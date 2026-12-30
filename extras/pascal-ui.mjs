import {MAX_ROW,locateGroups,selectedPoints,adjacentSegments,coordKey} from './pascal.mjs';
const COLORS=['#e6bd80','#6ed9cf','#b5a2ee','#e894b2','#a7d49a','#9bbff4','#e9a68a','#c4cc80','#d0b1e1','#96d7e0','#c2b09b','#ffa9bc','#aab5eb','#9ac9b1','#e1cd93','#8ad2a4'];
const SIDE={left:'Left · слева',right:'Right · справа',both:'Both · обе стороны'};
const el=(tag,props={},...children)=>{const node=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='className')node.className=v;else if(k==='textContent')node.textContent=v;else if(k.startsWith('on'))node.addEventListener(k.slice(2).toLowerCase(),v);else if(v!=null)node.setAttribute(k,String(v))}node.append(...children);return node};
const svgEl=(tag,props={},text)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(props))node.setAttribute(k,String(v));if(text!==undefined)node.textContent=text;return node};
function groupMini(points,color,connect){
 const svg=svgEl('svg',{viewBox:'0 0 220 150',role:'img','aria-label':'Фигура из выбранных клеток'});
 if(!points.length){svg.append(svgEl('text',{x:'110',y:'80','text-anchor':'middle',fill:'#969b9c','font-size':'12'},'Нет совпадений'));return svg}
 const xx=points.map(p=>2*p.col-p.row),yy=points.map(p=>p.row),minX=Math.min(...xx),maxX=Math.max(...xx),minY=Math.min(...yy),maxY=Math.max(...yy);
 const scale=Math.min(21,180/Math.max(1,maxX-minX),100/Math.max(1,(maxY-minY)*1.4));
 const pos=({row,col})=>[110+(2*col-row-(minX+maxX)/2)*scale,75+(row-(minY+maxY)/2)*1.4*scale];
 if(connect)for(const [a,b] of adjacentSegments(points)){const [x1,y1]=pos(a),[x2,y2]=pos(b);svg.append(svgEl('line',{x1,y1,x2,y2,stroke:color,'stroke-width':2.6,'stroke-opacity':.75,'stroke-linecap':'round'}))}
 for(const p of points){const [cx,cy]=pos(p);svg.append(svgEl('circle',{cx,cy,r:Math.max(2.4,Math.min(5.5,scale*.25)),fill:color,stroke:'#171a1c','stroke-width':.8}))}
 return svg;
}
const numberLabel=(p)=>'Строка '+p.row+', столбец '+p.col;
export function mountPascal(container,initialInput=''){
 const input=el('textarea',{className:'svx-field svp-input','aria-label':'Группы чисел Паскаля',rows:7,spellcheck:'false',placeholder:'Left: 4 15 56 210 252\nRight: 10 20 35 56'});input.value=initialInput;
 const rowLimit=el('input',{className:'svx-short',type:'number',min:1,max:MAX_ROW,value:20,'aria-label':'Последняя строка Паскаля'});
 const connect=el('input',{type:'checkbox','aria-label':'Соединить соседние точки'});connect.checked=true;
 const message=el('p',{className:'svx-hint',role:'status'});
 const copy=el('button',{className:'svx-button',type:'button'},'Копировать координаты');
 const graph=el('div',{className:'svp-scroll',tabindex:'0','aria-label':'Треугольник Паскаля (прокрутка)'});
 const cards=el('div',{className:'svp-cards','aria-label':'Фигуры по группам'});
 const details=el('div',{className:'svp-details'});
 const header=el('div',{className:'svx-card'},el('h2',{},'Группы чисел'),el('p',{className:'svx-hint'},'Каждая строка начинается с Left (слева), Right (справа) или Both (обе стороны). Значения через пробел, запятую или ;. Центральные клетки входят в обе стороны.'),input,
   el('div',{className:'svx-controls'},el('label',{},'Строки от 0 до ',rowLimit),el('button',{className:'primary',type:'button',onClick:analyze},'Найти числа'),el('button',{className:'svx-button',type:'button',onClick:()=>{input.value='Left: 4 15 56 210 252';rowLimit.value=12;analyze()}},'Пример фигуры'),el('button',{className:'svx-button',type:'button',onClick:()=>{input.value='';analyze()}},'Очистить')),
   el('p',{className:'svx-hint'},'Здесь C(n, k) — точные целые числа, n = номер строки, k = столбец слева. При нескольких совпадениях выберите нужную клетку.'));
 container.append(header,el('section',{className:'svx-card'},el('div',{className:'svx-between'},el('h2',{},'Клетки треугольника'),copy),message,graph),el('section',{className:'svx-card'},el('div',{className:'svx-between'},el('h2',{},'Фигуры по порядку групп'),el('label',{className:'svx-inline'},connect,'Соединить соседние точки')),cards,details));
 let data=null,chosen=[],activeGroup=-1;
 connect.addEventListener('change',()=>renderFigures());
 copy.addEventListener('click',async()=>{if(!data)return;const text=data.groups.map((g,i)=>SIDE[g.side]+': '+g.terms.map((t,j)=>{const p=t.choices[chosen[i][j]];return t.value+' → '+(p?'('+p.row+', '+p.col+')':'нет клетки')}).join('; ')).join('\n');try{await navigator.clipboard.writeText(text);copy.textContent='Скопировано';setTimeout(()=>copy.textContent='Копировать координаты',1200)}catch{message.textContent='Не удалось скопировать. Выберите координаты в списке.'}});
 function analyze(){
  try{data=locateGroups(input.value,Number(rowLimit.value));chosen=data.groups.map(g=>g.terms.map(()=>0));activeGroup=-1;renderAll()}
  catch(e){data=null;chosen=[];message.textContent=e.message;graph.replaceChildren();cards.replaceChildren();details.replaceChildren();copy.disabled=true}
 }
 function renderAll(){
  const count=data.groups.flatMap(g=>g.terms).length,found=data.groups.flatMap(g=>g.terms).filter(t=>t.choices.length).length,ambiguous=data.groups.flatMap(g=>g.terms).filter(t=>t.choices.length>1).length;
  message.textContent=count?'Найдено: '+found+' из '+count+'. Неоднозначных: '+ambiguous+'. Выбери нужные варианты в списке под фигурами.':'Введите группы чисел, чтобы отметить клетки.';
  copy.disabled=!count;renderTriangle();renderFigures();renderChoices();
 }
 function renderTriangle(){
  const previousLeft=graph.scrollLeft,previousTop=graph.scrollTop;
  const {rows}=data,last=rows.length-1,maxDigits=String(rows.at(-1)[Math.floor(last/2)]).length,cw=Math.max(46,12+maxDigits*6.8),ch=27,width=Math.ceil((last+1)*cw+60),height=40+rows.length*ch;
  const svg=svgEl('svg',{width,height,viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'Числа и выделенные клетки Паскаля'});
  const highlights=new Map();
  data.groups.forEach((g,i)=>selectedPoints(g,chosen[i]).forEach(p=>{const key=coordKey(p);if(!highlights.has(key))highlights.set(key,new Set());highlights.get(key).add(i)}));
  rows.forEach((row,n)=>{
   const y=22+n*ch;svg.append(svgEl('text',{x:6,y:y+4,fill:'#868d8e','font-size':10},String(n)));
   row.forEach((value,k)=>{
    const x=width/2+(k-n/2)*cw,key=n+':'+k,groups=[...(highlights.get(key)||[])];
    const node=svgEl('g',{'data-cell':key,'data-value':String(value),'data-selected':groups.join(',')});
    node.append(svgEl('rect',{x:x-(cw-3)/2,y:y-10,width:cw-3,height:20,rx:3,fill:groups.length?COLORS[groups[0]]:'#2a2f32',opacity:groups.length&&activeGroup>=0&&!groups.includes(activeGroup)?.45:1}));
    if(groups.length>1)groups.slice(1).forEach((g,j)=>node.append(svgEl('rect',{x:x-(cw-5)/2+(cw-5)*(j+1)/groups.length,y:y+6,width:(cw-5)/groups.length,height:4,fill:COLORS[g]})));
    node.append(svgEl('text',{x,y:y+4,fill:groups.length?'#151819':'#a4a9ab','text-anchor':'middle','font-family':'Consolas,monospace','font-size':Math.min(11,Math.max(8,10.5))},String(value)),svgEl('title',{},'Строка '+n+', столбец '+k+': '+value+(groups.length?' · группы '+groups.map(i=>i+1).join(', '):'')));
    svg.append(node);
   })
  })
  graph.replaceChildren(svg);graph.scrollLeft=previousLeft||Math.max(0,(width-graph.clientWidth)/2);graph.scrollTop=previousTop;
 }
 function renderFigures(){
  if(!data)return;cards.replaceChildren(...data.groups.map((g,i)=>{
   const points=selectedPoints(g,chosen[i]),card=el('article',{className:'svp-card','data-group':i},el('div',{className:'svx-between'},el('strong',{},'Группа '+(i+1)),el('span',{className:'svx-hint'},SIDE[g.side])),groupMini(points,COLORS[i],connect.checked),el('span',{className:'svx-hint'},points.length+' / '+g.terms.length+' клеток'));
   const btn=el('button',{className:'svx-button',type:'button','aria-pressed':activeGroup===i,onClick:()=>{activeGroup=activeGroup===i?-1:i;renderTriangle();renderFigures()}},activeGroup===i?'Показать все':'Выделить группу');card.append(btn);card.style.setProperty('--group-color',COLORS[i]);return card
  }));
 }
 function renderChoices(){
   details.replaceChildren(...data.groups.map((g,i)=>{
    const choices=el('div',{className:'svp-choice-grid'});
    g.terms.forEach((term,j)=>{
     const label=el('label',{className:'svp-choice'},el('strong',{},String(term.value)));
     if(!term.choices.length)label.append(el('span',{className:'svx-hint'},'Нет клетки до строки '+rowLimit.value));
     else if(term.choices.length===1)label.append(el('span',{className:'svx-hint'},numberLabel(term.choices[0])));
     else{const select=el('select',{'aria-label':'Группа '+(i+1)+', число '+term.value+', позиция '+(j+1)});term.choices.forEach((p,k)=>select.append(el('option',{value:k},numberLabel(p))));select.value=String(chosen[i][j]);select.addEventListener('change',()=>{chosen[i][j]=Number(select.value);renderTriangle();renderFigures()});label.append(select)}
     choices.append(label)
    });
    return el('details',{className:'svp-choices',open:g.terms.some(t=>t.choices.length!==1)?'':null},el('summary',{},'Группа '+(i+1)+' · '+SIDE[g.side]+' · координаты'),choices)
   }))
 }
 analyze();
}
