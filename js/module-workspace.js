
(() => {
  'use strict';
  const root=document.querySelector('[data-module-workspace]');
  if(!root)return;
  const title=root.dataset.title||'Module Workspace';
  const table=root.querySelector('tbody');
  const search=root.querySelector('[data-table-search]');
  const status=root.querySelector('[data-status-filter]');
  const rows=()=>[...table.querySelectorAll('tr')];
  const refresh=()=>{
    const q=(search?.value||'').trim().toLowerCase(), st=status?.value||'';
    rows().forEach(tr=>{
      const matchText=tr.textContent.toLowerCase().includes(q);
      const matchStatus=!st||(tr.dataset.status||'').toLowerCase()===st;
      tr.hidden=!(matchText&&matchStatus);
    });
    const visible=rows().filter(r=>!r.hidden).length;
    const count=root.querySelector('[data-visible-count]');
    if(count)count.textContent=visible+' records';
  };
  search?.addEventListener('input',refresh);status?.addEventListener('change',refresh);
  root.querySelector('[data-reset]')?.addEventListener('click',()=>{
    if(search)search.value='';if(status)status.value='';refresh();
  });
  root.querySelector('[data-export]')?.addEventListener('click',()=>{
    const data=rows().filter(r=>!r.hidden).map(r=>[...r.cells].slice(0,-1).map(c=>'"'+c.innerText.replace(/"/g,'""')+'"').join(','));
    const head=[...table.closest('table').querySelectorAll('thead th')].slice(0,-1).map(c=>'"'+c.innerText+'"').join(',');
    const blob=new Blob([[head,...data].join('\n')],{type:'text/csv;charset=utf-8;'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(title.toLowerCase().replace(/[^a-z0-9]+/g,'-')||'module')+'.csv';a.click();URL.revokeObjectURL(a.href);
  });
  root.querySelector('[data-print]')?.addEventListener('click',()=>window.print());
  root.querySelector('[data-add-record]')?.addEventListener('click',()=>{
    const form=root.querySelector('[data-entry-panel]');
    if(form){form.hidden=!form.hidden;form.scrollIntoView({behavior:'smooth',block:'nearest'});}
  });
  root.querySelector('[data-cancel-form]')?.addEventListener('click',()=>{const f=root.querySelector('[data-entry-panel]');if(f)f.hidden=true;});
  root.querySelector('form[data-entry-form]')?.addEventListener('submit',e=>{
    e.preventDefault();
    const f=e.currentTarget, vals=[...f.querySelectorAll('input,select,textarea')].map(x=>x.value.trim());
    const name=vals[0]||'New record';
    const tr=document.createElement('tr');tr.dataset.status='pending';
    const date=new Date().toLocaleDateString();
    tr.innerHTML='<td></td><td></td><td></td><td></td><td></td><td><span class="status-pill pending">Pending</span></td><td><button class="row-action" type="button" aria-label="More actions"><i class="fa-solid fa-ellipsis"></i></button></td>';
    tr.cells[0].textContent='NEW-'+String(rows().length+1).padStart(3,'0');
    tr.cells[1].textContent=name;tr.cells[2].textContent=vals[1]||'—';tr.cells[3].textContent=vals[2]||'—';tr.cells[4].textContent=date;
    table.prepend(tr);f.reset();f.hidden=true;refresh();
  });
  root.addEventListener('click',e=>{
    const del=e.target.closest('[data-delete-row]');
    if(del&&confirm('Remove this demo record?')){del.closest('tr')?.remove();refresh();}
  });
  refresh();
})();
