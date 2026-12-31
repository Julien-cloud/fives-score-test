
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {JSDOM}=require('jsdom');
async function app(){
 const root=path.join(__dirname,'..');const dom=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'),{url:'https://test.invalid/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;const observers=[];const Observer=w.MutationObserver;w.MutationObserver=class extends Observer{constructor(cb){super(cb);observers.push(this)}};w.scrollTo=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){}});w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
 const context=dom.getInternalVMContext();const run=code=>vm.runInContext(code,context);
 for(const name of ['admin-emails.js','league-rating.js','stats-predictor.js','production-reference.js','app.js','composition-v2.js','admin-login.js'])run(fs.readFileSync(path.join(root,name),'utf8'));
 run(`admin=()=>true; data.players=Array.from({length:10},(_,i)=>({id:'id'+i,name:'p'+i,active:true,position:i<2?'gardien':i<5?'defense':i<7?'milieu':'attaque'}));data.matches=Array.from({length:6},(_,i)=>({id:'m'+i,date:'2026-01-0'+(i+1),result:i%2?'A':'B',a:['p0','p2','p4','p6','p8'],b:['p1','p3','p5','p7','p9'],scoreA:i%2?2:1,scoreB:i%2?1:2,goals:{},assists:{},motm:'p2'}));render();`);
 await new Promise(resolve=>setImmediate(resolve));
 return {w,run,close:async()=>{await new Promise(resolve=>setImmediate(resolve));observers.forEach(observer=>observer.disconnect());w.close();}};
}
test('Tous les modes ont une carte par joueur, gardiens séparés et niveau indépendant du compte',async()=>{
 const a=await app();try{
  const result=a.run(`(()=>{const names=data.players.map(p=>p.name),before=compositionRatings(names);user={email:'visitor@example.invalid'};const after=compositionRatings(names);return {before,after,teams:[fair(names),human(names),random(names),rotationTeams(names)]}})()`);
  assert.equal(JSON.stringify(result.before),JSON.stringify(result.after));
  for(const t of result.teams){assert.equal(t.A.length,5);assert.equal(t.B.length,5);assert.equal(new Set([...t.A,...t.B]).size,10);assert.notEqual(t.A.includes('p0'),t.A.includes('p1'));}
  a.run('showTeams(fair(data.players.map(p=>p.name)))');assert.equal(a.w.document.querySelectorAll('#builderResult .collective-forecast-bar i').length,3);
  for(const score of a.w.document.querySelectorAll('#builderResult .generated-player>small')) assert.match(score.textContent,/^\d{1,3}\/100$/);
  assert.match(a.w.document.querySelector('#bestFiveWinChance').textContent,/Nul/);
 }finally{await a.close();}
});
test('Édition conserve MVP et qualité ; sauvegarde indépendante du score et sans équipes',async()=>{
 const a=await app();try{
  a.run(`data.matches[0].statsComplete=true;data.matches[0].durationMinutes=60;editMatch(data.matches[0]);drawMatch();`);
  assert.equal(a.w.document.querySelector('#motm').value,'p2');assert.equal(a.w.document.querySelectorAll('#matchStatsComplete,#matchDurationMinutes').length,0);assert.doesNotMatch(a.run('renderMatchCard(data.matches[0])'),/Statistiques individuelles (à vérifier|validées|incomplètes)/);
  const n=a.run('data.matches.length');await a.run('saveMatch(false)');assert.equal(a.run('data.matches.length'),n);assert.equal(a.run('data.matches[0].statsComplete'),true);assert.equal(a.w.document.querySelector('#matchDialog').open,false);
  a.run(`resetMatch();$('#matchDate').value=today();`);await a.run('saveMatch(true)');assert.equal(a.run('data.matches.length'),n+1);assert.equal(a.run('data.matches.at(-1).result'),'P');assert.equal(a.run('data.matches.at(-1).forecast'),null);
 }finally{await a.close();}
});
test('Pronostic figé à la saisie et conservé après correction du résultat',async()=>{
 const a=await app();try{
  a.run(`resetMatch();matchDraft={A:['p0','p2','p4','p6','p8'],B:['p1','p3','p5','p7','p9'],externals:{}};$('#matchDate').value=today();drawMatch();`);
  await a.run('saveMatch(true)');const forecast=a.run('JSON.stringify(data.matches.at(-1).forecast)');assert.notEqual(forecast,'null');
  a.run(`editMatch(data.matches.at(-1));$('#scoreA').value=0;$('#scoreB').value=0;`);await a.run('saveMatch(false)');
  assert.equal(a.run('JSON.stringify(data.matches.at(-1).forecast)'),forecast);
  a.run(`editMatch(data.matches.at(-1));$('#scoreA').value=2;`);await a.run('saveMatch(false)');assert.equal(a.run('JSON.stringify(data.matches.at(-1).forecast)'),forecast);
 }finally{await a.close();}
});

