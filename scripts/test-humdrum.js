const assert=require('node:assert/strict');
require('../humdrum/engine.js');
const {evaluate,player,detector}=globalThis.Groove;
const test=(taps)=>evaluate([0,2,4],taps,.6);
assert.equal(test([0,.6,1.2]).score,100);
assert.equal(test([]).score,0);
assert.equal(test([.05,.65,1.25]).bias,50);
assert.equal(test([-.05,.55,1.15]).bias,-50);
assert.equal(test([0,.6,.8,1.2]).extra,1);
assert.equal(test([0,1.2]).missing,1);
const learner=player();
learner.learn([0,2,4],test([0,.6,1.2]));
assert.equal(learner.next().bpm,82);
learner.learn([0,2,3,4],evaluate([0,2,3,4],[0,.6,1.2],.6));
assert(learner.estimate(1)<learner.estimate(0));
for(let i=0;i<500;i++){
 const {pattern,bpm}=learner.next();
 assert.equal(pattern[0],0);
 assert(pattern.every((v,k)=>v>=0 && v<8 && (!k||v>pattern[k-1])));
 const taps=i%15<9?pattern.map(v=>v*30/bpm):[];
 learner.learn(pattern,evaluate(pattern,taps,60/bpm));
}
const clap=detector();
assert(!clap(.001,0));assert(clap(.16,.1));assert(!clap(.12,.15));assert(!clap(.003,.24));assert(clap(.13,.4));
console.log('Scoring, adaptation, 500 generated patterns and synthetic onset checks passed')
const sounds=['kick','hat','snare'];
const first=(times,played)=>evaluate([0,2,4],times,.8,sounds,played,true);
assert.equal(first([.1,.9,1.7],sounds).score,100);
assert(first([.29,.8,1.6],sounds).score>=80);
assert.equal(first([0,.8,1.6],sounds.slice().reverse()).wrong,2);
assert(first([0,.8,1.6],sounds.slice().reverse()).score<60);
