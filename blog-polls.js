(() => {
  'use strict';
  const base = 'https://howtogowild-blog-polls.jacob-brown-6700.workers.dev/polls/';
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const get = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  async function api(url, options) {
    const response = await fetch(url, {...options, cache: 'no-store', signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error('Poll unavailable');
    const data = await response.json();
    if (!Array.isArray(data.options) || !Number.isFinite(data.total)) throw new Error('Invalid results');
    return data;
  }
  async function init(root) {
    const id = root.dataset.pollId;
    if (!/^[a-z0-9-]{1,80}$/.test(id)) return;
    const url = base + encodeURIComponent(id);
    const key = 'htgw:poll:' + id;
    let voter = get(key + ':voter');
    let selected = get(key + ':selected');
    const content = root.querySelector('[data-poll-content]');
    if (!content) return;
    const status = el('p', 'blog-poll-status', 'Loading poll…');
    status.setAttribute('role','status');
    content.replaceChildren(status);
    function renderResults(data, choice) {
      const message = el('p','blog-poll-status','Thanks for voting! Here’s what the community is most excited to try.');
      message.setAttribute('role','status');
      const results = el('div','blog-poll-results');
      // Largest-remainder rounding keeps displayed percentages totaling 100%.
      const values = data.options.map((o,i) => {
        const raw = data.total ? o.votes * 100 / data.total : 0;
        return {i, whole:Math.floor(raw), fraction:raw-Math.floor(raw)};
      });
      let left = data.total ? 100 - values.reduce((n,v)=>n+v.whole,0) : 0;
      const ranked = [...values].sort((a,b)=>b.fraction-a.fraction || a.i-b.i);
      for (let i=0; i<left && i<ranked.length; i++) ranked[i].whole++;
      data.options.forEach((o,i) => {
        const row = el('div','blog-poll-result');
        const line = el('div','blog-poll-result-label');
        line.append(el('span','',o.label+(o.id === choice ? ' (Your choice)' : '')),el('strong','',values[i].whole+'%'));
        const track = el('div','blog-poll-track');
        const fill = el('div','blog-poll-fill');
        fill.style.width = values[i].whole+'%';
        track.setAttribute('aria-hidden','true'); track.append(fill); row.append(line,track); results.append(row);
      });
      const refresh = el('button','blog-poll-button blog-poll-refresh','Refresh results');
      refresh.type='button';
      refresh.addEventListener('click',async()=>{
        refresh.disabled=true;
        try { renderResults(await api(url),choice); } catch { refresh.disabled=false; message.textContent='Couldn’t refresh. Please try again.'; }
      });
      content.replaceChildren(message,results,refresh);
    }
    function renderForm(data) {
      const form = el('form','blog-poll-form');
      const fields = el('fieldset');
      fields.append(el('legend','blog-poll-sr-only','Choose one option'));
      for (const o of data.options) {
        const label = el('label');
        const input = document.createElement('input');
        input.type='radio'; input.name='option'; input.value=o.id; input.required=true;
        label.append(input,el('span','',o.label)); fields.append(label);
      }
      const button = el('button','blog-poll-button','Vote');
      button.type='submit';
      const msg = el('p','blog-poll-status','');
      msg.setAttribute('role','status');
      form.append(fields,button,msg);
      form.addEventListener('submit',async(e)=>{
        e.preventDefault();
        const option = new FormData(form).get('option');
        if (!option) return;
        if (!voter) { voter=crypto.randomUUID(); save(key+':voter',voter); }
        button.disabled=true; msg.textContent='Submitting your vote…';
        try {
          const result=await api(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({option,voter})});
          if(!result.selected) throw new Error('Vote not confirmed');
          selected=result.selected; save(key+':selected',selected);
          renderResults(result,selected);
        } catch { msg.textContent='Couldn’t confirm your vote. Please try again.'; button.disabled=false; }
      });
      content.replaceChildren(form);
    }
    try {
      const data=await api(url);
      if (selected && data.options.some(o=>o.id===selected)) renderResults(data,selected);
      else renderForm(data);
    } catch {
      status.textContent='The poll is temporarily unavailable.';
      const retry=el('button','blog-poll-button','Try again');
      retry.type='button'; retry.addEventListener('click',()=>init(root)); content.append(retry);
    }
  }
  document.querySelectorAll('[data-poll-id]').forEach(init);
})();