test('Rotation maximise les associations inédites parmi les équipes admissibles',async()=>{
 const a=await app();try{
 const result=a.run(`(()=>{const names=data.players.map(p=>p.name);const team=rotationTeams(names),history=teammateHistory(data.matches),novelty=candidate=>[candidate.A,candidate.B].reduce((sum,side)=>sum+side.reduce((n,first,i)=>n+side.slice(i+1).filter(second=>!history.has(JSON.stringify([first,second].sort()))).length,0),0);return {actual:novelty(team),maximum:candidateTeams(names).reduce((n,c)=>Math.max(n,novelty(c)),0)}})()`);
 assert.equal(result.actual,result.maximum);assert.equal(a.w.document.querySelectorAll('.rotation-open-option').length,0);
 }finally{await a.close();}
});
test('Choisir un mode ne déplace pas la feuille ; proposer applique le mode choisi',async()=>{
 const a=await app();try{
 a.run(`resetMatch();matchDraft.sheet=data.players.map(p=>p.name);drawMatch();`);
 // La structure réelle de la feuille est manipulée par les boutons de l'interface.
 const result=a.run(`(()=>{const names=data.players.map(p=>p.name);matchDraft.sheet=[...names];const before=JSON.stringify(matchDraft.sheet);const button=document.querySelector('[data-match-mode="rotation"]');button.click();const pending=matchDraft.A.length+matchDraft.B.length;$('#suggestMatchTeams').click();return {before,after:JSON.stringify(matchDraft.sheet),pending,mode:$('#matchCompositionMode').value,assigned:matchDraft.A.length+matchDraft.B.length}})()`);
 assert.equal(result.before,result.after);assert.equal(result.pending,0);assert.equal(result.mode,'rotation');assert.equal(result.assigned,10);
 }finally{await a.close();}
});

test('Création et modification de joueur sans ancienne évaluation manuelle',async()=>{
 const a=await app();try{
 a.run(`$('#addPlayerBtn').click();$('#playerName').value='nouveau';`);await a.run(`$('#savePlayerBtn').onclick()`);assert.equal(a.run(`data.players.some(p=>p.name==='nouveau')`),true);
 await a.run(`openProfile('p0')`);assert.equal(a.w.document.querySelectorAll('#playerIndice,#detailPlayerIndice').length,0);
 a.run(`$('#detailPosition').value='defense';`);await a.run(`$('#saveProfileBtn').onclick()`);assert.equal(a.run(`player('p0').position`),'defense');
 }finally{await a.close();}
});
test('La référence PROD est isolée du stockage et désactivée sur PROD et les autres ligues',async()=>{
 const a=await app();try{
 const r=a.run(`(()=>{window.FIVES_SUPABASE_CONFIG={url:'https://lnesnmpqdaxhmawuqzfk.supabase.co'};activeLeagueId=window.FIVES_STATS_REFERENCE.testLeague;const count=data.matches.length,snapshot=collectiveSnapshot();renderModelSource();activeLeagueId='autre';const other=productionReference();activeLeagueId=window.FIVES_STATS_REFERENCE.testLeague;window.FIVES_SUPABASE_CONFIG.url='https://oponcbkvqwnfpryoxapt.supabase.co';return {learned:snapshot.report.matches,local:data.matches.length,original:count,other,prod:productionReference()};})()`);
 assert.equal(r.learned,17);assert.equal(r.local,r.original);assert.equal(r.other,null);assert.equal(r.prod,null);
 }finally{await a.close();}
});

