'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {JSDOM}=require('jsdom');
(async()=>{
  const root=path.join(__dirname,'..');
  const dom=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'),{url:'https://audit.invalid/',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window,observers=[],Observer=w.MutationObserver;
  w.MutationObserver=class extends Observer{constructor(cb){super(cb);observers.push(this)}};
  w.scrollTo=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){}});
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
  const context=dom.getInternalVMContext();
  for(const name of ['admin-emails.js','league-rating.js','stats-predictor.js','production-reference.js','app.js','composition-v2.js'])vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context);
  const audit=vm.runInContext(`(()=>{
    const reference=window.FIVES_STATS_REFERENCE;
    data={players:reference.players,matches:reference.matches};
    const snapshot=collectiveSnapshot();
    return {snapshotAt:reference.capturedAt,lastMatch:reference.lastMatch,version:LeagueStats.VERSION,method:'Rétrospectif chronologique par journée ; données corrigées actuelles ; pas de test indépendant du développement.',report:snapshot.report,observations:snapshot.observations};
  })()`,context);
  if(process.argv.includes('--write'))fs.writeFileSync(path.join(root,'docs/model-evaluation.json'),JSON.stringify(audit,null,2)+'\n');
  console.log(JSON.stringify({version:audit.version,matches:audit.report.matches,brier:audit.report.brier,withoutContext:audit.report.withoutContextBrier,old:audit.report.legacyBrier,previous:audit.report.previousBrier,frequencies:audit.report.baselineBrier,symmetric:audit.report.symmetricBrier,quality:audit.report.quality},null,2));
  await new Promise(resolve=>setImmediate(resolve));observers.forEach(observer=>observer.disconnect());w.close();
})().catch(error=>{console.error(error);process.exitCode=1;});
