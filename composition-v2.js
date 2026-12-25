'use strict';

const legacyCompositionRatings = compositionRatings;
const legacyCompositionReliability = compositionReliability;
let collectiveCache = null;
let collectiveFingerprint = '';
let collectiveBatch = null;
function productionReference() {
  const reference=window.FIVES_STATS_REFERENCE;
  return reference && cfg()?.url?.includes(reference.testProject) && activeLeagueId===reference.testLeague ? reference : null;
}
function compositionMatches() {
  const reference=productionReference();
  if(!reference)return data.matches;
  const current=new Map(data.players.map(p=>[p.id,p.name]));
  const names=new Map(reference.players.map(p=>[p.name,current.get(p.id)||p.name]));
  const rename=name=>names.get(name)||name;
  return reference.matches.map(m=>({...m,a:m.a.map(rename),b:m.b.map(rename),motm:rename(m.motm),goals:Object.fromEntries(Object.entries(m.goals).map(([n,v])=>[rename(n),v])),assists:Object.fromEntries(Object.entries(m.assists).map(([n,v])=>[rename(n),v]))}));
}
function withCompositionHistory(fn){
  const saved=data.matches;
  try{data.matches=compositionMatches();return fn();}finally{data.matches=saved;}
}
function collectiveSnapshot() {
  if(collectiveBatch) return collectiveBatch;
  const matches=compositionMatches();
  const fingerprint=today()+JSON.stringify(matches)+JSON.stringify(data.players.map(p=>[p.id,p.name]));
  if(fingerprint!==collectiveFingerprint){
    collectiveCache=LeagueStats.fit(matches,today());
    collectiveCache.report.legacyBrier=productionReference()?.audit.legacyBrier??legacyChronologicalBrier(collectiveCache.observations);
    collectiveCache.report.previousBrier=LeagueRating.fit(matches,today()).report.brier;
    collectiveCache.report.withoutContextBrier=LeagueStats.fit(matches,today(),{context:false}).report.brier;
    collectiveCache.source=productionReference();
    collectiveFingerprint=fingerprint;
  }
  return collectiveCache;
}
function legacyChronologicalBrier(observations) {
  if(!observations.length) return null;
  const savedMatches=data.matches,savedReliability=compositionReliability;
  let total=0;
  try {
    compositionReliability=legacyCompositionReliability;
    for(const row of observations) {
      const match=savedMatches.find(item=>item.id===row.id);
      data.matches=savedMatches.filter(item=>item.date<row.date);
      const ratings=legacyCompositionRatings([...match.a,...match.b]);
      const mean=team=>team.reduce((sum,name)=>sum+ratings[name],0)/team.length;
      const a=clamp(Math.round(100/(1+Math.exp(-(mean(match.a)-mean(match.b))/14))),8,92)/100;
      // L'ancien modèle n'est pas à trois issues : même fréquence de nul que la référence.
      const n=row.baseline.N;
      total+=LeagueRating.properScore({A:a*(1-n),N:n,B:(1-a)*(1-n)},row.result);
    }
  } finally {
    data.matches=savedMatches;compositionReliability=savedReliability;
  }
  return total/observations.length;
}
function collectiveForecast(A,B) { return collectiveSnapshot().model.predict(A,B); }
function recordedForecast(match) {
  const forecast=match?.forecast;
  if(!forecast || !['A','N','B'].every(key=>Number.isFinite(forecast[key])&&forecast[key]>=0&&forecast[key]<=1)) return null;
  if(Math.abs(forecast.A+forecast.N+forecast.B-1)>0.001) return null;
  return forecast;
}
function forecastBeforeMatch(A,B,date) {
  if(!A.length || !B.length) return null;
  const previous=compositionMatches().filter(match=>match.date<date);
  const model=LeagueStats.fit(previous,date).model;
  const forecast=model.predict(A,B);
  if(!forecast) return null;
  return {version:LeagueStats.VERSION,A:forecast.A,N:forecast.N,B:forecast.B,
    generatedAt:new Date().toISOString(),retrospective:date<today(),trainingMatches:model.matches};
}
function threeWayMarkup(forecast,shirts={},title='PRONOSTIC') {
  if(!forecast) return '<p class="muted">Pronostic disponible après composition des équipes.</p>';
  const p=LeagueRating.percentages(forecast);
  return '<section class="collective-forecast" style="'+predictionColorStyle(shirts)+'" aria-label="'+title+'">'+
    '<small>'+title+'</small><div class="collective-forecast-labels">'+
    '<span>Team A <b>'+shown(p.A,'%')+'</b></span><span>Nul <b>'+shown(p.N,'%')+'</b></span><span>Team B <b>'+shown(p.B,'%')+'</b></span></div>'+
    '<div class="collective-forecast-bar" aria-hidden="true"><i style="width:'+(mystery()?33:p.A)+'%;background:var(--prediction-a)"></i>'+
    '<i style="width:'+(mystery()?34:p.N)+'%;background:#7f8e98"></i>'+
    '<i style="width:'+(mystery()?33:p.B)+'%;background:var(--prediction-b)"></i></div></section>';
}
compositionRatings = function(names) {
  const model=collectiveSnapshot().model;
  return Object.fromEntries(names.map(name=>[name,model.player(name).mean]));
};
strength = name => collectiveSnapshot().model.player(name).mean;
probability = function(A,B) {
  const forecast=collectiveForecast(A,B);
  // Compatibilité du champ historique à deux équipes.
  return forecast ? Math.round(100*forecast.A/Math.max(forecast.A+forecast.B,1e-12)) : 50;
};
compositionReliability = playerStats => {
  if(!playerStats?.name) return 0;
  return collectiveSnapshot().model.player(playerStats.name).reliability;
};
function teamUncertainty(names) {
  return names.reduce((s,n)=>s+1-collectiveSnapshot().model.player(n).reliability,0)/Math.max(1,names.length);
}
function allowedComposition(candidate) {
  if(candidate.A.length!==candidate.B.length) return false;
  const keepers=team=>team.filter(name=>player(name)?.position==='gardien').length;
  const a=keepers(candidate.A),b=keepers(candidate.B);
  return a+b<2 || Math.abs(a-b)<=1;
}
const originalCandidateTeams = candidateTeams;
candidateTeams = function(names,limit=120000) {
  return originalCandidateTeams(names,limit).filter(allowedComposition);
};
balance = function(A,B) {
  const assessment=collectiveSnapshot().model.assess(A,B);
  return assessment ? 100*(Math.abs(assessment.prediction.A-assessment.prediction.B)+assessment.disagreement)
    + profilePenalty(A,B)/10 + Math.abs(teamUncertainty(A)-teamUncertainty(B)) : Infinity;
};
compositionLabel = function(teams) {
  const forecast=collectiveForecast(teams.A,teams.B);
  if(!forecast) return 'Équipes incomplètes';
  const difference=Math.abs(forecast.A-forecast.B);
  return difference<=0.10?'Équilibre proche':difference<=0.20?'Équilibre modéré':'Écart de niveau marqué';
};
fair = function(names) {
  const ratings=compositionRatings(names);
  let best;
  for(const candidate of candidateTeams(names)) {
    const score=balance(candidate.A,candidate.B,ratings);
    if(!best||score<best.score) best={...candidate,score};
  }
  return best||random(names);
};
human = function(names) {
  if(names.length<4) return random(names);
  const ratings=compositionRatings(names),best=fair(names);
  const candidates=candidateTeams(names).map(candidate=>({...candidate,score:balance(candidate.A,candidate.B,ratings)}))
    .filter(candidate=>candidate.score<=best.score+Math.max(1,best.score*0.25));
  return candidates.sort((a,b)=>humanSpice(b,ratings)-humanSpice(a,ratings)||a.score-b.score)[0]||best;
};
const randomBeforeCollective = random;
random = function(names) {
  if(names.filter(name=>player(name)?.position==='gardien').length<2) return randomBeforeCollective(names);
  const candidates=candidateTeams(shuffle(names));
  return candidates[Math.floor(Math.random()*candidates.length)]||randomBeforeCollective(names);
};
rotationTeams = function(names) {
  const ratings=compositionRatings(names),history=teammateHistory(compositionMatches());
  const candidates=candidateTeams(names).map(candidate=>({...candidate,score:balance(candidate.A,candidate.B,ratings)}));
  if(!candidates.length) return random(names);
  let eligible=candidates;
  const pairs=[];
  names.forEach((first,index)=>names.slice(index+1).forEach(second=>{
    pairs.push({first,second,date:history.get(JSON.stringify([first,second].sort()))?.date||null});
  }));
  const together=(candidate,pair)=>[candidate.A,candidate.B].some(team=>team.includes(pair.first)&&team.includes(pair.second));
  const novelty=candidate=>pairs.filter(pair=>!pair.date&&together(candidate,pair)).length;
  const maximum=eligible.reduce((value,candidate)=>Math.max(value,novelty(candidate)),0);
  eligible=eligible.filter(candidate=>novelty(candidate)===maximum);
  const oldest=pairs.filter(pair=>pair.date).sort((a,b)=>a.date.localeCompare(b.date))[0];
  if(oldest) {
    const reunited=eligible.filter(candidate=>together(candidate,oldest));
    if(reunited.length) eligible=reunited;
  }
  return eligible.sort((a,b)=>a.score-b.score)[0];
};

