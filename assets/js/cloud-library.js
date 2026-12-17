(()=>{'use strict';
const $=s=>document.querySelector(s),KEY='orbit.cloud-library.v1',grid=$('#cloudLibraryGrid'),add=$('#cloudAddDialog'),preview=$('#cloudPreviewDialog');if(!grid||!add||!preview)return;
let items=[],filter='All',editing=null,visible=[],activeIndex=0,sort='recent',favoritesOnly=false,folderFilter='All',pendingExtractedText='',pdfjsPromise=null;
try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(a))items=a.map(x=>({...x,favorite:!!x.favorite,openedAt:x.openedAt||0}))}catch(e){}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('#toast');if(t){t.textContent=m;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2600)}};
function save(){try{localStorage.setItem(KEY,JSON.stringify(items));return true}catch(e){toast('Browser storage unavailable or full. Export or remove resources.');return false}}
function parse(raw,chosen='auto'){
 let u;try{u=new URL(raw.trim())}catch(e){return null}
 if(u.protocol!=='https:')return null;
 const host=u.hostname.toLowerCase(),path=u.pathname.toLowerCase();
 const drive=['drive.google.com','docs.google.com','drive.usercontent.google.com'].includes(host);
 let id=(u.pathname.match(/\/d\/([\w-]+)/)||[])[1]||u.searchParams.get('id')||'';
 let type=chosen==='auto'?'file':chosen,preview=null,thumbnail=null,source='Web link',openUrl=u.href;
 if(drive){
  source='Google Drive';
  if(chosen==='auto'&&host==='docs.google.com'){if(path.includes('/document/'))type='document';else if(path.includes('/spreadsheets/'))type='sheet';else if(path.includes('/presentation/'))type='slides'}
  if(chosen==='auto'&&/\.pdf(?:$|[?#])/.test(path))type='pdf';
  const base=type==='document'?'https://docs.google.com/document/d/':type==='sheet'?'https://docs.google.com/spreadsheets/d/':type==='slides'?'https://docs.google.com/presentation/d/':'https://drive.google.com/file/d/';
  if(id)preview=base+encodeURIComponent(id)+'/preview';
  if(id&&type==='pdf')thumbnail='https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w640';
 }else if(host.includes('dropbox.com')){
  source='Dropbox';u.searchParams.set('raw','1');openUrl=u.href;
  if(chosen==='auto')type=/\.pdf(?:$|[?#])/.test(path)?'pdf':'file';
  if(['pdf','image','video'].includes(type))preview=openUrl;
 }else if(host.includes('1drv.ms')||host.includes('onedrive.live.com')){
  source='OneDrive';if(chosen==='auto')type=/\.pdf(?:$|[?#])/.test(path)?'pdf':'file';
 }else if(host==='github.com'){
  source='GitHub';const m=path.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
  if(m){openUrl=u.href;preview='https://raw.githubusercontent.com/'+m[1]+'/'+m[2]+'/'+m[3].split('/').map(encodeURIComponent).join('/')}
  if(chosen==='auto')type=/\.pdf$/.test(path)?'pdf':/\.(png|jpe?g|gif|webp|svg)$/.test(path)?'image':'file';
 }else{
  if(chosen==='auto')type=/\.pdf(?:$|[?#])/.test(path)?'pdf':/\.(png|jpe?g|gif|webp|svg)(?:$|[?#])/.test(path)?'image':/\.(mp4|webm|ogg)(?:$|[?#])/.test(path)?'video':'file';
  if(type==='pdf'||type==='image'||type==='video')preview=u.href;
 }
 if(type==='pdf'&&!preview&&drive&&id)preview='https://drive.google.com/file/d/'+encodeURIComponent(id)+'/preview';
 return{url:u.href,openUrl,source,type,id,preview,thumbnail};
}
function smartMeta(title,url,tags,source,type){
 const clean=String(title||'').replace(/\.[a-z0-9]{2,5}$/i,'').replace(/[-_]+/g,' ').trim();
 const words=(clean+' '+(url||'').split('/').pop().replace(/[?#].*$/,'').replace(/\.[a-z0-9]{2,5}$/i,'').replace(/[-_]+/g,' ')).toLowerCase().match(/[a-z0-9]{3,}/g)||[];
 const stop=new Set(['https','www','com','org','net','pdf','file','view','document','download','google','drive','html','the','and','for','with','from']);
 const tagsOut=[...new Set(words.filter(w=>!stop.has(w)))].slice(0,7);
 const category=/research|journal|paper|pubmed|doi|review/.test(words.join(' '))?'Research':/book|chapter|textbook|ebook/.test(words.join(' '))?'Books':'Study';
 return{displayTitle:clean||'Untitled resource',suggestedTags:tagsOut.join(', '),suggestedCategory:category,source:source||'Web link',type:type||'file'};
}
function relatedResources(item){
 const tokens=new Set(((item.title||'')+' '+(item.tags||'')+' '+(item.folder||'')+' '+(item.extractedText||'').slice(0,12000)).toLowerCase().match(/[a-z0-9]{3,}/g)||[]);
 return items.filter(x=>x.id!==item.id).map(x=>{const t=new Set(((x.title||'')+' '+(x.tags||'')+' '+(x.folder||'')+' '+(x.extractedText||'').slice(0,12000)).toLowerCase().match(/[a-z0-9]{3,}/g)||[]);let score=0;tokens.forEach(w=>{if(t.has(w))score++});if(x.category===item.category)score+=.5;return{x,score}}).filter(v=>v.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
}
function currentShown(){
 const q=$('#cloudSearch').value.toLowerCase().trim();
 let a=items.filter(x=>(filter==='All'||x.category===filter)&&(!favoritesOnly||x.favorite)&&(folderFilter==='All'||(x.folder||'Unsorted')===folderFilter)&&(!q||(x.title+' '+x.tags+' '+x.category+' '+x.source+' '+(x.extractedText||'')).toLowerCase().includes(q)));
 if(sort==='az')a.sort((x,y)=>x.title.localeCompare(y.title));else if(sort==='za')a.sort((x,y)=>y.title.localeCompare(x.title));else if(sort==='opened')a.sort((x,y)=>(y.openedAt||0)-(x.openedAt||0));else a.sort((x,y)=>(y.createdAt||0)-(x.createdAt||0));
 return a;
}
function render(){
 const shown=currentShown();$('#cloudCount').textContent=shown.length+' shown · '+items.length+' saved';
 const folders=[...new Set(items.map(x=>x.folder||'Unsorted'))].sort((a,b)=>a.localeCompare(b));
 let dash=$('#cloudLibraryDashboard');if(!dash){dash=document.createElement('div');dash.id='cloudLibraryDashboard';dash.className='cloud-library-dashboard';$('.library-toolbar').before(dash)}
 dash.innerHTML='<div class="library-stat"><small>ALL RESOURCES</small><b>'+items.length+'</b></div><div class="library-stat"><small>FOLDERS</small><b>'+folders.length+'</b></div><div class="library-stat"><small>FAVORITES</small><b>'+items.filter(x=>x.favorite).length+'</b></div><div class="library-stat"><small>PDFs INDEXED</small><b>'+items.filter(x=>x.extractedText).length+'</b></div>';
 let folderBar=$('#cloudFolderBar');if(!folderBar){folderBar=document.createElement('div');folderBar.id='cloudFolderBar';folderBar.className='cloud-folder-bar';$('#libraryFilters').after(folderBar)}
 folderBar.innerHTML=['All',...folders].map(f=>'<button type="button" data-folder="'+esc(f)+'" class="'+(folderFilter===f?'active':'')+'">'+esc(f)+'</button>').join('');

 grid.innerHTML=shown.length?shown.map(x=>'<article class="cloud-card"><div class="cloud-card-main" role="button" tabindex="0" data-preview="'+esc(x.id)+'"><div class="cloud-thumb">'+(x.type==='pdf'&&x.thumbnail?'<img src="'+esc(x.thumbnail)+'" alt="" loading="lazy" onerror="this.parentElement.innerHTML=\'<span>PDF</span>\'">':'<span>'+(x.type==='pdf'?'PDF':x.type==='document'?'DOC':x.type==='sheet'?'XLS':x.type==='slides'?'SLIDE':x.type==='image'?'IMG':x.type==='video'?'VIDEO':'↗')+'</span>')+'</div><div class="cloud-card-copy"><h3>'+esc(x.title)+'</h3><p>'+esc(x.source||'Web link')+' · '+esc(x.type||'file').toUpperCase()+'</p><div class="cloud-meta"><span class="cloud-chip">'+esc(x.category)+'</span><span class="cloud-tags">'+esc(x.tags||'')+'</span></div></div></div><div class="cloud-card-actions"><button data-preview="'+esc(x.id)+'">Preview</button><button data-favorite="'+esc(x.id)+'">'+(x.favorite?'★ Saved':'☆ Favorite')+'</button><button data-check="'+esc(x.id)+'">Check link</button><button data-edit="'+esc(x.id)+'">Edit</button><button data-remove="'+esc(x.id)+'">Remove</button><a class="cloud-chip" href="'+esc(x.openUrl||x.url)+'" target="_blank" rel="noopener noreferrer">Open original ↗</a></div><div class="cloud-link-status" id="status-'+esc(x.id)+'" aria-live="polite"></div></article>').join(''):'<div class="library-empty"><span>▧</span><h3>'+(items.length?'No matching resources.':'Your collection starts here.')+'</h3><p>'+(items.length?'Try another search, filter, or sort order.':'Add a public resource link to preview it in ORBIT.')+'</p></div>';
}
function form(x){editing=x?.id??null;pendingExtractedText=x?.extractedText||'';
 let folder=$('#cloudFolder');if(!folder){const label=document.createElement('label');label.htmlFor='cloudFolder';label.textContent='Folder / collection';folder=document.createElement('input');folder.id='cloudFolder';folder.maxLength=50;folder.placeholder='e.g. Biology, Semester 1';const tags=$('#cloudTags');tags.parentNode.insertBefore(label,tags);tags.parentNode.insertBefore(folder,tags)}
 folder.value=x?.folder||'Unsorted';
 let pdfTools=$('#pdfTextTools');if(!pdfTools){pdfTools=document.createElement('div');pdfTools.id='pdfTextTools';pdfTools.className='pdf-text-tools';pdfTools.innerHTML='<label for="pdfLocalFile">PDF TEXT INDEXING</label><input id="pdfLocalFile" type="file" accept="application/pdf,.pdf"><small id="pdfExtractStatus">Select a PDF from your device to make its contents searchable in ORBIT. The file itself is not uploaded.</small>';$('#cloudTags').parentNode.insertBefore(pdfTools,$('#cloudTags'))}
 $('#pdfLocalFile').value='';$('#pdfExtractStatus').textContent=pendingExtractedText?'Text index already saved · select another PDF to replace it.':'Select a PDF from your device to make its contents searchable in ORBIT. The file itself is not uploaded.';
 $('#cloudFormTitle').textContent=x?'Edit resource':'Add a resource';$('#cloudTitle').value=x?.title||'';$('#cloudUrl').value=x?.url||'';$('#cloudFileType').value=x?.type||'auto';$('#cloudCategory').value=x?.category||'Study';$('#cloudTags').value=x?.tags||'';add.showModal()}
function renderViewer(){
 const x=visible[activeIndex];if(!x)return;
 $('#previewTitle').textContent=x.title;$('#openCloudOriginal').href=x.openUrl||x.url;$('#previewPosition').textContent=(activeIndex+1)+' / '+visible.length;
 let intel=$('#resourceIntelligence');if(!intel){intel=document.createElement('aside');intel.id='resourceIntelligence';intel.className='resource-intelligence';$('.preview-bottom').before(intel)}
 const meta=smartMeta(x.title,x.url,x.tags,x.source,x.type),related=relatedResources(x),indexed=!!x.extractedText;
 intel.innerHTML='<div><small>RESOURCE INTELLIGENCE</small><b>'+esc(meta.source)+' · '+esc(meta.type.toUpperCase())+'</b><span>Suggested topics: '+esc(meta.suggestedTags||'Add tags to improve matching')+'</span></div>'+(related.length?'<div class="related-resources"><small>RELATED IN YOUR LIBRARY</small>'+related.map(r=>'<button type="button" data-related="'+esc(r.x.id)+'">'+esc(r.x.title)+'</button>').join('')+'</div>':'<span class="intel-hint">Related resources appear as your collection grows.</span>');
 intel.querySelectorAll('[data-related]').forEach(b=>b.onclick=()=>show(b.dataset.related));
 $('#previousCloudPreview').disabled=activeIndex===0;$('#nextCloudPreview').disabled=activeIndex===visible.length-1;
 const body=$('#cloudPreviewBody');body.innerHTML='';
 if(x.type==='image'&&x.preview){const im=document.createElement('img');im.src=x.preview;im.alt=x.title;im.className='cloud-media-preview';body.append(im)}
 else if(x.type==='video'&&x.preview){const v=document.createElement('video');v.src=x.preview;v.controls=true;v.playsInline=true;body.append(v)}
 else if(x.preview){const f=document.createElement('iframe');f.src=x.preview;f.title='Preview: '+x.title;f.loading='eager';f.referrerPolicy='strict-origin-when-cross-origin';f.setAttribute('allow','fullscreen');f.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups');body.append(f)}
 else{const p=document.createElement('div');p.className='preview-fallback';p.innerHTML='This source does not provide a reliable embedded preview. Use <strong>Open original</strong> to view it in its host service.';body.append(p)}
}
function show(id){visible=currentShown();activeIndex=visible.findIndex(v=>String(v.id)===String(id));if(activeIndex<0)return;const x=visible[activeIndex];x.openedAt=Date.now();save();renderViewer();preview.showModal()}
function move(d){const n=activeIndex+d;if(n<0||n>=visible.length)return;activeIndex=n;visible[n].openedAt=Date.now();save();renderViewer()}
async function checkLink(id){
 const x=items.find(v=>String(v.id)===String(id)),el=$('#status-'+CSS.escape(String(id)));if(!x||!el)return;
 el.textContent='Checking public link…';
 try{const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),7000);const res=await fetch(x.openUrl||x.url,{method:'HEAD',mode:'cors',redirect:'follow',signal:ctrl.signal});clearTimeout(timer);el.textContent=res.ok?'Link responded successfully ('+res.status+').':'Server responded with '+res.status+'.';el.dataset.state=res.ok?'ok':'bad'}
 catch(e){el.textContent='Could not verify from ORBIT. The host may block browser checks; try opening the original link.';el.dataset.state='unknown'}
}
$('#addCloudFile').onclick=()=>form();$('#cancelCloud').onclick=()=>add.close();
async function loadPdfJs(){
 if(pdfjsPromise)return pdfjsPromise;
 pdfjsPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=()=>{if(window.pdfjsLib){window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';resolve(window.pdfjsLib)}else reject(new Error('PDF engine unavailable'))};s.onerror=()=>reject(new Error('Could not load PDF engine'));document.head.append(s)});
 return pdfjsPromise;
}
async function extractPdf(file){
 if(!file||file.type!=='application/pdf'&&!/\.pdf$/i.test(file.name))throw new Error('Choose a PDF file.');
 const lib=await loadPdfJs(),data=await file.arrayBuffer(),pdf=await lib.getDocument({data}).promise;let pages=[];
 for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),content=await page.getTextContent();pages.push(content.items.map(v=>v.str).join(' '))}
 return pages.join('\n').replace(/\s+/g,' ').slice(0,120000);
}
add.addEventListener('change',async e=>{if(e.target.id!=='pdfLocalFile'||!e.target.files?.[0])return;const status=$('#pdfExtractStatus');status.textContent='Extracting PDF text locally…';try{pendingExtractedText=await extractPdf(e.target.files[0]);status.textContent='Indexed '+pendingExtractedText.length.toLocaleString()+' characters. Save the resource to keep the searchable text.';toast('PDF text extracted locally.')}catch(err){status.textContent=err.message+' You can still save the resource link.';toast('PDF extraction could not complete.')}});
$('#cloudAddForm').onsubmit=e=>{e.preventDefault();const title=$('#cloudTitle').value.trim(),p=parse($('#cloudUrl').value,$('#cloudFileType').value);if(!title||!p)return toast('Enter a title and a valid HTTPS public link.');const old=items.find(v=>String(v.id)===String(editing));const meta=smartMeta(title,p.url,$('#cloudTags').value,p.source,p.type);const x={...old,id:editing??(crypto.randomUUID?.()||String(Date.now())),title,url:p.url,openUrl:p.openUrl,preview:p.preview,thumbnail:p.thumbnail,type:p.type,source:p.source,category:$('#cloudCategory').value,tags:$('#cloudTags').value.trim()||meta.suggestedTags,smartMeta:meta,extractedText:pendingExtractedText||old?.extractedText||'',folder:($('#cloudFolder')?.value.trim()||'Unsorted'),favorite:old?.favorite||false,createdAt:old?.createdAt||Date.now(),openedAt:old?.openedAt||0};if(editing){const i=items.findIndex(v=>String(v.id)===String(editing));if(i>=0)items[i]=x}else items.unshift(x);if(save()){add.close();render();toast(editing?'Resource updated.':'Resource added.')}};
grid.onclick=e=>{const p=e.target.closest('[data-preview]'),ed=e.target.closest('[data-edit]'),rm=e.target.closest('[data-remove]'),fav=e.target.closest('[data-favorite]'),chk=e.target.closest('[data-check]');if(p)show(p.dataset.preview);if(ed){const x=items.find(v=>String(v.id)===ed.dataset.edit);if(x)form(x)}if(rm){items=items.filter(v=>String(v.id)!==rm.dataset.remove);if(save()){render();toast('Resource removed.')}}if(fav){const x=items.find(v=>String(v.id)===fav.dataset.favorite);if(x){x.favorite=!x.favorite;save();render()}}if(chk)checkLink(chk.dataset.check)};
grid.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-preview]')){e.preventDefault();show(e.target.dataset.preview)}};
$('#cloudSearch').placeholder='Search titles, tags, folders and indexed PDF text…';$('#cloudSearch').oninput=render;
$('#cloudFolderBar')?.addEventListener('click',e=>{const b=e.target.closest('[data-folder]');if(!b)return;folderFilter=b.dataset.folder;render()});
$('#libraryFilters').onclick=e=>{const b=e.target.closest('[data-filter]');if(!b)return;filter=b.dataset.filter;$('#libraryFilters').querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));render()};
$('#previousCloudPreview').onclick=()=>move(-1);$('#nextCloudPreview').onclick=()=>move(1);
$('#fullscreenCloudPreview').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await preview.requestFullscreen()}catch(e){preview.classList.toggle('viewer-expanded')}};
$('#closeCloudPreview').onclick=()=>preview.close();preview.addEventListener('close',()=>preview.classList.remove('viewer-expanded'));
document.addEventListener('keydown',e=>{if(!preview.open)return;if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)});
const toolbar=$('.library-toolbar');if(toolbar){const quick=document.createElement('form');quick.id='quickLinkForm';quick.className='library-quick-add';quick.innerHTML='<div class="quick-add-copy"><small>QUICK SAVE</small><b>Have a link? Drop it here.</b><span>Paste a public URL and ORBIT will prepare a resource card.</span></div><input id="quickLinkUrl" type="url" placeholder="Paste Google Drive, Dropbox, OneDrive, GitHub or any HTTPS link…" aria-label="Paste a resource link" required><button class="primary" type="submit">Prepare link ↗</button>';toolbar.after(quick);quick.onsubmit=e=>{e.preventDefault();const url=$('#quickLinkUrl').value.trim(),p=parse(url);if(!p)return toast('Enter a valid HTTPS link.');const meta=smartMeta('',url,'',p.source,p.type);form();$('#cloudUrl').value=url;$('#cloudTitle').value=meta.displayTitle;$('#cloudTags').value=meta.suggestedTags;$('#cloudCategory').value=meta.suggestedCategory;$('#quickLinkUrl').value=''};const controls=document.createElement('div');controls.className='cloud-library-controls';controls.innerHTML='<button type="button" id="cloudBulkImport">＋ Bulk import</button><select id="cloudSort" aria-label="Sort resources"><option value="recent">Recently added</option><option value="opened">Recently opened</option><option value="az">Title A–Z</option><option value="za">Title Z–A</option></select><button type="button" id="cloudFavorites" aria-pressed="false">☆ Favorites</button>';toolbar.append(controls);$('#cloudBulkImport').onclick=()=>bulkDialog.showModal();$('#cloudSort').onchange=e=>{sort=e.target.value;render()};$('#cloudFavorites').onclick=()=>{favoritesOnly=!favoritesOnly;$('#cloudFavorites').classList.toggle('active',favoritesOnly);$('#cloudFavorites').setAttribute('aria-pressed',String(favoritesOnly));$('#cloudFavorites').textContent=favoritesOnly?'★ Favorites':'☆ Favorites';render()}}

const bulkDialog=document.createElement('dialog');bulkDialog.className='cloud-dialog';bulkDialog.innerHTML='<form id="cloudBulkForm"><div class="dialog-kicker">COLLECTION IMPORT</div><h2>Bulk add resources</h2><p class="bulk-help">One resource per line. Format: title | URL | category | tags | folder</p><textarea id="cloudBulkText" rows="8" placeholder="Cell Biology PDF | https://example.com/cell.pdf | Study | cell,biology | Biology"></textarea><div class="cloud-form-actions"><button type="button" class="secondary" id="cancelBulk">Cancel</button><button class="primary" type="submit">Import resources</button></div></form>';document.body.append(bulkDialog);
bulkDialog.querySelector('#cancelBulk').onclick=()=>bulkDialog.close();
bulkDialog.querySelector('#cloudBulkForm').onsubmit=e=>{e.preventDefault();const lines=bulkDialog.querySelector('#cloudBulkText').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);let added=0,skipped=0;for(const line of lines){const [title,url,category='Other',tags='',folder='Unsorted']=line.split('|').map(s=>s.trim());const p=parse(url||'','auto');if(!title||!p||items.some(x=>x.url===p.url)){skipped++;continue}items.unshift({id:crypto.randomUUID?.()||String(Date.now()+added),title,url:p.url,openUrl:p.openUrl,preview:p.preview,thumbnail:p.thumbnail,type:p.type,source:p.source,category:['Study','Books','Research','Other'].includes(category)?category:'Other',tags,extractedText:'',folder:folder||'Unsorted',favorite:false,createdAt:Date.now()+added,openedAt:0});added++}if(save()){bulkDialog.close();render();toast(added+' imported · '+skipped+' skipped (invalid or duplicate).')}};

render();
})();