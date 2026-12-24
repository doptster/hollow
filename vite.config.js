import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';
import {VitePWA} from 'vite-plugin-pwa';

// Four builds from one source:
//   production (npm run build)       -> dist/       the game + PWA files; dist/index.html is a single self-contained file
//   test       (npm run build:test)  -> dist-test/  same game with the window.T hook the Playwright tests use
//   tester     (npm run build:tester) -> dist-tester/ the game with a panel to switch wearer, jump to a floor and see the frame rate
//   demo       (npm run build:demo)  -> dist-demo/  the watch-the-bot page (copied to bot-demo.html)
export default defineConfig(({mode})=>({
 base:'./',
 build:{outDir:mode==='production'?'dist':`dist-${mode}`,emptyOutDir:true,assetsInlineLimit:1e8},
 server:{host:true},
 plugins:[viteSingleFile(),...(mode==='production'?[VitePWA({
  registerType:'autoUpdate',injectRegister:false,
  manifest:{name:'HOLLOW',short_name:'HOLLOW',description:'You are a cursed suit of armour. The adventurers who wear you are… temporary.',
   display:'standalone',orientation:'portrait',background_color:'#140e19',theme_color:'#140e19',start_url:'./',scope:'./',
   icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'},{src:'icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]},
  includeManifestIcons:false,
  // vite-plugin-singlefile empties build.assetsDir, which would make the PWA plugin skip revision hashes on every file
  // (installed copies would never update). Nothing here is hash-named, so cache-bust everything.
  // (the sculpted characters make index.html bigger than the plugin's 2 MB default)
  workbox:{maximumFileSizeToCacheInBytes:6e6,dontCacheBustURLsMatching:/^\b$/,clientsClaim:true,skipWaiting:true,globPatterns:['**/*.{html,js,css,png,svg,webmanifest}'],navigateFallback:'index.html'}})]:[])]}));
