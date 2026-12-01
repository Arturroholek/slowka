// ─── STATE ───────────────────────────────────────────────
var subjects = [];
var activeSubject = null;
var words = [];
var categoryOrder = [];
var catData = {};

var queue = [], wrongQueue = [], historyBits = [];
var current = 0, sessionCorrect = 0, sessionTotal = 0;
var answered = false, activeCategory = null;

// cooldown chroniący przed przypadkowym podwójnym kliknięciem / Enterem
var ACTION_COOLDOWN = 600, lastActionTime = 0;
function onCooldown(){
  var now=Date.now();
  if(now-lastActionTime<ACTION_COOLDOWN)return true;
  lastActionTime=now;
  return false;
}

// multi-select
var selectMode = false;
var selectedCats = {};

// ─── TRUDNE SŁÓWKA (localStorage) ────────────────────────
// struktura: { "<id działu>": ["pl|en", ...], ... }
var HARD_KEY = 'slowka-trudne';

function loadHardAll(){
  try{
    var raw=localStorage.getItem(HARD_KEY);
    var obj=raw?JSON.parse(raw):{};
    return (obj && typeof obj==='object')?obj:{};
  }catch(e){ return {}; }
}
function saveHardAll(obj){
  try{ localStorage.setItem(HARD_KEY, JSON.stringify(obj)); }catch(e){}
}
function subjectKey(){ return activeSubject ? (activeSubject.id || activeSubject.file) : ''; }
function wordKey(w){ return w.pl+'|'+displayOf(w); }

// Trudne słówka zapisane w starym formacie (pl|en jako tekst) -> nowy klucz
function migrateHard(){
  var all=loadHardAll(), key=subjectKey(), list=all[key];
  if(!list||!list.length) return;
  var changed=false;
  var out=list.map(function(k){
    if(words.some(function(w){ return wordKey(w)===k; })) return k;
    var pl=k.split('|')[0];
    var m=words.filter(function(w){ return w.pl===pl; });
    if(m.length===1){ changed=true; return wordKey(m[0]); }
    return k;
  });
  if(changed){ all[key]=out; saveHardAll(all); }
}

function isHard(w){
  var list=loadHardAll()[subjectKey()]||[];
  return list.indexOf(wordKey(w))!==-1;
}
function toggleHard(w){
  var all=loadHardAll(), key=subjectKey();
  var list=all[key]||[];
  var k=wordKey(w), i=list.indexOf(k);
  if(i===-1) list.push(k); else list.splice(i,1);
  if(list.length) all[key]=list; else delete all[key];
  saveHardAll(all);
  return i===-1;
}
// tylko słówka, które nadal istnieją w pliku działu
function hardWords(){
  var list=loadHardAll()[subjectKey()]||[];
  return words.filter(function(w){ return list.indexOf(wordKey(w))!==-1; });
}

// ─── HELPERS ─────────────────────────────────────────────
function shuffle(arr){
  var a=arr.slice();
  for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}
  return a;
}

// Pole "en" to tablica WSZYSTKICH odpowiedzi, które program uzna za poprawne
// (każda osobno). Pole "display" to tekst pokazywany po odpowiedzi.
// (stary format - "en" jako pojedynczy tekst - też działa)
function answersOf(w){
  return Array.isArray(w.en) ? w.en : [w.en];
}
function displayOf(w){
  return w.display!=null ? w.display : answersOf(w).join(' / ');
}

// Normalizuje tekst: wielkość liter, a przecinki, ukośniki i spacje
// traktuje tak samo ("be, was, been" = "be was been" = "be/was/been")
function normAnswer(s){
  return String(s).toLowerCase()
          .replace(/[,\/]/g,' ')
          .replace(/\s+/g,' ')
          .trim();
}

// Zbiór akceptowanych odpowiedzi z tablicy "en".
function acceptableAnswers(w){
  var set={}, list=answersOf(w);
  for(var i=0;i<list.length;i++) set[normAnswer(list[i])]=true;
  return set;
}

