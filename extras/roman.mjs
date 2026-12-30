const ROMAN=/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;
const VALUE={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};
export function romanToNumber(token){
 const word=token.toUpperCase();
 if(!word||!ROMAN.test(word))throw Error('Некорректная запись: '+token+'. Поддерживаются канонические римские числа от I до MMMCMXCIX.');
 return [...word].reduce((sum,ch,i)=>sum+(VALUE[ch]<(VALUE[word[i+1]]||0)?-1:1)*VALUE[ch],0);
}
export function decodeRomans(input){
 if(input.length>10000)throw Error('Слишком длинный ввод.');
 const tokens=input.trim().split(/[\s,;|]+/).filter(Boolean);
 const numbers=tokens.map(romanToNumber);
 return {numbers,ascii:numbers.every(x=>x>=32&&x<=126)?String.fromCharCode(...numbers):null};
}
export function mountRoman(container,initialInput=''){
 const card=document.createElement('section');card.className='svx-card';
 const heading=document.createElement('h2');heading.textContent='Последовательность римских чисел';
 const input=document.createElement('textarea');input.className='svx-field';input.rows=5;input.value=initialInput;input.setAttribute('aria-label','Римские числа');input.spellcheck=false;input.placeholder='LXXXVI LXXIII LXXX';
 const actions=document.createElement('div');actions.className='svx-controls';
 const status=document.createElement('p');status.className='svx-hint';status.setAttribute('role','status');
 const out=document.createElement('div');out.className='svx-grid';
 const resultCard=(label,value)=>{const block=document.createElement('section');block.className='svx-card';const h=document.createElement('h3');h.textContent=label;const result=document.createElement('textarea');result.className='svx-output svx-field';result.readOnly=true;result.setAttribute('aria-label',label);result.value=value;result.rows=2;const copy=document.createElement('button');copy.className='svx-button';copy.textContent='Копировать';copy.disabled=!value;copy.onclick=async()=>{try{await navigator.clipboard.writeText(result.value);copy.textContent='Скопировано';setTimeout(()=>copy.textContent='Копировать',1200)}catch{status.textContent='Выделите и скопируйте текст.'}};block.append(h,result,copy);return block};
 const update=()=>{try{const x=decodeRomans(input.value);status.textContent=x.numbers.length?(x.ascii===null?'Не все значения находятся в диапазоне печатного ASCII (32–126).':'Все значения входят в печатный ASCII.'):'Введите римские числа через пробел.';out.replaceChildren(resultCard('Десятичные числа',x.numbers.join(' ')),resultCard('ASCII (печатный текст)',x.ascii??''))}catch(e){out.replaceChildren();status.textContent=e.message}};
 const example=document.createElement('button');example.className='svx-button';example.textContent='Пример';example.onclick=()=>{input.value='LXXXVI LXXIII LXXX';update()};
 const clear=document.createElement('button');clear.className='svx-button';clear.textContent='Очистить';clear.onclick=()=>{input.value='';update()};
 actions.append(example,clear);input.addEventListener('input',update);card.append(heading,input,actions,status);container.append(card,out);update();
}