const showTeamsBeforeCollective = showTeams;
showTeams = function(teams) {
  showTeamsBeforeCollective(teams);
  const root=$('#builderResult');
  root.querySelector('.odds').innerHTML=threeWayMarkup(collectiveForecast(teams.A,teams.B),teams);
  root.querySelectorAll('.generated-player').forEach((row,index)=>{
    const name=[...teams.A,...teams.B][index],estimate=collectiveSnapshot().model.player(name);
    const score=row.querySelector('small');
    score.textContent=shown(Math.round(LeagueRating.displayScore(estimate.mean)),'/100');
    score.title=mystery()?'Note masquée':'Note statistique sur 100 · '+estimate.games+' matchs · '+estimate.individualGames+' feuilles de buts exploitables · '+estimate.partners+' coéquipiers';
  });
  root.insertAdjacentHTML('beforeend','<p class="muted collective-score-caption">Les nombres à côté des joueurs sont des notes indicatives sur 100. Le pronostic combine les statistiques individuelles et l’impact collectif ajusté aux coéquipiers et adversaires. L’équilibrage tient aussi compte du désaccord entre les variantes.</p>');
  const uncertain=[...teams.A,...teams.B].filter(name=>collectiveSnapshot().model.player(name).games<10);
  if(uncertain.length) root.insertAdjacentHTML('beforeend','<p class="muted">Les niveaux estimés s’affineront avec les prochains matchs</p>');
};
const drawMatchBeforeCollective = drawMatch;
drawMatch = function() {
  drawMatchBeforeCollective();
  renderModelSource();
  drawGoalAccounting();
  const panel=$('#matchCompositionPrediction');
  if(matchDraft.A.length&&matchDraft.B.length) panel.innerHTML=threeWayMarkup(collectiveForecast(matchDraft.A,matchDraft.B),{shirtA:$('#shirtA').value,shirtB:$('#shirtB').value});
};
const predictionCardBeforeCollective = predictionCard;
predictionCard = function(match,upcoming=false) {
  const forecast=recordedForecast(match);
  if(!forecast) return predictionCardBeforeCollective(match,upcoming);
  return '<div class="match-prediction-history">'+threeWayMarkup(forecast,match,forecast.retrospective?'PRONOSTIC RECONSTITUÉ':'PRONOSTIC INITIAL')+
    '<small>'+(match.result==='P'?'':predictionVerdict(match,Math.round(100*forecast.A/(forecast.A+forecast.B))))+'</small></div>';
};
const renderMatchCardBeforeCollective = renderMatchCard;
renderMatchCard = function(match) {
  const template=document.createElement('template');
  template.innerHTML=renderMatchCardBeforeCollective(match);
  const odds=template.content.querySelector('.match-odds');
  if(match.result==='P'&&odds&&match.a.length&&match.b.length) {
    const badge=odds.querySelector('.composition-mode-badge'),payment=odds.querySelector('.reservation-link');
    odds.innerHTML=threeWayMarkup(recordedForecast(match)||collectiveForecast(match.a,match.b),match,'PRONOSTIC');
    if(badge) odds.append(badge);
    if(payment) odds.append(payment);
  }
  if(match.result!=='P') {
    const status=document.createElement('small');
    status.className='match-quality-note';
    status.textContent=match.statsComplete===true&&['A','B'].every(side=>LeagueStats.teamQuality(match,side).goals)?'Statistiques individuelles validées':match.statsComplete===false?'Statistiques individuelles incomplètes':'Statistiques individuelles à vérifier';
    const details=template.content.querySelector('.match-details > div');
    details?.append(status);
    const accounts=['A','B'].map(side=>({side,...LeagueStats.goalAccounting(match,side)}));
    if(accounts.some(a=>a.ownGoals>0||a.unassigned!==0)){
      const note=document.createElement('p');note.className='match-quality-note';
      note.textContent=accounts.map(a=>'Team '+a.side+' : '+a.assigned+' '+goalWord(a.assigned)+' attribué'+(a.assigned>1?'s':'')+', '+(a.validOwnGoals?a.ownGoals:'?')+' CSC adverse'+(a.ownGoals>1?'s':'')+', '+(a.unassigned>=0?a.unassigned+' '+goalWord(a.unassigned)+' non attribué'+(a.unassigned>1?'s':''):'attribution à vérifier')).join(' · ');
      details?.append(note);
    }
  }
  return template.innerHTML;
};

