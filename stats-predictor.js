'use strict';
(function(root){
  const VERSION='statistics-context-2';
  const FEATURES=['résultats','écart au score','buts relatifs','passes relatives','forme récente','impact collectif ajusté'];
  const CONFIGS=[
    {id:'collectif-2',prior:[1,.5,0,0,.2,0],lambda:2},
    {id:'collectif-8',prior:[1,.5,0,0,.2,0],lambda:8},
    {id:'individuel-2',prior:[0,0,.7,.4,0,0],lambda:2},
    {id:'individuel-8',prior:[0,0,.7,.4,0,0],lambda:8},
    {id:'mixte-2',prior:[1,.5,.5,.3,.2,0],lambda:2},
    {id:'mixte-8',prior:[1,.5,.5,.3,.2,0],lambda:8},
    {id:'contexte-2',prior:[0,0,.7,.4,0,.8],lambda:2},
    {id:'contexte-8',prior:[0,0,.7,.4,0,.8],lambda:8}
  ];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const sigmoid=x=>1/(1+Math.exp(-clamp(x,-30,30)));
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const dateOK=date=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date+'T00:00:00Z'));
  const complete=m=>['A','B','N'].includes(m.result)&&dateOK(m.date)&&m.a?.length>0&&m.a.length===m.b?.length&&new Set([...m.a,...m.b]).size===m.a.length+m.b.length;
  const properScore=(p,result)=>['A','N','B'].reduce((s,k)=>s+(p[k]-(result===k?1:0))**2,0);
  function validScores(m){
    return Number.isInteger(m.scoreA)&&m.scoreA>=0&&Number.isInteger(m.scoreB)&&m.scoreB>=0&&
      (m.scoreA===m.scoreB?'N':m.scoreA>m.scoreB?'A':'B')===m.result;
  }
  // Régression ridge de la marge relative sur les joueurs présents (+1/k, -1/k).
  // La pénalité fixe le centre à zéro et limite l’attribution lorsque les mêmes joueurs se répètent.
  const CONTEXT_LAMBDA=1;
  function solvePositive(matrix,rhs){
    const n=rhs.length,L=Array.from({length:n},()=>Array(n).fill(0));
    for(let i=0;i<n;i++)for(let j=0;j<=i;j++){
      let value=matrix[i][j];for(let k=0;k<j;k++)value-=L[i][k]*L[j][k];
      L[i][j]=i===j?Math.sqrt(Math.max(value,1e-12)):value/L[j][j];
    }
    const solve=b=>{const y=[],x=Array(n).fill(0);
      for(let i=0;i<n;i++){let v=b[i];for(let j=0;j<i;j++)v-=L[i][j]*y[j];y[i]=v/L[i][i];}
      for(let i=n-1;i>=0;i--){let v=y[i];for(let j=i+1;j<n;j++)v-=L[j][i]*x[j];x[i]=v/L[i][i];}return x;};
    return {value:solve(rhs),inverseDiagonal:Array.from({length:n},(_,i)=>solve(Array.from({length:n},(_,j)=>i===j?1:0))[i])};
  }
  function adjustedContext(matches,names){
    const positions=new Map(names.map((name,i)=>[name,i])),n=names.length;
    const H=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?CONTEXT_LAMBDA:0)),b=Array(n).fill(0);
    for(const m of matches){
      const x=Array(n).fill(0);for(const [team,sign] of [[m.a,1],[m.b,-1]])for(const name of team)x[positions.get(name)]=sign/team.length;
      const y=(m.scoreA-m.scoreB)/Math.max(1,m.scoreA+m.scoreB);
      for(let i=0;i<n;i++){b[i]+=x[i]*y;for(let j=0;j<n;j++)H[i][j]+=x[i]*x[j];}
    }
    const solved=solvePositive(H,b);
    return new Map(names.map((name,i)=>[name,{effect:solved.value[i],information:clamp(1-CONTEXT_LAMBDA*solved.inverseDiagonal[i],0,1)}]));
  }
  function goalAccounting(m,side){
    const names=side==='A'?m.a:m.b,score=side==='A'?m.scoreA:m.scoreB;
    const raw=side==='A'?m.ownGoalsA:m.ownGoalsB,ownGoals=raw??0;
    const values=names.map(n=>m.goals?.[n]);
    const assigned=values.reduce((sum,v)=>sum+(Number.isInteger(v)&&v>=0?v:0),0);
    const validValues=values.every(v=>Number.isInteger(v)&&v>=0);
    const validOwnGoals=Number.isInteger(ownGoals)&&ownGoals>=0&&ownGoals<=score;
    return {assigned,ownGoals,scoringGoals:score-ownGoals,unassigned:score-assigned-ownGoals,validValues,validOwnGoals};
  }
  function teamQuality(m,side){
    const names=side==='A'?m.a:m.b,account=goalAccounting(m,side);
    const valid=field=>names.every(n=>Object.hasOwn(m[field]||{},n)&&Number.isInteger(m[field][n])&&m[field][n]>=0);
    const totalAssists=names.reduce((sum,n)=>sum+(m.assists?.[n]||0),0);
    const goals=m.statsComplete!==false&&validScores(m)&&account.validValues&&account.validOwnGoals&&account.unassigned===0;
    const assists=goals&&valid('assists')&&totalAssists<=account.scoringGoals&&(totalAssists>0||m.statsComplete===true);
    return {goals,assists,score:account.scoringGoals,totalAssists,...account};
  }
  class History{
    constructor(){this.players=new Map();this.contextRows=[];this.contextCache=null;this.matches=0;this.draws=0;this.winsA=0;this.quality={teams:0,goalTeams:0,assistTeams:0,scoreMatches:0,ownGoals:0,unassignedGoals:0};}
    ensure(name){if(!this.players.has(name))this.players.set(name,{games:0,points:0,margin:0,marginGames:0,goals:0,goalGames:0,assists:0,assistGames:0,recent:[],partners:new Set(),opponents:new Set()});return this.players.get(name);}
    context(){if(!this.contextCache)this.contextCache=adjustedContext(this.contextRows,[...this.players.keys()]);return this.contextCache;}
    values(name){const p=this.ensure(name),prior=6;const success=(p.points+prior*.5)/(p.games+prior);
      const logShare=(sum,games)=>clamp(Math.log((sum+prior)/(games+prior)),-1,1);
      const recent=p.recent.slice(-5),form=(recent.reduce((a,b)=>a+b,0)+prior*.5)/(recent.length+prior);
      return [2*(success-.5),2*p.margin/(p.marginGames+prior),logShare(p.goals,p.goalGames),logShare(p.assists,p.assistGames),2*(form-success),clamp(2*(this.context().get(name)?.effect||0),-1,1)];
    }
    update(m){
      const scores=validScores(m);if(scores){this.quality.scoreMatches++;this.contextRows.push(m);}this.contextCache=null;
      for(const side of ['A','B']){
        const names=side==='A'?m.a:m.b,others=side==='A'?m.b:m.a,q=teamQuality(m,side);
        this.quality.teams++;if(q.validOwnGoals)this.quality.ownGoals+=q.ownGoals;if(Number.isInteger(q.unassigned)&&q.unassigned>0)this.quality.unassignedGoals+=q.unassigned;if(q.goals)this.quality.goalTeams++;if(q.assists)this.quality.assistTeams++;
        const success=m.result==='N'?.5:m.result===side?1:0;
        const margin=(side==='A'?m.scoreA-m.scoreB:m.scoreB-m.scoreA)/Math.max(1,m.scoreA+m.scoreB);
        for(const name of names){const p=this.ensure(name);p.games++;p.points+=success;p.recent.push(success);
          if(scores){p.margin+=margin;p.marginGames++;}
          if(q.goals&&q.score>0){p.goals+=names.length*m.goals[name]/q.score;p.goalGames++;}
          if(q.assists&&q.totalAssists>0){p.assists+=names.length*m.assists[name]/q.totalAssists;p.assistGames++;}
          names.filter(n=>n!==name&&!n.startsWith('external:')).forEach(n=>p.partners.add(n));
          others.filter(n=>!n.startsWith('external:')).forEach(n=>p.opponents.add(n));
        }
      }
      this.contextCache=null;this.matches++;if(m.result==='N')this.draws++;if(m.result==='A')this.winsA++;
    }
    difference(A,B){const mean=team=>FEATURES.map((_,i)=>team.reduce((s,n)=>s+this.values(n)[i],0)/team.length);const a=mean(A),b=mean(B);return a.map((v,i)=>v-b[i]);}
    drawRate(){return (this.draws+1)/(this.matches+10);}
  }
  function train(rows,config){
    const w=[...config.prior],mask=config.prior.map(v=>v>0);
    const decisive=rows.filter(r=>r.result!=='N');
    const bound=config.lambda+decisive.reduce((s,r)=>s+dot(r.x,r.x)/4,0);
    for(let epoch=0;epoch<160;epoch++){
      const gradient=w.map((v,i)=>config.lambda*(v-config.prior[i]));
      for(const row of decisive){const error=sigmoid(dot(w,row.x))-(row.result==='A'?1:0);for(let i=0;i<w.length;i++)gradient[i]+=error*row.x[i];}
      let change=0;for(let i=0;i<w.length;i++){const value=mask[i]?clamp(w[i]-gradient[i]/bound,0,4):0;change+=Math.abs(value-w[i]);w[i]=value;}
      if(change<1e-8)break;
    }
    return w;
  }
  function forecast(z,drawRate){
    const a=Math.exp(clamp(z/2,-15,15)),b=1/a,n=2*drawRate/(1-drawRate),total=a+b+n;
    return {A:a/total,N:n/total,B:b/total};
  }
  const ensembleWeights=losses=>{const low=Math.min(...losses);const values=losses.map(v=>Math.exp(-(v-low)));const sum=values.reduce((a,b)=>a+b,0);return values.map(v=>v/sum);};
  const combine=(predictions,weights)=>Object.fromEntries(['A','N','B'].map(k=>[k,predictions.reduce((s,p,i)=>s+weights[i]*p[k],0)]));
  class Model{
    constructor(history,coefficients,weights){this.history=history;this.coefficients=coefficients;this.weights=weights;this.matches=history.matches;this.featureCache=new Map();this.playerCache=new Map();}
    features(name){if(!this.featureCache.has(name))this.featureCache.set(name,this.history.values(name));return this.featureCache.get(name);}
    difference(A,B){const mean=team=>FEATURES.map((_,i)=>team.reduce((s,n)=>s+this.features(n)[i],0)/team.length);const a=mean(A),b=mean(B);return a.map((v,i)=>v-b[i]);}
    score(name){const x=this.features(name);return this.coefficients.reduce((s,w,i)=>s+this.weights[i]*dot(w,x),0);}
    player(name){if(this.playerCache.has(name))return this.playerCache.get(name);const p=this.history.ensure(name);const value={mean:50+20*this.score(name),games:p.games,partners:p.partners.size,opponents:p.opponents.size,individualGames:p.goalGames,assistGames:p.assistGames,reliability:p.games/(p.games+6),features:this.features(name),contextEffect:this.history.context().get(name)?.effect||0,contextInformation:this.history.context().get(name)?.information||0};this.playerCache.set(name,value);return value;}
    assess(A,B){
      const prediction=this.predict(A,B);if(!prediction)return null;
      const x=this.difference(A,B),scenarios=this.coefficients.map(w=>forecast(dot(w,x),this.history.drawRate()));
      const advantage=prediction.A-prediction.B;
      const disagreement=Math.sqrt(scenarios.reduce((sum,p,i)=>sum+this.weights[i]*((p.A-p.B)-advantage)**2,0));
      return {prediction,disagreement,scenarios,weights:this.weights};
    }
    predict(A,B){
      if(!A.length||A.length!==B.length)return null;
      if(new Set([...A,...B]).size!==A.length+B.length)throw Error('Un joueur apparaît plusieurs fois.');
      const x=this.difference(A,B);
      return combine(this.coefficients.map(w=>forecast(dot(w,x),this.history.drawRate())),this.weights);
    }
    predictReference(A,reference){
      if(!A.length||!reference.length)return null;
      const x=this.difference(A,reference);
      return combine(this.coefficients.map(w=>forecast(dot(w,x),this.history.drawRate())),this.weights);
    }
  }
  function fit(matches,asOf,options={}){
    const configs=options.context===false?CONFIGS.slice(0,6):CONFIGS;
    const ordered=matches.filter(complete).filter(m=>m.date<=asOf).sort((a,b)=>a.date.localeCompare(b.date)||String(a.id).localeCompare(String(b.id)));
    const h=new History(),rows=[],losses=configs.map(()=>0),observations=[];
    let at=0;
    while(at<ordered.length){let end=at+1;while(end<ordered.length&&ordered[end].date===ordered[at].date)end++;
      const coefficients=configs.map(c=>train(rows,c)),weights=ensembleWeights(losses),pending=[];
      for(const match of ordered.slice(at,end)){
        const x=h.difference(match.a,match.b),predictions=coefficients.map(w=>forecast(dot(w,x),h.drawRate())),prediction=combine(predictions,weights);
        const baseline={A:(h.winsA+4.5)/(h.matches+10),N:h.drawRate()};baseline.B=1-baseline.A-baseline.N;
        const symmetric=forecast(0,h.drawRate());
        observations.push({id:match.id,date:match.date,result:match.result,prediction,baseline,symmetric});pending.push({match,x,predictions});
      }
      for(const {match,x,predictions} of pending){rows.push({x,result:match.result});predictions.forEach((p,i)=>losses[i]+=properScore(p,match.result));h.update(match);}
      at=end;
    }
    const coefficients=configs.map(c=>train(rows,c)),weights=ensembleWeights(losses),model=new Model(h,coefficients,weights);
    const aggregate=key=>observations.length?observations.reduce((s,r)=>s+properScore(r[key],r.result),0)/observations.length:null;
    const bins=Array.from({length:5},(_,i)=>({from:i/5,to:(i+1)/5,count:0,expected:0,observed:0}));
    for(const r of observations){const bin=bins[Math.min(4,Math.floor(r.prediction.A*5))];bin.count++;bin.expected+=r.prediction.A;bin.observed+=r.result==='A'?1:0;}
    return {model,observations,report:{version:VERSION,matches:h.matches,brier:aggregate('prediction'),baselineBrier:aggregate('baseline'),symmetricBrier:aggregate('symmetric'),quality:h.quality,
      candidates:configs.map((c,i)=>({id:c.id,lambda:c.lambda,coefficients:coefficients[i],weight:weights[i],brier:h.matches?losses[i]/h.matches:null})),
      calibration:bins.map(bin=>({...bin,expected:bin.count?bin.expected/bin.count:null,observed:bin.count?bin.observed/bin.count:null}))}};
  }
  const api={VERSION,FEATURES,CONFIGS,History,Model,fit,properScore,complete,teamQuality,validScores,forecast,adjustedContext,CONTEXT_LAMBDA,goalAccounting};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.LeagueStats=api;
})(typeof globalThis==='object'?globalThis:this);
