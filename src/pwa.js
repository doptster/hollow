// Offline support: register the service worker only where the game is hosted as a web app
// (GitHub Pages, local preview), never inside the claude.ai artifact or a file:// copy.
export function registerSW(){
 if(import.meta.env.MODE!=='production'||!('serviceWorker' in navigator))return;
 const h=location.hostname;if(!(h.endsWith('github.io')||h==='localhost'||h==='127.0.0.1'))return;
 addEventListener('load',()=>navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{scope:import.meta.env.BASE_URL}).catch(()=>{}))}