// Sélection sur le niveau collectif, sans cumul de buts, victoires et assiduité.
bestFiveScore = player => collectiveSnapshot().model.player(player.name).mean/100;


function modelSourceText(){const r=productionReference();return r?'Calculs sur l’historique de production : '+r.matches.length+' matchs, jusqu’au '+new Date(r.lastMatch+'T12:00').toLocaleDateString('fr-FR')+'. Les matchs de test restent séparés.':'Calculs sur les statistiques de la ligue active.';}
function renderModelSource(){
  const intro=$('.home-best-five .best-five-intro');
  if(intro)intro.textContent='Une sélection parmi les joueurs ayant disputé au moins 5 matchs.'+(productionReference()?' Historique de production utilisé pour ce test.':'');
  for(const [id,target] of [['composerModelSource','#composer'],['matchModelSource','#matchAutoComposition']]){
    const parent=$(target);if(!parent)continue;
    let notice=$('#'+id);if(!notice){notice=document.createElement('p');notice.id=id;notice.className='model-source-notice';parent.prepend(notice);}
    notice.textContent=modelSourceText();
  }
}
function renderCollectiveModelReport() {
  const root=$('#collectiveModelReport');if(!root)return;
  if(mystery()){root.textContent='Bilan chiffré masqué en mode mystère.';return;}
  const report=collectiveSnapshot().report,quality=report.quality;
  const format=value=>value===null||value===undefined?'—':value.toFixed(3);
  const calibration=report.calibration.filter(bin=>bin.count).map(bin=>'<tr><td>'+Math.round(bin.from*100)+'–'+Math.round(bin.to*100)+' %</td><td>'+bin.count+'</td><td>'+Math.round(bin.expected*100)+' %</td><td>'+Math.round(bin.observed*100)+' %</td></tr>').join('');
  const experts=report.candidates.map(c=>'<article class="expert-card"><b>'+esc(c.id)+' · poids '+Math.round(c.weight*100)+' %</b><p>Régularisation λ = '+c.lambda+' · Brier '+format(c.brier)+'</p><dl>'+LeagueStats.FEATURES.map((name,i)=>'<div><dt>'+esc(name)+'</dt><dd>'+c.coefficients[i].toFixed(3)+'</dd></div>').join('')+'</dl></article>').join('');
  root.innerHTML='<p class="model-source-notice">'+esc(modelSourceText())+'</p><p><b>'+report.matches+' matchs évalués chronologiquement.</b> Chaque pronostic et chaque pondération utilisent seulement les journées précédentes.</p>'+
    '<div class="table-wrap"><table><thead><tr><th>Modèle</th><th>Brier · plus faible = meilleur</th></tr></thead><tbody><tr><td>Statistiques individuelles + collectives</td><td>'+format(report.brier)+'</td></tr><tr><td>Référence statistique sans contexte ajusté</td><td>'+format(report.withoutContextBrier)+'</td></tr><tr><td>Ancien modèle statistique adapté</td><td>'+format(report.legacyBrier)+'</td></tr><tr><td>Précédent modèle collectif</td><td>'+format(report.previousBrier)+'</td></tr><tr><td>Fréquences historiques A / N / B</td><td>'+format(report.baselineBrier)+'</td></tr><tr><td>Référence symétrique A / B</td><td>'+format(report.symmetricBrier)+'</td></tr></tbody></table></div>'+
    '<p>'+quality.goalTeams+' / '+quality.teams+' feuilles d’équipe exploitables pour les buts ; '+quality.assistTeams+' / '+quality.teams+' pour les passes. '+quality.ownGoals+' CSC renseignés et '+quality.unassignedGoals+' buts restant à attribuer dans cet historique. Les feuilles écartées ne valent pas zéro dans les moyennes individuelles.</p>'+
    '<p>Historique court : ce bilan rétrospectif utilise les données telles qu’elles sont enregistrées aujourd’hui. Il ne constitue pas un test indépendant sur des matchs futurs. Le gain et la calibration devront être confirmés.</p>'+
    '<details><summary>Poids réellement appris et variantes</summary><div class="expert-grid">'+experts+'</div></details>'+
    '<details><summary>Calibration de la victoire A</summary><div class="table-wrap"><table><thead><tr><th>Plage</th><th>Matchs</th><th>Annoncé</th><th>Observé</th></tr></thead><tbody>'+(calibration||'<tr><td colspan="4">Aucun match évaluable.</td></tr>')+'</tbody></table></div></details>';
}
const renderBeforeCollective = render;
render = function() {
  renderBeforeCollective();
  renderCollectiveModelReport();
  renderModelSource();
};
const openProfileBeforeCollective = openProfile;
openProfile = async function(name) {
  await openProfileBeforeCollective(name);
  const estimate=collectiveSnapshot().model.player(name);
  $('#playerDetailBody .profile-head')?.insertAdjacentHTML('afterend',
    '<p class="collective-player-estimate"><b>Note statistique '+Math.round(LeagueRating.displayScore(estimate.mean))+'/100</b> · '+estimate.games+' matchs · '+estimate.individualGames+' feuilles de buts exploitables · '+estimate.partners+' coéquipiers et '+estimate.opponents+' adversaires différents'+(productionReference()?' · historique de production':'')+'</p>');
};

