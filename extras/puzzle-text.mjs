// Self-contained puzzle notations. Local, deterministic, no eval, imports or network.
const fail = m => { throw new Error(m); };
const bounded = (v, n, msg) => { if (typeof v !== 'string' || v.length > n) fail(msg); return v; };
const MAX_TEXT=65536, MAX_INSTR=12000, MAX_STEPS=25000, MAX_STACK=2048, MAX_BITS=256, MAX_IO=8192;
const MAX_INT=(1n<<256n)-1n;
const ops={
 SS:['push','n'], SLS:['dup'], SLT:['swap'], SLL:['pop'], STS:['copy','n'], STL:['slide','n'],
 TSSS:['add'], TSST:['sub'], TSSL:['mul'], TSTS:['div'], TSTT:['mod'],
 TTS:['store'], TTT:['load'], LSS:['mark','l'], LST:['call','l'], LSL:['jump','l'], LTS:['jz','l'], LTT:['jn','l'], LTL:['ret'], LLL:['end'],
 TLSS:['outC'], TLST:['outN'], TLTS:['inC'], TLTT:['inN'],
};
const prefixes = new Set(Object.keys(ops).flatMap(s=>[...s].map((_,i)=>s.slice(0,i+1))));
const noHeader=s=>{ const i=s.indexOf('\n'); return i<0?'':s.slice(i+1); };
export function wsTokens(raw,skipHeader=false) {
 bounded(raw, MAX_TEXT,'Программа длиннее 65 536 знаков.');
 const src=skipHeader?noHeader(raw):raw;
 return src.replace(/[^ \t\n]/g,'').replace(/[ \t\n]/g,c=>c===' '?'S':c==='\t'?'T':'L');
}
export function compileWhitespace(raw, skipHeader=false) {
 const tokens=wsTokens(raw,skipHeader);
 if (!tokens.length) fail('Нет пробелов, табуляций или переводов строки для чтения.');
 const code=[],labels=new Map();
 let i=0;
 while(i<tokens.length){
  const start=i; let key='';
  do {
   if(i>=tokens.length) fail('Оборванная команда у знака '+(start+1)+'.');
   key+=tokens[i++];
   if(!prefixes.has(key)) fail('Неизвестная команда у знака '+(start+1)+'.');
  } while(!Object.hasOwn(ops,key));
  const [op,kind]=ops[key]; let arg;
  if(kind){
   const end=tokens.indexOf('L',i); if(end<0) fail('Нет LF после аргумента у знака '+(start+1)+'.');
   const val=tokens.slice(i,end); i=end+1;
   if(val.length>MAX_BITS+(kind==='n'?1:0)) fail('Аргумент длиннее лимита в 256 бит.');
   if(kind==='n'){
    if(!val.length) fail('У числа нет знака у позиции '+(start+1)+'.');
    const bits=val.slice(1).replaceAll('S','0').replaceAll('T','1');
    arg=(val[0]==='T'?-1n:1n)*BigInt('0b'+(bits||'0'));
   } else {
    arg=val; // preserve leading zeroes and also the empty label
    if(op==='mark'){if(labels.has(arg)) fail('Метка объявлена дважды.'); labels.set(arg,code.length);}
   }
  }
  if(code.length>=MAX_INSTR) fail('В программе больше 12 000 команд.');
  code.push({op,arg});
 }
 for(const {op,arg} of code) if(['call','jump','jz','jn'].includes(op) && !labels.has(arg)) fail('Переход к необъявленной метке.');
 return {code,labels,significant:tokens.length};
}
export function runWhitespace(raw,{skipHeader=false,stdin=''}={}) {
 bounded(stdin,MAX_IO,'Слишком длинный ввод программы.'); stdin=stdin.replace(/\r\n/g,'\n');
 const {code,labels,significant}=compileWhitespace(raw,skipHeader);
 let ip=0,steps=0,out='',pos=0; const stack=[],heap=new Map(),calls=[];
 const pop=()=>stack.length?stack.pop():fail('Стек пуст.');
 const push=v=>{if(stack.length>=MAX_STACK) fail('Лимит стека: 2048 значений.'); if(v>MAX_INT||v< -MAX_INT) fail('Результат не помещается в 256 бит.');stack.push(v);};
 const emit=s=>{if(out.length+s.length>MAX_IO) fail('Лимит вывода: 8192 символа.');out+=s;};
 const store=(a,v)=>{if(!heap.has(a)&&heap.size>=MAX_STACK) fail('Исчерпан лимит ячеек памяти.'); heap.set(a,v);};
 while(ip<code.length){
  if(++steps>MAX_STEPS) fail('Выполнение остановлено после 25 000 шагов. Возможен бесконечный цикл.');
  const {op,arg}=code[ip++]; let a,b;
  switch(op){
   case 'push':push(arg);break;
   case 'dup':a=pop();push(a);push(a);break;
   case 'swap':a=pop();b=pop();push(a);push(b);break;
   case 'pop':pop();break;
   case 'copy':if(arg<0n||arg>=BigInt(stack.length))fail('COPY: позиция за пределами стека.');push(stack[stack.length-1-Number(arg)]);break;
   case 'slide':a=pop();if(arg<0n||arg>BigInt(stack.length))fail('SLIDE: размер за пределами стека.');stack.length-=Number(arg);push(a);break;
   case 'add':case 'sub':case 'mul':case 'div':case 'mod': {
    b=pop();a=pop();if((op==='div'||op==='mod')&&b===0n)fail('Деление на ноль.');
    if(op==='add')push(a+b);else if(op==='sub')push(a-b);else if(op==='mul')push(a*b);
    else {const r=a%b, q=a/b-((r!==0n&&(a<0n)!==(b<0n))?1n:0n);push(op==='div'?q:a-b*q);}break;
   }
   case 'store':b=pop();a=pop();store(a,b);break;
   case 'load':a=pop();if(!heap.has(a))fail('Чтение неинициализированной ячейки.');push(heap.get(a));break;
   case 'mark':break;
   case 'jump':ip=labels.get(arg)+1;break;
   case 'jz':case 'jn':a=pop();if(op==='jz'?a===0n:a<0n)ip=labels.get(arg)+1;break;
   case 'call':if(calls.length>=MAX_STACK)fail('Слишком глубокий вызов.');calls.push(ip);ip=labels.get(arg)+1;break;
   case 'ret':if(!calls.length)fail('Возврат без вызова.');ip=calls.pop();break;
   case 'outC':a=pop();if(a<0n||a>0x10ffffn||(a>=0xd800n&&a<=0xdfffn))fail('Недопустимый код символа Unicode.');emit(String.fromCodePoint(Number(a)));break;
   case 'outN':emit(String(pop()));break;
   case 'inC':a=pop();if(pos>=stdin.length)fail('Для чтения символа не хватает входных данных.');b=stdin.codePointAt(pos);pos+=b>65535?2:1;store(a,BigInt(b));break;
   case 'inN':{a=pop();const e=stdin.indexOf('\n',pos),line=stdin.slice(pos,e<0?stdin.length:e); if(!/^[+-]?\d{1,78}$/.test(line))fail('Для чтения числа укажите отдельную строку из десятичных цифр.');b=BigInt(line);if(b>MAX_INT||b< -MAX_INT)fail('Слишком большое входное число.');pos=e<0?stdin.length:e+1;store(a,b);break;}
   case 'end':return {output:out,steps,significant,instructions:code.length};
  }
 }
 fail('Программа закончилась без команды END (LF LF LF).');
}
// Synthetic, non-spoiler example; no game text or puzzle answers are shipped.
const sampleProgram=[...'OK'].map(c=>'SSS'+c.codePointAt(0).toString(2).replaceAll('0','S').replaceAll('1','T')+'LTLSS').join('')+'LLL';
export const WS_EXAMPLE='Пример: пропустите эту строку\n'+sampleProgram.replace(/[STL]/g,c=>c==='S'?' ':c==='T'?'\t':'\n');

