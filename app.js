'use strict';
const $=id=>document.getElementById(id), digits=[1,2,3,4,5,6,7,8,9], idx=Array.from({length:81},(_,i)=>i), key='sudoku-save-v1';
const row=i=>Math.floor(i/9), col=i=>i%9, block=i=>Math.floor(row(i)/3)*3+Math.floor(col(i)/3);
const peer=(a,b)=>row(a)===row(b)||col(a)===col(b)||block(a)===block(b);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function solve(input,limit=1){let a=[...input], count=0, first=null;
 function search(){if(count>=limit)return;let best=-1, opts=null;for(let i=0;i<81;i++)if(!a[i]){let c=digits.filter(n=>!idx.some(j=>a[j]===n&&peer(i,j)));if(!c.length)return;if(!opts||c.length<opts.length){best=i;opts=c;if(c.length===1)break;}}
 if(best<0){count++;if(!first)first=[...a];return;}for(let n of shuffle(opts)){a[best]=n;search();a[best]=0;if(count>=limit)break;}}
 search();return {count,first};}
let g=null, selected=-1, pencil=false, paused=false, history=[], last=Date.now();
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
let records=read('sudoku-records',{});let dark=read('sudoku-dark',false);document.body.classList.toggle('dark',dark);
function save(){write(key,g)}
function newGame(level){let sol=solve(Array(81).fill(0)).first, puzzle=[...sol], target=[40,36,32,28,25][level], removed=0;
 for(let i of shuffle(idx)){if(removed>=target)break;let old=puzzle[i];puzzle[i]=0;if(solve(puzzle,2).count!==1)puzzle[i]=old;else removed++;}
 g={puzzle,sol,values:[...puzzle],marks:idx.map(()=>[]),level:Number(level),errors:0,seconds:0,won:false};selected=-1;pencil=false;paused=false;history=[];last=Date.now();$('level').value=level;save();render();}
function snapshot(){history.push({values:[...g.values],marks:g.marks.map(a=>[...a])});if(history.length>100)history.shift()}
function check(){if(g.values.every((v,i)=>v===g.sol[i])&&!g.won){g.won=true;let r=records[g.level]||{wins:0,best:null};r.wins++;r.best=r.best===null?g.seconds:Math.min(r.best,g.seconds);records[g.level]=r;write('sudoku-records',records);}save();render()}
function time(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function editable(){return g&&!paused&&!g.won&&selected>=0&&!g.puzzle[selected]}
function enter(n){if(!editable())return;snapshot();if(pencil){if(g.values[selected]){history.pop();return}let m=g.marks[selected];g.marks[selected]=m.includes(n)?m.filter(v=>v!==n):[...m,n].sort();}else{g.values[selected]=n;g.marks[selected]=[];if(n!==g.sol[selected])g.errors++;else idx.forEach(i=>{if(peer(i,selected))g.marks[i]=g.marks[i].filter(v=>v!==n)});}check()}
function render(){let b=$('board');b.replaceChildren();b.classList.toggle('paused',paused);$('pause').textContent=paused?'Продолжить':'Пауза';$('clock').textContent=time(g.seconds);$('errors').textContent='Ошибки: '+g.errors;$('notes').classList.toggle('active',pencil);$('undo').disabled=!history.length||paused||g.won;$('hint').disabled=!editable()||g.values[selected]===g.sol[selected];$('erase').disabled=!editable();$('message').textContent=g.won?'Решено!':pencil?'Режим заметок':'';
 if(paused)b.textContent='Пауза';else idx.forEach(i=>{let c=document.createElement('button');c.className='cell';c.setAttribute('aria-label',`Строка ${row(i)+1}, столбец ${col(i)+1}`);if(selected>=0&&peer(i,selected))c.classList.add('related');if(selected>=0&&g.values[selected]&&g.values[i]===g.values[selected])c.classList.add('same');if(i===selected)c.classList.add('selected');if(g.puzzle[i])c.classList.add('fixed');if(g.values[i]&&g.values[i]!==g.sol[i])c.classList.add('wrong');if(g.values[i])c.textContent=g.values[i];else if(g.marks[i].length){let m=document.createElement('span');m.className='mini';digits.forEach(n=>{let s=document.createElement('span');s.textContent=g.marks[i].includes(n)?n:'';m.append(s)});c.append(m)}c.onclick=()=>{selected=i;render()};b.append(c)});
 $('pad').replaceChildren();digits.forEach(n=>{let c=document.createElement('button');c.textContent=n;c.disabled=paused||g.won||selected<0||!!g.puzzle[selected];c.onclick=()=>enter(n);$('pad').append(c)});
 $('record').textContent=[...$('level').options].map((o,i)=>{let r=records[i];return o.textContent+': '+(r?`${r.wins} побед, рекорд ${time(r.best)}`:'нет побед')}).join(' · ');
}
$('new').onclick=()=>{if(g&&!g.won&&!confirm('Начать новую игру? Текущая партия будет потеряна.'))return;newGame(Number($('level').value))};
$('level').onchange=()=>{let level=Number($('level').value);if(g&&!g.won&&!confirm('Начать новую игру с другой сложностью?')){$('level').value=g.level;return}newGame(level)};
$('pause').onclick=()=>{if(g.won)return;paused=!paused;last=Date.now();render()};$('notes').onclick=()=>{pencil=!pencil;render()};$('undo').onclick=()=>{if(!history.length||paused||g.won)return;let h=history.pop();g.values=h.values;g.marks=h.marks;save();render()};$('erase').onclick=()=>{if(!editable())return;snapshot();g.values[selected]=0;g.marks[selected]=[];save();render()};$('hint').onclick=()=>{if(!editable()||g.values[selected]===g.sol[selected])return;snapshot();g.values[selected]=g.sol[selected];g.marks[selected]=[];idx.forEach(i=>{if(peer(i,selected))g.marks[i]=g.marks[i].filter(n=>n!==g.sol[selected])});check()};$('theme').onclick=()=>{dark=!dark;document.body.classList.toggle('dark',dark);write('sudoku-dark',dark)};
document.addEventListener('keydown',e=>{if(paused||g.won||e.target.tagName==='SELECT')return;if(/^[1-9]$/.test(e.key))enter(Number(e.key));else if(e.key==='Backspace'||e.key==='Delete')$('erase').click();else if(selected>=0&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();let d={ArrowUp:-9,ArrowDown:9,ArrowLeft:-1,ArrowRight:1}[e.key];selected=(selected+d+81)%81;render()}});
let saved=read(key,null);if(saved&&saved.puzzle?.length===81&&saved.sol?.length===81&&saved.values?.length===81&&saved.marks?.length===81){g=saved;$('level').value=g.level;render()}else newGame(2);
setInterval(()=>{let now=Date.now();if(!paused&&!g.won&&!document.hidden){let sec=Math.floor((now-last)/1000);if(sec>0){g.seconds+=sec;last+=sec*1000;$('clock').textContent=time(g.seconds);save()}}else last=now},500);document.addEventListener('visibilitychange',()=>{last=Date.now();save()});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