// Conserver les métadonnées pendant les changements de mode et de joueurs.
const resetMatchBeforeCollective=resetMatch;
resetMatch=function(){
  resetMatchBeforeCollective();
  $('#matchStatsComplete').value='';$('#matchDurationMinutes').value='';
  $('#matchOwnGoalsA').value=$('#matchOwnGoalsB').value=0;drawGoalAccounting();
};
const editMatchBeforeCollective=editMatch;
editMatch=function(match){
  editMatchBeforeCollective(match);
  $('#matchStatsComplete').value=match.statsComplete===null||match.statsComplete===undefined?'':String(match.statsComplete);
  $('#matchDurationMinutes').value=match.durationMinutes??'';
  $('#matchOwnGoalsA').value=match.ownGoalsA??0;$('#matchOwnGoalsB').value=match.ownGoalsB??0;drawGoalAccounting();
};
const renderBestFiveBeforeCollective=renderBestFive;
renderBestFive=function(st){
  if(productionReference())st=withCompositionHistory(()=>stats());
  renderBestFiveBeforeCollective(st);
  const reference=st.filter(p=>p.m>0).map(p=>p.name);
  const namesFrom=markup=>{const el=document.createElement('template');el.innerHTML=markup;return [...el.content.querySelectorAll('[data-player]')].map(el=>el.dataset.player);};
  const label=names=>{
    if(names.length!==5||!reference.length)return 'Équipe incomplète';
    const p=LeagueRating.percentages(collectiveSnapshot().model.predictReference(names,reference));
    return 'Victoire '+shown(p.A,'%')+' · Nul '+shown(p.N,'%')+' · Référence '+shown(p.B,'%');
  };
  homeBestFiveChance=label(namesFrom(homeBestFiveMarkup));
  $('#bestFiveWinChance').textContent=label(namesFrom($('#bestFivePitch').innerHTML));
  $('#bestFiveTeamNote').textContent+=' '+modelSourceText();
};
const collectiveProfileBase=openProfile;
openProfile=async function(name){
  await collectiveProfileBase(name);
  // Retirer la probabilité individuelle heuristique, qui ne tient pas compte des équipes.
  $('#playerDetailBody [data-info-key="chance"]')?.closest('.metric')?.remove();
  const note=$('#playerDetailBody .model-note');
  if(note)note.textContent='La note sur 100 synthétise des statistiques lissées et pondérées par le modèle, pas une probabilité de victoire. L’impact collectif est ajusté aux coéquipiers et adversaires. Les feuilles individuelles incomplètes ne sont pas assimilées à des performances nulles.';
  if(mystery()){
    const estimate=$('#playerDetailBody .collective-player-estimate');
    if(estimate)estimate.textContent='Note indicative masquée en mode mystère.';
  }
};