test('Édition avec seulement buts et passes : sauvegarde, réouverture et validation',async()=>{
 const a=await app();try{
 assert.equal(a.w.document.querySelectorAll('#matchOwnGoalsA,#matchOwnGoalsB,#matchGoalAccounting').length,0);

 a.run(`editMatch(data.matches[0]);$('#scoreA').value=2;$('#scoreB').value=1;matchDraft.goals=Object.fromEntries(data.players.map(p=>[p.name,['p0','p2','p1'].includes(p.name)?1:0]));matchDraft.assists=Object.fromEntries(data.players.map(p=>[p.name,p.name==='p2'?1:0]));drawMatch();`);
 await a.run('saveMatch(false)');assert.equal(a.run('data.matches[0].scoreA'),2);assert.equal(a.run('data.matches[0].assists.p2'),1);
 a.run('editMatch(data.matches[0]);drawMatch()');assert.equal(a.w.document.querySelector('#motm').value,'p2');
 a.run(`$('#scoreA').value=3;`);await a.run('saveMatch(false)');assert.equal(a.run('data.matches[0].scoreA'),3);
 await a.run('saveMatch(false)');assert.equal(a.run('data.matches[0].scoreA'),3);assert.equal(a.run(`LeagueStats.teamQuality(data.matches[0],'A').goals`),false);
 }finally{await a.close();}
});

test('Buts et passes ne sont pas contraints par le score, même avec saisie complète',async()=>{
 const a=await app();try{
 a.run(`data.matches[0].statsComplete=true;editMatch(data.matches[0]);$('#scoreA').value=1;$('#scoreB').value=0;matchDraft.goals={p0:2};matchDraft.assists={p0:4};`);
 await a.run('saveMatch(false)');assert.equal(a.run('data.matches[0].scoreA'),1);assert.equal(a.run('data.matches[0].goals.p0'),2);assert.equal(a.run('data.matches[0].assists.p0'),4);
 a.run(`editMatch(data.matches[0]);matchDraft.goals.p0=-1;`);await a.run('saveMatch(false)');assert.equal(a.run('data.matches[0].goals.p0'),2);assert.match(a.w.document.querySelector('#toast').textContent,/entiers/);
 }finally{await a.close();}
});

test('Un CSC global par équipe est conservé sans toucher au score ni aux joueurs',async()=>{
 const a=await app();try{
 a.run('editMatch(data.matches[0]);drawMatch()');assert.equal(a.w.document.querySelectorAll('[data-own-goals-team]').length,2);
 const input=a.w.document.querySelector('[data-own-goals-team="A"]');input.value='2';input.dispatchEvent(new a.w.Event('input',{bubbles:true}));
 a.run('drawMatch()');assert.equal(a.w.document.querySelector('#matchTeamOwnGoalsA').value,'2');
 const score=a.run('data.matches[0].scoreB');await a.run('saveMatch(false)');assert.equal(a.run('data.matches[0].ownGoalsB'),2);assert.equal(a.run('data.matches[0].ownGoalsA'),0);assert.equal(a.run('data.matches[0].scoreB'),score);assert.equal(a.run('data.matches[0].goals.p0'),0);
 a.run('editMatch(data.matches[0]);drawMatch()');assert.equal(a.w.document.querySelector('#matchTeamOwnGoalsA').value,'2');assert.equal(a.w.document.querySelector('#matchTeamOwnGoalsB').value,'0');
 a.run('matchDraft.ownGoals.A=-1');await a.run('saveMatch(false)');assert.equal(a.run('data.matches[0].ownGoalsB'),2);assert.match(a.w.document.querySelector('#toast').textContent,/CSC entier/);
 a.run('resetMatch();drawMatch()');assert.equal(a.w.document.querySelector('#matchTeamOwnGoalsA').value,'0');
 }finally{await a.close();}
});

