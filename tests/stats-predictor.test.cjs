
const test=require('node:test'),assert=require('node:assert/strict'),R=require('../stats-predictor');
const match=(date='2026-01-01',result='A',id=date)=>({id,date,result,a:['a','b'],b:['c','d'],scoreA:result==='B'?2:4,scoreB:result==='B'?4:result==='N'?4:2,goals:result==='B'?{a:1,b:1,c:3,d:1}:{a:3,b:1,c:1,d:1},assists:{a:1,b:0,c:1,d:0}});
test('Prédiction symétrique, trois issues et paramètres bornés',()=>{
 const history=Array.from({length:12},(_,i)=>match('2026-01-'+String(i+1).padStart(2,'0'),i%3?'B':'A'));
 const r=R.fit(history,'2026-02-01'),p=r.model.predict(['a','b'],['c','d']),q=r.model.predict(['c','d'],['a','b']);
 assert.ok(Math.abs(p.A-q.B)<1e-12);assert.ok(Math.abs(p.N-q.N)<1e-12);assert.ok(Math.abs(p.A+p.N+p.B-1)<1e-12);
 assert.ok(Math.abs(r.report.candidates.reduce((s,c)=>s+c.weight,0)-1)<1e-12);
 assert.ok(r.report.candidates.every(c=>c.coefficients.every(v=>Number.isFinite(v)&&v>=0&&v<=4)));
 assert.throws(()=>r.model.predict(['a'],['a']));assert.equal(r.model.predict(['a'],['b','c']),null);
});
test('Aucun résultat futur ne modifie les prédictions historiques ou les poids avant une journée',()=>{
 const first=match(),second=match('2026-01-02','B'),future=match('2026-01-03','A');
 const a=R.fit([first,second],'2026-02-01'),b=R.fit([first,second,future],'2026-02-01');
 assert.deepEqual(a.observations,b.observations.slice(0,2));
 assert.deepEqual(a.report.candidates,R.fit([first,second,future],'2026-01-02').report.candidates);
 const same=R.fit([first,{...match('2026-01-01','B','2')}],'2026-02-01');
 assert.deepEqual(same.observations[0].prediction,same.observations[1].prediction);
});
test('Buts manquants exclus sans pénaliser artificiellement le joueur ni perdre le résultat',()=>{
 const m=match();delete m.goals.b;const h=new R.History();h.update(m);
 assert.equal(h.ensure('a').goalGames,0);assert.equal(h.ensure('b').goalGames,0);assert.equal(h.ensure('a').games,1);assert.equal(h.values('a')[2],0);
 const incomplete={...match(),statsComplete:false};assert.equal(R.teamQuality(incomplete,'A').goals,false);
 const invalid={...match(),scoreA:1};assert.equal(R.validScores(invalid),false);
 assert.equal(R.teamQuality({...match(),assists:{a:0,b:0,c:0,d:0}},'A').assists,false);
});
test('Le volume des scores ne donne pas un bonus aux contributions relatives',()=>{
 const m=match(),twice={...m,scoreA:m.scoreA*2,scoreB:m.scoreB*2,goals:Object.fromEntries(Object.entries(m.goals).map(([k,v])=>[k,v*2])),assists:Object.fromEntries(Object.entries(m.assists).map(([k,v])=>[k,v*2]))};
 const a=new R.History(),b=new R.History();a.update(m);b.update(twice);for(const n of m.a.concat(m.b))assert.deepEqual(a.values(n),b.values(n));
});
test('Un nouvel invité est neutre et ne reprend pas les performances d’un autre invité',()=>{
 const m=match();m.a[0]='external:1';m.goals['external:1']=m.goals.a;delete m.goals.a;m.assists['external:1']=m.assists.a;delete m.assists.a;
 const r=R.fit([m],'2026-02-01');assert.equal(r.model.player('external:2').mean,50);assert.equal(r.model.player('external:2').games,0);assert.ok(r.model.player('external:1').games>0);
});

test('Les CSC expliquent le score sans créditer les buteurs et sans inventer les buts manquants',()=>{
 const m={...match(),ownGoalsA:1,goals:{a:2,b:1,c:1,d:1}};
 const q=R.teamQuality(m,'A');assert.equal(q.goals,true);assert.equal(q.score,3);assert.equal(q.unassigned,0);
 const unknown={...m,ownGoalsA:0};assert.equal(R.teamQuality(unknown,'A').goals,false);assert.equal(R.goalAccounting(unknown,'A').unassigned,1);
 assert.equal(R.teamQuality({...m,ownGoalsA:8},'A').goals,false);
 assert.equal(R.teamQuality({...m,assists:{a:3,b:1,c:0,d:0}},'A').assists,false);
});
test('Le contexte régularisé conserve l’ambiguïté des joueurs toujours alignés ensemble',()=>{
 const h=new R.History();for(let i=0;i<20;i++)h.update(match());
 const c=h.context();assert.ok(c.get('a').effect>0);assert.ok(Math.abs(c.get('a').effect-c.get('b').effect)<1e-10);
 assert.ok(c.get('a').information<.3);assert.ok(c.get('c').effect<0);
 const swapped=Array.from({length:20},()=>({...match(),a:['c','d'],b:['a','b'],scoreA:2,scoreB:4,result:'B'}));
 const other=R.adjustedContext(swapped,['a','b','c','d']);assert.ok(Math.abs(other.get('a').effect-c.get('a').effect)<1e-10);
});
test('La moyenne équilibrée ne masque plus le désaccord entre variantes',()=>{
 const h=new R.History();h.values=n=>n==='a'?[1,-1,0,0,0,0]:[0,0,0,0,0,0];
 const m=new R.Model(h,[[1,0,0,0,0,0],[0,1,0,0,0,0]],[.5,.5]);const a=m.assess(['a'],['b']);
 assert.ok(Math.abs(a.prediction.A-a.prediction.B)<1e-10);assert.ok(a.disagreement>.3);
 const flipped=m.assess(['b'],['a']);assert.ok(Math.abs(flipped.disagreement-a.disagreement)<1e-10);
});