// Réutiliser le même instantané durant une recherche combinatoire.
function collectiveBatchCall(fn,args){
  const previous=collectiveBatch;
  if(!collectiveBatch)collectiveBatch=collectiveSnapshot();
  try{return fn(...args);}finally{collectiveBatch=previous;}
}
const collectiveFair=fair,collectiveHuman=human,collectiveRandom=random,collectiveRotation=rotationTeams,collectiveBestFive=renderBestFive;
fair=(...args)=>collectiveBatchCall(collectiveFair,args);
human=(...args)=>collectiveBatchCall(collectiveHuman,args);
random=(...args)=>collectiveBatchCall(collectiveRandom,args);
rotationTeams=(...args)=>collectiveBatchCall(collectiveRotation,args);
renderBestFive=(...args)=>collectiveBatchCall(collectiveBestFive,args);

const renderTeammateHistoryBeforeStatistics=renderTeammateHistory;
renderTeammateHistory=function(){return withCompositionHistory(()=>renderTeammateHistoryBeforeStatistics());};
$('.teammate-history-filters').onchange=renderTeammateHistory;

comparisonScore=playerStats=>Math.round(LeagueRating.displayScore(collectiveSnapshot().model.player(playerStats.name).mean)*10)/10;
const renderPlayerComparisonBeforeStatistics=renderPlayerComparison;
renderPlayerComparison=function(){
  withCompositionHistory(()=>renderPlayerComparisonBeforeStatistics());
  const method=$('#playerComparison .compare-method');
  if(method)method.textContent='Le score statistique sur 100 utilise le même modèle que les compositions : résultats, écart de score relatif, parts de buts et de passes, forme récente et impact ajusté aux partenaires et adversaires. Les observations sont lissées et les variantes pondérées selon leurs erreurs passées. '+modelSourceText();
};