test('Connexion Safari par mot de passe : compte autorisé, erreurs et session',async()=>{
 const a=await app();try{
 a.run(`cloud=true;user=null;window.authCalls=[];db={auth:{signInWithPassword:async credentials=>{authCalls.push(credentials.email);return {data:{session:{user:{email:credentials.email}}},error:null}}}};$('#settingsBtn').click();`);
 a.w.document.querySelector('#adminPasswordEmail').value='juliencannoux@yahoo.com';a.w.document.querySelector('#adminPasswordValue').value='test-only-password';
 a.w.document.querySelector('#adminPasswordForm').dispatchEvent(new a.w.Event('submit',{bubbles:true,cancelable:true}));await new Promise(r=>setImmediate(r));
 assert.equal(a.run('user.email'),'juliencannoux@yahoo.com');assert.equal(a.w.document.querySelector('#adminPasswordValue').value,'');
 a.run(`user=null;db.auth.signInWithPassword=async()=>({error:{message:'invalid'}});$('#settingsBtn').click();`);a.w.document.querySelector('#adminPasswordEmail').value='juliencannoux@yahoo.com';a.w.document.querySelector('#adminPasswordValue').value='wrong';a.w.document.querySelector('#adminPasswordForm').dispatchEvent(new a.w.Event('submit',{cancelable:true}));await new Promise(r=>setImmediate(r));assert.equal(a.run('user'),null);assert.match(a.w.document.querySelector('#adminPasswordStatus').textContent,/Connexion impossible/);
 }finally{await a.close();}
});
test('Définition du mot de passe réservée à une session admin et confirmation requise',async()=>{
 const a=await app();try{
 a.run(`cloud=true;user={email:'juliencannoux@yahoo.com'};window.passwordUpdates=0;db={auth:{updateUser:async()=>{passwordUpdates++;return {error:null}}}};$('#settingsBtn').click();`);
 assert.equal(a.w.document.querySelector('.admin-password-drawer').open,false);a.w.document.querySelector('.admin-password-drawer').open=true;
 a.w.document.querySelector('#adminPasswordValue').value='test-only-password';a.w.document.querySelector('#adminPasswordConfirm').value='different';a.w.document.querySelector('#adminPasswordForm').dispatchEvent(new a.w.Event('submit',{cancelable:true}));await new Promise(r=>setImmediate(r));assert.equal(a.run('passwordUpdates'),0);
 a.w.document.querySelector('#adminPasswordConfirm').value='test-only-password';a.w.document.querySelector('#adminPasswordForm').dispatchEvent(new a.w.Event('submit',{cancelable:true}));await new Promise(r=>setImmediate(r));assert.equal(a.run('passwordUpdates'),1);assert.match(a.w.document.querySelector('#adminPasswordStatus').textContent,/Mot de passe enregistré/);
 a.run(`user={email:'visitor@example.invalid'};$('#settingsBtn').click();`);assert.equal(a.w.document.querySelector('#adminPasswordForm'),null);
 }finally{await a.close();}
});

test('Résumé : pluriel des passes, couleurs des maillots, invités et CSC commis par équipe',async()=>{
 const a=await app();try{
 assert.match(a.run(`matchStatLeaders({...data.matches[0],assists:{p0:2}})`),/2 passes dé\./);
 assert.match(a.run(`matchStatLeaders({...data.matches[0],assists:{p0:1}})`),/1 passe dé\./);
 const result=a.run(`(()=>{const texts=[],fills=[];const ctx={beginPath(){},roundRect(){},fill(){fills.push(this.fillStyle)},fillText(text,x,y,maxWidth){texts.push({text,color:this.fillStyle,x,y,maxWidth})}};const m={...data.matches[0],shirtA:'vert',shirtB:'violet',ownGoalsA:1,ownGoalsB:3,externalPlayers:{guest:{name:'Invité',team:'A',goals:2,assists:1,external:true}}};drawShareTeam(ctx,m,m.a,'A',50,320,475);drawShareTeam(ctx,m,m.b,'B',555,320,475);return {texts,fills,colors:predictionColors(m)};})()`);
 assert.equal(result.fills[0],result.colors.A);assert.ok(result.fills.includes(result.colors.B));
 assert.ok(result.texts.some(t=>t.text==='CSC commis · 3'&&t.x===90&&t.color===result.colors.A));assert.ok(result.texts.some(t=>t.text==='CSC commis · 1'&&t.x===595&&t.color===result.colors.B));
 assert.ok(result.texts.some(t=>t.text.includes('Invité')));assert.ok(result.texts.some(t=>t.text==='2 ⚽ · 1 🎯'&&t.color===result.colors.A));
 }finally{await a.close();}
});

