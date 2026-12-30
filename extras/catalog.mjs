// Shared between the existing Svod sidebar extension and the independent extra tools page.
export const tools=[
 {id:'pascal',name:'Треугольник Паскаля',tags:'pascal binomial сочетания числа координаты left right рисунки'},
 {id:'whitespace',name:'Скрытый текст в пробелах',tags:'whitespace steganography tabs пробелы табы бинарный код двоичный пробельные символы'},
 {id:'maya',name:'Числа майя',tags:'maya mayan числа точки черточки черта бар точка двадцатеричная позиционная система ascii'},
 {id:'roman',name:'Римские числа → ASCII',tags:'roman римские цифры числа ascii dec десятичное'},
 {id:'path',name:'Маршрут → двоичный код',tags:'path binary ломаная шаги вертикаль горизонталь сетка бинарный код двоичный ascii'},
 {id:'friderici',name:'Оконный шифр Фридерици',tags:'friderici windows оконные окна алфавит cipher шифр фридеричи'}
];
export const getTool=id=>tools.find(t=>t.id===id)||tools[0];
export const matches=(tool,query)=>query.toLowerCase().trim().split(/\s+/).every(s=>(tool.name+' '+tool.tags).toLowerCase().includes(s));
export function linkFor(base,tool){
 const a=document.createElement('a');a.className='tool-row svx-tool-link';a.href=base+'#'+tool.id;a.dataset.extraTool=tool.id;
 const dot=document.createElement('span');dot.className='tiny-dot';
 const name=document.createElement('span');name.textContent=tool.name;
 const arrow=document.createElement('span');arrow.className='svx-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='›';
 a.append(dot,name,arrow);return a;
}
