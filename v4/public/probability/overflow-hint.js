// Marks which side of a wide formula has more to scroll to; header.css draws the fade.
// Observing the formula and its contents covers late typesetting and rotation.
const mark=box=>{
 const hidden=box.scrollWidth-box.clientWidth,wide=box.clientWidth>0&&hidden>4;
 box.classList.toggle('cut-right',wide&&box.scrollLeft<hidden-4);
 box.classList.toggle('cut-left',wide&&box.scrollLeft>4);
};
const sizes=typeof ResizeObserver==='undefined'?null:new ResizeObserver(items=>items.forEach(item=>mark(item.target)));
const watched=new WeakSet();
export function hintOverflow(root){
 if(!sizes)return;
 for(const box of root.querySelectorAll('.katex-display')){
  if(watched.has(box))continue;
  watched.add(box);sizes.observe(box);
  box.addEventListener('scroll',()=>mark(box),{passive:true});
 }
}