function escHtml(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
// Tekst wyświetlany po odpowiedzi (pole "display")
function answerHtml(w){
  return '<b>'+escHtml(displayOf(w))+'</b>';
}

function showScreen(id){
  var ids=['screenSubject','screenPicker','screenQuiz','screenResults'];
  for(var i=0;i<ids.length;i++){
    document.getElementById(ids[i]).className='screen'+(ids[i]===id?' active':'');
  }
  document.getElementById('progressLabel').textContent='';
  document.getElementById('progressFill').style.width='0%';
  document.getElementById('scoreDisplay').textContent='0';
  if(id !== 'screenQuiz') document.getElementById('umlautBar').className='umlaut-bar';
}

// ─── UMLAUT BAR ──────────────────────────────────────────
var umlautBar = document.getElementById('umlautBar');
var answerInput = document.getElementById('answerInput');

function updateUmlautBar(){
  if(activeSubject && activeSubject.lang === 'de'){
    umlautBar.className = 'umlaut-bar visible';
  } else {
    umlautBar.className = 'umlaut-bar';
  }
}

umlautBar.addEventListener('mousedown', function(e){
  var btn = e.target.closest('.umlaut-btn');
  if(!btn) return;
  e.preventDefault();
  var ch = btn.getAttribute('data-char');
  var start = answerInput.selectionStart;
  var end = answerInput.selectionEnd;
  var val = answerInput.value;
  answerInput.value = val.slice(0, start) + ch + val.slice(end);
  answerInput.selectionStart = answerInput.selectionEnd = start + ch.length;
  answerInput.focus();
});

// ─── LOAD subjects.json ───────────────────────────────────
function loadSubjects(){
  fetch('data/subjects.json')
    .then(function(r){ return r.json(); })
    .then(function(data){
      subjects = data;
      renderSubjectGrid();
    })
    .catch(function(){
      document.getElementById('subjectGrid').innerHTML =
        '<div class="error-msg">Nie można załadować subjects.json.<br>Upewnij się że plik istnieje w folderze data/.</div>';
    });
}

var SKELETON=new Array(7).join('<div class="skeleton"></div>');
var ICON_MULTI='<i class="ph ph-checks"></i>Wybierz kilka';
var ICON_CANCEL='<i class="ph ph-x"></i>Anuluj';

function renderSubjectGrid(){
  var html='';
  for(var i=0;i<subjects.length;i++){
    var s=subjects[i];
    html+='<button class="subject-btn" data-idx="'+i+'">'
        +'<span class="subject-emoji">'+s.emoji+'</span>'
        +'<span class="subject-info">'
        +'<span class="subject-name">'+s.name+'</span>'
        +'<span class="subject-desc">'+s.desc+'</span>'
        +'</span><i class="ph ph-caret-right subject-go" aria-hidden="true"></i></button>';
  }
  var grid=document.getElementById('subjectGrid');
  grid.innerHTML=html;
  var btns=grid.querySelectorAll('.subject-btn');
  for(var i=0;i<btns.length;i++){
    btns[i].addEventListener('click',function(){
      loadSubject(parseInt(this.getAttribute('data-idx')));
    });
  }
}

// ─── LOAD a subject's words JSON ─────────────────────────
function loadSubject(idx){
  activeSubject = subjects[idx];
  document.getElementById('subjectGrid').innerHTML=SKELETON;

  fetch(activeSubject.file)
    .then(function(r){ return r.json(); })
    .then(function(data){
      words = data;
      migrateHard();
      buildCategoryData();
      showPicker();
    })
    .catch(function(){
      document.getElementById('subjectGrid').innerHTML=
        '<div class="error-msg">Nie można załadować '+activeSubject.file+'</div>';
      showScreen('screenSubject');
      renderSubjectGrid();
    });
}

function buildCategoryData(){
  categoryOrder=[];
  catData={};
  var seen={};
  for(var i=0;i<words.length;i++){
    var c=words[i].cat;
    if(!seen[c]){seen[c]=true;categoryOrder.push(c);}
  }
  for(var i=0;i<categoryOrder.length;i++){
    var c=categoryOrder[i];
    var total=0;
    for(var j=0;j<words.length;j++){if(words[j].cat===c)total++;}
    catData[c]={correct:0,total:total,done:false};
  }
}

// ─── CATEGORY PICKER ─────────────────────────────────────
function showPicker(){
  showScreen('screenPicker');
  // reset trybu wyboru za każdym wejściem
  selectMode = false;
  selectedCats = {};
  var mt = document.getElementById('multiToggle');
  mt.className = 'multi-toggle';
  mt.innerHTML = ICON_MULTI;

  document.getElementById('pickerTitle').textContent = activeSubject.name;
  document.getElementById('pickerSubtitle').textContent = activeSubject.desc;
  document.getElementById('cardHint').textContent = activeSubject.question;
  updateStartSelectedBtn();
  renderCatGrid();
}

function renderCatGrid(){
  var html='';
  for(var i=0;i<categoryOrder.length;i++){
    var cat=categoryOrder[i];
    var d=catData[cat];
    var pill=d.done?'<span class="cat-score-pill">'+d.correct+'/'+d.total+'</span>':'';
    var sel=(selectMode && selectedCats[cat])?' selected':'';
    html+='<button class="cat-btn'+(d.done?' done':'')+sel+'" data-cat="'+i+'">'
        +'<span class="cat-name">'+cat+pill+'</span>'
        +'<span class="cat-meta">'+d.total+' słów'+(d.done?' · ukończone':'')+'</span>'
        +'</button>';
  }
  var grid=document.getElementById('catGrid');
  grid.innerHTML=html;
  var btns=grid.querySelectorAll('.cat-btn');
  for(var i=0;i<btns.length;i++){
    btns[i].addEventListener('click',function(){
      var cat=categoryOrder[parseInt(this.getAttribute('data-cat'))];
      if(selectMode){
        if(selectedCats[cat]) delete selectedCats[cat];
        else selectedCats[cat]=true;
        renderCatGrid();
        updateStartSelectedBtn();
      } else {
        startQuiz(cat);
      }
    });
  }
}

function updateStartSelectedBtn(){
  var btn=document.getElementById('startSelectedBtn');
  var allBtn=document.getElementById('allBtn');
  var count=Object.keys(selectedCats).length;
  updateHardBtn();
  if(selectMode){
    allBtn.style.display='none';
    if(count>0){
      btn.className='start-selected-btn show';
      btn.innerHTML='<i class="ph-fill ph-play"></i>Graj wybrane ('+count+')';
    } else {
      btn.className='start-selected-btn show disabled';
      btn.textContent='Zaznacz kategorie';
    }
  } else {
    allBtn.style.display='';
    btn.className='start-selected-btn';
  }
}

document.getElementById('multiToggle').addEventListener('click',function(){
  selectMode=!selectMode;
  selectedCats={};
  this.className='multi-toggle'+(selectMode?' active':'');
  this.innerHTML=selectMode?ICON_CANCEL:ICON_MULTI;
  renderCatGrid();
  updateStartSelectedBtn();
});

document.getElementById('startSelectedBtn').addEventListener('click',function(){
  var cats=Object.keys(selectedCats);
  if(cats.length===0) return;
  startQuiz(cats.length===1?cats[0]:cats);
});

function updateHardBtn(){
  var btn=document.getElementById('hardBtn');
  var n=hardWords().length;
  btn.style.display=selectMode?'none':'';
  btn.className='hard-btn'+(n===0?' disabled':'');
  btn.innerHTML=n===0
    ?'<i class="ph ph-star"></i>Oznacz trudne słówka gwiazdką w quizie'
    :'<i class="ph-fill ph-star"></i>Trudne słówka ('+n+')';
}

document.getElementById('allBtn').addEventListener('click',function(){ startQuiz('__all__'); });
document.getElementById('hardBtn').addEventListener('click',function(){
  if(hardWords().length===0) return;
  startQuiz('__hard__');
});
document.getElementById('backToSubjects').addEventListener('click',function(){
  showScreen('screenSubject');
  renderSubjectGrid();
});
document.getElementById('logoBtn').addEventListener('click',function(){
  showScreen('screenSubject');
  renderSubjectGrid();
});

// ─── QUIZ ─────────────────────────────────────────────────
function catLabel(category){
  if(category==='__all__') return 'Wszystkie';
  if(category==='__hard__') return 'Trudne słówka';
  if(Array.isArray(category)){
    if(category.length<=2) return category.join(' + ');
    return category[0]+' + '+(category.length-1)+' innych';
  }
  return category;
}

function catFullLabel(category){
  return Array.isArray(category) ? category.join(', ') : catLabel(category);
}

function startQuiz(category){
  activeCategory=category;
  var pool;
  if(category==='__all__'){
    pool=words;
  } else if(category==='__hard__'){
    pool=hardWords();
    if(pool.length===0){ showPicker(); return; }
  } else if(Array.isArray(category)){
    pool=words.filter(function(w){return category.indexOf(w.cat)!==-1;});
  } else {
    pool=words.filter(function(w){return w.cat===category;});
  }
  queue=shuffle(pool);
  wrongQueue=[];historyBits=[];
  current=0;sessionCorrect=0;sessionTotal=queue.length;answered=false;

  showScreen('screenQuiz');
  updateUmlautBar();
  var qcn=document.getElementById('quizCatName');
  qcn.textContent=catLabel(category);
  qcn.title=catFullLabel(category);
  document.getElementById('roundBadge').style.display='none';
  renderQuestion();
}

function renderQuestion(){
  answered=false;
  var w=queue[current];

  var wd=document.getElementById('wordDisplay');
  wd.textContent=w.pl;
  wd.className='word-display'+(w.pl.length>16?' vlong':w.pl.length>10?' long':'');
  void wd.offsetWidth; wd.classList.add('enter');
  updateStarBtn();

  var inp=document.getElementById('answerInput');
  inp.value='';inp.className='answer-input';inp.disabled=false;
  document.getElementById('feedback').className='feedback';
  document.getElementById('nextBtn').className='next-btn';
  document.getElementById('backBtn').className='back-btn';
  document.getElementById('progressLabel').textContent=(current+1)+' / '+queue.length;
  document.getElementById('progressFill').style.width=(current/queue.length*100)+'%';
  document.getElementById('scoreDisplay').textContent=sessionCorrect;

  var html='';
  for(var i=0;i<queue.length;i++){
    var cls=i<current?(historyBits[i]?' c':' w'):'';
    html+='<div class="streak-dot'+cls+'"></div>';
  }
  // przy długich rundach kropki robią się nieczytelne - wtedy wystarczy pasek na górze
  document.getElementById('streaks').innerHTML=queue.length<=40?html:'';
  setTimeout(function(){document.getElementById('answerInput').focus();},80);
}

function updateStarBtn(){
  var btn=document.getElementById('starBtn');
  var w=queue[current];
  var on=!!w&&isHard(w);
  btn.className='star-btn'+(on?' on':'');
  btn.innerHTML=on?'<i class="ph-fill ph-star"></i>':'<i class="ph ph-star"></i>';
  var t=on?'Usuń z trudnych słówek':'Dodaj do trudnych słówek';
  btn.title=t;btn.setAttribute('aria-label',t);
}

var starBtn=document.getElementById('starBtn');
// mousedown + preventDefault: nie zabiera fokusu z pola odpowiedzi
starBtn.addEventListener('mousedown',function(e){ e.preventDefault(); });
starBtn.addEventListener('click',function(){
  var w=queue[current];
  if(!w) return;
  toggleHard(w);
  updateStarBtn();
});

function check(){
  if(answered)return;
  if(onCooldown())return;
  var inp=document.getElementById('answerInput');
  var val=inp.value.trim();
  answered=true;

  // puste pole = "nie wiem" -> liczone jako błędna odpowiedź
  var acc=acceptableAnswers(queue[current]);
  var isCorrect=!!val&&acc[normAnswer(val)]===true;

  inp.disabled=true;
  var fb=document.getElementById('feedback');

  if(isCorrect){
    sessionCorrect++;historyBits[current]=true;
    inp.classList.add('correct');
    fb.className='feedback correct-fb show';
    fb.innerHTML='<i class="ph-fill ph-check-circle"></i><span>Dobrze. '+answerHtml(queue[current])+'</span>';
    document.getElementById('scoreDisplay').textContent=sessionCorrect;
  } else {
    historyBits[current]=false;wrongQueue.push(queue[current]);
    inp.classList.add('wrong');
    fb.className='feedback wrong-fb show';
    fb.innerHTML='<i class="ph-fill ph-x-circle"></i><span>Poprawna odpowiedź: '+answerHtml(queue[current])+'</span>';
  }
  document.getElementById('progressFill').style.width=((current+1)/queue.length*100)+'%';
  document.getElementById('nextBtn').className='next-btn show';
  document.getElementById('backBtn').className='back-btn show';
}

function next(){
  if(!answered)return;
  if(onCooldown())return;
  current++;
  if(current>=queue.length){
    if(wrongQueue.length>0) startRetryRound();
    else showResults();
  } else {
    renderQuestion();
  }
}

function startRetryRound(){
  queue=shuffle(wrongQueue);wrongQueue=[];
  current=0;answered=false;historyBits=[];
  document.getElementById('roundBadge').style.display='block';
  document.getElementById('feedback').className='feedback';
  document.getElementById('nextBtn').className='next-btn';
  document.getElementById('backBtn').className='back-btn';
  renderQuestion();
}

function showResults(){
  // zapisz wynik tylko dla pojedynczej kategorii (nie miks, nie "wszystkie")
  var isSingle=(activeCategory!=='__all__' && activeCategory!=='__hard__' && !Array.isArray(activeCategory));
  if(isSingle){
    catData[activeCategory].correct=sessionCorrect;
    catData[activeCategory].total=sessionTotal;
    catData[activeCategory].done=true;
  }
  showScreen('screenResults');
  var pct=Math.round(sessionCorrect/sessionTotal*100);
  var rc=document.getElementById('resultsCat');
  rc.textContent=catLabel(activeCategory);
  rc.title=catFullLabel(activeCategory);
  document.getElementById('finalScore').textContent=sessionCorrect+' / '+sessionTotal;
  var meter=document.getElementById('resultsMeter');
  meter.style.width='0';
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ meter.style.width=pct+'%'; }); });
  document.getElementById('resultsDetail').textContent=pct+'% poprawnych. '
    +(pct>=80?'Ta kategoria siedzi. Możesz iść dalej.'
      :pct>=50?'Nieźle. Jeszcze jedna runda i będzie pewniej.'
      :'Warto przejść tę kategorię jeszcze raz.');

  var nextCat=null;
  if(isSingle){
    var idx=categoryOrder.indexOf(activeCategory);
    if(idx>=0&&idx<categoryOrder.length-1) nextCat=categoryOrder[idx+1];
  }

  var html='';
  if(nextCat) html+='<button class="btn-primary" id="nextCatBtn" title="'+escHtml(nextCat)+'">'+escHtml(nextCat)+'<i class="ph ph-arrow-right"></i></button>';
  html+='<button class="'+(nextCat?'btn-secondary':'btn-primary')+'" id="retryBtn"><i class="ph ph-arrow-counter-clockwise"></i>Powtórz</button>';
  html+='<button class="btn-secondary" id="pickerBtn">Kategorie</button>';
  document.getElementById('resultsActions').innerHTML=html;

  document.getElementById('retryBtn').addEventListener('click',function(){startQuiz(activeCategory);});
  if(nextCat) document.getElementById('nextCatBtn').addEventListener('click',function(){startQuiz(nextCat);});
  document.getElementById('pickerBtn').addEventListener('click',showPicker);
}

