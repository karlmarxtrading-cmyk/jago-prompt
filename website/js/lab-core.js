/* Deterministic teaching models. No inference or network access. */
'use strict';
const JagoLab=(() => {
  function random(seed){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};}
  const round=x=>Math.round(x*1000)/1000;
  const tri=(x,m)=>Math.max(0,1-Math.abs(x-m)/10);
  function expert(temp,occupied){return !occupied?'R2':temp>=28?'R1':'R0';}
  function fuzzy(temp){const a=tri(temp,20),b=tri(temp,30);return {a,b,speed:a+b?(25*a+75*b)/(a+b):null};}
  function search(method,map,limit=9){
    const blocked=map==='center'?[5]:map==='blocked'?[2,4]:[];
    const queue=[[1]],seen=new Set([1]),visited=[];let path=null;
    while(queue.length&&visited.length<limit){
      const track=method==='bfs'?queue.shift():queue.pop(),p=track.at(-1);visited.push(p);
      if(p===9){path=track;break;}
      const x=(p-1)%3,y=Math.floor((p-1)/3);
      const all=[[x+1,y],[x,y+1],[x-1,y],[x,y-1]].filter(([a,b])=>a>=0&&a<3&&b>=0&&b<3).map(([a,b])=>1+b*3+a);
      for(const next of method==='dfs'?all.reverse():all){if(blocked.includes(next)||seen.has(next))continue;seen.add(next);queue.push([...track,next]);}
    }
    return {visited,path,done:!!path||!queue.length};
  }
  function genetic(seed,mutation,generations){
    const rng=random(seed),target='101101',score=s=>[...s].filter((b,i)=>b===target[i]).length;
    let pop=Array.from({length:6},()=>Array.from({length:6},()=>rng()<.5?'0':'1').join(''));const order=()=>pop.sort((a,b)=>score(b)-score(a)||a.localeCompare(b));
    order();
    for(let g=0;g<generations;g++){
      const [a,b]=pop,next=[a];while(next.length<6){const cut=1+Math.floor(rng()*5),child=a.slice(0,cut)+b.slice(cut);next.push([...child].map(v=>rng()<mutation/100?(v==='0'?'1':'0'):v).join(''));}pop=next;order();
    }
    return {pop,best:score(pop[0])};
  }
  function rl(seed,explore,steps){
    const rng=random(seed),moves=[[1,2],[0,3],[0,3],[]],q=moves.map(ns=>ns.map(()=>0));let state=0,episodes=0,last=null;
    for(let i=0;i<steps;i++){
      const vs=q[state],ix=rng()<explore/100?Math.floor(rng()*vs.length):vs.indexOf(Math.max(...vs));const next=moves[state][ix],reward=next===3?5:-1;
      const old=vs[ix],future=next===3?0:Math.max(...q[next]);vs[ix]=old+.5*(reward+.9*future-old);last={from:state+1,to:next+1,old,reward,future,updated:vs[ix]};state=next;if(next===3){episodes++;state=0;}
    }
    return {state:state+1,episodes,last,q};
  }
  function sample(p,n,seed){const rng=random(seed);let ones=0;for(let i=0;i<n;i++)if(rng()<p)ones++;const mean=ones/n;return {ones,mean,variance:mean*(1-mean),population:p,popVariance:p*(1-p)};}
  function classify(threshold){let tp=0,tn=0,fp=0,fn=0;for(const [x,y] of [[2,0],[3,1],[4,0],[5,1]]){if(x>=threshold)y?tp++:fp++;else y?fn++:tn++;}return {tp,tn,fp,fn,accuracy:(tp+tn)/4,precision:tp+fp?tp/(tp+fp):null,recall:tp/(tp+fn)};}
  function neuron(x1,x2,w1,w2,b){const z=w1*x1+w2*x2+b;return {z,sigmoid:1/(1+Math.exp(-z)),relu:Math.max(0,z)};}
  function tokenize(s,mode){return mode==='space'?(s.trim()?s.trim().split(/\s+/u):[]):s.toLocaleLowerCase().match(/[\p{L}\p{N}]+|[^\p{L}\p{N}\s]/gu)||[];}
  function attention(a,b,c){const scores=[a,b,c],m=Math.max(...scores),exp=scores.map(v=>Math.exp(v-m)),sum=exp.reduce((x,y)=>x+y,0);const w=exp.map(x=>x/sum);return {w,p:[.8*w[0]+.1*w[1]+.1*w[2],.1*w[0]+.8*w[1]+.1*w[2],.1*w[0]+.1*w[1]+.8*w[2]]};}
  const corpus=[
    ['D1','Aturan fuzzy menghitung derajat keanggotaan.','Fuzzy rules calculate degrees of membership.'],
    ['D2','BFS memakai antrean dan menelusuri simpul menurut jarak.','BFS uses a queue and explores nodes in order of distance.'],
    ['D3','Audit membandingkan bukti dengan kriteria terima.','An audit compares evidence against acceptance criteria.']
  ];
  function rag(s){const stop=new Set('the a an of how do and what in is does are to for with di dan yang dari untuk apa bagaimana pada'.split(' '));const words=t=>new Set(tokenize(t,'words').filter(v=>/\p{L}/u.test(v)&&!stop.has(v)));const input=words(s);return corpus.map(row=>{const tokens=words(row.slice(1).join(' '));return {row,score:[...input].filter(v=>tokens.has(v)).length};}).filter(x=>x.score).sort((a,b)=>b.score-a.score);}
  function audit(s){return ['(?:tugas|task)','(?:konteks|context)','(?:keluaran|output)','(?:bukti|evidence)'].map(label=>new RegExp('^[ \\t]*'+label+'[ \\t]*:[ \\t]*\\S[^\\n]*$','im').test(s));}
  return {random,round,expert,fuzzy,search,genetic,rl,sample,classify,neuron,tokenize,attention,rag,audit};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=JagoLab;
