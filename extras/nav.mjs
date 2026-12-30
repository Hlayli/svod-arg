import {tools,linkFor,matches} from './catalog.mjs';
const url=new URL('./',import.meta.url).href;
const root=document.getElementById('root');
function sync(){
 const tabs=root?.querySelector('.top .module-tabs');
 if(tabs&&!tabs.querySelector('.svx-tab-link')){
   const a=document.createElement('a');a.className='svx-tab-link';a.href=url;a.textContent='Доп. инструменты';tabs.append(a);
 }
 const sidebar=root?.querySelector('.shell.text-mode .sidebar');
 if(!sidebar)return;
 let group=sidebar.querySelector('.svx-nav');
 if(!group){
   group=document.createElement('div');group.className='tool-group svx-nav';
   const h=document.createElement('h4');h.textContent='Дополнительные инструменты';group.append(h,...tools.map(t=>linkFor(url,t)));
   const first=sidebar.querySelector('.tool-group');
   if(first)sidebar.insertBefore(group,first);else sidebar.append(group);
 }
 updateFilter(sidebar);
}
function updateFilter(sidebar){
 const query=sidebar.querySelector('input[aria-label="Поиск инструментов"]')?.value||'';
 const group=sidebar.querySelector('.svx-nav');if(!group)return;
 const kind=sidebar.querySelector('.tool-kind-filter [aria-pressed="true"]')?.textContent?.trim()||'Все';
 let count=0;for(const tool of tools){
   const row=group.querySelector('[data-extra-tool="'+tool.id+'"]');
   // These modules handle numeric or symbolic input and are also searchable from either view; no false restriction.
   const visible=matches(tool,query);
   if(row.hidden===visible)row.hidden=!visible;
   if(visible)count++;
 }
 if(group.hidden===(count>0))group.hidden=count===0;
 const empty=sidebar.querySelector('.search-empty');
 if(empty&&empty.hidden===(count===0))empty.hidden=count>0;
}
if(root){
 let pending=false;const queue=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;sync()})};
 const observer=new MutationObserver(queue);observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
 root.addEventListener('input',queue);root.addEventListener('click',queue);sync();
}
