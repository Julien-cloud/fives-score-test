
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../league-rating');
const match=(date,result='A',a=['a','b'],b=['c','d'],id=date)=>({id,date,result,a,b});
test('Symétrie, nul et arrondi totalisant 100',()=>{
 const m=new R.Model(),p=m.predict(['a','b'],['c','d']);
 assert.ok(p.N>0&&p.N<1);assert.ok(Math.abs(p.A-p.B)<1e-8);
 assert.equal(Object.values(R.percentages(p)).reduce((a,b)=>a+b),100);
 m.update(match('2026-01-01'));const q=m.predict(['a','b'],['c','d']),r=m.predict(['c','d'],['a','b']);
 assert.ok(q.A>q.B);assert.ok(Math.abs(q.A-r.B)<1e-8);
 assert.throws(()=>m.predict(['a'],['a']));
});
test('Les coéquipiers répétés restent difficiles à distinguer',()=>{
 const m=new R.Model({dailyVariance:0});
 for(let i=0;i<80;i++)m.update(match('2026-01-01',i%2?'A':'B'));
 assert.ok(m.player('a').sigma>8);assert.ok(m.covariance[0][1]<0);
 const before=m.player('a');m.advance('2026-01-01');m.advance('2026-02-01');
 assert.equal(m.player('a').mean,before.mean);
 const drift=new R.Model();drift.update(match('2026-01-01'));drift.advance('2026-01-01');const sigma=drift.player('a').sigma;drift.advance('2026-03-01');assert.ok(drift.player('a').sigma>sigma);
});
test('Covariance symétrique positive et probabilités stables sur 300 résultats',()=>{
 const m=new R.Model();const names=Array.from({length:10},(_,i)=>'p'+i);
 for(let i=0;i<300;i++){
  const ordered=names.slice(i%10).concat(names.slice(0,i%10));m.update(match('2026-01-01',['A','B','N'][i%3],ordered.slice(0,5),ordered.slice(5)));
  const p=m.predict(ordered.slice(0,5),ordered.slice(5));assert.ok(Object.values(p).every(Number.isFinite));assert.ok(Math.abs(p.A+p.N+p.B-1)<1e-10);
 }
 for(let i=0;i<10;i++)for(let j=0;j<10;j++)assert.ok(Math.abs(m.covariance[i][j]-m.covariance[j][i])<1e-8);
 for(let k=0;k<50;k++){const x=names.map((_,i)=>Math.sin(k+i));let variance=0;x.forEach((v,i)=>x.forEach((u,j)=>variance+=v*u*m.covariance[i][j]));assert.ok(variance>=-1e-7);}
});
test('Évaluation sans résultats futurs ni fuite entre matchs du même jour',()=>{
 const first=match('2026-01-01','A',undefined,undefined,'1');const second=match('2026-01-01','B',undefined,undefined,'2');
 const result=R.fit([first,second,match('2026-02-01')],'2026-01-10');assert.equal(result.report.matches,2);assert.equal(result.report.tuned,false);
 assert.deepEqual(result.observations[0].prediction,result.observations[1].prediction);
 assert.deepEqual(result.observations[0].prediction,R.fit([first],'2026-01-10').observations[0].prediction);
 assert.equal(R.fit([match('2026-01-01','P'),match('2026-01-02','A',['a'],['b','c'])],'2026-02-01').report.matches,0);
});
test('Débutants et invités distincts : a priori neutre ; référence partagée valide',()=>{
 const m=new R.Model();m.update(match('2026-01-01','A',['a','external:1'],['b','c']));
 assert.equal(m.player('external:2').mean,50);assert.equal(m.player('nouveau').sigma,12);
 const p=m.predictReference(['a','b'],['a','b','c','d']);assert.ok(Math.abs(p.A+p.N+p.B-1)<1e-8);
});

test('La note sur 100 a une échelle fixe, monotone et indépendante du modèle',()=>{
 assert.equal(R.displayScore(50),50);
 assert.equal(Math.round(R.displayScore(40)),38);assert.equal(Math.round(R.displayScore(60)),62);
 const m=new R.Model();const before=m.predict(['a','b'],['c','d']);
 for(let mean=-200;mean<300;mean++){assert.ok(R.displayScore(mean)>=0&&R.displayScore(mean)<=100);assert.ok(R.displayScore(mean+1)>R.displayScore(mean));}
 assert.deepEqual(m.predict(['a','b'],['c','d']),before);
 const n=R.displayScore(60);m.player('nouveau');assert.equal(R.displayScore(60),n);
});
