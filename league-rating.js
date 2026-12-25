'use strict';

(function(root) {
  const VERSION = 'collective-probit-1';
  const DEFAULTS = Object.freeze({mean:50, sigma:12, beta:8, dailyVariance:0.08, drawPrior:0.10, priorMatches:10});
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const day = value => Date.parse(String(value).slice(0,10) + 'T00:00:00Z') / 86400000;
  const density = x => Math.exp(-x*x/2) / Math.sqrt(2*Math.PI);
  function cdf(x) {
    const sign = x < 0 ? -1 : 1;
    const z = Math.abs(x) / Math.sqrt(2);
    const t = 1 / (1 + 0.3275911*z);
    const erf = 1 - (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - 0.284496736)*t + 0.254829592)*t*Math.exp(-z*z);
    return clamp((1 + sign*erf)/2, 0, 1);
  }
  function quantile(p) {
    let low=-8, high=8;
    for (let i=0;i<60;i++) {
      const middle=(low+high)/2;
      if(cdf(middle)<p) low=middle;
      else high=middle;
    }
    return (low+high)/2;
  }
  // Échelle fixe de présentation ; jamais utilisée pour les compositions.
  const displayScore = mean => 100 / (1 + Math.exp(-(mean - 50) / 20));
  function percentages(forecast) {
    const entries = ['A','N','B'].map(key => ({key,value:100*forecast[key]}));
    const result = Object.fromEntries(entries.map(({key,value})=>[key,Math.floor(value)]));
    const remainder=100-Object.values(result).reduce((a,b)=>a+b,0);
    entries.sort((a,b)=>(b.value-Math.floor(b.value))-(a.value-Math.floor(a.value)));
    for(let i=0;i<remainder;i++) result[entries[i].key]++;
    return result;
  }
  class Model {
    constructor(options={}) {
      this.options={...DEFAULTS,...options};
      this.names=[];
      this.index=new Map();
      this.means=[];
      this.covariance=[];
      this.games=new Map();
      this.partners=new Map();
      this.opponents=new Map();
      this.lastPlayed=new Map();
      this.time=null;
      this.matches=0;
      this.draws=0;
    }
    advance(date) {
      const target=day(date);
      if(!Number.isFinite(target)) return;
      if(this.time!==null && target>this.time) {
        const increase=(target-this.time)*this.options.dailyVariance;
        for(let i=0;i<this.names.length;i++) this.covariance[i][i]+=increase;
      }
      this.time=Math.max(this.time??target,target);
    }
    ensure(name) {
      if(this.index.has(name)) return this.index.get(name);
      const index=this.names.length;
      this.index.set(name,index);
      this.names.push(name);
      this.means.push(this.options.mean);
      this.covariance.forEach(row=>row.push(0));
      this.covariance.push(Array(index+1).fill(0));
      this.covariance[index][index]=this.options.sigma**2;
      return index;
    }
    distribution(A,B,reference=false) {
      if(!A.length || !B.length) return null;
      const seen=new Set();
      const participants=[];
      for(const [team,sign] of [[A,1],[B,-1]]) {
        for(const name of team) {
          if(seen.has(name)&&!reference) throw new Error('Un joueur apparaît plusieurs fois dans les équipes.');
          seen.add(name);
          participants.push({name,index:this.ensure(name),sign:reference&&sign===-1?-A.length/B.length:sign});
        }
      }
      const mean=participants.reduce((sum,p)=>sum+p.sign*this.means[p.index],0);
      const covarianceTimesX=this.names.map((_,i)=>participants.reduce((sum,p)=>sum+this.covariance[i][p.index]*p.sign,0));
      const skillVariance=Math.max(0,participants.reduce((sum,p)=>sum+p.sign*covarianceTimesX[p.index],0));
      const noiseVariance=(reference?2*A.length:participants.length)*this.options.beta**2;
      const scale=Math.sqrt(skillVariance+noiseVariance);
      const drawRate=(this.draws+this.options.priorMatches*this.options.drawPrior)/(this.matches+this.options.priorMatches);
      const margin=quantile((1+clamp(drawRate,0.01,0.5))/2)*Math.sqrt(noiseVariance);
      const lower=(-margin-mean)/scale, upper=(margin-mean)/scale;
      const Bprob=cdf(lower), Aprob=1-cdf(upper), Nprob=Math.max(0,1-Aprob-Bprob);
      return {A:Aprob,N:Nprob,B:Bprob,mean,scale,margin,skillVariance,noiseVariance,covarianceTimesX,participants};
    }
    predict(A,B) {
      const distribution=this.distribution(A,B);
      if(!distribution) return null;
      return {A:distribution.A,N:distribution.N,B:distribution.B,mean:distribution.mean,
        skillVariance:distribution.skillVariance,noiseVariance:distribution.noiseVariance};
    }
    predictReference(A,reference) {
      const p=this.distribution(A,reference,true);
      return p ? {A:p.A,N:p.N,B:p.B} : null;
    }
    update(match) {
      if(!['A','B','N'].includes(match.result)) return false;
      const prediction=this.distribution(match.a,match.b);
      if(!prediction) return false;
      let v,w,sign=1;
      if(match.result==='N') {
        const lower=(-prediction.margin-prediction.mean)/prediction.scale;
        const upper=(prediction.margin-prediction.mean)/prediction.scale;
        const probability=Math.max(1e-12,cdf(upper)-cdf(lower));
        v=(density(lower)-density(upper))/probability;
        w=v*v+(upper*density(upper)-lower*density(lower))/probability;
      } else {
        sign=match.result==='A'?1:-1;
        const t=(sign*prediction.mean-prediction.margin)/prediction.scale;
        v=density(t)/Math.max(cdf(t),1e-12);
        w=v*(v+t);
      }
      w=clamp(w,0,1-1e-9);
      const gains=prediction.covarianceTimesX.map(value=>value/prediction.scale);
      for(let i=0;i<this.names.length;i++) {
        this.means[i]+=sign*gains[i]*v;
        for(let j=0;j<this.names.length;j++) this.covariance[i][j]-=gains[i]*gains[j]*w;
        this.covariance[i][i]=Math.max(1e-8,this.covariance[i][i]);
      }
      for(const [team,other] of [[match.a,match.b],[match.b,match.a]]) {
        for(const name of team) {
          this.games.set(name,(this.games.get(name)||0)+1);
          this.lastPlayed.set(name,match.date);
          if(!this.partners.has(name)) this.partners.set(name,new Set());
          if(!this.opponents.has(name)) this.opponents.set(name,new Set());
          team.filter(mate=>mate!==name&&!mate.startsWith('external:')).forEach(mate=>this.partners.get(name).add(mate));
          other.filter(opponent=>!opponent.startsWith('external:')).forEach(opponent=>this.opponents.get(name).add(opponent));
        }
      }
      this.matches++;
      if(match.result==='N') this.draws++;
      return true;
    }
    player(name) {
      const index=this.ensure(name);
      return {mean:this.means[index],sigma:Math.sqrt(this.covariance[index][index]),games:this.games.get(name)||0,
        partners:this.partners.get(name)?.size||0,opponents:this.opponents.get(name)?.size||0,lastPlayed:this.lastPlayed.get(name)||null};
    }
  }
  function properScore(prediction,result) {
    return ['A','N','B'].reduce((sum,key)=>sum+(prediction[key]-(result===key?1:0))**2,0);
  }
  function complete(match) {
    return ['A','B','N'].includes(match.result) && Number.isFinite(day(match.date)) &&
      match.a?.length>0 && match.a.length===match.b?.length &&
      new Set([...match.a,...match.b]).size===match.a.length+match.b.length;
  }
  function fit(matches,asOf,options={}) {
    const models=[new Model(options),new Model({...options,dailyVariance:0.02}),
      new Model({...options,dailyVariance:0.2}),new Model({...options,beta:12})];
    const totals=models.map(()=>0);
    const ordered=matches.filter(complete).filter(match=>day(match.date)<=day(asOf))
      .sort((a,b)=>a.date.localeCompare(b.date)||String(a.id||'').localeCompare(String(b.id||'')));
    const observations=[];
    let priorCount=0, priorDraws=0, priorAWins=0;
    let offset=0;
    while(offset<ordered.length) {
      const date=ordered[offset].date;
      let end=offset;
      while(end<ordered.length&&ordered[end].date===date)end++;
      models.forEach(model=>model.advance(date));
      const selected=priorCount>=40?totals.indexOf(Math.min(...totals)):0;
      const pending=[];
      for(const match of ordered.slice(offset,end)) {
        const predictions=models.map(model=>model.predict(match.a,match.b));
        const baseline={A:(priorAWins+4.5)/(priorCount+10),N:(priorDraws+1)/(priorCount+10)};
        baseline.B=1-baseline.A-baseline.N;
        observations.push({id:match.id,date:match.date,result:match.result,prediction:predictions[selected],baseline});
        pending.push({match,predictions});
      }
      for(const {match,predictions} of pending) {
        predictions.forEach((prediction,i)=>totals[i]+=properScore(prediction,match.result));
        models.forEach(model=>model.update(match));
        priorCount++;
        if(match.result==='N')priorDraws++;
        if(match.result==='A')priorAWins++;
      }
      offset=end;
    }
    const selected=priorCount>=40?totals.indexOf(Math.min(...totals)):0;
    models[selected].advance(asOf);
    const aggregate=field=>observations.length?observations.reduce((sum,row)=>sum+properScore(row[field],row.result),0)/observations.length:null;
    const bins=Array.from({length:5},(_,i)=>({from:i/5,to:(i+1)/5,count:0,expected:0,observed:0}));
    for(const row of observations) {
      const bin=bins[Math.min(4,Math.floor(row.prediction.A*5))];
      bin.count++;bin.expected+=row.prediction.A;bin.observed+=row.result==='A'?1:0;
    }
    return {model:models[selected],observations,report:{matches:observations.length,brier:aggregate('prediction'),
      baselineBrier:aggregate('baseline'),parameters:models[selected].options,tuned:priorCount>=40,
      candidates:models.map((model,i)=>({beta:model.options.beta,dailyVariance:model.options.dailyVariance,brier:priorCount?totals[i]/priorCount:null})),
      calibration:bins.map(bin=>({...bin,expected:bin.count?bin.expected/bin.count:null,observed:bin.count?bin.observed/bin.count:null}))}};
  }
  const api={VERSION,DEFAULTS,Model,fit,displayScore,percentages,properScore,complete,cdf};
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.LeagueRating=api;
})(typeof globalThis==='object'?globalThis:this);
