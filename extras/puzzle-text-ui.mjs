import {wsTokens,runWhitespace,readMaya,readPath,WS_EXAMPLE,MAYA_EXAMPLE,PATH_EXAMPLE} from './puzzle-text.mjs';

function el(tag,text,cls) {
 const e=document.createElement(tag); if(text!==undefined)e.textContent=text; if(cls)e.className=cls;return e;
}
function card(host){const c=el('section',undefined,'svx-card');host.replaceChildren(c);return c;}
function desc(parent,msg){parent.append(el('p',msg,'svx-hint'));}
function field(parent,label,tag='textarea',rows=4){const l=el('label',undefined,'svx-text-field'),e=el(tag,undefined,'svx-field');l.append(el('span',label),e);parent.append(l);if(tag==='textarea'){e.rows=rows;e.spellcheck=false;e.autocapitalize='off';e.style.maxWidth='100%';e.style.minWidth='0';e.style.width='100%';e.style.boxSizing='border-box';e.style.resize='vertical';e.style.fontFamily='ui-monospace, monospace';}return e;}
function check(parent,title,on=false){const l=el('label'),e=el('input');e.type='checkbox';e.checked=on;l.append(e,document.createTextNode(' '+title));parent.append(l);return e;}
function button(parent,title,fn){const e=el('button',title,'svx-button');e.type='button';e.addEventListener('click',fn);parent.append(e);return e;}
function controls(parent){const bar=el('div');bar.style.cssText='display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-block:.75rem';parent.append(bar);return bar;}
function results(parent){const o=el('div');o.setAttribute('aria-live','polite');o.setAttribute('aria-atomic','true');parent.append(o);return o;}
function block(parent,title,val){parent.append(el('h4',title));const p=el('pre',val,'svx-output');p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-height:24rem;overflow:auto';parent.append(p);return p;}
function errorSlot(out,fn){out.replaceChildren();try{fn();}catch(err){out.append(el('p','Не удалось прочитать: '+err.message,'svx-hint'));}}
function changeClears(inputs,out){const clear=()=>out.replaceChildren();for(const a of inputs)a.addEventListener('input',clear);}
function sampleButton(bar,title,load,run){button(bar,title,()=>{load();run();});}
function reference(parent,href,label){const p=el('p',undefined,'svx-hint'),a=el('a',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';p.append(a);parent.append(p);}
function details(parent,title){const d=el('details');d.append(el('summary',title));parent.append(d);return d;}

export function mountWhitespace(host,initialInput=''){
 const c=card(host);desc(c,'Код здесь состоит из пробелов, табов и переводов строки. Вставь оригинал, а не скриншот: редактор не пытается угадать потерянные отступы.');
 const input=field(c,'Исходная программа',undefined,7);input.value=initialInput;input.maxLength=65536;input.style.tabSize='4';
 const header=check(c,'Пропустить первую строку с обычной надписью');
 const opts=details(c,'Ввод программы и значимые символы');
 const stdin=field(opts,'Вход для команд чтения (необязательно)',undefined,2);stdin.maxLength=8192;
 const vis=block(opts,'Пробел ·   Таб ⇥   Конец строки ↵','');
 const inspect=()=>{try{const t=wsTokens(input.value,header.checked);const preview=t.slice(0,1024).replace(/[STL]/g,c=>c==='S'?'·':c==='T'?'⇥':'↵\n');vis.textContent=preview+(t.length>1024?'\n… (первые 1024 знака)':'');}catch(e){vis.textContent=e.message;}};
 const bar=controls(c);const out=results(c);
 function run(){errorSlot(out,()=>{const r=runWhitespace(input.value,{skipHeader:header.checked,stdin:stdin.value});block(out,'Вывод',r.output||'Вывод пуст.');desc(out,'Инструкций: '+r.instructions+' · Исполнено: '+r.steps+' · Значимых символов: '+r.significant);});inspect();}
 button(bar,'Выполнить',run);sampleButton(bar,'Загрузить пример',()=>{input.value=WS_EXAMPLE;header.checked=true;stdin.value='';},run);
 input.addEventListener('input',inspect);header.addEventListener('input',inspect);
 changeClears([input,header,stdin],out);inspect();
 desc(c,'Обычные буквы игнорируются, но пробелы между словами значимы. Код исполняется только внутри ограниченной виртуальной машины: без файлов и сети, не больше 25 000 шагов.');
 reference(c,'https://www.cs.columbia.edu/~sedwards/classes/2017/4115-fall/intro.pdf#page=68','Whitespace: описание языка, Columbia University');
 return ()=>c.remove();
}

export function mountMaya(host,initialInput=''){
 const c=card(host);desc(c,'Одна строка = одно число. Разряды разделяй знаком / сверху вниз: нижний разряд весит 1, следующий 20, затем 400. Точка = 1, черта = 5, раковина = 0.');
 const input=field(c,'Числа: верхний разряд / нижний');input.value=initialInput;input.maxLength=8192;input.placeholder='• / ••••';
 const bar=controls(c),out=results(c);
 function run(){errorSlot(out,()=>{const {rows,letters}=readMaya(input.value);block(out,'Десятичные числа',rows.map(r=>r.decimal).join(' '));if(letters)block(out,'Буквы (1=A, …, 26=Z)',letters);else desc(out,'Буквы не показаны: не все числа в диапазоне 1–26.');
 const d=details(out,'Как посчитано');block(d,'Разряды и веса',rows.map(r=>r.digits.map((v,i)=>v+' × '+(20n**BigInt(r.digits.length-i-1))).join(' + ')+' = '+r.decimal).join('\n'));});}
 button(bar,'Посчитать',run);sampleButton(bar,'Загрузить пример',()=>{input.value=MAYA_EXAMPLE;},run);changeClears([input],out);
 desc(c,'Можно вводить точки и черты (например •━), готовый знак Unicode или цифру от 0 до 19 для каждого разряда. Это обычная запись по основанию 20, не календарный Длинный счёт.');
 reference(c,'https://www.unicode.org/charts/PDF/U1D2E0.pdf','Знаки чисел майя в Unicode');return ()=>c.remove();
}

export function mountPath(host,initialInput=''){
 const c=card(host);desc(c,'Иди от старта к финишу. Каждый переход между соседними клетками даёт один бит. Стартовая клетка не считается. Направления вдоль одной оси равнозначны.');
 const input=field(c,'Шаги маршрута',undefined,4);input.maxLength=8192;input.value=initialInput;input.placeholder='R D3 R2 D2';
 const axis=field(c,'Соответствие осей','select');for(const [v,t] of [['1','Горизонталь = 0, вертикаль = 1'],['0','Горизонталь = 1, вертикаль = 0']]){const o=el('option',t);o.value=v;axis.append(o);}
 const bar=controls(c),out=results(c);
 function run(){errorSlot(out,()=>{const r=readPath(input.value,Number(axis.value));block(out,'Биты, от старта',r.bits.match(/.{1,8}/g).join(' '));
 if(r.bytes.length)block(out,'Полные байты (DEC)',r.bytes.join(' '));
 if(r.remainder)desc(out,'Остаток: '+r.remainder.length+' бит. Не дополняем нулями и не включаем его в текст.');
 if(r.text!==null)block(out,'Текст из полных байтов (UTF-8)',r.text.replace(/[\u0000-\u001f\u007f]/g,x=>'\\x'+x.charCodeAt(0).toString(16).padStart(2,'0')));
 else if(r.bytes.length)desc(out,'Полные байты не образуют корректный текст UTF-8.');});}
 button(bar,'Прочитать путь',run);sampleButton(bar,'Загрузить пример',()=>{input.value=PATH_EXAMPLE;axis.value='1';},run);changeClears([input,axis],out);
 desc(c,'Шаги: ← → ↑ ↓ или L R U D; можно H и V для осей, N E S W для сторон света. Число после направления задаёт длину: R3 = →→→. Первый бит в каждой восьмёрке старший.');
 return ()=>c.remove();
}
export default mountWhitespace;