test('Duo : comparaison à chacun séparément, seuils, nuls et matchs à venir',async()=>{
 const a=await app();try{
 const r=a.run(`(()=>{const players=[{name:'a'},{name:'b'}];const together=Array.from({length:5},(_,i)=>({id:'t'+i,result:'A',a:['a','b'],b:['x','y']}));const separate=players.flatMap(p=>Array.from({length:5},(_,i)=>({id:p.name+i,result:'B',a:[p.name,'x'],b:['y','z']})));const matches=[...together,...separate,{result:'P',a:['a','b'],b:['x','y']}];return {eligible:sublimeDuos(players,matches),short:sublimeDuos(players,matches.slice(1)),insufficient:sublimeDuos(players,matches.filter(m=>m.id!=='b0')),draw:sublimeDuos(players,matches.map(m=>m.id==='t0'?{...m,result:'N'}:m)),opponents:sublimeDuos(players,[...together,...Array.from({length:5},()=>({result:'A',a:['a','x'],b:['b','y']}))]),none:sublimeDuos(players,matches.map(m=>({...m,result:'N'})))};})()`);
 assert.equal(r.eligible.length,1);const duo=r.eligible[0];assert.equal(duo.games,5);assert.equal(duo.duoBonus,100);assert.equal(duo.separateRate,0);assert.equal(duo.separate[0].games,5);assert.equal(r.short.length,0);assert.equal(r.insufficient.length,0);assert.equal(r.draw[0].duoBonus,80);assert.equal(r.opponents[0].duoBonus,50);assert.equal(r.none.length,0);
 }finally{await a.close();}
});
test('Carte duo et podium : deux portraits, rangs et ex æquo comme les autres cartes',async()=>{
 const a=await app();try{
 a.run(`data.matches=[...Array.from({length:5},(_,i)=>({id:'t'+i,date:'2026-01-01',result:'A',a:['p0','p1'],b:['p2','p3']})),...['p0','p1'].flatMap(n=>Array.from({length:5},(_,i)=>({id:n+i,date:'2026-01-02',result:'B',a:[n,'p4'],b:['p2','p3']})))];render();`);
 assert.equal(a.w.document.querySelector('[data-ranking="hatTricks"]'),null);const card=a.w.document.querySelector('[data-ranking="duoBonus"]');assert.ok(card);assert.equal(card.querySelectorAll('.duo-avatar').length,2);card.click();assert.equal(a.w.document.querySelector('#rankingDialogTitle').textContent,'Le duo qui se sublime');assert.match(a.w.document.querySelector('#rankingDialogExplanation').textContent,/Minimum de 5 matchs/);assert.equal(a.w.document.querySelector('#rankingPodium .duo-avatars').children.length,2);
 const html=a.run(`(()=>{const d=sublimeDuos()[0];return renderRankedCards([d,{...d,name:'autre duo'},{...d,name:'deuxième',duoBonus:50},{...d,name:'troisième',duoBonus:25},{...d,name:'quatrième',duoBonus:10}],d=>d.duoBonus,duoDescription,3);})()`);
 const box=a.w.document.createElement('div');box.innerHTML=html;assert.equal(box.querySelectorAll('.rank-1').length,2);assert.equal(box.querySelectorAll('.rank-2').length,1);assert.equal(box.querySelectorAll('.rank-3').length,1);assert.equal(box.querySelectorAll('.podium-row').length,4);assert.match(box.textContent,/ex æquo/);
 const counts=a.run('recordCardsTable()');assert.ok(counts.some(p=>p.name==='p0'));assert.ok(counts.some(p=>p.name==='p1'));
 }finally{await a.close();}
});

