// The screens around the gameplay, shared by every scenario:
// menu -> brief -> (play) -> questions one at a time -> teacher lock -> reveal -> fix-it intro
// -> (fix-it run) -> complete (or retry).
import { CONFIG } from './config.js';
import { SCENARIOS } from './scenarios.js';

const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove('hidden');
const hide = id => $(id).classList.add('hidden');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked: fine */ } },
};

export class Flow {
  constructor({ audio, play }) {
    this.audio = audio;
    this.play = play;                 // play(n): start scenario n (main.js handles the switch)
    this.done = new Set(store.get('wusam_done', []));
    this.teacher = store.get('wusam_teacher', false);
    this._wire();
  }

  info(n) { return SCENARIOS.find(s => s.n === n); }
  unlocked(n) { return n === 1 || this.teacher || this.done.has(n - 1); }

  // ------------------------------------------------------------ menu + brief
  showMenu() {
    ['brief', 'questions', 'locked', 'reveal', 'fixintro', 'retry', 'complete'].forEach(hide);
    const list = $('scenlist'); list.innerHTML = '';
    for (const s of SCENARIOS) {
      const b = document.createElement('button');
      const open = s.built && this.unlocked(s.n);
      b.className = 'scen' + (open ? '' : ' locked') + (this.done.has(s.n) ? ' done' : '');
      b.disabled = !open;
      const status = !s.built ? 'Coming soon' : !open ? `Finish scenario ${s.n - 1} first` : this.done.has(s.n) ? 'Done ✓' : 'Play';
      b.innerHTML = `<span class="sn">${s.n}</span><span class="st"><b>${esc(s.title)}</b><small>${esc(s.built ? s.menuLine : 'Coming soon')}</small></span><span class="ss">${status}</span>`;
      if (open) b.addEventListener('click', () => { this.audio.play('ui_click'); this.showBrief(s.n); });
      list.appendChild(b);
    }
    $('teachLink').classList.toggle('hidden', this.teacher);
    hide('teachBox');
    show('menu');
  }

  showBrief(n) {
    const s = this.info(n);
    this.briefN = n;
    $('briefTag').textContent = `Scenario ${n}`;
    $('briefTitle').textContent = s.title;
    $('briefText').innerHTML = s.brief;
    $('briefGoals').innerHTML = s.goals.map(g => `<li>${esc(g)}</li>`).join('');
    hide('menu'); show('brief');
  }

  // ------------------------------------------------------------ after the first run
  questions(level) {
    this.level = level;
    this.qStep = 0;
    ['q1', 'q2', 'q3'].forEach(id => { $(id).value = ''; });
    this._showQ();
    show('questions');
  }
  _showQ() {
    document.querySelectorAll('.qstep').forEach((el, i) => el.classList.toggle('hidden', i !== this.qStep));
    document.querySelectorAll('.qdot').forEach((el, i) => el.classList.toggle('on', i <= this.qStep));
    $('qcount').textContent = `Question ${this.qStep + 1} of 3`;
    $('qNext').textContent = this.qStep < 2 ? 'Next' : 'Submit';
    $('qBack').classList.toggle('hidden', this.qStep === 0);
    hide('qerr');
    setTimeout(() => $('q' + (this.qStep + 1)).focus(), 60);
  }

  _reveal() {
    const r = this.info(this.level.n).reveal;
    $('revealAnswer').textContent = r.answer;
    $('revealBlurb').textContent = r.blurb;
    $('revealCauses').innerHTML = r.causes.map(c => `<li>${esc(c)}</li>`).join('');
    $('revealHelps').innerHTML = r.helps.map(c => `<li>${esc(c)}</li>`).join('');
    const [a1, a2, a3] = this.answers.map(x => x ? esc(x) : '<i>(no answer)</i>');
    $('a1').innerHTML = a1; $('a2').innerHTML = a2; $('a3').innerHTML = a3;
    $('fixBtn').textContent = r.fixButton;
    show('reveal');
  }

  retry(level) {
    this.level = level;
    const r = this.info(level.n).retry;
    $('retryTitle').textContent = r.title; $('retryText').textContent = r.text;
    show('retry');
  }

