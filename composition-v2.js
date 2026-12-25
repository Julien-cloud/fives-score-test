'use strict';

const legacyCompositionRatings = compositionRatings;
const legacyCompositionReliability = compositionReliability;
let collectiveCache = null;
let collectiveFingerprint = '';
let collectiveBatch = null;
function collectiveSnapshot() {
  if(collectiveBatch) return collectiveBatch;
  const fingerprint = today() + JSON.stringify(data.matches.map(match => [match.id,match.date,match.result,match.a,match.b,match.goals,match.assists,match.motm,match.scoreA,match.scoreB]));
  if(fingerprint !== collectiveFingerprint) {
    collectiveCache = LeagueRating.fit(data.matches,today());
    collectiveCache.report.legacyBrier = legacyChronologicalBrier(collectiveCache.observations);
    collectiveFingerprint = fingerprint;
  }
  return collectiveCache;
}
function legacyChronologicalBrier(observations) {
  if(!observations.length) return null;
  const savedMatches=data.matches,savedIndices=privatePlayerIndices,savedReliability=compositionReliability;
  let total=0;
  try {
    privatePlayerIndices=new Map();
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
    data.matches=savedMatches;privatePlayerIndices=savedIndices;compositionReliability=savedReliability;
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
  const previous=data.matches.filter(match=>match.date<date);
  const model=LeagueRating.fit(previous,date).model;
  const forecast=model.predict(A,B);
  if(!forecast) return null;
  return {version:LeagueRating.VERSION,A:forecast.A,N:forecast.N,B:forecast.B,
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
  return clamp(1-collectiveSnapshot().model.player(playerStats.name).sigma/LeagueRating.DEFAULTS.sigma,0,1);
};
function teamUncertainty(names) {
  const model=collectiveSnapshot().model,indices=names.map(name=>model.ensure(name));
  return Math.sqrt(Math.max(0,indices.reduce((total,i)=>total+indices.reduce((sum,j)=>sum+model.covariance[i][j],0),0)));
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
balance = function(A,B,ratings=compositionRatings([...A,...B])) {
  const mean=team=>team.reduce((sum,name)=>sum+ratings[name],0)/Math.max(team.length,1);
  return Math.abs(mean(A)-mean(B)) + profilePenalty(A,B)/10
    + Math.abs(teamUncertainty(A)-teamUncertainty(B))/Math.max(A.length,1)/4
    + Math.abs(A.length-B.length)*100;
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
  const ratings=compositionRatings(names),history=teammateHistory(data.matches);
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
    const low=Math.round(LeagueRating.displayScore(estimate.mean-2*estimate.sigma));
    const high=Math.round(LeagueRating.displayScore(estimate.mean+2*estimate.sigma));
    score.textContent=shown(Math.round(LeagueRating.displayScore(estimate.mean)),'/100');
    score.title=mystery()?'Note masquée':'Note indicative sur 100 · intervalle approximatif '+low+'–'+high+'/100 · '+estimate.games+' matchs · '+estimate.partners+' coéquipiers';
  });
  root.insertAdjacentHTML('beforeend','<p class="muted collective-score-caption">Les nombres à côté des joueurs sont des notes indicatives sur 100. Le pronostic dépend des équipes complètes et de l’incertitude.</p>');
  const uncertain=[...teams.A,...teams.B].filter(name=>collectiveSnapshot().model.player(name).sigma>8);
  if(uncertain.length) root.insertAdjacentHTML('beforeend','<p class="muted">'+uncertain.length+' joueur'+(uncertain.length>1?'s':'')+' au niveau encore incertain dans cette composition.</p>');
};
const drawMatchBeforeCollective = drawMatch;
drawMatch = function() {
  drawMatchBeforeCollective();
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
    status.textContent=match.statsComplete===true?'Statistiques individuelles validées':match.statsComplete===false?'Statistiques individuelles incomplètes':'Statistiques individuelles à vérifier';
    template.content.querySelector('.match-details > div')?.append(status);
  }
  return template.innerHTML;
};

// Sélection sur le niveau collectif, sans cumul de buts, victoires et assiduité.
bestFiveScore = player => collectiveSnapshot().model.player(player.name).mean/100;

