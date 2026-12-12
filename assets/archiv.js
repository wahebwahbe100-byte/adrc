'use strict';
(() => {
  const page = document.querySelector('.archive-main');
  const grid = page.querySelector('#angebote');
  const query = page.querySelector('#search-trip');
  const years = page.querySelector('#search-year');
  const count = page.querySelector('#result-count');
  const clear = page.querySelector('#clear-filters');
  const order = page.querySelector('#order');
  const empty = page.querySelector('#empty');
  const story = page.querySelector('#story');
  const inner = story.querySelector('.story-inner');
  const image = story.querySelector('.story-image');
  const fold = str => str.toLocaleLowerCase('de-DE').normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
  const index = [...grid.querySelectorAll('.memory')].map(node => {
    const {term,year}=node.dataset;
    const desc=node.dataset.info || node.querySelector('template')?.content.querySelector('.outline')?.textContent || '';
    const text=term+' '+desc;
    const pic=node.querySelector('.memory-pic img');
    const ratio=pic.src.includes('/plakat-') ? Number(pic.getAttribute('width'))/Number(pic.getAttribute('height')) : 1.5;
    return {node,pic,year,ratio,search:fold(text+' '+text.replace(/ä/gi,'ae').replace(/ö/gi,'oe').replace(/ü/gi,'ue'))};
  });
  let results=[], entries=index, oldest=false;
  // Preserve the full artwork and align each row at the posters' natural proportions.
  function align() {
    const cols=Number(getComputedStyle(grid).getPropertyValue('--cols')) || 4;
    for(let i=0;i<results.length;i+=cols){
      const row=results.slice(i,i+cols);
      const total=row.reduce((sum,item)=>sum+item.ratio,0)+(cols-row.length)*1.5;
      for(const item of row){
        item.node.style.setProperty('--share', (item.ratio/total).toFixed(7));
      }
    }
    grid.classList.add('aligned');
  }
  function refresh() {
    const words=fold(query.value).split(' ');
    results=entries.filter(item=>{
      const match=(years.value==='all'||item.year===years.value)&&words.every(word=>item.search.includes(word));
      item.node.hidden=!match;
      return match;
    });
    const total=results.length;
    clear.hidden=years.value==='all'&&!query.value;
    count.textContent=total+(total===1?' Reise':' Reisen');
    empty.hidden=total!==0;
    order.hidden=total<2 || years.value==='later';
    align();
  }
  query.addEventListener('input',refresh);
  years.addEventListener('change',refresh);
  clear.addEventListener('click',()=>{years.value='all';query.value='';refresh();query.focus();});
  order.addEventListener('click',()=>{
    oldest=!oldest;
    order.querySelector('span').textContent=oldest?'Älteste zuerst':'Neueste zuerst';
    order.classList.toggle('oldest',oldest);
    entries=oldest?[...index.filter(item=>item.year!=='later').reverse(),...index.filter(item=>item.year==='later')]:index;
    for(const item of entries) grid.appendChild(item.node);
    refresh();
  });
  refresh();
  window.addEventListener('pageshow',refresh);
  for (const point of ['(max-width:64rem)','(max-width:45rem)','(max-width:19rem)']) {
    matchMedia(point).addEventListener('change',align);
  }
  for(const {node,pic} of index){
    if(node.querySelector('a.view-trip')) continue;
    node.querySelector('.view-trip').addEventListener('click',()=>{
      inner.replaceChildren(node.querySelector('template').content.cloneNode(true));
      inner.querySelector('h2').id='story-title';
      const other=inner.querySelector('.switch-photo');
      function display(photo){
        image.src=photo?other.dataset.photo:pic.src;
        image.alt=photo?inner.querySelector('.archive-place').textContent:pic.alt;
        if(other){
          other.setAttribute('aria-pressed',String(photo));
          other.querySelector('span').textContent=photo?'Plakat zeigen':'Reisefoto';
        }
        story.scrollTop=0;
      }
      display(false);
      if(other) other.addEventListener('click',()=>display(other.getAttribute('aria-pressed')!=='true'));
      story.showModal();
      story.scrollTop=0;
    });
  }
  story.querySelector('.close').addEventListener('click',()=>story.close());
  story.addEventListener('click',event=>{
    if(event.target!==story) return;
    const b=story.getBoundingClientRect();
    if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)story.close();
  });
})();