// ─── KEYBOARD ────────────────────────────────────────────
document.getElementById('submitBtn').addEventListener('click',check);
document.getElementById('nextBtn').addEventListener('click',next);
document.getElementById('backBtn').addEventListener('click',showPicker);

document.addEventListener('keydown',function(e){
  if(e.key!=='Enter')return;
  if(document.getElementById('screenQuiz').className.indexOf('active')===-1)return;
  e.preventDefault();
  if(answered){next();}else{check();}
});

// ─── COLOR PICKER (prawy dolny róg) ──────────────────────
// Zmienia --brand (pomarańcz) i --accent (limonka); reszta odcieni liczy się w CSS.
var THEME_KEY='slowka-kolory';
var THEME_DEFAULT={brand:'#f35c1b',accent:'#c8ff2e'};

// czarny albo biały tekst - zależnie od jasności tła
function textOn(hex){
  var r=parseInt(hex.substr(1,2),16)/255,g=parseInt(hex.substr(3,2),16)/255,b=parseInt(hex.substr(5,2),16)/255;
  function lin(c){return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4);}
  var L=0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b);
  return L>0.18?'#111111':'#ffffff';
}
function applyTheme(t){
  var root=document.documentElement.style;
  root.setProperty('--brand',t.brand);
  root.setProperty('--on-brand',textOn(t.brand));
  root.setProperty('--accent',t.accent);
  root.setProperty('--on-accent',textOn(t.accent));
  root.setProperty('--ok',t.accent);
  document.getElementById('brandPicker').value=t.brand;
  document.getElementById('accentPicker').value=t.accent;
  document.getElementById('brandHex').textContent=t.brand;
  document.getElementById('accentHex').textContent=t.accent;
}
function loadTheme(){
  try{
    var t=JSON.parse(localStorage.getItem(THEME_KEY));
    if(t&&/^#[0-9a-f]{6}$/i.test(t.brand)&&/^#[0-9a-f]{6}$/i.test(t.accent)) return t;
  }catch(e){}
  return {brand:THEME_DEFAULT.brand,accent:THEME_DEFAULT.accent};
}
function saveTheme(t){ try{ localStorage.setItem(THEME_KEY,JSON.stringify(t)); }catch(e){} }

var theme=loadTheme();
applyTheme(theme);

var themeToggle=document.getElementById('themeToggle');
var themePanel=document.getElementById('themePanel');
function setPanel(open){
  themePanel.className='theme-panel'+(open?' open':'');
  themeToggle.setAttribute('aria-expanded',open?'true':'false');
}
themeToggle.addEventListener('click',function(e){
  e.stopPropagation();
  setPanel(themePanel.className.indexOf('open')===-1);
});
document.addEventListener('click',function(e){
  if(!e.target.closest('.theme-fab')) setPanel(false);
});
document.addEventListener('keydown',function(e){ if(e.key==='Escape') setPanel(false); });

document.getElementById('brandPicker').addEventListener('input',function(){
  theme.brand=this.value; applyTheme(theme); saveTheme(theme);
});
document.getElementById('accentPicker').addEventListener('input',function(){
  theme.accent=this.value; applyTheme(theme); saveTheme(theme);
});
document.getElementById('themeReset').addEventListener('click',function(){
  theme={brand:THEME_DEFAULT.brand,accent:THEME_DEFAULT.accent};
  applyTheme(theme);
  try{ localStorage.removeItem(THEME_KEY); }catch(e){}
});

// ─── INIT ─────────────────────────────────────────────────
loadSubjects();