  complete(level, did) {
    this.level = level;
    this.done.add(level.n); store.set('wusam_done', [...this.done]);
    const s = this.info(level.n), next = this.info(level.n + 1);
    $('completeTag').textContent = `Scenario ${level.n} complete`;
    $('completeTitle').textContent = s.complete.title;
    $('completeIntro').textContent = s.complete.intro;
    $('didlist').innerHTML = did.map(d => `<li>${esc(d)}</li>`).join('');
    const nb = $('nextBtn');
    if (next && next.built) { nb.disabled = false; nb.textContent = `Next: Scenario ${next.n}, ${next.title}`; }
    else { nb.disabled = true; nb.textContent = next ? `Scenario ${next.n}: coming soon` : 'All scenarios done!'; }
    show('complete');
  }

  // ------------------------------------------------------------ buttons
  _wire() {
    $('startBtn').addEventListener('click', () => { hide('brief'); this.play(this.briefN); });
    $('briefBack').addEventListener('click', () => { this.audio.play('ui_click'); this.showMenu(); });

    $('qNext').addEventListener('click', () => {
      const val = $('q' + (this.qStep + 1)).value.trim();
      if (!val) { show('qerr'); return; }
      this.audio.play('ui_click');
      if (this.qStep < 2) { this.qStep++; this._showQ(); return; }
      this.answers = ['q1', 'q2', 'q3'].map(id => $(id).value.trim());
      hide('questions'); show('locked');
      $('pw').value = ''; setTimeout(() => $('pw').focus(), 50);
    });
    $('qBack').addEventListener('click', () => { if (this.qStep > 0) { this.qStep--; this._showQ(); } });
    ['q1', 'q2', 'q3'].forEach(id => $(id).addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('qNext').click(); }
    }));

    const pwOk = v => v.trim().toLowerCase() === String(CONFIG.teacherPassword).toLowerCase();
    const unlock = () => {
      if (pwOk($('pw').value)) { hide('pwerr'); hide('locked'); this.audio.play('chime', { volume: 0.6 }); this._reveal(); }
      else {
        show('pwerr'); this.audio.play('error', { volume: 0.6 });
        const c = $('locked').querySelector('.card'); c.classList.remove('wobble'); void c.offsetWidth; c.classList.add('wobble');
      }
    };
    $('pwBtn').addEventListener('click', unlock);
    $('pw').addEventListener('keydown', e => { if (e.key === 'Enter') unlock(); });

    $('fixBtn').addEventListener('click', () => {
      this.audio.play('ui_click'); hide('reveal');
      const f = this.info(this.level.n).fix;
      $('fixTitle').textContent = f.title; $('fixText').textContent = f.text;
      show('fixintro');
    });
    $('fixGo').addEventListener('click', () => { this.audio.play('ui_click'); hide('fixintro'); this.level.startFix(); });
    $('retryBtn').addEventListener('click', () => { this.audio.play('ui_click'); hide('retry'); this.level.startFix(); });
    $('replayBtn').addEventListener('click', () => { this.audio.play('ui_click'); hide('complete'); this.level.startNight(); });
    $('nextBtn').addEventListener('click', () => { this.audio.play('ui_click'); hide('complete'); this.showBrief(this.level.n + 1); });
    $('menuBtn').addEventListener('click', () => { this.audio.play('ui_click'); hide('complete'); this.showMenu(); });

    // teacher: unlock every scenario (so you can jump straight to any one in class)
    $('teachLink').addEventListener('click', () => { show('teachBox'); hide('teachLink'); setTimeout(() => $('menuPw').focus(), 50); });
    const teach = () => {
      if (pwOk($('menuPw').value)) { this.teacher = true; store.set('wusam_teacher', true); this.audio.play('chime', { volume: 0.6 }); this.showMenu(); }
      else { this.audio.play('error', { volume: 0.6 }); $('menuPw').value = ''; $('menuPw').placeholder = 'Wrong password'; }
    };
    $('menuPwBtn').addEventListener('click', teach);
    $('menuPw').addEventListener('keydown', e => { if (e.key === 'Enter') teach(); });
  }
}