export function mayaDigit(part) {
 const s=part.replace(/\s+/gu,''); if(!s)fail('Пустой разряд. Для нуля используйте 0.');
 if(/^(0|[1-9]\d?)$/.test(s)) {const d=Number(s);if(d>19)fail('Разряд майя должен быть от 0 до 19.');return d;}
 if(s==='🐚'||s==='○'||s.toLowerCase()==='раковина')return 0;
 if(/^[\u{1d2e0}-\u{1d2f3}]$/u.test(s))return s.codePointAt(0)-0x1d2e0;
 if(!/^[.·•●\-−–—━─]+$/u.test(s)) fail('Неизвестный знак в разряде: '+s.slice(0,20));
 const dots=(s.match(/[.·•●]/gu)||[]).length, bars=s.length-dots;
 if(dots>4||bars>3)fail('Допустимо не больше четырёх точек и трёх черт в одном разряде.');
 return dots+bars*5;
}
export const MAYA_EXAMPLE='••••━━━\n• / •\n••••━━';
export function readMaya(raw) {
 bounded(raw,8192,'Слишком много разрядов.');const lines=raw.split(/\r?\n|;/).map(x=>x.trim()).filter(Boolean);
 if(!lines.length)fail('Введите хотя бы одно число.');if(lines.length>256)fail('Лимит: 256 чисел.');
 const rows=lines.map((line,i)=>{const fields=line.split('/');if(fields.length>32) fail('Лимит: 32 разряда на одно число.');try{
 const digits=fields.map(mayaDigit),value=digits.reduce((n,d)=>n*20n+BigInt(d),0n);
 return {digits,decimal:String(value),letter:value>=1n&&value<=26n?String.fromCharCode(64+Number(value)):null};
 }catch(e){fail('Число '+(i+1)+': '+e.message);}});
 return {rows,letters:rows.every(x=>x.letter)?rows.map(x=>x.letter).join(''):null};
}
// One bit per cell traversed, never per turn or per contiguous line.
export const PATH_EXAMPLE='R U R2 U4\nR U R2 U R U2';
export function readPath(raw,verticalBit=1) {
 bounded(raw,8192,'Слишком длинная запись пути.');if(verticalBit!==0&&verticalBit!==1)fail('Неверное соответствие осей.');
 const s=raw.toUpperCase().replace(/[\s,;|]+/gu,'');if(!s)fail('Введите маршрут от старта к финишу.');
 let bits='',m; const re=/([HVRLUDENSW←→↑↓])(\d*)/gy;
 while(re.lastIndex<s.length){const p=re.lastIndex;m=re.exec(s);if(!m)fail('Неизвестный шаг у позиции '+(p+1)+'.');
 const n=m[2]===''?1:Number(m[2]);if(!Number.isSafeInteger(n)||n<1||bits.length+n>65536)fail('Длина шага должна быть положительной; предел маршрута 65 536 клеток.');
 const vertical=/[VUDNS↑↓]/.test(m[1]);bits+=String(vertical?verticalBit:1-verticalBit).repeat(n);}
 const used=bits.length-bits.length%8,bytes=[];for(let i=0;i<used;i+=8)bytes.push(parseInt(bits.slice(i,i+8),2));
 let text=null; if(used){try{text=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bytes));}catch{}}
 return {bits,bytes,text,remainder:bits.slice(used)};
}