test('Classement MVP : compteur, tri numérique, valeurs seules colorées et étoiles des ex æquo',async()=>{
 const a=await app();try{
 a.run(`data.matches[0].motm='p3';render();`);
 assert.equal(a.w.document.querySelectorAll('.ranking-mvp-header').length,1);assert.equal(a.w.document.querySelectorAll('#rankingBody tr')[0].children.length,13);
 const red=a.w.document.querySelector('#rankingBody .mvp-leader'),yellow=a.w.document.querySelector('#rankingBody .mvp-awarded');assert.match(red.closest('tr').textContent,/p2/);assert.match(yellow.closest('tr').textContent,/p3/);
 const select=a.w.document.querySelector('#rankingSort');assert.equal(select.querySelector('option[value="mvp"]').textContent,'MVP');select.value='mvp';select.dispatchEvent(new a.w.Event('change'));
 assert.match(a.w.document.querySelector('#rankingBody tr:first-child .namecell').textContent,/p2/);assert.equal(a.w.document.querySelector('#rankingBody tr:first-child .mvp-count b').textContent,'5');assert.equal(a.w.document.querySelector('.ranking-mvp-header').getAttribute('aria-sort'),'descending');assert.equal(a.w.document.querySelectorAll('#rankingBody td.ranking-mvp').length,0);assert.equal(a.w.document.querySelectorAll('#rankingBody .ranking-mvp').length,10);
 a.run(`data.matches.forEach((m,i)=>m.motm=i<3?'p2':'p3');render();`);assert.equal(a.w.document.querySelectorAll('#rankingBody .mvp-leader').length,2);assert.equal(a.w.document.querySelectorAll('#rankingBody .mvp-awarded').length,0);
 select.value='diff';select.dispatchEvent(new a.w.Event('change'));assert.equal(a.w.document.querySelector('.ranking-mvp-header').hasAttribute('aria-sort'),false);assert.equal(a.w.document.querySelectorAll('#rankingBody .ranking-mvp').length,0);
 a.run(`data.matches.forEach(m=>m.motm='');render();`);assert.equal(a.w.document.querySelectorAll('#rankingBody .ranking-mvp-star').length,0);
 }finally{await a.close();}
});

test('Classement des records : clic joueur, cartes exactes, ex æquo et retour au classement',async()=>{
 const a=await app();try{
 a.run('openRecordCardsRanking()');const ranking=a.run('recordCardsTable()');assert.ok(ranking.length>0);
 const owner=ranking[0];const button=[...a.w.document.querySelectorAll('[data-record-player]')].find(el=>el.dataset.recordPlayer===owner.name);assert.equal(button.tagName,'BUTTON');button.click();
 const cards=[...a.w.document.querySelectorAll('#rankingPodium [data-open-record]')];assert.equal(cards.length,owner.recordCards);assert.deepEqual(cards.map(el=>el.dataset.openRecord).sort(),Array.from(owner.firstPlaceKeys).sort());assert.match(a.w.document.querySelector('#rankingDialogTitle').textContent,new RegExp(owner.name));
 assert.ok(cards.every(card=>card.querySelector('.trophy-leader').textContent.includes(owner.name)));const key=cards[0].dataset.openRecord;cards[0].click();assert.equal(a.w.document.querySelectorAll('#rankingPodium [data-record-player]').length,0);assert.ok(a.w.document.querySelector('#rankingPodium .podium-row'));
 a.run(`openPlayerRecordCards(${JSON.stringify(owner.name)})`);a.w.document.querySelector('[data-back-record-ranking]').click();assert.equal(a.w.document.querySelector('#rankingDialogTitle').textContent,'Classement des records');assert.equal(a.w.document.querySelectorAll('[data-record-player]').length,ranking.length);
 // Tous les joueurs comptabilisés retrouvent exactement leurs catégories, même premières places partagées.
 for(const row of ranking){a.run(`openPlayerRecordCards(${JSON.stringify(row.name)})`);assert.equal(a.w.document.querySelectorAll('[data-open-record]').length,row.recordCards);assert.equal(new Set(row.firstPlaceKeys).size,row.recordCards);}
 }finally{await a.close();}
});
test('Cartes de record du duo : chaque membre voit le duo gagnant avec ses deux portraits',async()=>{
 const a=await app();try{
 a.run(`data.matches=[...Array.from({length:5},(_,i)=>({id:'t'+i,date:'2026-01-01',result:'A',a:['p0','p1'],b:['p2','p3']})),...['p0','p1'].flatMap(n=>Array.from({length:5},(_,i)=>({id:n+i,date:'2026-01-02',result:'B',a:[n,'p4'],b:['p2','p3']})))];render();openRecordCardsRanking();`);
 for(const name of ['p0','p1']){a.run(`openPlayerRecordCards('${name}')`);const card=a.w.document.querySelector('[data-open-record="duoBonus"]');assert.ok(card);assert.equal(card.querySelectorAll('.duo-avatar').length,2);assert.match(card.querySelector('h3').textContent,/p0/);assert.match(card.querySelector('h3').textContent,/p1/);}
 }finally{await a.close();}
});
