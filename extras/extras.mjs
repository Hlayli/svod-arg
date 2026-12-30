import {tools,getTool,matches,linkFor} from './catalog.mjs';
import {mountPascal} from './pascal-ui.mjs';
import {mountRoman} from './roman.mjs';
import * as text from './puzzle-text-ui.mjs';
import {mountFriderici} from './friderici-reference.mjs';
const mounts={pascal:mountPascal,roman:mountRoman,whitespace:text.mountWhitespace,maya:text.mountMaya,path:text.mountPath,friderici:mountFriderici};
const links=document.getElementById('extra-links'),search=document.getElementById('tool-search'),panel=document.getElementById('tool'),title=document.getElementById('title');
const rows=tools.map(t=>linkFor('./',t));links.append(...rows);
search.addEventListener('input',()=>{let count=0;tools.forEach((t,i)=>{rows[i].hidden=!matches(t,search.value);count+=Number(!rows[i].hidden)});document.getElementById('no-matches').hidden=!!count});
let cleanup,current='';
function load(){
 const tool=getTool(location.hash.slice(1));if(current===tool.id)return;
 if(cleanup)cleanup();cleanup=null;current=tool.id;
 title.textContent=tool.name;panel.replaceChildren();
 rows.forEach(a=>{const active=a.dataset.extraTool===current;a.classList.toggle('chosen',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(typeof mounts[current]==='function')cleanup=mounts[current](panel,'');else{const p=document.createElement('p');p.textContent='Этот инструмент пока недоступен.';panel.append(p)}
}
window.addEventListener('hashchange',load);load();
