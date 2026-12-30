// Exact integer Pascal-triangle coordinate lookup. No external libraries.
export const MAX_ROW=60, MAX_GROUPS=16, MAX_TERMS=240;
export function pascalRows(lastRow=20) {
 if(!Number.isInteger(lastRow)||lastRow<1||lastRow>MAX_ROW) throw Error('Число строк должно быть от 1 до '+MAX_ROW+'.');
 const rows=[[1n]];
 for(let n=1;n<=lastRow;n++){const prev=rows[n-1];rows.push(Array.from({length:n+1},(_,k)=>(prev[k-1]??0n)+(prev[k]??0n)))}
 return rows;
}
export function parseGroups(text) {
 if(text.length>12000) throw Error('Ввод слишком длинный.');
 const groups=[];let termCount=0;
 for(const [index, line] of text.split(/\r?\n/).entries()){
  if(!line.trim())continue;
  const m=line.trim().match(/^(left|right|l|r|both|слева|справа|лево|право|обе|л|п)\s*[:=|-]?\s+(.+)$/iu);
  if(!m)throw Error('Строка '+(index+1)+': укажите Left, Right или Both, затем числа через пробел. Например, Left: 10 15 20.');
  const direction=m[1].toLowerCase();
  const side=/^(left|l|слева|лево|л)$/u.test(direction)?'left':/^(right|r|справа|право|п)$/u.test(direction)?'right':'both';
  const entries=m[2].trim().split(/[\s,;]+/u);
  if(entries.some(token=>!/^\d{1,24}$/.test(token)||BigInt(token)<1n))throw Error('Строка '+(index+1)+': нужны целые положительные числа (максимум 24 цифры).');
  termCount+=entries.length;
  if(groups.length>=MAX_GROUPS||termCount>MAX_TERMS)throw Error('Не больше '+MAX_GROUPS+' групп и '+MAX_TERMS+' чисел за один раз.');
  groups.push({side,values:entries.map(x=>BigInt(x))});
 }
 return groups;
}
export function locateGroups(text,lastRow=20) {
 const groups=parseGroups(text),rows=pascalRows(lastRow);
 const index=new Map();
 for(const [row,cells] of rows.entries()) for(const [col,value] of cells.entries()){
  if(!index.has(value))index.set(value,[]);
  index.get(value).push({row,col});
 }
 return {rows,groups:groups.map(({side,values})=>({side,terms:values.map(value=>({value,choices:(index.get(value)||[]).filter(({row,col})=>side==='left'?col*2<=row:side==='right'?col*2>=row:true)}))}))};
}
export const coordKey=({row,col})=>row+':'+col;
export function selectedPoints(group,choiceIndexes){
 return group.terms.map((term,i)=>term.choices[choiceIndexes[i]??0]).filter(Boolean);
}
export function adjacentSegments(points){
 const unique=[...new Map(points.map(p=>[coordKey(p),p])).values()],segments=[];
 for(let i=0;i<unique.length;i++) for(let j=i+1;j<unique.length;j++){
  const a=unique[i],b=unique[j],dx=Math.abs((2*a.col-a.row)-(2*b.col-b.row)),dy=Math.abs(a.row-b.row);
  if(dy===0&&dx===2||dy===1&&dx===1||dy===2&&dx===0)segments.push([a,b]);
 }return segments;
}
