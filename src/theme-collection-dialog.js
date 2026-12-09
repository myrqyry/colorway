import {THEMES} from './theme-catalog.js';
import {THEME_CATEGORIES,filterThemeCatalog} from './theme-categories.js';
import {downloadThemeCollection,supportsCustomPackage} from './theme-package.js';

export function openThemeCollection({file,theme,finish='standard'}={}){
  if(document.querySelector('[data-theme-collection]'))return;
  const selected=new Set(file&&THEMES.some(t=>t.file===file)?[file]:[]);
  const custom=supportsCustomPackage(theme)?structuredClone(theme):null;
  const dialog=document.createElement('dialog');
  dialog.className='cw-collection-dialog';
  dialog.dataset.themeCollection='true';
  dialog.setAttribute('aria-labelledby','cw-collection-title');
  dialog.innerHTML=`
    <header><h2 id="cw-collection-title">Build a theme collection</h2><button type="button" data-collection-close aria-label="Close collection">×</button></header>
    <p>Select palettes to install together. Shared base, assets and required parents are included once.</p>
    <div class="cw-collection-filters">
      <input type="search" data-collection-search placeholder="Search palettes" aria-label="Search palettes">
      <select data-collection-category aria-label="Palette family"><option value="all">All families</option></select>
    </div>
    <div class="cw-collection-toolbar">
      <button type="button" data-collection-select> Select matching </button>
      <button type="button" data-collection-clear>Clear</button>
      <span data-collection-count aria-live="polite"></span>
    </div>
    <div class="cw-collection-list" data-collection-list role="group" aria-label="Catalog palettes"></div>
    <label data-collection-custom-row hidden><input type="checkbox" data-collection-custom> <span></span></label>
    <div class="cw-collection-options">
      <label>Finish <select data-collection-finish><option value="standard">Standard</option><option value="neumorphic">Neumorphic</option><option value="perceptual">Neumorphic · Perceptual</option></select></label>
      <label><input type="checkbox" data-collection-chromatic> Palette-matched icons</label>
    </div>
    <footer><small data-collection-status role="status"></small><button type="button" data-collection-download>Download collection ZIP</button></footer>`;
  const $=selector=>dialog.querySelector(selector);
  const category=$('[data-collection-category]');
  category.append(...THEME_CATEGORIES.map(({id,label})=>new Option(label,id)));
  $('[data-collection-finish]').value=finish;
  const customRow=$('[data-collection-custom-row]');
  customRow.hidden=!custom;
  if(custom){
    customRow.querySelector('span').textContent='Include current custom palette: '+custom.name;
    $('[data-collection-custom]').checked=true;
  }
  const count=()=>selected.size+(custom&&$('[data-collection-custom]').checked?1:0);
  let busy=false;
  const sync=()=>{
    $('[data-collection-count]').textContent=count()+' selected';
    $('[data-collection-download]').disabled=busy||!count();
  };
  const matching=()=>filterThemeCatalog(THEMES,{category:category.value,query:$('[data-collection-search]').value});
  const render=()=>{
    const matches=matching();
    const list=$('[data-collection-list]');
    list.replaceChildren(...matches.map(t=>{
      const row=document.createElement('label');
      const check=document.createElement('input');
      check.type='checkbox';check.value=t.file;check.checked=selected.has(t.file);
      check.addEventListener('change',()=>{
        if(check.checked)selected.add(t.file);else selected.delete(t.file);sync();
      });
      row.append(check,document.createTextNode(t.name));
      return row;
    }));
    if(!matches.length)list.textContent='No matching palettes';
    sync();
  };
  for(const selector of ['[data-collection-search]','[data-collection-category]'])
    $(selector).addEventListener('input',render);
  $('[data-collection-select]').addEventListener('click',()=>{matching().forEach(t=>selected.add(t.file));render();});
  $('[data-collection-clear]').addEventListener('click',()=>{selected.clear();$('[data-collection-custom]').checked=false;render();});
  $('[data-collection-custom]').addEventListener('change',sync);
  $('[data-collection-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>dialog.remove());
  dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
  $('[data-collection-download]').addEventListener('click',async()=>{
    if(busy||!count())return;
    const items=[...selected];
    if(custom&&$('[data-collection-custom]').checked)items.push(custom);
    const options={finish:$('[data-collection-finish]').value,chromatic:$('[data-collection-chromatic]').checked};
    busy=true;
    dialog.querySelectorAll('input,select,button').forEach(el=>el.disabled=true);
    $('[data-collection-status]').textContent='Preparing '+items.length+' palettes…';
    try{
      await downloadThemeCollection(items,options);
      dialog.close();
    }catch(error){
      $('[data-collection-status]').textContent=error.message;
      busy=false;
      dialog.querySelectorAll('input,select,button').forEach(el=>el.disabled=false);
      sync();
    }
  });
  document.body.append(dialog);
  render();
  dialog.showModal();
}
