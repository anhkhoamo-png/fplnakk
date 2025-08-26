
const root=document.documentElement;
const themeToggle=document.getElementById('themeToggle');
const storedTheme=localStorage.getItem('theme');
if(storedTheme==='light') root.classList.add('light');
themeToggle?.addEventListener('click',()=>{
  root.classList.toggle('light');
  localStorage.setItem('theme',root.classList.contains('light')?'light':'dark');
});
document.getElementById('year').textContent=new Date().getFullYear();

// Proxy wrapper (Netlify Function)
async function jget(url){
  const proxyUrl = "/.netlify/functions/fpl-proxy?url=" + encodeURIComponent(url);
  const r = await fetch(proxyUrl);
  return r.json();
}

async function loadTeam(entryId){
  const bootstrap=await jget('https://fantasy.premierleague.com/api/bootstrap-static/');
  const gw=bootstrap.events.find(e=>e.is_current)||bootstrap.events.find(e=>!e.finished);
  document.getElementById('gwNum').textContent=gw.id;
  const elements=Object.fromEntries(bootstrap.elements.map(e=>[e.id,e]));
  const teams=Object.fromEntries(bootstrap.teams.map(t=>[t.id,t]));
  const picks=await jget(`https://fantasy.premierleague.com/api/entry/${entryId}/event/${gw.id}/picks/`);
  const live=await jget(`https://fantasy.premierleague.com/api/event/${gw.id}/live/`);
  const liveMap=Object.fromEntries(live.elements.map(e=>[e.id,e.stats]));

  function makeCard(p){
    const el=elements[p.element];
    const team=teams[el.team];
    const pts=(liveMap[p.element]?.total_points||0)*p.multiplier;
    const cap=p.is_captain?'C':p.is_vice_captain?'VC':'';
    const shirtUrl=`https://fantasy.premierleague.com/dist/img/shirts/standard/shirt_${team.code}-66.png`;
    return `<div class="player">
      <img src="${shirtUrl}" alt="${team.short_name} kit"/>
      ${cap?`<div class="badge">${cap}</div>`:''}
      <div class="name">${el.web_name}</div>
      <div class="pts">${pts} pts</div>
    </div>`;
  }

  const posMap={1:'pos-gk',2:'pos-def',3:'pos-mid',4:'pos-fwd'};
  document.querySelectorAll('.row-pos').forEach(e=>e.innerHTML='');
  document.getElementById('bench').innerHTML='';
  picks.picks.forEach(p=>{
    if(p.position<=11){
      const el=elements[p.element];
      const row=document.getElementById(posMap[el.element_type]);
      row.insertAdjacentHTML('beforeend',makeCard(p));
    } else {
      document.getElementById('bench').insertAdjacentHTML('beforeend',makeCard(p));
    }
  });

  // Live points table
  let rows='<table class="table"><thead><tr><th>Player</th><th>Pts</th></tr></thead><tbody>';
  picks.picks.forEach(p=>{
    const el=elements[p.element];
    const pts=(liveMap[p.element]?.total_points||0)*p.multiplier;
    rows+=`<tr><td>${el.web_name}${p.is_captain?' (C)':p.is_vice_captain?' (VC)':''}</td><td>${pts}</td></tr>`;
  });
  rows+='</tbody></table>';
  document.getElementById('livePoints').innerHTML=rows;
}

// Auto-load your team
loadTeam(DEFAULT_ENTRY_ID);