function renderCollectiveModelReport() {
  const root=$('#collectiveModelReport');
  if(!root) return;
  if(mystery()){root.textContent='Bilan chiffré masqué en mode mystère.';return;}
  const report=collectiveSnapshot().report;
  const format=value=>value===null?'—':value.toFixed(3);
  const unknown=data.matches.filter(match=>match.result!=='P'&&match.statsComplete!==true).length;
  const calibration=report.calibration.filter(bin=>bin.count).map(bin=>'<tr><td>'+Math.round(bin.from*100)+'–'+Math.round(bin.to*100)+' %</td><td>'+bin.count+'</td><td>'+Math.round(bin.expected*100)+' %</td><td>'+Math.round(bin.observed*100)+' %</td></tr>').join('');
  root.innerHTML='<p><b>'+report.matches+' matchs évalués chronologiquement.</b> Chaque pronostic utilise uniquement les journées précédentes. Les rencontres sans deux effectifs égaux et identifiés sont exclues.</p>'+
    '<div class="table-wrap"><table><thead><tr><th>Mesure</th><th>Nouveau modèle</th><th>Ancien modèle adapté</th><th>Fréquences historiques</th></tr></thead><tbody><tr><td>Erreur de Brier A/N/B · plus faible = meilleur</td><td>'+format(report.brier)+'</td><td>'+format(report.legacyBrier)+'</td><td>'+format(report.baselineBrier)+'</td></tr></tbody></table></div>'+
    '<p>'+(report.matches<40?'Historique limité · paramètres prudents prédéfinis, pas de réglage automatique.':'La variante utilisée est choisie avec les erreurs des journées déjà observées.')+' '+unknown+' matchs ont des statistiques individuelles non validées.</p>'+
    '<details><summary>Calibration de la victoire A</summary><div class="table-wrap"><table><thead><tr><th>Plage annoncée</th><th>Matchs</th><th>Moyenne annoncée</th><th>Victoires observées</th></tr></thead><tbody>'+ (calibration||'<tr><td colspan="4">Aucun match évaluable.</td></tr>')+'</tbody></table></div></details>';
}
const renderBeforeCollective = render;
render = function() {
  renderBeforeCollective();
  renderCollectiveModelReport();
};
const openProfileBeforeCollective = openProfile;
openProfile = async function(name) {
  await openProfileBeforeCollective(name);
  const estimate=collectiveSnapshot().model.player(name);
  $('#playerDetailBody .profile-head')?.insertAdjacentHTML('afterend',
    '<p class="collective-player-estimate"><b>Note indicative '+Math.round(LeagueRating.displayScore(estimate.mean))+'/100</b> · intervalle approximatif '+Math.round(LeagueRating.displayScore(estimate.mean-2*estimate.sigma))+'–'+Math.round(LeagueRating.displayScore(estimate.mean+2*estimate.sigma))+'/100 · '+estimate.games+' matchs · '+estimate.partners+' coéquipiers et '+estimate.opponents+' adversaires différents</p>');
};

// Conserver les métadonnées pendant les changements de mode et de joueurs.
const resetMatchBeforeCollective=resetMatch;
resetMatch=function(){
  resetMatchBeforeCollective();
  $('#matchStatsComplete').value='';$('#matchDurationMinutes').value='';
};
const editMatchBeforeCollective=editMatch;
editMatch=function(match){
  editMatchBeforeCollective(match);
  $('#matchStatsComplete').value=match.statsComplete===null||match.statsComplete===undefined?'':String(match.statsComplete);
  $('#matchDurationMinutes').value=match.durationMinutes??'';
};
const renderBestFiveBeforeCollective=renderBestFive;
renderBestFive=function(st){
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
};
const collectiveProfileBase=openProfile;
openProfile=async function(name){
  await collectiveProfileBase(name);
  // Retirer la probabilité individuelle heuristique, qui ne tient pas compte des équipes.
  $('#playerDetailBody [data-info-key="chance"]')?.closest('.metric')?.remove();
  const note=$('#playerDetailBody .model-note');
  if(note)note.textContent='La note sur 100 est une conversion fixe du niveau interne, pas une probabilité de victoire. L’intervalle affiché transforme les bornes du niveau interne ±2 écarts-types ; il exprime une incertitude approximative du modèle.';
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
