import {entries} from './content/book.js?v=chapter3';
import {toolPaths,homeworkSets} from './practice-paths.js';
import {repairProblems,lpProblems} from './practice-problems.js';
import {examProblems} from './practice-exams.js';
import {initStudy} from './study.js?v=practice1';
import {hintOverflow} from './overflow-hint.js?v=review1';
import {offerPlace,keepPlace} from './last-place.js?v=review1';
import {escapeHTML as esc,paragraphsHTML as paras,entryHref,lectureHref,makePracticeCards} from './practice-model.js';
const root=document.getElementById('practice-content'),lookup=new Map(entries.map(e=>[e.n,e]));
const linkEntries=ids=>`<div class="practice-links">${ids.map(n=>`<a href="${entryHref(n)}">${esc(n)} · ${esc(lookup.get(n).title)} →</a>`).join('')}</div>`;
const linkLectures=ids=>ids?.length?`<div class="practice-lecture-links">${ids.map(id=>{const [,l,s]=id.match(/^l(\d+)-s(\d+)$/);return `<a href="${lectureHref(id)}">Lecture ${l}.${s} ↗</a>`}).join('')}</div>`:'';
function math(element){window.renderMathInElement(element,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false,strict:'warn'});}
const problemGroups={repairs:repairProblems,lp:lpProblems,examples:examProblems};
function pager(p,group){
 const list=problemGroups[group],i=list.indexOf(p),before=list[i-1],after=list[i+1];
 return `<p class="practice-done"><label><input type="checkbox" data-done="${esc(p.id)}"> I’ve worked this one</label></p><nav class="practice-pager" aria-label="Adjacent problems">${before?`<a href="#${esc(before.id)}">← ${esc(before.title)}</a>`:'<span></span>'}${after?`<a href="#${esc(after.id)}">Next: ${esc(after.title)} →</a>`:'<span>That was the last one here.</span>'}</nav>`;
}
function problemHTML(p,group){return `<article class="practice-problem" id="${esc(p.id)}"><p class="problem-source">${esc(p.source||'Additional HW4 exercise')}${p.sourceUrl?` · <a href="${esc(p.sourceUrl)}">Original question ↗</a>`:''}</p><h3>${esc(p.title)}</h3>${paras(p.prompt)}${p.flawed?.length?`<div class="practice-flawed"><h4>Proposed argument — find the gap</h4>${paras(p.flawed)}</div><p class="practice-instruction">Identify the unjustified step, then write a complete argument before revealing the repair.</p>`:'<p class="practice-instruction">Try the problem before opening a hint or solution.</p>'}<div class="practice-hints">${p.hints.map((h,i)=>`<details><summary>Hint ${i+1}</summary><div>${paras([h])}</div></details>`).join('')}<details class="practice-solution"><summary>${p.flawed?'Reveal repaired proof':'Reveal solution'}</summary><div>${paras(p.solution)}<h4 class="practice-check-title">Check your argument</h4><ul class="practice-checks">${p.checks.map(c=>`<li>${esc(c)}</li>`).join('')}</ul></div></details></div>${linkEntries(p.entries)}${linkLectures(p.lectures)}${pager(p,group)}<button type="button" data-open-study data-study-section="practice.${group}" aria-haspopup="dialog" aria-controls="study-dialog">Practice ${group==='repairs'?'proof repairs':group==='lp'?'Lp exercises':'worked examples'}</button></article>`;}
const optionList=problems=>problems.map(p=>`<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('');
root.innerHTML=`<section class="practice-panel" id="tools"><h2>What are you trying to prove?</h2><div class="tool-layout"><nav class="tool-choices" aria-label="Proof goals">${toolPaths.map(t=>`<a href="#tool-${esc(t.id)}">${esc(t.title)}</a>`).join('')}</nav><div>${toolPaths.map(t=>`<article class="tool-detail" id="tool-${esc(t.id)}"><h3>${esc(t.title)}</h3>${paras([t.cue])}<ol>${t.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><div class="practice-hypothesis"><strong>Check before applying</strong>${esc(t.check)}</div>${linkEntries(t.entries)}${linkLectures(t.lectures)}${t.homework?.length?`<p class="practice-tools-homework">Try it in homework: ${t.homework.map(n=>`<a href="${entryHref(n)}">${esc(n)}</a>`).join(' · ')}</p>`:''}</article>`).join('')}</div></div></section>
<section class="practice-panel" id="homework"><h2>Homework 1–4</h2><p class="practice-intro">Use your assignments as a practice route through the existing exercises. Each link opens the full question, progressive hints, and solution. The compact PDF keeps the complete proofs together for printing.</p><label for="homework-set">Assignment</label><select id="homework-set">${homeworkSets.map(h=>`<option value="hw${h.number}">${esc(h.title)}</option>`).join('')}</select>${homeworkSets.map(h=>`<section class="homework-set" id="hw${h.number}"><h3>${esc(h.title)}</h3>${h.exercises.map(x=>`<article class="homework-exercise"><strong>${esc(x.entry)}</strong><div><h4>${esc(lookup.get(x.entry).title)}</h4>${paras([x.method,x.cue])}${x.pitfall?`<p class="homework-pitfall">Check: ${esc(x.pitfall)}</p>`:''}<a href="${entryHref(x.entry)}">Open exercise & hints →</a></div></article>`).join('')}${h.number===4?`<section class="lp-collection"><h3>Further exercises on Lp spaces</h3><p>These six assigned exercises have no Dembo exercise number. Work with almost-sure equivalence classes and keep the range of p explicit.</p><label for="lp-select">Exercise</label><select id="lp-select">${optionList(lpProblems)}</select>${lpProblems.map(p=>problemHTML(p,'lp')).join('')}</section>`:''}</section>`).join('')}</section>
<section class="practice-panel" id="repairs"><h2>Repair a proof</h2><p class="practice-intro">Find the gap in a proposed argument. Check the assumptions and replace the invalid step with a justified one.</p><label for="repair-select">Argument to repair</label><select id="repair-select">${optionList(repairProblems)}</select>${repairProblems.map(p=>problemHTML(p,'repairs')).join('')}</section>
<section class="practice-panel" id="examples"><h2>Worked examples from old exams</h2><p class="practice-intro">Use these problems to practice selecting and applying a theorem. Questions are restated for study; original papers are linked beside each problem.</p><label for="example-select">Problem</label><select id="example-select">${optionList(examProblems)}</select>${examProblems.map(p=>problemHTML(p,'examples')).join('')}</section>`;
math(root);hintOverflow(root);root.setAttribute('aria-busy','false');
// Worked problems are marked by the student, kept in this browser, and ticked in the lists.
const doneKey='probability-notebook-practice-done-v1';let done=new Set();
try{done=new Set(JSON.parse(localStorage.getItem(doneKey)||'[]'))}catch{}
function showDone(){
 for(const box of root.querySelectorAll('[data-done]'))box.checked=done.has(box.dataset.done);
 for(const p of [...repairProblems,...lpProblems,...examProblems]){const option=root.querySelector(`option[value="${p.id}"]`);if(option)option.textContent=`${done.has(p.id)?'✓ ':''}${p.title}`}
}
root.addEventListener('change',event=>{
 const problem=event.target.dataset.done;if(!problem)return;
 done[event.target.checked?'add':'delete'](problem);showDone();
 try{localStorage.setItem(doneKey,JSON.stringify([...done]))}catch{}
});
showDone();
const placeKey='probability-notebook-practice-last',tabNames={tools:'Find a tool',homework:'Homework',repairs:'Repair a proof',examples:'Worked examples'};
offerPlace(placeKey,hash=>{
 const tool=toolPaths.find(t=>`tool-${t.id}`===hash),set=homeworkSets.find(h=>`hw${h.number}`===hash);
 const group=repairProblems.some(p=>p.id===hash)?'repairs':lpProblems.some(p=>p.id===hash)?'homework':'examples',problem=[...repairProblems,...lpProblems,...examProblems].find(p=>p.id===hash);
 return tool?`${tabNames.tools} · ${tool.title}`:set?set.title:problem?`${tabNames[group]} · ${problem.title}`:hash==='tools'?'':tabNames[hash];
});
let currentGroup='tools';
function route(){
 const id=location.hash.slice(1),repair=repairProblems.find(p=>p.id===id),lp=lpProblems.find(p=>p.id===id),exam=examProblems.find(p=>p.id===id),tool=toolPaths.find(t=>`tool-${t.id}`===id);
 const group=repair?'repairs':lp||/^hw[1-4]$/.test(id)?'homework':exam?'examples':['tools','homework','repairs','examples'].includes(id)?id:'tools';
 document.querySelectorAll('.practice-panel').forEach(p=>p.hidden=p.id!==group);
 document.querySelectorAll('.practice-tabs a').forEach(a=>{if(a.hash===`#${group}`)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 const toolId=tool?.id||toolPaths[0].id;document.querySelectorAll('.tool-detail').forEach(p=>p.hidden=p.id!==`tool-${toolId}`);document.querySelectorAll('.tool-choices a').forEach(a=>{if(a.hash===`#tool-${toolId}`)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
 const hw=lp?'hw4':/^hw[1-4]$/.test(id)?id:document.getElementById('homework-set').value;document.getElementById('homework-set').value=hw;document.querySelectorAll('.homework-set').forEach(p=>p.hidden=p.id!==hw);
 for(const [problems,select,chosen] of [[repairProblems,'repair-select',repair],[lpProblems,'lp-select',lp],[examProblems,'example-select',exam]]){const input=document.getElementById(select);if(chosen)input.value=chosen.id;for(const p of problems)document.getElementById(p.id).hidden=p.id!==input.value;}
 if(id)keepPlace(placeKey,id);
 document.title=`${tabNames[group]} · Probability`;
 if(id&&group!==currentGroup||repair||lp||exam||tool)requestAnimationFrame(()=>{const target=document.getElementById(repair?.id||lp?.id||exam?.id||(tool?`tool-${toolId}`:group));target?.scrollIntoView({block:'start'})});currentGroup=group;
}
for(const id of ['homework-set','repair-select','lp-select','example-select'])document.getElementById(id).addEventListener('change',e=>location.hash=e.target.value);
window.addEventListener('hashchange',route);route();
initStudy({cards:makePracticeCards(repairProblems,lpProblems,examProblems),sections:[{n:'practice.repairs',title:'Repair a proof'},{n:'practice.lp',title:'Lp exercises'},{n:'practice.examples',title:'Worked examples'}],groups:[],sectionGroupLabel:'Study activity',sectionLabel:'Activity',sourceDisclosureLabel:'Problem statement',allSectionsLabel:'All practice problems',storageKey:'probability-notebook-practice-study-v1',intro:'Try the argument on paper first. Compare assumptions and reasoning after revealing the answer.',richChecks:true,renderRich(element,text){element.innerHTML=paras(text.split('\n\n').filter(Boolean));math(element)}});
