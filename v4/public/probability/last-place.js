// Remembers one reading place per page in this browser and offers it on the next
// visit. An address that already names a place is followed as it is.
export function keepPlace(key,hash){
 try{localStorage.setItem(key,hash)}catch{/* The page works without a saved place. */}
}
export function offerPlace(key,describe){
 const offer=document.getElementById('resume');if(!offer||location.hash)return;
 let hash='';try{hash=localStorage.getItem(key)||''}catch{}
 const text=hash&&describe(hash);if(!text)return;
 const link=offer.querySelector('a');link.href='#'+hash;link.textContent=text;offer.hidden=false;
 window.addEventListener('hashchange',()=>offer.hidden=true,{once:true});
}
