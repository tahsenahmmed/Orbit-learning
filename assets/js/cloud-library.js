(()=>{'use strict';
const $=s=>document.querySelector(s),KEY='orbit.cloud-library.v1',grid=$('#cloudLibraryGrid'),add=$('#cloudAddDialog'),preview=$('#cloudPreviewDialog');if(!grid||!add||!preview)return;
let items=[],filter='All',editing=null,visible=[],activeIndex=0;
try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(a))items=a}catch(e){}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('#toast');if(t){t.textContent=m;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2300)}};
function save(){try{localStorage.setItem(KEY,JSON.stringify(items));return true}catch(e){toast('Browser storage unavailable or full.');return false}}
function parse(raw,chosen='auto'){
 let u;try{u=new URL(raw.trim())}catch(e){return null}
 if(u.protocol!=='https:'||!['drive.google.com','docs.google.com','drive.usercontent.google.com'].includes(u.hostname.toLowerCase()))return null;
 const id=(u.pathname.match(/\/d\/([\w-]+)/)||[])[1]||u.searchParams.get('id')||'';
 let type=chosen==='auto'?'file':chosen;
 if(chosen==='auto'&&u.hostname==='docs.google.com'){if(u.pathname.includes('/document/'))type='document';else if(u.pathname.includes('/spreadsheets/'))type='sheet';else if(u.pathname.includes('/presentation/'))type='slides'}
 const base=type==='document'?'https://docs.google.com/document/d/':type==='sheet'?'https://docs.google.com/spreadsheets/d/':type==='slides'?'https://docs.google.com/presentation/d/':'https://drive.google.com/file/d/';
 return{url:u.href,type,id,preview:id?base+encodeURIComponent(id)+'/preview':null,thumbnail:id?'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w640':null};
}
function currentShown(){const q=$('#cloudSearch').value.toLowerCase().trim();return items.filter(x=>(filter==='All'||x.category===filter)&&(!q||(x.title+' '+x.tags+' '+x.category).toLowerCase().includes(q)))}
function render(){
 const shown=currentShown();$('#cloudCount').textContent=items.length+' resource'+(items.length===1?'':'s');
 grid.innerHTML=shown.length?shown.map(x=>'<article class="cloud-card"><div class="cloud-card-main" role="button" tabindex="0" data-preview="'+esc(x.id)+'"><div class="cloud-thumb">'+(x.type==='pdf'&&x.thumbnail?'<img src="'+esc(x.thumbnail)+'" alt="" loading="lazy" onerror="this.parentElement.innerHTML=\'<span>PDF</span>\'">':'<span>'+(x.type==='pdf'?'PDF':x.type==='document'?'DOC':x.type==='sheet'?'XLS':x.type==='slides'?'SLIDE':'↗')+'</span>')+'</div><div class="cloud-card-copy"><h3>'+esc(x.title)+'</h3><p>Google Drive resource</p><div class="cloud-meta"><span class="cloud-chip">'+esc(x.category)+'</span><span class="cloud-chip">'+esc((x.type||'file').toUpperCase())+'</span><span class="cloud-tags">'+esc(x.tags||'')+'</span></div></div></div><div class="cloud-card-actions"><button data-preview="'+esc(x.id)+'">Read / Preview</button><button data-edit="'+esc(x.id)+'">Edit</button><button data-remove="'+esc(x.id)+'">Remove</button><a class="cloud-chip" href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">Open original ↗</a></div></article>').join(''):'<div class="library-empty"><span>▧</span><h3>'+(items.length?'No matching resources.':'Your collection starts here.')+'</h3><p>'+(items.length?'Try another search or category.':'Add a Google Drive link to see its preview in ORBIT.')+'</p></div>';
}
function form(x){editing=x?.id??null;$('#cloudFormTitle').textContent=x?'Edit resource':'Add a resource';$('#cloudTitle').value=x?.title||'';$('#cloudUrl').value=x?.url||'';$('#cloudFileType').value=x?.type||'auto';$('#cloudCategory').value=x?.category||'Study';$('#cloudTags').value=x?.tags||'';add.showModal()}
function renderViewer(){
 const x=visible[activeIndex];if(!x)return;
 $('#previewTitle').textContent=x.title;$('#openCloudOriginal').href=x.url;
 $('#previewPosition').textContent=(activeIndex+1)+' / '+visible.length;
 $('#previousCloudPreview').disabled=activeIndex===0;$('#nextCloudPreview').disabled=activeIndex===visible.length-1;
 const body=$('#cloudPreviewBody');body.innerHTML='';
 if(x.preview){const f=document.createElement('iframe');f.src=x.preview;f.title='Preview: '+x.title;f.loading='eager';f.referrerPolicy='strict-origin-when-cross-origin';f.setAttribute('allow','fullscreen');f.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups');body.append(f)}
 else{const p=document.createElement('div');p.className='preview-fallback';p.textContent='An embedded preview is not available for this resource. Open the original file in Google Drive.';body.append(p)}
}
function show(id){visible=currentShown();activeIndex=visible.findIndex(v=>String(v.id)===String(id));if(activeIndex<0)return;renderViewer();preview.showModal()}
function move(delta){const next=activeIndex+delta;if(next<0||next>=visible.length)return;activeIndex=next;renderViewer()}
$('#addCloudFile').onclick=()=>form();$('#cancelCloud').onclick=()=>add.close();
$('#cloudAddForm').onsubmit=e=>{e.preventDefault();const title=$('#cloudTitle').value.trim(),p=parse($('#cloudUrl').value,$('#cloudFileType').value);if(!title||!p)return toast('Enter a title and a valid HTTPS Google Drive or Docs link.');const x={id:editing??(crypto.randomUUID?.()||String(Date.now())),title,url:p.url,preview:p.preview,thumbnail:p.thumbnail,type:p.type,category:$('#cloudCategory').value,tags:$('#cloudTags').value.trim()};if(editing){const i=items.findIndex(v=>String(v.id)===String(editing));if(i>=0)items[i]=x}else items.unshift(x);if(save()){add.close();render();toast(editing?'Resource updated.':'Resource added.')}};
grid.onclick=e=>{const p=e.target.closest('[data-preview]'),ed=e.target.closest('[data-edit]'),rm=e.target.closest('[data-remove]');if(p)show(p.dataset.preview);if(ed){const x=items.find(v=>String(v.id)===ed.dataset.edit);if(x)form(x)}if(rm){items=items.filter(v=>String(v.id)!==rm.dataset.remove);if(save()){render();toast('Resource removed.')}}};
grid.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-preview]')){e.preventDefault();show(e.target.dataset.preview)}};
$('#cloudSearch').oninput=render;
$('#libraryFilters').onclick=e=>{const b=e.target.closest('[data-filter]');if(!b)return;filter=b.dataset.filter;$('#libraryFilters').querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));render()};
$('#previousCloudPreview').onclick=()=>move(-1);$('#nextCloudPreview').onclick=()=>move(1);
$('#fullscreenCloudPreview').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await preview.requestFullscreen()}catch(e){preview.classList.toggle('viewer-expanded')}};
$('#closeCloudPreview').onclick=()=>preview.close();
preview.addEventListener('close',()=>preview.classList.remove('viewer-expanded'));
document.addEventListener('keydown',e=>{if(!preview.open)return;if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)});
render();
})();