function drawGoalAccounting(){
  const root=$('#matchGoalAccounting');if(!root)return;
  const goals=Object.fromEntries([...matchDraft.A,...matchDraft.B].map(name=>{const raw=matchDraft.goals?.[name]??0;return [name,raw===''?null:Number(raw)];}));
  const match={a:matchDraft.A,b:matchDraft.B,goals,scoreA:Number($('#scoreA').value),scoreB:Number($('#scoreB').value),ownGoalsA:Number($('#matchOwnGoalsA').value),ownGoalsB:Number($('#matchOwnGoalsB').value)};
  root.innerHTML=['A','B'].map(side=>{
    const a=LeagueStats.goalAccounting(match,side),invalid=!a.validOwnGoals||!a.validValues||a.unassigned<0;
    return '<p class="goal-accounting-status '+(invalid||a.unassigned>0?'needs-review':'')+'"><b>Team '+side+'</b><span>'+a.assigned+' '+goalWord(a.assigned)+' attribué'+(a.assigned>1?'s':'')+' · '+(a.validOwnGoals?a.ownGoals:'?')+' CSC adverse'+(a.ownGoals>1?'s':'')+'</span><strong>'+(invalid?'Attribution à vérifier':a.unassigned>0?a.unassigned+' '+goalWord(a.unassigned)+' restant'+(a.unassigned>1?'s':'')+' à attribuer':'Tous les buts du score sont expliqués')+'</strong></p>';
  }).join('');
}
for(const selector of ['#matchOwnGoalsA','#matchOwnGoalsB','#scoreA','#scoreB','#matchContributions'])$(selector).addEventListener('input',drawGoalAccounting);
