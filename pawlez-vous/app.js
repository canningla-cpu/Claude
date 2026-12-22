/* Pawlez-vous app logic */
{
const VIEWS = { home: 'vToday', diary: 'vDiary', look: 'vCare', care: 'vHealth', learn: 'vBehave', now: 'vFilm', read: 'viewNow' };
const HASHES = { home: '', diary: '#diary', look: '#care', care: '#health', learn: '#behaviour', now: '#film', read: '#film' };
let curView = 'home';
const TAB_T = { home: 'Today', diary: 'Diary', look: 'Care', care: 'Health', learn: 'Behaviour', now: 'Film', read: 'Film' };
const DP = { p: 1, b: 0, f: 'all' };
const HP = { p: 1 }, BKP = {};
let rfT = 0;
const ZF = {}, zf = (k, f) => { ZF[k] = f; return esc(k); };
const AD = { ed: null, f: null };
const IL = { sel: [], more: null };
/* ---------- The drawn dog: the same shape in the dusk, the same line, the same look ---------- */
for (const c of Object.values(Breeds.colourById)) { c.stage = ['#262c2a', '#121513']; c.accent = '#f0b266'; }
{ const old = Breeds.dogSVG; Breeds.dogSVG = (art, pal) => { try { return dogVector(art, pal) || old(art, pal); } catch { return old(art, pal); } }; }
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('pv:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pv:' + k, JSON.stringify(v)); return true; } catch { return false; } }
};
const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ message: msg, code: 'timeout' }), ms))]);
const claudeUse = name => (window.claude && typeof window.claude.use === 'function') ? window.claude.use(name) : Promise.resolve(null);
const inClaude = !!(window.claude && typeof window.claude.use === 'function');
const samplerP = claudeUse('sample').catch(() => null);
let tts = null;
let hostBtn = false, soundOn = true, pendingSay = '';
const ttsP = claudeUse('tts').then(async t => {
  tts = t; renderVoices();
  if (t && t.soundButton) {
    try {
      const dark = true;
      $('ttsSlot').hidden = false;
      hostBtn = await t.soundButton($('ttsSlot'), { tone: 'light' });
      if (hostBtn) {
        $('voiceBtn').hidden = true; soundOn = false;
        t.onSound?.(e => {
          if (!e.drawn) return;
          const was = soundOn; soundOn = !!e.on;
          if (soundOn && !was && pendingSay && speakOn()) { const s = pendingSay; pendingSay = ''; speak(s); }
        });
      } else $('ttsSlot').hidden = true;
    } catch { $('ttsSlot').hidden = true; }
  }
  return t;
}).catch(() => null);
const chip = (type, name, [v, l], checked) => `<label><input type="${type}" name="${name}" id="${name}-${v}" value="${v}"${checked ? ' checked' : ''}><span>${l}</span></label>`;

/* ---------- Toast ---------- */
let toastTimer = null, retryFn = null;
function toast(msg, retry, label) {
  $('toastTxt').textContent = msg; $('toast').hidden = false;
  retryFn = retry || null; $('toastBtn').hidden = !retry; $('toastBtn').textContent = label || 'Try again';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, retry ? 12000 : 6000);
}
$('toastBtn').addEventListener('click', () => { $('toast').hidden = true; if (retryFn) retryFn(); });

/* ---------- Research ---------- */
const REFS = {
  yin2004: { t: 'Yin & McCowan 2004, Animal Behaviour', f: 'Barks at a disturbance were lower, harsher and less varied; barks when isolated or playing were higher and more tonal, with play barks coming in clusters.', u: 'Pitch, tonality and rhythm of barks', l: 'https://doi.org/10.1016/j.anbehav.2003.07.016' },
  molnar2008: { t: 'Molnár et al. 2008, Animal Cognition', f: 'Software sorted over 6,000 barks from Mudi dogs into six situations with 43% accuracy; fight and stranger barks were easiest, play barks hardest.', u: 'Sets the ceiling on confidence for bark-only readings', l: 'https://doi.org/10.1007/s10071-007-0129-9' },
  pongracz2005: { t: 'Pongrácz et al. 2005, Journal of Comparative Psychology', f: 'People could sort recorded barks by situation and rate their emotion above chance, and owning a dog made little difference.', u: 'Barks carry emotion people can read', l: 'https://doi.org/10.1037/0735-7036.119.2.136' },
  farago2010: { t: 'Faragó et al. 2010, Animal Behaviour', f: 'Dogs backed off a bone when they heard a recorded food-guarding growl, but not a play growl or a growl at a stranger.', u: 'Growls differ by context', l: 'https://www.scientificamerican.com/blog/dog-spies/when-dogs-hear-a-growl-they-know-what-to-do/' },
  farago2017: { t: 'Faragó et al. 2017, Royal Society Open Science', f: 'Listeners judged growl bouts with shorter, slower-pulsing growls as more playful and less aggressive; the rhythm of a sequence matters, not single growls.', u: 'Growl length and pacing', l: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5451822' },
  taylor2009: { t: 'Taylor et al. 2009, University of Sussex', f: 'Play and aggressive growls share many acoustic features, but aggressive growls run longer and play growls have shorter pauses.', u: 'Separating play growls from serious ones', l: 'https://www.scientificamerican.com/article/what-barks-say/' },
  morton1977: { t: 'Morton 1977, The American Naturalist', f: 'Across birds and mammals, low harsh sounds go with hostility and higher, purer tones with fear, appeasement or friendliness.', u: 'General sound-to-motive rule, weighted lightly', l: 'https://doi.org/10.1086/283219' },
  beerda1998: { t: 'Beerda et al. 1998, Applied Animal Behaviour Science', f: 'A very low posture accompanied cortisol rises in acute stress; restlessness, lip licking, yawning and body shakes appeared too but less consistently.', u: 'Posture outranks single stress signals', l: 'https://wellbeingintlstudiesrepository.org/stress/2' },
  byosiere2016: { t: 'Byosiere et al. 2016, PLoS ONE', f: 'Play bows most often followed a pause and were followed by active chasing or rearing, suggesting they restart play.', u: 'Play bow means "let\'s keep playing"', l: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5199004/' },
  kaminski2017: { t: 'Kaminski et al. 2017, Scientific Reports', f: 'Dogs made more facial movements, especially the raised inner brow, when a person was facing them; food alone made no difference.', u: 'Puppy eyes are aimed at you', l: 'https://doi.org/10.1038/s41598-017-12781-x' },
  albuquerque2018: { t: 'Albuquerque et al. 2018, Behavioural Processes', f: 'Dogs licked their lips more when shown angry human faces than happy ones.', u: 'Lip licking as a response to tension', l: 'https://pubmed.ncbi.nlm.nih.gov/29129727/' },
  horowitz2009: { t: 'Horowitz 2009, Behavioural Processes', f: 'The "guilty look" tracked whether owners scolded, not whether the dog had misbehaved; it was strongest in scolded dogs that had done nothing.', u: 'Reads "guilt" as appeasement', l: 'https://pubmed.ncbi.nlm.nih.gov/19520245/' },
  siniscalchi2013: { t: 'Siniscalchi et al. 2013, Current Biology', f: 'Dogs watching left-biased tail wags showed higher heart rates and more anxiety than when watching right-biased wags.', u: 'Tail asymmetry, rarely visible on a Frenchie', l: 'https://pubmed.ncbi.nlm.nih.gov/24184108/' },
  leaver2008: { t: 'Leaver & Reimchen 2008, Behaviour', f: 'Using a robot dog, larger dogs responded differently to a wagging versus still long tail, but not to a short one.', u: 'Short tails say less, so the app looks elsewhere', l: 'https://faunalytics.org/wp-content/uploads/2015/05/Citation1625.pdf' },
  hobkirk2024: { t: 'Hobkirk & Twiss 2024, Scientific Reports', f: 'Dogs with less wolf-like faces, including short muzzles, produced a narrower range of emotional facial expressions, and may lean on vocal cues instead.', u: 'Don\'t over-read a Frenchie face', l: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11076640' },
  mcpqr: { t: 'Ley, Bennett & Coleman 2009, Applied Animal Behaviour Science', f: 'Refined the Monash Canine Personality Questionnaire to five owner-rated dimensions: Extraversion, Motivation, Training Focus, Amicability and Neuroticism.', u: 'Personality traits in the profile', l: 'https://doi.org/10.1016/j.applanim.2008.09.009' },
  jones2005: { t: 'Jones & Gosling 2005, Applied Animal Behaviour Science', f: 'A review of dog temperament research that grouped the many traits studied into seven broad dimensions.', u: 'Personality traits in the profile', l: 'https://gosling.psy.utexas.edu/wp-content/uploads/2014/09/AABS05DogPersonalityReview.pdf' },
  eretova2025: { t: 'Eretová et al. 2025, BMC Veterinary Research', f: 'Tracking 46 facial landmarks, flat-faced Boston terriers showed less facial movement than Jack Russells in every context tested.', u: 'Face cues weighted down for Frenchies', l: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12102829' },
  ferres2022: { t: 'Ferres et al. 2022, Future Internet', f: 'A body-keypoint model classified anger, fear, happiness and relaxation from photos with 60–70% accuracy.', u: 'Posture-based reading is possible but imperfect', l: 'https://doi.org/10.3390/fi14040097' },
  abzaliev2024: { t: 'Abzaliev et al. 2024, LREC-COLING', f: 'A speech model trained on human voices, adapted to barks, reached up to 70% accuracy on tasks including the context of a bark.', u: 'Machine bark reading has improved, but not solved', l: 'https://arxiv.org/abs/2404.18739' },
  mendl2010: { t: 'Mendl, Burman & Paul 2010, Proceedings of the Royal Society B', f: 'Proposed describing animal emotions on two separate dimensions: valence (pleasant to unpleasant) and arousal (calm to activated).', u: 'Arousal is judged separately from mood, so a dog lying still can still be read as highly aroused.', l: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2982018' },
  bremhorst2019: { t: 'Bremhorst et al. 2019, Scientific Reports', f: 'Using DogFACS, ears pulled forward and together were more common when dogs expected a reward; ears flattened, blinking, lips parting, jaw drop and nose licks were more common when the reward was withheld (frustration).', u: 'Helps tell excited anticipation from frustration in the face.', l: 'https://doi.org/10.1038/s41598-019-55714-6' },
  bremhorst2021: { t: 'Bremhorst et al. 2021, Animal Cognition', f: 'Replicated those facial differences with food and toys in a new group of dogs, but no single facial action reliably identified the emotion on its own.', u: 'Facial actions are weighed together and with context, never alone.', l: 'https://doi.org/10.1007/s10071-021-01532-1' },
  pedretti2022: { t: 'Pedretti et al. 2022, Scientific Reports', f: 'Nose licking rose when an attentive person was watching rather than with stress hormones; looking away and sniffing the surroundings were more common in frustration and tracked cortisol.', u: 'Lip and nose licks are treated as weak evidence of worry; looking away and sniffing add weight to frustration.', l: 'https://doi.org/10.1038/s41598-022-13566-7' },
  marx2021: { t: 'Marx et al. 2021, Scientific Reports', f: 'In 167 family dogs left alone, harsher whines with more irregular, noisy sound (non-linear phenomena) went with higher stress.', u: 'Rough, broken whines in the sound print push the reading towards stress or frustration.', l: 'https://doi.org/10.1038/s41598-021-83614-1' },
  donohue2024: { t: 'Donohue et al. 2024, Applied Animal Behaviour Science', f: 'In a survey of dog owners, dogs were most engaged by other animals on screen, especially dogs.', u: 'A TV or screen showing animals is treated as a likely trigger when she is oriented towards it.', l: 'https://doi.org/10.1016/j.applanim.2023.106151' },
  piloerection: { t: 'Expert behaviourists (e.g. P. McConnell; K. London, CAAB)', f: 'Raised hackles (piloerection) are an involuntary sign of arousal, seen with fear, surprise, excitement and frustration, not aggression in itself. Published data on hackles are limited.', u: 'Raised hackles always count as a sign of arousal; their meaning comes from the rest of the body and the context.', l: 'https://www.patriciamcconnell.com/theotherendoftheleash/piloerection-in-dogs-scared-or-just-glad-to-see-me' },
  quaranta2007: { t: 'Quaranta, Siniscalchi & Vallortigara 2007, Current Biology', f: 'Dogs wagged more to their right when they saw their owner and more to their left when they saw an unfamiliar, intimidating dog.', u: 'A wag biased to her right counts towards approach and good feelings; to her left, towards withdrawal (weak evidence, and only from behind).', l: 'https://www.nature.com/news/2007/070319/full/news070319-6.html' },
  reid2007: { t: 'Reid et al. 2007, Glasgow Composite Measure Pain Scale (short form)', f: 'A validated vet pain scale scoring demeanour, posture (comfortable to hunched or rigid), mobility (slow, reluctant, stiff) and vocal signs such as whimpering or groaning.', u: 'Posture and movement signs of discomfort trigger a gentle care note.', l: 'https://impact.ref.ac.uk/CaseStudies/CaseStudy.aspx?Id=35862' },
  gahwiler2020: { t: 'Gähwiler et al. 2020, Scientific Reports', f: 'Owner videos of dogs at New Year fireworks showed more moving about and panting than on a quiet evening, with trends towards more vocalising, blinking and hiding.', u: 'Panting, restlessness and hiding during bangs are read as fear.', l: 'https://doi.org/10.1038/s41598-020-72841-7' },
  blackwell2013: { t: 'Blackwell, Bradshaw & Casey 2013, University of Bristol', f: 'About half of interviewed owners reported at least one fear sign to noises, although only a quarter called their dog fearful of noises.', u: 'Quieter fear signs around noises are named, not dismissed.', l: 'https://www.bristol.ac.uk/news/2013/9152.html' },
  doring2009: { t: 'Döring et al. 2009, Fear-related behaviour of dogs in veterinary practice', f: 'Many dogs showed fear at the vet; fewer than half walked into the clinic calmly, and past bad experiences increased fear.', u: 'Vet, grooming and handling settings raise the prior for fear and stress.', l: 'https://epub.ub.uni-muenchen.de/31097/' },
  jacobs2018: { t: 'Jacobs et al. 2018, Preventive Veterinary Medicine (as described by J. Jacobs)', f: 'Dogs guarding a resource may stiffen or freeze, turn their body away, carry the item off or eat it faster, before any growl.', u: 'Freezing or speeding up over food or toys is read as guarding.', l: 'https://www.discovermagazine.com/your-dog-might-be-showing-signs-of-this-common-possessive-aggression-46899' },
  harris2014: { t: 'Harris & Prouvost 2014, PLOS ONE', f: 'Dogs pushed, got in between and snapped more when their owner gave affection to a realistic fake dog than to objects.', u: 'Pushing in between the owner and another animal is read as rivalry for attention.', l: 'https://doi.org/10.1371/journal.pone.0094597' },
  custance2012: { t: 'Custance & Mayer 2012, Animal Cognition', f: '15 of 18 dogs approached a person pretending to cry, mostly in a soft, submissive way, versus 6 during humming.', u: 'A soft, low approach to someone upset is read as comforting.', l: 'https://doi.org/10.1007/s10071-012-0510-1' },
  nagasawa2015: { t: 'Nagasawa et al. 2015, Science', f: 'Long mutual gazes between dogs and their owners raised oxytocin in both.', u: 'A soft, sustained gaze at her person is read as affection and bonding.', l: 'https://doi.org/10.1126/science.1261022' },
  burn2017: { t: 'Burn 2017, Animal Behaviour', f: 'Boredom in animals shows as a mix of drowsiness and restless, stimulation-seeking behaviour in monotonous settings.', u: 'Boredom needs both drowsiness and restless seeking, not stillness alone.', l: 'https://rvc-repository.worktribe.com/OutputFile/1391247' },
  sleep: { t: 'Canine sleep research (Kis et al. 2014; Bunford et al. 2018)', f: 'Dogs cycle through drowsiness, non-REM and REM sleep; twitching, paddling and soft sounds happen during REM.', u: 'Twitching or whimpering in her sleep is read as dreaming, not distress.', l: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5940857' },
  boas: { t: 'University of Cambridge BOAS research group', f: 'Healthy airways breathe quietly; snoring and snorting in flat-faced dogs are signs of airway obstruction and worth a vet check if marked.', u: 'Snorts are breathing, not talking', l: 'https://www.vet.cam.ac.uk/boas/about-boas/recognition-diagnosis' }
};

const ACC = [
  { t: 'Bark context, 6 situations (Molnár 2008)', v: 43, ch: 16.7, lab: '43%' },
  { t: 'Emotion from posture, 4 classes (Ferres 2022)', v: 65, ch: 25, lab: '60–70%' },
  { t: 'Bark tasks, speech AI (Abzaliev 2024)', v: 70, ch: null, lab: 'up to 70%' }
];
const FRENCHIE = [
  { t: 'Face', p: 'Short, flat faces move less, and people tend to read them as happy whatever they feel. Long muzzles show lip licks and tension clearly.' },
  { t: 'Tail', p: 'Docked, bobbed and screw tails carry little signal, so the app reads the rear-end wiggle instead. Sighthounds carry tails low even when relaxed.' },
  { t: 'Ears', p: 'Upright ears are neutral at rest; direction matters. Rose ears fold back at rest, and long drop ears hide position, so the app weighs them accordingly.' },
  { t: 'Coat and build', p: 'Shaggy coats hide eyes and raised hackles. Giant and heavy-coated breeds overheat easily, and drooling is normal in breeds with heavy lips.' }
]

$('accBars').innerHTML = ACC.map(a => `<div class="bar"><div class="t"><span>${a.t}</span><span>${a.lab}</span></div><div class="track"><div class="fill" style="width:${a.v}%"></div>${a.ch ? `<span class="ch" style="left:${a.ch}%" title="Chance"></span>` : ''}</div></div>`).join('');
$('frenchie').innerHTML = FRENCHIE.map(f => `<div><b>${f.t}</b><p>${f.p}</p></div>`).join('');
$('refs').innerHTML = Object.values(REFS).map(r => `<li><b>${esc(r.t)}</b><p>${esc(r.f)}</p><p class="muted">Used for: ${esc(r.u)}. <a href="${r.l}">Source</a></p></li>`).join('');


$('accBars').innerHTML = ACC.map(a => `<div class="barrow"><div class="t"><span>${a.t}</span><span>${a.lab}</span></div><div class="track"><b style="width:${a.v}%"></b>${a.ch ? `<i style="left:${a.ch}%"></i>` : ''}</div></div>`).join('');
$('frenchie').innerHTML = FRENCHIE.map(f => `<div><b>${f.t}</b><p>${f.p}</p></div>`).join('');
$('refs').innerHTML = Object.values(REFS).map(r => `<li><b>${esc(r.t)}</b><p>${esc(r.f)}</p><p class="muted small">Used for: ${esc(r.u)}. <a href="${r.l}">Source</a></p></li>`).join('');

/* ---------- Settings sheet ---------- */
/* ---------- The dog's voice: traits the owner picks shape how the dog "talks" everywhere ---------- */
const VOICE_TRAITS = [
  ['sassy', 'Sassy', 'dry wit and side-eye; unimpressed; short punchy lines'],
  ['dramatic', 'Dramatic', 'theatrical; everything is the best or worst thing ever'],
  ['sweet', 'Sweet', 'soft, affectionate, gentle and grateful'],
  ['goofy', 'Goofy', 'silly and bouncy; daft logic; easily distracted'],
  ['regal', 'Regal', 'posh and entitled; expects to be waited on'],
  ['bossy', 'Bossy', 'gives orders; impatient; runs the household'],
  ['cheeky', 'Cheeky', 'mischievous, always plotting, never sorry'],
  ['foodie', 'Food-obsessed', 'brings everything back to food and snacks'],
  ['clingy', 'Velcro', 'wants to be with the owner every second'],
  ['chill', 'Chill', 'laid-back, unbothered, low effort'],
  ['nosy', 'Nosy', 'must know everything that happens; a gossip'],
  ['grumpy', 'Grumpy', 'mild complaining; secretly soft'],
  ['brave', 'Brave', 'bold, proud guardian of the house'],
  ['worrier', 'Worrier', 'overthinks; earnest; wants reassurance'],
  ['chatty', 'Chatty', 'talks a lot in tumbling, excited sentences'],
  ['chic', 'Très chic', 'posh Parisian with a few easy French words'],
  ['dark', 'Darkly funny', 'deadpan, mock-morbid, dry wit; never jokes about real harm, illness, pain or fear']];
const VT = Object.fromEntries(VOICE_TRAITS.map(v => [v[0], v]));
const OLD_PERS = { sweet: ['sweet'], sassy: ['sassy'], dramatic: ['dramatic'], chic: ['chic'] };
function voiceOf(d) {
  d = d || {};
  const t = (Array.isArray(d.traits) && d.traits.length ? d.traits : OLD_PERS[d.pers] || ['sweet']).filter(k => VT[k]).slice(0, 4);
  return { traits: t.length ? t : ['sweet'], callsYou: String(d.callsYou || '').trim(), quirks: String(d.quirks || '').trim() };
}
function voiceBlock(d) {
  const v = voiceOf(d), P = pron(d);
  return `${v.traits.map(k => `${VT[k][1]} (${VT[k][2]})`).join('; ')}.${v.callsYou ? ` ${P.Subj} calls the owner "${v.callsYou}".` : ''}${v.quirks ? ` Owner's notes on what ${P.subj} cares about and how ${P.subj} "talks" (use as flavour, not as evidence): "${v.quirks}".` : ''}`;
}
const persVal = () => voiceOf(activeDog()).traits.join(', ');
// Short lines the app says in the dog's voice, grouped by the first trait chosen.
const VGROUP = { sassy: 'sass', grumpy: 'sass', bossy: 'sass', regal: 'posh', chic: 'posh', dramatic: 'drama', chatty: 'drama', sweet: 'sweet', clingy: 'sweet', worrier: 'sweet', goofy: 'goof', cheeky: 'goof', foodie: 'goof', nosy: 'goof', chill: 'chill', brave: 'chill', dark: 'dark' };
const LINES = {
  sass: { idle: 'Film me. I\'ll tell you what I really think.', due: (w, n) => `${w} is ${n}. I'm not reminding you twice.`, over: w => `${w} is overdue. I've noticed. Everyone's noticed.`, ok: 'Nothing due. You\'re doing fine. Don\'t let it go to your head.', food: n => `About ${n} days of food left. Plan accordingly.`,
    log: { walk: 'Walk logged. Finally.', meal: 'Dinner. Acceptable.', play: 'Fine. That was fun.', potty: 'Noted. Moving on.', groom: 'I look incredible. Obviously.' }, done: w => `${w}, done. Was that so hard?`, train: 'Practised. The treats were adequate.', weight: 'We don\'t discuss my weight. But noted.' },
  posh: { idle: 'Do film me. I shall explain myself, once.', due: (w, n) => `${w} is ${n}. Do see to it.`, over: w => `${w} is overdue. This simply won't do.`, ok: 'All in order. As it should be.', food: n => `Roughly ${n} days of provisions left. Restock, please.`,
    log: { walk: 'A promenade. Lovely.', meal: 'Dinner was served. Adequately.', play: 'A most diverting game.', potty: 'Business attended to.', groom: 'Freshly groomed. Naturally.' }, done: w => `${w}, handled. Splendid.`, train: 'Lesson complete. I was magnificent.', weight: 'One never discusses one\'s weight.' },
  drama: { idle: 'Film me! I have SO much to tell you.', due: (w, n) => `${w} is ${n}! I simply cannot cope if we forget.`, over: w => `${w} is OVERDUE. This is a catastrophe.`, ok: 'Nothing due! A miracle! Best day ever!', food: n => `Only ${n} days of food left. I'll waste away!`,
    log: { walk: 'The best walk of my entire life.', meal: 'Food! At last! I was fading!', play: 'Greatest game ever played.', potty: 'A triumph.', groom: 'I am reborn. Gorgeous.' }, done: w => `${w}, done! We survived!`, train: 'I was a genius. Tell everyone.', weight: 'Weighed?! The indignity.' },
  sweet: { idle: 'Film me and I\'ll tell you how I\'m feeling.', due: (w, n) => `${w} is ${n}. Thank you for looking after me.`, over: w => `${w} is a little overdue. Can we do it soon?`, ok: 'Everything\'s done. Thank you for taking such good care of me.', food: n => `About ${n} days of food left. Just letting you know.`,
    log: { walk: 'Thank you for my walk.', meal: 'Yum. Thank you.', play: 'That was so fun. Again soon?', potty: 'All done. Good me.', groom: 'I feel so fresh.' }, done: w => `${w}, done. Thank you.`, train: 'Did I do well? I tried so hard.', weight: 'Thank you for checking on me.' },
  goof: { idle: 'Film me! Wait, is that a snack? Film me anyway.', due: (w, n) => `${w} is ${n}. Are there treats involved?`, over: w => `${w} is overdue. I forgot too. We're a team.`, ok: 'Nothing due! Snack time?', food: n => `About ${n} days of food left. This is very important.`,
    log: { walk: 'WALK! I smelled 400 things.', meal: 'Gone in four seconds. More?', play: 'Again! Again! Again!', potty: 'Nailed it.', groom: 'Who is this gorgeous dog?' }, done: w => `${w}, done! Treat?`, train: 'I did the thing! Where\'s my treat?', weight: 'Is the scale edible?' },
  chill: { idle: 'Film me if you like. No pressure.', due: (w, n) => `${w} is ${n}. No rush. Well, a bit of rush.`, over: w => `${w} is overdue. Whenever suits. Soon, ideally.`, ok: 'Nothing due. Let\'s nap.', food: n => `About ${n} days of food left. Worth sorting.`,
    log: { walk: 'Nice walk.', meal: 'Good food.', play: 'That was alright, actually.', potty: 'Done.', groom: 'Looking good.' }, done: w => `${w}, sorted.`, train: 'Did it. Nap now?', weight: 'Cool.' }
};
LINES.dark = { idle: 'Film me. I\'ll tell you what I\'m really thinking. You may not like it.', due: (w, n) => `${w} is ${n}. I\'d remind you myself, but: no thumbs.`, over: w => `${w} is overdue. I\'m not keeping score. I\'m keeping score.`, ok: 'Nothing due. Suspicious. Enjoy it while it lasts.', food: n => `About ${n} days of food left. After that, it\'s every dog for herself.`,
  log: { walk: 'Walk logged. Another lamppost, conquered.', meal: 'Dinner. Gone. Like my hopes of seconds.', play: 'Played. Now I stare into the void until the next ball.', potty: 'Done. You\'re welcome, grass.', groom: 'Groomed. I look expensive now.' }, done: w => `${w}, done. We live to fight another day.`, train: 'Practised. I\'m in it for the treats, not the glory.', weight: 'Weighed. The number stays between me and the scales.' };
const lines = d => LINES[VGROUP[voiceOf(d).traits[0]]] || LINES.sweet;
const dogName = () => (activeDog() && activeDog().name) || '';
let openSheetId = null;
function openSheetById(id) { $('toast').hidden = true; if (isPageSheet(id)) return sheetAsPage(id); if (openSheetId && openSheetId !== id) $(openSheetId).classList.remove('on'); openSheetId = id; $(id).classList.add('on'); $('scrim').classList.add('on'); }
function closeSheets() { for (const el of document.querySelectorAll('.sheet.on')) el.classList.remove('on'); $('scrim').classList.remove('on'); openSheetId = null; }
for (const b of document.querySelectorAll('.sheet [data-close]')) b.addEventListener('click', closeSheets);
const openSheet = () => openSheetById('sheet');
const closeSheet = closeSheets;
$('setBtn').addEventListener('click', openSheet);
$('sheetClose').addEventListener('click', closeSheet);
$('scrim').addEventListener('click', closeSheet);

/* ---------- Voice ---------- */
// Natural voices first: Claude's own voices in the Claude app; elsewhere the device's Premium/Enhanced voices.
const FEMALE = ['serena','kate','stephanie','moira','karen','samantha','tessa','fiona','martha','catherine','allison','ava','susan','zoe','nicky','victoria','google uk english female','google us english','microsoft sonia','microsoft libby','microsoft aria','microsoft jenny','microsoft emily','microsoft natasha','microsoft hazel','microsoft zira'];
const CLAUDE_VOICES = [['airy','Airy'],['buttery','Buttery'],['glassy','Glassy'],['rounded','Rounded']];
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
const quality = v => /premium/i.test(v.voiceURI + v.name) ? 2 : /enhanced|neural|natural/i.test(v.voiceURI + v.name) ? 1 : 0;
function deviceVoices() {
  if (!synth) return [];
  const all = (synth.getVoices() || []).filter(v => /^en/i.test(v.lang));
  const fem = all.filter(v => FEMALE.some(k => v.name.toLowerCase().startsWith(k)));
  return fem.sort((a, b) => quality(b) - quality(a) || FEMALE.findIndex(k => a.name.toLowerCase().startsWith(k)) - FEMALE.findIndex(k => b.name.toLowerCase().startsWith(k))).slice(0, 5);
}
let voiceOpts = [];
function renderVoices() {
  if (natOK) {
    const g = dogGender(), d = activeDog() || {}, P = pron(d);
    const group = (gg, title) => `<div class="small muted" style="font-weight:700;margin:10px 0 2px">${title}</div>` + NAT_LIST.filter(v => v.g === gg).map(v => `<div class="vrow"><label><input type="radio" name="nat${gg}" value="${v.id}"${natVoiceFor(gg) === v.id ? ' checked' : ''}><span>${v.name} <span class="small muted">${v.accent}</span></span></label><button type="button" data-nat="${v.id}">Play</button></div>`).join('');
    $('voices').innerHTML = group('f', 'For girls') + group('m', 'For boys') + '<p class="small muted" id="natStatus" style="margin:8px 0 0"></p>';
    $('voiceNote').textContent = `Free, natural voices that run on this phone. ${d.name ? esc(d.name) + ' uses' : 'Your dog uses'} the ${g === 'm' ? 'boys\'' : 'girls\''} voice because ${P.subj}'s a ${g === 'm' ? 'boy' : 'girl'}. Each voice downloads once (about 60 MB, plus 30 MB the very first time), then works offline.`;
    natCached(natVoiceFor(g)).then(ok => { if (ok && !natPrep[natVoiceFor(g)]) setNatStatus(`${natName(natVoiceFor(g))} is ready on this phone.`); });
    $('acts').hidden = !lastResult;
    return;
  }
  if (tts) voiceOpts = CLAUDE_VOICES.map(([id, l]) => ({ engine: 'claude', id, label: l, note: 'Claude voice' }));
  else voiceOpts = deviceVoices().map(v => ({ engine: 'device', id: v.name, label: v.name.replace(/\s*\(.*\)/, ''), note: ['Standard', 'Enhanced', 'Premium'][quality(v)] }));
  let pref = store.get('voice', null);
  if (!pref || !voiceOpts.some(o => o.engine === pref.engine && o.id === pref.id)) pref = voiceOpts[0] ? { engine: voiceOpts[0].engine, id: voiceOpts[0].id } : null;
  if (pref) store.set('voice', pref);
  $('voices').innerHTML = voiceOpts.map((o, i) => `<div class="vrow"><label><input type="radio" name="voice" id="voice-${i}" value="${i}"${pref && o.engine === pref.engine && o.id === pref.id ? ' checked' : ''}><span>${esc(o.label)} <span class="small muted">${o.note}</span></span></label><button type="button" data-i="${i}">Play</button></div>`).join('');
  const n = $('voiceNote');
  if (!voiceOpts.length) n.textContent = 'No voices available in this view; translations still show as text.';
  else if (tts) n.textContent = 'Claude\'s natural voices aren\'t labelled male or female. Tap Play and pick the one you like; it\'s remembered.';
  else if (!voiceOpts.some(o => o.note !== 'Standard')) n.textContent = 'These are your phone\'s basic voices. For a far more natural one, download a Premium voice (Serena or Kate are good) in iPhone Settings → Accessibility → Spoken Content → Voices → English, then reopen this page.';
  else n.textContent = 'Premium voices sound most natural. Your choice is remembered.';
  $('acts').hidden = !lastResult;
}
$('voices').addEventListener('change', e => {
  if (e.target.name === 'natf' || e.target.name === 'natm') { const gg = e.target.name.slice(3); store.set('nat_' + gg, e.target.value); if (gg === dogGender()) natPrepare(e.target.value, true).catch(() => {}); return; }
  const o = voiceOpts[+e.target.value]; if (o) store.set('voice', { engine: o.engine, id: o.id }); });
$('voices').addEventListener('click', e => {
  const nb = e.target.closest('button[data-nat]');
  if (nb) { primeAudio(); speakWith({ engine: 'natural', id: nb.dataset.nat }, `Bonjour! I'm ${dogName() || 'your Frenchie'}, and this is how I'll sound.`); return; }
  const b = e.target.closest('button[data-i]'); if (!b) return; const o = voiceOpts[+b.dataset.i]; speakWith(o, `Bonjour! I'm ${dogName() || 'your Frenchie'}, and this is how I'll sound.`); });
// iOS: a silent <audio> clip, started from a tap, moves the page's audio into "playback" mode,
// which can stop the ring/silent switch muting speech. Harmless elsewhere.
const SILENT = 'data:audio/wav;base64,UklGRvQHAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YdAHAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
let primeEl = null;
let natPlaying = false;
function primeAudio() { try { if (natPlaying) return; if (!primeEl) { primeEl = new Audio(SILENT); primeEl.setAttribute('playsinline', ''); } if (primeEl.src !== SILENT) primeEl.src = SILENT; primeEl.currentTime = 0; const p = primeEl.play(); if (p && p.catch) p.catch(() => {}); } catch {} }
const CHIME = 'data:audio/wav;base64,UklGRoBnAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YVxnAAAAAAgAHwBCAG0AmgDDAOAA7ADiAMAAhQAzAM//XP/l/nP+D/7D/Zj9lf29/RH+kP41//X/xQCZAWICEAOWA+gD/APOA1wDqwLCAa4Agf9L/iH9GPxE+7T6dvqR+gj71vvy/E3+0/9qAfoCaQSdBYAGAAcSB7AG3AWhBBADPwFL/1P9dvvV+Y34tfde95L3UfiT+Uf7U/2a//YBQgRYBhQIWAkLCiAKkAlhCKIGbQTjAS3/c/zk+ar36/XG9FH0l/SY9Uj3jflH/Ez/aQJxBS4IdQodDAkNJg1uDOkKrQjaBZwCJf+t+2v4lfVc8+fxT/Gi8d/y9vTI9yr76P7FAocG7QnADNAO+A8jEEoPdg3CClYHaAM1//76CveY8+PwGO9Y7rLuJfCd8vb1+/lv/goDhAeTC/UOcBHaEhgTIhIGEOAM4QhGBFr/aPrB9bLxfu5a7G3ryets7T/wGPS8+OL9OANpCCINFBH9E6wVAxb4FJgSBg95CjcFlP/p+ZH04+8t7K3pjujm6LPq2+0v8m33Qf1PAzcJmQ4cE3cWcBjlGMkXLBU0ER8MOgbk/4H5ePMs7vLpEee85Qrm++dz6z3wDvaN/FAD7Qn4Dw8V3hglG7wblhrCF2oT0Q1OB0gAMfl48ovsy+eH5PfiNuNF5QbpQO6h9Mb7OwOLCkAR7BYyG8sdih5fHVkapxWPD3MIwQD3+I7xAOu55Q7iPuBq4JHiluY67Cbz7PoQAxMLcRKzGHMdYSBMISIg8RzpF1kRqAlOAdP4vPCN6bvjp9+T3aXd4N8i5CvqnPEA+tEChAuKE2QaoB/oIgQk3yKIHzIaLhPsCu4BxPgA8DDo0+FR3fba6toy3azhFOgG8AT5fQLeC40U/xu5IV4lsCaWJR8ifxwOFUAMoQLM+Fzv6ub/3w3bZtg32IfaNN/25WPu9vcWAiIMehWEHb8jxCdQKUcotSTSHvcWog1nA+j4ze665UDe6dgR1tjVQtgn3TvkCe0G95EBAgyxFQMedCSdKDoqNCmaJaYfuRdRDgUEe/la70Xmzd5q2XHWEtZS2A7d+OOi7ID29QBZCwcVYh3mIyso6ykNKZ0l0x8NGMcOlgQd+gPw6+Zm3+vZ09ZO1mXY9ty34zzs/fVbALMKXhTCHFgjuCebKeQoniX+H18YOw8kBb76rPCR5/7fbdo2143We9ji3Hrj2ut79cT/Dgq2EyIcyiJEJ0kpuSicJSYgrxitD7EFXftT8TboluDv2prXzNaS2M/cP+N66/30Lv9rCRATghs7Is8m9SiLKJglTCD7GBwQOwb5+/nx2ugv4XLbANgO16zYv9wH4x3rgPSb/skIahLjGqwhWiagKFwokiVvIEUZiBDDBpT8nfJ96cfh9ttm2FHXyNiy3NHiwuoG9An+KQjFEUQaHSHjJUooKyiKJZAgjRnyEEkHLv1A8yDqX+J63M7Yltfm2KfcnuJq6o/zef2KByIRphmOIGwl8if5J38lriDSGVkRzAfF/eLzwur34v7cN9nd1wbZn9xt4hTqGvPs/O0GfxAIGf8f9CSZJ8QnciXJIBQavhFOCFr+gvRj64/jg92h2SXYKNmY3D/iwemn8mH8UgbeD2sYbx97JD8njSdjJeIgVBohEswI7v4g9QPsJuQJ3gzab9hM2ZXcFOJx6Tby1/u5BT4PzhffHgIk4yZVJ1Il+SCRGoESSQl//771ouy95I7eeNq72HLZk9zr4SPpyPFQ+yEFnw4yF1AeiCOGJhsnPiUNIcwa3hLDCQ4AWvZA7VTlFN/l2gfZmtmU3MTh2Ohd8cv6iwQBDpYWwB0NIygm4CYpJR8hBBs5EzwKmwD09t7t6+Wb31LbVtnE2ZfcoOGP6PTwSfr3A2UN+xUxHZIiySWiJhElLyE6G5ITsQonAY33eu6B5iHgwdul2fDZnNx+4UjojfDI+WQDygxhFaEcFiJoJWMm9yQ8IW0b6BMlC7EBJPgV7xfnqOAw3PbZHdqj3F/hBOgo8En50wIwDMgUEhyaIQclIybcJEchnhs8FJYLOQK6+LDvrOcv4aDcSNpN2q3cQuHC58bvzfhEApcLLxSDGx0hpCThJb4kUCHMG40UBQy+Ak75SfBB6LbhEd2c2n7auNwn4YPnZ+9T+LcBAAuXE/QaoCBBJJ0lnyRWIfgb3BRyDEID4Pnh8NXoPeKD3fHasdrG3A/hR+cJ79r3LAFqCgATZRojIN0jWCV9JFohIhwoFdwMxANx+njxaenE4vXdR9vl2tbc+eAM567uZPeiANYJahLXGaUfdyMRJVokXSFKHHIVRQ1EBAH7DvL86UvjZ96e2xvb59zl4NTmVe7w9hoAQgnVEUkZJx8RI8okNSRdIW8cuhWrDcIEj/uj8o/q0+Pb3vbbU9v73NPgnub/7X/2lf+xCEARuxioHqoigCQOJFohkRwAFg4OPQUb/DfzIeta5E/fUNyM2xHdxOBr5qvtD/YR/yAIrRAtGCoeQiI2JOUjViGyHEMWcA63BaX8yfOy6+Hkw9+q3MfbKN234DrmWe2i9Y/+kQcaEKAXqx3aIeojuyNQIdAcgxbPDi8GLv1a9EPsaOU44AbdA9xC3azgC+YK7Tb1D/4EB4kPExcsHXAhnSOPI0gh7BzCFiwPpQa1/ev00+zv5a3gYt1B3F3do+Df5bzszfSQ/XgG+A6HFq0cBiFOI2EjPSEGHf4Whw8ZBzv+efVi7XXmI+G/3YHcet2c4LXlcexm9BP97gVoDvsVLRybIP8iMiMxIR0dOBfgD4oHvv4H9vDt/OaZ4R7ewdyZ3ZjgjeUp7AH0mfxkBdoNcBWuGzAgriIBIyMhMx1wFzYQ+gdB/5P2fu6C5w/ifd4D3brdleBn5eLrnvMg/N0ETA3lFC8bxB9cIs4iEyFGHaUXihBoCMH/HvcL7wjohuLd3kfd3N2V4ETlnus+86n7VwTADFsUrxpYHwoimiIBIVcd2BfcENQIPwCo95fvjuj94j7fi90A3pbgIuVc69/yM/vTAzQM0RMwGusetiFlIu0gZh0JGCwRPQm8ADD4IvAT6XTjn9/R3SbemeAD5Rzrg/LA+lADqgtIE7EZfR5hIS4i1yBzHTgYehGlCTcBt/is8Jjp7OMC4BjeTt6f4Obk3uoo8k/6zgIhC8ASMhkPHgsh9SHAIH4dZRjFEQsKsAE9+TbxHepj5GXgYN533qbgy+Sj6tDx3/lPApkKOBKzGKEdtCC7IaYghx2PGA8SbgooAsH5vvGh6tvkyOCq3qHer+Cy5GrqevFy+dABEgqxETQYMh1cIIAhiyCOHbcYVhLQCp4CRPpG8iXrU+Ut4fTezt664JvkMuom8Qb5VAGMCSsRtRfDHAQgRCFvIJMd3hibEjALEgPF+s3yqOvL5ZHhQN/73sfgh+T96dTwnPjZAAgJpRA3F1Qcqx8GIVEglh0CGd4SjQuEA0X7UvMr7EPm9+GN3yrf1uB05MrphPA0+F8AhAggELgW5BtQH8cgMSCXHSQZHxPpC/UDxPvX863suuZd4trfW9/m4GPkmuk28M736f8CCJwPOhZ0G/UehyAPIJYdRBleE0MMZARB/Fr0L+0y58PiKeCN3/jgVORr6ervavdz/4IHGQ+9FQQbmh5FIOwflB1iGZsTmgzRBL383fSx7arnKuN54MDfDOFH5D7poO8I9/7+AgeWDj8Vkxo9HgMgxx+PHX4Z1RPwDDwFN/1f9THuIuiS48ng9d8i4T3kE+lZ76j2i/6EBhQOwhQjGuAdvx+hH4kdmBkOFEQNpgWw/d/1se6a6PrjG+Er4DnhNOTr6BPvSfYa/gcGlA1GFLIZgx16H3kfgR2wGUUUlQ0OBif+XvYx7xHpYuRt4WLgUuEt5MToz+7t9ar9iwUUDckTQRkkHTQfUB93HcYZeRTlDXQGnf7d9q/vienK5MDhm+Bs4SfkoOiO7pL1PP0RBZUMTRPQGMUc7R4mH2sd2hmsFDMO2AYR/1r3LvAA6jPlFOLV4InhJOR96E7uOfXQ/JgEFgzSEmAYZhylHvoeXh3sGdwUfw46B4T/1ver8HfqnOVp4hDhpuEi5FzoEO7i9Gb8IASZC1cS7xcGHFwezB5PHf0ZCxXJDpsH9f9Q+Cjx7uoG5r7iTOHF4SPkPujU7Y30/fuqAx0L3RF+F6YbEx6eHj4dCxo3FREP+gdkAMr4pPFk62/mFeOJ4ebhJOQh6JvtOvSV+zUDogpjEQ0XRRvIHW4eLB0YGmIVVw9XCNIAQvkf8trr2eZr48jhCOIo5AboY+3p8zD7wgInCuoQnBbkGnwdPB4YHSMaixWbD7IIPwG6+ZnyUOxD58PjB+Is4i7k7ect7ZrzzPpQAq4JcRArFoIaMB0KHgMdLBqyFd0PDAmqATD6E/PF7K3nG+RI4lHiNeTW5/nsTPNq+t8BNgn5D7sVIBriHNYd7BwzGtcVHhBjCRMCpPqL8zvtF+hz5Inid+I+5MDnx+wA8wn6bwG/CIEPShW+GZQcoR3THDga+hVcELkJewIY+wP0r+2C6M3kzOKf4kjkreeX7LbyqvkCAUkICg/aFFsZRRxrHbkcPBobFpkQDQriAor7evQk7uzoJuUP48jiVOSb52jsbvJN+ZUA1AeUDmoU+Bj2GzQdnhw+GjoW0xBgCkcD+/vw9JjuVumB5VTj8uJi5IvnPOwo8vL4KgBgBx4O+hOVGKYb+xyBHD4aWBYMEbAKqgNr/Gb1C+/B6dvlmeMe43HkfecR7OTxmPjB/+0GqQ2KEzEYVRvCHGMcPRpzFkMR/woMBNr82vV+7yvqNubf40rjguRx5+nrofFA+Fn/ewY1DRsTzhcDG4ccQxw6Go0WeBFMC2wER/1O9vDvleqS5ibkeOOU5Gbnwuth8en38v4KBsIMrBJqF7EaTBwiHDUapRarEZcLygSz/cD2YvD/6u7mbuSo46jkXeec6yLxlPeN/psFTww9EgYXXhoQHP8bLxq8Ft0R4QsnBR3+MvfU8GrrSue25NjjveRW53nr5fBB9yn+LAXdC88RohYLGtIb3BsnGtAWDRIpDIMFh/6i90Tx1Oum5wDlCuTT5FDnWOup8PD2x/2/BGwLYBE+FrcZlBu3Gx4a4xY7Em8M3QXv/hL4tfE97APoSuU85OvkTOc463DwoPZm/VME+wrzENoVYxlUG5AbExr0FmcSsww1BlX/gPgk8qfsYOiU5XDkBeVK5xrrOPBS9gb96AOMCoYQdhUOGRQbaRsHGgQXkRL2DIsGuv/u+JPyEO2+6ODlpeQg5Unn/uoC8Ab2qfx/Ax0KGRASFbkY0xpAG/kZEhe6EjcN4QYdAFr5AfN67RvpLOba5DzlSufj6s7vu/VM/BYDrwmsD64UYxiRGhYb6RkeF+ESdg00B4AAxvlv8+Pteel55hHlWeVM58rqm+9y9fH7rwJCCUAPSRQNGE8a6xrZGSgXBhOzDYYH4QAw+tzzS+7X6cbmSeV45VDns+pq7yv1mPtJAtYI1Q7lE7cXCxq/GscZMRcpE+8N1gdBAZn6SPS07jXqFOeC5ZjlVeed6jvv5fRA++QBawhqDoETYBfHGZIasxk5F0sTKQ4lCJ8BAvu09Bzvk+pi57vlueVc54nqDu+h9On6gQEBCAAOHhMJF4MZZBqeGT4XaxNhDnII/AFp+x/1hO/x6rHn9uXc5WXnd+ri7l70lPofAZgHlg26ErEWPRk0GogZQxeJE5gOvghYAs/7ifXr70/rAOgx5gDmb+dn6rjuHfRA+r4ALwctDVYSWhb3GAQacBlFF6YTzQ4ICbICNPzy9VLwrutQ6G3mJOZ651fqkO7e8+75XgDIBsQM8xECFrAY0hlXGUcXwRMAD1AJCwOY/Fr2ufAM7KDoquZK5obnSupp7qHznvkAAGEGXAyQEaoVaRigGT0ZRhfbEzIPlwljA/r8wvYf8Wrs8Ojo5nLmlOc+6kTuZfNP+aP//AX0Cy0RUhUhGG0ZIhlEF/MTYg/cCbkDXP0p94XxyexB6Sbnmuak5zTqIO4q8wH5R/+XBY4LyhD5FNgXORkFGUEXCRSRDyAKDgS8/Y/36vEn7ZPpZufD5rXnK+r+7fLytfjt/jQFKAtoEKEUjxcDGecYPBceFL4PYgphBBv+9PdP8oXt5Omm5+3mx+cj6t7tuvJr+JP+0QTCCgYQSBRFF80YyBg2FzEU6Q+jCrMEef5Z+LPy4+026ubnGefa5x7qv+2F8iL4O/5wBF0KpA/vE/sWlxioGC8XQxQTEOIKAwXW/rz4F/NB7ojqKOhF5+7nGeqi7VHy2vfl/Q8E+QlCD5cTsRZfGIcYJhdTFDsQHwtSBTL/H/l685/u2+pp6HLnBOgW6oftHvKU94/9sAOWCeEOPhNmFicYZRgcF2IUYRBbC6AFjf+A+d3z/e4t66zooecb6BXqbe3u8U/3O/1SAzMJgQ7lEhoW7RdBGBAXbxSGEJYL7AXm/+H5P/Ra74Dr7+jQ5zToFepU7b7xDPfo/PQC0QggDowSzxWzFx0YBBd6FKoQzws3Bj0AQfqh9Lfv0+sz6QDoTegW6j3tkfHK9pf8mAJwCMANMxKCFXkX9xf1FoUUyxAGDIEGlACg+gL1FPAm7HfpMeho6BjqKO1k8Yr2R/w9AhAIYQ3bETYVPRfQF+YWjRTsEDwMyQbqAP76YvVx8HrsvOli6IPoHOoU7TrxS/b4++MBsAcCDYIR6RQBF6kX1RaVFAsRcAwPBz4BW/vC9c3wzewB6pXooOgi6gHtEPEO9qr7igFSB6MMKRGcFMUWgBfEFpsUKBGjDFUHkQG3+yH2KvEh7UbqyOi+6Cjq8Ozp8NL1XvsyAfQGRQzREE8UhxZXF7EWnxREEdUMmAfkARL8f/aG8XTtjer96N3oMOrh7MLwmPUT+9wAlwbnC3gQARRKFi0XnBaiFF4RBA3bBzQCbPzd9uHxyO3T6jHp/eg66tLsnvBf9cr6hgA6BooLIBC0EwsWAReHFqQUdxEzDRwIhALF/Dr3PPIc7hrrZ+ke6UTqxux78Cf1gfoyAN8FLQvID2YTzBXVFnEWpRSPEWANXAjSAh39l/eX8m/uYeud6UHpUOq67Fnw8fQ7+t//hAXRCnAPFxOMFagWWRakFKURiw2aCB8Ddf3y9/Lyw+6p69XpZOld6rDsOPC99PX5jf8rBXYKGQ/JEkwVehZAFqIUuRG2DdcIawPL/U34TPMX7/HrDOqI6Wvqp+wZ8Ir0sfk8/9IEGwrBDnsSDBVMFiYWnhTNEd4NEgm2AyD+p/il82rvOexF6q3peuqg7PzvWPRu+ez+egTACWoOLBLLFBwWCxaaFN4RBQ5MCf8DdP4B+f/zvu+B7H7q0umL6prs4O8o9Cz5nf4jBGcJEw7eEYkU7BXwFZQU7xErDoUJRwTH/lr5WPQR8Mrst+r56ZzqlezF7/nz7PhQ/s0DDgm8DY8RSBS7FdMVjRT+EVAOvQmOBBn/sfmw9GTwE+3x6iHqr+qS7Kzvy/Ot+AP+eAO1CGYNQBEFFIoVtRWEFAwScw7zCdQEav8J+gj1t/Bc7SzrSerD6pDslO+f82/4uP0kA10IEA3xEMMTVxWWFXsUGBKUDicKGAW6/1/6X/UK8abtZ+tz6tjqj+x+73TzM/hu/dACBgi6DKIQgBMkFXYVcBQjErQOWwpcBQcAtPq29V3x7+2j653q7uqP7GjvS/P49yX9fgKvB2UMVBA8E/EUVRVkFC0S0w6NCp0FVQAJ+wz2sPE57t/ryOoF65HsVe8j87733fwtAloHEAwFEPkSvBQ0FVcUNhLxDr0K3gWiAF37YvYC8oPuHOz06h3rlOxC7/zyhveW/NwBBAe8C7YPtRKHFBEVSRQ9Eg0P7AodBu0AsPu39lTyze5Z7CDrNuuY7DHv1/JO91H8jQGwBmcLaA9xElIU7hQ6FEMSKA8aC1wGOAEC/Az3pvIX75bsTetQ653sIe+z8hn3Dfw+AVwGFAsZDywSHBTJFCoUSBJBD0cLmQaBAVP8YPf48mHv1Ox762rro+wS75Dy5PbK+/EACQbACssO5xHlE6QUGRRLEloPcgvUBsoBpPy090nzq+8S7arrhuur7AXvb/Kx9oj7pAC3BW0KfA6jEa4TfhQGFE4ScA+cCw8HEQL0/Af4mvP171Ht2euj67Ts+e5O8n/2R/tZAGUFGwouDl4RdxNYFPMTTxKGD8ULSAdXAkL9Wfjr8z/wkO0J7MHrvezu7jDyTvYH+w4AFQXJCeANGBE+EzAU3xNPEpoP7AuAB5wCkP2r+Dz0ifDP7Tns3+vI7OTuEvIf9sn6xv/FBHgJkg3TEAYTCBTJE04SrQ8SDLcH4ALd/fz4jPTU8A/uauz/69Ts3O728fH1jPp9/3UEJwlFDY0QzRLfE7MTSxK/DzcM7AcjAyn+TPnb9B7xT+6c7B/s4ezV7tvxxPVQ+jb/JwTWCPcMSBCUErUTnBNIEtAPWwwgCGUDdP6c+Sv1aPGP7s7sQOzv7M/uwvGY9RX67/7ZA4YIqgwCEFoSixODE0MS3w99DFQIpQO+/uv5evWy8c/uAe1i7P7syu6p8W712/mq/o0DNwhdDLwPHxJgE2oTPhLtD54MhQjlAwf/OfrI9fzxEO807YXsDu3G7pLxRfWi+WX+QQPoBxAMdw/lETQTUBM3EvoPvgy2CCMEUP+H+hf2RvJR72jtqOwf7cTufPEd9Wv5Iv71ApoHxAsxD6oRCBM1Ey8SBhDcDOUIYQSX/9T6ZPaP8pLvnO3N7DHtwu5n8fb0Nfng/asCTAd4C+sObxHbEhoTJhIQEPoMFAmdBN7/IPuy9tny0+/R7fLsRO3C7lTx0PQA+Z79YgL/BiwLpQ4zEa4S/RIcEhoQFg1BCdgEIgBs+//2IvMU8AbuF+1Y7cPuQvGs9Mz4Xv0ZArIG4ApfDvcQgBLgEhISIhAxDWwJEgVnALf7S/dr81bwO+4+7Wztxe4w8Yn0mfgf/dEBZgaVChkOuxBREsISBhIpEEoNlwlLBaoAAfyX97Tzl/Bx7mXtgu3I7iHxZ/Rn+OH8igEbBkoK0w1/ECISoxL5ES8QYw3BCYMF7QBK/OL3/fPZ8KjujO2Z7czuEvFH9Df4o/xEAdEF/wmODUIQ8xGDEusRNBB6DekJuQUvAZP8LfhG9Bvx3u617bDt0e4E8Sf0CPhn/P8AhwW1CUgNBhDCEWMS3BE4EJANEArvBW8B2/x4+I70XPEV793tyO3X7vjwCfTa9yz8ugA9BWwJAw3JD5IRQRLMETsQpQ02CiMGrwEi/cL41vSe8U3vB+7h7d7u7PDs86338vt3APQEIgm9DIwPYREfErwRPBC5DVsKVwbuAWj9C/ke9eDxhO8x7vvt5u7i8NDzgfe5+zQArATZCHgMTg8vEf0RqhE9EMwNfgqJBiwCrf1U+Wb1IvK871zuFu7v7tnwtfNW94H78/9lBJEIMwwRD/0Q2hGYET0Q3Q2hCroGaQLy/Zz5rfVj8vXvh+4x7vnu0fCb8yz3Svuz/x4ESQjuC9MOyxC2EYUROxDuDcIK6galAjb+5Pn09aXyLfCz7k3uBO/K8IPzBPcU+3P/2AMBCKkLlg6YEJERcBE5EP0N4goZB98Cef4r+jr25/Jm8N/uau4P78Twa/Pc9t/6NP+TA7oHZAtYDmUQbBFbETUQDA4BC0cHGQO7/nH6gfYp85/wDO+I7hzvv/BV87b2q/r1/k8DcwcgCxoOMhBGEUYRMRAZDh8LdAdSA/3+t/rH9mrz2PA576buKu+78EDzkfZ5+rj+CwMtB9wK3A3+DyARLxErECUOPAugB4oDPf/8+gz3rPMR8Wbvxe4477jwLPNt9kf6fP7IAucGmAqeDcoP+RAYESUQMA5YC8sHwQN9/0H7Ufft80vxlO/l7kjvtvAZ80r2FvpA/oUCogZUCmANlg/REAARHhA6DnML9Af3A7z/hfuW9y/0hfHD7wbvWO+18AfzKPbm+Qb+RAJdBhEKIg1hD6kQ5xAVEEMOjAsdCCwE+v/I+9v3cPS+8fLvJ+9p77Xw9vIH9rj5zP0DAhkGzQnkDCwPgRDNEAwQSw6lC0QIYAQ3AAv8H/ix9PjxIfBI73vvtvDm8uj1ivmU/cIB1QWKCaYM9w5YELMQAhBSDrwLawiTBHMATfxi+PL0MvJR8Grvju+48NjyyfVe+Vz9gwGSBUgJaAzCDi4QmBD3D1gO0guQCMUErwCP/KX4MvVt8oHwje+h77vwyvKr9TL5Jf1EAVAFBgkqDIwOBBB8EOwPXQ7oC7UI9wTqAM/86Phz9afysfCx77bvv/C98o/1B/nv/AcBDgXECO0LVg7aD2AQ3w9hDvwL2AgnBSMBEP0q+bP14fLi8NXvy+/E8LHyc/Xe+Lr8yQDMBIIIrwsgDq8PQxDSD2QODwz6CFYFXQFP/Wz58/Ub8xPx+e/g78rwp/JZ9bX4hvyNAIwEQQhxC+oNhA8lEMMPZg4hDBsJhAWVAY79rfkz9lbzRPEe8Pfv0PCd8kD1jvhT/FIASwQACDQLtA1YDwcQtA9nDjMMPAmxBcwBzP3u+XL2kPN18UTwDvDY8JTyJ/Vn+CH8FwAMBL8H9gp9DSwP6A+kD2cOQwxbCd0FAwIJ/i/6svbL86fxavAm8ODwjPIQ9UL48Pve/80Dfwe5CkcNAA/ID5QPZg5SDHkJCQY4Akb+bvrx9gX02fGQ8D/w6fCG8vn0Hfi/+6X/jgM/B3wKEA3TDqgPgg9kDmAMlgkzBm0Cgv6u+jD3P/QL8rfwWPDz8IDy5PT695D7bP9QAwAHPwrZDKYOhw9wD2IObQyyCVwGoQK9/u36bvd69D7y3/By8P7we/LQ9Nf3Yfs1/xMDwQYCCqMMeA5mD10PXg56DM0JhQbUAvf+K/us97T0cPIG8YzwCvF38rz0tvc0+/7+1wKCBsYJbAxLDkQPSg9aDoUM6AmsBgYDMf9p++r37vSj8i/xqPAW8XTyqvSV9wf7yP6bAkQGiQk1DB0OIg81D1UOjwwBCtIGNwNq/6b7KPgo9dbyV/HD8CTxcvKY9Hb32/qT/l8CBwZNCf4L7g0ADyAPTw6ZDBkK+AZoA6L/4/tl+GL1CfOA8eDwMvFw8oj0V/ew+l7+JQLKBREJxwvADdwOCw9IDqEMMAodB5cD2v8f/KL4nPU886rx/fBA8XDyePQ594b6K/7rAY0F1QiQC5ENuQ70DkEOqQxHCkAHxgMQAFr83/jW9XDz0/Ea8VDxcPJq9B33Xfr4/bIBUAWaCFkLYg2VDt0OOA6wDFwKYwf0A0YAlfwb+Q/2o/P98TjxYPFy8lz0Afc1+sb9eQEVBV8IIgszDXAOxg4vDrUMcAqFByEEewDQ/Ff5SfbX8yjyV/Fx8XTyT/Tm9g76lf1BAdkEJAjrCgMNSw6uDiUOugyECqUHTQSwAAn9kvmC9gr0U/J28YLxd/JE9Mz26Pll/QoBnwTpB7QK1AwmDpUOGg6+DJYKxQd4BOQAQ/3N+bv2PvR+8pbxlfF68jn0s/bC+TX90wBkBK8HfQqkDAAOew4PDsEMqArkB6IEFwF7/Qj69PZy9KnytvGo8X/yL/Sb9p75Bv2dACoEdAdHCnQM2g1hDgMOxAy5CgIIzARJAbP9Qvot96X01PLW8bvxhPIm9IT2evnZ/GgA8QM7BxAKRAyzDUcO9g3FDMgKHwj0BHsB6/18+mX32fQA8/fxz/GL8h30bvZY+az8MwC4AwEH2gkUDIwNLA7oDcYM1wo7CBwFqwEh/rX6nvcN9SzzGfLk8ZLyFvRZ9jb5f/wAAIADyAajCeMLZQ0QDtoNxgzlClcIQwXbAVj+7vrW90H1WPM78vrxmfIP9ET2FflU/M3/SAOPBm0Jsws+DfQNyw3FDPIKcQhpBQsCjf4m+w74dPWF813yEPKi8gr0Mfb1+Cn8m/8RA1cGNwmDCxYN1w27DcMM/wqLCI4FOQLC/l77Rfio9bHzgPIm8qvyBfQe9tb4APxp/9sCHwYBCVIL7gy6DasNwAwKC6MIswVnAvb+lvt8+Nz13vOj8j7ytfIB9A32uPjX+zj/pQLnBcsIIQvFDJwNmg29DBULuwjWBZQCKv/N+7T4EPYL9MbyVfK/8v7z/PWa+K/7CP9vArAFlQjxCp0Mfg2IDbkMHgvSCPkFwAJd/wP86vhD9jj06vJu8svy+/Ps9X74h/vY/joCeQVgCMAKdAxgDXYNtAwnC+gIGgbrAo//Ovwh+Xf2ZfQO84fy1/L68931Yvhh+6n+BgJCBSoIjwpLDEENYw2uDC8L/Qg7BhYDwf9v/Ff5qvaT9DPzoPLj8vnzzvVH+Dv7e/7SAQwF9QdeCiEMIQ1PDagMNgsRCVsGQAPy/6T8jfnd9sD0WPO68vHy+fPB9S34FvtO/p8B1wTABy4K+AsCDTsNoQw9CyUJewZpAyEA2fzC+RD37vR989Ty//L587T1FPjy+iH+bAGhBIwH/QnOC+EMJw2ZDEILNwmZBpEDUQAN/fj5Q/cb9aLz7/IN8/vzqfX898/69f06AWwEVwfMCaQLwQwSDZEMRwtJCbcGuQOAAEH9Lfp290n1yPMK8xzz/fOe9eT3rfrK/QkBOAQjB5sJegugDPwMiAxLC1oJ0wbgA64AdP1h+qn3d/Xu8ybzLPMA9JP1zveL+p/92AAEBO8GawlPC38M5gx+DE8LagnvBgYE3ACm/ZX63Pel9RT0QvM98wT0ivW492r6df2oANADuwY6CSULXQzPDHQMUQt5CQoHKwQJAdj9yfoO+NP1OvRf807zCPSC9aP3SvpM/XgAnQOIBgoJ+go7DLgMaQxTC4gJJQdPBDUBCv79+kD4AfZh9HzzX/MN9Hr1j/cr+iT9SQBrA1UG2QjQChkMoAxdDFQLlgk+B3MEYQE7/jD7cvgu9oj0mfNy8xP0c/V89wz6/PwbADkDIgapCKUK9guIDFAMVAuiCVcHlgSMAWv+Yvuk+Fz2r/S384TzGfRs9Wn37/nV/O7/BwPwBXkIegrTC28MQwxUC68Jbwe4BLYBm/6V+9b4ivbW9NXzl/Mg9Gf1V/fS+a/8wf/WAr0FSQhPCrALVgw2DFILugmGB9oE4AHK/sf7B/m49v709POr8yj0YvVG97b5ivyV/6UCiwUZCCQKjQs8DCgMUQvECZwH+gQJAvn++Ps5+eb2JfUT9MDzMPRe9Tb3mvll/Gn/dQJaBekH+QlpCyIMGQxOC84JsgcaBTECJ/8p/Gr5FPdN9TL01PM59Fv1J/eA+UH8Pv9FAikFuQfOCUULCAwKDEsL1wnGBzkFWQJU/1r8mvlC93X1UvTq80P0WPUY92b5HvwT/xYC+ASKB6MJIQvtC/oLRwvgCdoHWAWAAoH/ivzL+W/3nfVy9P/zTfRW9Qr3Tfn7++n+5wHHBFoHdwn9CtIL6QtCC+cJ7gd1BaYCrv+6/Pv5nffF9ZL0FvRY9FX1/fY1+dn7wP65AZcEKwdMCdgKtgvYCz0L7gkACJIFzALa/+n8K/rK9+71svQs9GT0VfXx9h35uPuX/osBZwT8BiEJswqaC8cLNwv0CRIIrgXwAgQAGP1b+vj3FvbT9EP0cPRV9eX2B/mY+2/+XgE4BM0G9giOCn4LtQsxC/oJIwjKBRUDLgBH/Yr6Jfg+9vT0W/R89Fb12vbx+Hj7SP4xAQgEnwbKCGkKYQujCyoL/gkzCOUFOANZAHX9ufpS+Gf2FfVz9In0V/XQ9tz4Wfsh/gUB2gNwBp8IRApEC5ALIgsCCkII/gVbA4IAov3o+oD4kPY39Yv0l/Ra9cf2x/g7+/v92gCrA0IGdAgeCicLfAsaCwYKUQgYBn0DqwDP/Rb7rPi49ln1pPSl9F31vvaz+B371f2uAH0DFAZJCPkJCQtoCxELCApfCDAGngPTAPz9RfvZ+OH2e/W99LT0YPW29qD4APuw/YQAUAPmBR4I0wnrClQLBwsKCmwISAa/A/sAKP5y+wb5Cved9df0xPRk9a/2jvjk+oz9WgAjA7kF8wetCc0KPwv9CgsKeQhfBt8DIgFU/qD7Mvky97/18fTT9Gn1qPZ8+Mn6af0xAPYCjAXIB4gJrgoqC/MKDAqFCHUG/wNIAX/+zftf+Vv34vUL9eT0bvWi9mv4rvpG/QgAygJfBZ0HYgmPChQL5woMCpAIiwYdBG4Bqv76+4v5hPcF9ib19PR09Z32W/iU+iP94P+eAjIFcgc7CXAK/grcCgsKmgigBjsElAHU/ib8t/ms9yj2QfUG9Xv1mPZM+Hv6Av24/3ICBQVIBxUJUQroCs8KCgqkCLQGWQS4Af7+U/zj+dX3S/Zc9Rf1gvWU9j34Yvrh/JH/RwLZBB0H7wgyCtEKwwoICq0IyAZ2BNwBJ/9+/A76/vdu9nf1KvWJ9ZH2L/hK+sH8a/8dAq0E8wbJCBIKugq1CgYKtgjaBpIEAAJQ/6r8Ovom+JH2k/U89ZL1jvYi+DP6ofxE//IBggTJBqMI8gmiCqgKAwq9COwGrQQjAnj/1fxl+k/4tfav9U/1mvWM9hX4HPqC/B//yQFXBJ8GfAjSCYoKmQr/CcUI/gbIBEUCoP///JD6d/jY9sz1Y/Wk9Yv2CfgG+mP8+v6fASwEdQZWCLIJcgqLCvsJywgPB+IEZwLH/yr9uvqg+Pz26PV39a71ivb+9/H5RvzV/ncBAQRLBjAIkQlZCnsK9gnRCB8H+wSIAu3/U/3l+sj4IPcF9ov1uPWK9vP33fkp/LL+ytHv1qLg0O0B/YQMohrJJbwsty6CK3kjgBftCF/5j+oj3nrVjNHH0gfZmuNS8akA7A9pHZ8nbi0xLtIp0CAqFEgF1PWC5+rbVdSb0QjUVtu25uP0SAQzE/ofMynWLWMt5Sf6HbwQpQFi8qPk79l40/PRi9XZ3fLpe/jXB1MWUyKBKvYtUCy+Jf0aPg0J/g7v9uE22OLSktJM14zgSO0W/FALSBlvJIkrzS36KmIj3he0CXr63uuA38DWldJ200nZaOOy8K3/rw4OHE0mSyxcLWQp1SChFCQG/PbV6EPdjtWQ0p/Ufttq5iz0OwPtEaAe6ifELKYskicaHkwRlAKW8/nlQ9ui1NPSCNbm3Yzpr/e7BgcV+yBEKfcsqyuGJTgb5Q0K/0zwTuOB2fzTW9Ov133gyew1+ycK9xccI1kq4ixuKkUjMhhxCor7I+3W4AHYntMp1JLZP+Mc8Lr+eg26GgAlKSuHLPIo0iAOFfYGGvgg6pbew9aG0znVrNsm5n7zNwKwEEwdpia0K+YrOicyHtIReQPA9EjnkNzK1bTTidb53S/p7PaoBcITqR8KKPgrAytIJWobgg4AAIDxnuTI2hXVJ9QX2HbgVOxf+gcJrhbOISwp9ivfKSEjfhgkC5D8X+4m4j7ZpdTe1ODZHeOP79H9TwxuGbkjCiqwK3soySBzFb4HL/lj6+Pf9dd71NbV4Nvr5dvyPQF8DwAcZiWkKiUr3CZDHk8SVATh9Y7o2N3v1pXUD9cT3tvoM/afBIcSXh7UJvkqWSoEJZQbFg/sAKvy5uUJ3CvW9NSE2Hbg5+uS+fEHbRWGIAIoCitLKfciwRjOC439k+9u43farNWV1TPaBOML7/L8LgsqGHYi7SjYKgAouCDPFXwIOvqd7CnhJNlw1XfWGty45UHyTQBQDroaKySWKWIqeiZMHsISJQX49s3pG98R2HjVl9cz3o/ohPWgA1QRGR2iJfwprCm7JLcboA/PAc3zJ+dG3UDXwtX12H3ghOvP+OQGNRRFH9omHyq1KMci/RhuDID+vvCw5KzbsdZO1oza8eKQ7h38FQruFjkh0yf/KYInoSAjFjAJO/vP7WriT9pl1hrXWdyN5bDxaP8uDXwZ9CKKKJ4pEyZOHi0T7QUH+ATrWOAx2VrWJNha3kzo3vSqAioQ3Bt0JP8o/ChsJNIbIhCpAuf0Yeh93lPYkdZp2YrgKOsV+OEFBBMJHrclMykcKJEiMBkFDWr/4fHr5dzctdcJ1+ja5uIe7lH7Bgm5FQIguyYmKf8mhCBuFtwJNPz57qPjdttZ17/Xntxq5Sjxi/4UDEUYwyF/J9goqCVKHpATqwYM+TPsj+FN2j3Xs9iG3hDoQfS+AQgPpBpKIwQoSygZJOYbmhB5A/f1lOmv32PZYdfi2Z7g1epl9+YE3BHTHJYkSCiAJ1YiXBmTDUkA+vIf5wjeuNjF10rb4uK17Y76/weMFM8epSVMKHomYSCxFn4KI/0a8NfkmtxM2GfY6NxN5anwt/0DCxUXliB3JhEoOSU/HuoTYQcI+lrtwOJn2x/YRdm43tznrfPaAO4NdBkkIgknmCfBI/MbCxFABP/2v+rd4HHaMthe2rjgiuq99vUDuxCkG3kjXSfiJhYigRkYDiEBDPRM6C/fuNmC2K/b5OJT7dT5AQdmE6MdkyRzJ/ElOSDtFhcLCf4z8QTmud0+2RDZNt045TLw7Pz6Ce0Vbh9wJUonxiQuHjwUDQj8+nru7ON93AHZ2tnv3rDnIvMAANwMShgDIREm5CZlI/kbcxH+BP734+sE4nzbAtne2tjgR+oe9gwDog96GmAidCZCJtAhnhmVDu8BFfVy6VHgt9pB2Rnc7OL67CP5DAZIEnschCOZJmUlCiAiF6gL5/5F8ivn1d4u2rzZid0p5cPvKvz6CMsUSx5sJIImUCQXHocUsQjn+5HvEeWQ3ePZcdor34rnn/Iv/9MLJhfmHxolLiYFI/kb0xG0BfX4/+wn44Xc1Nlg2/3gC+qI9SwCkQ5XGUohiyWfJYYhtRkKD7UCFvaR6m/htNsB2obc++Ko7Hr4HwUyEVobdyLAJdck1x9PFzEMu/9O80zo7N8e22na4N0h5V3vcPsCCLATLR1rI7kl1yP6HcoUTAnJ/KLwMeaf3sTaC9ts32znJPJl/tEKCRbNHiQkdyWhIvMbKxJhBuP5FO5E5Irdpdrl2yjh1+n69FQBiA05GDkgoyT7JDghxRl3D3MDD/eq64nirtzB2vbcD+Ne7Nr3OwQiED4abiHnJEYknx91F7IMhwBQ9GbpAOEM3BfbO94f5f7uv/oTB50SFBxsIvAkWiPYHQYV4Amj/arxS+er36Tbptuy31TnsfGk/dgJ8xS5HTEjvyQ5IucbfBIFB8n6Iu9d5Y3edttt3Fjhqel09IUAhwwiFysfvCNVJOYgzxncDygEAPi87J3jp92B22rdKeMb7EL3XgMaDycZaCAPJLQjYh+VFyoNSwFK9XnqD+L43Mbbmt4j5afuFvorBpARABtvISck2yKxHTsVawp1/qzyX+iz4IPcQ9z830LnRvHs/OYI4xOpHD8iByTOIdUbxhKiB6j7KfBv5o3fRtz33Izhgun287//jQsRFiEe1yKuI48g0xk6ENUE6fjH7a3knN5C3ODdSOPg67L2igIaDhcYZh83Ix8jIB+uF5sNBwI89ofrGuPj3Xfc/d4t5VbudflLBYoQ8Rl2IF4jWiKEHWkV7go//6bzbem44WHd4txK4Dbn4/A7/PwH2hKeG1AhTiNgIb4bCBM3CH78KfF854rgFt2E3cXhYumA8wD/mgoGFRsd9CEGIzUg0RmQEHkFyvnL7rflkN8D3VrebOOr6yr2vgEgDQwXZx5gIogi2x7BFwQOuwIm947sIOTL3ijdYt885Q3u3PhzBIsP6Bh/H5Yi1iFTHZAVaQsAAJj0duq54j3egt2b4DHnhvCS+xoH1xGYGmMglSLvIKIbRBPDCEz9IvKE6IPh5t0S3gPiR+kR80n+rwkBFBkcEiFdItgfyhnfEBcGo/rJ773mgeDE3dXeleN866n1+gAuDAYWax2LIfAhkR7OF2cOZwMK+I/tIuWy39ndy99Q5cvtS/ijA5MO4xeLHs4hTyEeHbIV3gu6AIT1eOu24xjfI97x4DHnMfDx+j8G2xCWGXgf2yF8IIEbeRNJCRP+FPOH6XnitN6i3kTiM+mp8pn9ywgCExwbMSCzIXcfvRkoEawGdfvA8L7nb+GF3lTfw+NU6zD1PQBCCwYVcxy2IFchRB7VF8IODATm+IruIOaX4IveN+Bq5ZDtwffaAqEN5BaaHQYhxyDkHM0VSwxsAWj2deyv5PLfxd5J4Tbn4+9Y+mwF5Q+ZGJAeIiEGIFsbqBPHCdL+APSE6mzjgt8z34riJelJ8vH87gcJEiIaUx8JIRMfqxlpEToHQPyx8broWuJF39Tf9eMy6770iP9eCgwUfxvjH70g8x3XFxYPqQS6+X7vGed54T3fpeCI5VvtPvcZArcM6hWtHEAgPSCnHOIVsAwXAkX3bO2k5crgaN+l4UHnm+/G+aAE9Q6gF6odaSCNHzEb0BM+Cor/5PR861vkTuDG39PiHOnv8VH8GQcXES0Zdx5eIK0elBmlEcEHA/2b8rHpQuMF4FbgK+QW61P02/6ACRcTjhoSHyEgnx3TF2MPPwWI+m3wDuhZ4u/fFuGr5Sztw/ZeAdIL9RTCG3ofsh9lHPIVDw27Ahv4Xe6V5qDhDOAE4lDnWu87+dsDDA6tFsgcsB8SHwIb8xOtCjoAwvVu7EflGeFa4B/jGOmc8bf7SgYqEDwYnR2zH0QeeBnaEUEIv/1/86PqJ+TE4NrgZeQA6+/zNP6pCCgSohlCHoUfSB3LF6oPzgVO+1Xx/ug246HgieHS5QPtT/arAPUKBRTbGrUeJR8gHPwVaA1YA+v4SO+C53XisOBm4mXnH++3+B0DKQ2+Fecb9x6WHtAaEBQWC+MAmfZb7TDm4+Hw4G/jGulP8SX7ggVDD1AXxRwIH9gdWBkJErkIdP5c9JDrCuWD4V/houTv6pHzlP3ZBz8RuRhzHege7Ry9F+sPVQYO/Dfy6ekR5FPh/uH+5eDs4fUAAB4KGxP4GfEdlx7YGwEWug3tA7T5LfBq6EfjVOHK4n7n6u46+GYCTAzUFAobPx4YHpkaJxR5C4YBafdC7hTnrOKG4cLjIekJ8Zr6wQRiDmgW8BtdHmodNBkyEiwJI/8z9Xjs6eVA4ubh5OTj6jrz+/wQB1sQ1BenHEoekRyrFyYQ1gbH/BPz0Orp5AXideIt5sLsevVb/00JNhIXGS8dCB6MGwEWBQ58BHb6DfFP6Rfk+eEx45vnu+7E97UBdQvvEzAaiB2YHV8aORTVCyECNPgk7/Xnc+Mc4hjkLOnJ8BX6BwSGDYQVHBuyHfscDBlVEpcJyv8E9lrtxOb94m7iKOXd6uryafxNBn0P8xbcG6wdMRyVF1oQUAd5/enzs+u/5bbi7uJg5qrsGfW9/oIIVRE7GG4ceR09G/wVSw4EBTH75/Ev6uXkneKa473nke5U9wwBpQoOE1kZ0hwXHSEaRhQqDLYC9/gB8NLoOOSz4nDkPOmP8Jf5VAOxDKQUTBoHHYkc3xh0EvwJagDO9jjunee44/ficOXb6p/y3vuQBaQOFhYTGw4dzxt6F4kQxAck/rn0keyR5mbjaOOX5pfsv/Ql/r4HexBhF64b6BzsGvMVig6GBeb7vPIM67DlQuME5OLnbe7r9mkA2gkyEoQYHByVHOEZTRR6DEUDtfnY8Kzp++RL48vkUOla8CD5pgLhC8kTfhldHBUcsBiMElsKBAGT9xHvcuhy5IHju+Xe6lryWfvaBNANPRVNGnAcaxtbF7MQMgjJ/oT1au1h5xXk5OPR5onsa/SU/QAHpQ+LFvAaVxyYGuUVxA4BBpX8i/Pk63rm5uNx5AzoT+6I9s3/FglcEbMXaBsRHJ0ZUBTDDM0DbPqq8YHqvOXj4yjlaekr8K74/wEXC/MSshizG6AbfBigErQKmAFR+OXvROkq5QzkCObm6hvy2/oqBAINaBSIGdIbBRs4F9cQmQho/0j2Pu4u6MTkYOQO54DsHPQJ/UgG1A65FTQaxRtBGtMV+Q52Bj79VPS47EDnieTf5DnoNe4r9jf/VwiKEOUWtRqNG1YZTxQHDU4EHft38lPrfOZ75IjlhekB8EP4XwFTCiES6hcKGyobRRivEgcLJgIK+bTwE+rh5ZfkWOby6uLxYvqAAzoMlxPGGDUbnRoRF/YQ+ggAAAf3Du/46HLl3uRO53zs1POE/JYFCQ7rFHoZNBvoGb0VKA/lBuD9GPWH7QXoLeVP5WnoIe7T9af+nge8DxoWAxoIGwwZSRRGDcoEyPs/8yHsOecS5enlpund7973xACUCVMRJBdiGrIaCxi5ElQLrQK9+X/x3uqX5iPlquYC667x8PncAncLyhIHGJcaNBrnFhERVQmSAMD32u+/6R7mXeWR53zskfMG/OoEQg0gFMEYohqNGaIVUQ9OB3z+1vVS7sboz+XB5ZzoEe6C9R3+6wb0DlMVUxmCGsAYPxR/DUAFbfwB9Ovs9Oeq5Uzmyem973/3MADbCIoQYRa7GToazxe/EpsLLwNq+kTypetL56/l/+YW63/xg/k+ArkKARJJF/oZyRm6FiYRqwkeAXT4oPCD6snm3eXX54DsU/ON+0QEgQxZEwsYEBowGYUVdg+xBxP/j/Ya74XpceYz5tPoBe429Zj9PQYwDo8UpBj8GXIYMRSyDa8FDf2+9LHtrehB5rHm8emj7yX3ov8nCMUPoRUVGcAZjxfBEt4LqgMR+wTzaez85zvmVucu61XxHfmmAQAKPRGOFl4ZXBmKFjcR+wmlASL5Y/FE63PnXeYf6InsG/Ma+6MDxAuWElYXfhnSGGMVlg8OCKP/Q/fc70LqEuen5g3p/u3v9Br9lQVxDc4T9xd2GSEYHxThDRkGpv139XPuZOnY5hjnG+qN79H2Gf95BwQP5BRwGEYZTRe+EhsMIASz+8DzKu2t6Mfmr+dJ6zDxvPgUAU0JfBDWFcIY7xhWFkMRRgomAsv5IPIB7Bvo3eZq6JXs5/Kt+ggDDQvWEaMW7RhxGD8VsQ9mCC0A8feb8Pvqsecb50np/O2u9KH88gS3DBATSxfvGM8XCRQLDn4GOv4q9jLvGepv53/nSep774L2lv7QBkgOKhTNF8sYCBe3ElIMkARP/Hb05+1b6VPnCeho6xDxYPiHAJ4IwA8gFSgYgBggFksRiwqhAm762fK87MLoX+e36KXsufJF+nMCWgoaEfMVXBgPGBcVyA+5CLIAm/hV8bLrUOiR54jp/e1y9C78VQQBDFYSoRZpGHoX8BMwDt0Gyf7Y9uzvyuoE6Ojneepu7zn2GP4sBpENchMqF08YwRasEoUM+wTl/Cj1oO4H6t/nZeiK6/XwCvgAAPUHBw9tFI4XEBjnFU8RzAoXAwz7jvNz7Wjp4OcG6bnsj/Lj+eMBrAliEEUVyxesF+wU2g8GCTIBP/kL8mbs7ugG6MnpAu479MH7vgNQC6AR+hXiFyQX0xNQDjcHUv+B96PweuuZ6FLorepl7/T1oP2OBd4MvhKKFtQXeBaeErMMYQV3/dX1Vu+x6mvow+iw693wufd//1EHUw69E/UWoBerFU8RBwuHA6T7PvQn7gzqYehW6dDsavKG+VgBAwmuD5kUOxdHF74U6A9OCa0B3vm98hbtiul96AzqC+4I9Fj7KwOkCuwQUxVcF8wWtBNsDosH1v8l+FXxJ+wu6b3o4+pg77X1Lf31BC8MDRLqFVcXLRaMEt0MwQUD/n72CPBZ6/boIunY68vwbfcC/7EGow0PE10WLxdtFUsRPgvyAzj86fTX7q3q4+ip6ersSvIu+dIAXwj9DvATqxbiFo4U8g+SCSICePpr88TtJer06FLqGO7a8/X6ngL8CT0QrxTVFnIWkROEDtsHUwDF+ATy0ezB6SnpG+te73r1wPxgBIQLYBFMFdsW4BV3EgINHAaK/iH3tvD/64DpgukD7LzwJveL/hcG9gxkEsYVvRYtFUQRcAtYBMb8kfWE707rZOn96QjtLfLb+FIAwAdQDkkTHRZ7FlsU+A/QCZICDfsU9HDuv+pr6ZnqKO6x85f6FQJYCZAPDRRQFhcWaxOXDiUIzQBf+a7yee1T6pbpVuth70T1V/zRA94KtRCwFF8WkRVfEiMNcgYM/8H3YfGi7Arq4+kx7LHw5PYY/oIFTgy8ETEVSxbrFDkRngu5BFD9M/Yu8Ozr5elS6ijtFfKN+Nj/JQenDaQSjxUUFiYU+w8KCv0Cnfu59BjvV+vi6ePqO+6M8z76kgG5COgObRPKFbsVQxOnDmsIQQH1+VXzHu7k6gPqk+tn7xL19PtGAzwKDRAWFOMVQRVEEj8NwwaJ/1v4CPJD7ZTqReph7Krwpvar/fEEqgsXEZ0U2BWnFCsRxwsVBdT90vbV8IjsZuqp6kztAfJE+GL/jwYCDQISAhWsFe4T+g9ACmMDKPxb9b3v7uta6i7rUe5r8+r5FAEfCEIO0BJFFV4VFxOyDqwIsAGG+vjzwe5063Dq0utw7+X0lfvBAp4JaQ99E2cV7xQlElgNEAcAAPH4rPLi7RzrqOqT7KbwbfZD/WUECgt0EAoUZhVhFBkR7AtsBVT+bPd48SPt5uoB63Lt8fH/9/D+/gVhDGMRdhRDFbQT9Q9xCsQDr/z49V/wg+zR6nrra+5O85r5mgCJB6ENNBLBFAAV6hK7DukIGwIT+5f0YO8D7N7qEux977z0O/tAAgQJyA7mEusUnBQEEmwNVwdzAIP5TPN/7qTrDOvI7KbwOPbf/N0DbgrVD3kT8xQZFAURDAy/Bc/+AvgY8rvtZuta65rt5PG/94T+cQXDC8YQ7BPaFHgT7Q+dCiEEMf2R9v7wFu1J68jrh+4280/5JQD3BgINmhE+FKEUuhK/DiEJgQKb+zL1/e+Q7EzrVeyN75f05vrDAW8IKg5REm8USBThEX0NmwfhABD66PMZ7yvscOv/7KnwB/aA/FsD1gk4D+kSgBTQE+0QKQwMBkX/k/i18lHu5eu168Xt3PGD9xz+6AQpCywQYhNxFDsT4g/GCnkErv0l95nxp+3A6xjspu4h8wn5tv9qBmcMAxG7E0IUiBLADlUJ4gIf/Mn1l/Ac7bvrmeyf73f0lfpMAd4Hjw2+EfQT8xO6EYoN2gdLAZn6gfSw77Ds1es47bDw2/Um/NwCQQmeDlsSDhSGE9MQQgxWBrf/IPlO8+XuY+wP7PLt1vFM97j9ZASTCpQP2hIHFPsS1A/rCswEJ/629zLyN+427Gjsx+4P88f4S//hBdALbxA5E+ETVBK+DoUJPwOe/F32L/Gn7Sns3+y171r0SfrZAFEH+AwtEXoTnROSEZQNFQiwAR77FvVG8DXtO+xz7brws/XQ+2ICsQgIDs8RmxM6E7YQWAybBiMAqvnk83fv4exr7CLu1PEZ91r95AMACv8OUxKdE7oSww8MCxsFm/5D+Mjyxe6t7Lrs6+4B84n44/5cBTwL3A+5EoETHhK5DrEJlwMZ/e32w/Ew7pfsJu3N70D0AfpqAMcGYwyeEAATRhNnEZoNSwgRAp77qPXY8LjtoOyv7cbwjvV+++0BJAh0DUQRKRPtEpcQagzcBowAL/p29AfwXu3H7FPu1fHp9v/8aQNxCW0OzREzE3cSrw8pC2YFC//M+FrzUe8j7Q3tEe/38k/4gf7bBKwKTA85Eh8T5hGwDtkJ6wOP/Xj3VfK37gXtb+3o7yv0vfkAAEIG0gsREIcS7hI6EZ0NfghuAhr8NvZo8TruBu3t7dbwbfUx+3sBnAfjDLsQtxKfEnUQeAwZB/EAsPoG9ZTw2u0k7Ybu2fG+9qn88QLmCN0NSRHJEjMSmA9CC6wFd/9R+erz2++Y7WDtOu/w8hn4Iv5eBB8Kvg66Eb4SrRGlDv4JOwQB/gH45PI973PtuO0F8Bj0ffma/8EFRAuGDw8SlRIMEZ0NrQjGApP8wPb28bvubO0s7ujwUPXo+g4BFwdVDDQQRhJQElEQgwxSB1EBLfuS9SDxVe6B7bvu4PGW9lf8fgJeCFANxhBgEu4Rfw9YC+8F3//S+Xb0Y/AM7rTtZO/s8uf3yP3mA5UJMw49EVwSchGXDh4KhgRw/oX4cPPB7+DtA+4l8An0Qfk4/0QFugr+DpcRPBLbEJoN2AgaAwf9R/eB8jrv0e1t7v3wN/Wj+qUAlgbKC68P1REAEisQiwyHB60Bpvsa9qnxz+7f7fLu6vFy9gn8DwLaB8YMRRD2EagRZA9rCy0GQQBQ+gD16fCA7gnukO/r8rn3cf1xAw8Jqg3BEPsRNRGHDjsKzgTa/gb5+vNE8E3uT+5H8P7zCfna/soEMgp3DiER4xGoEJUN/whrA3f9y/cJ87jvN+6v7hTxIfVi+kEAGQZCCysPZRGvEQMQkAy4BwUCG/yf9i/ySO897irv9/FR9r/7pAFaBz4Mxg+NEWARRg96C2gGoQDJ+ob1bfHz7l7uv+/t8o73H/0AA4wIJA1GEJkR9xBzDlUKEgVA/4P5gPTE8Lrum+5r8PXz1fiB/lUErgnzDasQiRF0EIwNIwm3A+P9S/iP8zXwnO7z7i7xDvUk+uH/nwW9CqoO9RBeEdkPkgzmB1oCjfwh97PywO+b7mTvBvI09nn7PAHdBrkLSA8kERgRJg+GC58G/AA/+wn27/Fl77Tu7+/y8mf30fyTAg0IoAzMDzcRuBBeDmwKUgWi//35A/VD8Sbv6O6R8O/zpfgr/uMDLQlxDTcQLxE/EIENQwn/A0v+x/gS9LDwAu8370nx/vTr+YT/KQU7CisOhhAMEa0PkQwQCKoC+vyg9zXzNvD57p/vF/Ia9jb72QBjBjcLzA67EM8QBQ+QC9IGVAGy+4n2b/LX7wrvIPD58kT3hvwqApEHHwxUD9UQeBBGDn8KjgUAAHP6hPXA8ZHvNu+48O3zePjZ/XUDrwjxDMMP1RAIEHMNYAlEBLD+QPmS9CnxZ+9872fx8fS1+Sr/tgS8Ca0NGBC6EIAPjQw2CPYCZP0c+LTzq/BW79vvK/IE9vj6eQDtBbgKUQ5TEIUQ4Q6WCwIHqAEg/Ab37PJH8GHvU/AD8yT3QPzFARgHoAveDnQQNhAsDo8KxgVaAOb6AvY78vzvhe/i8O3zTviK/QoDNAh0DFEPexDPD2MNegmFBBD/tvkQ9aHxy+/C74fx5/SC+dX+RwRACTINqw9nEFEPhwxZCD8Dyv2U+DH0H/G07xnwQfLw9b36HQB7BTwK2Q3sDzoQuw6ZCy4H+AGL/ID3aPO28Lfvh/AP8wf3/ftjAaIGJAtpDhMQ9A8QDpwK+wWxAFX7ffa08mbw1O8N8e/zKPg//aMCvAf5C+AOIBCWD1ENkQnCBG3/KfqL9RfyL/AJ8Knx4PRT+YP+3APHCLgMPw8UECAPfgx5CIQDLf4J+az0kvES8FfwWvLg9YX6xv8LBcIJYg2FD+8PlA6aC1cHRALz/Pf34fMk8Q7wvfAe8+32vfsFATAGqgr1DbIPsQ/yDacKLQYEAcD79fYr88/wI/A68fXzBfj4/EACSAeAC3AOxg9bDzwNpQn8BMf/mPoE9ozyk/BR8M3x3PQn+TX+dANRCEEM1A7BD+4OcwyWCMYDjP57+ST1A/Jv8JfwdPLS9VH6cf+gBEsJ7QwfD6MPaw6ZC30HjQJX/Wv4WPSR8WXw9PAv89b2gfuqAMEFMwqDDVIPbQ/SDa4KWwZUASn8aveh8zfxc/Bo8fzz5ve1/OAB1gYJCwIObA8gDyUNtgkyBRwABPt59v/y9vCZ8PLx2vT/+Or9DwPeB8wLag5uD7sOZgywCAQE6P7q+Zr1cvLM8NfwkPLH9SH6IP83BNYIegy6DlcPQA6UC6AH0wK3/dz4zfT98bvwLPFC88L2SPtTAFUFvgkSDfIOKQ+wDbMKhgagAY783fcU9J/xwvCY8Qb0yfd1/IMBaAaVCpUNEg/jDg0NxAllBW4Abfvt9nDzWPHh8Bny2/Ta+KP9rgJtB1kLAQ4aD4cOVgzHCD8EQP9W+g324PIp8RjxrvK/9fP50/7SA2UICAxVDgsPFA6OC78HFQMV/kr5QPVn8hLxZfFX87H2E/sAAOwETAmjDJMO5A6NDbYKrgbpAe/8TfiF9AXyEvHI8RL0r/c4/CoB/AUjCikNuQ6mDvIMzwmVBb0A0vtd99/zuvEq8UHy3vS4+F/9UAIAB+gKmQ3HDlEORAzbCHYElf+++n72TfOF8VnxzvK69cn5iP5wA/YHmQvyDb4O5w2FC9wHVANu/rb5sPXR8mjxn/Fu86P24fqw/4cE3Qg2DDQOng5oDbYK0wYvAk79uvj19GryY/H68SH0mPf++9UAlAWzCb8MYA5nDtYM2AnCBQkBNPzL90z0GvJ08Wvy5PSY+B/99gGVBnkKMg10DhsOMQzsCKsE5v8k++32uPPh8Zzx7/K29aH5Qf4RA4oHKwuPDXEOuQ16C/UHjwPF/h76H/Y5877x2vGH85f2svpj/yQEcAjLC9YNWA5CDbMK9QZxAqn9JPli9c/ys/Et8jH0hPfI+4IALgVGCVYMBw4pDrgM3gnsBVIBlPw3+Lj0evK98Zby7PR8+OL8ngEtBgwKzAwhDuMNGwz7CNwEMwCH+1n3IvQ88t7xEvO29X35/f21AiAHwAouDSQOiQ1tCwwIxwMZ/4P6ivaf8xTyFfKi8472hvoZ/8UDBQhhC3kNEg4aDa8KFAewAgH+i/nN9TLzA/Jh8kP0c/eV+zMAywTbCO8Lrw3pDZgM4gkSBpcB8Pyg+CL12fIH8sLy9fRi+Kf8SgHIBaEJaAzODasNBAwHCQoFfgDm+8L3ifSX8iHyN/O39Vz5vf1cArkGVgrNDNcNWA1eCyEI/QNp/+b69PYE9GryUfK+84f2XfrT/mgDnQf5Ch0Nyw3xDKgKMAfsAlb+8Pk29pTzUvKW8lf0ZPdk++f/bARzCIkLVw2pDXcM4wk2BtkBSf0G+Yr1OPNR8u/yAfVL+HD8+QBmBTkJBQx7DXIN6wsRCTUFxgBD/Cr47/Tw8mXyXPO79T35f/0HAlUG7wltDIsNJw1NCzIILwS2/0X7XPdo9L/yjvLc84P2N/qP/g4DNweTCsEMhA3HDJ8KSQclA6j+Uvqd9vTzovLM8m30V/c3+57/DwQMCCULAA1pDVUM4glXBhgCn/1q+fD1lfOb8h7zD/U3+Dz8qgAGBdMIpAspDTkN0AsYCV4FCwGd/I74VPVK86nyg/PB9SH5RP20AfMFiQkPDD4N9Aw6C0EIXgQAAKL7wffK9BPzy/L784D2E/pO/rgC1AYuCmYMPQ2cDJQKYAdbA/f+sfoC91T08fIC84X0TfcM+1j/tQOpB8IKqQwoDTEM3wl2BlQC8/3L+VT28fPl8k3zH/Ul+Av8XwCpBG4IQwvXDP4MtAsdCYMFTQH0/PH4t/Wi8+3yq/PI9Qj5Df1kAZQFJQmyC/EMwQwmC04IiwRHAPz7JPgr9WfzCfMc9ID28/kR/mQCdAbMCQwM9gxwDIgKdAeOA0T/Dvtl97L0QfM68570Rffl+hX/XgNHB2EKUwznDAwM2wmRBo4CQ/4q+rf2TPQv837zMPUW+Nz7FwBPBA0I5AqGDMQMlgsgCaYFjAFI/VH5GPb58zHz1fPS9fH42PwXATgFwwhVC6UMjQwQC1kItASLAFT8hfiL9brzR/M+9IP21fnW/RMCFgZrCbMLrwxCDHkKhge+A43/aPvG9w/1j/Nx87j0QPfA+tX+CQPoBgEK/gumDOYL1AmqBsQCkf6G+hf3pvR486/zQ/UJ+LH70//4A60Hhwo1DIkMdwsgCcYFyAGZ/a75d/ZQ9HXz//Pe9d34pvzNAN4EZAj6ClkMWAz4CmEI2wTNAKn84/jo9Q30hvNh9If2ufme/cUBugUMCVwLaAwUDGkKlgfrA9P/v/sl+Gv13vOq89T0Pfee+pf+twKLBqMJqgtkDL8LywnBBvgC2/7f+nb3//TC8+HzWPX+94j7kP+jA08HKwrlC00MVwsfCeQFAgLo/Qr61fam9LnzKvTr9cv4d/yGAIYEBgihCg0MIwzfCmcIAAULAfv8P/lF9l/0xPOF9I32oPlp/XkBYQWuCAULIgzlC1cKowcWBBYAFPyC+MX1K/Ti8/L0O/d++lz+aAIwBkcJVgsjDJYLwAnVBikDJP82+9L3V/UL9BP0bvX292H7UP9RA/QG0AmVCxEMNgscCf8FOAI0/mL6Mff69P3zVvT69bv4SvxBADIEqgdICsIL7QvFCmsIIgVHAUr9mfmf9rD0A/Sr9JT2ivk2/TEBCgVTCK8K2wu2C0QKrgc+BFcAZ/zd+B72efQb9BD1PPdg+iT+HALYBe0IBAvhC20LtAnnBlcDaf+L+y34rfVU9Eb0hvXv9z77E/8BA5oGdwlGC9ULEwsXCRgGbAJ9/rn6i/dO9UL0g/QL9q74IPwAAN8DUAfxCXcLtgupCm0IQQWBAZf98fn59gH1QvTR9J72dfkG/esAtQT5B1oKlAuFCy8KtwdkBJUAt/w1+Xb2xfRV9DD1PvdF+u/90gGBBZQIsgqgC0MLpgn3BoMDrP/e+4b4A/ac9Hr0n/Xr9xz72P60AkMGHwn4CpkL8AoQCS4GngLE/g375Peh9Yb0sPQd9qL4+fvB/48D+QabCSwLgAuMCm0IXgW3AeH9R/pQ91D1gfT49Kn2Y/nZ/KcAYwShBwcKTgtVCxkKvgeHBNAABP2M+cz2EvWO9FH1Q/ct+rz9iwEtBT0IYQpeCxgLlwkFB6wD7P8u/N34V/bk9K70ufXo9/36of5pAu4FyQiqClwLywoHCUMGzQII/1/7Ovjz9cn03/Qx9pn41PuF/0IDowZHCeIKSAtuCmsIeQXrASn+m/qm95/1wPQg9bb2VPmu/GYAEwRLB7QJCQsjCwEKwweoBAkBT/3g+SD3XfXI9HP1SfcX+oz9RgHcBOcHEQodC+0KhgkQB9IDKAB7/DL5qvYs9eL01fXo9+H6a/4hApsFdQheCiALpgr9CFUG+QJK/6/7j/hD9g31DfVF9pL4sftL//cCTwbzCJkKEQtPCmcIkQUdAm7+7Pr69+31//RJ9cT2RvmG/CgAxQP3BmMJwwrxCugJxgfHBEABl/0z+nT3qPUC9Zb1UfcC+l79AwGMBJMHwgncCsAKcwkaB/cDYwDG/IX5/PZz9Rf18fXp98f6OP7bAUoFIQgSCuMKfwrxCGUGIwOJ//374viT9lD1PfVc9o34kfsT/64C/QWiCFAK2gouCmIIpwVMArH+O/tN+Dr2PvVz9dT2Ovlg/O3/egOlBhMJfgq/Cs4JxwfjBHQB3v2D+sX38vU89bn1Wvfw+TP9wwA/BEEHdQmbCpQKYAkhBxkEnAAP/db5TPe69Uz1D/bs9676CP6YAfsE0AfGCacKWArkCHIGSgPG/0j8NPni9pP1bfVz9on4c/ve/mcCrQVRCAgKogoNClsIuwV5AvL+iPue+Ib2fPWd9eX2MPk8/LP/MQNVBsQIOgqMCrMJxgf9BKYBIf7S+hb4O/Z39d71Zffg+Qr9hgD0A/EGKAlaCmYKSwknBzgE0gBW/SX6m/cA9oL1Lfbx95j62v1XAa4EgAd8CWoKMArVCH4GcAMAAJH8g/kv99X1nfWM9of4V/ur/iMCXwUCCMEJagrrCVIIzQWjAjD/0/vu+NL2u/XI9fj2KPkb/Hz/6gIGBnYI9QlZCpcJxAcVBdUBY/4e+2X4hPax9QP2cffT+eP8SwCrA6IG3AgaCjkKNQkrB1YEBgGa/XL66fdG9rf1Tfb394X6rv0YAWMEMQczCS4KCArFCIgGkwM4ANj80fl79xf2zfWl9of4Pft6/uEBEwW0B3oJMgrICUgI3QXMAmz/HPw8+Rz3+fX09Qz3Ivn8+0f/pgK5BSoIsgkmCnoJwAcqBQICov5p+7L4y/br9Sn2f/fG+b/8EgBkA1UGkQjaCQoKHQktB3EEOAHd/b76NfiK9u31bfb+93P6hP3cABsE5QbqCPIJ3wmzCJEGswNtAB39HfrG91n2/vXA9on4JvtM/qIByQRoBzQJ+gmlCT0I6wXxAqX/Y/yI+WX3N/Yf9iH3Hvnf+xX/YwJuBd8HbwnzCVwJuwc+BS0C3/6x+/74Evcl9lD2jve8+Zz83P8fAwkGSAiaCdwJBQkuB4sEZwEd/gj7gPjO9iL2j/YH+GP6Xf2hANQDmQajCLYJtgmhCJcG0gOhAF/9aPoQ+Jr2L/bc9oz4EPsg/mQBgQQdB+8IwwmACTAI9wUVA93/qPzS+a33dfZM9jf3G/nE++T+IwIlBZUHLQm/CT0JtAdQBVYCGv/4+0j5WPdf9nf2nve0+Xz8qP/cAsAF/wdbCa0J7AgtB6IElAFb/k/7yvgS91j2sfYS+FX6OP1pAI8DUAZcCHsJjAmNCJwG7wPSAKD9sPpY+Nr2Yfb49pH4/fr2/SkBOwTUBqsIiwlbCSIIAgY3AxEA6/wb+vT3svZ49k73Gvmr+7b+5QHeBEwH6wiMCR0JrAdgBXwCU/88/JH5nfeY9p/2sPet+V78dv+cAngFuAcdCX4J0QgqB7cEvwGW/pX7EvlV94720/Ye+Ej6Ff0zAEwDBwYWCD8JYQl4CJ8GCQQBAd799/qg+Br3kvYW95f46/rP/fAA9gOMBmcIUwk2CRMICgZXA0QAK/1j+jr47/al9mb3G/mU+4r+qAGYBAUHqghYCf0IogduBaACif9//Nj54ffR9sf2wveo+UL8Rv9dAjEFcgfeCE8JtggmB8sE6AHQ/tn7WfmW98P29/Yr+D769PwAAAwDwQXSBwQJNgliCKAGIgQuARv+PPvm+Fr3w/Y095/42/qp/bgAtANGBiUIHAkQCQMIEQZ0A3UAav2o+n/4K/fS9n/3Hfl/+2D+bgFVBL8GagglCdwIlwd7BcMCvv/A/B76JfgL9+/21vel+Sj8GP8gAu0ELQehCB8JmgghB90EDwII/xz8n/nY9/n2Gvc5+DX61fzP/80CfAWOB8oICwlMCKAGOQRZAVX+gPsr+Zj39fZT96f4zfqF/YMAcwMBBuMH5QjqCPEHFwaQA6QAp/3s+sP4Z/cA95n3IPlr+zj+NgETBHsGKgjxCLoIiweFBeMC8P/+/GP6Z/hD9xj36/ej+Q/87P7lAaoE6QZkCPAIfQgaB+0ENAI9/1z84/kY+C73P/dJ+C76uPyf/5ACOAVMB5AI4Ag0CJ8GTgSCAY7+wftu+db3J/dz97L4wPpk/VAANAO9BaIHrgjDCN4HGwaqA9EA4v0v+wX5ovct97P3Jfla+xL+AAHSAzcG6we+CJgIfQeOBQIDIAA7/aX6qPh890L3APii+fn7wv6tAWgEpwYnCMAIYAgSB/sEVgJx/5v8JvpX+GP3ZPdZ+Cj6nfxx/1UC9gQKB1YItQgbCJwGYQSpAcT+Afyx+RT4WPeT9734tfpE/R8A9wJ7BWIHdwibCMsHHQbCA/wAG/5w+0f53fdb98/3K/lK++79zACUA/UFrQeLCHUIbweWBR4DTgB3/ef66Pi092v3F/ij+eT7mv52ASkEZQbsB5AIQggIBwcFdwKj/9j8Z/qW+Jj3ifdq+CT6g/xG/xsCtgTKBh0IiQgCCJgGcgTPAfn+QPzy+VD4ifez98n4rPom/fH/vAI6BSMHQQh0CLcHHgbYAyUBUv6v+4f5F/iJ9+v3M/k8+8z9mgBXA7UFcAdYCFIIYAecBTkDewCw/Sf7J/nr95X3Lvil+dH7dP5BAesDJQawB2EIIwj+BhIFlwLT/xP9p/rU+Mz3rvd9+CH6bPwc/+QBdwSLBuQHXQjoB5IGggTyASz/fPwy+oz4u/fV99f4pPoK/cT/gwL7BOUGCwhMCKEHHgbsA0wBiP7t+8b5Ufi29wf4O/kv+6z9aQAcA3UFNAclCC4ITwegBVIDpQDo/WX7Zvki+L/3Rvip+cD7T/4OAa4D5gV2BzEIBAjyBhwFtAIAAE395voR+QH41PeQ+CD6Vvz0/q4BOgRNBqwHMQjNB4wGkAQTAlz/t/xw+sf47Pf29+X4nvrw/Jj/SwK9BKgG1QckCIsHHAb/A3EBu/4p/AT6ivjk9yX4Rfkk+439OwDiAjcF+AbyBwoIPgejBWkDzgAd/qL7o/lZ+On3X/iu+bD7Lf7cAHQDqAU8BwII5AfmBiMFzwIsAIT9I/tM+TX4+/el+CD6QvzO/nsB/gMPBnQHBQiyB4QGnQQzAoz/8fyt+gL5HfgZ+PX4mfrX/G//FQKBBGwGoAf8B3QHGQYQBJQB7f5j/EH6wvgS+EP4UPkb+3H9DgCrAvsEvQbAB+YHKwelBX8D9QBS/t373/mP+BP4ePi0+aL7DP6tADoDbAUDB9MHxAfYBioF6QJWALr9X/uH+Wj4Ifi6+CH6L/yp/kgBxAPTBT0H2QeWB3sGqARRArn/KP3p+jv5Tvg7+AX5lvrA/Ef/4QFGBDEGbAfTB1wHFAYgBLYBHf+c/H36+vg/+GH4W/kT+1b95P90AsAEgwaOB8EHGAemBZMDGgGE/hf8GvrF+D34k/i7+ZX77f1/AAMDMQXLBqQHowfJBi8FAQN+AO/9mfvC+Zv4SPjP+CP6HvyH/hgBiwOZBQcHrQd5B3EGsQRtAuT/X/0k+3T5fvhe+Bf5lPqr/CH/rgEMBPcFNwerB0QHDwYuBNYBS//U/Lf6Mflt+ID4aPkM+zz9u/9AAoYESgZcB5wHBAelBaUDPgG1/lD8VPr6+Gj4rfjD+Yr70P1TAM0C9wSTBnUHgge6BjMFGAOlACL+0/v7+c74bvjm+Cf6D/xm/ukAVANfBdEGgQdcB2YGugSHAg0Ak/1d+6z5rviB+Cn5k/qY/P3+fQHUA74FBAeCBysHCAY6BPQBeP8K/fH6Z/ma+J/4dvkH+yT9k/8NAk0EEgYrB3cH8AajBbYDYAHk/of8jfou+ZL4yfjN+YH7tP0oAJgCvgRdBkYHYQeqBjUFLQPKAFP+Cvwz+gD5lfj9+Cz6AfxH/rwAHgMmBZwGVgc/B1oGwASgAjUAxv2V++P53vik+Dz5lPqF/Nr+TgGdA4YF0QZaBxIHAQZFBBECo/8+/Sn7nfnH+L/4hfkD+w79bv/cARYE2wX6BlIH2gafBcUDgAER/7z8xfpi+bz45PjX+Xj7mv0AAGUChgQnBhgHPweYBjYFQAPuAIL+Qfxq+jL5vPgV+TL69Psp/pEA6gLvBGgGKgchB00GxgS3AlwA9/3M+xn6DfnI+E/5lfp1/Ln+IAFoA08FngYxB/gG+AVPBCwCzP9x/WD70vn0+N/4lPkA+/r8Sf+sAeADpQXJBi0HxAabBdMDngE9//D8+/qV+eb4APni+XH7gv3Z/zQCUATxBeoGHQeGBjYFUgMQAbD+dvyg+mP54/gt+Tn66fsN/mcAtwK5BDQG/wYDBz8GygTNAoEAJ/4C/E76Pfnr+GT5mPpm/Jn+9AA0AxkFbAYJB90G7wVYBEUC9P+j/ZX7Bvoh+f/4pPn++uf8J/9+AasDcAWZBgcHrgaWBd8DuwFn/yP9MfvI+RD5Hfnu+Wz7a/20/wQCGwS9BbwG+wZ0BjUFYgMwAd3+qfzV+pT5CvlG+UH63/vy/T8AhQKDBAEG1AbkBjEGzQThAqQAVv42/IP6a/kP+Xn5nPpY/Hz+yQABA+QEOwbgBsIG5AVfBF0CGQDT/cr7OfpN+R/5tfn++tX8Bv9RAXgDOwVqBuIGlgaPBesD1wGQ/1T9Zvv6+Tr5Ovn7+Wf7Vv2Q/9UB5wOKBY8G2QZgBjMFcgNPAQj/3PwJ+8X5Mflf+Ur61/va/RgAVQJPBM8FqQbFBiEGzwT0AsYAg/5p/Lb6mvkz+Y75oPpL/F/+oADQArAECga4BqcG2QVlBHQCPQAB/v37bPp5+UD5x/n/+sX85v4mAUUDCAU7Br0GfwaIBfQD8QG3/4T9mfsr+mP5V/kJ+mT7Qv1u/6gBtANXBWIGtwZNBjAFfwNsATH/Df09+/T5WPl5+VP6z/vC/fT/JwIcBJ0FfgamBhEG0AQGA+YArv6b/On6x/lX+aT5pvpA/ET+eQCgAn0E2gWQBosGzQVpBIkCYAAu/jD8nvql+WH52fkB+7b8yP78ABUD1QQMBpcGZgaABf0DCQLc/7P9y/tc+o35dfkX+mL7L/1N/30BgwMlBTUGlAY4BisFjAOHAVn/PP1v+yP6f/mT+V76yfus/dH/+QHrA2wFUwaHBgAGzwQWAwUB2P7L/Br79fl7+bv5rfo2/Cv+UwByAksEqgVoBm8GwAVtBJwCggBa/mH8zvrQ+YL57PkD+6j8rP7UAOUCpATeBXIGTgZ3BQQEIAIAAOD9/fuL+rb5k/kn+mH7Hv0t/1IBUwP0BAkGcgYjBiYFlwOiAX//a/2g+1L6pfmu+Wr6xPuX/a//zgG6AzwFKQZnBu8FzgQlAyIBAf/7/Ev7Ivqf+dL5tfou/BP+LgBFAhoEewVABlMGsgVvBK8CogCF/pH8//r7+aP5APoH+5z8kf6tALcCcwSxBUwGNQZtBQsENgIiAAz+Lfy7+t75sfk3+mH7Dv0P/yoBJAPEBN0FTwYNBiAFoQO7AaX/mP3Q+4D6zPnI+Xb6wfuE/Y7/owGLAw0FAAZIBt0FzAQyAz4BKP8p/Xv7TvrD+en5vfom/P39CwAZAusDTQUYBjYGpAVxBMACwQCt/r/8Lvsm+sT5FPoM+5H8d/6IAIoCRASEBScGHAZiBRAESgJDADf+XPzp+gf6z/lH+mL7AP3z/gIB9gKVBLIFLAb3BRkFqQPSAcj/xP3/+6368vnk+YP6vvty/W//egFcA94E1gUoBsoFyAQ+A1gBTf9W/ar7evrn+QH6xvog/Of96v/uAbwDHwXxBRoGlQVxBM8C3gDV/u38XPtQ+uX5KPoS+4f8X/5kAF4CFQRYBQIGAgZXBRQEXQJjAGD+ivwX+y/67flY+mT78vzX/twAyQJnBIcFCgbhBREFsQPoAer/7v0t/Nr6GPr/+ZD6vPth/VH/UgEvA7EErQUIBrcFxARJA3IBcv+B/dj7pfoL+hr60Pob/NP9yv/FAY4D8wTKBf0FhQVwBN4C+gD7/hn9ivt6+gf6PfoY+378SP5BADQC5wMsBd0F6AVKBRcEbwKCAIj+t/xE+1f6DPpq+mf75vy9/rcAngI5BF0F5wXKBQgFtwP9AQoAGP5b/AX7Pvoa+p/6vPtS/TT/LAEDA4QEhAXoBaQFvwRTA4kBlf+s/QX80Pou+jL62/oW/MH9q/+dAWIDxwSjBd8FdQVvBOsCFAEg/0X9t/uj+ij6U/of+3b8Mv4gAAoCuwMBBbkFzgU+BRkEfwKfAK7+4/xw+3/6Kvp8+mr72/yl/pQAcwINBDMFxQWzBf8EvQMRAioAQP6H/DH7ZPo2+q36vPtE/Rn/BgHYAlgEXAXIBZAFuQRcA6ABt//V/TH8+vpS+kv65/oT/K/9jf92ATYDmwR9BcIFZAVsBPcCLgFE/2/94/vM+kn6afon+3D8Hv4=';
function playChime() {
  return new Promise(res => {
    try {
      const a = new Audio(CHIME); a.setAttribute('playsinline', '');
      let done = false; const fin = ok => { if (!done) { done = true; res(ok); } };
      a.onended = () => fin('ended'); a.onerror = () => fin('error');
      const p = a.play(); if (p && p.then) p.then(() => setTimeout(() => fin('playing'), 900), e => fin('refused: ' + (e && e.name || 'blocked')));
      setTimeout(() => fin('timeout'), 3000);
    } catch (e) { res('refused: ' + (e && e.name || 'error')); }
  });
}
$('soundTest').addEventListener('click', async () => {
  const b = $('soundTest'); b.disabled = true; b.textContent = 'Listen…';
  const c = await playChime();
  diag(`chime ${c === 'ended' || c === 'playing' ? 'played' : c}. Now trying the voice…`);
  await new Promise(r => setTimeout(r, 300));
  const engine = tts ? 'Claude voice' : (synth ? 'iPhone voice' : 'no voice');
  const before = $('voiceDiag').textContent;
  await speak(`Hello! I'm ${dogName() || 'your Frenchie'}. Can you hear me?`);
  const after = $('voiceDiag').textContent.replace(/^Voice check: /, '');
  diag(`chime ${c === 'ended' || c === 'playing' ? 'played' : c} · engine: ${engine} · ${after === before.replace(/^Voice check: /, '') ? 'voice gave no result' : after}`);
  b.disabled = false; b.textContent = 'Test sound';
  toast('Heard a chime and then a voice? Tell Claude which you heard, plus the Voice check line.');
});
function diag(t) { $('voiceDiag').textContent = 'Voice check: ' + t; }
function stopSpeaking() { try { synth && synth.cancel(); } catch {} try { tts && tts.stop(); } catch {} try { if (natPlaying && primeEl) primeEl.pause(); } catch {} $('stage').classList.remove('speaking'); }
function deviceSpeak(text, name) {
  return new Promise(res => {
    if (!synth) return res({ ok: false, why: 'no-device-voices' });
    const voices = synth.getVoices();
    const v = voices.find(v => v.name === name) || deviceVoices()[0] || null;
    const u = new SpeechSynthesisUtterance(text);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
    u.rate = 1; u.pitch = 1.05;
    const t0 = Date.now(); let started = false;
    u.onstart = () => { started = true; };
    u.onend = () => res({ ok: true, ms: Date.now() - t0, started, voice: v ? v.name : 'default' });
    u.onerror = e => res({ ok: false, why: e && e.error || 'error', voice: v ? v.name : 'default' });
    try { synth.cancel(); primeAudio(); synth.speak(u); } catch (err) { res({ ok: false, why: 'blocked' }); }
    setTimeout(() => { if (!started) res({ ok: false, why: 'never-started' }); }, 4000);
  });
}
async function speakWith(o, text) {
  stopSpeaking();
  $('stage').classList.add('speaking');
  try {
    if (o.engine === 'natural') {
      const P = pron(activeDog());
      try {
        const r = await speakNatural(text, o.id);
        if (r.ok) { pendingSay = ''; diag(`played with the ${natName(o.id)} voice.`); return; }
        if (r.why === 'stopped') return;
        if (r.why === 'no_gesture') { pendingSay = text; diag('the voice needs a tap first. Tap ▶ on the photo.'); toast(`Tap ▶ on the photo to hear ${P.obj}.`); return; }
        diag(`the natural voice couldn't play (${r.why}), so I used the iPhone's own voice.`);
      } catch (e) { diag(`the natural voice isn't available right now (${(e && e.message) || 'error'}), so I used the iPhone's own voice.`); }
      await deviceSpeak(text, null);
      return;
    }
    if (o.engine === 'claude' && tts) {
      if (hostBtn && !soundOn) { pendingSay = text; diag('sound is off. Tap the speaker at the top; I\'ll play the latest translation as soon as it\'s on.'); toast('Sound is off. Tap the speaker at the top to hear her.'); return; }
      try { await tts.speak(text, { voice: o.id, language: 'en' }); pendingSay = ''; diag(`played with Claude's ${o.label || o.id} voice.`); return; }
      catch (e) {
        if (e && (e.code === 'stopped' || e.code === 'viewer_stopped')) { if (hostBtn && !soundOn) { pendingSay = text; toast('Sound is off. Tap the speaker at the top to hear her.'); } return; }
        if (e && e.code === 'no_gesture') { pendingSay = text; diag('the voice needs a tap first. Tap ▶ on the photo.'); toast('Tap ▶ on the photo to hear her.'); return; }
        if (e && e.code === 'not_granted') { diag('reading aloud is turned off for this page in its Permissions menu (… at the top right).'); toast('Reading aloud is off for this page. Turn it on in the … menu → Permissions.'); return; }
        diag(`Claude's voice failed (${(e && e.code) || 'unknown'}), so I tried the iPhone's own voice.`);
        const r = await deviceSpeak(text, null);
        if (!r.ok) { toast('The voice couldn\'t play here. Check Settings → Voice check for details.'); diag(`Claude's voice failed (${(e && e.code) || 'unknown'}) and the iPhone voice failed too (${r.why}).`); }
        return;
      }
    }
    const r = await deviceSpeak(text, o.id);
    const expected = Math.max(800, text.length * 45);
    if (!r.ok) { diag(`the iPhone voice didn't start (${r.why}). This usually means the page wasn't allowed to make sound; tap the play button on the photo.`); toast(`Voice didn't start (${r.why}). Tap ▶ on the photo, or Settings → Test sound.`); }
    else if (r.ms < expected * 0.35) { diag(`speech finished in ${r.ms} ms, far too fast for "${text.slice(0, 24)}…", so it was probably muted. Turn off silent mode and check the volume.`); toast('No sound? Your phone may be on silent. Switch silent mode off and tap ▶.'); }
    else diag(`played with ${r.voice} (${(r.ms / 1000).toFixed(1)} s). If you heard nothing, check silent mode and volume.`);
  } finally { $('stage').classList.remove('speaking'); }
}
function speak(text) {
  if (natOK) return speakWith({ engine: 'natural', id: natVoiceFor(dogGender()) }, text);
  let pref = store.get('voice', null);
  if (!pref && tts) pref = { engine: 'claude', id: 'airy' };
  if (!pref) pref = { engine: 'device', id: null };
  const o = voiceOpts.find(v => v.engine === pref.engine && v.id === pref.id) || pref;
  return speakWith(o, text);
}
/* ---------- Natural voices (Safari version): free, open-source Piper voices that run on the phone ---------- */
const natOK = !inClaude && typeof WebAssembly === 'object' && 'caches' in window;
const NAT_LIST = [
  { id: 'en_GB-cori-medium', name: 'Cori', accent: 'British', g: 'f' },
  { id: 'en_US-lessac-medium', name: 'Lessac', accent: 'American', g: 'f' },
  { id: 'en_GB-northern_english_male-medium', name: 'Northern', accent: 'British', g: 'm' },
  { id: 'en_US-ryan-medium', name: 'Ryan', accent: 'American', g: 'm' }
];
const NAT_DEFAULT = { f: 'en_GB-cori-medium', m: 'en_GB-northern_english_male-medium' };
const natName = id => { const v = NAT_LIST.find(x => x.id === id); return v ? `${v.name} (${v.accent})` : 'natural'; };
const dogGender = () => ((activeDog() || {}).pronoun === 'he' ? 'm' : 'f');
const natVoiceFor = g => { const v = store.get('nat_' + g, ''); return NAT_LIST.some(x => x.id === v && x.g === g) ? v : NAT_DEFAULT[g]; };
let natP = null; const natReady = {}, natPrep = {};
function natLoad() {
  if (!natOK) return Promise.resolve(null);
  if (!natP) natP = new Promise(res => {
    if (window.NaturalVoice) return res(window.NaturalVoice);
    const sc = document.createElement('script'); sc.src = 'piper/natural.js';
    sc.onload = () => res(window.NaturalVoice || null); sc.onerror = () => { natP = null; res(null); };
    document.head.appendChild(sc);
  });
  return natP;
}
function setNatStatus(t) { const el = $('natStatus'); if (el) el.textContent = t; }
function natPrepare(id, quiet) {
  if (natReady[id]) return Promise.resolve(true);
  if (!natPrep[id]) natPrep[id] = natLoad().then(NV => {
    if (!NV) throw new Error('voice engine unavailable');
    let shown = -10;
    return NV.prepare(id, p => { const pct = Math.round(p * 100); if (pct >= shown + 10) { shown = pct; setNatStatus(`Downloading ${natName(id)}: ${pct}% (first time only)`); if (!quiet) diag(`downloading the voice (first time only): ${pct}%`); } });
  }).then(() => { natReady[id] = true; setNatStatus(`${natName(id)} is ready on this phone.`); return true; })
    .catch(e => { delete natPrep[id]; setNatStatus('Couldn\'t download the voice. Check your connection; I\'ll try again next time.'); throw e; });
  return natPrep[id];
}
async function natCached(id) { const NV = await natLoad(); try { return !!(NV && await NV.isReady(id)); } catch { return false; } }
function playBlob(blob) {
  return new Promise(res => {
    if (!primeEl) { primeEl = new Audio(); primeEl.setAttribute('playsinline', ''); }
    const url = URL.createObjectURL(blob); let done = false;
    const end = r => { if (done) return; done = true; natPlaying = false; primeEl.onended = primeEl.onpause = primeEl.onerror = null; setTimeout(() => URL.revokeObjectURL(url), 1000); res(r); };
    natPlaying = true; primeEl.src = url; primeEl.currentTime = 0;
    primeEl.onended = () => end({ ok: true }); primeEl.onpause = () => end({ ok: false, why: 'stopped' }); primeEl.onerror = () => end({ ok: false, why: 'audio error' });
    const p = primeEl.play();
    if (p && p.catch) p.catch(e => end({ ok: false, why: e && e.name === 'NotAllowedError' ? 'no_gesture' : 'blocked' }));
  });
}
async function speakNatural(text, id) {
  if (!natReady[id] && !(await natCached(id))) toast(`Getting ${pron(activeDog()).pos} voice ready. First time only, about 90 MB.`);
  await natPrepare(id);
  const blob = await window.NaturalVoice.synth(text, id);
  return await playBlob(blob);
}
// Warm the right voice in the background: from cache straight away, or download on the first tap.
async function natWarm(download) { if (!natOK) return; const id = natVoiceFor(dogGender()); if (download || await natCached(id)) natPrepare(id, true).catch(() => {}); }

const speakOn = () => $('speakOn').checked;
$('speakOn').checked = store.get('speakOn', true);
function syncVoice() { const on = speakOn(); $('voiceBtn').setAttribute('aria-pressed', String(on)); $('voiceBtn').setAttribute('aria-label', on ? 'Speaking translations: on' : 'Speaking translations: off'); $('voiceBtn').querySelector('.on').style.display = on ? '' : 'none'; $('voiceBtn').querySelector('.off').style.display = on ? 'none' : ''; }
$('speakOn').addEventListener('change', e => { store.set('speakOn', e.target.checked); syncVoice(); if (!e.target.checked) stopSpeaking(); });
$('voiceBtn').addEventListener('click', () => { primeAudio(); const s = $('speakOn'); s.checked = !s.checked; s.dispatchEvent(new Event('change', { bubbles: true })); toast(s.checked ? 'Translations will be spoken' : 'Voice off'); });
syncVoice();
if (synth) { synth.addEventListener?.('voiceschanged', () => { if (!tts) renderVoices(); }); setTimeout(() => { if (!tts) renderVoices(); }, 900); }
// Unlock sound during a real tap: iOS only lets a page start audio from a user gesture.
function unlockSpeech() {
  primeAudio(); unlockAudioCtx(); natWarm(true);
  try { if (!tts && synth && speakOn()) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } } catch {}
}
for (const el of document.querySelectorAll('#filmBtn, .lib, #acts label')) el.addEventListener('pointerdown', unlockSpeech);
diag(inClaude ? 'waiting to see whether Claude\'s voices are available here…' : natOK ? 'using free natural voices that run on this phone.' : 'using this phone\'s voices.');
if (!natOK) ttsP.then(t => diag(t ? 'Claude\'s voices are available. Tap Play to test.' : (synth ? 'Claude\'s voices aren\'t offered in this view, so the iPhone\'s own voices are used.' : 'no voices are available in this view.')));
$('rateBtn').addEventListener('click', () => {
  const c = $('fbCard'); if (!c || $('whyBody').hidden) return;
  c.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
});
$('replay').addEventListener('click', () => { if ($('stage').classList.contains('speaking')) stopSpeaking(); else speak($('say').textContent); });

/* ---------- Connection ---------- */
const MODELS = {
  haiku: { id: 'claude-haiku-5-5', name: 'Haiku 5.5', note: 'Fast; well under 1¢ per update', inP: 0.10, outP: 0.50 },
  sonnet: { id: 'claude-sonnet-5-5', name: 'Sonnet 5.5', note: 'Sharper; about 1¢ per update', inP: 2, outP: 10 }
};
// Shared-tester mode: if a Pawlez-vous server is set in config.js, translations go through it
// (it holds LaurCan's API key and checks the access code), so testers need no key or Claude account.
const SERVER = (!inClaude && typeof window.PAWLEZ_SERVER === 'string' && window.PAWLEZ_SERVER.trim()) || '';
const useServer = () => !!SERVER && !store.get('apikey', '');
const canTranslate = () => useServer() || !!store.get('apikey', '');
const liveModel = () => MODELS[store.get('liveModel', 'haiku')] ? store.get('liveModel', 'haiku') : 'haiku';
$('modelChips').innerHTML = Object.entries(MODELS).map(([k, m]) => chip('radio', 'model', [k, `${m.name} · ${m.note}`], k === liveModel())).join('');
$('modelChips').addEventListener('change', e => store.set('liveModel', e.target.value));
function renderSpend() {
  const s = store.get('spend', { usd: 0, n: 0 });
  $('spend').textContent = '$' + (s.usd < 1 ? s.usd.toFixed(3) : s.usd.toFixed(2));
  $('spendN').textContent = s.n ? `${s.n} translation${s.n === 1 ? '' : 's'}` : '';
}
function addSpend(usd) { const s = store.get('spend', { usd: 0, n: 0 }); s.usd += usd; s.n += 1; store.set('spend', s); renderSpend(); }
$('spendReset').addEventListener('click', () => { store.set('spend', { usd: 0, n: 0 }); renderSpend(); });
renderSpend();
function renderKey() {
  const has = !!store.get('apikey', '');
  $('keyForget').hidden = !has;
  $('testerLink').hidden = !has;
  $('apiKey').value = '';
  $('apiKey').placeholder = has ? 'Key saved on this phone' : 'sk-ant-…';
  $('keyNote').textContent = has ? 'Saved in this browser on this phone only. Anyone using this phone\'s browser could use it.' : 'Kept only in this browser on this phone, never in the app\'s code.';
  if (SERVER) {
    $('connIntro').textContent = has ? 'Using your own API key on this phone. Forget it to go back to LaurCan\'s shared account.' : 'You\'re using LaurCan\'s shared account, so you don\'t need a key. You can add your own Anthropic API key below if you\'d rather use yours.';
    $('spendTitle').textContent = has ? 'Spent on this phone' : 'Used on this phone (LaurCan\'s account)';
  }
}
$('keySave').addEventListener('click', () => { const v = $('apiKey').value.trim(); if (!v) return; store.set('apikey', v); renderKey(); $('keyNote').textContent = 'Saved. You\'re ready to translate.'; });
$('keyForget').addEventListener('click', () => { store.set('apikey', ''); renderKey(); });
renderKey();

const blobB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(b); });
// Ask Claude. tier: 'haiku' | 'sonnet'. Returns {text, usd}.
async function ask(prompt, images, { tier = 'sonnet', maxTokens = 1400, signal, thorough = false } = {}) {
  const sample = inClaude ? await withTimeout(samplerP, 20000, 'Couldn\'t connect to Claude from this page. Close it and open it again.') : null;
  if (inClaude && !sample) throw { message: 'Claude isn\'t available to this page right now. Close it and open it again.' };
  if (sample) {
    const ctl = new AbortController();
    if (signal) signal.addEventListener('abort', () => ctl.abort());
    const kill = setTimeout(() => ctl.abort(), 120000);
    try {
      let out;
      try { out = await sample(prompt, { images, modelTier: thorough ? 'complex' : tier === 'haiku' ? 'quick' : 'default', signal: ctl.signal }); }
      catch (e) {
        const m = /at most (\d+) images?/i.exec((e && e.message) || '');
        if (!m || images.length <= +m[1]) throw e;
        const keep = +m[1], last = images[images.length - 1], frames = images.slice(0, -1), pick = [];
        for (let i = 0; i < keep - 1; i++) pick.push(frames[Math.round(i * (frames.length - 1) / Math.max(1, keep - 2))]);
        out = await sample(prompt + `\n\nNOTE: only ${keep - 1} of the frames listed above are attached (evenly spread), plus the last image.`, { images: [...pick, last], modelTier: thorough ? 'complex' : tier === 'haiku' ? 'quick' : 'default', signal: ctl.signal });
      }
      clearTimeout(kill);
      return { text: out.text, usd: 0 };
    } catch (e) {
      if (e && e.code === 'not_granted') throw { message: 'Claude access was declined for this page. Allow it to translate.' };
      clearTimeout(kill);
      if (e && e.code === 'rate_limited') throw { message: 'Too many translations in a row. Give it a minute and try again.', code: 'rate' };
      if (ctl.signal.aborted) throw { message: signal && signal.aborted ? 'Stopped.' : 'Claude took too long to answer. Please try again.', code: signal && signal.aborted ? 'abort' : 'timeout' };
      throw { message: 'The translation didn\'t come back' + (e && e.message ? ' (' + e.message + ')' : '') + '. Please try again.' };
    }
  }
  const key = store.get('apikey', ''), viaServer = useServer();
  if (!key && !viaServer) throw { message: 'Add your Anthropic API key under Connection to translate outside the Claude app.', code: 'nokey' };
  const m = MODELS[tier];
  const content = [];
  for (const b of images) content.push({ type: 'image', source: { type: 'base64', media_type: b.type || 'image/jpeg', data: await blobB64(b) } });
  content.push({ type: 'text', text: prompt });
  let r;
  try {
    r = await fetch(viaServer ? SERVER : 'https://api.anthropic.com/v1/messages', {
      method: 'POST', signal,
      headers: viaServer
        ? { 'content-type': 'application/json', 'x-access-code': store.get('accessCode', '') }
        : { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: m.id, max_tokens: maxTokens, messages: [{ role: 'user', content }] })
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw { message: 'Stopped.', code: 'abort' };
    throw { message: 'Couldn\'t reach Anthropic. Check your connection.', code: 'net' };
  }
  let data = null; try { data = await r.json(); } catch {}
  if (!r.ok) {
    const msg = (data && data.error && data.error.message) || '';
    if (r.status === 401 && viaServer) { store.set('access', ''); throw { message: 'Your access code is no longer accepted. Reload the page and ask LaurCan for a new one.', code: 'nokey' }; }
    if (r.status === 401) throw { message: 'Anthropic didn\'t accept that API key. Check it under Connection.', code: 'nokey' };
    if (r.status === 429) throw { message: 'Rate limited by Anthropic. Pausing for a moment.', code: 'rate' };
    if (r.status === 529 || r.status >= 500) throw { message: 'Anthropic is busy right now. Trying again shortly.', code: 'busy' };
    if (/credit/i.test(msg)) throw { message: 'Your Anthropic account is out of credit.', code: 'credit' };
    throw { message: 'Anthropic returned an error: ' + (msg || r.status), code: 'api' };
  }
  const text = (data.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  const u = data.usage || {};
  const usd = ((u.input_tokens || 0) * m.inP + (u.output_tokens || 0) * m.outP) / 1e6;
  addSpend(usd);
  return { text, usd, stop: data.stop_reason };
}


if (inClaude) { $('conn').hidden = true; document.querySelector('.tabbar').classList.add('host'); }

/* ---------- Capture helpers ---------- */
const canvasBlob = (c, type, q) => new Promise(res => c.toBlob(res, type, q));
function frameCanvas(src, w0, h0, maxSide) {
  const scale = Math.min(1, (maxSide || 640) / Math.max(w0, h0));
  const c = document.createElement('canvas');
  c.width = Math.round(w0 * scale); c.height = Math.round(h0 * scale);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c;
}
async function framesFromVideo(file, n, maxSide) {
  const url = URL.createObjectURL(file);
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  v.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0';
  document.body.appendChild(v);
  v.src = url; v.load();
  try {
    await new Promise((res, rej) => {
      const to = setTimeout(() => rej({ message: 'Couldn\'t open the video on this device. Try a shorter clip, or a photo.' }), 15000);
      v.onloadedmetadata = () => { clearTimeout(to); res(); };
      v.onerror = () => { clearTimeout(to); rej({ message: 'This video format couldn\'t be read here. Try recording again, or a photo.' }); };
    });
    try { await withTimeout(v.play(), 3000, ''); } catch {}
    v.pause();
    if (v.readyState < 2) await new Promise(res => { const to = setTimeout(res, 3000); v.onloadeddata = () => { clearTimeout(to); res(); }; });
    const d = isFinite(v.duration) && v.duration > 0 ? v.duration : 1;
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = Math.min(d - 0.05, d * (i + 0.5) / n);
      await new Promise(res => { const to = setTimeout(res, 3000); v.onseeked = () => { clearTimeout(to); res(); }; v.currentTime = Math.max(0, t); });
      if (!v.videoWidth) continue;
      const c = frameCanvas(v, v.videoWidth, v.videoHeight, maxSide);
      const f = { t: +t.toFixed(1), blob: await canvasBlob(c, 'image/jpeg', 0.85), thumb: c.toDataURL('image/jpeg', 0.7) };
      out.push(f); procThumb(f.thumb);
    }
    if (!out.length) throw { message: 'Couldn\'t read any frames from that video here. Try recording again, or a photo.' };
    return { frames: out, duration: d };
  } finally { v.removeAttribute('src'); v.load(); v.remove(); URL.revokeObjectURL(url); }
}
async function frameFromImage(file, maxSide) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const c = frameCanvas(img, img.naturalWidth, img.naturalHeight, maxSide);
    const f = { t: 0, blob: await canvasBlob(c, 'image/jpeg', 0.88), thumb: c.toDataURL('image/jpeg', 0.7) };
    procThumb(f.thumb);
    return { frames: [f], duration: 0 };
  } finally { URL.revokeObjectURL(url); }
}
// Reading a clip's sound. iPhone Safari won't decode a whole .MOV video as audio, so:
// 1) try the file as-is (works in most browsers); 2) pull the AAC audio track out of the
// MOV/MP4 and decode just that; 3) as a last resort, listen to the clip as it plays.
let sharedAC = null;
function audioCtx() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  if (!sharedAC || sharedAC.state === 'closed') { try { sharedAC = new AC(); } catch { return null; } }
  return sharedAC;
}
// called from taps, so the shared context is allowed to run on iPhone
function unlockAudioCtx() { const ac = audioCtx(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); }
const decodeWith = (ac, buf) => new Promise((res, rej) => { try { const p = ac.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } });
let mp4boxP = null;
function loadMp4box() {
  if (window.MP4Box) return Promise.resolve(window.MP4Box);
  if (!mp4boxP) mp4boxP = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'mp4box.min.js'; sc.onload = () => res(window.MP4Box); sc.onerror = () => { mp4boxP = null; rej(new Error('parser unavailable')); }; document.head.appendChild(sc); });
  return mp4boxP;
}
// The AAC settings live in an 'esds' box; iPhone .MOV files tuck it inside a QuickTime 'wave'
// box the parser can't read, so find it in the raw bytes. Falls back to plain AAC-LC settings.
const AAC_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
function findASC(u8, rate, chans) {
  for (let i = 4; i < u8.length - 8; i++) {
    if (u8[i] !== 0x65 || u8[i + 1] !== 0x73 || u8[i + 2] !== 0x64 || u8[i + 3] !== 0x73) continue; // 'esds'
    const end = Math.min(u8.length - 2, i + 120);
    for (let j = i + 8; j < end; j++) {
      if (u8[j] !== 0x05) continue;
      let k = j + 1, len = 0, n = 0;
      do { len = (len << 7) | (u8[k] & 0x7F); n++; } while ((u8[k++] & 0x80) && n < 4);
      if (len < 2 || len > 16 || k + len > u8.length) continue;
      const a = u8.slice(k, k + len), ot = a[0] >> 3, fi = ((a[0] & 7) << 1) | (a[1] >> 7);
      if ([1, 2, 3, 4, 5, 29].includes(ot) && fi <= 12) return a;
    }
  }
  const fi = AAC_RATES.indexOf(rate); if (fi < 0) return null;
  const ch = Math.max(1, Math.min(7, chans || 2));
  return Uint8Array.from([(2 << 3) | (fi >> 1), ((fi & 1) << 7) | (ch << 3)]);
}
// Extract the AAC track and wrap each frame in an ADTS header, which Safari can decode.
async function aacFromVideo(buf) {
  const MP4Box = await loadMp4box();
  return await new Promise((resolve, reject) => {
    const f = MP4Box.createFile(); const frames = []; let asc = null, total = 0, want = 0, tid = 0;
    f.onError = e => reject(new Error('could not parse video: ' + e));
    f.onReady = info => {
      const t = (info.audioTracks || []).find(t => /^mp4a/.test(t.codec));
      if (!t) return reject(new Error('no AAC audio track'));
      tid = t.id; want = t.nb_samples;
      try { asc = f.getTrackById(t.id).mdia.minf.stbl.stsd.entries[0].esds.esd.descs[0].descs[0].data; } catch {}
      if (!asc) asc = findASC(new Uint8Array(buf), t.audio && t.audio.sample_rate, t.audio && t.audio.channel_count);
      if (!asc) return reject(new Error('no audio config'));
      f.setExtractionOptions(t.id, null, { nbSamples: 1e6 }); f.start();
    };
    f.onSamples = (id, user, samples) => {
      if (id !== tid) return;
      for (const sm of samples) { frames.push(sm.data); total += sm.data.length; }
      if (frames.length >= want) finish();
    };
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      if (!frames.length || !asc) return reject(new Error('no audio samples'));
      let ot = asc[0] >> 3, fi = ((asc[0] & 7) << 1) | (asc[1] >> 7), ch = (asc[1] >> 3) & 15;
      if (ot === 5 || ot === 29) ot = 2; // HE-AAC: decode the core AAC-LC layer
      if (ot < 1 || ot > 4 || fi > 12) return reject(new Error('unsupported audio format'));
      const out = new Uint8Array(total + frames.length * 7); let o = 0;
      for (const fr of frames) {
        const len = fr.length + 7;
        out[o] = 0xFF; out[o + 1] = 0xF1; out[o + 2] = ((ot - 1) << 6) | (fi << 2) | (ch >> 2);
        out[o + 3] = ((ch & 3) << 6) | (len >> 11); out[o + 4] = (len >> 3) & 0xFF; out[o + 5] = ((len & 7) << 5) | 0x1F; out[o + 6] = 0xFC;
        out.set(fr, o + 7); o += len;
      }
      resolve(out.buffer);
    };
    try { const ab = buf.slice(0); ab.fileStart = 0; f.appendBuffer(ab); f.flush(); setTimeout(() => (frames.length ? finish() : reject(new Error('no audio samples'))), 50); }
    catch (e) { reject(e); }
  });
}
// Last resort: play the clip silently into the audio engine and record what comes out.
async function audioByPlaying(file, maxSec = 12) {
  const ac = audioCtx(); if (!ac) throw new Error('no audio engine');
  if (ac.state === 'suspended') { try { await ac.resume(); } catch {} }
  if (ac.state !== 'running') throw new Error('audio engine not allowed to run');
  const url = URL.createObjectURL(file), v = document.createElement('video');
  v.src = url; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  try {
    await withTimeout(new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('video unreadable')); }), 10000, 'video load');
    const src = ac.createMediaElementSource(v), proc = ac.createScriptProcessor(4096, 2, 2), mute = ac.createGain(); mute.gain.value = 0;
    const L = [], R = [];
    proc.onaudioprocess = e => { L.push(new Float32Array(e.inputBuffer.getChannelData(0))); R.push(new Float32Array(e.inputBuffer.getChannelData(e.inputBuffer.numberOfChannels > 1 ? 1 : 0))); };
    src.connect(proc); proc.connect(mute); mute.connect(ac.destination);
    const dur = Math.min(maxSec, isFinite(v.duration) ? v.duration : maxSec);
    await v.play();
    await new Promise(res => { const stop = () => res(); v.onended = stop; setTimeout(stop, dur * 1000 + 400); });
    v.pause(); try { src.disconnect(); proc.disconnect(); mute.disconnect(); } catch {}
    const n = L.reduce((s, a) => s + a.length, 0); if (!n) throw new Error('heard nothing');
    const join = arr => { const o = new Float32Array(n); let k = 0; for (const a of arr) { o.set(a, k); k += a.length; } return o; };
    return { chs: [join(L), join(R)], sr: ac.sampleRate };
  } finally { URL.revokeObjectURL(url); v.removeAttribute('src'); }
}
let lastAudioRoute = '';
async function audioFromFile(file) {
  if (!window.DSP) return null;
  const buf = await file.arrayBuffer();
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ac = audioCtx() || (OAC ? new OAC(1, 1, 44100) : null);
  if (!ac) return null;
  const toDSP = ab => { const chs = []; for (let c = 0; c < Math.min(2, ab.numberOfChannels); c++) chs.push(ab.getChannelData(c)); return DSP.analyse(chs, ab.sampleRate, { maxSeconds: 30 }); };
  try { const ab = await decodeWith(ac, buf.slice(0)); lastAudioRoute = 'direct'; return toDSP(ab); } catch {}
  try { const aac = await aacFromVideo(buf); const ab = await decodeWith(ac, aac); lastAudioRoute = 'aac'; return toDSP(ab); } catch (e) { lastAudioRoute = 'aac failed: ' + ((e && e.message) || e); }
  if (file.type.startsWith('video/')) {
    try { const r = await audioByPlaying(file); lastAudioRoute = 'played'; return DSP.analyse(r.chs, r.sr, { maxSeconds: 30 }); } catch (e) { lastAudioRoute += '; play failed: ' + ((e && e.message) || e); }
  }
  return null;
}
if (/[?&]pvtest\b/.test(location.search)) window.__pv = { aacFromVideo, audioByPlaying, audioFromFile, audioCtx, route: () => lastAudioRoute };
/* ---------- Spectrogram ---------- */
const STOPS = [[40,27,21],[96,52,44],[210,60,105],[247,170,120],[255,236,200]];
function colour(t) {
  t = Math.max(0, Math.min(1, t)) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(t)), f = t - i, a = STOPS[i], b = STOPS[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
function drawSpec(a, c) {
  const main = !c; c = c || $('spec');
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(40,27,21)'; g.fillRect(0, 0, c.width, c.height);
  if (!a || !a.spec.frames) { if (main) $('specDur').textContent = 'no sound read'; return; }
  const { data, frames, bins } = a.spec;
  let mx = -1e9; for (let i = 0; i < data.length; i++) if (data[i] > mx) mx = data[i];
  const img = g.createImageData(c.width, c.height);
  for (let x = 0; x < c.width; x++) {
    const f = Math.min(frames - 1, Math.floor(x * frames / c.width));
    for (let y = 0; y < c.height; y++) {
      const b = Math.min(bins - 1, Math.floor((c.height - 1 - y) * bins / c.height));
      const v = Math.max(0, Math.min(1, (data[f * bins + b] - (mx - 70)) / 70));
      const [r, gg, bb] = colour(v * v * 1.1);
      const o = (y * c.width + x) * 4;
      img.data[o] = r; img.data[o + 1] = gg; img.data[o + 2] = bb; img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  g.fillStyle = '#ff8fb1';
  for (const e of a.events) g.fillRect(e.start / a.duration * c.width, c.height - 6, Math.max(3, e.dur / a.duration * c.width), 6);
  if (main) $('specDur').textContent = a.duration + ' s →';
}



/* ---------- Prompt ---------- */
const REGIONS = ['Ears', 'Eyes', 'Brow', 'Mouth', 'Head', 'Posture', 'Coat & hackles', 'Legs & paws', 'Rear end', 'Movement', 'Breathing', 'Voice'];
const KB = `You are Pawlez-vous's reasoning engine: work out what a DOG most likely feels, wants and is attending to from a short clip, then voice it as a short first-person "translation". Be a meticulous, evidence-led behaviourist first, charming second. Owners judge you on noticing what they can see.

INPUTS: frames in time order (or one photo), then, if sound was read, a spectrogram as the last image (x = time, y = 0 Hz bottom to 4 kHz top, brighter = louder, pink ticks = detected sound events), plus on-device acoustic measurements (labels are hints; trust the numbers).

CHECK IN THIS ORDER (do every step before deciding):
1 SAFETY + VISIBILITY. Is she visible? Any sign of pain (hunched or rigid, reluctant to move, guarding a body part, groaning or yelping on moving), struggling to breathe, collapse, overheating (heavy wide-tongue panting at rest, warm day) or serious distress? Put it plainly in care_note.
2 CONTEXT + TRIGGER. Where she is, who/what is there, and what she is oriented to: person, food, toy, door/window, a SCREEN, another animal, a noise. Name the likely trigger.
3 AROUSAL (0 calm to 1 fired up), judged separately from mood: lying still does not mean calm (mendl2010). Markers: raised hackles; any vocalising; fixed stare or tracking; freezing; trembling; panting without heat or exercise; tight closed mouth; ears pinned or pricked hard forward; stiff tail; pacing; repeated licks. Any clear marker: arousal >= 0.5, intensity >= medium, state NOT calm/sleepy/happy-relaxed, and the marker goes in key_clues.
4 VALENCE (unhappy -1 to happy 1), weighing evidence in tiers:
  T1 whole body (most reliable): loose vs stiff; weight forward (approach) vs back (avoid); height normal vs lowered; tail carriage or tuck; movement bouncy/fluid vs stiff/slow/frozen.
  T2 head + face: ear DIRECTION and tension; eyes soft/squinty vs hard/round, whites showing, gaze target; mouth relaxed-open vs tight-closed, corners drawn back, lip lift.
  T3 sound: type and quality (see SOUND).
  T4 weak alone, only adds weight: lip/nose lick, yawn, paw lift, blinking, scratching, shake-off, sniffing the floor.
  Ignore brachycephalic or breed-default features (see THIS DOG). Real states are often BLENDED: say so.
5 SCENARIO. Pick the best-matching pattern from the library, then test one alternative against the single most specific cue you saw. Name cues that don't fit in mixed_signals.
6 FEELINGS + WANTS. Emotions with shares, what she wants now, and what she needs from her human.

SCENARIO LIBRARY (pattern -> reading)
- Content/relaxed: loose body, soft or half-closed eyes, relaxed mouth, slow breathing; on her side = deeply settled.
- Asleep: eyes closed, slow breathing. Twitching, paddling, soft whimpers or muffled barks while asleep = normal dreaming (REM), not distress (sleep).
- Drowsy/bored: drowsiness alternating with restless seeking, sighs, flopping, yawns in a dull setting (burn2017). Needs restlessness or seeking, not stillness alone.
- Alert/vigilant: head up, ears forward, fixed gaze, mouth closed, still; lying "sphinx" with legs under her = ready to spring.
- Curious: approach, sniffing, head tilt, ears forward, brief mouth closure.
- Play: play bow (byosiere2016), relaxed open "play face", bouncy exaggerated moves, role swaps, self-handicapping, short play growls (farago2010), barks in clusters (yin2004).
- Excited anticipation (food, walk, owner, a game): ears pulled forward and together (bremhorst2019), fixed gaze at the source, wiggly body, broad wag, may whine or bark.
- Frustration (blocked from what she wants: dogs on TV, a window, door, out-of-reach toy, being ignored): whining or barking, raised hackles, pacing; face: ears flattened back, more blinking, lips parted, jaw drop, nose licks (bremhorst2019, bremhorst2021); looking away and sniffing the surroundings (pedretti2022). Never "comfortable".
- Attention-seeking/begging: gaze switching between person and the thing she wants, raised inner brow "puppy eyes" aimed at a watching person (kaminski2017), pawing, sitting close, soft whine.
- Affection/attachment: soft, sustained gaze at her person (nagasawa2015), leaning, contact-seeking, loose wag biased to her right (quaranta2007).
- Greeting: wiggling, low sweeping wag, licking, jumping, squinty eyes, maybe whining: pleasant and highly aroused.
- Rivalry for attention: pushing between owner and another dog or pet, nudging, snapping at the rival (harris2014).
- Comforting a person: approaching, nuzzling, soft low approach to someone crying (custance2012).
- Fear/anxiety: lowered body, weight back, tail tucked, ears back/flat, whites of eyes, trembling, freezing, hiding, panting without heat, pacing, clinging to people, trying to escape (beerda1998, gahwiler2020). Bangs, fireworks and thunder are common triggers, and owners often miss the quieter signs (blackwell2013). Vet, grooming and handling commonly cause these signs (doring2009).
- Appeasement: low posture, ears back, squinting, lip licks, rolling over, low wag; it calms tension and is never "guilt" (horowitz2009).
- Guarding/warning: freezing or stiffening over food, a toy, a bed or a person, eating faster, hard stare, whites of eyes, lip lift, low steady growl (jacobs2018, farago2017, taylor2009). Next steps would be snapping.
- Pain/discomfort: hunched or rigid, slow or reluctant, stiff, restless or unusually still, quiet or indifferent, whimpering or groaning on moving (reid2007). Note it in care_note; never diagnose.

KEY CUES
- Raised hackles (piloerection): involuntary sign of AROUSAL, not aggression in itself; seen with fear, surprise, excitement, frustration, even play. The meaning comes from the rest of the body and context. Pattern readings are expert opinion.
- Screens: dogs engage most with animals, especially dogs, on a TV or screen, and many react to animal sounds from it (donohue2024).
- Tail wag side, only if seen clearly from behind: biased to her right = approach/positive, to her left = withdrawal/negative (quaranta2007, siniscalchi2013); weak evidence.
- Lip/nose licks also rise just because a person is watching (pedretti2022) and in positive anticipation: weak evidence of worry alone. Lip licking rises at angry human faces (albuquerque2018).
- "Guilty look" reflects the owner's reaction, not guilt (horowitz2009).

SOUND
- Barks: disturbance barks lower, harsher, faster, less varied; isolation and play barks higher, more tonal; play barks in clusters (yin2004, pongracz2005). Machines read bark context at about 43% (molnar2008).
- Growls: play growls short with short gaps; guarding growls longer, lower, steadier (farago2010, farago2017, taylor2009).
- Whines: aroused WANTING: frustration, anticipation, appeal or distress, by context. Rough, broken or noisy whines in the spectrogram (non-linear phenomena) mean more stress (marx2021). Whining at something out of reach = frustrated excitement or strong interest.
- Howls: social contact or a reply to sounds. Snorts, snores, snuffles in short-faced breeds = airway noise (boas).
- Low and harsh leans assertive; high and tonal leans fearful, appeasing or friendly (morton1977); use lightly.

CONFIDENCE (never above 80): 15-35 if partly visible, blurry or conflicting; 35-60 typical; 60-80 only when body, face and sound agree. No dog visible: dog_visible false, confidence < 10, playful line about not being in shot.

TRANSLATION = her INNER MONOLOGUE, as if she could talk: what she THINKS right now. Her opinion of the trigger, what she wants to happen, what she expects next, what she wants from her human, in HER VOICE (see THIS DOG). Dog thinking is concrete and in the moment: that thing, that person, that food, that noise, my sofa, my human.
- NEVER describe her body, gaze, posture or actions, or what the camera shows ("I'm lying here", "my ears are up", "has my whole attention", "I'm watching", "I'm not quite sure about it"). The panels cover that.
- Name the actual trigger and give her take on it. No generic reassurance or therapy-speak ("I trust you", "tell me it's alright", "I feel safe with you") unless the evidence is fear or appeasement.
- Same reading, different voice: the voice changes the wording, never the feeling. Real fear or pain is never played for laughs: keep it gentle. Dry, cheeky or darkly funny humour is welcome when she's fine, but never about death, illness, injury or her actual distress.
- 1-3 short sentences, <= 40 words, no emoji, sounds natural read aloud.
BAD: "Something over there has my whole attention, and I'm not quite sure about it. Please look too."
GOOD (sassy; frustrated, whining, hackles up at a dog on TV): "Excuse me? There's a dog IN my telly, barking in MY house, and nobody's doing a thing about it."
GOOD (sweet; settled, soft eyes, on the sofa next to her person): "This is my favourite bit of the day. You, me, the blanket. Don't you dare get up."
GOOD (dramatic; excited anticipation at the treat cupboard): "That cupboard. I know what lives in there. Open it. Open it now, I'm begging you."

OUTPUT only JSON, no fences. Keep to the word limits; be concrete, no filler.
{"dog_visible":true,
"context_inferred":"<=15 words, with how sure",
"state":"playful|excited|happy-relaxed|affectionate|calm|sleepy|curious-alert|vigilant|attention-seeking|begging|frustrated|anxious|fearful|appeasing|warning|uncomfortable",
"situation":"home-rest|play|food|walk|car|visitors|other-dogs|alone|vet-grooming|bedtime|cuddles|training",
"state_label":"2-4 words naming the FEELING blend (e.g. 'Riled up and wary', 'Blissfully settled'), never the activity",
"secondary_label":"second strongest state or ''",
"valence":0.2,"arousal":0.5,"confidence":55,
"feeling_summary":"3-4 warm sentences, 60-80 words: the dominant feeling and its strength, the secondary feelings and how they pull together or against each other, what is driving them (linked to clues), and how settled she is overall. Emotional language, not a description of the video.",
"emotions":[{"name":"content","share":60},{"name":"watchful","share":40}],
"intensity":"low|medium|high",
"wants":"<=8 words","needs_from_you":"<=12 words",
"key_clues":[{"clue":"<=10 words","why":"<=12 words"}],
"translation":"...",
"body_map":[{"region":"Ears|Eyes|Brow|Mouth|Head|Posture|Coat & hackles|Legs & paws|Rear end|Movement|Breathing|Voice","seen":"<=10 words","means":"<=8 words","strength":"strong|moderate|weak"}],
"not_visible":["regions you could not see"],
"mixed_signals":"<=25 words, or 'None'",
"attending_to":"<=8 words","likely_next":"<=10 words",
"sound":{"summary":"<=15 words","means":"<=15 words"},
"alternatives":[{"state_label":"...","why":"<=15 words"}],
"care_note":"ONLY if you saw a sign of pain, illness or real distress: say which. Otherwise an empty string. Never write that nothing was seen, and never put training or lead advice here",
"best_frame":1,"dog_box":[0.2,0.3,0.8,0.95],
"marks":[{"part":"Ears","label":"Ears: soft","means":"relaxed","x":0.42,"y":0.18}],
"basis":["2-5 ids from: mendl2010, bremhorst2019, bremhorst2021, pedretti2022, marx2021, donohue2024, piloerection, quaranta2007, siniscalchi2013, reid2007, gahwiler2020, blackwell2013, doring2009, jacobs2018, harris2014, custance2012, nagasawa2015, burn2017, sleep, yin2004, molnar2008, pongracz2005, farago2010, farago2017, taylor2009, morton1977, beerda1998, byosiere2016, kaminski2017, albuquerque2018, horowitz2009, leaver2008, hobkirk2024, eretova2025, ferres2022, abzaliev2024, boas"]}
best_frame: which still frame, counting from 1, shows her best: the most of her body in shot, biggest and sharpest. Never a frame she isn't in. (1 for a photo.) dog_box: her whole visible body in THAT frame as [left, top, right, bottom], fractions of its width and height. marks: 4-6 things you read, all placed on THAT frame and spread from head to tail: choose from Ears, Eyes, Mouth, Head, Posture, Coat, Legs, Tail, and only parts you can see there. If she made a sound, add one for Voice at her mouth. part: that word. label: the part, a colon, then 1-2 words, like 'Ears: pricked', 'Tail: low, still', 'Voice: soft whine'. means: what it suggests, 5 words at most, like 'interested, not worried'. x and y: the exact spot, as fractions of that frame's width and height from its top left. emotions: 2-4, shares sum to 100, strongest first. key_clues: exactly 3. body_map: every VISIBLE region from that list, in that order; list the rest in not_visible. One alternative. "sound" is null for a photo.`;

function buildPrompt(meta) {
  const d = activeDog() || {};
  const P = pron(d);
  return `${KB}

THIS DOG
${Breeds.guide(d)}
Refer to the dog as "${P.subj}/${P.obj}/${P.pos}" everywhere in your output, even where these instructions say "she" or "her".
${knownBlock(d)}
THIS CLIP
- Dog's name: ${meta.name || 'not given'}
- ${P.pos.toUpperCase()} VOICE for the translation: ${voiceBlock(d)}${careContext(d)}
- Media: ${meta.kind === 'live' ? `live camera, about ${meta.duration} s; ${meta.frameTimes.length} frames at ${meta.frameTimes.join(', ')} s from the oldest` : meta.kind === 'video' ? `video, ${meta.duration.toFixed(1)} s; ${meta.frameTimes.length} frames at ${meta.frameTimes.join(', ')} s` : 'single photo'}
- Spectrogram image included: ${meta.hasSpec ? 'yes, it is the last image' : 'no'}
- Measured audio: ${meta.audio ? JSON.stringify(meta.audio) : (meta.kind === 'image' ? 'none (photo)' : 'the audio could not be read on this device')}${meta.prior ? `

EARLIER READING OF THIS SAME CLIP (made from the full ${meta.prior.kind === 'image' ? 'photo' : 'video and sound'}; only one still frame is attached now, so rely on this for what the video and sound showed):
${JSON.stringify({ context: meta.prior.context, read_as: meta.prior.state_label, emotions: meta.prior.emotions, key_clues: meta.prior.clues, body_map: meta.prior.body, sound: meta.prior.sound, situation: meta.prior.situation })}
Keep the same "situation" unless the owner's factual context changes it.` : ''}${meta.owner ? `

OWNER'S VIEW OF THIS CLIP: they rated your earlier reading "${RATE_TXT[meta.owner.rating] || meta.owner.rating}".${meta.owner.note ? ` They said: "${meta.owner.note}".` : ''}${meta.owner.felt && meta.owner.felt.length ? ` They think ${P.subj} felt: ${meta.owner.felt.join(', ')}.` : ''}
Treat this as a HYPOTHESIS to test, not a fact. Separate factual context (what happened before or off camera, routines, history), which you should normally accept unless the clip contradicts it, from interpretations of feelings, which you must test against the frames, the sound, the breed guidance and the research. For each interpretive claim: if the evidence supports it, adopt it and add it to key_clues or body_map with a strength that reflects how well it fits; if the evidence argues against it, keep the evidence-based reading and explain respectfully what in the clip doesn't fit and what would support their view. Never change the reading just because the owner suggested it. Use "mixed_signals" to explain how their view changed or didn't change the reading, and add this field to the JSON:
 "owner_check":{"verdict":"supported|partly supported|not supported","why":"1-2 sentences naming the specific evidence for and against"}` : ''}`;
}
function parseJson(text) {
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  if (s < 0 || e <= s) throw new Error('no json');
  return JSON.parse(text.slice(s, e + 1));
}
// Rescue a reply that is slightly malformed or was cut off: strip fences and trailing commas,
// then close any open string, object or array, trimming back to the last complete item if needed.
function repairJson(text) {
  let src = String(text || '').replace(/```(?:json)?/gi, '').trim();
  const i = src.indexOf('{'); if (i < 0) return null;
  src = src.slice(i).replace(/[\u201c\u201d]/g, '"');
  const close = t => {
    let inStr = false, esc = false; const stack = [];
    for (const ch of t) {
      if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') inStr = true; else if (ch === '{' || ch === '[') stack.push(ch); else if (ch === '}' || ch === ']') stack.pop();
    }
    let out = t + (inStr ? '"' : '');
    out = out.replace(/,\s*$/, '').replace(/:\s*$/, ': null');
    while (stack.length) out += stack.pop() === '{' ? '}' : ']';
    return JSON.parse(out.replace(/,\s*([}\]])/g, '$1'));
  };
  let t = src;
  for (let k = 0; k < 40 && t.length > 2; k++) {
    try { return close(t); } catch {}
    const cut = Math.max(t.lastIndexOf(','), t.lastIndexOf('{', t.length - 2) + 1);
    if (cut <= 1) break; t = t.slice(0, cut);
  }
  return null;
}
// A reading is usable once it has a state and a translation.
function readReply(text) {
  try { return normalise(parseJson(text)); } catch {}
  const j = repairJson(text);
  return j && (j.translation || j.state) ? normalise(j) : null;
}
const clamp = (v, a, b, d) => { v = Number(v); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
const str = v => String(v ?? '').trim();
function normalise(r) {
  const bm = Array.isArray(r.body_map) ? r.body_map : Array.isArray(r.signals) ? r.signals.map(s => ({ region: s.cue, seen: s.seen, means: s.means, strength: s.strength })) : [];
  return {
    dog_visible: r.dog_visible !== false,
    context: str(r.context_inferred),
    state: str(r.state) || 'calm',
    state_label: str(r.state_label) || 'Hard to say',
    secondary: str(r.secondary_label),
    valence: clamp(r.valence, -1, 1, 0), arousal: clamp(r.arousal, 0, 1, 0.5),
    confidence: Math.round(clamp(r.confidence, 0, 80, 30)),
    headline: str(r.feeling_summary) || str(r.headline), translation: str(r.translation) || '…',
    emotions: Array.isArray(r.emotions) ? r.emotions.slice(0, 4).map(x => ({ name: str(x.name), share: Math.round(clamp(x.share, 0, 100, 0)) })).filter(x => x.name) : [],
    intensity: str(r.intensity), wants: str(r.wants), needs: str(r.needs_from_you),
    clues: Array.isArray(r.key_clues) ? r.key_clues.slice(0, 3).map(c => ({ clue: str(c.clue), why: str(c.why) })) : [],
    body: (() => {
      const vis = bm.slice(0, 12).map(b => ({ region: str(b.region), seen: str(b.seen), means: str(b.means), strength: str(b.strength) }));
      const nv = (Array.isArray(r.not_visible) ? r.not_visible : []).map(str).filter(x => x && !vis.some(v => v.region === x));
      const all = vis.concat(nv.map(x => ({ region: x, seen: 'not visible', means: '', strength: 'not visible' })));
      return all.sort((a, b) => (REGIONS.indexOf(a.region) + 99) % 99 - (REGIONS.indexOf(b.region) + 99) % 99);
    })(),
    mixed: str(r.mixed_signals), focus: str(r.attending_to), next: str(r.likely_next),
    sound: r.sound && typeof r.sound === 'object' ? { summary: str(r.sound.summary), means: str(r.sound.means) } : null,
    alternatives: Array.isArray(r.alternatives) ? r.alternatives.slice(0, 1).map(a => ({ state_label: str(a.state_label), why: str(a.why) })) : [],
    best: Math.max(1, Math.round(+r.best_frame) || 1), box: (() => { const b = Array.isArray(r.dog_box) ? r.dog_box.slice(0, 4).map(v => clamp(v, 0, 1, -1)) : []; return b.length === 4 && b.every(v => v >= 0) && b[2] - b[0] > .04 && b[3] - b[1] > .04 ? b.map(v => Math.round(v * 1000) / 1000) : null; })(),
    marks: (Array.isArray(r.marks) ? r.marks : []).slice(0, 7).map(m => ({ part: str(m && m.part).split(/[\s:]/)[0].slice(0, 10) || str(m && m.label).split(/[\s:]/)[0].slice(0, 10), label: str(m && m.label).split(/\s+/).slice(0, 4).join(' ').slice(0, 26), means: str(m && m.means).slice(0, 44), x: clamp(m && m.x, 0, 1, -1), y: clamp(m && m.y, 0, 1, -1) })).filter(m => m.label && m.x > 0 && m.y > 0),
    care_note: cleanNote(str(r.care_note)), situation: str(r.situation),
    ownerCheck: r.owner_check && typeof r.owner_check === 'object' ? { verdict: str(r.owner_check.verdict), why: str(r.owner_check.why) } : null,
    basis: Array.isArray(r.basis) ? r.basis.filter(b => REFS[b]).slice(0, 6) : []
  };
}

/* ---------- Render ---------- */
const MOOD = { affectionate: 'happy', playful: 'happy', excited: 'happy', 'happy-relaxed': 'happy', calm: 'calm', sleepy: 'sleepy', 'curious-alert': 'alert', vigilant: 'alert', 'attention-seeking': 'alert', begging: 'alert', frustrated: 'grumpy', warning: 'grumpy', anxious: 'worried', fearful: 'worried', appeasing: 'worried', uncomfortable: 'worried' };
const STR = { strong: 3, moderate: 2, weak: 1 };
let lastResult = null;
function renderStage(r, img) {
  const s = $('stage'); s.classList.remove('idle'); $('trHint').hidden = true; $('trFilm').hidden = true;
  $('dog').dataset.mood = MOOD[r.state] || 'calm';
  const same = img && TR.src === img; if (img) { if (!same) $('stageImg').src = img; s.classList.add('photo'); } else s.classList.remove('photo');
  const say = $('say'); say.textContent = r.translation; say.dataset.full = r.translation; fitHead(say, 45, 26); say.classList.remove('new'); void say.offsetWidth; say.classList.add('new');
  $('mLabel').textContent = r.state_label; $('mConf').textContent = sureT(r.confidence); trConf(r);
  $('care').hidden = !r.care_note; $('care').textContent = r.care_note;
  $('acts').hidden = false; $('sayT').textContent = `Hear ${pron(activeDog()).obj} say it`;
  TR.box = r.box || null; // the outline may already be there from while she was being read; otherwise it draws itself in when it's ready
  if (same) { TR.marks = r.marks || []; TR.anim = 1; requestAnimationFrame(layTranslate); } else trStage(img, r.marks, r.ol);
  paintHead(); if (typeof placeA2hs === 'function') placeA2hs();
}
function renderWhy(r, extra) {
  const n = extra.name;
  $('whyEmpty').hidden = true; $('whyBody').hidden = false;
  $('whyTitle').textContent = n ? `How ${n}'s feeling` : 'How she\'s feeling';
  $('whyWhen').textContent = new Date(extra.t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  $('stateLabel').textContent = r.state_label;
  $('intensity').hidden = !r.intensity; $('intensity').textContent = r.intensity ? `${r.intensity[0].toUpperCase()}${r.intensity.slice(1)} intensity` : '';
  $('feeling').textContent = r.headline;
  const emos = r.emotions.length ? r.emotions : [{ name: r.state_label, share: 100 }];
  const tot = emos.reduce((s, x) => s + x.share, 0) || 1;
  $('emotions').innerHTML = emos.map(x => { const p = Math.round(x.share / tot * 100); return `<div><span>${esc(x.name[0].toUpperCase() + x.name.slice(1))}</span><i><b style="width:${p}%"></b></i><span>${p >= 60 ? 'Mostly' : p >= 30 ? 'Partly' : 'A little'}</span></div>`; }).join('');
  $('wants').textContent = r.wants || r.focus || 'Not clear from the clip.';
  $('needs').textContent = r.needs || 'Nothing in particular.';
  $('next').textContent = r.next || 'Hard to say.';
  $('confPct').textContent = lcf(sureT(r.confidence));
  const clues = r.clues.length ? r.clues : r.body.filter(b => STR[b.strength] === 3).slice(0, 3).map(b => ({ clue: `${b.region}: ${b.seen}`, why: b.means }));
  $('clues').innerHTML = clues.map((c, i) => `<li><span>${i + 1}</span><div><p>${esc(c.clue)}</p><p>${esc(c.why)}</p></div></li>`).join('') || '<li><div><p class="muted">No single clue stood out.</p></div></li>';
  $('mixedWrap').hidden = !r.mixed || /^none/i.test(r.mixed); $('mixed').textContent = r.mixed;
  $('contextTxt').textContent = r.context ? `Situation: ${r.context}` : '';
  $('bodyMap').innerHTML = r.body.map(b => { const nv = /not visible/i.test(b.strength) || /^not visible/i.test(b.seen); return `<li class="${nv ? 'nv' : ''}"><b>${esc(b.region)}</b><div><p>${esc(b.seen)}</p>${b.means && !nv ? `<p>${esc(b.means)}</p>` : ''}</div><span class="str" title="${esc(b.strength)}">${[1,2,3].map(i => `<i class="${!nv && i <= (STR[b.strength] || 0) ? 'on' : ''}"></i>`).join('')}</span></li>`; }).join('') || '<li><div><p>No details came back.</p></div></li>';
  $('frames').innerHTML = (extra.thumbs || []).map(t => `<img src="${t}" alt="">`).join('');
  $('soundTxt').textContent = r.sound ? [r.sound.summary, r.sound.means].filter(Boolean).join(' ') : (extra.kind === 'image' ? 'Photos have no sound.' : 'No sound reading.');
  const counts = extra.audio ? extra.audio.counts : {};
  $('evs').innerHTML = Object.entries(counts).map(([k, v]) => `<span class="pill">${esc(k)} × ${v}</span>`).join('') + (extra.audio && Object.keys(counts).length ? '<span class="pill" style="background:none;color:var(--muted)">measured on your phone</span>' : '');
  $('alts').innerHTML = r.alternatives.map(a => `<div><b>${esc(a.state_label)}</b><p class="muted">${esc(a.why)}</p></div>`).join('') || '<div class="muted">Nothing else stood out.</div>';
  $('basis').innerHTML = r.basis.map(b => `<a href="${REFS[b].l}">${esc(REFS[b].t)}</a>`).join('') || '<span class="muted">General canine behaviour literature</span>';
}

/* ---------- Processing UI ---------- */
function procStart() { $('stage').classList.add('busy'); $('stage').classList.remove('idle'); $('acts').hidden = true; $('trFilm').hidden = true; $('trHint').hidden = true; $('trConf').innerHTML = ''; $('trMarks').innerHTML = ''; TR.pct = 4; TR.box = null; window.scrollTo(0, 0); $('procThumbs').innerHTML = ''; procStep('Watching…', 8); stopSpeaking(); }
function procStep(txt, pct) { $('procTxt').textContent = txt; $('procBar').style.width = pct + '%'; TR.pct = Math.max(TR.pct, pct); trProgress(); }
function procThumb(src) { const t = $('procThumbs'); if (!$('stage').classList.contains('busy') || t.children.length >= 4) return; const i = new Image(); i.src = src; i.alt = ''; t.appendChild(i); }
function procEnd() { $('stage').classList.remove('busy'); $('procTime').textContent = ''; if (!lastResult) trIdle(); }

/* ---------- Full reading ---------- */
let busy = false, current = null;
async function maxImages() {
  if (!inClaude) return 5;
  const sample = await withTimeout(samplerP, 20000, 'Couldn\'t connect to Claude from this page. Close it and open it again.');
  let n = 4; // the Claude app currently allows up to 4 images per request
  try {
    const lim = await withTimeout(sample.limits(), 8000, 'x');
    if (lim && lim.images === false) throw { message: 'Image reading isn\'t available here.', code: 'noimg' };
    if (lim) for (const [k, v] of Object.entries(lim)) if (/image/i.test(k) && typeof v === 'number' && v > 0) n = Math.min(n, v);
  } catch (e) { if (e && e.code === 'noimg') throw e; }
  return n;
}
async function fullReading(getMedia, getAudio, kind, opts = {}) {
  if (busy) return;
  busy = true; $('toast').hidden = true; unlockSpeech(); procStart();
  const t0 = Date.now(); const timer = setInterval(() => { $('procTime').textContent = Math.round((Date.now() - t0) / 1000) + 's'; }, 1000);
  const name = dogName();
  try {
    const maxImg = await maxImages();
    procStep(name ? `Listening to ${name}. Every sigh is evidence…` : 'Listening. Every sigh is evidence…', 18);
    let audio = null;
    try { audio = await withTimeout(getAudio(), 25000, 'audio'); } catch { audio = null; }
    const hasSound = !!(audio && !audio.quiet);
    procStep(name ? `Watching ${name} like a hawk. A hawk who loves dogs…` : 'Watching closely…', 32);
    const media = await getMedia(Math.max(1, Math.min(6, maxImg - (hasSound ? 1 : 0))));
    drawSpec(audio);
    { const th = media.frames.map(f => f.thumb), hr = th[Math.floor((th.length - 1) / 2)]; if (hr) { $('stageImg').src = hr; $('stage').classList.add('photo'); TR.seen = {}; trStage(hr).then(o => bestStill(th, hr, o)).catch(() => {}); } }
    const specBlob = hasSound ? await canvasBlob($('spec'), 'image/png') : null;
    procStep('Reading head to tail…', 55);
    const QUIPS = ['Decoding the side-eye…', 'Interrogating the tail…', 'Checking whether that was a sigh or a judgement…', 'Asking the big question: is this about food?', 'Reading the ears. They have a lot to say…', 'Analysing the snoot…', 'Consulting 15,000 years of dog history…', 'Weighing the mixed signals…', 'Comparing notes with the research…', 'Pretending this is easy…'];
    let qi = Math.floor(Math.random() * QUIPS.length), qn = 0;
    const slow = setInterval(() => procStep(QUIPS[qi++ % QUIPS.length], Math.min(90, 58 + ++qn * 3)), 2600);
    const meta = { name, pers: persVal(), kind, duration: media.duration, frameTimes: media.frames.map(f => f.t), hasSpec: !!specBlob, audio: DSP.summary(audio), owner: opts.owner || null, prior: opts.prior || null };
    const images = media.frames.map(f => f.blob); if (specBlob) images.push(specBlob);
    lastMedia = { media, audio, kind };
    let text, stop;
    try { ({ text, stop } = await ask(buildPrompt(meta), images, { tier: 'sonnet', maxTokens: 3500, thorough: true })); }
    finally { clearInterval(slow); }
    procStep('Translating from dog. Some words don\'t exist in English…', 92);
    let r = stop === 'max_tokens' ? null : readReply(text);
    if (!r || !r.translation || r.translation === '…') {
      // one automatic retry before bothering the owner
      procStep('Dropped a thought. Picking it back up…', 94);
      try { ({ text } = await ask(buildPrompt(meta) + '\n\nIMPORTANT: your previous reply was cut off or was not valid JSON. Reply again with ONLY the JSON object, keeping strictly to the word limits.', images, { tier: 'sonnet', maxTokens: 4000, thorough: true })); r = readReply(text) || r; } catch (e) { if (!r) throw e; }
    }
    if (!r) { try { store.set('lastBadReply', String(text || '').slice(0, 3000)); } catch {} throw { message: 'The reading came back garbled. Please try again.', retry: true }; }
    const thumbs = media.frames.map(f => f.thumb);
    const hero = r.dog_visible ? thumbs[Math.min(thumbs.length, r.best) - 1] : '';
    const extra = { name, kind, audio, thumbs, t: Date.now() };
    lastResult = r;
    procEnd();
    renderStage(r, hero); renderWhy(r, extra);
    if (r.dog_visible || (audio && !audio.quiet)) recordReading(r, extra, hero, opts); else setTimeout(() => toast(`${name || 'Your dog'} isn’t in that one, so I’ve left it out of the diary.`), 600);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (speakOn()) speak(r.translation);
  } catch (e) {
    procEnd();
    toast((e && e.message) || 'Something went wrong. Please try again.', current ? () => runCurrent() : null);
    if (e && e.code === 'nokey') openSheet();
  } finally { clearInterval(timer); busy = false; }
}
function runCurrent() {
  if (!current) return;
  const { file, kind } = current;
  fullReading(n => kind === 'video' ? framesFromVideo(file, n, 1024) : frameFromImage(file, 1280), () => kind === 'video' ? audioFromFile(file) : Promise.resolve(null), kind);
}
function setFile(file) {
  if (!file) return;
  current = { file, kind: file.type.startsWith('image/') ? 'image' : 'video' };
  showTab('read'); runCurrent();
}
for (const id of ['inVideo', 'inLib']) $(id).addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; setFile(f); });

/* ================================================================
   Dogs, saved data, feedback, personality profile and game
   ================================================================ */
let lastMedia = null;
const PRON = { she: { subj: 'she', obj: 'her', pos: 'her', Subj: 'She' }, he: { subj: 'he', obj: 'him', pos: 'his', Subj: 'He' } };
const pron = d => PRON[(d && d.pronoun) || 'she'] || PRON.she;
const RATES = [['spot', 'Spot on'], ['partly', 'Partly'], ['off', 'Not really']];
const RATE_TXT = { spot: 'spot on', partly: 'partly right', off: 'not really right' };
const RATE_SCORE = { spot: 1, partly: 0.5, off: 0 };
const EMO_WORDS = ['content', 'relaxed', 'sleepy', 'playful', 'excited', 'happy', 'affectionate', 'curious', 'alert', 'watchful', 'hopeful', 'anticipating', 'bored', 'unsure', 'frustrated', 'annoyed', 'anxious', 'fearful', 'uncomfortable'];
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : '';
const uidGen = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Storage: the platform database in Claude; this browser elsewhere ---------- */
const Store = (() => {
  let mode = 'local', db = null, assets = null, base = '';
  const queues = {}, lifeSaved = {};
  const ready = (async () => {
    if (!inClaude || store.get('localMode', false)) return 'local';
    try {
      const [d, u] = await withTimeout(Promise.all([claudeUse('db'), claudeUse('user')]), 15000, 'x');
      if (d && u) {
        const id = await withTimeout(u.id(), 8000, 'x');
        let canWrite = null; try { canWrite = await withTimeout(u.can('data.write'), 5000, 'x'); } catch {}
        if (id && canWrite !== false) { db = d; base = 'data/users/' + id; mode = 'db'; assets = await withTimeout(claudeUse('assets'), 8000, 'x').catch(() => null); }
      }
    } catch {}
    return mode;
  })();
  // one write at a time per document; a refused write means this viewer can't save to the
  // shared database (e.g. someone the app was shared with), so fall back to this browser.
  let onFallback = null;
  const queued = (key, fn, local) => (queues[key] = (queues[key] || Promise.resolve()).catch(() => {}).then(async () => {
    if (mode !== 'db') return local();
    try { return await fn(); }
    catch (e) {
      if (e && (e.code === 'invalid_argument' || e.code === 'not_granted' || e.code === 'revoked')) { mode = 'local'; store.set('localMode', true); if (onFallback) onFallback(); return local(); }
      throw e;
    }
  }));
  const strip = o => JSON.parse(JSON.stringify(o));
  return {
    ready, get mode() { return mode; },
    async loadAll() {
      await ready;
      if (mode === 'db') {
        const q = await withTimeout(db.collection(base).get(), 15000, 'Couldn\'t reach your saved dogs. Check your connection and reopen the app.');
        let settings = null; const dogs = [];
        for (const d of q.docs) { if (d.id === 'settings') settings = strip(d.data()); else if (d.id.startsWith('dog_')) dogs.push({ ...strip(d.data()), id: d.id.slice(4) }); }
        await Promise.all(dogs.map(async d => {
          const L = await withTimeout(db.doc(`${base}/dog_${d.id}`).collection('life').get(), 15000, 'Couldn\'t reach your saved dogs. Check your connection and reopen the app.'), c = d.care = { ...(d.care || {}) }, have = lifeSaved[d.id] = {}, N = new Map((c.notes || []).map(n => [n.id, n])); c.day = { ...(c.day || {}) }; c.folded = (c.folded || []).slice();
          for (const x of L.docs) { const v = JSON.parse(JSON.stringify(x.data() || {})); have[x.id] = JSON.stringify([v.day || {}, v.notes || []]); Object.assign(c.day, v.day || {}); for (const n of v.notes || []) N.set(n.id, n); c.folded.push(...(v.folded || [])); }
          c.notes = [...N.values()].sort((a, b) => a.t - b.t); c.folded = [...new Set(c.folded)].slice(-400);
        }));
        return { settings, dogs, fromCache: q.metadata && q.metadata.fromCache };
      }
      return { settings: store.get('settings2', null), dogs: store.get('dogs', []), fromCache: false };
    },
    set onFallback(fn) { onFallback = fn; },
    saveSettings(o) {
      const local = () => { store.set('settings2', o); };
      return mode === 'db' ? queued('settings', () => db.doc(`${base}/settings`).set(strip(o)), local) : Promise.resolve(local());
    },
    saveDog(dog) {
      const { id, ...body } = dog;
      const local = () => { const list = store.get('dogs', []).filter(x => x.id !== id); list.push(dog); list.sort((a, b) => (a.created || 0) - (b.created || 0)); store.set('dogs', list); };
      return mode === 'db' ? queued('dog_' + id, async () => {
        const o = strip(body), c = o.care || {}, ref = db.doc(`${base}/dog_${id}`), Q = {}, qk = (y, m) => `${y}q${Math.floor((m - 1) / 3) + 1}`, at = k => Q[k] || (Q[k] = { day: {}, notes: [] }), have = lifeSaved[id] || (lifeSaved[id] = {});
        for (const [k, v] of Object.entries(c.day || {})) at(qk(k.slice(0, 4), +k.slice(5, 7))).day[k] = v; for (const n of c.notes || []) { const t = new Date(n.t); at(qk(t.getFullYear(), t.getMonth() + 1)).notes.push(n); } for (const k in have) at(k);
        // her history goes first: if the second save fails, the folded list stops the same walk being counted twice
        for (const k in Q) { const s = JSON.stringify([Q[k].day, Q[k].notes]); if (have[k] === s) continue; await ref.collection('life').doc(k).set({ ...Q[k], folded: c.folded || [] }); have[k] = s; }
        delete c.day; delete c.notes; delete c.folded;
        if (Array.isArray(c.log)) { const old = c.log.filter(x => x.route).sort((a, b) => a.t - b.t); let n = JSON.stringify(o).length; while (n > 235000 && old.length) { const x = old.shift(); n -= JSON.stringify(x.route).length; delete x.route; } }
        await ref.set(o);
      }, local) : Promise.resolve(local());
    },
    async listReadings(dogId) {
      await ready;
      if (mode === 'db') {
        const q = await withTimeout(db.doc(`${base}/dog_${dogId}`).collection('readings').orderBy('t', 'desc').limit(500).get(), 15000, 'Couldn\'t load the diary.');
        return q.docs.map(d => ({ ...strip(d.data()), id: d.id }));
      }
      return store.get('readings:' + dogId, []);
    },
    putReading(dogId, rec) {
      const { id, ...body } = rec;
      const local = () => { const list = store.get('readings:' + dogId, []).filter(x => x.id !== id); list.push(rec); list.sort((a, b) => b.t - a.t);
        let keep = list.slice(0, 150);
        while (!store.set('readings:' + dogId, keep) && keep.length > 5) keep = keep.slice(0, keep.length - 10); };
      return mode === 'db' ? queued('r_' + id, () => db.doc(`${base}/dog_${dogId}`).collection('readings').doc(id).set(strip(body)), local) : Promise.resolve(local());
    },
    // Photos go to the platform's file store, never into database documents.
    async saveImage(dataUrl) {
      if (!dataUrl) return { img: '' };
      if (mode === 'db') {
        if (!assets) return { img: '' };
        // (falls through to the data URL below only if the database is unavailable)
        try {
          const bin = atob(dataUrl.split(',')[1]); const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          const r = await withTimeout(assets.upload(new Blob([arr], { type: 'image/jpeg' })), 25000, 'x');
          return { img: '/_blob/' + r.id, asset: r.id, url: r.url };
        } catch { return { img: '' }; }
      }
      return { img: dataUrl };
    }
  };
})();
function shrink(dataUrl, max) {
  return new Promise(res => {
    if (!dataUrl) return res('');
    const img = new Image();
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.72)); };
    img.onerror = () => res('');
    img.src = dataUrl;
  });
}
const safeImg = u => (typeof u === 'string' && (u.startsWith('data:image/') || u.startsWith('/_blob/') || u.startsWith('https://'))) ? u : '';

/* ---------- App state ---------- */
Store.onFallback = () => { try { store.set('dogs', S.dogs.slice()); store.set('settings2', S.settings); toast('Your diary is being kept in this browser on this device.'); } catch {} };
const S = { settings: { activeDog: '', speakOn: true, voice: null }, settingsLoaded: false, dogs: [], readings: [], sessionImg: {}, loadFailed: false };
function activeDog() { return S.dogs.find(d => d.id === S.settings.activeDog) || S.dogs[0] || null; }
let settingsTimer = null;
function saveSettings() {
  S.settings.speakOn = speakOn(); S.settings.voice = store.get('voice', null);
  if (!S.settingsLoaded) return; // never overwrite saved settings before they've been read
  clearTimeout(settingsTimer);
  settingsTimer = setTimeout(() => Store.saveSettings(S.settings).catch(() => {}), 700);
}
$('speakOn').addEventListener('change', saveSettings);
$('voices').addEventListener('change', saveSettings);

/* ---------- Theme from breed and colour ---------- */
// Home Screen icon and tab icon drawn from the active dog (breed and colour). iPhone uses the icon
// that is set when you tap Add to Home Screen.
let iconKey = '';
function updateIcon() {
  return; // the Pawlez-vous icon is fixed
  if (inClaude) return;
  const d = activeDog(); if (!d) return;
  const key = (d.breeds || []).join('+') + '|' + (d.colour || '');
  if (key === iconKey) return; iconKey = key;
  const pal = palOf(d);
  const art = Breeds.dogSVG(Breeds.artFor(d.breeds), pal).replace(/<text class="zz"[^>]*>z<\/text>/g, '').replace(/<path class="flat"[^>]*\/>/, '').replace('id="dogArt"', '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 0 220 220" width="360" height="360"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.stage[0]}"/><stop offset="1" stop-color="${pal.stage[1]}"/></linearGradient></defs><rect x="20" y="0" width="220" height="220" fill="url(#g)"/>${art}</svg>`;
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 180; c.getContext('2d').drawImage(img, 0, 0, 180, 180);
      const url = c.toDataURL('image/png');
      for (const im of document.querySelectorAll('img.appicon')) im.src = url;
      for (const sel of ['link[rel="apple-touch-icon"]', 'link[rel="icon"]']) { let l = document.querySelector(sel); if (!l) { l = document.createElement('link'); l.rel = sel.includes('apple') ? 'apple-touch-icon' : 'icon'; document.head.appendChild(l); } l.href = url; }
    } catch {}
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function palOf(d) { return Breeds.colourById[(d && d.colour) || 'fawn'] || Breeds.colourById.fawn; }
const COAT_THEME = {
  fawn: { bg: '#f8eee4', hero: ['#fde2c6', '#f2bb86'], accent: '#a8571f' }, cream: { bg: '#f8f2e8', hero: ['#fdefd9', '#eed09d'], accent: '#946426' },
  golden: { bg: '#f9f0de', hero: ['#fde9c0', '#f0c066'], accent: '#9a6608' }, red: { bg: '#f8ebe3', hero: ['#fcdac5', '#eca176'], accent: '#a8441a' },
  white: { bg: '#edf2f7', hero: ['#e8f0fa', '#c2d8f0'], accent: '#33669e' }, black: { bg: '#ecEFF5', hero: ['#e0e6f2', '#a6b4d3'], accent: '#2e3c5c' },
  chocolate: { bg: '#f5ece7', hero: ['#f3ded2', '#d2a289'], accent: '#753c24' }, grey: { bg: '#ecf0f4', hero: ['#e6edf4', '#b8c8da'], accent: '#43607d' },
  brindle: { bg: '#f4ede5', hero: ['#f2dfcb', '#d1a77d'], accent: '#774b2a' }, blackwhite: { bg: '#eef0f4', hero: ['#eaeef4', '#c0c7d5'], accent: '#2c3344' },
  greywhite: { bg: '#edf2f6', hero: ['#e8f0f6', '#c3d3e0'], accent: '#3a6a92' }, tricolour: { bg: '#f6ede6', hero: ['#f5e3d6', '#dcb393'], accent: '#93441d' },
  blacktan: { bg: '#f5ece4', hero: ['#f3e2d2', '#d5b18b'], accent: '#82451b' }, redwhite: { bg: '#f8ece5', hero: ['#fbe1d1', '#edb594'], accent: '#a24a24' },
  merle: { bg: '#eeeff6', hero: ['#e7eaf4', '#bec5dc'], accent: '#545a8c' }, sable: { bg: '#f7ede2', hero: ['#f6e0c8', '#dcab75'], accent: '#8a5320' }
};
// her coat as a texture: brindle stripes, merle and dalmatian spots, two-tone patches, a fine grain for solid coats
function coatPattern(d) {
  const pal = palOf(d), art = Breeds.artFor(d ? d.breeds : ['frenchie']); let s = '', R = 7;
  const rnd = () => (R = (R * 9301 + 49297) % 233280) / 233280;
  if (pal.stripes) for (let i = 0; i < 9; i++) { const x = i * 30 - 20 + rnd() * 10; s += `<path d="M${x} -10 q${18 + rnd() * 10} 70 ${-4 + rnd() * 8} 130 q${12 + rnd() * 10} 60 ${4 + rnd() * 8} 130" stroke="${pal.stripes}" stroke-width="${3 + rnd() * 4}" fill="none" stroke-linecap="round" opacity=".09" transform="rotate(-18 120 120)"/>`; }
  else if (pal.spots || art.mark === 'spots') { const c = pal.spots || (pal.dark ? '#f7f4ef' : '#2b2522'); for (let i = 0; i < 14; i++) s += `<ellipse cx="${(rnd() * 240).toFixed(0)}" cy="${(rnd() * 240).toFixed(0)}" rx="${(5 + rnd() * 14).toFixed(0)}" ry="${(4 + rnd() * 11).toFixed(0)}" fill="${c}" opacity=".13"/>`; }
  else if (pal.blaze || pal.patch || pal.tan) { const c = pal.tan || pal.patch || (pal.dark ? pal.fur : pal.shade); s += `<path d="M-20 170 C40 120 90 210 150 180 S240 150 260 190 L260 260 L-20 260 Z" fill="${c}" opacity=".16"/><path d="M-20 40 C30 10 70 70 120 50" stroke="${c}" stroke-width="14" fill="none" stroke-linecap="round" opacity=".1"/>`; }
  else for (let i = 0; i < 26; i++) { const x = rnd() * 240, y = rnd() * 240, l = 6 + rnd() * 7; s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(l / 2).toFixed(0)} -${(l / 3).toFixed(0)} ${l.toFixed(0)} 0" stroke="${pal.shade}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".2"/>`; }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">${s}</svg>`)}")`;
}
// Her lettering follows the personality you picked. Owners' ratings of dogs fall into broad dimensions (energy, affection,
// emotional reactivity, intelligence: Gosling & John), and people read rounder letterforms as friendlier and rate them easier to read.
// So: energy sets the weight, affection the softness, mischief the quirky "wonky" letters, poise the contrast.
const TYPE_TRAITS = { sassy: [.5, .2, 1, .6], dramatic: [.9, .5, 1, .8], sweet: [.3, 1, 0, .3], goofy: [.9, .8, 1, 0], regal: [.3, .3, 0, 1], bossy: [.8, .2, 0, .5], cheeky: [.7, .6, 1, .2], foodie: [.6, .7, 1, .1], clingy: [.4, 1, 0, .2], chill: [.1, .6, 0, .3], nosy: [.7, .5, 1, .3], grumpy: [.4, .2, 0, .4], brave: [.8, .4, 0, .5], worrier: [.4, .7, 0, .3], chatty: [.9, .7, 1, .2], chic: [.3, .4, 0, 1], dark: [.3, .2, 0, .7] };
function dogType(d) {
  const ts = voiceOf(d).traits.map(k => TYPE_TRAITS[k]).filter(Boolean); const v = [0, 1, 2, 3].map(i => ts.length ? ts.reduce((s, x) => s + x[i], 0) / ts.length : [.5, .6, 0, .4][i]);
  return { w: Math.round(470 + v[0] * 300), soft: Math.round(15 + v[1] * 85), wonk: v[2] >= .5 ? 1 : 0, opsz: Math.round(24 + v[3] * 120) };
}
function applyTheme() {
  const d = activeDog(), pal = palOf(d), root = document.documentElement.style;
  root.setProperty('--collar', '#f0b266');
  const art = Breeds.artFor(d ? d.breeds : ['frenchie']), mood = $('dog').dataset.mood || 'happy'; $('dog').innerHTML = Breeds.dogSVG(art, pal); $('dog').dataset.mood = mood;
  const n = d ? d.name : ''; $('dogChipName').textContent = n || 'Pawlez-vous'; document.body.classList.toggle('manydogs', S.dogs.length > 1);
  $('filmTxt').textContent = n ? `Film ${n}` : 'Film your dog'; const P = pron(d);
  $('whoTitle').textContent = 'Who I am'; $('tellsTitle').textContent = `${cap(P.pos)} tells`; $('ovTitle').textContent = `How you see ${P.obj}`; $('accTitle').textContent = `How well I know ${P.obj}`;
  $('traitNote').textContent = `Bars show the clips, where 50 is a typical dog. The line is how you see ${P.obj}.`;
  if (!lastResult) $('say').textContent = lines(d).idle;
}

/* ---------- Dog picker and editor ---------- */
function breedLine(d) { return (d.breeds || []).map(id => (Breeds.byId[id] || {}).n).filter(Boolean).join(' × ') || 'Breed not set'; }
function miniSVG(d) { return `<svg viewBox="8 -34 244 268" style="background:${palOf(d).stage[0]}" aria-hidden="true">${Breeds.dogSVG(Breeds.artFor(d.breeds), palOf(d)).replace('id="dogArt"', '')}</svg>`; }
function renderDogList() {
  const a = activeDog();
  $('dogList').innerHTML = S.dogs.map(d => `<label><input type="radio" name="dogpick" value="${esc(d.id)}" id="dogpick-${esc(d.id)}"${a && a.id === d.id ? ' checked' : ''}>${miniSVG(d)}<span><b>${esc(d.name || 'Unnamed')}</b><small>${esc(breedLine(d))} · ${esc((Breeds.colourById[d.colour] || {}).n || '')}</small></span><button type="button" class="btn" data-edit="${esc(d.id)}" style="min-height:36px;font-size:14px">Edit</button></label>`).join('') || '<p class="muted">No dogs yet.</p>';
}
$('dogChip').addEventListener('click', () => { if (!S.dogs.length) return openEditor(null); renderDogList(); openSheetById('dogSheet'); });
$('dogList').addEventListener('change', e => { if (e.target.name === 'dogpick') switchDog(e.target.value); });
$('dogList').addEventListener('click', e => { const b = e.target.closest('[data-edit]'); if (b) { e.preventDefault(); openEditor(S.dogs.find(d => d.id === b.dataset.edit)); } });
$('addDog').addEventListener('click', () => openEditor(null));
const sortedBreeds = Breeds.BREEDS.slice().sort((a, b) => a.id === 'mixed' ? 1 : b.id === 'mixed' ? -1 : a.n.localeCompare(b.n));
const breedOpts = sel => `<option value="">Choose a breed…</option>` + sortedBreeds.map(b => `<option value="${b.id}"${b.id === sel ? ' selected' : ''}>${esc(b.n)}</option>`).join('');
$('dePron').innerHTML = [['she', 'Girl (she)'], ['he', 'Boy (he)']].map(p => chip('radio', 'depron', p, p[0] === 'she')).join('');
$('deColour').innerHTML = Breeds.COLOURS.map(c => `<label><input type="radio" name="decol" id="decol-${c.id}" value="${c.id}"><i style="background:${c.blaze ? `linear-gradient(90deg,${c.fur} 50%,${c.blaze} 50%)` : c.stripes ? `repeating-linear-gradient(60deg,${c.fur} 0 6px,${c.stripes} 6px 9px)` : c.spots ? `radial-gradient(circle at 30% 35%,${c.spots} 0 5px,transparent 6px),radial-gradient(circle at 70% 65%,${c.spots} 0 4px,transparent 5px),${c.fur}` : c.patch ? `linear-gradient(90deg,${c.fur} 55%,${c.patch} 55%)` : c.fur}"></i>${esc(c.n)}</label>`).join('');
let editing = null;
function edDraft() {
  return { name: $('deName').value.trim(), pronoun: document.querySelector('input[name=depron]:checked')?.value || 'she',
    breeds: [$('deBreed1').value || 'mixed'].concat($('deMix').checked && $('deBreed2').value ? [$('deBreed2').value] : []),
    colour: document.querySelector('input[name=decol]:checked')?.value || 'fawn',
    traits: [...$('deTraits').querySelectorAll('[aria-pressed=true]')].map(b => b.dataset.t), callsYou: $('deCalls').value.trim(), quirks: $('deQuirks').value.trim(), birthday: fromYmd($('deBday').value) };
}
function edPreview() { const d = edDraft(); const pal = palOf(d); $('dePrev').style.setProperty('--pst1', pal.stage[0]); $('dePrev').style.setProperty('--pst2', pal.stage[1]); $('dePrev').innerHTML = Breeds.dogSVG(Breeds.artFor(d.breeds), pal).replace('id="dogArt"', ''); }
function openEditor(dog, jump) {
  editing = dog ? dog.id : null; colourTouched = !!dog;
  const legacyName = store.get('name', '');
  const d = dog || { name: S.dogs.length ? '' : legacyName, pronoun: 'she', breeds: [S.dogs.length || !legacyName ? '' : 'frenchie'], colour: S.dogs.length || !legacyName ? 'fawn' : 'cream', pers: store.get('pers', '') };
  $('deTitle').textContent = dog ? `Edit ${dog.name || 'dog'}` : 'Add a dog';
  $('deName').value = d.name || '';
  const pr = $('depron-' + (d.pronoun === 'he' ? 'he' : 'she')); if (pr) pr.checked = true;
  $('deBreed1').innerHTML = breedOpts(d.breeds[0] || '');
  $('deMix').checked = !!d.breeds[1]; $('deBreed2').hidden = !d.breeds[1]; $('deBreed2').innerHTML = breedOpts(d.breeds[1] || '');
  const c = $('decol-' + (d.colour || 'fawn')); if (c) c.checked = true;
  const v = voiceOf(d);
  $('deTraits').innerHTML = VOICE_TRAITS.map(([k, l]) => `<button type="button" data-t="${k}" aria-pressed="${v.traits.includes(k) && (dog || d.pers) ? 'true' : 'false'}">${esc(l)}</button>`).join('');
  $('deCalls').value = v.callsYou; $('deQuirks').value = v.quirks;
  $('deBday').value = d.birthday ? ymd(d.birthday) : ''; $('deBday').max = ymd(Date.now());
  edPhoto = undefined; const ph = dog ? dogPhoto(dog) : '';
  $('deFaceImg').hidden = !ph; if (ph) $('deFaceImg').src = ph; $('deFaceTxt').textContent = ph ? 'Change photo' : 'Add a photo of their face';
  $('dogEdit').classList.toggle('wizard', !dog);
  edPreview(); voicePreview(); edGo(1);
  $('deSave').textContent = dog ? 'Save' : 'Done';
  openSheetById('dogEdit');
  if (dog && jump) setTimeout(() => { const s = document.querySelector(`#dogEdit .estep[data-s="${jump}"]`); if (s) s.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 350);
}
let edStep = 1, edPhoto, edFull = '';
function edGo(n) {
  edStep = n; const wiz = $('dogEdit').classList.contains('wizard');
  for (const s of document.querySelectorAll('#dogEdit .estep')) s.classList.toggle('on', +s.dataset.s === n);
  [...$('deDots').children].forEach((x, i) => x.classList.toggle('on', i < n));
  $('deBack').style.visibility = n > 1 ? '' : 'hidden';
  $('deNext').hidden = wiz && n === 4; $('deSave').hidden = wiz && n < 4;
  const nm = $('deName').value.trim(); if (wiz && n === 4) $('deSave').textContent = nm ? `Meet ${nm}` : 'Done';
  if (wiz) { $('deTitle').textContent = ['', 'Add a dog', nm || 'Add a dog', nm || 'Add a dog', nm || 'Add a dog'][n]; $('dogEdit').scrollTop = 0; }
}
$('deNext').addEventListener('click', () => {
  if (edStep === 1 && !$('deName').value.trim()) { $('deName').focus(); toast('What\'s their name?'); return; }
  if (edStep === 2 && !$('deBreed1').value) { toast('Choose a breed, or "Mixed or not sure".'); return; }
  edGo(Math.min(4, edStep + 1)); voicePreview();
});
$('deBack').addEventListener('click', () => edGo(Math.max(1, edStep - 1)));
$('deFaceIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { edPhoto = (await fileToCanvas(f, 600, true)).toDataURL('image/jpeg', 0.86); $('deFaceImg').src = edPhoto; $('deFaceImg').hidden = false; $('deFaceTxt').textContent = 'Change photo'; try { edFull = (await fileToCanvas(f, 1400)).toDataURL('image/jpeg', .88); } catch { edFull = ''; } } catch (er) { toast(er.message); }
});
for (const id of ['deBreed1', 'deBreed2', 'deColour', 'dePron']) $(id).addEventListener('change', edPreview);
function voicePreview() {
  const d = edDraft(); const sel = d.traits.length;
  $('deVoiceN').textContent = sel ? `${sel} of 4` : 'Pick up to 4';
  const L = lines(d);
  $('deVoicePrev').innerHTML = sel ? `<span class="small muted">How ${esc(d.name || 'your dog')} will sound</span><p>“${esc(L.idle)} ${esc(L.log.walk)}”</p>` : '';
}
$('deTraits').addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  const on = b.getAttribute('aria-pressed') === 'true';
  if (!on && $('deTraits').querySelectorAll('[aria-pressed=true]').length >= 4) { toast('Four, max. Nobody\'s that complicated. Tap one to swap it.'); return; }
  b.setAttribute('aria-pressed', String(!on)); voicePreview();
});
$('deName').addEventListener('input', voicePreview);
// Picking a breed suggests its most typical colour, until the owner chooses a colour themselves.
const TYPICAL_COLOUR = { bichon: 'white', maltese: 'white', samoyed: 'white', westie: 'white', dalmatian: 'white', bullterrier: 'white', jrt: 'white',
  husky: 'grey', malamute: 'greywhite', oes: 'greywhite', weimaraner: 'grey', schnauzer: 'grey', borderterrier: 'grey', lurcher: 'grey', dane: 'grey', greyhound: 'grey',
  bernese: 'tricolour', beagle: 'tricolour', basset: 'tricolour', gsd: 'blacktan', rottweiler: 'blacktan', doberman: 'blacktan', yorkie: 'blacktan',
  stbernard: 'redwhite', cavalier: 'redwhite', corgi: 'redwhite', basenji: 'redwhite', bordercollie: 'blackwhite', boston: 'blackwhite', aussie: 'merle',
  akita: 'red', shiba: 'red', pom: 'red', vizsla: 'red', dachshund: 'red', bloodhound: 'red', newfoundland: 'black', gsp: 'chocolate', springer: 'chocolate',
  bulldog: 'brindle', staffy: 'brindle', frenchie: 'fawn', pug: 'fawn', boxer: 'fawn', sharpei: 'fawn', whippet: 'fawn', chihuahua: 'fawn',
  golden: 'golden', lab: 'golden', cockapoo: 'golden', cavapoo: 'golden', cocker: 'golden', shihtzu: 'golden', labradoodle: 'cream', poodle: 'cream' };
let colourTouched = false;
$('deColour').addEventListener('change', () => { colourTouched = true; });
$('deBreed1').addEventListener('change', () => {
  if (colourTouched) return;
  const c = $('decol-' + (TYPICAL_COLOUR[$('deBreed1').value] || '')); if (c) { c.checked = true; edPreview(); }
});
$('deMix').addEventListener('change', e => { $('deBreed2').hidden = !e.target.checked; edPreview(); });
$('deSave').addEventListener('click', async () => {
  const d = edDraft();
  if (!d.name) { $('deName').focus(); toast('Every good dog needs a name. The bad ones too.'); return; }
  if (!$('deBreed1').value) { $('deBreed1').focus(); toast('Choose a breed, or "Mixed or not sure".'); return; }
  if (!d.traits.length) d.traits = ['sweet'];
  let dog, voiceChanged = false;
  if (editing) { dog = S.dogs.find(x => x.id === editing); voiceChanged = JSON.stringify(voiceOf(dog)) !== JSON.stringify(voiceOf(d)); Object.assign(dog, d); }
  else { dog = { id: uidGen(), created: Date.now(), ownerView: null, profile: null, ...d }; S.dogs.push(dog); }
  const first = S.dogs.length === 1 && !editing;
  closeSheets();
  if (edPhoto) { try { const im = await Store.saveImage(edPhoto); dog.photo = { img: im.img || '', asset: im.asset || '' }; S.sessionImg['photo-' + dog.id] = edPhoto; dog.heroK = ''; if (edFull) { try { await PicDB.put('hero-' + dog.id, { full: edFull }); dog.heroK = uidGen(); } catch {} edFull = ''; } delete dog.ol; } catch {} }
  try { await Store.saveDog(dog); } catch { toast('Couldn\'t save the dog just now. Try again in a moment.'); }
  if (first) await importLegacy(dog);
  if (!editing || S.settings.activeDog !== dog.id) await switchDog(dog.id); else { applyTheme(); renderMe(); renderHome(); }
  renderVoices(); natWarm(true);
  if (voiceChanged && dog.profile && S.readings.length) maybeUpdateProfile(true);
  paintChip(); renderHome(); if (curView === 'me') { renderMe(); renderVoiceCard(); renderLists(); renderMilestones(); }
  if (!editing) showTab('home');
});
async function switchDog(id) {
  S.settings.activeDog = id; saveSettings(); closeSheets();
  lastResult = null; TR.o = null; TR.src = ''; $('stage').classList.remove('photo'); $('whyBody').hidden = true; $('whyEmpty').hidden = false; $('care').hidden = true;
  $('mLabel').textContent = 'Ready when you are'; $('mConf').textContent = ''; $('acts').hidden = true;
  applyTheme();
  S.readings = [];
  try { S.readings = await Store.listReadings(id); } catch (e) { toast((e && e.message) || 'Couldn\'t load the diary.'); }
  showLatest(); renderMe(); renderVoices(); natWarm(false);
  paintChip(); if (curView === 'home') { renderHome(); renderToday(); } if (curView === 'care') { renderCare(); renderNeeds(); } if (curView === 'journal') renderJournal();
}
// Bring readings from the earlier version of the app into the first dog's diary.
async function importLegacy(dog) {
  const old = store.get('diary', []);
  if (!old.length || S.settings.migrated) return;
  for (const o of old.slice(0, 30)) {
    const im = await Store.saveImage(safeImg(o.img).startsWith('data:') ? o.img : '');
    const rec = { id: 'r' + o.t, t: o.t, kind: 'video', translation: o.say || '', state_label: o.label || '', state: '', confidence: o.conf || 0, emotions: [], img: im.img, asset: im.asset || '', legacy: true, feedback: null };
    await Store.putReading(dog.id, rec).catch(() => {});
  }
  S.settings.migrated = true; saveSettings();
}

/* ---------- Saving a reading and celebrating ---------- */
// once her outline has been traced on this photo, keep it with the reading (about 1 KB) so it never has to be traced again
async function keepLine(d, rec, hero) {
  for (let i = 0; i < 40 && !(TR.src === hero && TR.o); i++) await new Promise(r => setTimeout(r, 1000));
  if (TR.src !== hero || !TR.o || !TR.o.line || rec.ol) return; const o = TR.o, q = v => Math.round(v); rec.ol = { w: o.w, h: o.h, box: o.box.map(q), t: o.t, line: resamp(o.line, 120).map(p => [q(p[0]), q(p[1])]) };
  try { await Store.putReading(d.id, rec); } catch {}
}
async function recordReading(r, extra, hero, opts) {
  const d = activeDog();
  if (!d) { toast('Add your dog to keep a diary and build a profile.'); return; }
  const before = game(S.readings, d);
  const prev = opts.recId ? S.readings.find(x => x.id === opts.recId) : null;
  const t = prev ? prev.t : extra.t;
  if (prev && !r.sound && prev.sound) r.sound = prev.sound;
  const rec = {
    id: prev ? prev.id : 'r' + t, t, kind: prev ? prev.kind : extra.kind,
    translation: r.translation, state: r.state, state_label: r.state_label, secondary: r.secondary, emotions: r.emotions, intensity: r.intensity,
    valence: r.valence, arousal: r.arousal, confidence: r.confidence, feeling: r.headline, wants: r.wants, needs: r.needs, next: r.next, focus: r.focus,
    context: r.context, situation: r.situation, mixed: r.mixed, clues: r.clues, body: r.body.map(b => ({ region: b.region, seen: b.seen, means: b.means, strength: b.strength })),
    care_note: r.care_note, sound: r.sound, basis: r.basis, alternatives: r.alternatives, counts: extra.audio ? extra.audio.counts : (prev ? prev.counts || null : null),
    challenge: prev ? prev.challenge : (r.situation && r.situation === challengeFor(new Date(t), S.readings) ? r.situation : ''),
    feedback: prev ? prev.feedback : null, reread: prev ? { from: prev.state_label, at: Date.now() } : null, ownerCheck: opts.owner && r.ownerCheck ? r.ownerCheck : (prev ? prev.ownerCheck || null : null),
    box: r.box || null, marks: r.marks || (prev ? prev.marks || [] : []), ol: prev ? prev.ol || null : null,
    img: prev ? prev.img : '', asset: prev ? (prev.asset || '') : ''
  };
  S.sessionImg[rec.id] = hero;
  if (lastMedia && !opts.prior) lastMedia.recId = rec.id;
  if (opts.owner && rec.ownerCheck && rec.ownerCheck.verdict) setTimeout(() => toast(`Your view: ${rec.ownerCheck.verdict}. ${rec.ownerCheck.why || ''}`), 600);
  S.readings = [rec, ...S.readings.filter(x => x.id !== rec.id)].sort((a, b) => b.t - a.t);
  currentRec = rec;
  renderFeedbackCard();
  renderMe(); renderHome(); renderToday(); renderTrList();
  if (!prev) celebrate(before, game(S.readings, d), r);
  try {
    if (!rec.img) { const im = await Store.saveImage(await shrink(hero, 640)); rec.img = im.img; rec.asset = im.asset || ''; }
    await Store.putReading(d.id, rec);
    keepLine(d, rec, hero);
  } catch (e) { toast((e && e.code === 'quota_exceeded') ? 'Your saved space is full, so this reading wasn\'t kept.' : 'This reading couldn\'t be saved. It\'s still on screen.'); }
  maybeUpdateProfile();
}
function reward(text, delay) {
  setTimeout(() => { const el = $('reward'); el.textContent = text; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); $('tabMe').classList.add('new'); }, delay || 0);
}
function celebrate(a, b, r) {
  const fresh = [...b.moods].filter(m => !a.moods.has(m));
  if (fresh.length) reward(`New mood spotted: ${MOODS_C[fresh[0]]}`, 900);
  checkMilestones(activeDog(), fresh.length ? 3900 : 900);
}

/* ---------- Feedback: "Was I right?" ---------- */
let currentRec = null;
function feedbackForm(box, rec) {
  const d = activeDog() || {}; const P = pron(d); const fb = rec.feedback || {};
  const felt = new Set(fb.felt || []);
  box.innerHTML = `<h3>Did I get ${esc(d.name || P.obj)} right?</h3>
<div class="rate">${RATES.map(([k, l]) => `<button type="button" data-r="${k}" class="${fb.rating === k ? 'on' : ''}" aria-pressed="${fb.rating === k}">${l}</button>`).join('')}</div>
<button type="button" class="fbadd" ${fb.at ? 'hidden' : ''}>Add a note or how ${P.subj} felt</button>
<div class="fbmore" ${fb.at ? '' : 'hidden'}>
<label class="field"><span class="small muted" style="font-weight:700">What was really going on? Optional</span><textarea maxlength="500" placeholder="e.g. The postman had just been. ${esc(P.Subj)} always squints in the sun."></textarea></label>
<div class="small muted" style="font-weight:700;margin-top:10px">How do you think ${P.subj} was feeling? Optional</div>
<div class="fbemos">${EMO_WORDS.map((e, i) => `<button type="button" data-e="${e}" aria-pressed="${felt.has(e)}" ${i >= 8 && !felt.has(e) ? 'hidden' : ''}>${cap(e)}</button>`).join('')}<button type="button" class="more" data-more="1">More feelings</button></div>
<div class="fbrow"><button type="button" class="btn dark" data-act="save">Save</button></div>
<p class="small muted" style="margin:8px 0 0">Your view is saved with this reading. Future readings weigh it against what they see and the research, so it sharpens ${esc(d.name || P.pos)}${d.name ? '\'s' : ''} profile over time without being taken as fact.</p>
</div>${rec.ownerCheck && rec.ownerCheck.verdict ? `<div class="care" style="margin-top:12px;color:var(--ink);background:var(--soft)"><b>Your view: ${esc(rec.ownerCheck.verdict)}.</b> ${esc(rec.ownerCheck.why || '')}</div>` : ''}<p class="small fbdone" style="margin:10px 0 0;font-weight:700" ${fb.at ? '' : 'hidden'}>${fb.at ? `Saved${fb.rating ? `: you said ${RATE_TXT[fb.rating]}` : ''}. You can change it.` : ''}</p>`;
  box.querySelector('textarea').value = fb.note || '';
  let rating = fb.rating || '';
  const done = box.querySelector('.fbdone');
  const openMore = () => { const m = box.querySelector('.fbmore'); if (m.hidden) { m.hidden = false; box.querySelector('.fbadd').hidden = true; } };
  box.onclick = async e => {
    if (e.target.closest('.fbadd')) { openMore(); box.querySelector('textarea').focus(); return; }
    if (e.target.closest('[data-more]')) { box.querySelectorAll('.fbemos [data-e][hidden]').forEach(b => { b.hidden = false; }); e.target.closest('[data-more]').remove(); return; }
    if (e.target.closest('[data-r]')) openMore();
    const rb = e.target.closest('[data-r]'), eb = e.target.closest('[data-e]'), ab = e.target.closest('[data-act]');
    if (rb) { rating = rb.dataset.r; for (const b of box.querySelectorAll('[data-r]')) { b.classList.toggle('on', b === rb); b.setAttribute('aria-pressed', String(b === rb)); } }
    if (eb) { const on = eb.getAttribute('aria-pressed') !== 'true'; eb.setAttribute('aria-pressed', String(on)); on ? felt.add(eb.dataset.e) : felt.delete(eb.dataset.e); }
    if (!ab || ab.disabled) return;
    const note = box.querySelector('textarea').value.trim().slice(0, 500);
    if (!rating && !note && !felt.size) { done.hidden = false; done.textContent = 'Pick a rating, add a note or choose a feeling first.'; return; }
    const btns = box.querySelectorAll('[data-act]'); btns.forEach(b => { b.disabled = true; });
    const label = ab.textContent; ab.textContent = 'Saving…';
    try {
      const fbNew = { rating, note, felt: [...felt], at: Date.now() };
      const res = await saveFeedback(rec, fbNew);
      done.hidden = false; done.textContent = res; ab.textContent = 'Saved ✓';
      toast('Saved. Remembered forever. Or until you clear your browser.');
    } catch (err) {
      done.hidden = false; done.textContent = 'Something went wrong saving that' + (err && err.message ? `: ${err.message}` : '') + '. Please try again.';
      ab.textContent = label;
    } finally { setTimeout(() => { btns.forEach(b => { b.disabled = false; }); if (ab.textContent === 'Saved ✓') ab.textContent = label; }, 1500); }
  };
}
async function saveFeedback(rec, fb) {
  const d = activeDog(); if (!d) return '';
  const a = game(S.readings, d);
  rec.feedback = fb;
  const b = game(S.readings, d);
  renderMe();
  try { await withTimeout(Store.putReading(d.id, rec), 15000, 'the save timed out'); } catch (e) { throw { message: (e && (e.message || e.code)) || 'the save failed' }; }
  maybeUpdateProfile();
  const gain = b.xp - a.xp;
  return `Thanks${gain > 0 ? ` (+${gain} bond)` : ''}. I'll test your view against what I see in ${pron(d).pos} clips and the research, and it will shape future readings and ${pron(d).pos} profile.`;
}
function renderFeedbackCard() {
  const box = $('fbCard');
  if (!currentRec || !activeDog()) { box.hidden = true; return; }
  box.hidden = false;
  feedbackForm(box, currentRec);
}
function openFeedbackSheet(rec) { feedbackForm($('fbSheetBody'), rec); openSheetById('fbSheet'); }

/* ---------- What the app already knows, for the prompt ---------- */
function knownBlock(d) {
  if (!d) return '';
  const P = pron(d); const out = [];
  const p = d.profile;
  if (p) {
    out.push(`- Personality profile (from ${p.basedOn || '?'} earlier readings): "${p.archetype || ''}". Usual mood: ${p.usual_mood || 'unknown'}.`);
    if (p.tells && p.tells.length) out.push(`- ${cap(P.pos)} known tells: ${p.tells.map(t => `${t.signal} = ${t.meaning}${t.source === 'owner' ? ' (owner-confirmed)' : ''}`).join('; ')}.`);
    if (p.loves && p.loves.length) out.push(`- Loves: ${p.loves.join(', ')}.`);
    if (p.unsettled_by && p.unsettled_by.length) out.push(`- Unsettled by: ${p.unsettled_by.join(', ')}.`);
    if (p.calibration && p.calibration.length) out.push(`- How to read ${P.obj} differently from a typical dog: ${p.calibration.join('; ')}.`);
  }
  if (d.ownerView) out.push(`- Owner's view of ${P.pos} personality (0-100, 50 = typical dog): ${TRAITS.map(t => `${t.n.toLowerCase()} ${d.ownerView[t.k] ?? 50}`).join(', ')}.`);
  const hasView = f => !!(f && (f.rating || f.note || (f.felt || []).length));
  const rated = S.readings.filter(r => r.feedback && r.feedback.rating);
  if (rated.length) {
    const spot = rated.slice(0, 10).filter(r => r.feedback.rating === 'spot').length;
    out.push(`- The owner fully agreed with ${spot} of the last ${Math.min(10, rated.length)} rated readings.`);
  }
  const lessons = S.readings.filter(r => hasView(r.feedback) && (r.feedback.rating !== 'spot' || r.feedback.note || (r.feedback.felt || []).length)).slice(0, 8);
  if (lessons.length) out.push('- The owner\'s views on earlier readings, newest first. Treat these as HYPOTHESES, not facts: factual context about what happened is usually reliable, but their interpretations of feelings must be weighed against the evidence. A view repeated across several readings is stronger than a one-off:\n' + lessons.map(r => `  * ${new Date(r.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}${r.situation ? `, ${SITS[r.situation] || r.situation}` : ''}: app read "${r.state_label}"; owner ${r.feedback.rating ? `said ${RATE_TXT[r.feedback.rating]}` : 'gave no rating'}${r.feedback.note ? ` - "${r.feedback.note}"` : ''}${(r.feedback.felt || []).length ? `; owner thinks ${P.subj} felt ${r.feedback.felt.join(', ')}` : ''}`).join('\n'));
  if (!out.length) return '';
  return `\nWHAT WE ALREADY KNOW ABOUT ${(d.name || 'THIS DOG').toUpperCase()}
Use this as ${P.pos} individual baseline, but the current clip's evidence and the research still decide: if the clip contradicts the profile or the owner's earlier views, trust the clip and say so in "mixed_signals".
${out.join('\n')}
`;
}

/* ---------- Personality profile ---------- */
const TRAITS = [
  { k: 'energy', n: 'Energy', d: 'activity and excitability (MCPQ-R Extraversion; DPQ Activity/excitability)' },
  { k: 'people', n: 'People-loving', d: 'friendliness and closeness to people (MCPQ-R Amicability; human sociability)' },
  { k: 'sensitivity', n: 'Sensitivity', d: 'how easily worried or startled (MCPQ-R Neuroticism; DPQ Fearfulness; insecurity). Higher = more easily worried' },
  { k: 'curiosity', n: 'Curiosity', d: 'interest in exploring and checking things out (exploration-boldness)' },
  { k: 'playfulness', n: 'Playfulness', d: 'how readily play starts and how much (playfulness)' },
  { k: 'persistence', n: 'Persistence', d: 'sticking at a goal such as begging, a toy or getting attention (MCPQ-R Motivation; perseverance)' }
];
let profBusy = false;
function maybeUpdateProfile(force) {
  const d = activeDog(); if (!d || profBusy) return;
  const n = S.readings.length, fbn = S.readings.filter(r => r.feedback).length, p = d.profile;
  if (!force) {
    if (n < 3) return;
    if (p && n - (p.basedOn || 0) < 3 && fbn - (p.feedbackCount || 0) < 3) return;
  }
  updateProfile(d).catch(() => {});
}
async function updateProfile(d) {
  if (profBusy) return; profBusy = true;
  $('profRefresh').disabled = true; $('profAge').textContent = 'Updating the profile…';
  try {
    const P = pron(d);
    const rows = S.readings.slice(0, 60).map(r => ({
      date: new Date(r.t).toISOString().slice(0, 10), situation: r.situation || '', context: r.context || '', read_as: r.state_label, emotions: (r.emotions || []).map(e => `${e.name} ${e.share}%`).join(', '),
      wants: r.wants || '', clues: (r.clues || []).slice(0, 2).map(c => c.clue), owner: r.feedback ? { rating: RATE_TXT[r.feedback.rating], note: r.feedback.note || '', felt: r.feedback.felt || [] } : null
    }));
    const prompt = `You are building a personality profile of ${d.name}, a dog (${breedLine(d)}, ${(Breeds.colourById[d.colour] || {}).n || ''}), from an app's diary of readings and the owner's feedback. Refer to the dog as ${P.subj}/${P.obj}/${P.pos}.

PERSONALITY SCIENCE: researchers have not agreed one structure. Validated owner questionnaires include the MCPQ-R (Extraversion, Motivation, Training Focus, Amicability, Neuroticism), the Dog Personality Questionnaire (Fearfulness, Aggression towards people, Aggression towards animals, Activity/excitability, Responsiveness to training) and a large Finnish study (Insecurity, Training focus, Energy, Aggressiveness, Human sociability, Dog sociability, Perseverance). Those rate months of everyday behaviour; you only have short clips, so score ONLY these six clip-observable traits, 0-100, where 50 = a typical companion dog:
${TRAITS.map(t => `- ${t.k}: ${t.d}`).join('\n')}
Account for breed: judge ${P.obj} against what is typical for ${P.pos} breed (e.g. lying around a lot is normal for giant breeds; herding stares are normal for herding breeds).
EVIDENCE RULES: owner feedback is valuable but it is NOT ground truth. Owners are reliable on factual context (what happened, routines, history) and on patterns they see repeatedly; their interpretations of feelings are hypotheses. Test each owner view against the reading's observed clues, breed norms and the research: where it fits, give it weight (a reading rated "not really right" with a well-supported note should be reinterpreted; "partly right" is half-weight); where a single owner view conflicts with consistent clip evidence, don't adopt it, and note the disagreement in that trait's evidence or in calibration. Mark a tell as source "owner" only if the owner reported it and the clips don't contradict it. With fewer than 10 readings every confidence is "low"; 10-24 at most "medium"; 25+ can be "high" if consistent. Never overclaim; say what you don't yet know.

${d.ownerView ? `OWNER'S OWN RATINGS (0-100): ${TRAITS.map(t => `${t.k} ${d.ownerView[t.k] ?? 50}`).join(', ')}. Report the clip-based score independently; where it differs, note it in that trait's evidence.\n` : ''}
DIARY (${rows.length} readings, newest first):
${rows.map(r => JSON.stringify(r)).join('\n')}

Reply with ONLY a JSON object:
{"archetype":"2-4 word affectionate title, e.g. 'The Watchful Sweetheart'",
 "portrait":"4-5 sentences in the FIRST PERSON, ${d.name} describing ${P.obj}self in ${P.pos} own voice (${voiceBlock(d)}): who I am, what I love, what gets to me, my quirks, what's breed-typical about me and what's just me. Charming, but every claim must come from the diary or owner notes",
 "usual_mood":"short phrase",
 "traits":[{"key":"energy","score":60,"confidence":"low|medium|high","evidence":"one short line citing situations or owner notes"}],
 "tells":[{"signal":"something ${P.subj} does","meaning":"what it means for ${P.obj}","source":"owner|observed"}],
 "loves":["up to 5 short items"],
 "unsettled_by":["up to 4 short items, or none"],
 "calibration":["up to 4 lessons on how to read ${P.obj} differently from a typical dog, mostly from owner corrections"],
 "next_to_learn":"which kind of clip would teach the most next, and why, in one sentence"}
Include all six traits in that order.`;
    const { text } = await ask(prompt, [], { tier: 'sonnet', maxTokens: 1800 });
    const p = parseJson(text);
    d.profile = { ...p, v: 2, generatedAt: Date.now(), basedOn: S.readings.length, feedbackCount: S.readings.filter(r => r.feedback).length };
    await Store.saveDog(d);
    renderMe();
    if (curView !== 'read') toast(`${d.name}'s profile has been updated.`);
  } catch (e) {
    $('profAge').textContent = (e && e.message) ? `Couldn't update the profile: ${e.message}` : 'Couldn\'t update the profile just now.';
  } finally { profBusy = false; $('profRefresh').disabled = false; }
}
$('profRefresh').addEventListener('click', () => { if (S.readings.length < 1) { toast('Film something first. I read dog minds, not empty ones.'); return; } maybeUpdateProfile(true); });

/* ---------- Game: bond levels, streaks, collections, challenges ---------- */
const MOODS_C = { playful: 'Playful', excited: 'Excited', 'happy-relaxed': 'Happy', affectionate: 'Affectionate', calm: 'Calm', sleepy: 'Sleepy', 'curious-alert': 'Curious', vigilant: 'On watch', 'attention-seeking': 'Look at me', begging: 'Puppy eyes' };
const SITS = { 'home-rest': 'Chilling at home', play: 'Playtime', food: 'Food and treats', walk: 'Walks', car: 'Car rides', visitors: 'Visitors', 'other-dogs': 'Other dogs', alone: 'Reunions', 'vet-grooming': 'Vet and grooming', bedtime: 'Bedtime', cuddles: 'Cuddles', training: 'Tricks and training' };
const CHALLENGES = ['play', 'food', 'walk', 'cuddles', 'training', 'bedtime', 'home-rest', 'car', 'other-dogs', 'visitors'];
const LEVELS = [[0, 'new friends'], [40, 'sniffing around'], [120, 'acquaintances'], [260, 'pals'], [480, 'good friends'], [800, 'close friends'], [1250, 'best friends'], [1850, 'soulmates']];
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function challengeFor(date, readings) {
  const seen = new Set(readings.filter(r => r.t < new Date(date).setHours(0, 0, 0, 0)).map(r => r.situation));
  const pool = CHALLENGES.filter(c => !seen.has(c));
  const list = pool.length ? pool : CHALLENGES;
  const k = dayKey(date); let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}
function game(readings, dog) {
  const asc = readings.slice().sort((a, b) => a.t - b.t);
  const moods = new Set(), sits = new Set(); let xp = 0;
  for (const r of asc) {
    xp += 10;
    if (r.feedback && r.feedback.rating) xp += 5;
    if (r.feedback && (r.feedback.note || '').length >= 10) xp += 5;
    if (MOODS_C[r.state] && !moods.has(r.state)) { moods.add(r.state); xp += 15; }
    if (SITS[r.situation] && !sits.has(r.situation)) { sits.add(r.situation); xp += 15; }
    if (r.challenge) xp += 10;
  }
  if (dog && dog.ownerView) xp += 20;
  if (dog && dog.care) xp += Math.min(400, (dog.care.done || []).length * 10 + Object.values(dog.care.train || {}).reduce((t, x) => t + (x.sessions || 0) * 5 + (x.done ? 20 : 0), 0));
  let li = 0; for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i][0]) li = i;
  const level = { i: li, name: LEVELS[li][1], next: LEVELS[li + 1] ? LEVELS[li + 1][0] : null, base: LEVELS[li][0] };
  const days = new Set(readings.map(r => dayKey(r.t)));
  let streak = 0; const cur = new Date(); if (!days.has(dayKey(cur))) cur.setDate(cur.getDate() - 1);
  while (days.has(dayKey(cur))) { streak++; cur.setDate(cur.getDate() - 1); }
  const rated = asc.filter(r => r.feedback && r.feedback.rating);
  const last10 = rated.slice(-10);
  const agree = last10.length ? last10.reduce((s, r) => s + RATE_SCORE[r.feedback.rating], 0) / last10.length : null;
  const series = rated.map((_, i) => { const w = rated.slice(Math.max(0, i - 4), i + 1); return w.reduce((s, r) => s + RATE_SCORE[r.feedback.rating], 0) / w.length; });
  const today = new Date(); const ch = challengeFor(today, readings);
  const challengeDoneToday = readings.some(r => dayKey(r.t) === dayKey(today) && r.situation === ch);
  return { xp, level, moods, sits, streak, agree, series, ratedN: rated.length, challenge: ch, challengeDoneToday };
}

/* ---------- Profile screen ---------- */
let momShown = 12;
function renderMe() {
  const d = activeDog();
  if (!d) {
    $('meName').textContent = 'Add your dog'; $('meArch').textContent = ''; $('meBreed').textContent = '';
    $('meAv').innerHTML = ''; $('portrait').innerHTML = '<div class="locked">Add your dog to start building a profile.</div>';
    return;
  }
  const P = pron(d); const g = game(S.readings, d); const pal = palOf(d);
  const latestImg = S.readings.map(r => S.sessionImg[r.id] || safeImg(r.img)).find(Boolean);
  const avImg = dogPhoto(d) || latestImg;
  $('meAv').innerHTML = avImg ? `<img class="av" src="${esc(avImg)}" alt="">` : `<svg class="av" viewBox="8 -34 244 268" aria-hidden="true" style="background:${pal.stage[0]}">${Breeds.dogSVG(Breeds.artFor(d.breeds), pal).replace('id="dogArt"', '')}</svg>`;
  $('meName').textContent = d.name; renderMeAlbum(d); try { renderWrapJ(d); renderGoalsCard(d); renderPackHome(d); } catch {}
  paintMeHero(d);
  $('meArch').textContent = d.profile && d.profile.archetype ? d.profile.archetype : (S.readings.length < 3 ? 'Still sizing you up' : '');
  $('meBreed').textContent = [breedLine(d), ((Breeds.colourById[d.colour] || {}).n || '').toLowerCase()].filter(Boolean).join(', ') + '.';
  $('lvlName').textContent = `Level ${g.level.i + 1}: ${cap(g.level.name)}`;
  $('lvlXp').textContent = g.level.next ? `${g.xp} / ${g.level.next} bond` : `${g.xp} bond`;
  $('xpBar').style.width = (g.level.next ? Math.round((g.xp - g.level.base) / (g.level.next - g.level.base) * 100) : 100) + '%';
  $('stClips').textContent = S.readings.length; $('stClipsL').textContent = S.readings.length === 1 ? 'thought' : 'thoughts';
  // forgiving weekly rhythm: days with a reading in the last 7, coloured by that day's mood
  const today0 = new Date(); today0.setHours(0, 0, 0, 0); let wk = 0;
  $('week').innerHTML = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(today0); day.setDate(day.getDate() - 6 + i);
    const rs = S.readings.filter(r => dayKey(r.t) === dayKey(day));
    if (rs.length) wk++;
    const v = rs.length ? rs.reduce((t, r) => t + (+r.valence || 0), 0) / rs.length : null;
    const cls = rs.length ? ('on' + (v < -0.15 ? ' low' : v < 0.25 ? ' calm' : '')) : '';
    return `<div class="${cls}${i === 6 ? ' today' : ''}" title="${day.toLocaleDateString([], { weekday: 'long' })}${rs.length ? `: ${rs.length} reading${rs.length === 1 ? '' : 's'}` : ''}"><i></i>${day.toLocaleDateString([], { weekday: 'narrow' })}</div>`;
  }).join('');
  $('stAgree').textContent = g.agree == null ? '–' : Math.round(g.agree * 100) + '%'; $('stAgree').parentElement.hidden = g.agree == null; $('stClips').parentElement.hidden = !S.readings.length;
  // challenge
  const ch = $('chal'); ch.classList.toggle('done', g.challengeDoneToday);
  ch.innerHTML = `<div class="ring">${g.challengeDoneToday ? '✓' : '+10'}</div><div><b>Today's challenge</b><div>${g.challengeDoneToday ? `Done: you caught ${esc(d.name)} in "${esc(SITS[g.challenge])}". See you tomorrow.` : `Film ${esc(d.name)} during <b>${esc(SITS[g.challenge].toLowerCase())}</b> for bonus bond points.`}</div></div>`;
  // portrait
  const p = d.profile;
  if (p && p.portrait) {
    $('portrait').innerHTML = `<p style="margin:0;font-size:16.5px;line-height:1.55">${esc(p.portrait)}</p>${p.usual_mood ? `<p class="small" style="margin:10px 0 0"><b>Usual mood:</b> ${esc(p.usual_mood)}</p>` : ''}${p.next_to_learn ? `<p class="small muted" style="margin:6px 0 0"><b>To learn more:</b> ${esc(p.next_to_learn)}</p>` : ''}`;
    $('profAge').textContent = `Based on ${p.basedOn} reading${p.basedOn === 1 ? '' : 's'} and ${p.feedbackCount} of your ratings · updated ${new Date(p.generatedAt).toLocaleDateString([], { day: 'numeric', month: 'short' })}. It updates itself as you add more.`;
  } else {
    const n = S.readings.length;
    $('portrait').innerHTML = `<div class="locked">${n < 3 ? `Record ${3 - n} more clip${3 - n === 1 ? '' : 's'} to unlock ${esc(d.name)}'s personality.` : 'Tap Update to build the profile.'}<div class="dots">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>`;
    $('profAge').textContent = '';
  }
  // traits
  const tr = p && Array.isArray(p.traits) ? Object.fromEntries(p.traits.map(t => [t.key, t])) : {};
  $('traits').innerHTML = TRAITS.map(t => { const x = tr[t.k]; const sc = x ? Math.max(0, Math.min(100, +x.score || 0)) : null; const ov = d.ownerView ? d.ownerView[t.k] : null;
    return `<div class="trait"><span>${t.n}</span><div class="tbar">${sc != null ? `<b style="width:${sc}%"></b>` : ''}${ov != null ? `<i style="left:${ov}%" title="Your view"></i>` : ''}</div><em>${x ? esc(x.confidence || '') : 'locked'}</em>${x && x.evidence ? `<div class="tev">${esc(x.evidence)}</div>` : ''}</div>`; }).join('');
  $('traits').closest('.card').hidden = !p; $('tells').closest('.card').hidden = !p;
  $('accPct').closest('.card').hidden = g.ratedN < 1;
  // tells, loves, unsettled
  $('tells').innerHTML = (p && p.tells && p.tells.length) ? p.tells.map(t => `<li><b>${esc(t.signal)}</b>${t.source === 'owner' ? ' <span class="tag2 spot">you told me</span>' : ''}<p>${esc(t.meaning)}</p></li>`).join('') : `<li class="muted">${cap(P.pos)} individual tells appear as you rate readings and add notes.</li>`;
  $('loves').innerHTML = (p && p.loves && p.loves.length) ? p.loves.map(x => `<span class="pill">${esc(x)}</span>`).join('') : '<span class="small muted">Not known yet</span>';
  $('unsettled').innerHTML = (p && p.unsettled_by && p.unsettled_by.length) ? p.unsettled_by.map(x => `<span class="pill">${esc(x)}</span>`).join('') : '<span class="small muted">Nothing noted yet</span>';
  // collections
  const counts = {}; for (const r of S.readings) { counts['m:' + r.state] = (counts['m:' + r.state] || 0) + 1; counts['s:' + r.situation] = (counts['s:' + r.situation] || 0) + 1; }
  const moodLeft = Object.keys(MOODS_C).length - g.moods.size;
  $('moodGrid').innerHTML = Object.entries(MOODS_C).filter(([k]) => g.moods.has(k)).map(([k, l]) => `<div class="tile got">${l}<small>× ${counts['m:' + k]}</small></div>`).join('') + (moodLeft ? `<div class="tile lock">+${moodLeft}<small>to discover</small></div>` : '');
  $('moodCount').textContent = `${g.moods.size} / ${Object.keys(MOODS_C).length}`; $('moodGrid').closest('.card').hidden = !g.moods.size;
  const sitLeft = Object.keys(SITS).filter(k => !g.sits.has(k) && !(k === g.challenge && !g.challengeDoneToday)).length;
  $('sitGrid').innerHTML = Object.entries(SITS).filter(([k]) => g.sits.has(k) || (k === g.challenge && !g.challengeDoneToday)).map(([k, l]) => `<div class="tile ${g.sits.has(k) ? 'got' : 'lock'}${k === g.challenge && !g.challengeDoneToday ? ' today' : ''}">${l}<small>${g.sits.has(k) ? `× ${counts['s:' + k]}` : k === g.challenge ? 'Today\'s challenge' : 'Not yet'}</small></div>`).join('') + (sitLeft ? `<div class="tile lock">+${sitLeft}<small>to discover</small></div>` : '');
  $('sitCount').textContent = `${g.sits.size} / ${Object.keys(SITS).length}`;
  // accuracy
  $('accPct').textContent = g.agree == null ? '–' : `${Math.round(g.agree * 100)}% agreement`;
  $('accTxt').textContent = g.ratedN < 3 ? `Rate ${3 - g.ratedN} more reading${3 - g.ratedN === 1 ? '' : 's'} with "Was I right?" to track how well I'm learning ${P.obj}.` : `Your rating of my last ${Math.min(10, g.ratedN)} readings (spot on = 100%, partly = 50%). This measures agreement with you, not proof of what ${P.subj} felt, but it's the best guide we have.`;
  drawSpark(g.series);
  $('calib').innerHTML = (p && p.calibration && p.calibration.length) ? p.calibration.map(c => `<li>${esc(c)}</li>`).join('') : '';
  // owner view
  const ov = d.ownerView || {};
  $('ownerView').innerHTML = TRAITS.map(t => `<label for="ov-${t.k}">${t.n}<input type="range" min="0" max="100" step="5" id="ov-${t.k}" value="${ov[t.k] ?? 50}"><output id="ovo-${t.k}">${ov[t.k] ?? 50}</output></label>`).join('');
  $('ovSave').textContent = d.ownerView ? 'Update my view' : 'Save my view (+20 bond)';
  renderMoments();
}
$('ownerView').addEventListener('input', e => { const o = $('ovo-' + e.target.id.slice(3)); if (o) o.textContent = e.target.value; });
$('ovSave').addEventListener('click', async () => {
  const d = activeDog(); if (!d) return;
  const first = !d.ownerView;
  d.ownerView = Object.fromEntries(TRAITS.map(t => [t.k, +$('ov-' + t.k).value]));
  renderMe();
  try { await Store.saveDog(d); toast(first ? `+20 bond · Saved. I'll compare your view with what the clips show.` : 'Your view is updated.'); } catch { toast('That didn\'t save. The internet had a little moment. Try again.'); }
});
function drawSpark(series) {
  const svg = $('spark'); const w = svg.clientWidth || 300, h = 60;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  if (series.length < 2) { svg.innerHTML = ''; return; }
  const pts = series.map((v, i) => `${(i / (series.length - 1) * (w - 8) + 4).toFixed(1)},${(h - 6 - v * (h - 12)).toFixed(1)}`).join(' ');
  svg.innerHTML = `<line x1="0" x2="${w}" y1="${h - 6 - 0.5 * (h - 12)}" y2="${h - 6 - 0.5 * (h - 12)}" stroke="var(--line)" stroke-dasharray="3 4"/><polyline points="${pts}" fill="none" stroke="var(--pink)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
}
function renderMoments() {
  const list = S.readings;
  $('momCount').textContent = list.length;
  $('moments').innerHTML = list.slice(0, momShown).map(r => { const img = S.sessionImg[r.id] || safeImg(r.img); const fb = r.feedback;
    return `<div class="mom">${img ? `<img src="${esc(img)}" alt="">` : '<img alt="">'}<div><span class="small muted">${esc(new Date(r.t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}${r.situation && SITS[r.situation] ? ` · ${esc(SITS[r.situation])}` : ''}</span><p>“${esc(r.translation)}”</p><div class="row"><span class="tag2">${esc(r.state_label || '')}</span>${fb && fb.rating ? `<span class="tag2 ${fb.rating}">You: ${esc(RATE_TXT[fb.rating])}</span>` : fb ? '<span class="tag2">You added a note</span>' : ''}<button type="button" class="pill" data-fb="${esc(r.id)}" style="min-height:32px">${fb ? 'Edit your view' : 'Was I right?'}</button></div></div></div>`; }).join('') || `<div class="locked">Every reading lands here. Film ${esc((activeDog() || {}).name || 'your dog')} to start.</div>`;
  $('momMore').hidden = list.length <= momShown;
}
$('moments').addEventListener('click', e => { const b = e.target.closest('[data-fb]'); if (!b) return; const r = S.readings.find(x => x.id === b.dataset.fb); if (r) openFeedbackSheet(r); });
$('momMore').addEventListener('click', () => { momShown += 12; renderMoments(); });


/* ---------- Share card: made on the phone, sized for Stories and chats ---------- */
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function wrapLines(g, text, maxW, maxLines) {
  const words = String(text).split(/\s+/); const lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  if (lines.length > maxLines) { const keep = lines.slice(0, maxLines); let last = keep[maxLines - 1]; while (g.measureText(last + '…').width > maxW && last.includes(' ')) last = last.slice(0, last.lastIndexOf(' ')); keep[maxLines - 1] = last + '…'; return keep; }
  return lines;
}
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
async function makeShareCard(tall) {
  const r = lastResult; if (!r) throw new Error('no reading');
  const d = activeDog() || {};
  const photo = sharePic === 'art' ? '' : sharePic || ($('stage').classList.contains('photo') ? $('stageImg').src : dogPhoto(d));
  return quoteCard(d, r.translation, (r.state_label || '').toLowerCase(), photo, tall);
}
async function shareReading() {
  const d = activeDog() || {};
  openShareChooser({ make: makeShareCard, story: () => makeShareCard(true), name: `${slug(d.name)}-pawlez-vous`, title: 'Pawlez-vous', def: $('stage').classList.contains('photo') ? $('stageImg').src : dogPhoto(d) });
}
$('shareBtn').addEventListener('click', shareReading);
$('shareClose').addEventListener('click', () => { $('shareView').hidden = true; });
$('shareView').addEventListener('click', e => { if (e.target === $('shareView')) $('shareView').hidden = true; });

/* ---------- Boop the nose, eyes that follow your finger ---------- */
const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
$('dog').addEventListener('click', e => {
  if ($('stage').classList.contains('photo') || $('stage').classList.contains('busy')) return;
  const dog = $('dog'); dog.classList.remove('boop'); void dog.getBoundingClientRect(); dog.classList.add('boop');
  setTimeout(() => dog.classList.remove('boop'), 600);
  if (calmMotion()) return;
  const st = $('stage').getBoundingClientRect(); const hEl = document.createElement('span'); hEl.className = 'heart';
  hEl.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21l-8.8-8.6a5.5 5.5 0 0 1 7.8-7.8L12 5.7l1-1.1a5.5 5.5 0 0 1 7.8 7.8z"/></svg>';
  hEl.style.left = (e.clientX - st.left) + 'px'; hEl.style.top = (e.clientY - st.top) + 'px';
  $('stage').appendChild(hEl); setTimeout(() => hEl.remove(), 1200);
});
let eyeRaf = 0;
function lookAt(x, y) {
  if (calmMotion() || $('stage').classList.contains('photo')) return;
  cancelAnimationFrame(eyeRaf);
  eyeRaf = requestAnimationFrame(() => {
    const eyes = $('dog').querySelector('.eyes'); if (!eyes) return;
    const b = $('dog').getBoundingClientRect(); const cx = b.left + b.width / 2, cy = b.top + b.height * 0.5;
    const dx = Math.max(-1, Math.min(1, (x - cx) / (b.width / 2))), dy = Math.max(-1, Math.min(1, (y - cy) / (b.height / 2)));
    eyes.style.translate = `${(dx * 4).toFixed(1)}px ${(dy * 3).toFixed(1)}px`;
  });
}
$('stage').addEventListener('pointermove', e => lookAt(e.clientX, e.clientY));
$('stage').addEventListener('pointerdown', e => lookAt(e.clientX, e.clientY));
$('stage').addEventListener('pointerleave', () => { const eyes = $('dog').querySelector('.eyes'); if (eyes) eyes.style.translate = ''; });

/* ---------- Tabs ---------- */

document.querySelector('.tabbar').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  if (!activeDog() && b.dataset.v !== 'home') return openEditor(null);
  if (b.dataset.v === curView && PG.length) { popAll(); return; }
  // tapping the middle button again films her
  if (b.dataset.v === 'now' && curView === 'now' && !busy) { unlockSpeech(); if (scrollY > 80) window.scrollTo({ top: 0, behavior: 'smooth' }); else $('inVideo').click(); return; }
  showTab(b.dataset.v);
});
addEventListener('hashchange', () => { if (/^#sit=/.test(location.hash)) { openSitterFromHash(); return; } if (/^#pw=/.test(location.hash)) { location.reload(); return; } if (/^#pack=/.test(location.hash)) { receivePack(location.hash); return; } if (!/^#k=/.test(location.hash) && !document.body.classList.contains('sitmode')) showTab(fromHash()); });
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); showTab(g.dataset.go); } });

/* ---------- Show the latest reading on the stage ---------- */
function showLatest(rec) {
  const r = rec || S.readings[0];
  if (!r || !r.translation) return;
  const view = { box: r.box || null, marks: r.marks || [], ol: r.ol || null, alternatives: r.alternatives || [], state: r.state || 'calm', state_label: r.state_label || '', confidence: r.confidence || 0, translation: r.translation, care_note: cleanNote(r.care_note), headline: r.feeling || '', emotions: r.emotions || [], intensity: r.intensity || '', wants: r.wants || '', needs: r.needs || '', next: r.next || '', focus: r.focus || '', context: r.context || '', mixed: r.mixed || '', clues: r.clues || [], body: r.body || [], sound: r.sound || null, alternatives: r.alternatives || [], basis: (r.basis || []).filter(b => REFS[b]), secondary: r.secondary || '' };
  lastResult = view;
  renderStage(view, S.sessionImg[r.id] || safeImg(r.img) || null);
  if (!r.legacy) { renderWhy(view, { name: dogName(), kind: r.kind, audio: r.counts ? { counts: r.counts } : null, thumbs: [], t: r.t }); drawSpec(null); $('specDur').textContent = 'sound print is only kept for the latest clip'; }
  currentRec = r; renderFeedbackCard();
}

/* ---------- Access gate (Safari / GitHub version only) ---------- */
// A deterrent, not real security: the code is public. Codes are checked against SHA-256 hashes.
const ACCESS_HASHES = ['b3158b215a58ac965e44a30c2a294a428e7fd4a3ca6ead799dc693190fe78ca0'];
const OWNER_MAIL = ['canningla', 'gmail.com'].join('@');
async function sha256(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
async function gate() {
  if (inClaude || !window.crypto || !crypto.subtle) return true;
  const saved = store.get('access', '');
  if (saved && ACCESS_HASHES.includes(saved) && (!SERVER || store.get('accessCode', ''))) return true;
  $('gate').hidden = false; document.body.style.overflow = 'hidden';
  $('gateAddr').textContent = OWNER_MAIL; for (const ms of [0, 150, 700]) setTimeout(paintGate, ms); addEventListener('resize', paintGate); if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => paintGate()); ro.observe($('gateHero')); ro.observe($('gate').querySelector('.box')); }
  const mail = () => { $('gateMail').href = `mailto:${OWNER_MAIL}?subject=${encodeURIComponent('Pawlez-vous access request')}&body=${encodeURIComponent(`Hi, I'd like access to Pawlez-vous.\n\nName: ${$('gateName').value.trim()}\n${$('gateWhy').value.trim()}`)}`; };
  mail(); $('gateName').addEventListener('input', mail); $('gateWhy').addEventListener('input', mail);
  let fails = 0, lockUntil = 0;
  return new Promise(res => {
    const go = async () => {
      if (Date.now() < lockUntil) { $('gateMsg').textContent = 'Too many tries. Wait a moment.'; return; }
      const code = $('gateCode').value.trim().toLowerCase(), h = await sha256(code);
      if (ACCESS_HASHES.includes(h)) { store.set('access', h); store.set('accessCode', code); $('gate').hidden = true; document.body.style.overflow = ''; res(true); }
      else { fails++; $('gateMsg').textContent = 'That code isn\'t right.'; if (fails >= 5) { lockUntil = Date.now() + 30000; fails = 0; } }
    };
    const done = () => { $('gate').hidden = true; document.body.style.overflow = ''; res(true); };
    const trySetup = async text => {
      const r = await applySetup(text);
      if (r === 'ok' && store.get('access', '') && ACCESS_HASHES.includes(store.get('access', ''))) { done(); return true; }
      if (r) { $('gateMsg').textContent = 'That setup link looks incomplete. Ask for a new one.'; return true; }
      return false;
    };
    $('gatePaste').addEventListener('click', async () => {
      let t = '';
      try { t = await navigator.clipboard.readText(); } catch { $('gateMsg').textContent = 'Couldn\'t read the clipboard. Paste the link into the box above instead.'; return; }
      if (!(await trySetup(t))) $('gateMsg').textContent = 'No setup link found. Copy the link you were sent, then tap Paste link again.';
    });
    $('gateGo').addEventListener('click', async () => { if (!(await trySetup($('gateCode').value))) go(); });
    $('gateCode').addEventListener('keydown', async e => { if (e.key === 'Enter' && !(await trySetup($('gateCode').value))) go(); });
  });
}

/* ---------- Tester links: #k=<key>&c=<code> set everything up in one tap ---------- */
// Takes a tester link (or just its #k=…&c=… part); returns 'ok', 'bad' or '' (not a setup link).
async function applySetup(text) {
  const t = String(text || ''), i = t.indexOf('k=sk-ant');
  if (i < 0) return '';
  const p = new URLSearchParams(t.slice(i).split(/\s/)[0]), k = (p.get('k') || '').trim(), c = (p.get('c') || '').trim().toLowerCase();
  if (!/^sk-ant-[\w-]{20,}$/.test(k)) return 'bad';
  const fresh = store.get('apikey', '') !== k;
  store.set('apikey', k); renderKey();
  // A link carrying the owner's key is itself the owner's approval, so it unlocks the app even without the code.
  if (c && window.crypto && crypto.subtle) { const h = await sha256(c); if (ACCESS_HASHES.includes(h)) store.set('accessCode', c); }
  store.set('access', ACCESS_HASHES[0]);
  if (fresh) setTimeout(() => { if (activeDog()) toast(`You're all set. Film ${dogName()} to start.`); }, 400);
  return 'ok';
}
async function applyTesterLink() {
  if (inClaude || !location.hash || location.hash.indexOf('k=') < 0) return;
  const h = location.hash;
  history.replaceState(null, '', location.pathname + location.search);
  if ((await applySetup(h)) !== 'ok') toast('That setup link looks incomplete. Ask for a new one.');
}

/* ---------- Add to Home Screen (iPhone) ---------- */
// iPhone has no button-to-install API, so this shows the steps. While the steps are open the page
// address carries the setup (#k=…&c=…), so the Home Screen app starts already set up: iPhone keeps
// Home Screen apps' storage separate from Safari's.
const isStandalone = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
const a2hsOK = !inClaude && !isStandalone;
function setupHash() { const k = store.get('apikey', ''), c = store.get('accessCode', ''); return k ? '#k=' + encodeURIComponent(k) + (c ? '&c=' + encodeURIComponent(c) : '') : ''; }
function openA2hs() {
  const hsh = setupHash();
  if (hsh) { history.replaceState(null, '', location.pathname + location.search + hsh); try { navigator.clipboard.writeText(location.origin + location.pathname + hsh).catch(() => {}); } catch {} }
  $('a2hsNote').textContent = hsh ? 'Your Home Screen app should start already set up. If it asks for a code, tap Paste setup there: I\'ve copied your setup for you. Your dogs and diary from Safari don\'t carry over: iPhone keeps them separate.' : 'Your dogs and diary in Safari don\'t carry over to the Home Screen app: iPhone keeps them separate.';
  openSheetById('a2hsSheet');
}
function closeA2hs() { if (location.hash) history.replaceState(null, '', location.pathname + location.search); closeSheets(); }
function placeA2hs() { const bar = $('a2hsBar'); if ($('a2hsSlot') && bar.parentNode !== $('a2hsSlot')) $('a2hsSlot').appendChild(bar); bar.hidden = !a2hsOK || store.get('a2hsDismissed', false) || !lastResult; }
placeA2hs();
$('a2hsSet').hidden = !a2hsOK;
$('a2hsBtn').addEventListener('click', openA2hs);
$('a2hsSet').addEventListener('click', openA2hs);
$('a2hsX').addEventListener('click', () => { store.set('a2hsDismissed', true); $('a2hsBar').hidden = true; });
$('a2hsDone').addEventListener('click', closeA2hs);
$('testerLink').addEventListener('click', async () => {
  const k = store.get('apikey', ''), c = store.get('accessCode', '');
  if (!k) return;
  const url = location.origin + location.pathname + '#k=' + encodeURIComponent(k) + (c ? '&c=' + encodeURIComponent(c) : '');
  try {
    if (navigator.share) { await navigator.share({ title: 'Pawlez-vous', text: 'Tap to try Pawlez-vous (set up for you, nothing to type):', url }); return; }
    await navigator.clipboard.writeText(url); $('keyNote').textContent = 'Tester link copied. Send it privately: it contains your key.';
  } catch (e) { if (!(e && e.name === 'AbortError')) { window.prompt('Copy this tester link (it contains your key):', url); } }
});

/* ---------- Start ---------- */
async function startApp() {
  if (/^#sit=/.test(location.hash)) { await openSitterFromHash(); return; }
  if (/^#pw=/.test(location.hash)) { applyTheme(); await openPwFromHash(); return; }
  const inboundPack = /^#pack=/.test(location.hash) ? location.hash : '';
  applyTheme();
  await applyTesterLink();
  await gate();
  try {
    const { settings, dogs } = await Store.loadAll();
    if (settings) {
      Object.assign(S.settings, settings);
      if (typeof settings.speakOn === 'boolean') { $('speakOn').checked = settings.speakOn; store.set('speakOn', settings.speakOn); syncVoice(); }
      if (settings.voice) { store.set('voice', settings.voice); renderVoices(); }
    }
    S.settingsLoaded = true;
    S.dogs = dogs || [];
  } catch (e) { S.loadFailed = true; toast((e && e.message) || 'Couldn\'t load your saved data.'); }
  applyTheme();
  if (!S.dogs.length) { showTab('home'); if (!S.loadFailed) { store.get('introSeen', 0) ? openEditor(null) : openTour('intro'); } renderMe(); return; }
  const d = activeDog(); S.settings.activeDog = d.id;
  try { S.readings = await Store.listReadings(d.id); } catch (e) { toast((e && e.message) || 'Couldn\'t load the diary.'); }
  showLatest(); renderMe(); renderVoices(); natWarm(false);
  checkMilestones(d, 0, true); paintChip();
  showTab(inboundPack ? 'home' : fromHash());
  if (inboundPack) receivePack(inboundPack); else setTimeout(() => { try { packAward(); } catch {} }, 2500);
  setTimeout(() => { dailyLine(d); refreshWeather(); }, 1500);
  // profiles written before the dog had a first-person voice are rewritten once
  if (d.profile && d.profile.v !== 2 && S.readings.length) maybeUpdateProfile(true);
}

/* ---------- Live mode (Safari only: the Claude app doesn't allow the live camera) ---------- */
const WIN = 5, IDLE_SEND = 20000, AUTO_PAUSE = 5 * 60000;
const L = { on: false, paused: false, stream: null, ac: null, proc: null, buf: null, pos: 0, filled: 0, sr: 48000, frames: [], prevSmall: null, motion: [], timers: [], inflight: null, lastSend: 0, backoffUntil: 0, lastSay: '', lastState: '', speaking: false, cost: 0, touch: 0 };
// Live mode is switched off for testing: clips give better readings and each costs a known amount.
const LIVE_ENABLED = false;
const liveOK = LIVE_ENABLED && !inClaude && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
$('liveBtn').hidden = !liveOK;
$('liveModelBox').hidden = !LIVE_ENABLED;
const setStatus = (t, thinking) => { $('lStatusTxt').textContent = t; $('lStatus').classList.toggle('think', !!thinking); };
function liveMsg(text, btn) { $('lMsgTxt').textContent = text; $('lMsgBtn').hidden = !btn; $('lMsg').classList.toggle('on', !!text); }
$('live').addEventListener('pointerdown', () => { L.touch = Date.now(); });
$('lMsgBtn').addEventListener('click', () => { L.paused = false; L.touch = Date.now(); liveMsg(''); setStatus('Watching'); });
function windowAudio() { const n = L.filled, out = new Float32Array(n), len = L.buf.length, start = (L.pos - n + len) % len; for (let i = 0; i < n; i++) out[i] = L.buf[(start + i) % len]; return out; }
function clearAudio() { L.filled = 0; L.pos = 0; }
function grabFrame() {
  const v = $('liveVid');
  if (!L.on || v.readyState < 2 || !v.videoWidth) return;
  const c = frameCanvas(v, v.videoWidth, v.videoHeight, 720);
  const s = document.createElement('canvas'); s.width = 32; s.height = 18;
  const g = s.getContext('2d', { willReadFrequently: true }); g.drawImage(v, 0, 0, 32, 18);
  const d = g.getImageData(0, 0, 32, 18).data, grey = new Float32Array(576);
  for (let i = 0; i < 576; i++) grey[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 765;
  if (L.prevSmall) { let m = 0; for (let i = 0; i < 576; i++) m += Math.abs(grey[i] - L.prevSmall[i]); L.motion.push({ t: Date.now(), m: m / 576 }); }
  L.prevSmall = grey;
  L.frames.push({ c, t: Date.now() }); if (L.frames.length > 8) L.frames.shift();
  L.motion = L.motion.filter(x => Date.now() - x.t < WIN * 1000);
}
async function framesForSend(n) {
  const f = L.frames, picks = [];
  for (let i = 0; i < n; i++) { const idx = Math.round((f.length - 1) * (n === 1 ? 1 : i / (n - 1))); if (!picks.includes(f[idx])) picks.push(f[idx]); }
  const t0 = picks[0] ? picks[0].t : Date.now(), out = [];
  for (const p of picks) out.push({ t: +((p.t - t0) / 1000).toFixed(1), blob: await canvasBlob(p.c, 'image/jpeg', 0.8), thumb: p.c.toDataURL('image/jpeg', 0.7) });
  return out;
}
const liveAddendum = () => `

LIVE MODE: frames come from a live camera, oldest first, covering roughly the last ${WIN} seconds; this reply is one update in a running commentary. ${L.lastSay ? `Your previous line was: "${L.lastSay}" (reading: ${L.lastState}).` : 'This is the first update.'} Still do the full head-to-tail scan internally, but to keep the reply fast: translation at most 20 words, phrased freshly as the next thing she'd say (never repeat earlier wording); body_map only the 4 most informative regions; 2-3 emotions; 1 alternative. The translation must still voice her feelings and wants, not narrate. Change the reading only if the evidence changed.`;
async function tick() {
  if (!L.on || L.paused || L.inflight || L.speaking) return;
  const now = Date.now();
  if (now - L.touch > AUTO_PAUSE) { L.paused = true; setStatus('Paused'); liveMsg('Paused to save your credit. Still watching?', true); return; }
  const gap = liveModel() === 'sonnet' ? 7000 : 5000;
  if (now - L.lastSend < gap || now < L.backoffUntil || L.frames.length < 3) return;
  let a = null; try { if (L.filled > L.sr) a = DSP.analyse([windowAudio()], L.sr, { maxSeconds: WIN }); } catch {}
  const moved = L.motion.reduce((m, x) => Math.max(m, x.m), 0) > 0.03;
  const heard = !!(a && !a.quiet && a.events.some(e => e.rel >= 14));
  if (!moved && !heard && now - L.lastSend < IDLE_SEND && L.lastSay) { setStatus('Watching · all quiet'); return; }
  await sendLive(a);
}
async function sendLive(a) {
  L.lastSend = Date.now(); L.inflight = new AbortController();
  const killer = setTimeout(() => L.inflight && L.inflight.abort(), 25000);
  setStatus('Thinking…', true);
  try {
    const frames = await framesForSend(3);
    const sc = document.createElement('canvas'); sc.width = 720; sc.height = 256;
    let specBlob = null; if (a && !a.quiet) { drawSpec(a, sc); specBlob = await canvasBlob(sc, 'image/png'); }
    const meta = { name: dogName(), pers: persVal(), kind: 'live', duration: WIN, frameTimes: frames.map(f => f.t), hasSpec: !!specBlob, audio: DSP.summary(a) };
    const images = frames.map(f => f.blob); if (specBlob) images.push(specBlob);
    const { text, usd } = await ask(buildPrompt(meta) + liveAddendum(), images, { tier: liveModel(), maxTokens: 1200, signal: L.inflight.signal });
    if (!L.on) return;
    L.cost += usd; $('lCost').textContent = '$' + L.cost.toFixed(3);
    const r = normalise(parseJson(text));
    const say = $('lSay'); say.textContent = r.translation; say.classList.remove('new'); void say.offsetWidth; say.classList.add('new');
    $('lMood').textContent = r.state_label; $('lConf').textContent = `· ${lcf(sureT(r.confidence))}`;
    $('lWhy').textContent = cleanNote(r.care_note) || (r.wants ? 'Wants: ' + r.wants : r.headline);
    const extra = { name: meta.name, kind: 'video', audio: a, thumbs: frames.map(f => f.thumb), t: Date.now() };
    lastResult = r; renderStage(r, frames[frames.length - 1].thumb); renderWhy(r, extra); if (a) drawSpec(a);
    L.lastSay = r.translation; L.lastState = r.state_label;
    if (speakOn() && store.get('voice', null)) { L.speaking = true; setStatus('Speaking…'); await speak(r.translation); L.speaking = false; clearAudio(); }
    if (L.on && !L.paused) setStatus('Watching');
  } catch (e) {
    if (!L.on || (e && e.code === 'abort')) return;
    if (e && (e.code === 'nokey' || e.code === 'credit')) { stopLive(); toast(e.message); openSheet(); return; }
    L.backoffUntil = Date.now() + (e && e.code === 'rate' ? 20000 : 8000);
    setStatus((e && e.message) || 'Hiccup, retrying');
  } finally { clearTimeout(killer); L.inflight = null; L.speaking = false; }
}
$('liveBtn').addEventListener('click', async () => {
  if (L.on) return;
  if (!canTranslate()) { toast('Add your Anthropic API key in Settings first.'); openSheet(); return; }
  unlockSpeech();
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null; try { ac = AC ? new AC() : null; } catch {}
  Object.assign(L, { on: true, paused: false, frames: [], motion: [], prevSmall: null, lastSend: 0, backoffUntil: 0, lastSay: '', lastState: '', speaking: false, cost: 0, touch: Date.now() });
  $('lCost').textContent = '$0.000'; $('lSay').textContent = 'Watching and listening…'; $('lMood').textContent = 'Warming up'; $('lConf').textContent = ''; $('lWhy').textContent = '';
  liveMsg(''); setStatus('Starting camera…');
  $('live').classList.add('on'); document.body.style.overflow = 'hidden';
  try {
    L.stream = await withTimeout(navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), 15000, 'camera');
  } catch {
    stopLive(); toast('Camera or microphone access was blocked. Allow both for this site in Safari settings, then try again.');
    try { ac && ac.close(); } catch {}
    return;
  }
  const v = $('liveVid'); v.srcObject = L.stream; try { await v.play(); } catch {}
  if (ac && L.stream.getAudioTracks().length) {
    try {
      await ac.resume();
      L.ac = ac; L.sr = ac.sampleRate; L.buf = new Float32Array(Math.round(ac.sampleRate * WIN)); clearAudio();
      const src = ac.createMediaStreamSource(L.stream), proc = ac.createScriptProcessor(4096, 1, 1), sink = ac.createGain(); sink.gain.value = 0;
      proc.onaudioprocess = e => {
        const x = e.inputBuffer.getChannelData(0); let s = 0;
        for (let i = 0; i < x.length; i++) s += x[i] * x[i];
        $('lLevel').style.width = Math.min(100, Math.sqrt(s / x.length) * 400) + '%';
        if (L.speaking) return;
        const len = L.buf.length;
        for (let i = 0; i < x.length; i++) { L.buf[L.pos] = x[i]; L.pos = (L.pos + 1) % len; }
        L.filled = Math.min(len, L.filled + x.length);
      };
      src.connect(proc); proc.connect(sink); sink.connect(ac.destination); L.proc = proc;
    } catch { L.ac = null; }
  }
  setStatus(L.ac ? 'Watching' : 'Watching · no sound');
  L.timers.push(setInterval(grabFrame, 700), setInterval(() => { tick(); }, 1000));
});
function stopLive() {
  L.on = false;
  for (const t of L.timers) clearInterval(t); L.timers = [];
  try { L.inflight && L.inflight.abort(); } catch {}
  if (L.stream) for (const t of L.stream.getTracks()) t.stop();
  L.stream = null; $('liveVid').srcObject = null;
  try { L.proc && (L.proc.onaudioprocess = null); L.ac && L.ac.close(); } catch {}
  L.ac = null; L.proc = null; stopSpeaking();
  $('live').classList.remove('on'); document.body.style.overflow = '';
}
$('lClose').addEventListener('click', stopLive);
document.addEventListener('visibilitychange', () => { if (document.hidden && L.on) stopLive(); });
$('lDetail').addEventListener('click', async () => {
  if (!L.on || L.frames.length < 2) return;
  const frames = await framesForSend(Math.min(5, L.frames.length));
  let a = null; try { if (L.ac && L.filled > L.sr) a = DSP.analyse([windowAudio()], L.sr, { maxSeconds: WIN }); } catch {}
  stopLive();
  current = null;
  fullReading(async n => ({ frames: frames.slice(-n), duration: WIN }), async () => a, 'live');
});

/* ================================================================
   Home, Journal, Care and Profile helpers: the whole life of the dog
   ================================================================ */
const DAY = 86400000;
const day0 = t => { const x = new Date(t); x.setHours(0, 0, 0, 0); return x.getTime(); };
const ymd = t => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const fromYmd = s => { if (!s) return null; const [y, m, dd] = s.split('-').map(Number); return y ? new Date(y, m - 1, dd, 12).getTime() : null; };
const fmtDate = (t, y) => new Date(t).toLocaleDateString([], y ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
const httpsOnly = u => /^https:\/\/[^\s]+$/i.test(String(u || '').trim()) ? String(u).trim() : '';
function careOf(d) {
  if (!d) return { items: [], log: [], weights: [], done: [], record: {}, train: {}, trainLog: [], food: null, contacts: {}, health: [], spend: [], docs: [], totals: {} };
  const c = d.care || (d.care = {});
  for (const k of ['items', 'log', 'weights', 'done', 'trainLog', 'health', 'spend', 'docs']) c[k] = c[k] || [];
  for (const k of ['record', 'train', 'contacts', 'totals']) c[k] = c[k] || {};
  if (c.record.vet && !c.contacts.vet) { c.contacts.vet = { n: c.record.vet, p: c.record.vetPhone || '' }; }
  if (c.totals.walk == null) { c.totals.walk = c.log.filter(x => x.k === 'walk').length; }
  return c;
}
let careSaveT = null;
function saveCare(d) {
  const c = careOf(d); const cut = day0(Date.now() - 60 * DAY);
  const old = c.log.filter(x => x.t <= cut && x.k === 'walk'); if (old.length) { c.arch = c.arch || { km: 0, min: 0, walks: 0 }; for (const x of old) { c.arch.km += x.dist || 0; c.arch.min += x.dur || 0; c.arch.walks++; } }
  rollMonths(c, c.log.filter(x => x.t <= cut)); rollDays(c, c.log.filter(x => x.t <= cut)); if (c.notes) c.notes = c.notes.slice(-1500); refresh();
  c.log = c.log.filter(x => x.t > cut); c.done = c.done.slice(-300); c.weights = c.weights.slice(-120); c.trainLog = c.trainLog.slice(-300); c.health = c.health.slice(-600); c.spend = c.spend.slice(-500); c.docs = c.docs.slice(-60);
  clearTimeout(careSaveT); careSaveT = setTimeout(() => Store.saveDog(d).catch(() => toast('That didn\'t save. The internet had a little moment. Try again.')), 300);
}
function addEvery(t, n, u) {
  const x = new Date(t); n = Math.max(1, +n || 1);
  if (u === 'd') x.setDate(x.getDate() + n); else if (u === 'w') x.setDate(x.getDate() + 7 * n); else if (u === 'm') x.setMonth(x.getMonth() + n); else x.setFullYear(x.getFullYear() + n);
  return x.getTime();
}
const dueOf = it => it.last ? addEvery(it.last, it.n, it.u) : (it.start || day0(Date.now()));
const UNIT = { d: ['day', 'days'], w: ['week', 'weeks'], m: ['month', 'months'], y: ['year', 'years'] };
const everyText = it => +it.n === 1 ? (it.u === 'd' ? 'daily' : `every ${UNIT[it.u][0]}`) : `every ${it.n} ${UNIT[it.u][1]}`;
function dueText(t) {
  const k = Math.round((day0(t) - day0(Date.now())) / DAY);
  if (k < -1) return `overdue by ${-k} days`; if (k === -1) return 'overdue since yesterday';
  if (k === 0) return 'due today'; if (k === 1) return 'due tomorrow';
  if (k < 7) return `due ${new Date(t).toLocaleDateString([], { weekday: 'long' })}`;
  return `due ${fmtDate(t)}`;
}
const ICONS = {
  water: '<path d="M12 3.5c3.2 4 5.5 7.2 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 10.7 8.8 7.5 12 3.5z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.6"/>',
  walk: '<circle cx="6.5" cy="10" r="1.7"/><circle cx="10" cy="6.5" r="1.7"/><circle cx="14.5" cy="6.5" r="1.7"/><circle cx="18" cy="10" r="1.7"/><path d="M8 17.5c0-3 1.9-5.5 4.2-5.5s4.3 2.5 4.3 5.5c0 1.6-1.3 2.4-2.9 1.9a4 4 0 0 0-2.8 0C9.3 19.9 8 19.1 8 17.5z"/>',
  meal: '<path d="M3 11h18a9 6.5 0 0 1-18 0z"/><path d="M7.5 20h9M10 7.5c0-1.6 1-2 1-3.5M14 7.5c0-1.6 1-2 1-3.5"/>',
  play: '<circle cx="12" cy="12" r="8"/><path d="M4.8 9c4.5 1.4 9.9 1.4 14.4 0M4.8 15c4.5-1.4 9.9-1.4 14.4 0"/>',
  potty: '<path d="M5 19C5 10.5 11 5 20 4c-.8 9-6.5 15-15 15z"/><path d="M5 19l8.5-8.5"/>',
  groom: '<rect x="4" y="4" width="16" height="7" rx="3"/><path d="M7 11v5M10 11v7M13 11v6M16 11v5"/>',
  flea: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
  worm: '<path d="M9 3h6M10 3v4l-4 9a3 3 0 0 0 2.7 4.3h6.6A3 3 0 0 0 18 16l-4-9V3"/>',
  check: '<path d="M6 3v6a6 6 0 0 0 12 0V3"/><circle cx="18" cy="17" r="2.5"/><path d="M12 15v1a4.5 4.5 0 0 0 6 .5"/>',
  vacc: '<path d="M18 2l4 4M20 4l-9.5 9.5M15 5l4 4M7 13l4 4M5.5 18.5L2 22M13 7l-8 8 4 4 8-8"/>',
  meds: '<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M12 8v8"/>',
  nails: '<path d="M6 20l5-5M9 4c4 0 7 3 7 7l-3 3-7-7z"/>',
  teeth: '<path d="M7 4c-2 0-3 2-3 4 0 3 1 5 2 9 .5 2 2.5 2 3 0l1-4h4l1 4c.5 2 2.5 2 3 0 1-4 2-6 2-9 0-2-1-4-3-4-2 0-3 1-5 1S9 4 7 4z"/>',
  custom: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  chat: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-4 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
  scale: '<rect x="3" y="5" width="18" height="15" rx="4"/><path d="M8.5 10a4 4 0 0 1 7 0M12 10l1.5-2"/>',
  health: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="3"/><circle cx="12" cy="12" r="2.5"/>',
  train: '<path d="M4 20l6-6M14 4l6 6-7 7-6-6z"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'
};
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k] || ICONS.custom}</svg>`;
const QLOG = [['walk', 'Walk'], ['meal', 'Meal'], ['play', 'Play'], ['potty', 'Potty'], ['groom', 'Brush']];
// Typical intervals; the owner can change any of them. Sources: ESCCAP worm guidance, WSAVA 2024 vaccination guidelines.
const CARE_PRESETS = {
  flea: { l: 'Flea and tick treatment', n: 1, u: 'm', h: 'Many products last a month; some last 12 weeks. Follow the pack or your vet.' },
  worm: { l: 'Worming', n: 3, u: 'm', h: 'ESCCAP advises worming most adult dogs at least four times a year, and monthly for higher-risk dogs (scavengers, slug-eaters, homes with small children). Your vet can tailor this.' },
  check: { l: 'Annual health check', n: 1, u: 'y', h: 'WSAVA recommends a health check at least once a year, more often for older dogs.' },
  vacc: { l: 'Vaccinations', n: 1, u: 'y', h: 'Leptospirosis and kennel cough are usually yearly; core vaccines are often every three years. Go by your vaccination card.' },
  meds: { l: 'Medication', n: 1, u: 'd', h: 'Exactly as your vet prescribed. Add how many doses you have, and I\'ll say when to reorder.' },
  nails: { l: 'Nail trim', n: 4, u: 'w', h: '' },
  groom: { l: 'Grooming', n: 8, u: 'w', h: '' },
  teeth: { l: 'Teeth brushing', n: 1, u: 'd', h: 'Daily brushing is widely recommended as the most effective home dental care.' },
  custom: { l: '', n: 1, u: 'm', h: '' }
};
const KIND_NAMES = { flea: 'Flea & tick', worm: 'Worming', check: 'Health check', vacc: 'Vaccines', meds: 'Medication', nails: 'Nails', groom: 'Grooming', teeth: 'Teeth', custom: 'Other' };
const isBrachy = d => (d.breeds || []).some(id => (Breeds.byId[id] || {}).skull === 'b');
const CUR = (() => { const z = (Intl.DateTimeFormat().resolvedOptions().timeZone || ''); return /London|Belfast|Jersey|Guernsey|Isle_of_Man/.test(z) ? 'GBP' : /^America\//.test(z) ? 'USD' : /^Australia\//.test(z) ? 'AUD' : 'EUR'; })();
const money = (v, dp) => new Intl.NumberFormat([], { style: 'currency', currency: CUR, maximumFractionDigits: dp == null ? 0 : dp, minimumFractionDigits: dp == null ? 0 : dp }).format(v || 0);

/* ---------- more of the dog's voice ---------- */
Object.assign(LINES.sass, { away: h => `You were gone ${h} hours. I counted. Every one.`, walk: h => `${h} hours since my last walk. I'm just saying.`, low: (w, n) => `${w}: ${n} doses left. Sort it.`, hello: (n, y) => `${y ? y + '. ' : ''}I'm ${n}. Let's see how this goes.`, bday: 'It\'s my birthday. I expect gifts. Edible ones.', quips: ['Stop poking me.', 'I was napping. Allegedly.', 'I\'ve seen what you eat when nobody\'s looking.', 'That end of the sofa is mine. Legally.', 'Yes, I heard the fridge.'] });
Object.assign(LINES.posh, { away: h => `You were away ${h} hours. The staff shortage was noted.`, walk: h => `${h} hours without a promenade. Most irregular.`, low: (w, n) => `${w}: ${n} doses remain. Do restock.`, hello: (n, y) => `Charmed${y ? ', ' + y : ''}. I'm ${n}. I trust you'll be adequate.`, bday: 'It\'s my birthday. A small banquet will suffice.', quips: ['Do mind the fur.', 'One doesn\'t do mornings.', 'The good cushion, please.', 'A plain biscuit? How common.', 'I shall allow one photograph.'] });
Object.assign(LINES.drama, { away: h => `You left me for ${h} HOURS. I thought you'd moved away forever.`, walk: h => `${h} hours since my walk. My legs have forgotten how to work!`, low: (w, n) => `Only ${n} doses of ${w} left! Disaster looms!`, hello: (n, y) => `${y ? y + '! ' : ''}It's me, ${n}! This is the best day of my life!`, bday: 'IT\'S MY BIRTHDAY. Everyone stay calm. Actually, don\'t.', quips: ['I have never been touched before in my life.', 'Is it dinner? It feels like dinner.', 'The postman. Again. Unbelievable.', 'I simply adore you. That\'s all.', 'I heard a crisp packet three rooms away.'] });
Object.assign(LINES.sweet, { away: h => `You were gone ${h} hours. I missed you the whole time.`, walk: h => `It's been ${h} hours since my walk. Maybe a little one soon?`, low: (w, n) => `${w}: only ${n} doses left. Can we get more?`, hello: (n, y) => `Hi${y ? ' ' + y : ''}! I'm ${n}. I'm so happy you're here.`, bday: 'It\'s my birthday! Thank you for every single day.', quips: ['Hello. I love you. That\'s it.', 'Can I sit with you?', 'You\'re my favourite person.', 'I like it when you talk to me.', 'Thank you for my bed.'] });
Object.assign(LINES.goof, { away: h => `You were gone ${h} hours! I found a sock. Don't ask where.`, walk: h => `${h} hours since a walk. I've started chasing my own tail.`, low: (w, n) => `${w}: ${n} doses left. Are they treats? No? OK.`, hello: (n, y) => `${y ? y + '! ' : ''}It's me, ${n}! Do you have snacks? Hi!`, bday: 'MY BIRTHDAY! Is there cake? Can I have the cake?', quips: ['Boop me again.', 'I forgot what I came in here for.', 'Is that a squirrel? It\'s a leaf. Still.', 'I would do anything for a biscuit.', 'Wheeee.'] });
Object.assign(LINES.dark, { away: h => `You were gone ${h} hours. I\'ve given your side of the bed away.`, walk: h => `${h} hours since my last walk. I\'ve started writing my memoirs.`, low: (w, n) => `${w}: ${n} doses left. Plan ahead. I can\'t drive to the pharmacy.`, hello: (n, y) => `${y ? y + '. ' : ''}I\'m ${n}. I\'ll be judging you quietly from now on.`, bday: 'It\'s my birthday. Another year closer to being a grumpy old dog. Cake, please.', quips: ['I\'m not ignoring you. I\'m choosing not to respond.', 'Every nap could be my last nap. So, another nap.', 'I\'ve seen things. Mostly the inside of the fridge.', 'It\'s always almost dinner. That\'s the tragedy.', 'I love you. Don\'t make it weird.'] });
Object.assign(LINES.chill, { away: h => `You were gone ${h} hours. I napped through most of it.`, walk: h => `${h} hours since a walk. Whenever you're ready.`, low: (w, n) => `${w}: ${n} doses left. Worth picking more up.`, hello: (n, y) => `Hey${y ? ' ' + y : ''}. I'm ${n}. This seems nice.`, bday: 'It\'s my birthday. A nap and a treat would be perfect.', quips: ['All good here.', 'Mm. Comfy.', 'No complaints.', 'Five more minutes.', 'Nice.'] });
const lastSeen = +store.get('seen', 0); const awayH = lastSeen ? (Date.now() - lastSeen) / 3.6e6 : 0;
store.set('seen', Date.now()); setInterval(() => store.set('seen', Date.now()), 60000);
const isBirthday = d => { if (!d.birthday) return false; const b = new Date(d.birthday), n = new Date(); return b.getDate() === n.getDate() && b.getMonth() === n.getMonth(); };
function ageText(d) {
  if (!d.birthday) return ''; const b = new Date(d.birthday), n = new Date();
  let m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth(); if (n.getDate() < b.getDate()) m--;
  if (m < 0) return ''; if (m < 24) return `${m} month${m === 1 ? '' : 's'} old`; return `${Math.floor(m / 12)} years old`;
}

/* ---------- photos ---------- */
function dogPhoto(d) { return d && d.photo ? (S.sessionImg['photo-' + d.id] || safeImg(d.photo.img)) : ''; }
function avatarHTML(d) {
  const p = dogPhoto(d);
  return p ? `<img src="${esc(p)}" alt="">` : `<svg viewBox="8 -34 244 268" aria-hidden="true">${Breeds.dogSVG(Breeds.artFor(d.breeds), palOf(d)).replace('id="dogArt"', '')}</svg>`;
}
const chipSvg = $('dogChip').firstElementChild.outerHTML;
function paintTab() {
  const d = activeDog(), av = $('tabMeAv'); if (!av) return;
  const p = d && dogPhoto(d), key = d ? `${d.id}|${p ? p.slice(-40) : ''}|${(d.breeds || []).join()}|${d.colour || ''}` : '';
  $('tabMeL').textContent = d ? (d.name.length > 9 ? d.name.slice(0, 8) + '…' : d.name) : 'Your dog';
  $('tabMe').setAttribute('aria-label', d ? `${d.name}'s page` : 'Your dog');
  $('tabMe').querySelector('.tabdef').style.display = d ? 'none' : '';
  av.hidden = !d; if (d && av.dataset.k !== key) { av.dataset.k = key; av.innerHTML = p ? `<img src="${esc(p)}" alt="">` : buddySVG(d); }
}
function paintChip() { setTimeout(paintTab, 0);
  const d = activeDog(), p = dogPhoto(d), el = $('dogChip').firstElementChild;
  const html = p ? `<img class="chipface" src="${esc(p)}" alt="">` : chipSvg;
  if (el.outerHTML !== html) el.outerHTML = html;
}
function fileToCanvas(file, max, square) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      let sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight;
      if (square) { const s = Math.min(sw, sh); sx = (sw - s) / 2; sy = Math.max(0, (sh - s) * 0.35); sw = sh = s; }
      const k = Math.min(1, max / Math.max(sw, sh)), c = document.createElement('canvas');
      c.width = Math.round(sw * k); c.height = Math.round(sh * k);
      c.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c);
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('That picture couldn\'t be opened.')); };
    im.src = url;
  });
}

/* ---------- share images: one premium, editorial look ---------- */
let brandIcon = null;
// A consistent 'house grade' for shared photos: auto-exposure, filmic contrast with lifted blacks,
// a little warmth and colour, a soft vignette and fine grain (which also hides soft video frames).
function gradePhoto(g, x, y, w, h) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  let img; try { img = g.getImageData(x, y, w, h); } catch { return; }
  const p = img.data, hist = new Uint32Array(256);
  for (let i = 0; i < p.length; i += 16) hist[(p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8]++;
  const tot = hist.reduce((s, v) => s + v, 0); let acc = 0, lo = 0, hi = 255;
  for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc <= tot * 0.01) lo = i; if (acc <= tot * 0.995) hi = i; }
  hi = Math.max(hi, lo + 60);
  let mid = 0; acc = 0; for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= tot / 2) { mid = i; break; } }
  const midN = Math.min(0.9, Math.max(0.1, (mid - lo) / (hi - lo))), gamma = Math.log(0.46) / Math.log(midN);
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    let t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    t = Math.pow(t, Math.min(1.6, Math.max(0.55, gamma)));          // auto exposure
    t = t + 0.16 * t * (1 - t) * (2 * t - 1) * -1 + 0.1 * (t - 0.5) * (1 - Math.abs(2 * t - 1)); // gentle S-curve
    t = 0.045 + t * 0.94;                                              // lifted, filmic blacks
    lut[v] = Math.round(t * 255);
  }
  const cx = w / 2, cy = h / 2, rr = cx * cx + cy * cy;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4; let r = lut[p[k]], gg = lut[p[k + 1]], b = lut[p[k + 2]];
    const l = 0.299 * r + 0.587 * gg + 0.114 * b;
    r = l + (r - l) * 1.1; gg = l + (gg - l) * 1.1; b = l + (b - l) * 1.1;           // a touch more colour
    r *= 1.035; b *= 0.955;                                                       // warm
    const dx = i - cx, dy = j - cy, vig = 1 - 0.22 * Math.pow((dx * dx + dy * dy) / rr, 1.4); // soft vignette
    const n = (Math.random() - 0.5) * 7;                                          // fine grain
    p[k] = r * vig + n; p[k + 1] = gg * vig + n; p[k + 2] = b * vig + n;
  }
  g.putImageData(img, x, y);
}
async function shareImage(blob, name, title) {
  if (inClaude) {
    const dl = await claudeUse('downloads').catch(() => null);
    if (dl) { try { await dl.save({ filename: name, data: blob }); return; } catch (e) { if (e && (e.code === 'declined' || e.code === 'rate_limited')) return; } }
    const url = URL.createObjectURL(blob); $('shareImg').src = url; $('shareDl').hidden = true; $('shareView').hidden = false; return;
  }
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: title || 'Pawlez-vous' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  const url = URL.createObjectURL(blob); $('shareImg').src = url; $('shareDl').hidden = false; $('shareDl').href = url; $('shareDl').download = name; $('shareView').hidden = false;
}
const slug = s => String(s || 'my-dog').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Translation card: her photo framed like a print on her coat colour, her words in the app's speech bubble.
function mixHex(h1, h2, t) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(h1), B = p(h2); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }
/* ---------- Share cards: her, the line, and very little else ---------- */
const VF = (w, px) => `${w >= 800 ? 400 : 300} ${px}px "Bricolage Grotesque", "Geist", system-ui, sans-serif`;
const TF = (w, px) => `${w >= 800 ? 400 : w >= 700 ? 500 : 400} ${px}px "Geist", -apple-system, system-ui, sans-serif`;
const UF = TF;
async function voiceFont() { try { await Promise.all([document.fonts.load('300 64px "Bricolage Grotesque"'), document.fonts.load('400 30px "Geist"'), document.fonts.load('300 64px "Geist"')]); } catch {} }
const NF = px => `300 ${px}px "Geist", system-ui, sans-serif`;
function cvGround(g, W, H) { const r = g.createRadialGradient(W / 2, H * .32, 0, W / 2, H * .32, H * .72); r.addColorStop(0, '#2b2f2d'); r.addColorStop(.5, '#171a18'); r.addColorStop(1, '#0b0d0b'); g.fillStyle = r; g.fillRect(0, 0, W, H); }
function cvShade(g, W, H, a = .45) { const s = g.createLinearGradient(0, H * a, 0, H); s.addColorStop(0, 'rgba(13,16,13,0)'); s.addColorStop(.45, 'rgba(13,16,13,.72)'); s.addColorStop(1, 'rgba(13,16,13,.96)'); g.fillStyle = s; g.fillRect(0, 0, W, H); const t = g.createLinearGradient(0, 0, 0, H * .2); t.addColorStop(0, 'rgba(10,14,16,.5)'); t.addColorStop(1, 'rgba(10,14,16,0)'); g.fillStyle = t; g.fillRect(0, 0, W, H * .2); }
function cvLine(g, P, tone, w) { const [a, b, gl] = LT[tone || 'amber'], xs = P.map(p => p[0]), ys = P.map(p => p[1]), gr = g.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)); gr.addColorStop(0, a); gr.addColorStop(1, b); g.save(); g.lineCap = g.lineJoin = 'round'; const go = () => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }; g.strokeStyle = gl; g.globalAlpha = .5; g.lineWidth = w * 2.200; g.shadowColor = gl; g.shadowBlur = w * 7; go(); go(); g.globalAlpha = 1; g.shadowBlur = 0; g.strokeStyle = gr; g.lineWidth = w; go(); g.restore(); }
function cvMark(g, x, y, s, col, w = 1.700) { g.save(); g.translate(x, y); g.scale(s / 24, s / 24); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(MARK)); g.restore(); }
function wordmark(g, x, y, light) { const dk = light === false; cvMark(g, x - 4, y - 32, 46, dk ? '#171a13' : '#fff', 1.700); g.textAlign = 'left'; g.font = TF(500, 30); g.fillStyle = dk ? '#171a13' : 'rgba(255,255,255,.92)'; g.fillText('Pawlez-vous', x + 56, y); const w = g.measureText('Pawlez-vous').width; g.font = TF(400, 30); g.fillStyle = dk ? 'rgba(23,26,19,.6)' : 'rgba(255,255,255,.6)'; g.fillText('by LaurCan', x + 56 + w + 14, y); }
function cvText(g, txt, x, y, W2, size, min, maxL, lh, font, col) { let s = size, ls; do { g.font = font(s); if ('letterSpacing' in g) g.letterSpacing = font === fV ? `${(-s * .022).toFixed(1)}px` : '0px'; ls = wrapLines(g, txt, W2, 12); if (ls.length <= maxL && ls.every(l => g.measureText(l).width <= W2 + 4)) break; s -= 4; } while (s > min); ls = ls.slice(0, maxL); if (ls.length > 1 && font === fV) { let lo = W2 * .5, hi = W2; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2, q = wrapLines(g, txt, m, 12); if (q.length <= ls.length && q.every(l => g.measureText(l).width <= m + 4)) hi = m; else lo = m; } ls = wrapLines(g, txt, hi, 12).slice(0, maxL); } return { s, ls, h: ls.length * s * lh, draw: yy => { g.font = font(s); if ('letterSpacing' in g) g.letterSpacing = font === fV ? `${(-s * .022).toFixed(1)}px` : '0px'; g.fillStyle = col || '#fff'; ls.forEach((l, i) => g.fillText(l, x, yy + s * .82 + i * s * lh)); if ('letterSpacing' in g) g.letterSpacing = '0px'; } }; }
const fV = s => VF(300, s), fU = s => TF(400, s);
// a picture filling the card, with her kept in frame and the line round her when it can be traced
async function cvPhoto(g, d, src, W, H, area, noLine) {
  const im = await loadImg(src); let o = TR.o && TR.src === src && !TR.sil ? TR.o : d && d.ol && !d.ol.no && !d.ol.hd && src === dogPhoto(d) ? d.ol : null;
  if (!o && !noLine) { try { const r = await withTimeout(olFromImage(src, 700), 15000, 'x'); o = r && r.o; } catch {} }
  const iw = im.naturalWidth, ih = im.naturalHeight, b = o ? [o.box[0] / o.w, o.box[1] / o.h, o.box[2] / o.w, o.box[3] / o.h] : [.25, .2, .75, .8], s = Math.max(W / iw, area / ih), pw = iw * s, ph = ih * s, l = Math.min(0, Math.max(W - pw, W / 2 - (b[0] + b[2]) / 2 * pw)), t = Math.min(0, Math.max(area - ph, H * .16 - b[1] * ph));
  g.fillStyle = '#0d100d'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.save(); g.beginPath(); g.rect(0, 0, W, Math.min(H, t + ph)); g.clip(); g.drawImage(im, l, t, pw, ph); g.restore(); try { gradePhoto(g, 0, 0, W, Math.min(H, Math.round(t + ph))); } catch {}
  const f = g.createLinearGradient(0, Math.min(H, t + ph) - 260, 0, Math.min(H, t + ph)); f.addColorStop(0, 'rgba(13,16,13,0)'); f.addColorStop(1, '#0d100d'); g.fillStyle = f; g.fillRect(0, Math.min(H, t + ph) - 260, W, 262);
  if (o) { const k = pw / o.w; cvLine(g, o.line.map(p => [p[0] * k + l, p[1] * k + t]), 'amber', 7); }
}
async function cvHer(g, d, W, top, bot, scene, tone) { let o = await olFor(d); if (!o) return; if (o.photoOnly) o = await olArt(d); const P = olPlace(o, W, top, bot, { w: o.sil ? .94 : .86 }), L = olCss(o, P), c = olGrade(o, scene || 'studio'), tmp = mkCanvas(W, bot + 40), q = tmp.getContext('2d'); q.imageSmoothingQuality = 'high'; if (!o.photoOnly) q.drawImage(c, P.l, P.t, o.w * P.s, o.h * P.s); q.globalCompositeOperation = 'destination-in'; const f = q.createLinearGradient(0, bot - 220, 0, bot + 20); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = f; q.fillRect(0, 0, W, bot + 40); cvLine(g, L, tone || 'amber', 7); g.drawImage(tmp, 0, 0); }
const blobOf = c => new Promise(r => c.toBlob(r, 'image/png'));
async function quoteCard(d, quote, label, src, tall) {
  await voiceFont(); const W = 1080, H = tall ? 1920 : 1350, c = mkCanvas(W, H), g = c.getContext('2d'), foot = tall ? 230 : 84;
  if (src) await cvPhoto(g, d, src, W, H, H * (tall ? .74 : .78)); else { cvGround(g, W, H); await cvHer(g, d, W, tall ? 330 : 150, H * .64); } cvShade(g, W, H, tall ? .42 : .38);
  const T = cvText(g, quote, 72, 0, W - 144, tall ? 116 : 104, 50, tall ? 6 : 5, 1.02, fV), y = H - foot - 96 - T.h; T.draw(y); g.font = TF(400, 32); g.fillStyle = 'rgba(255,255,255,.72)'; g.fillText([d.name, label].filter(Boolean).join(', '), 72, y - 34); wordmark(g, 72, H - foot); return blobOf(c);
}
// 9:16 for Stories: the card on its own soft ground, clear of the controls at the top and bottom
async function toStory(blob, d) {
  const im = await loadImg(URL.createObjectURL(blob)), W = 1080, H = 1920, c = mkCanvas(W, H), g = c.getContext('2d'); cvGround(g, W, H); const cw = 940, ch = cw * im.height / im.width, x = (W - cw) / 2, y = (H - ch) / 2 - 20;
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 70; g.shadowOffsetY = 26; roundRect(g, x, y, cw, ch, 48); g.fillStyle = '#000'; g.fill(); g.restore(); g.save(); roundRect(g, x, y, cw, ch, 48); g.clip(); g.drawImage(im, x, y, cw, ch); g.restore(); return blobOf(c);
}

// the lost-dog poster needs a plain, full-colour photo
const PF = (w, px) => `${w} ${px}px "Geist", system-ui, sans-serif`;
async function drawHero(g, d, x, y, w, h, src) {
  g.fillStyle = '#e9e7e1'; g.fillRect(x, y, w, h); if (src) { try { const im = await loadImg(src), s = Math.max(w / im.width, h / im.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, x + (w - im.width * s) / 2, y + (h - im.height * s) / 2, im.width * s, im.height * s); return true; } catch {} }
  const o = await olArt(d).catch(() => null); if (o) { const s = h * .94 / (o.box[3] - o.box[1]); g.drawImage(o.cut, x + w / 2 - (o.box[0] + o.box[2]) / 2 * s, y + h * .06 - o.box[1] * s, o.w * s, o.h * s); } return false;
}

// 9:16 Instagram Story version: the 4:5 card floats on a soft, blurred version of itself, clear of Instagram's top and bottom controls.

let sharePending = null;
function openShareChooser(o) { sharePending = o; sharePic = null; paintSharePics(o); $('shHint').hidden = true; openSheetById('shareSheet'); }
async function runShare(story) {
  const o = sharePending; if (!o) return; const d = activeDog();
  const b1 = $('shIg'), b2 = $('shOther'); b1.disabled = b2.disabled = true;
  try { let blob = story && o.story ? await o.story() : await o.make(); if (story && !o.story) blob = await toStory(blob, d); closeSheets(); await shareImage(blob, `${o.name}${story ? '-story' : ''}.png`, o.title); if (story) toast('In the share menu, choose Instagram, then Story.'); }
  catch { toast('Couldn\'t make the image just now. Try again.'); }
  finally { b1.disabled = b2.disabled = false; }
}
$('shIg').addEventListener('click', () => runShare(true));
$('shOther').addEventListener('click', () => runShare(false));

/* ---------- reminders, food ---------- */
function foodDays(c) {
  const f = c.food; if (!f || !(f.bagKg > 0) || !(f.gPerDay > 0) || !f.opened) return null;
  return Math.floor((f.bagKg * 1000 - f.gPerDay * (Date.now() - f.opened) / DAY) / f.gPerDay);
}
function sortedItems(c) { return c.items.map(it => ({ it, due: dueOf(it) })).sort((a, b) => a.due - b.due); }
const lowMeds = c => c.items.find(it => it.kind === 'meds' && it.left != null && it.left <= 5);
const sinceLastWalkH = c => { const w = c.log.filter(x => x.k === 'walk').sort((a, b) => b.t - a.t)[0]; return w ? (Date.now() - w.t) / 3.6e6 : null; };
// What the dog says at the top of Home, and what kind of message it is (shown as a small label).
function homeMsg(d) {
  const L = lines(d), c = careOf(d), now = Date.now(), items = sortedItems(c), hr = new Date().getHours(), P = pron(d);
  if (isBirthday(d)) return { t: L.bday, k: 'Birthday' };
  if (now - (d.created || 0) < 12 * 3600000 && !S.readings.length) return { t: L.hello(d.name, voiceOf(d).callsYou), k: 'Hello' };
  const o = items.find(x => day0(x.due) < day0(now)); if (o) return { t: L.over(o.it.label), k: 'Overdue' };
  const m = lowMeds(c); if (m) return { t: L.low(m.label, m.left), k: 'Medication' };
  const fd = foodDays(c); if (fd != null && fd <= 5) return { t: L.food(Math.max(0, fd)), k: 'Food' };
  const soon = items.find(x => day0(x.due) - day0(now) <= 2 * DAY); if (soon) return { t: L.due(soon.it.label, dueText(soon.due)), k: 'Reminder' };
  if (awayH >= 6 && awayH < 72 && !homeMsg.awaySaid) { homeMsg.awaySaid = true; homeMsg.away = L.away(Math.round(awayH)); }
  if (homeMsg.away) return { t: homeMsg.away, k: 'Missed you' };
  const wg = sinceLastWalkH(c); if (wg != null && wg >= 8 && wg < 48 && hr >= 9 && hr <= 21) return { t: L.walk(Math.round(wg)), k: 'Walk check' };
  const r = S.readings[0]; if (r && r.translation && now - r.t < 6 * 3600000) return { t: r.translation, k: `${cap(P.pos)} last thought · ${ago(r.t)}`, r };
  if (d.daily && d.daily.day === ymd(now) && d.daily.text) return { t: d.daily.text, k: 'Today\'s thought' };
  return { t: items.length ? L.ok : L.idle, k: items.length ? 'All good' : 'Hello' };
}
function homeLine(d) { return homeMsg(d).t; }
// Facts from the owner's log, given to the reading as context only.
function careContext(d) {
  const c = d && d.care; if (!c) return '';
  const now = Date.now(), log = (c.log || []).filter(x => now - x.t < 2 * DAY);
  const over = (c.items || []).filter(it => dueOf(it) < day0(now)).map(it => it.label);
  const ill = (c.health || []).filter(x => now - x.t < 3 * DAY).map(x => x.type);
  if (!log.length && !over.length && !ill.length) return '';
  const today = log.filter(x => x.t >= day0(now));
  const last = k => { const x = log.filter(e => e.k === k).sort((a, b) => b.t - a.t)[0]; return x ? `${Math.max(0, Math.round((now - x.t) / 360000) / 10)} h ago` : 'not logged'; };
  return `\n- Owner's care log (facts; context only, never evidence of a feeling; local time ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})${log.length ? `: walks today ${today.filter(e => e.k === 'walk').length} (last ${last('walk')}), meals logged today ${today.filter(e => e.k === 'meal').length} (owners often forget to log them, so never say or hint that she's hungry, unfed, or how long it is since a meal or a walk), play today ${today.filter(e => e.k === 'play').length}.` : '.'}${over.length ? ` Overdue care: ${over.join(', ')}.` : ''}${ill.length ? ` Owner logged in the last 3 days: ${ill.join(', ')} (consider discomfort carefully).` : ''}`;
}
const ago = t => { const m = Math.round((Date.now() - t) / 60000); if (m < 1) return 'just now'; if (m < 60) return `${m} min ago`; const h = Math.round(m / 60); if (h < 24) return `${h} h ago`; const dd = Math.round(h / 24); return dd === 1 ? 'yesterday' : `${dd} days ago`; };
function itemRow(x) {
  const k = Math.round((day0(x.due) - day0(Date.now())) / DAY), it = x.it;
  const extra = it.kind === 'meds' && it.left != null ? ` · ${it.left} left` : '';
  return `<li data-item="${esc(it.id)}"><i class="ic">${icon(it.kind)}</i><div><b>${esc(it.label)}</b><span class="due ${k < 0 ? 'over' : k <= 3 ? 'soon' : ''}">${esc(cap(dueText(x.due)))} · ${esc(everyText(it))}${esc(extra)}</span></div><button type="button" class="done" data-done="${esc(it.id)}" aria-label="Mark ${esc(it.label)} done">Done</button></li>`;
}

/* ---------- seasonal and weather notes ---------- */
function seasonNote(d) {
  const n = new Date(), m = n.getMonth() + 1, dd = n.getDate(), P = pron(d);
  if ((m === 12 && dd >= 12) || (m === 1 && dd <= 2)) return { k: 'xmas', title: `I know where the chocolate is. Please put it where I can't reach.`,
    body: `Keep these away from ${P.obj}: chocolate; Christmas pudding, cake, mince pies and anything with raisins, sultanas, currants or grapes; sugar-free sweets and some nut butters (xylitol); onions, garlic, stuffing and gravy; macadamia nuts. If ${P.subj} eats any, call your vet straight away.`,
    check: 1, src: [['RSPCA', 'https://www.rspca.org.uk/adviceandwelfare/seasonal/christmas/calm'], ['The Kennel Club', 'https://thekennelclub.org.uk/health-and-dog-care/health/health-and-care/a-z-of-health-and-care-issues/poisonous-food']] };
  if ((m === 10 && dd >= 24) || (m === 11 && dd <= 6) || (m === 12 && dd >= 30) || (m === 1 && dd === 1)) return { k: 'fireworks', title: `Fireworks season. If the bangs get to me, please don't leave me on my own.`,
    body: `Walk ${P.obj} before dark, close curtains, put the TV or music on and let ${P.obj} hide somewhere cosy. Trembling, panting, pacing or hiding mean ${P.subj}'s scared. If ${P.subj} panics, speak to your vet well before the big nights.`, src: [['Blackwell et al. 2013', REFS.blackwell2013 ? REFS.blackwell2013.l : 'https://doi.org/10.1016/j.jveb.2013.01.002']] };
  const wx = store.get('wx', null);
  if (wx && Date.now() - wx.at < 3 * 3600000) {
    const hot = isBrachy(d) ? 20 : 25, t = Math.round(Math.max(wx.now, wx.max));
    if (t >= hot) return { k: 'heat', title: isBrachy(d) ? `It's ${t}° today. Flat-faced dogs like me overheat fast. Early or late walks, please.` : `It's ${t}° today. Let's walk early or late and bring water.`,
      body: `${isBrachy(d) ? 'In UK vet records, French Bulldogs had about six times the heatstroke risk of Labradors, and Bulldogs about fourteen times. ' : ''}Most heatstroke in dogs follows exercise, not hot cars. Keep walks short, shaded and in the cool of the day; heavy panting, drooling, stumbling or vomiting mean stop, cool ${P.obj} down and call your vet.`,
      src: [['RVC VetCompass', 'https://www.rvc.ac.uk/Media/Default/VetCompass/BWG%20Heat%20related%20illness%20in%20dogs.pdf']] };
  }
  return null;
}
async function dailyLine(d) {
  if (!d || dailyLine.busy || (d.daily && d.daily.day === ymd(Date.now()))) return;
  if (!inClaude && !store.get('apiKey', '') && !(window.PAWLEZ_SERVER)) return;
  dailyLine.busy = true;
  try {
    const c = careOf(d), p = d.profile || {}, lw = sinceLastWalkH(c), season = seasonNote(d), rs = S.readings.slice(0, 5).map(r => r.state_label).filter(Boolean);
    const prompt = `You are ${d.name}, a ${breedLine(d)}, writing ONE line to your human for the top of their screen today. Voice: ${voiceBlock(d)}
Facts you may use (never invent others): it is ${new Date().toLocaleDateString([], { weekday: 'long' })} ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}${lw != null ? `; last walk ${Math.round(lw)} hours ago` : ''}${rs.length ? `; recent moods: ${rs.join(', ')}` : ''}${p.loves && p.loves.length ? `; loves: ${p.loves.slice(0, 4).join(', ')}` : ''}${p.unsettled_by && p.unsettled_by.length ? `; dislikes: ${p.unsettled_by.slice(0, 3).join(', ')}` : ''}${season ? `; season: ${season.k}` : ''}.
A dog's thought: concrete, specific, funny or sweet in that voice. Max 20 words. No emoji, no hashtags, no quotation marks, don't mention apps. Reply with the line only.`;
    const { text } = await ask(prompt, [], { tier: 'haiku', maxTokens: 80 });
    const line = String(text || '').trim().replace(/^["“']+|["”']+$/g, '').split('\n')[0];
    if (line && line.length < 180) { d.daily = { day: ymd(Date.now()), text: line }; Store.saveDog(d).catch(() => {}); if (curView === 'home') renderHome(); }
  } catch {} finally { dailyLine.busy = false; }
}

/* ---------- milestones replace points ---------- */
const MILESTONES = [
  ['r1', 'First thought shared', (d, c) => S.readings.length >= 1, 'My first words. Frame them.'],
  ['rate1', 'First time you checked my work', () => S.readings.some(r => r.feedback && r.feedback.rating), 'You told me when I got it wrong. Respect.'],
  ['walk1', 'First walk on the record', (d, c) => (c.totals.walk || 0) >= 1, 'First walk logged. Many more, please.'],
  ['boop100', 'A hundred boops', d => (d.pets || 0) >= 100, 'A hundred boops. My nose has filed a complaint.'],
  ['plan', 'First care plan', (d, c) => c.items.length >= 1, 'I have a care plan. I\'m basically royalty.'],
  ['done1', 'First care done on time', (d, c) => c.done.length >= 1, 'Done and dusted. Proud of us.'],
  ['weigh1', 'First weigh-in', (d, c) => c.weights.length >= 1, 'I\'ve been weighed. We will never speak of it.'],
  ['skill1', 'First trick learned', (d, c) => Object.values(c.train).some(t => t.done), 'I learned a whole thing. Treat, please.'],
  ['r10', '10 thoughts shared', () => S.readings.length >= 10, 'Ten conversations. We\'re basically best friends.'],
  ['profile', 'Personality unlocked', d => !!(d.profile && d.profile.portrait), 'You\'ve figured me out. Mostly. Don\'t get cocky.'],
  ['mood5', 'Five moods spotted', () => new Set(S.readings.map(r => r.state).filter(s => MOODS_C[s])).size >= 5, 'Five moods. I contain multitudes.'],
  ['walk25', '25 walks', (d, c) => (c.totals.walk || 0) >= 25, '25 walks. My paws have stories.'],
  ['week7', 'A full week together', (d, c) => { const t0 = day0(Date.now()); return [...Array(7)].every((_, i) => { const s = t0 - i * DAY; return S.readings.some(r => r.t >= s && r.t < s + DAY) || c.log.some(x => x.t >= s && x.t < s + DAY); }); }, 'Seven days straight. This is basically a relationship now.'],
  ['skill3', 'Three tricks learned', (d, c) => Object.values(c.train).filter(t => t.done).length >= 3, 'Three tricks. I\'m basically a genius.'],
  ['r50', '50 thoughts shared', () => S.readings.length >= 50, 'Fifty readings. You know me better than the postman, and he knows where I live.'],
  ['walk100', '100 walks', (d, c) => (c.totals.walk || 0) >= 100, '100 walks. Legs tired, spirit unbroken. Sausage, please.'],
  ['bday', 'Birthday celebrated', d => isBirthday(d), 'Another year of being excellent.']
];
function checkMilestones(d, delay, quiet) {
  if (!d) return; const c = careOf(d); d.ms = d.ms || {}; const fresh = [];
  for (const [id, title, test, line] of MILESTONES) if (!d.ms[id]) { let ok = false; try { ok = !!test(d, c); } catch {} if (ok) { d.ms[id] = Date.now(); fresh.push([title, line]); } }
  if (!fresh.length) return;
  Store.saveDog(d).catch(() => {});
  if (!quiet) fresh.forEach(([title], i) => reward(`Milestone: ${title}`, (delay || 0) + i * 3000));
}
function renderMilestones() {
  const d = activeDog(); if (!d) return; d.ms = d.ms || {};
  const got = MILESTONES.filter(m => d.ms[m[0]]).sort((a, b) => d.ms[b[0]] - d.ms[a[0]]), next = MILESTONES.filter(m => !d.ms[m[0]]).slice(0, 3);
  $('stWeek').textContent = got.length;
  $('msCount').textContent = `${got.length} of ${MILESTONES.length}`;
  $('msGrid').innerHTML = got.map(m => `<li class="got"><i>${icon('star')}</i><div><b>${esc(m[1])}</b><p>“${esc(m[3])}”</p><span>${fmtDate(d.ms[m[0]], true)}</span></div></li>`).join('') +
    next.map((m, i) => `<li><i>${icon('star')}</i><div><b>${esc(m[1])}</b><p class="muted">${i === 0 ? 'Not yet. No pressure. Some pressure.' : 'Not yet'}</p></div></li>`).join('');
}

/* ---------- Home ---------- */
function renderHome() {
  const d = activeDog(); paintChip(); paintHead(); $('hHero').classList.toggle('nodog', !d);
  if (!d) { for (const id of ['hLog', 'hIns', 'hUp', 'hProg', 'hSetup', 'hShort', 'hPack', 'hFuel']) $(id).hidden = true; } else $('hShort').hidden = false;
  for (const id of ['qlog', 'hLast', 'hWeek', 'chal', 'hAlert', 'hToday']) $(id).hidden = !d;
  if (!d) {
    const s = $('hSay'); s.textContent = s.dataset.full = 'Speak dog?'; fitHead(s, 56, 40); $('hSub').textContent = 'Film your dog for a few seconds and find out what they’re really thinking. Then I’ll look after everything else.'; $('hGo').hidden = true; $('hPlus').hidden = true; $('hStart').hidden = false;
    $('hScene').dataset.s = 'dusk'; $('hScene').style.backgroundImage = 'url("scenes/dusk.jpg")'; paintWelcome(); return;
  }
  $('hStart').hidden = true; $('hGo').hidden = false; $('hPlus').hidden = false; $('hName').textContent = d.name;
  const c = careOf(d), pal = palOf(d), L = lines(d); renderToday30(d);
  const today = c.log.filter(x => x.t >= day0(Date.now()));
  renderTodayLog(d, today); renderInsights(d); renderAgenda(d); renderSetup(d); renderPackHome(d); renderFuel(d); renderLesson(); renderWrapNote(d); composeHome(); requestAnimationFrame(fxApply); maybeTour(); clearTimeout(B.progT); B.progT = setTimeout(() => checkProgress(d), 1200);
  $('qlog').innerHTML = QLOG.map(([k, l]) => { const n = today.filter(x => x.k === k).length; return `<button type="button" data-log="${k}" class="${n ? 'on' : ''}"><i>${icon(k)}${n ? `<em>${n}</em>` : ''}</i><span>${l}</span></button>`; }).join('');
  // one alert at a time, most useful first
  const al = seasonNote(d), m = lowMeds(c), fd = foodDays(c);
  let ah = '';
  if (m) ah = `<b>${esc(L.low(m.label, m.left))}</b><p>Order more before the last ${m.left} run out.</p><button class="pill" data-item="${esc(m.id)}">Update doses</button>`;
  else if (fd != null && fd <= 5) ah = `<b>${esc(L.food(Math.max(0, fd)))}</b>${c.food && httpsOnly(c.food.link) ? `<a class="pill" href="${esc(httpsOnly(c.food.link))}" target="_blank" rel="noopener">Reorder</a>` : '<button class="pill" data-go="care" data-pane="food">Food details</button>'}`;
  else if (al) ah = `<b>${esc(al.title)}</b><p>${esc(al.body)}</p>${al.check ? '<button class="pill" data-foodcheck="human">Check a food</button>' : ''}<p class="src">${al.src.map(([n, u]) => `<a href="${esc(u)}">${esc(n)}</a>`).join(' · ')}</p>`;
  $('hAlert').hidden = !ah; $('hAlert').className = 'card alertc ' + (al && !m && !(fd != null && fd <= 5) ? al.k : 'stock'); $('hAlert').innerHTML = ah;
  // next up
  const items = sortedItems(c);
  $('hNextList').innerHTML = items.slice(0, 3).map(itemRow).join('') || `<li class="none"><div><b>No reminders yet</b><span class="due">Flea, worming, vaccines, grooming. Set them once, never remember anything again.</span></div><button type="button" class="done" data-go="care">Set up</button></li>`;
  // last thought
  const r = S.readings[0];
  $('hLast').hidden = !r || !r.translation;
  if (r && r.translation) {
    const im = S.sessionImg[r.id] || safeImg(r.img);
    $('hLast').innerHTML = `${im ? `<img src="${esc(im)}" alt="">` : `<div class="ph">${avatarHTML(d)}</div>`}<div><span class="small muted">My last thought · ${esc(ago(r.t))}</span><p class="vq">“${esc(r.translation)}”</p><span class="small muted">${esc(r.state_label || '')}</span></div>`;
  }
  // the week
  const t0 = day0(Date.now()); let days = 0;
  const mins = Array.from({ length: 7 }, (_, i) => { const s = t0 - (6 - i) * DAY; return c.log.filter(x => x.k === 'walk' && x.t >= s && x.t < s + DAY).reduce((a, x) => a + (x.dur || 20), 0); }), mMax = Math.max(30, ...mins), mTot = mins.reduce((a, b) => a + b, 0);
  $('hWeekBig').innerHTML = `<b>${mTot}</b><span>minutes walked in the last 7 days</span>`;
  $('hWeek7').innerHTML = Array.from({ length: 7 }, (_, i) => {
    const s = t0 - (6 - i) * DAY, e = s + DAY;
    const rs = S.readings.filter(x => x.t >= s && x.t < e), walks = c.log.filter(x => x.k === 'walk' && x.t >= s && x.t < e).length;
    if (rs.length || walks) days++;
    const v = rs.length ? rs.reduce((t, x) => t + (+x.valence || 0), 0) / rs.length : null;
    const cls = rs.length ? (v < -0.15 ? 'low' : v < 0.25 ? 'calm' : 'good') : '';
    return `<div class="${i === 6 ? 'today' : ''}" title="${new Date(s).toLocaleDateString([], { weekday: 'long' })}${walks ? `: ${walks} walk${walks === 1 ? '' : 's'}, ${mins[i]} min` : ''}"><em style="--h:${Math.round(mins[i] / mMax * 100)}%"><small>${mins[i] || ''}</small></em><i class="m ${cls}"></i><span>${new Date(s).toLocaleDateString([], { weekday: 'narrow' })}</span></div>`;
  }).join('');
  const wk = weekStats(d);
  $('hWeekT').textContent = `${d.name}'s week`;
  $('hRecapStats').innerHTML = [[wk.walks, wk.walks === 1 ? 'walk' : 'walks'], [wk.thoughts, wk.thoughts === 1 ? 'thought' : 'thoughts'], [wk.top, 'top mood']].filter(([v]) => v).map(([v, l]) => `<div><b>${esc(String(v))}</b><span>${l}</span></div>`).join('');
  $('hRecapShare').hidden = !(wk.thoughts || wk.walks);
  renderForecast(); composeHome();
}
function weekStats(d) {
  const c = careOf(d), s = day0(Date.now()) - 6 * DAY;
  const rs = S.readings.filter(r => r.t >= s), tally = {};
  for (const r of rs) if (r.state_label) tally[r.state_label] = (tally[r.state_label] || 0) + 1;
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
  return { thoughts: rs.length, walks: c.log.filter(x => x.k === 'walk' && x.t >= s).length, top: top ? top[0] : '', best: rs.slice().sort((a, b) => (b.valence || 0) - (a.valence || 0))[0], ms: Object.values(d.ms || {}).filter(t => t >= s).length };
}
const recapPhoto = (d, best) => (best && (S.sessionImg[best.id] || safeImg(best.img))) || dogPhoto(d);
async function statCard(d, kick, title, stats, quote, src, tall) {
  if (stats.length === 4 || stats.length === 5) stats = stats.slice(0, 3);
  await voiceFont(); const W = 1080, H = tall ? 1920 : 1350, c = mkCanvas(W, H), g = c.getContext('2d'), foot = tall ? 250 : 84, soft = 'rgba(255,255,255,.7)';
  if (src) await cvPhoto(g, d, src, W, H, H * .66); else { cvGround(g, W, H); await cvHer(g, d, W, tall ? 300 : 130, H * .52); } cvShade(g, W, H, .22);
  const rows = Math.ceil(stats.length / 3), Q = quote ? cvText(g, quote, 72, 0, W - 144, 46, 34, 3, 1.18, fV, 'rgba(255,255,255,.8)') : null, T = cvText(g, title, 72, 0, W - 144, tall ? 124 : 108, 56, 2, 1, fV); let y = H - foot - 92; if (Q) { y -= Q.h; Q.draw(y); y -= 40; }
  y -= rows * 150; const cw = (W - 144) / 3; stats.forEach(([v, l], i) => { const X = 72 + (i % 3) * cw, Y = y + Math.floor(i / 3) * 150; g.font = NF(84); g.fillStyle = '#fff'; g.fillText(String(v), X, Y + 72); g.font = TF(400, 28); g.fillStyle = soft; g.fillText(l, X, Y + 114); }); y -= 30 + T.h; T.draw(y); g.font = TF(400, 32); g.fillStyle = '#ffd9a3'; g.fillText(kick, 72, y - 34); wordmark(g, 72, H - foot); return blobOf(c);
}
async function recapCard(d) {
  const wk = weekStats(d), L = lines(d), best = wk.best, src = sharePic === 'art' ? '' : sharePic || recapPhoto(d, best);
  return statCard(d, `${fmtDate(Date.now() - 6 * DAY)} to ${fmtDate(Date.now())}`, `${d.name}’s week`, [[wk.walks, wk.walks === 1 ? 'walk' : 'walks'], [wk.thoughts, wk.thoughts === 1 ? 'thought' : 'thoughts'], [wk.ms, wk.ms === 1 ? 'milestone' : 'milestones']].filter(x => +x[0]), best && best.translation ? best.translation : L.ok, src);
}
$('hRecapShare').addEventListener('click', () => { const d = activeDog(); openShareChooser({ make: () => recapCard(d), name: `${slug(d.name)}-week`, title: `${d.name}'s week`, def: recapPhoto(d, weekStats(d).best) }); });
$('qlog').addEventListener('click', e => {
  const b = e.target.closest('[data-log]'); const d = activeDog(); if (!b || !d) return;
  if (qlLong) { qlLong = false; return; }
  if (e.target.closest('em')) return openDayLog(b.dataset.log);
  const c = careOf(d), entry = { id: uidGen(), t: Date.now(), k: b.dataset.log }; if (entry.k === 'walk') snapWx(entry);
  c.log.push(entry); c.totals[entry.k] = (c.totals[entry.k] || 0) + 1; saveCare(d); homeMsg.away = ''; renderHome(); renderToday(); buddyReact(entry.k); if (entry.k === 'walk') walkFind(d); afterLog(d, entry);
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  toast(lines(d).log[entry.k], () => openLog(entry.id), entry.k === 'walk' || entry.k === 'potty' || entry.k === 'meal' ? 'Add details' : 'Edit');
  checkMilestones(d, 1500);
});
$('hKind').addEventListener('click', () => { const r = S.readings.find(x => x.id === $('hKind').dataset.r); if (r) openReading(r); });
$('hLast').addEventListener('click', () => { if (S.readings[0]) openReading(S.readings[0]); });
$('hStart').addEventListener('click', () => openEditor(null));
// long-press her photo for a random thought
async function paintWelcome() { const o = await olArt(null).catch(() => null); if (!o || activeDog()) return; const st = $('hHero'), B2 = stageBox(st), txt = st.querySelector('.tdtext').getBoundingClientRect(), sb = st.getBoundingClientRect(), bot = Math.max(260, txt.top - sb.top + 14), P = olPlace(o, B2.W, 130, bot); P.l += B2.ox; const L = olCss(o, P); $('hPh').hidden = true; $('hTrace').hidden = true; $('hCut').hidden = false; olPaint($('hCut'), o, P, 'dusk'); $('hLine').innerHTML = litLine(L, { tone: 'warm', w: 3, glow: .9 }); $('hDots').innerHTML = ''; st.classList.add('draw'); }
let pokeT = null;
$('hHero').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; pokeT = setTimeout(() => { pokeT = null; const d = activeDog(); if (!d) return; const q = lines(d).quips; const line = q[Math.floor(Math.random() * q.length)]; typeInto($('hSay'), line); fitHead($('hSay')); haptic(12); }, 550); });
$('hSay').addEventListener('click', () => { if (!activeDog()) return; unlockSpeech(); speak($('hSay').dataset.full || $('hSay').textContent); });
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('hHero').addEventListener(ev, () => { clearTimeout(pokeT); });

/* ---------- Journal: everything that happened ---------- */
let jFilter = 'all', jShown = 40;
function journalEntries(d) {
  const c = careOf(d), out = [];
  const trDay = {}; for (const r of S.readings) { const k = day0(r.t); (trDay[k] = trDay[k] || { t: 0, n: 0 }); trDay[k].n++; trDay[k].t = Math.max(trDay[k].t, r.t); }
  for (const v of Object.values(trDay)) out.push({ t: v.t, k: 'trans', ic: 'chat', text: `${v.n} translation${v.n === 1 ? '' : 's'}`, sub: 'Open in Translate', go: 'now' });
  const byDay = {};
  for (const x of c.log) { const k = day0(x.t); (byDay[k] = byDay[k] || { t: 0, n: {} }); byDay[k].t = Math.max(byDay[k].t, x.t); byDay[k].n[x.k] = (byDay[k].n[x.k] || 0) + 1; }
  const LBL = { walk: ['walk', 'walks'], meal: ['meal', 'meals'], play: ['play', 'plays'], potty: ['potty', 'potties'], groom: ['brush', 'brushes'] };
  for (const x of c.log) { const flag = x.k === 'potty' && (x.blood || ['runny', 'watery'].includes(x.stool)); out.push({ t: x.t, k: x.k === 'walk' ? 'walk' : flag ? 'health' : 'care', ic: x.k, text: LOGNAME[x.k] + (x.k === 'potty' && x.poo ? ': poo' : ''), sub: logSummary(x) || 'Routine', logid: uidOf(x), route: x.route }); }
  for (const x of c.done) { const it = c.items.find(i => i.id === x.id); out.push({ t: x.t, k: 'care', ic: it ? it.kind : 'custom', text: `${it ? it.label : 'Care'} done`, sub: 'Care' }); }
  for (const x of c.trainLog) { const s = SKILLS.find(k => k[0] === x.id); out.push({ t: x.t, k: 'care', ic: 'train', text: x.learned ? `${s ? s[1] : 'Trick'}: learned` : `Practised ${s ? s[1].toLowerCase() : 'training'}${x.reps && x.ok != null ? ` · ${Math.round(x.ok / x.reps * 100)}% right` : ''}`, sub: 'Training' }); }
  for (const x of c.weights) out.push({ t: x.t, k: 'health', ic: 'scale', text: `Weighed ${x.kg} kg`, sub: 'Weight' });
  for (const x of c.health) out.push({ t: x.t, k: 'health', ic: 'health', text: x.type, sub: x.note || 'Health note', img: x.img });
  for (const x of c.docs) out.push({ t: x.t, k: 'health', ic: 'doc', text: x.title, sub: 'Document', doc: x.id });
  for (const x of c.spend) out.push({ t: x.t, k: 'care', ic: 'money', text: `${money(x.amt, 2)} · ${x.cat}`, sub: x.note || 'Spending' });
  for (const x of (c.checks || [])) out.push({ t: x.t, k: x.mode === 'dog' ? 'care' : 'health', ic: 'meal', text: `Checked ${x.name}`, sub: x.mode === 'dog' ? ({ good: 'Good food', okay: 'Okay food', poor: 'Not a great food' }[x.verdict] || 'Dog food') : ({ no: 'Not safe for her', careful: 'Tiny taste at most', ok: 'Nothing toxic found' }[x.verdict] || 'Human food').replace('her', pron(d).obj) });
  for (const [id, t] of Object.entries(d.ms || {})) { const m = MILESTONES.find(x => x[0] === id); if (m) out.push({ t, k: 'milestone', ic: 'star', text: m[1], sub: `“${m[3]}”` }); }
  return out.sort((a, b) => b.t - a.t);
}
function renderJournal() {
  const d = activeDog(); if (!d) return;
  const all = journalEntries(d), want = { all: null, walk: ['walk'], care: ['care'], health: ['health'], milestone: ['milestone'] }[jFilter];
  const list = want ? all.filter(e => want.includes(e.k)) : all;
  $('jSub').textContent = `${d.name}'s days: walks, meals, care, health and milestones.`; renderNormal(d); renderWrapJ(d);
  for (const b of $('jFilter').children) b.setAttribute('aria-pressed', String(b.dataset.f === jFilter));
  let html = '', lastDay = null; const t0 = day0(Date.now()), cl = careOf(d).log;
  // each day is one group, headed by what the day added up to
  const daySum = dd => { const xs = cl.filter(x => x.t >= dd && x.t < dd + DAY), w = xs.filter(x => x.k === 'walk'), m = w.reduce((a, x) => a + (x.dur || 20), 0), f = xs.filter(x => x.k === 'meal').length;
    const en = energyDay(d, dd); return [w.length ? `${w.length} walk${w.length === 1 ? '' : 's'}${m ? `, ${m} min` : ''}` : '', f ? `${f} meal${f === 1 ? '' : 's'}` : '', en.kcal ? `${en.kcal} kcal` : ''].filter(Boolean).join(' · '); };
  for (const e of list.slice(0, jShown)) {
    const dd = day0(e.t);
    if (dd !== lastDay) { if (lastDay !== null) html += '</section>'; lastDay = dd; html += `<h4 class="jday"><span>${dd === t0 ? 'Today' : dd === t0 - DAY ? 'Yesterday' : new Date(dd).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</span><small>${esc(daySum(dd))}</small></h4><section class="jgroup">`; }
    const dt = new Date(e.t), time = dt.getHours() === 12 && dt.getMinutes() === 0 && dt.getSeconds() === 0 ? '' : dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (e.k === 'thought') {
      const r = e.r, im = S.sessionImg[r.id] || safeImg(r.img);
      html += `<button class="jthought" data-r="${esc(r.id)}">${im ? `<img src="${esc(im)}" alt="">` : ''}<div><p class="vq">“${esc(r.translation || '')}”</p><span>${esc(r.state_label || '')} · ${time}${r.feedback && r.feedback.rating ? ` · you said ${esc(RATE_TXT[r.feedback.rating])}` : ''}</span></div></button>`;
    } else html += `<div class="jrow j-${e.k} ic-${e.ic}"${e.doc ? ` data-doc="${esc(e.doc)}"` : ''}${e.go ? ` data-go="${e.go}"` : ''}${e.logid ? ` data-logid="${esc(e.logid)}"` : ''}><i>${icon(e.ic)}</i><div><b>${esc(e.text)}</b><span>${esc(e.sub)}${time ? ` · ${time}` : ''}</span></div>${e.img ? `<img src="${esc(safeImg(e.img))}" alt="">` : e.route ? routeSVG(e.route, 64, 44) : ''}${e.logid ? `<button type="button" class="hlx" data-logdel="${esc(e.logid)}" aria-label="Remove">×</button>` : ''}</div>`;
  }
  if (lastDay !== null) html += '</section>';
  $('jList').innerHTML = html || `<div class="jempty"><b>A blank page</b><p class="muted">Either nothing's happened, or nobody wrote it down. Log a walk, tick off some care or film ${esc(d.name)}.</p></div>`;
  $('jMore').hidden = list.length <= jShown;
}
$('jFilter').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; jFilter = b.dataset.f; jShown = 40; renderJournal(); });
$('jMore').addEventListener('click', () => { jShown += 40; renderJournal(); });
$('jList').addEventListener('click', e => {
  const t = e.target.closest('[data-r]'); if (t) { const r = S.readings.find(x => x.id === t.dataset.r); if (r) openReading(r); return; }
  const dc = e.target.closest('[data-doc]'); if (dc) openDoc(dc.dataset.doc);
});
let backTo = 'home', trShown = 20;
function renderTrList() {
  const d = activeDog(); const n = S.readings.length;
  $('trSub').textContent = !d ? 'Add your dog, then film them for a few seconds.' : n ? `Film ${d.name} for a few seconds and I'll tell you what ${pron(d).subj}'s thinking.` : `Film ${d.name} for about five seconds, with sound, and I'll tell you what ${pron(d).subj}'s thinking.`;
  $('trCount').textContent = n; $('trList').closest('.card').hidden = !n;
  $('trList').innerHTML = S.readings.slice(0, trShown).map(r => { const im = S.sessionImg[r.id] || safeImg(r.img); return `<button class="tritem${currentRec && currentRec.id === r.id ? ' cur' : ''}" data-tr="${esc(r.id)}">${im ? `<img src="${esc(im)}" alt="">` : `<div class="ph">${d ? avatarHTML(d) : ''}</div>`}<div><p>“${esc(r.translation || '')}”</p><span>${esc(r.state_label || '')} · ${esc(new Date(r.t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}${r.feedback && r.feedback.rating ? ` · you said ${esc(RATE_TXT[r.feedback.rating])}` : ''}</span></div></button>`; }).join('');
  $('trMore').hidden = n <= trShown;
}
$('trList').addEventListener('click', e => { const b = e.target.closest('[data-tr]'); if (!b) return; const r = S.readings.find(x => x.id === b.dataset.tr); if (r) { showLatest(r); renderTrList(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
$('trMore').addEventListener('click', () => { trShown += 20; renderTrList(); });
function openReading(r) { showLatest(r); showTab('read'); renderTrList(); }
$('rdBack').addEventListener('click', () => showTab(backTo || 'home')); $('rdOut').addEventListener('click', () => showTab(busy ? backTo || 'home' : 'now'));

/* ---------- Care ---------- */
let cPane = 'plan';
const PANE_T = { plan: 'Reminders', needs: 'Food and needs', health: 'Log and records', contacts: 'Vet and sharing', spend: 'Insurance and costs' };

document.addEventListener('click', e => { const g = e.target.closest('[data-pane]'); if (g) setTimeout(() => setPane(g.dataset.pane), 0); });
function markDone(id) {
  const d = activeDog(); const c = careOf(d); const it = c.items.find(x => x.id === id); if (!it) return;
  const prev = it.last, prevLeft = it.left, late = Date.now() > dueOf(it) + graceOf(it); it.last = Date.now(); if (it.left != null && it.left > 0) it.left--; c.done.push(late ? { t: it.last, id, late: 1 } : { t: it.last, id });
  saveCare(d); renderHome(); renderCare(); if (curView === 'journal') renderJournal(); sfx('tick');
  toast(lines(d).done(it.label), () => { it.last = prev; it.left = prevLeft; c.done.pop(); saveCare(d); renderHome(); renderCare(); }, 'Undo');
  checkMilestones(d, 1500);
}
document.addEventListener('click', e => {
  const dn = e.target.closest('[data-done]'); if (dn) { e.stopPropagation(); markDone(dn.dataset.done); return; }
  const row = e.target.closest('[data-item]'); if (row) openCareItem(row.dataset.item);
});
function renderCare() {
  try { renderProgs(); const d0 = activeDog(); if (d0 && $('askEntryT')) $('askEntryT').textContent = `Ask about ${d0.name}`; } catch {}
  const d = activeDog(); if (!d) return;
  const c = careOf(d), L = lines(d), P = pron(d);
  renderBrowse(d); renderNormal(d);
  // plan
  const items = sortedItems(c);
  $('cList').innerHTML = items.map(itemRow).join('') || `<li class="none"><div><b>Start ${esc(d.name)}'s care plan</b><span class="due">Tap a common one below, or scan a vaccination card and I'll fill it in.</span></div></li>`;
  const have = new Set(c.items.map(x => x.kind));
  $('cSuggest').innerHTML = ['flea', 'worm', 'vacc', 'check', 'meds', 'nails', 'teeth', 'groom'].filter(k => !have.has(k) || k === 'meds').map(k => `<button type="button" data-preset="${k}">${icon(k)}${esc(KIND_NAMES[k])}</button>`).join('');
  const CT = [['vet', 'Vet'], ['emerg', 'Out-of-hours vet'], ['groomer', 'Groomer'], ['sitter', 'Walker or sitter'], ['boarding', 'Kennels or boarding']];
  const ct = CT.filter(([k]) => c.contacts[k] && (c.contacts[k].n || c.contacts[k].p));
  $('cContacts').innerHTML = ct.map(([k, l]) => { const x = c.contacts[k]; const tel = (x.p || '').replace(/[^\d+]/g, ''); return `<li><i class="ic">${icon(k === 'vet' || k === 'emerg' ? 'check' : 'phone')}</i><div><b>${esc(x.n || l)}</b><span class="due">${esc(l)}${x.p ? ` · ${esc(x.p)}` : ''}</span></div>${tel ? `<a class="done" href="tel:${esc(tel)}">Call</a>` : ''}</li>`; }).join('') || `<li class="none"><div><b>No contacts yet</b><span class="due">Vet, out-of-hours vet, groomer, sitter. Future you, panicking at 2am, says thanks.</span></div></li>`;
  // health
  const hl = c.health.slice().sort((a, b) => b.t - a.t);
  $('cHealth').innerHTML = hl.slice(0, 5).map(x => `<li><i class="ic">${icon('health')}</i><div><b>${esc(x.type)}</b><span class="due">${esc(fmtDate(x.t))}${x.note ? ` · ${esc(x.note)}` : ''}</span></div></li>`).join('') || `<li class="none"><div><b>Nothing logged</b><span class="due">Sick, limping, itchy or off food? Unglamorous, but it all goes in the vet summary and your vet will love you for it.</span></div></li>`;
  $('cTrend').textContent = trendNote(d);
  const ws = c.weights.slice().sort((a, b) => a.t - b.t), lw = ws[ws.length - 1];
  $('cWeightV').textContent = lw ? `${lw.kg} kg` : 'Add';
  $('cWeightS').textContent = lw ? (ws.length > 1 ? `${lw.kg - ws[ws.length - 2].kg >= 0 ? '+' : ''}${(lw.kg - ws[ws.length - 2].kg).toFixed(1)} kg since ${fmtDate(ws[ws.length - 2].t)}` : `Logged ${fmtDate(lw.t)}`) : 'Weigh monthly to spot changes early';
  $('cSpark').innerHTML = sparkPath(ws.map(w => w.kg));
  $('cDocsN').textContent = c.docs.length ? `${c.docs.length} saved` : 'None yet';
  const rc = c.record;
  const rows = [['Conditions and allergies', rc.conditions], ['Medication', rc.meds], ['Microchip', rc.chip], ['Dog licence', rc.licNo || rc.licType ? [rc.licType, rc.licNo, rc.licType !== 'Lifetime' && rc.licExp ? `expires ${fmtDate(fromYmd(rc.licExp), true)}` : ''].filter(Boolean).join(' · ') : ''], ['Insurance', [rc.insurer, rc.policy].filter(Boolean).join(' · ')], ['Born', d.birthday ? `${fmtDate(d.birthday, true)} (${ageText(d)})` : '']];
  const filled = rows.filter(([, v]) => v), missing = rows.filter(([, v]) => !v).map(([k]) => k.toLowerCase());
  $('cRec').innerHTML = filled.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('') + (missing.length ? `<p class="recmiss">${filled.length ? 'Not added yet: ' : 'Add '}${esc(missing.slice(0, 4).join(', '))}${missing.length > 4 ? ' and more' : ''}. Tap Edit.</p>` : '') + ((rc.licImg || rc.chipImg) ? `<div class="recdocs">${rc.licImg ? `<button type="button" class="recdoc" data-recimg="lic"><img src="${esc(safeImg(rc.licImg))}" alt="">Dog licence</button>` : ''}${rc.chipImg ? `<button type="button" class="recdoc" data-recimg="chip"><img src="${esc(safeImg(rc.chipImg))}" alt="">Microchip certificate</button>` : ''}</div>` : '');
  $('cDocs').innerHTML = c.docs.slice().sort((a, b) => b.t - a.t).slice(0, 6).map(x => `<li data-doc="${esc(x.id)}"><i class="ic">${icon('doc')}</i><div><b>${esc(x.title)}</b><span class="due">${esc(fmtDate(x.t))} · ${esc(x.type || 'Document')}</span></div></li>`).join('');
  // food and spend
  const fd = foodDays(c), f = c.food;
  $('cFoodV').textContent = fd == null ? 'Set up food' : `${Math.max(0, fd)} days left`;
  { const sw = foodSwitch(d); $('cFoodS').textContent = (fd == null ? 'I\'ll warn you before the bag runs out.' : `${f.name ? f.name + ' · ' : ''}${f.gPerDay} g a day · runs out around ${fmtDate(Date.now() + Math.max(0, fd) * DAY)}`) + (sw ? ` · Switching from ${sw.from}: day ${sw.day}, about ${sw.pct}% new food today.` : ''); }
  $('cFood').classList.toggle('alert', fd != null && fd <= 5);
  $('cFoodBar').style.width = fd == null || !f ? '0%' : Math.max(0, Math.min(100, fd * f.gPerDay / (f.bagKg * 1000) * 100)) + '%';
  const link = f && httpsOnly(f.link); $('cReorder').hidden = !link; if (link) $('cReorder').href = link;
  renderSpending(d);
  // training
  const doneN = SKILLS.filter(s => (c.train[s[0]] || {}).done).length;
  $('cTrainN').textContent = doneN ? `${doneN} of ${SKILLS.length} learned` : ''; $('cTrainN').hidden = !doneN;
  $('cSkills').innerHTML = SKILLS.map(([id, name, steps]) => {
    const t = c.train[id] || {}; const st = t.done ? steps.length : (t.step || 0);
    return `<button type="button" data-skill="${id}" class="${t.done ? 'learned' : t.sessions ? 'started' : ''}"><b>${esc(name)}</b><span>${t.done ? 'Learned' : t.sessions ? `Step ${st + 1} of ${steps.length}` : 'Not started'}</span><i>${steps.map((_, i) => `<u class="${i < st ? 'on' : ''}"></u>`).join('')}</i></button>`;
  }).join('');
}
function trendNote(d) {
  const c = careOf(d), now = Date.now();
  const recent = S.readings.filter(r => now - r.t < 7 * DAY), base = S.readings.filter(r => now - r.t >= 7 * DAY && now - r.t < 37 * DAY);
  const avg = a => a.reduce((t, r) => t + (+r.valence || 0), 0) / a.length;
  const sk = sickNow(d); if (sk) return `${sk.t}. ${sk.s}`;
  const types = {}; for (const x of c.health.filter(x => now - x.t < 7 * DAY && x.type !== BETTER && x.type !== 'Other')) types[x.type] = (types[x.type] || 0) + 1;
  const rep = Object.entries(types).find(([, n]) => n >= 2);
  if (rep) return `${rep[0]} logged ${rep[1]} times this week. Worth a call to your vet, especially with any change in appetite or energy.`;
  const st = c.log.filter(x => x.k === 'potty' && now - x.t < 7 * DAY); const blood = st.some(x => x.blood), loose = st.filter(x => ['runny', 'watery'].includes(x.stool) && now - x.t < 3 * DAY).length;
  if (blood) return `Blood logged in ${pron(d).pos} poo this week. Worth a call to your vet, sooner if it repeats or ${pron(d).subj} seems unwell.`;
  if (loose >= 2) return `${loose} runny or watery poos in the last few days. If it carries on past a day or two, or ${pron(d).subj}'s off food or low on energy, call your vet.`;
  if (recent.length >= 3 && base.length >= 5 && avg(recent) < avg(base) - 0.3) return `This week's readings look more unsettled than ${d.name}'s usual. Think about what's changed; if appetite, energy or toilet habits have changed too, talk to your vet.`;
  const hn = c.health.filter(x => now - x.t < 7 * DAY && x.type !== BETTER); if (hn.length) return `Noted this week: ${[...new Set(hn.map(x => lcf(x.type === 'Other' ? x.note || 'something else' : x.type)))].join(', ')}. If it comes back or you're worried, call your vet.`;
  return recent.length ? `${d.name}'s readings this week look like ${pron(d).pos} usual ones. They can't tell you ${pron(d).subj}'s well, so go by what you see.` : `Readings and health notes are compared with ${d.name}'s usual, so changes stand out.`;
}
function sparkPath(v) {
  if (v.length < 2) return '';
  const mn = Math.min(...v), mx = Math.max(...v), r = mx - mn || 1;
  const pts = v.map((x, i) => `${(i / (v.length - 1) * 100).toFixed(1)},${(28 - (x - mn) / r * 24).toFixed(1)}`);
  return `<polyline points="${pts.join(' ')}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>`;
}
$('cSuggest').addEventListener('click', e => { const b = e.target.closest('[data-preset]'); if (b) openCareItem(null, b.dataset.preset); });
$('cAdd').addEventListener('click', () => openCareItem(null, 'custom'));

/* care item sheet */
let csEditing = null, csKind = 'custom';
function csShowMeds() { $('csMeds').hidden = csKind !== 'meds'; }
function openCareItem(id, kind) {
  const d = activeDog(); if (!d) return openEditor(null);
  const c = careOf(d); const it = id ? c.items.find(x => x.id === id) : null;
  csEditing = it ? it.id : null; csKind = it ? it.kind : (kind || 'custom');
  const p = CARE_PRESETS[csKind] || CARE_PRESETS.custom;
  $('csTitle').textContent = it ? it.label : (p.l || 'New reminder');
  $('csKinds').innerHTML = Object.keys(CARE_PRESETS).map(k => `<button type="button" data-k="${k}" aria-pressed="${k === csKind}">${esc(KIND_NAMES[k])}</button>`).join('');
  $('csKinds').hidden = !!it;
  $('csLabel').value = it ? it.label : p.l; $('csN').value = it ? it.n : p.n; $('csU').value = it ? it.u : p.u;
  $('csLast').value = it && it.last ? ymd(it.last) : ''; $('csLast').max = ymd(Date.now());
  $('csDose').value = it && it.dose || ''; $('csLeft').value = it && it.left != null ? it.left : '';
  $('csHint').textContent = p.h; $('csDel').hidden = !it; $('csCal').hidden = !it; csShowMeds();
  openSheetById('careSheet');
}
$('csKinds').addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if (!b) return; csKind = b.dataset.k; const p = CARE_PRESETS[csKind];
  for (const x of $('csKinds').children) x.setAttribute('aria-pressed', String(x === b));
  $('csLabel').value = p.l; $('csN').value = p.n; $('csU').value = p.u; $('csHint').textContent = p.h; $('csTitle').textContent = p.l || 'New reminder'; csShowMeds();
});
$('csSave').addEventListener('click', () => {
  const d = activeDog(); const c = careOf(d);
  const label = $('csLabel').value.trim(); if (!label) { $('csLabel').focus(); toast('Give it a name. "Thing" won\'t help anyone.'); return; }
  const n = Math.max(1, Math.min(99, parseInt($('csN').value, 10) || 1)), u = $('csU').value, last = fromYmd($('csLast').value);
  const dose = $('csDose').value.trim(), leftV = $('csLeft').value === '' ? null : Math.max(0, parseInt($('csLeft').value, 10) || 0);
  let it = csEditing ? c.items.find(x => x.id === csEditing) : null;
  if (it) { Object.assign(it, { label, n, u, last: last || null }); if (!it.last) it.start = it.start || day0(Date.now()); }
  else { it = { id: uidGen(), kind: csKind, label, n, u, last, start: day0(Date.now()) }; c.items.push(it); }
  if (it.kind === 'meds') { it.dose = dose; it.left = leftV; }
  saveCare(d); closeSheets(); renderCare(); renderHome(); checkMilestones(d, 1200);
  toast(lines(d).due(label, dueText(dueOf(it))), () => exportIcs(it), 'Add to calendar');
});
$('csDel').addEventListener('click', () => { const d = activeDog(); const c = careOf(d); c.items = c.items.filter(x => x.id !== csEditing); saveCare(d); closeSheets(); renderCare(); renderHome(); });
$('csCal').addEventListener('click', () => { const it = careOf(activeDog()).items.find(x => x.id === csEditing); if (it) exportIcs(it); });

/* calendar file: an all-day repeating event with a 9am alert */
async function exportIcs(it) {
  const d = activeDog(); const due = new Date(dueOf(it));
  const ds = ymd(due).replace(/-/g, ''), de = ymd(addEvery(due, 1, 'd')).replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const freq = { d: 'DAILY', w: 'WEEKLY', m: 'MONTHLY', y: 'YEARLY' }[it.u];
  const clean = t => String(t).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, ' ');
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LaurCan//Pawlez-vous//EN', 'BEGIN:VEVENT', `UID:${it.id}-${d.id}@pawlez-vous`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ds}`, `DTEND;VALUE=DATE:${de}`, `RRULE:FREQ=${freq};INTERVAL=${it.n}`, `SUMMARY:${clean(`${d.name}: ${it.label}`)}`,
    `DESCRIPTION:${clean(lines(d).due(it.label, 'due today'))}`, 'BEGIN:VALARM', 'TRIGGER:PT9H', 'ACTION:DISPLAY', `DESCRIPTION:${clean(`${d.name}: ${it.label}`)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const name = `${d.name} ${it.label}.ics`.replace(/[^\w .-]/g, '');
  if (inClaude) {
    const dl = await claudeUse('downloads').catch(() => null);
    if (dl) { try { await dl.save({ filename: name, data: text }); return; } catch (e) { if (e && (e.code === 'declined' || e.code === 'rate_limited')) return; } }
    toast('Calendar files can\'t be saved from here. Open Pawlez-vous in Safari to add reminders to your calendar.'); return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/* food */
$('cFood').addEventListener('click', e => {
  if (e.target.closest('#cReorder')) return;
  const f = careOf(activeDog()).food || {};
  $('fdName').value = f.name || ''; $('fdKg').value = f.bagKg || ''; $('fdG').value = f.gPerDay || ''; $('fdKcal').value = f.kcal100 || ''; $('fdLink').value = f.link || ''; $('fdOpen').value = ymd(f.opened || Date.now()); $('fdOpen').max = ymd(Date.now());
  openSheetById('foodSheet');
});
$('fdNew').addEventListener('click', () => { $('fdOpen').value = ymd(Date.now()); toast('Opened date set to today. Tap Save.'); });
$('fdSave').addEventListener('click', () => {
  const d = activeDog(); const c = careOf(d);
  const kg = parseFloat($('fdKg').value), g = parseFloat($('fdG').value);
  if (!(kg > 0) || !(g > 0)) { toast(`Add the bag size and how much ${pron(d).subj} eats a day.`); return; }
  const link = $('fdLink').value.trim(); if (link && !httpsOnly(link)) { toast('The shop link should start with https://'); return; }
  const prevF = c.food || {}, nm = $('fdName').value.trim();
  const k100 = parseFloat($('fdKcal').value);
  c.food = { ...prevF, name: nm, bagKg: kg, gPerDay: g, opened: fromYmd($('fdOpen').value) || Date.now(), link, kcal100: k100 > 0 && k100 < 1000 ? Math.round(k100) : prevF.kcal100 || null };
  if (prevF.name && nm && prevF.name.toLowerCase() !== nm.toLowerCase()) { c.food.switched = Date.now(); c.food.prev = prevF.name; }
  saveCare(d); closeSheets(); renderCare(); renderHome();
});

/* spending */
const SPEND_CATS = ['Vet', 'Insurance', 'Food', 'Medication', 'Grooming', 'Toys and treats', 'Training', 'Sitting and boarding', 'Other'];
function renderSpending(d) {
  renderInsurance(d);
  const c = careOf(d), n = new Date(), m0 = new Date(n.getFullYear(), n.getMonth(), 1).getTime(), y0 = new Date(n.getFullYear(), 0, 1).getTime();
  const mo = c.spend.filter(x => x.t >= m0), yr = c.spend.filter(x => x.t >= y0), sum = a => a.reduce((t, x) => t + (+x.amt || 0), 0);
  $('spMonth').textContent = money(sum(mo)); $('spYear').textContent = `${money(sum(yr))} this year`;
  const claim = c.spend.filter(x => x.claim && !x.claimed); $('spClaim').hidden = !claim.length; $('spClaim').textContent = `${money(sum(claim), 2)} to claim from insurance`;
  const byCat = {}; for (const x of yr) byCat[x.cat] = (byCat[x.cat] || 0) + (+x.amt || 0);
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 4), mx = top.length ? top[0][1] : 1;
  $('spCats').innerHTML = top.map(([k, v]) => `<div><span>${esc(k)}</span><i><b style="width:${Math.round(v / mx * 100)}%"></b></i><span>${money(v)}</span></div>`).join('');
  $('spList').innerHTML = c.spend.slice().sort((a, b) => b.t - a.t).slice(0, 5).map(x => `<li><div><b>${esc(x.note || x.cat)}</b><span class="due">${esc(x.cat)} · ${esc(fmtDate(x.t))}${x.claim ? ` · ${x.claimed ? 'claimed' : 'to claim'}` : ''}</span></div><b class="amt">${money(x.amt, 2)}</b><button class="x" data-spdel="${esc(x.id)}" aria-label="Remove">×</button></li>`).join('') || `<li class="none"><div><b>Nothing added yet</b><span class="due">Vet bills, insurance, food and the rest. Prepare to be gently horrified. Mark vet bills to claim back.</span></div></li>`;
}
$('spAdd').addEventListener('click', () => {
  $('spAmt').value = ''; $('spNote').value = ''; $('spDate').value = ymd(Date.now()); $('spDate').max = ymd(Date.now()); $('spClaimIn').checked = false;
  $('spCat').innerHTML = SPEND_CATS.map((k, i) => `<button type="button" data-cat="${esc(k)}" aria-pressed="${i === 0}">${esc(k)}</button>`).join('');
  $('spCur').textContent = money(0).replace(/[\d.,\s]/g, '') || CUR;
  openSheetById('spSheet');
});
$('spCat').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; for (const x of $('spCat').children) x.setAttribute('aria-pressed', String(x === b)); });
$('spSave').addEventListener('click', () => {
  const d = activeDog(), amt = Math.round(parseFloat($('spAmt').value) * 100) / 100;
  if (!(amt > 0)) { $('spAmt').focus(); toast('How much? Be brave.'); return; }
  const cat = ($('spCat').querySelector('[aria-pressed=true]') || {}).dataset?.cat || 'Other';
  careOf(d).spend.push({ id: uidGen(), t: fromYmd($('spDate').value) || Date.now(), amt, cat, note: $('spNote').value.trim(), claim: $('spClaimIn').checked });
  saveCare(d); closeSheets(); renderCare();
});
$('spList').addEventListener('click', e => {
  const b = e.target.closest('[data-spdel]'); if (!b) return; const d = activeDog(), c = careOf(d), i = c.spend.findIndex(x => x.id === b.dataset.spdel); if (i < 0) return;
  const [x] = c.spend.splice(i, 1); saveCare(d); renderCare(); toast('Removed.', () => { c.spend.push(x); saveCare(d); renderCare(); }, 'Undo');
});
$('spClaim').addEventListener('click', () => { const d = activeDog(), c = careOf(d); for (const x of c.spend) if (x.claim) x.claimed = true; saveCare(d); renderCare(); toast('Marked as claimed. May the insurer be merciful.'); });

/* weight */
$('cWeight').addEventListener('click', () => {
  const ws = careOf(activeDog()).weights.slice().sort((a, b) => b.t - a.t);
  $('wKg').value = ''; $('wDate').value = ymd(Date.now()); $('wDate').max = ymd(Date.now());
  $('wList').innerHTML = ws.slice(0, 8).map(w => `<li><span>${fmtDate(w.t, true)}</span><b>${w.kg} kg</b></li>`).join('') || '<li class="muted">No weights yet.</li>';
  openSheetById('wSheet');
});
$('wSave').addEventListener('click', () => {
  const d = activeDog(); const kg = Math.round(parseFloat($('wKg').value) * 10) / 10;
  if (!(kg > 0 && kg < 150)) { $('wKg').focus(); toast('Weight in kilos, please. Nobody\'s judging. Except the scales.'); return; }
  careOf(d).weights.push({ t: fromYmd($('wDate').value) || Date.now(), kg }); saveCare(d); closeSheets(); renderCare(); toast(lines(d).weight); checkMilestones(d, 1200);
});

/* health record and contacts */
const REC_FIELDS = [['rLicType', 'licType'], ['rLicNo', 'licNo'], ['rLicExp', 'licExp'], ['rChip', 'chip'], ['rCond', 'conditions'], ['rMeds', 'meds'], ['rOwner', 'ownerPhone']];
function licUI() { const t = $('rLicType').value; $('rLicExpF').hidden = !t || t === 'Lifetime'; $('rLicTip').textContent = IRL ? (t === 'Annual' ? 'Annual licences last 12 months (€20). A lifetime licence is €140, so it pays for itself after 7 years. I\'ll remind you before it runs out.' : t === 'Lifetime' ? 'Valid for her whole life. Nothing to renew.'.replace('her', pron(activeDog()).pos) : t ? '' : 'Every dog in Ireland over four months old needs a licence: €20 a year or €140 for life, at licences.ie or any post office.') : (t === 'Annual' ? 'I\'ll remind you before it runs out.' : ''); }
$('rLicType').addEventListener('change', licUI);
const REC_PH = { lic: ['rLicPh', 'rLicPrev', 'rLicPhL', 'licImg', 'dog licence'], chip: ['rChipPh', 'rChipPrev', 'rChipPhL', 'chipImg', 'microchip certificate'] }, recNew = {};
function paintRecPh() { const r = careOf(activeDog()).record; for (const [k, [, pv, lb, key, nm]] of Object.entries(REC_PH)) { const src = recNew[k] || (r[key] ? safeImg(r[key]) : ''); $(pv).hidden = !src; if (src) $(pv).src = src; $(lb).textContent = src ? `Replace the ${nm} photo` : `Add a photo of the ${nm}`; } }
for (const [k, [inp]] of Object.entries(REC_PH)) $(inp).addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const cv = await fileToCanvas(f, 1800); recNew[k] = cv.toDataURL('image/jpeg', .85); paintRecPh(); } catch { toast('That photo couldn\'t be read. Try another.'); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-recimg]'); if (!b) return; const r = careOf(activeDog()).record, [, , , key, nm] = REC_PH[b.dataset.recimg]; if (r[key]) showDocSheet(cap(nm), b.dataset.recimg === 'lic' ? [r.licType, r.licNo, r.licExp && r.licType !== 'Lifetime' ? `Expires ${fmtDate(fromYmd(r.licExp), true)}` : ''].filter(Boolean).join(' · ') : (r.chip ? `Microchip ${r.chip}` : ''), safeImg(r[key])); });
$('cRecEdit').addEventListener('click', () => { const r = careOf(activeDog()).record; for (const [el, k] of REC_FIELDS) $(el).value = r[k] || ''; for (const k in recNew) delete recNew[k]; licUI(); paintRecPh(); openSheetById('recSheet'); });
$('rSave').addEventListener('click', async () => { const d = activeDog(); const r = careOf(d).record; for (const [el, k] of REC_FIELDS) r[k] = $(el).value.trim(); $('rSave').disabled = true; try { for (const [k, v] of Object.entries(recNew)) { const im = await Store.saveImage(v).catch(() => ({ img: v })); r[REC_PH[k][3]] = im.img || v; delete recNew[k]; } } finally { $('rSave').disabled = false; } saveCare(d); closeSheets(); renderCare(); });
const CT_KEYS = ['vet', 'emerg', 'groomer', 'sitter', 'boarding'];
$('ctEdit').addEventListener('click', () => { const c = careOf(activeDog()); for (const k of CT_KEYS) { const x = c.contacts[k] || {}; $('ct-' + k + '-n').value = x.n || ''; $('ct-' + k + '-p').value = x.p || ''; } openSheetById('ctSheet'); });
$('ctSave').addEventListener('click', () => { const d = activeDog(), c = careOf(d); for (const k of CT_KEYS) c.contacts[k] = { n: $('ct-' + k + '-n').value.trim(), p: $('ct-' + k + '-p').value.trim() }; saveCare(d); closeSheets(); renderCare(); });

/* health log */
const HL_TYPES = ['Vomiting', 'Diarrhoea', 'Not eating', 'Low energy', 'Limping', 'Itching or scratching', 'Coughing or sneezing', 'Drinking a lot', 'Other'];
let hlImg = null;
$('hlAdd').addEventListener('click', () => {
  hlImg = null; $('hlNote').value = ''; $('hlPhotoName').textContent = 'Add a photo. Optional';
  $('hlTypes').innerHTML = HL_TYPES.map((k, i) => `<button type="button" data-t="${esc(k)}" aria-pressed="false">${esc(k)}</button>`).join('');
  const n = new Date(); n.setMinutes(n.getMinutes() - n.getTimezoneOffset()); $('hlWhen').value = n.toISOString().slice(0, 16);
  openSheetById('hlSheet');
});
$('hlTypes').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; for (const x of $('hlTypes').children) x.setAttribute('aria-pressed', String(x === b)); });
$('hlPhoto').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { hlImg = (await fileToCanvas(f, 900)).toDataURL('image/jpeg', 0.82); $('hlPhotoName').textContent = 'Photo added'; } catch (er) { toast(er.message); } });
$('hlSave').addEventListener('click', async () => {
  const d = activeDog(), pt = $('hlTypes').querySelector('[aria-pressed=true]'), type = pt ? pt.dataset.t : $('hlNote').value.trim() ? 'Other' : ''; if (!type) { toast('Pick what you noticed first.'); return; }
  const t = $('hlWhen').value ? new Date($('hlWhen').value).getTime() : Date.now();
  const entry = { id: uidGen(), t: Math.min(t, Date.now()), type, note: $('hlNote').value.trim(), img: '' };
  $('hlSave').disabled = true;
  try { if (hlImg) { const im = await Store.saveImage(hlImg); entry.img = im.img || ''; } } catch {} finally { $('hlSave').disabled = false; }
  careOf(d).health.push(entry); saveCare(d); closeSheets(); renderCare(); entry.at = Date.now(); const sk = sickNow(d); if (typeof paintCareHero === 'function') { paintCareHero(d); paintToday(); } if (sk && sk.lvl === 'urgent') { popAll(true); showTab('care'); } else toast(`Noted. It's in ${d.name}'s vet summary.`);
});

/* scan a vaccination card, invoice, prescription or report */
$('scanIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const d = activeDog(); if (!d) return;
  toast('Reading the small print so you don\'t have to…');
  try {
    const cv = await fileToCanvas(f, 1600); const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85));
    const prompt = `You are reading a photo of a document about ${d.name}, a dog: a vaccination card, vet invoice, prescription, lab report, insurance letter or similar. Extract ONLY what is clearly printed or written; never guess. If something is unreadable, leave it out. Today is ${ymd(Date.now())}.
Reply with ONLY JSON:
{"doc_type":"vaccination card|invoice|prescription|lab report|insurance|other","title":"<=6 words","date":"YYYY-MM-DD or null",
"summary":"2-4 plain-English sentences saying what this document says, for an owner with no medical knowledge. Explain any medical or Latin terms. Don't add advice the document doesn't give.",
"care":[{"kind":"vacc|worm|flea|check|meds|custom","label":"short name, e.g. Leptospirosis vaccine","last_done":"YYYY-MM-DD or null","next_due":"YYYY-MM-DD or null"}],
"medications":[{"name":"as written","dose":"as written","how_often_days":null}],
"weight_kg":null,"total_paid":null}`;
    const { text } = await ask(prompt, [blob], { tier: 'sonnet', maxTokens: 1400 });
    const j = repairJson(text) || {};
    const im = await Store.saveImage(cv.toDataURL('image/jpeg', 0.7)).catch(() => ({ img: '' }));
    scanResult = { j, img: im.img || '' };
    showScan(d, j);
  } catch (er) { toast((er && er.message) || 'Couldn\'t read that. Try a sharper photo in good light.'); }
});
let scanResult = null;
function showScan(d, j) {
  const props = [];
  for (const x of (Array.isArray(j.care) ? j.care : []).slice(0, 8)) {
    const kind = CARE_PRESETS[x.kind] ? x.kind : 'custom', p = CARE_PRESETS[kind];
    const last = fromYmd(x.last_done), next = fromYmd(x.next_due); let n = p.n, u = p.u;
    if (last && next && next > last) { const days = (next - last) / DAY; if (days >= 330) { n = Math.max(1, Math.round(days / 365)); u = 'y'; } else if (days >= 25) { n = Math.round(days / 30.4); u = 'm'; } else if (days >= 7) { n = Math.round(days / 7); u = 'w'; } else { n = Math.round(days); u = 'd'; } }
    props.push({ t: 'care', label: String(x.label || p.l || 'Care').slice(0, 40), kind, n, u, last, start: next || day0(Date.now()), sub: `${last ? `Done ${fmtDate(last, true)}` : ''}${last && next ? ' · ' : ''}${next ? `next ${fmtDate(next, true)}` : ''}` });
  }
  for (const m of (Array.isArray(j.medications) ? j.medications : []).slice(0, 4)) if (m && m.name) props.push({ t: 'care', kind: 'meds', label: String(m.name).slice(0, 40), dose: m.dose || '', n: Math.max(1, +m.how_often_days || 1), u: 'd', last: null, start: day0(Date.now()), sub: `Medication${m.dose ? ` · ${m.dose}` : ''}` });
  if (+j.weight_kg > 0) props.push({ t: 'weight', kg: Math.round(+j.weight_kg * 10) / 10, at: fromYmd(j.date) || Date.now(), label: `Weight ${+j.weight_kg} kg`, sub: j.date ? fmtDate(fromYmd(j.date), true) : 'today' });
  if (+j.total_paid > 0) props.push({ t: 'spend', amt: +j.total_paid, at: fromYmd(j.date) || Date.now(), label: `Vet bill ${money(+j.total_paid, 2)}`, sub: 'Add to spending, marked to claim' });
  scanResult.props = props;
  $('scTitle').textContent = j.title || 'Document';
  $('scSum').textContent = j.summary || 'No summary came back.';
  $('scProps').innerHTML = props.map((p, i) => `<label class="scrow"><input type="checkbox" data-i="${i}" checked><span><b>${esc(p.label)}</b><small>${esc(p.sub || '')}</small></span></label>`).join('') || '<p class="small muted">Nothing to add to reminders. The summary is saved with your documents.</p>';
  openSheetById('scanSheet');
}
$('scSave').addEventListener('click', () => {
  const d = activeDog(), c = careOf(d), j = scanResult.j || {};
  for (const el of $('scProps').querySelectorAll('input:checked')) {
    const p = scanResult.props[+el.dataset.i];
    if (p.t === 'care') { const ex = c.items.find(x => x.label.toLowerCase() === p.label.toLowerCase()); if (ex) { if (p.last && (!ex.last || p.last > ex.last)) ex.last = p.last; } else c.items.push({ id: uidGen(), kind: p.kind, label: p.label, n: p.n, u: p.u, last: p.last, start: p.start, dose: p.dose }); }
    if (p.t === 'weight') c.weights.push({ t: p.at, kg: p.kg });
    if (p.t === 'spend') c.spend.push({ id: uidGen(), t: p.at, amt: p.amt, cat: 'Vet', note: j.title || 'Vet bill', claim: true, img: (scanResult && scanResult.img) || '' });
  }
  c.docs.push({ id: uidGen(), t: fromYmd(j.date) || Date.now(), title: j.title || 'Document', type: j.doc_type || 'other', summary: j.summary || '', img: scanResult.img || '' });
  saveCare(d); closeSheets(); renderCare(); renderHome(); checkMilestones(d, 1200); toast('Saved. Reminders updated. Paperwork defeated.');
});
function openDoc(id) {
  const x = careOf(activeDog()).docs.find(k => k.id === id); if (!x) return;
  showDocSheet(x.title, `${fmtDate(x.t, true)} · ${cap(x.type || 'document')}\n\n${x.summary || ''}`, safeImg(x.img));
}

/* shareable documents: vet summary, sitter guide, lost-dog poster */
function showDocSheet(title, text, img) { $('vetTitle').textContent = title; $('vetTxt').textContent = text; $('vetImg').hidden = !img; if (img) $('vetImg').src = img; openSheetById('vetSheet'); }
function vetSummary(d) {
  const c = careOf(d), P = pron(d), r = c.record, now = Date.now();
  const out = [`${d.name}: summary for the vet (${fmtDate(now, true)})`, `${breedLine(d)}, ${P.subj === 'he' ? 'male' : 'female'}${d.birthday ? `, ${ageText(d)}` : ''}.`];
  const ws = c.weights.slice().sort((a, b) => a.t - b.t);
  if (ws.length) out.push(`Weight: ${ws[ws.length - 1].kg} kg on ${fmtDate(ws[ws.length - 1].t, true)}${ws.length > 1 ? `; ${ws[0].kg} kg on ${fmtDate(ws[0].t, true)}` : ''}.`);
  if (r.conditions) out.push(`Conditions and allergies: ${r.conditions}`);
  const meds = c.items.filter(i => i.kind === 'meds');
  if (r.meds || meds.length) out.push(`Medication: ${[r.meds, ...meds.map(m => `${m.label}${m.dose ? ` ${m.dose}` : ''} (${everyText(m)})`)].filter(Boolean).join('; ')}`);
  const hl = c.health.filter(x => now - x.t < 60 * DAY).sort((a, b) => b.t - a.t);
  if (hl.length) { out.push('', 'Health notes, last 60 days:'); for (const x of hl.slice(0, 12)) out.push(`- ${fmtDate(x.t, true)}: ${x.type}${x.note ? `. ${x.note}` : ''}`); }
  if (c.items.length) { out.push('', 'Preventive care:'); for (const x of sortedItems(c).filter(x => x.it.kind !== 'meds')) out.push(`- ${x.it.label} (${everyText(x.it)}): last ${x.it.last ? fmtDate(x.it.last, true) : 'not recorded'}, next ${fmtDate(x.due, true)}`); }
  const rs = S.readings.filter(x => now - x.t < 30 * DAY && x.state_label);
  if (rs.length) {
    const tally = {}; for (const x of rs) tally[x.state_label] = (tally[x.state_label] || 0) + 1;
    out.push('', `Behaviour, last 30 days (${rs.length} short clips read by the Pawlez-vous app; estimates, not a diagnosis):`);
    out.push(`- Most often: ${Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${k} (${n})`).join(', ')}`);
    for (const n of [...new Set(rs.filter(painNote).map(x => cleanNote(x.care_note)).filter(Boolean))].slice(0, 4)) out.push(`- Flagged: ${n}`);
    for (const n of rs.map(x => x.feedback && x.feedback.note).filter(Boolean).slice(0, 3)) out.push(`- Owner note: ${n}`);
    const tn = trendNote(d); if (/unsettled|logged/.test(tn)) out.push(`- ${tn}`);
  }
  const wl = c.log.filter(x => x.k === 'walk' && now - x.t < 14 * DAY), mins = wl.reduce((t, x) => t + (x.dur || 0), 0), kms = wl.reduce((t, x) => t + (x.dist || 0), 0);
  if (wl.length) out.push('', `Walks logged in the last 14 days: ${wl.length}${mins ? `, ${mins} minutes` : ''}${kms ? `, ${kms.toFixed(1)} km` : ''}.`);
  const poos = c.log.filter(x => x.k === 'potty' && x.poo && now - x.t < 14 * DAY && (x.stool || x.blood || x.mucus));
  if (poos.length) out.push(`Stool notes, last 14 days: ${poos.map(x => `${fmtDate(x.t)} ${[(STOOL.find(s => s[0] === x.stool) || [])[1], x.blood ? 'blood' : '', x.mucus ? 'mucus' : ''].filter(Boolean).join(', ')}`).join('; ')}.`);
  if (c.food) out.push(`Food: ${c.food.name || 'not named'}, ${c.food.gPerDay} g a day.`);
  if (r.chip) out.push(`Microchip: ${r.chip}`); if (r.licNo) out.push(`Dog licence: ${r.licNo}${r.licType ? ` (${r.licType})` : ''}`);
  if (r.insurer) out.push(`Insurance: ${r.insurer}${r.policy ? `, policy ${r.policy}` : ''}`);
  return out.join('\n');
}
function typicalTimes(c, k) {
  const xs = c.log.filter(x => x.k === k && Date.now() - x.t < 21 * DAY); if (xs.length < 3) return '';
  const hrs = {}; for (const x of xs) { const h = new Date(x.t).getHours(); hrs[h] = (hrs[h] || 0) + 1; }
  return Object.entries(hrs).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([h]) => +h).sort((a, b) => a - b).map(h => new Date(2000, 0, 1, h).toLocaleTimeString([], { hour: 'numeric' })).join(', ');
}
function sitterGuide(d) {
  const c = careOf(d), P = pron(d), p = d.profile || {}, v = voiceOf(d), you = v.callsYou || 'my human';
  const out = [`Looking after ${d.name}`, `A guide from ${d.name}, with a little help from ${you}.`, '', `About me: ${breedLine(d)}${d.birthday ? `, ${ageText(d)}` : ''}.${p.archetype ? ` ${p.archetype}.` : ''}`];
  const wt = typicalTimes(c, 'walk'), mt = typicalTimes(c, 'meal');
  out.push('', 'My routine:');
  out.push(`- Walks: ${wt ? `usually around ${wt}` : 'ask ' + you + ' for my usual times'}.`);
  out.push(`- Meals: ${mt ? `usually around ${mt}` : 'at my usual times'}${c.food ? `. ${c.food.name ? c.food.name + ', ' : ''}${c.food.gPerDay} g a day in total` : ''}.`);
  const meds = c.items.filter(i => i.kind === 'meds');
  if (meds.length || c.record.meds) out.push('', 'Medication:', ...meds.map(m => `- ${m.label}${m.dose ? `, ${m.dose}` : ''}, ${everyText(m)}`), ...(c.record.meds ? [`- ${c.record.meds}`] : []));
  if (c.record.conditions) out.push('', `Allergies and conditions: ${c.record.conditions}`);
  const loves = [...(p.loves || []), ...((d.lists || {}).loves || [])], hates = [...(p.unsettled_by || []), ...((d.lists || {}).nemeses || [])];
  if (loves.length) out.push('', `Things I love: ${[...new Set(loves)].join(', ')}.`);
  if (hates.length) out.push(`Things that get to me: ${[...new Set(hates)].join(', ')}.`);
  if (v.quirks) out.push(`${cap(you)} says: ${v.quirks}`);
  if (p.tells && p.tells.length) { out.push('', 'How to read me:'); for (const t of p.tells.slice(0, 5)) out.push(`- ${t.signal}: ${t.meaning}`); }
  const learned = SKILLS.filter(s => (c.train[s[0]] || {}).done).map(s => s[1]); if (learned.length) out.push('', `Cues I know: ${learned.join(', ')}.`);
  out.push('', 'If something goes wrong:');
  const ct = c.contacts; if (ct.vet && (ct.vet.n || ct.vet.p)) out.push(`- Vet: ${[ct.vet.n, ct.vet.p].filter(Boolean).join(', ')}`); if (ct.emerg && (ct.emerg.n || ct.emerg.p)) out.push(`- Out of hours: ${[ct.emerg.n, ct.emerg.p].filter(Boolean).join(', ')}`);
  if (c.record.ownerPhone) out.push(`- ${cap(you)}: ${c.record.ownerPhone}`); if (c.record.chip) out.push(`- Microchip: ${c.record.chip}`); if (c.record.insurer) out.push(`- Insurance: ${c.record.insurer}${c.record.policy ? `, policy ${c.record.policy}` : ''}`);
  return out.join('\n');
}
$('cVet').addEventListener('click', () => showDocSheet('Vet summary', vetSummary(activeDog())));
$('vetShare').addEventListener('click', async () => {
  const text = $('vetTxt').textContent, d = activeDog(), title = `${d.name}: ${$('vetTitle').textContent.toLowerCase()}`;
  if (navigator.share && !inClaude) { try { await navigator.share({ title, text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  if (inClaude) { const dl = await claudeUse('downloads').catch(() => null); if (dl) { try { await dl.save({ filename: `${title}.txt`.replace(/[^\w .-]/g, ''), data: text }); return; } catch (e) { if (e && e.code === 'declined') return; } } }
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it into a message or email.'); } catch { toast('Press and hold the text to copy it.'); }
});
const lostPhoto = d => dogPhoto(d) || (S.readings[0] && (S.sessionImg[S.readings[0].id] || safeImg(S.readings[0].img))) || '';
async function lostPoster(d) {
  await voiceFont(); const c = careOf(d), r = c.record;
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#d4313a'; g.font = PF(800, 40); g.fillText('MISSING DOG', 72, 110);
  g.fillStyle = '#1b1714'; g.font = PF(700, 96); g.fillText(`Have you seen ${d.name}?`.length > 18 ? d.name : `Have you seen ${d.name}?`, 72, 220);
  g.save(); roundRect(g, 72, 270, W - 144, 640, 40); g.clip(); await drawHero(g, d, 72, 270, W - 144, 640, sharePic === 'art' ? '' : sharePic || lostPhoto(d)); g.restore();
  g.fillStyle = '#1b1714'; g.font = PF(600, 38); g.fillText(`${breedLine(d)} · ${(Breeds.colourById[d.colour] || {}).n || ''} · ${pron(d).subj === 'he' ? 'male' : 'female'}`, 72, 980);
  g.font = PF(500, 34); g.fillStyle = '#4a413b';
  const facts = [r.chip ? `Microchipped: ${r.chip}` : 'Microchipped: ask a vet to scan', `Please don't chase ${pron(d).obj}. Call straight away.`];
  facts.forEach((t, i) => g.fillText(t, 72, 1036 + i * 48));
  g.fillStyle = '#1b1714'; roundRect(g, 72, 1130, W - 144, 130, 34); g.fill();
  g.fillStyle = '#fff'; g.font = PF(800, 56); g.fillText(r.ownerPhone ? `Call ${r.ownerPhone}` : 'Call the number on the tag', 110, 1215);
  g.save(); wordmark(g, 72, H - 36, false); g.restore();
  return await new Promise(res => cv.toBlob(res, 'image/png'));
}
$('cLost').addEventListener('click', async () => {
  const d = activeDog(); const r = careOf(d).record;
  if (!r.ownerPhone) { toast('Add your phone number in the health record first, so people can reach you.', () => $('cRecEdit').click(), 'Add it'); return; }
  openShareChooser({ make: () => lostPoster(d), name: `${slug(d.name)}-missing`, title: `Missing: ${d.name}`, def: lostPhoto(d) });
});

/* training: short, reward-based steps ({s}/{o}/{p} = she/her/her) */
const SKILLS = [
  ['look', 'Look at me', ['In a quiet room, say {p} name once. The moment {s} looks at you, say "yes" and give a treat.', 'Five goes per session, until {s} turns to you every time.', 'Add a mild distraction, like a toy on the floor, and keep rewarding.', 'Use it on walks, before {s} fixes on something.']],
  ['sit', 'Sit', ['Hold a treat at {p} nose and move it slowly up and back. Say "yes" and reward as {p} bottom touches the floor.', 'Make the same movement with an empty hand; reward from your other hand.', 'Say "sit" just before the hand signal.', 'Practise in new rooms, the garden and on walks.']],
  ['down', 'Down', ['From a sit, lower a treat from {p} nose to the floor between {p} paws. Reward when {p} elbows touch down.', 'Same movement, empty hand; reward from the other hand.', 'Add the word "down" just before the signal.', 'Wait two seconds before rewarding, then slowly build to ten.']],
  ['come', 'Come when called', ['Indoors, say a happy cue once and reward with something special when {s} reaches you.', 'Call from another room. Big rewards every time.', 'In the garden or on a long line, call when {s} isn\'t distracted.', 'Practise on walks on a long line. Never call {o} to something {s} dislikes.']],
  ['leave', 'Leave it', ['Hold a treat in a closed fist and wait. The moment {s} backs off, reward from your other hand.', 'Show the treat on an open palm; close it if {s} goes for it. Reward when {s} waits.', 'Put a treat on the floor under your hand, then uncovered, rewarding each look away.', 'Say "leave it" first. Practise with toys and dropped food.']],
  ['lead', 'Loose-lead walking', ['Indoors, reward {o} often for walking at your side.', 'If the lead goes tight, stand still. When it slackens, reward and carry on.', 'Change direction often and reward {o} for following.', 'Practise on quiet streets, then busier ones.']],
  ['settle', 'Settle on a mat', ['Put a mat down. Reward any interest: a sniff, a paw on it.', 'Reward {o} for lying down on the mat.', 'Reward calm while {s} stays there, slowly adding time.', 'Use the mat at mealtimes, with visitors or at a café.']],
  ['paw', 'Give a paw', ['Hold a treat in a closed hand low by {p} paw. Reward the moment {s} lifts or paws at it.', 'Offer your open palm; reward when {p} paw touches it.', 'Add "paw" just before you offer your hand.', 'Ask with your hand a little higher, then from standing.']]
];
let skOpen = null;
$('cSkills').addEventListener('click', e => { const b = e.target.closest('[data-skill]'); if (b) openSkillCourse(b.dataset.skill); });
document.addEventListener('click', e => { const b = e.target.closest('.trow[data-skill]'); if (b) openSkillCourse(b.dataset.skill); });
$('skNext').addEventListener('click', () => {
  const d = activeDog(), c = careOf(d), sk = SKILLS.find(s => s[0] === skOpen); const t = c.train[skOpen] || (c.train[skOpen] = { step: 0, sessions: 0 });
  if ((t.step || 0) >= sk[2].length - 1) { t.done = true; c.trainLog.push({ t: Date.now(), id: skOpen, learned: true }); reward(`${sk[1]}: learned`, 300); } else t.step = (t.step || 0) + 1;
  t.last = Date.now(); saveCare(d); renderCare(); openSkillCourse(skOpen); checkMilestones(d, 3000);
});
// a training clicker: a short, sharp click marks the exact moment
$('skClick').addEventListener('pointerdown', () => {
  const ac = audioCtx(); if (!ac) return; if (ac.state === 'suspended') ac.resume();
  const len = Math.floor(ac.sampleRate * 0.02), buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
  const src = ac.createBufferSource(), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500; src.buffer = buf; src.connect(hp); hp.connect(ac.destination); src.start();
  $('skClick').classList.remove('pop'); void $('skClick').offsetWidth; $('skClick').classList.add('pop');
});

/* ---------- Profile: her voice, her lists, milestones ---------- */
function renderVoiceCard() {
  const d = activeDog(); if (!d) return; const v = voiceOf(d);
  $('vcChips').innerHTML = v.traits.map(k => `<span class="chipx">${esc(VT[k][1])}</span>`).join('') + (v.callsYou ? `<span class="chipx soft">Calls you ${esc(v.callsYou)}</span>` : '');
  $('vcLine').textContent = `“${lines(d).idle}”`;
  $('meAge').textContent = ageText(d) ? cap(ageText(d)) + '.' : '';
}
$('vcEdit').addEventListener('click', () => { const d = activeDog(); if (d) openEditor(d); });
function renderLists() {
  const d = activeDog(); if (!d) return; const p = d.profile || {}, own = d.lists || { loves: [], nemeses: [] };
  const chips = (auto, mine, key) => [...auto.filter(x => !mine.includes(x)).map(x => `<span class="chipl">${esc(x)}</span>`), ...mine.map((x, i) => `<span class="chipl mine">${esc(x)}<button data-rm="${key}:${i}" aria-label="Remove ${esc(x)}">×</button></span>`)].join('') || '<span class="muted small">Nothing yet.</span>';
  $('loves').innerHTML = chips(p.loves || [], own.loves || [], 'loves');
  $('unsettled').innerHTML = chips(p.unsettled_by || [], own.nemeses || [], 'nemeses');
  const firsts = MILESTONES.filter(m => (d.ms || {})[m[0]] && /^First/.test(m[1]));
  $('firsts').innerHTML = firsts.map(m => `<li><b>${esc(m[1].replace(/^First /, '').replace(/^./, x => x.toUpperCase()))}</b><span>${fmtDate(d.ms[m[0]], true)}</span></li>`).join('') || '<li class="muted small">Her firsts collect here.</li>'.replace('Her', cap(pron(d).pos));
}
let listKey = 'loves';
document.addEventListener('click', e => {
  const a = e.target.closest('[data-addlist]'); if (a) { listKey = a.dataset.addlist; $('lsTitle').textContent = listKey === 'loves' ? 'Add something I love' : 'Add a nemesis'; $('lsIn').value = ''; $('lsIn').placeholder = listKey === 'loves' ? 'e.g. Cheese' : 'e.g. The hoover'; openSheetById('listSheet'); setTimeout(() => $('lsIn').focus(), 300); return; }
  const r = e.target.closest('[data-rm]'); if (r) { const d = activeDog(); const [k, i] = r.dataset.rm.split(':'); d.lists[k].splice(+i, 1); Store.saveDog(d).catch(() => {}); renderLists(); }
});
$('lsSave').addEventListener('click', () => {
  const d = activeDog(), v = $('lsIn').value.trim().slice(0, 40); if (!v) return;
  d.lists = d.lists || { loves: [], nemeses: [] }; d.lists[listKey] = d.lists[listKey] || []; d.lists[listKey].push(v);
  Store.saveDog(d).catch(() => {}); closeSheets(); renderLists(); toast(listKey === 'loves' ? lines(d).log.play : lines(d).over(v).replace(/ is overdue.*/, ': noted.'));
});

/* ---------- sheets: drag the handle down to close ---------- */
for (const sh of document.querySelectorAll('.sheet')) {
  let y0 = null, dy = 0;
  sh.addEventListener('pointerdown', e => {
    if (!e.target.closest('.grab, .shead, .sheet > div:nth-child(2)') || e.target.closest('button, input, select, textarea, a, label')) return;
    y0 = e.clientY; dy = 0; sh.style.transition = 'none'; try { sh.setPointerCapture(e.pointerId); } catch {}
  });
  sh.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); sh.style.transform = `translateY(${dy}px)`; });
  const end = () => { if (y0 == null) return; y0 = null; sh.style.transition = ''; sh.style.transform = ''; if (dy > 90) closeSheets(); };
  sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', end);
}

/* ---------- What she needs: breed type, size and life stage ---------- */
const ENERGY_HIGH = ['bordercollie', 'aussie', 'husky', 'malamute', 'springer', 'gsp', 'vizsla', 'weimaraner', 'dalmatian', 'jrt', 'lab', 'golden', 'gsd', 'boxer', 'doberman', 'labradoodle', 'cocker', 'basenji', 'samoyed', 'staffy', 'bullterrier'];
const ENERGY_LOW = ['frenchie', 'pug', 'bulldog', 'shihtzu', 'basset', 'chihuahua', 'maltese', 'pom', 'newfoundland', 'stbernard', 'dane', 'bichon', 'yorkie'];
function needsOf(d) {
  const ids = d.breeds || [], first = Breeds.byId[ids[0]] || {}, size = first.size || 'medium';
  const energy = ids.some(i => ENERGY_HIGH.includes(i)) ? 'high' : ids.every(i => ENERGY_LOW.includes(i)) && ids.length ? 'low' : 'moderate';
  const months = d.birthday ? ((Date.now() - d.birthday) / (30.44 * DAY)) : null;
  const seniorAt = { toy: 10, small: 10, medium: 8, large: 7, giant: 6 }[size] || 8, adultAt = size === 'giant' ? 18 : size === 'large' ? 15 : 12;
  const stage = months == null ? null : months < adultAt ? 'puppy' : months >= seniorAt * 12 ? 'senior' : 'adult';
  return { size, energy, stage, months, seniorAt, brachy: isBrachy(d), walkGoal: d.wgoal || (energy === 'high' ? 3 : 2), coat: String(first.coat || '') };
}
function lastWeight(c) { const ws = c.weights.slice().sort((a, b) => b.t - a.t); return ws[0] || null; }
function kcalRange(d, n) {
  const w = lastWeight(careOf(d)); if (!w) return null;
  const rer = 70 * Math.pow(w.kg, 0.75), f = n.stage === 'puppy' ? [2, 3] : n.stage === 'senior' ? [1.2, 1.4] : [1.4, 1.6];
  return [Math.round(rer * f[0] / 10) * 10, Math.round(rer * f[1] / 10) * 10, w.kg];
}
const BCS = [['Very thin', 'Ribs, spine and hip bones easy to see; no fat.'], ['Thin', 'Ribs easily felt with almost no fat; obvious waist.'], ['Ideal', 'Ribs easy to feel under a thin layer of fat; waist visible from above; tummy tucks up from the side.'], ['Overweight', 'Ribs hard to feel; waist barely visible; some fat over the back and tail base.'], ['Obese', 'Ribs can\'t be felt; no waist; tummy may sag; fat deposits.']];
function renderNeeds() {
  const d = activeDog(); if (!d) return; if ($('bhEntryT')) $('bhEntryT').textContent = `Why does ${d.name} do that?`; const c = careOf(d), n = needsOf(d), P = pron(d), L = lines(d);
  const wkWalks = c.log.filter(x => x.k === 'walk' && Date.now() - x.t < 7 * DAY).length;
  const ex = n.stage === 'puppy' ? `Short, gentle play and training spread through the day, building up slowly as ${P.subj} grows. Lots of sleep is normal.`
    : n.energy === 'high' ? `Breeds like ${P.obj} usually need well over an hour a day, often two, including off-lead running and brain games.`
    : n.energy === 'low' ? `Up to about an hour a day in short, easy walks.${n.brachy ? ` Flat-faced dogs tire and overheat quickly, so go at cooler times and stop if ${P.subj} pants heavily.` : ''}`
    : `About an hour a day, split into two or more walks, plus play.`;
  const senior = n.stage === 'senior' ? ` As a senior, keep ${P.obj} moving, but shorter and gentler.` : '';
  const kc = kcalRange(d, n), bcs = (c.bcs || []).slice().sort((a, b) => b.t - a.t)[0];
  const coat = /curl/i.test(n.coat) ? 'Brush every day or two and book a clip about every 6–8 weeks; curly coats mat fast.' : /double|thick|plush/i.test(n.coat) ? 'Brush a few times a week, daily when shedding.' : /long|silk|feather/i.test(n.coat) ? 'Brush most days to stop tangles.' : /wire|rough/i.test(n.coat) ? 'Brush weekly; wiry coats are often hand-stripped a few times a year.' : 'A quick brush once a week keeps the coat healthy.';
  const stageCard = !d.birthday ? { t: 'Life stage', b: `Add ${d.name}'s birthday and I'll guide you through each stage of ${P.pos} life.`, a: `<button class="pill" data-editdog="4">Add birthday</button>` }
    : n.stage === 'puppy' ? { t: `Puppy, ${ageText(d)}`, b: `The early weeks matter most: puppies are most open to new people, places and sounds until roughly 12–14 weeks, so gentle, positive introductions now pay off for life. Finish ${P.pos} vaccine course, keep training sessions to a few minutes, and give ${P.obj} plenty of rest and safe things to chew.`, a: '' }
    : n.stage === 'senior' ? { t: `Senior, ${ageText(d)}`, b: `Senior dogs are usually advised a vet check every six months. Watch for stiffness, weight changes, drinking more, and confusion or restlessness at night, and mention them early. Softer beds, ramps and shorter, more frequent walks help.`, a: '' }
    : { t: `Adult, ${ageText(d)}`, b: `Keeping ${P.obj} lean is the single biggest thing you control: in a lifelong study, Labradors fed to stay lean lived a median of about two years longer than their littermates. Yearly check-ups, daily teeth brushing and steady exercise do the rest.`, a: `<a class="src" href="https://doi.org/10.2460/javma.2002.220.1315">Kealy et al. 2002</a>` };
  const cards = [
    { k: 'stage', ic: 'star', ...stageCard },
    { k: 'ex', ic: 'walk', t: 'Exercise', b: ex + senior, a: `<span class="meter2"><b style="width:${Math.min(100, wkWalks / (n.walkGoal * 7) * 100)}%"></b></span><span class="small muted">${wkWalks} walk${wkWalks === 1 ? '' : 's'} logged this week${(() => { const m = c.log.filter(x => x.k === 'walk' && Date.now() - x.t < 7 * DAY).reduce((t, x) => t + (x.dur || 0), 0); return m ? `, ${m} minutes` : ''; })()} · aim for about ${n.walkGoal} a day</span>` },
    { k: 'food', ic: 'meal', t: 'Food', b: `${kc ? `At ${kc[2]} kg, ${d.name} probably needs roughly ${kc[0]}–${kc[1]} kcal a day (an estimate from ${P.pos} weight and life stage). ` : `Log ${P.pos} weight and I'll estimate ${P.pos} daily energy needs. `}Start from the pack's feeding guide, then adjust to keep ${P.obj} at an ideal body shape. Keep treats to about a tenth of ${P.pos} daily food.`, a: '', food: true },
    { k: 'body', ic: 'scale', t: 'Body shape', b: `Weight alone can mislead. Once a month, feel ${P.pos} ribs and look from above and the side. ${bcs ? `Last check: ${BCS[bcs.s][0].toLowerCase()}, ${fmtDate(bcs.t)}.` : ''}`, a: `<button class="pill" id="bcsBtn">Check ${P.pos} shape</button>` },
    { k: 'groom', ic: 'groom', t: 'Coat, nails and teeth', b: `${coat} Trim nails about every 3–4 weeks, or when you hear them click on the floor. Daily teeth brushing is the best home dental care.${n.brachy ? ` Wipe ${P.pos} face folds a few times a week and keep them dry.` : ''}`, a: '' },
    { k: 'mind', ic: 'play', t: 'Mind and play', b: `Dogs need to use their noses and brains as well as their legs. Daily sniffing time on walks, chews and food puzzles keep ${P.obj} content. ${L.log.play}`, a: '' }
  ];
  if ($('cFood')) $('cFoodHome').appendChild($('cFood'));
  $('ndList').innerHTML = cards.map(x => `<div class="card need n-${x.k}"><div class="nhead"><i>${icon(x.ic)}</i><h3>${esc(x.t)}</h3></div><p>${esc(x.b)}</p>${x.food ? '<div id="foodSlot"></div><button class="pill fsentry" data-foodcheck="dog">Scan a dog food</button>' : ''}${x.a ? `<div class="nact">${x.a}</div>` : ''}</div>`).join('');
  $('foodSlot').appendChild($('cFood'));
  $('ndSay').textContent = n.stage ? `Basics for a ${n.stage === 'puppy' ? 'puppy' : n.stage === 'senior' ? 'senior' : 'grown-up'} ${breedLine(d)}, based on ${P.pos} breed type, size and age. Your vet knows ${P.obj} best.` : `Basics for a ${breedLine(d)}, based on ${P.pos} breed type and size. Your vet knows ${P.obj} best.`;
}
document.addEventListener('click', e => {
  if (e.target.closest('#bcsBtn')) { const d = activeDog(); $('bcsOpts').innerHTML = BCS.map(([t, b], i) => `<button type="button" data-bcs="${i}"><b>${t}</b><span>${b}</span></button>`).join(''); openSheetById('bcsSheet'); return; }
  const b = e.target.closest('[data-bcs]'); if (b) {
    const d = activeDog(), c = careOf(d), s = +b.dataset.bcs; c.bcs = c.bcs || []; c.bcs.push({ t: Date.now(), s }); saveCare(d); closeSheets(); renderNeeds();
    toast(s === 2 ? `${lines(d).weight} And for the record: ideal.` : s < 2 ? `Looking a little thin. If it's new or ${pron(d).subj}'s eating normally, check with your vet.` : `A bit of extra padding. Cut treats first, then trim meals by about a tenth and recheck in a month. Your vet can set a target.`);
  }
  const ed = e.target.closest('[data-editdog]'); if (ed) { const d = activeDog(); if (d) openEditor(d, +ed.dataset.editdog); }
});

/* ---------- Today: three rings, a forgiving streak ---------- */
function ringsFor(d, t) {
  const c = careOf(d), s = day0(t), e = s + DAY, n = needsOf(d);
  const walks = c.log.filter(x => x.k === 'walk' && x.t >= s && x.t < e).length;
  // one-to-one time: play, training and grooming count in minutes; one check-in a day adds 5
  const inDay = x => x.t >= s && x.t < e, BOND_GOAL = 15;
  const bondMin = c.log.filter(x => inDay(x) && x.k === 'play').reduce((m, x) => m + (x.dur || 10), 0)
    + c.log.filter(x => inDay(x) && x.k === 'groom').reduce((m, x) => m + (x.dur || 5), 0)
    + c.trainLog.filter(x => inDay(x) && x.reps).length * 5
    + (S.readings.some(inDay) || S.readings.some(r => r.feedback && r.feedback.at >= s && r.feedback.at < e) ? 5 : 0);
  // daily care checklist: every meal, fresh water, any daily medication; nothing on the plan overdue
  const perDay = n.stage === 'puppy' ? 3 : 2, meals = c.log.filter(x => inDay(x) && x.k === 'meal' && x.what !== 'Treat' && x.what !== 'Chew').length, water = c.log.some(x => inDay(x) && x.k === 'water');
  const daily = c.items.filter(it => it.u === 'd'), medsDone = daily.filter(it => it.last && it.last >= s && it.last < e).length;
  const careParts = [Math.min(1, meals / perDay), water ? 1 : 0, ...daily.map((it, i) => i < medsDone ? 1 : 0)];
  const overdue = s === day0(Date.now()) && c.items.some(it => it.u !== 'd' && dueOf(it) < s);
  let careV = careParts.reduce((a, b) => a + b, 0) / careParts.length; if (overdue) careV = Math.min(careV, .75);
  const careLeft = [meals < perDay ? (meals === 0 ? 'meals' : 'next meal') : '', water ? '' : 'fresh water', medsDone < daily.length ? 'medication' : '', overdue ? 'overdue plan item' : ''].filter(Boolean);
  const careDone = Math.min(meals, perDay) + (water ? 1 : 0) + Math.min(medsDone, daily.length), careTotal = perDay + 1 + daily.length;
  return { walk: Math.min(1, walks / n.walkGoal), walks, goal: n.walkGoal, bond: Math.min(1, bondMin / BOND_GOAL), bondMin, bondGoal: BOND_GOAL, care: careV, careLeft, careDone, careTotal, meals, perDay, water, overdue };
}
function streakOf(d) {
  d.days = d.days || {}; const today = ymd(Date.now()); let sh = (d.prog && d.prog.shields) || 0;
  let n = 0, rest = {}, t = day0(Date.now()); const restLeft = () => 2 - (rest[ymd(t).slice(0, 7)] || 0);
  if (!d.days[today]) t -= DAY;
  for (let i = 0; i < 400; i++, t -= DAY) {
    const k = ymd(t);
    if (d.days[k]) { n++; continue; }
    const m = k.slice(0, 7); if ((rest[m] || 0) < 2 && n > 0) { rest[m] = (rest[m] || 0) + 1; continue; }
    if (n > 0 && sh > 0) { sh--; continue; }
    break;
  }
  return { n, restLeft: 2 - (rest[today.slice(0, 7)] || 0) };
}
const ringSVG = (r, cls) => { const C = 2 * Math.PI * 16; return `<svg viewBox="0 0 40 40" class="ring ${cls}"><circle cx="20" cy="20" r="16" class="bg"/>${r > 0 ? `<circle cx="20" cy="20" r="16" class="fg" stroke-dasharray="${(C * Math.min(1, r)).toFixed(1)} ${C.toFixed(1)}"/>` : ''}</svg>`; };
function renderToday() {
  const d = activeDog(); if (!d) return; const c = careOf(d), P = pron(d), R = ringsFor(d, Date.now()), g = game(S.readings, d);
  const all = R.walk >= 1 && R.bond >= 1 && R.care >= 1, key = ymd(Date.now());
  d.days = d.days || {};
  if (all && !d.days[key]) { d.days[key] = 1; Store.saveDog(d).catch(() => {}); const q = lines(d).quips; setTimeout(() => { typeInto($('hSay'), q[Math.floor(Math.random() * q.length)]); $('hHero').classList.remove('party'); void $('hHero').offsetWidth; $('hHero').classList.add('party'); reward('Walked, fed and played with', 200); buddyReact('party'); }, 300); }
  const st = streakOf(d);
  const tr = SKILLS.find(s => (c.train[s[0]] || {}).sessions && !(c.train[s[0]] || {}).done);
  const bondHint = tr ? `Five minutes of ${tr[1].toLowerCase()}, or film ${P.obj}` : `Film ${P.obj}${g.challenge && !g.challengeDoneToday ? ` during ${SITS[g.challenge].toLowerCase()}` : ''}, or start a trick`;
  if (!$('tdRingSvgs')) $('tdRings').innerHTML = '<div class="rings"><div id="tdRingSvgs"></div><button type="button" class="buddyw" id="tdBuddy"></button><div class="bfx" id="tdFx" aria-hidden="true"></div></div>';
  $('tdRingSvgs').innerHTML = ringSVG(R.walk, 'r1') + ringSVG(R.bond, 'r2') + ringSVG(R.care, 'r3');
  $('tdTitle').textContent = `${d.name}'s day`; mountBuddy(d); setMood(d);
  $('tdRows').innerHTML = [
    ['r1', 'Walks', `${R.walks}/${R.goal}`, R.walk >= 1 ? 'Done' : 'Tap Walk, or track one live', R.walk >= 1],
    ['r2', 'Bond', `${Math.min(R.bondMin, R.bondGoal)}/${R.bondGoal} min`, R.bond >= 1 ? 'Bonded. Officially.' : `${R.bondGoal - R.bondMin} more minutes of play, training or brushing`, R.bond >= 1, R.bond >= 1 ? '' : 'data-ag="log:play"'],
    ['r3', 'Care', R.overdue && R.care < 1 ? 'Overdue' : `${R.careDone}/${R.careTotal} tasks`, R.care >= 1 ? 'Fed, watered and up to date' : `Still to do: ${R.careLeft.join(', ')}`, R.care >= 1, R.care >= 1 ? '' : R.overdue ? 'data-go="care" data-pane="plan"' : !R.water ? 'data-ag="log:water"' : 'data-ag="log:meal"'],
  ].map(([cls, t, v, sub, ok, act]) => `<${act ? 'button' : 'div'} class="tleg ${cls}${ok ? ' ok' : ''}" ${act || ''} title="${esc(sub)}"><i>${ringSVG({ r1: R.walk, r2: R.bond, r3: R.care }[cls], 'mini')}</i><span>${t}</span><b>${esc(v)}</b></${act ? 'button' : 'div'}>`).join('');
  $('tdStreak').innerHTML = ''; $('hTreat').hidden = !treatReady(d); $('hBones').textContent = String(bonesOf(d)); renderGoalsCard(d);
}
document.addEventListener('click', e => { if (e.target.closest('[data-film]')) $('inVideo').click(); });

/* ---------- Training as a guided course: reps, success rate, when to move on ---------- */
let sess = null;
function trainStats(c, id) { return c.trainLog.filter(x => x.id === id && x.reps); }
function openSkillCourse(id) {
  const d = activeDog(), P = pron(d), c = careOf(d), sk = SKILLS.find(s => s[0] === id); if (!sk) return;
  skOpen = id; const t = c.train[id] || {}, st = t.done ? sk[2].length - 1 : (t.step || 0);
  const fill = x => x.replace(/\{s\}/g, P.subj).replace(/\{o\}/g, P.obj).replace(/\{p\}/g, P.pos);
  const hist = trainStats(c, id).filter(x => x.step === st).slice(-3), days = new Set(trainStats(c, id).map(x => ymd(x.t))).size;
  $('skTitle').textContent = sk[1];
  $('skMeta').textContent = t.done ? `Learned. Keep it sharp with a quick go now and then.` : `Step ${st + 1} of ${sk[2].length}${days ? ` · practised on ${days} day${days === 1 ? '' : 's'}` : ''}`;
  $('skSteps').innerHTML = sk[2].map((x, i) => `<li class="${i < st || t.done ? 'done' : i === st ? 'now' : ''}"><span>${i + 1}</span><p>${esc(fill(x))}</p></li>`).join('');
  $('skHist').innerHTML = hist.length ? hist.map(x => `<span class="${x.ok / x.reps >= 0.8 ? 'good' : x.ok / x.reps < 0.5 ? 'low' : ''}">${Math.round(x.ok / x.reps * 100)}%</span>`).join('') : '<span class="none">No sessions on this step yet</span>';
  const ready = hist.length >= 2 && hist.slice(-2).every(x => x.ok / x.reps >= 0.8), stuck = hist.length >= 2 && hist.slice(-2).every(x => x.ok / x.reps < 0.5);
  $('skAdvice').textContent = t.done ? '' : ready ? `${P.Subj}'s getting it right 8 times out of 10. Time for the next step.` : stuck ? `This step is too hard right now. Make it easier (quieter room, closer, bigger reward) or go back a step. That's normal.` : `Move on when ${P.subj} gets it right about 8 times in 10, two sessions running.`;
  $('skNext').hidden = !!t.done; $('skNext').classList.toggle('dark', ready); $('skBack').hidden = !stuck || st === 0;
  $('skNext').textContent = st >= sk[2].length - 1 ? `${P.Subj}'s got it` : 'Next step';
  $('skCue').value = t.cue || '';
  $('skPanel').hidden = true; $('skStart').hidden = !!t.done && false;
  sess = null; openSheetById('skSheet');
}
function sessPaint() { if (!sess) return; const tot = sess.ok + sess.miss; $('skOk').textContent = sess.ok; $('skMiss').textContent = sess.miss; $('skRate').textContent = tot ? `${Math.round(sess.ok / tot * 100)}% right` : 'Tap after each go'; const s = Math.floor((Date.now() - sess.t0) / 1000); $('skTime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${s >= 300 ? ' · time to stop on a win' : ''}`; }
$('skStart').addEventListener('click', () => { sess = { t0: Date.now(), ok: 0, miss: 0 }; $('skPanel').hidden = false; $('skStart').hidden = true; sessPaint(); clearInterval(sessPaint.t); sessPaint.t = setInterval(sessPaint, 1000); });
$('skOkB').addEventListener('click', () => { if (sess) { sess.ok++; sessPaint(); $('skClick').dispatchEvent(new PointerEvent('pointerdown')); } });
$('skMissB').addEventListener('click', () => { if (sess) { sess.miss++; sessPaint(); } });
$('skEnd').addEventListener('click', () => {
  clearInterval(sessPaint.t); if (!sess) return; const d = activeDog(), c = careOf(d), tot = sess.ok + sess.miss;
  const t = c.train[skOpen] || (c.train[skOpen] = { step: 0, sessions: 0 });
  if (tot) { t.sessions++; t.last = Date.now(); c.trainLog.push({ t: t.last, id: skOpen, step: t.step || 0, ok: sess.ok, reps: tot, mins: Math.round((Date.now() - sess.t0) / 60000) }); saveCare(d); toast(`${lines(d).train} ${Math.round(sess.ok / tot * 100)}% right this time.`); }
  sess = null; renderCare(); if (curView === 'home') renderHome(); openSkillCourse(skOpen);
});
$('skBack').addEventListener('click', () => { const d = activeDog(), c = careOf(d), t = c.train[skOpen]; if (t && t.step > 0) { t.step--; saveCare(d); openSkillCourse(skOpen); } });
$('skCue').addEventListener('change', () => { const d = activeDog(), c = careOf(d); const t = c.train[skOpen] || (c.train[skOpen] = { step: 0, sessions: 0 }); t.cue = $('skCue').value; saveCare(d); toast(t.cue ? `Practise ${t.cue.toLowerCase()}. Tying it to something you already do makes it stick.` : 'Cleared.'); });


/* ---------- Food check: scan a dog food or a human food ---------- */
// Ingredients known to be toxic to dogs (RSPCA, Kennel Club, Cornell). Checked in code so a model can never talk them down.
const TOXIC = [
  [/\b(chocolate|cocoa|cacao)\b/i, 'Chocolate or cocoa', 'Contains theobromine, which dogs can\'t process. The darker the chocolate, the more dangerous.'],
  [/\b(xylitol|birch sugar|e ?967)\b/i, 'Xylitol (birch sugar)', 'Can cause a dangerous drop in blood sugar and liver damage, even in small amounts.'],
  [/\b(grapes?|raisins?|sultanas?|currants?)\b/i, 'Grapes, raisins, sultanas or currants', 'Linked to sudden kidney failure. There\'s no known safe amount.'],
  [/\b(onions?|garlic|leeks?|chives?|shallots?|allium)\b/i, 'Onion, garlic or relatives', 'Damage red blood cells. Powders and dried forms are concentrated.'],
  [/\bmacadamia/i, 'Macadamia nuts', 'Can cause weakness, tremors and a high temperature.'],
  [/\b(alcohol|ethanol|wine|beer|rum|brandy|vodka|whisk(e)?y|gin|liqueur|cider)\b/i, 'Alcohol', 'Toxic to dogs even in small amounts.'],
  [/\b(caffeine|coffee|espresso|guarana|energy drink)\b/i, 'Caffeine', 'A stimulant dogs handle badly: restlessness, a racing heart, tremors.'],
  [/\bhops?\b/i, 'Hops', 'Can trigger a dangerous rise in body temperature.']
];
const UPSET = [
  [/\bnutmeg\b/i, 'Nutmeg', 'Harmful in larger amounts; a little in a baked good is usually a stomach-upset risk rather than poisoning.'],
  [/\b(sorbitol|maltitol|mannitol|isomalt|erythritol|sweeteners?)\b/i, 'Sugar alcohols or sweeteners', 'Often cause diarrhoea. Check the sweetener isn\'t xylitol.'],
  [/\b(chill?i|cayenne|jalape|habanero|hot sauce|sriracha)\b/i, 'Chilli', 'Spicy food can upset the stomach.'],
  [/\b(milk|cream|cheese|butter|lactose|whey)\b/i, 'Dairy', 'Many adult dogs digest lactose poorly; small amounts are usually fine, more can cause diarrhoea.'],
  [/\bavocado\b/i, 'Avocado', 'Mostly a risk to other animals, but the stone and skin can cause blockages and upset stomachs.']
];
const ALLERGENS = ['chicken', 'beef', 'lamb', 'pork', 'fish', 'salmon', 'egg', 'dairy', 'milk', 'wheat', 'gluten', 'soy', 'soya', 'corn', 'maize', 'rice', 'turkey', 'duck'];
function allergyHits(d, text) {
  const cond = String(careOf(d).record.conditions || '').toLowerCase(), t = String(text || '').toLowerCase();
  return ALLERGENS.filter(a => cond.includes(a) && new RegExp('\\b' + a).test(t));
}
let fsMode = 'dog', fsLast = null;
function fsSetMode(m) { fsMode = m; for (const b of $('fsMode').children) b.setAttribute('aria-pressed', String(b.dataset.m === m)); $('fsHint').textContent = m === 'dog' ? `Scan or photograph ${activeDog() ? activeDog().name + '\'s' : 'a'} food: I'll rate it and work out how much to give.` : `About to share a snack? Scan it and I'll check for anything toxic or likely to upset ${activeDog() ? pron(activeDog()).pos : 'their'} stomach.`; }
function openFoodCheck(mode) { if (!activeDog()) return openEditor(null); fsSetMode(mode || fsMode); $('fsOut').innerHTML = ''; $('fsCode').value = ''; openSheetById('fsSheet'); }
$('scanBtn').addEventListener('click', () => openFoodCheck());
$('fsMode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { fsSetMode(b.dataset.m); $('fsOut').innerHTML = ''; } });
document.addEventListener('click', e => { const b = e.target.closest('[data-foodcheck]'); if (b) openFoodCheck(b.dataset.foodcheck); });
function fsBusy(t) { $('fsOut').innerHTML = `<div class="fsbusy"><i></i>${esc(t)}</div>`; }
let zxP = null;
function loadZx() { return zxP || (zxP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'zxing.min.js?v=202612191802'; s.onload = () => res(window.ZXDecode); s.onerror = () => { zxP = null; rej(new Error('Barcode reader didn\'t load.')); }; document.head.appendChild(s); })); }
async function readBarcode(file) {
  if ('BarcodeDetector' in window) {
    try { const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] }); const bmp = await createImageBitmap(file); const r = await det.detect(bmp); if (r[0]) return r[0].rawValue; } catch {}
  }
  const decode = await loadZx();
  for (const size of [1400, 900, 2000]) {
    const cv = await fileToCanvas(file, size); const g = cv.getContext('2d');
    for (let rot = 0; rot < 2; rot++) {
      let c2 = cv;
      if (rot) { c2 = document.createElement('canvas'); c2.width = cv.height; c2.height = cv.width; const g2 = c2.getContext('2d'); g2.translate(c2.width, 0); g2.rotate(Math.PI / 2); g2.drawImage(cv, 0, 0); }
      const px = c2.getContext('2d').getImageData(0, 0, c2.width, c2.height);
      const code = decode(px.data, c2.width, c2.height); if (code) return code;
    }
  }
  return null;
}
async function lookupProduct(code) {
  const hosts = fsMode === 'dog' ? ['world.openpetfoodfacts.org', 'world.openfoodfacts.org'] : ['world.openfoodfacts.org', 'world.openpetfoodfacts.org'];
  for (const h of hosts) {
    try {
      const r = await withTimeout(fetch(`https://${h}/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,ingredients_text,ingredients_text_en,nutriments,image_front_small_url,categories_tags,quantity`), 9000, 'lookup');
      const j = await r.json(); if (j && j.status === 1 && j.product) return { ...j.product, code, src: h.includes('pet') ? 'Open Pet Food Facts' : 'Open Food Facts' };
    } catch {}
  }
  return null;
}
$('fsBar').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  fsBusy('Reading the barcode…');
  try {
    const code = await readBarcode(f);
    if (!code) { $('fsOut').innerHTML = `<div class="fsmsg"><b>I couldn't read that barcode.</b><p>Try again closer, flat and in good light, or photograph the ingredients and analysis panel instead.</p></div>`; return; }
    await fromBarcode(code);
  } catch (er) { $('fsOut').innerHTML = `<div class="fsmsg"><b>${esc((er && er.message) || 'Something went wrong.')}</b></div>`; }
});
$('fsGo').addEventListener('click', () => { const c = $('fsCode').value.replace(/\D/g, ''); if (c.length >= 8) fromBarcode(c); else toast('Type the numbers under the barcode. All of them. Sorry.'); });
async function fromBarcode(code) {
  fsBusy(`Looking up ${code}…`);
  const p = await lookupProduct(code);
  const ingr = p && (p.ingredients_text_en || p.ingredients_text);
  if (!p || !ingr) { $('fsOut').innerHTML = `<div class="fsmsg"><b>${p ? `Found ${esc(p.product_name || 'it')}, but not its ingredients.` : 'That product isn\'t in the open food databases yet.'}</b><p>Photograph the ingredients${fsMode === 'dog' ? ' and the analytical constituents panel' : ''} and I'll read them instead.</p><label class="btn dark wide" for="fsLabel">Photograph the label</label></div>`; return; }
  const n = p.nutriments || {};
  await analyse({ name: [p.brands, p.product_name].filter(Boolean).join(' '), ingredients: ingr, kcal100: +n['energy-kcal_100g'] || null, protein: +n.proteins_100g || null, fat: +n.fat_100g || null, fibre: +n.fiber_100g || null, ash: +n.ash_100g || null, moisture: +n.water_100g || null, salt: +n.salt_100g || null, sugar: +n.sugars_100g || null, img: p.image_front_small_url || '', source: `${p.src}, barcode ${code}` });
}
$('fsLabel').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const d = activeDog();
  fsBusy('Reading the label…');
  try {
    const cv = await fileToCanvas(f, 1600); const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85));
    const { text } = await ask(`Read this food packaging photo. Copy ONLY what is printed; never guess. Reply with ONLY JSON:
{"name":"brand and product or null","ingredients":"the full ingredients list as printed, or null","kcal_per_100g":null,"protein_pct":null,"fat_pct":null,"fibre_pct":null,"ash_pct":null,"moisture_pct":null,"salt_g_per_100g":null,"sugar_g_per_100g":null,"complementary":"true if it says complementary/treat/snack, false if complete, null if not stated","feeding_guide":"the feeding guide as printed, short, or null"}
Convert kJ to kcal only if kcal isn't printed (divide by 4.184). Percentages are the analytical constituents.`, [blob], { tier: 'sonnet', maxTokens: 900 });
    const j = repairJson(text) || {};
    if (!j.ingredients) { $('fsOut').innerHTML = `<div class="fsmsg"><b>I couldn't find an ingredients list in that photo.</b><p>Get the whole ingredients panel in frame, flat and sharp.</p></div>`; return; }
    await analyse({ name: j.name || 'This food', ingredients: j.ingredients, kcal100: +j.kcal_per_100g || null, protein: +j.protein_pct || null, fat: +j.fat_pct || null, fibre: +j.fibre_pct || null, ash: +j.ash_pct || null, moisture: +j.moisture_pct || null, salt: +j.salt_g_per_100g || null, sugar: +j.sugar_g_per_100g || null, complementary: j.complementary, guide: j.feeding_guide, source: 'Read from your photo of the label' });
  } catch (er) { $('fsOut').innerHTML = `<div class="fsmsg"><b>${esc((er && er.message) || 'Couldn\'t read that just now.')}</b></div>`; }
});
// Energy per 100 g: the label if printed, otherwise modified Atwater factors from the analysis (the standard pet-food method).
function energyOf(p) {
  if (p.kcal100 > 0) return { kcal: p.kcal100, est: false };
  if (p.protein == null || p.fat == null) return null;
  const moist = p.moisture != null ? p.moisture : 10, ash = p.ash != null ? p.ash : 7, fib = p.fibre != null ? p.fibre : 3;
  const nfe = Math.max(0, 100 - p.protein - p.fat - fib - moist - ash);
  return { kcal: Math.round(3.5 * p.protein + 8.5 * p.fat + 3.5 * nfe), est: true };
}
const BCS_EXCESS = { 3: 0.15, 4: 0.35 }; // overweight ≈ BCS 6–7, obese ≈ 8–9; each point above ideal ≈ 10% (Cornell)
function feedingPlan(d, kcal100) {
  const c = careOf(d), w = lastWeight(c), n = needsOf(d); if (!w) return { needWeight: true };
  const rer = kg => 70 * Math.pow(kg, 0.75);
  const f = n.stage === 'puppy' ? null : n.stage === 'senior' ? [1.2, 1.4] : [1.4, 1.6];
  const out = { kg: w.kg, kcal100 };
  if (f) { const lo = rer(w.kg) * f[0], hi = rer(w.kg) * f[1]; out.keep = [Math.round(lo / kcal100 * 100), Math.round(hi / kcal100 * 100)]; out.keepK = [Math.round(lo), Math.round(hi)]; }
  const b = (c.bcs || []).slice().sort((x, y) => y.t - x.t)[0]; out.bcs = b ? b.s : null;
  if (b && BCS_EXCESS[b.s] && n.stage !== 'puppy') {
    const ideal = w.kg / (1 + BCS_EXCESS[b.s]), k = rer(ideal);
    out.lose = Math.round(k / kcal100 * 100); out.loseK = Math.round(k); out.ideal = Math.round(ideal * 10) / 10;
    out.weekly = [Math.round(w.kg * 10) / 1000, Math.round(w.kg * 20) / 1000]; out.weeks = [Math.ceil((w.kg - ideal) / (w.kg * 0.02)), Math.ceil((w.kg - ideal) / (w.kg * 0.01))];
  }
  return out;
}
async function analyse(p) {
  const d = activeDog(), P = pron(d), L = lines(d);
  const text = `${p.name} ${p.ingredients}`.replace(/\b(black|red|white) ?currants?\b/gi, 'berries');
  if (fsMode === 'human') {
    const bad = TOXIC.filter(([re]) => re.test(text)), meh = UPSET.filter(([re]) => re.test(text));
    if (p.fat > 20) meh.push([null, 'High in fat', `${Math.round(p.fat)} g per 100 g. Rich food can upset the stomach and, in some dogs, trigger pancreatitis.`]);
    if (p.salt > 1.5) meh.push([null, 'Very salty', `${p.salt} g salt per 100 g.`]);
    if (p.sugar > 20) meh.push([null, 'Very sugary', `${Math.round(p.sugar)} g sugar per 100 g. No benefit to ${P.obj}.`]);
    const al = allergyHits(d, text); for (const a of al) meh.unshift([null, `Contains ${a}`, `You've noted ${a} in ${P.pos} allergies.`]);
    const verdict = bad.length ? 'no' : meh.length ? 'careful' : 'ok';
    const head = verdict === 'no' ? `Don't give this to ${d.name}.` : verdict === 'careful' ? `Only a tiny taste, if at all.` : `Nothing toxic found. Fine as a small, occasional treat.`;
    $('fsOut').innerHTML = `<div class="fsres ${verdict}"><div class="fsv"><b>${esc(head)}</b><span>${esc(p.name)}</span></div>
${bad.map(([, t, w]) => `<div class="fsi bad"><b>${esc(t)}</b><p>${esc(w)}</p></div>`).join('')}${meh.map(([, t, w]) => `<div class="fsi"><b>${esc(t)}</b><p>${esc(w)}</p></div>`).join('')}
${bad.length ? `<div class="redflag"><b>If ${P.subj}'s already eaten some</b>Call your vet or an animal poison line now, with the packet in hand: how much, and when. Don't wait for symptoms.</div>` : ''}
<p class="fsai" id="fsAi"></p><p class="small muted">Checked against known dog toxins (RSPCA, The Kennel Club, Cornell). Source: ${esc(p.source)}. Ingredient lists can be incomplete; if in doubt, don't share.</p></div>`;
    fsSave(d, { mode: 'human', name: p.name, verdict });
    try {
      const { text: t } = await ask(`A dog owner wants to share this human food with ${d.name}, a ${breedLine(d)}${careOf(d).record.conditions ? ` (owner notes: ${careOf(d).record.conditions})` : ''}. Product: ${p.name}. Ingredients: ${p.ingredients}.
Already flagged by a fixed safety list: ${[...bad, ...meh].map(x => x[1]).join(', ') || 'nothing'}. Never say a flagged toxic ingredient is fine.
In 1-2 short sentences of plain English, add anything else useful (e.g. a cooked bone risk, a choking hazard, or that the plain version would be fine). If nothing to add, reply exactly: none`, [], { tier: 'haiku', maxTokens: 120 });
      const s = String(t || '').trim(); if (s && !/^none\.?$/i.test(s) && $('fsAi')) $('fsAi').textContent = s;
    } catch {}
    return;
  }
  // dog food
  const en = energyOf(p);
  let q = null;
  try {
    const { text: t } = await ask(`You're a veterinary-nutrition-literate assistant rating a dog food for ${d.name}: ${breedLine(d)}, ${needsOf(d).stage || 'adult'}${careOf(d).record.conditions ? `, owner notes: ${careOf(d).record.conditions}` : ''}.
Food: ${p.name}. Ingredients: ${p.ingredients}. Analysis per 100 g: protein ${p.protein ?? '?'}%, fat ${p.fat ?? '?'}%, fibre ${p.fibre ?? '?'}%, moisture ${p.moisture ?? '?'}%. ${p.complementary != null ? `Label says complementary: ${p.complementary}.` : ''}
Judge only on evidence-based points (WSAVA guidance): whether it's a complete food for this life stage, a named animal protein near the top, sensible fat for the dog's size and life stage, sugars or salt added, artificial colours, and anything in the owner's notes it conflicts with. Don't penalise grains or by-products without reason; avoid marketing myths.
Reply ONLY JSON: {"complete":true|false|null,"rating":"good|okay|poor","summary":"2 plain sentences","good":["<=3 short points"],"watch":["<=3 short points"]}`, [], { tier: 'sonnet', maxTokens: 500 });
    q = repairJson(t);
  } catch {}
  const plan = en && (q ? q.complete !== false : p.complementary !== true) ? feedingPlan(d, en.kcal) : null;
  const al = allergyHits(d, text);
  const rating = q && q.rating ? q.rating : 'unrated';
  const head = { good: `A good food for ${d.name}.`, okay: `An okay food for ${d.name}.`, poor: `Not a great food for ${d.name}.`, unrated: p.name }[rating];
  let feed = '';
  if (q && q.complete === false) feed = `<div class="fsi"><b>This is a treat or topper, not a complete food</b><p>Count it in the 10% of daily calories that can come from treats.</p></div>`;
  else if (!en) feed = `<div class="fsi"><b>I can't work out amounts yet</b><p>The energy (kcal) or analysis panel isn't available. Photograph the analytical constituents and I'll calculate it.</p></div>`;
  else if (plan && plan.needWeight) feed = `<div class="fsi"><b>Log ${P.pos} weight for daily amounts</b><p>This food has about ${en.kcal} kcal per 100 g${en.est ? ' (estimated from the analysis)' : ''}.</p><button class="pill" data-go="care" data-pane="health">Add weight</button></div>`;
  else if (plan) {
    feed = `<div class="fsfeed">${plan.keep ? `<div><span>To stay at ${plan.kg} kg</span><b>${plan.keep[0]}–${plan.keep[1]} g a day</b><small>${plan.keepK[0]}–${plan.keepK[1]} kcal</small></div>` : `<div><span>Puppies</span><b>Follow the pack</b><small>Growing dogs' needs change week to week; your vet can confirm.</small></div>`}
${plan.lose ? `<div class="lose"><span>To lose weight safely</span><b>${plan.lose} g a day</b><small>${plan.loseK} kcal, aiming for about ${plan.ideal} kg, losing ${Math.round(plan.weekly[0] * 1000)}–${Math.round(plan.weekly[1] * 1000)} g a week (1–2%), roughly ${plan.weeks[0]}–${plan.weeks[1]} weeks</small></div>` : `<div class="lose muted"><span>To lose weight</span><b>${plan.bcs === 2 ? 'Not needed' : 'Check her shape first'.replace('her', P.pos)}</b><small>${plan.bcs === 2 ? `${P.Subj} was an ideal shape at the last check.` : `Do the body-shape check so I can estimate ${P.pos} ideal weight.`}</small>${plan.bcs == null ? '<button class="pill" id="bcsBtn">Check shape</button>' : ''}</div>`}</div>
<p class="small muted">${en.kcal} kcal per 100 g${en.est ? ', estimated from the analysis' : ', from the label'}. Split across meals; include treats in the total. Weigh food rather than using a scoop, recheck weight every 2–4 weeks, and see your vet before a weight-loss plan, especially if ${P.subj} has a health condition. Method: AAHA weight-management guidelines.</p>`;
  }
  $('fsOut').innerHTML = `<div class="fsres ${rating}">${p.img ? `<img class="fsimg" src="${esc(httpsOnly(p.img))}" alt="">` : ''}<div class="fsv"><b>${esc(head)}</b><span>${esc(p.name)}</span></div>
${q && q.summary ? `<p>${esc(q.summary)}</p>` : ''}
${al.map(a => `<div class="fsi bad"><b>Contains ${esc(a)}</b><p>You've noted ${esc(a)} in ${P.pos} allergies.</p></div>`).join('')}
${q && (q.good || []).length ? `<div class="fslist good">${q.good.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}${q && (q.watch || []).length ? `<div class="fslist watch">${q.watch.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
${feed}
${plan && plan.keep ? `<button class="btn dark wide" id="fsUse">Make this ${P.pos} food</button>` : ''}
<p class="small muted">Source: ${esc(p.source)}.</p></div>`;
  fsLast = { p, plan, en };
  fsSave(d, { mode: 'dog', name: p.name, verdict: rating });
}
document.addEventListener('click', e => {
  if (!e.target.closest('#fsUse') || !fsLast) return;
  const d = activeDog(), c = careOf(d), pl = fsLast.plan;
  const g = pl.lose || Math.round((pl.keep[0] + pl.keep[1]) / 2);
  const prevF = c.food || {};
  c.food = { ...prevF, name: fsLast.p.name, gPerDay: g, kcal100: fsLast.en.kcal, opened: prevF.opened || Date.now(), bagKg: prevF.bagKg || 0 };
  if (prevF.name && fsLast.p.name && prevF.name.toLowerCase() !== String(fsLast.p.name).toLowerCase()) { c.food.switched = Date.now(); c.food.prev = prevF.name; }
  saveCare(d); closeSheets(); renderCare(); renderHome();
  toast(`${g} g a day it is.${c.food.bagKg ? '' : ' Add the bag size and I\'ll tell you when it runs out.'}`, c.food.bagKg ? null : () => { showTab('care'); setPane('needs'); $('cFood').click(); }, 'Add it');
});
function fsSave(d, x) { const c = careOf(d); c.checks = c.checks || []; c.checks.push({ t: Date.now(), ...x }); c.checks = c.checks.slice(-100); saveCare(d); }

/* ---------- Walk forecast: hour by hour, rated for this dog ---------- */
const WMO = c => c === 0 ? ['Clear', 'sun'] : c <= 2 ? ['Partly cloudy', 'part'] : c === 3 ? ['Cloudy', 'cloud'] : c <= 48 ? ['Fog', 'fog'] : c <= 57 ? ['Drizzle', 'rain'] : c <= 67 ? ['Rain', 'rain'] : c <= 77 ? ['Snow', 'snow'] : c <= 82 ? ['Showers', 'rain'] : c <= 86 ? ['Snow showers', 'snow'] : ['Thunderstorm', 'storm'];
const WXI = {
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  part: '<path d="M8 4.5v1.5M3.5 9H5M4.8 5.8l1 1M11.2 5.8l-1 1"/><path d="M5.6 11.5A3.4 3.4 0 1 1 11.6 8"/><path d="M8.5 19h9a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1.2A2.9 2.9 0 0 0 8.5 19z"/>',
  cloud: '<path d="M7 19h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 19z"/>',
  fog: '<path d="M4 9h16M3 13h18M5 17h14"/>',
  rain: '<path d="M7 15h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 15z"/><path d="M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5"/>',
  snow: '<path d="M7 14h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 14z"/><path d="M8 18h.01M12 19h.01M16 18h.01M10 21h.01M14 21h.01" stroke-width="3"/>',
  storm: '<path d="M7 14h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 14z"/><path d="M12.5 14l-2 3.5h3l-2 3.5"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>'
};
const wxIcon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WXI[k] || WXI.cloud}</svg>`;
const COLD_SENSITIVE = ['chihuahua', 'whippet', 'greyhound', 'lurcher', 'frenchie', 'pug', 'boston', 'dachshund', 'yorkie', 'maltese', 'pom', 'basenji', 'vizsla', 'weimaraner', 'dalmatian', 'boxer', 'staffy', 'bullterrier', 'doberman', 'jrt'];
// Thresholds are the app's caution settings, stricter for flat-faced breeds (higher heatstroke risk in UK vet records) and for small or short-coated dogs in the cold.
function wxLimits(d) {
  const n = needsOf(d), brachy = n.brachy, coldy = (d.breeds || []).some(b => COLD_SENSITIVE.includes(b)) || n.size === 'toy';
  return { warm: brachy ? 19 : 23, hot: brachy ? 22 : 27, cool: coldy ? 4 : -2, cold: coldy ? -2 : -8, brachy, coldy };
}
function rateHour(d, h) {
  const L = wxLimits(d), t = h.feels != null ? h.feels : h.temp, [lab, ic] = WMO(h.code); let s = 3; const why = [];
  if (h.code >= 95) { s = 0; why.push('thunderstorm'); }
  if (t >= L.hot) { s = 0; why.push(`${Math.round(t)}°: too hot${L.brachy ? ' for a flat-faced dog' : ''}`); } else if (t >= L.warm) { s = Math.min(s, 1); why.push(`${Math.round(t)}°: warm, keep it short and shady`); }
  if (t <= L.cold) { s = Math.min(s, 0); why.push(`${Math.round(t)}°: very cold`); } else if (t <= L.cool) { s = Math.min(s, 1); why.push(`${Math.round(t)}°: chilly${L.coldy ? ', coat on' : ''}`); }
  if (h.pp >= 70 || h.rain >= 1.5) { s = Math.min(s, 1); why.push('likely rain'); } else if (h.pp >= 40) { s = Math.min(s, 2); why.push('chance of showers'); }
  if (h.wind >= 45) { s = Math.min(s, 1); why.push('very windy'); } else if (h.wind >= 30) { s = Math.min(s, 2); why.push('windy'); }
  if (!h.day) { s = Math.min(s, 2); why.push('dark: wear something reflective'); }
  if (h.uv >= 6 && t >= 20) why.push('pavements may be hot: test with your hand');
  return { s, why, lab, ic: !h.day && ic === 'sun' ? 'moon' : ic, t: Math.round(h.temp) };
}
async function refreshWeather(force) {
  const geo = store.get('geo', null); if (!geo) return;
  const old = store.get('wx2', null); if (!force && old && Date.now() - old.at < 3600000 && old.lat === geo.lat) return;
  try {
    const r = await withTimeout(fetch(`https://api.open-meteo.com/v1/forecast?latitude=${geo.lat}&longitude=${geo.lon}&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,uv_index,is_day&daily=sunrise,sunset,temperature_2m_max&timezone=auto&forecast_days=2`), 9000, 'weather');
    const j = await r.json(); if (!j.hourly) throw new Error('no forecast');
    const H = j.hourly, hours = H.time.map((tm, i) => ({ t: new Date(tm).getTime(), temp: H.temperature_2m[i], feels: H.apparent_temperature[i], pp: H.precipitation_probability[i] || 0, rain: H.precipitation[i] || 0, code: H.weather_code[i], wind: H.wind_speed_10m[i] || 0, uv: H.uv_index[i] || 0, day: !!H.is_day[i] }));
    store.set('wx2', { at: Date.now(), lat: geo.lat, hours, sunset: j.daily.sunset.map(x => new Date(x).getTime()), sunrise: j.daily.sunrise.map(x => new Date(x).getTime()) });
    const now = hours.find(h => h.t >= Date.now() - 3600000) || hours[0];
    store.set('wx', { at: Date.now(), now: now.temp, max: Math.max(...hours.filter(h => h.t < day0(Date.now()) + DAY).map(h => h.temp)) });
    if (curView === 'home') renderHome();
  } catch { if (force) toast('Couldn\'t get the forecast just now. Try again in a bit.'); }
}
function bestWindow(d, hours, from, to) {
  const rs = hours.filter(h => h.t >= from && h.t < to && new Date(h.t).getHours() >= 6 && new Date(h.t).getHours() <= 21).map(h => ({ h, r: rateHour(d, h) }));
  if (!rs.length) return null;
  const top = Math.max(...rs.map(x => x.r.s)); let best = null, cur = null;
  for (const x of rs) { if (x.r.s === top) { cur = cur ? { ...cur, end: x.h.t } : { start: x.h.t, end: x.h.t, s: top, temp: x.r.t, lab: x.r.lab }; if (!best || cur.end - cur.start > best.end - best.start) best = cur; } else cur = null; }
  return best;
}
const hh = t => { const s = new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); return /[ap]\.?\s?m/i.test(s) ? s.replace(':00', '') : s; };
Object.assign(LINES.sass, { wx: w => `Best walk: ${w}. I'll be by the door.`, wxBad: 'It\'s grim out there all day. Short loo trips only. I\'m not negotiating.' });
Object.assign(LINES.posh, { wx: w => `I shall promenade ${w}. Do be ready.`, wxBad: 'Frightful weather. Brief outings only, I think.' });
Object.assign(LINES.drama, { wx: w => `${w} is THE moment for a walk. Don't you dare miss it!`, wxBad: 'The weather is a TRAGEDY today. Quick ones only!' });
Object.assign(LINES.sweet, { wx: w => `${w} looks lovely for a walk together.`, wxBad: 'Not a nice day out. Short walks and cuddles, maybe?' });
Object.assign(LINES.goof, { wx: w => `${w}! Walk o'clock! Bring treats!`, wxBad: 'Bad weather. Indoor zoomies it is!' });
Object.assign(LINES.dark, { wx: w => `Best walk: ${w}. I don\'t repeat myself.`, wxBad: 'The weather has chosen violence today. Quick trips only.' });
Object.assign(LINES.chill, { wx: w => `${w} looks nice for a stroll. No rush.`, wxBad: 'Rough out there. Quick trips, then nap.' });
let fcDay = 0;
function renderForecast() {
  const d = activeDog(), el = $('hFc'); if (!d) { el.hidden = true; return; }
  const geo = store.get('geo', null), wx = store.get('wx2', null);
  el.hidden = false;
  if (!geo) {
    el.innerHTML = `<div class="head"><h3 style="margin:0">Walk forecast</h3></div><p class="small muted" style="margin:6px 0 12px">The best times to get out today, rated for ${esc(d.name)}: heat, cold, rain, wind and daylight.</p>
<div class="row2">${!inClaude && navigator.geolocation ? '<button class="btn dark" id="fcGeo">Use my location</button>' : ''}<button class="btn${inClaude || !navigator.geolocation ? ' dark' : ''}" id="fcTownBtn">Enter a town</button></div>
<div class="fctown" id="fcTownRow" hidden><input id="fcTown" type="text" placeholder="e.g. Dublin" autocomplete="off"><button class="btn" id="fcTownGo">Find</button></div>
<p class="small muted" style="margin:10px 0 0">Forecasts from Open-Meteo. Only a rounded location is sent.</p>`;
    return;
  }
  if (!wx || !wx.hours) { el.innerHTML = `<div class="head"><h3 style="margin:0">Walk forecast</h3></div><div class="fsbusy"><i></i>Getting the forecast…</div>`; refreshWeather(); return; }
  const L = lines(d), now = Date.now(), t0 = day0(now);
  const strip = wx.hours.filter(h => h.t >= now - 3600000).slice(0, 12).map(h => ({ h, r: rateHour(d, h) }));
  const cur = strip[0];
  const from = fcDay ? t0 + DAY : now - 3600000, to = fcDay ? t0 + 2 * DAY : t0 + DAY;
  const bw = bestWindow(d, wx.hours, from, to), dayHours = wx.hours.filter(h => h.t >= from && h.t < to).map(h => rateHour(d, h));
  const allBad = dayHours.length && dayHours.every(r => r.s <= 1);
  const win = bw ? `${fcDay ? 'tomorrow ' : ''}${bw.start === bw.end ? 'around ' + hh(bw.start) : `${hh(bw.start)}–${hh(bw.end + 3600000)}`}` : '';
  const line = allBad ? L.wxBad : bw ? L.wx(win) : (fcDay ? 'No forecast for tomorrow yet.' : 'The day\'s nearly done. Check tomorrow.');
  const ss = (wx.sunset || [])[fcDay];
  const notes = [...new Set(dayHours.filter(r => r.s <= 1).flatMap(r => r.why).map(w => w.replace(/^-?\d+°: /, '')))].slice(0, 3);
  const SC = ['Avoid', 'Not great', 'Good', 'Great'];
  el.innerHTML = `<div class="head"><h3 style="margin:0">Walk forecast</h3><div class="seg2 mini" id="fcSeg"><button data-fd="0" aria-pressed="${!fcDay}">Today</button><button data-fd="1" aria-pressed="${!!fcDay}">Tomorrow</button></div></div>
${cur ? `<div class="fcnow"><i>${wxIcon(cur.r.ic)}</i><div><b>${cur.r.t}°</b><span>${esc(cur.r.lab)}${cur.h.feels != null && Math.round(cur.h.feels) !== cur.r.t ? `, feels ${Math.round(cur.h.feels)}°` : ''} · ${esc(SC[cur.r.s].toLowerCase())} for a walk now</span></div></div>` : ''}
<p class="fcline">${esc(line)}</p>
<div class="fcstrip">${strip.map(({ h, r }) => `<div class="s${r.s}" title="${esc(SC[r.s])}${r.why.length ? ': ' + esc(r.why.join(', ')) : ''}"><span>${new Date(h.t).getHours() === new Date(now).getHours() ? 'Now' : esc(hh(h.t))}</span>${wxIcon(r.ic)}<b>${r.t}°</b><em>${h.pp >= 20 ? h.pp + '%' : ''}</em><u></u></div>`).join('')}</div>
<div class="fckey"><span class="s3">Great</span><span class="s2">Good</span><span class="s1">Not great</span><span class="s0">Avoid</span></div>
${notes.length ? `<ul class="fcnotes">${notes.map(n => `<li>${esc(cap(n))}</li>`).join('')}</ul>` : ''}
<p class="small muted" style="margin:8px 0 0">${ss ? `Sunset ${hh(ss)}. ` : ''}${wxLimits(d).brachy ? `Heat limits are stricter for flat-faced dogs, who are at higher risk of heatstroke. ` : ''}Forecast: Open-Meteo. <button class="linkbtn" id="fcChange">Change location</button></p>`;
}
document.addEventListener('click', async e => {
  if (e.target.closest('#fcGeo')) {
    navigator.geolocation.getCurrentPosition(p => { store.set('geo', { lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }); renderForecast(); refreshWeather(true); },
      () => { toast('Location is off for this site. You can enter a town instead.'); $('fcTownRow').hidden = false; }, { timeout: 10000, maximumAge: 3600000 });
    return;
  }
  if (e.target.closest('#fcTownBtn')) { $('fcTownRow').hidden = false; $('fcTown').focus(); return; }
  if (e.target.closest('#fcTownGo')) {
    const q = $('fcTown').value.trim(); if (!q) return;
    try {
      const r = await withTimeout(fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`), 9000, 'town');
      const j = await r.json(), p = j.results && j.results[0]; if (!p) { toast(`Couldn't find "${q}". Try a nearby town.`); return; }
      store.set('geo', { lat: Math.round(p.latitude * 100) / 100, lon: Math.round(p.longitude * 100) / 100, place: p.name }); renderForecast(); refreshWeather(true);
    } catch { toast(inClaude ? 'The forecast can\'t be reached from inside Claude. Open Pawlez-vous in Safari for walk weather.' : 'Couldn\'t look that up just now.'); }
    return;
  }
  if (e.target.closest('#fcChange')) { store.set('geo', null); store.set('wx2', null); store.set('wx', null); renderForecast(); return; }
  const s = e.target.closest('[data-fd]'); if (s) { fcDay = +s.dataset.fd; renderForecast(); }
});



/* ---------- Companion: she lives on the screen ---------- */
const BONE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.2 4.5a2.6 2.6 0 0 0-2.3 3.8 2.6 2.6 0 0 0 .3 5.1c1 .1 1.8-.4 2.3-1.1l5.9 5.9c-.7.5-1.2 1.3-1.1 2.3a2.6 2.6 0 0 0 5.1.3 2.6 2.6 0 0 0 3.8-2.3 2.6 2.6 0 0 0-3.2-2.5l-6-6a2.6 2.6 0 0 0-2.5-3.2 2.6 2.6 0 0 0-2.3-2.3z"/></svg>';
const COMP = {
  sass: { pet: ['Yes. That spot. Don\'t stop.', 'I\'ll allow it.', 'Fine. One more.'], over: ['Okay, that\'s enough touching. I have a reputation.', 'Boop me again and I\'m calling my lawyer.'], sleep: ['I was asleep. I\'ll remember this.', 'Do you mind? Beauty sleep. Clearly needed.'] },
  posh: { pet: ['How very kind.', 'Gently. I\'m porcelain.', 'Acceptable technique.'], over: ['That will be quite enough, thank you.', 'One is not a stress ball.'], sleep: ['One was resting.', 'Do lower your voice. And your hand.'] },
  drama: { pet: ['THE BEST PAT OF MY LIFE.', 'I\'m literally melting.', 'More. More. I can\'t cope. More.'], over: ['Too much love! I can\'t feel my face!', 'I need a moment. Possibly a lie-down.'], sleep: ['You WOKE me?! I was dreaming about ham!', 'I was dreaming! It was beautiful! It\'s gone now!'] },
  sweet: { pet: ['I love you.', 'That\'s my favourite.', 'Thank you. Again tomorrow?'], over: ['Okay, I\'m a bit squished now.', 'Lots of pats! Maybe a little break?'], sleep: ['Mm? Oh, hi. Night night.', 'Sleepy. Love you though.'] },
  goof: { pet: ['Is there a treat at the end of this?', 'Boop! Did I win?', 'Again! Do it again!'], over: ['My nose is now 40% boop.', 'Okay I\'m dizzy. Is this a game? I\'m winning.'], sleep: ['I\'m awake! Is it breakfast? It\'s not breakfast.', 'I was dreaming about a sausage. Where is the sausage.'] },
  chill: { pet: ['Nice.', 'Yeah, that\'s the spot.', 'Good pat.'], over: ['Alright. Ease up.', 'That\'s plenty. Cheers.'], sleep: ['Zzz. Later.', 'Five more minutes. Or hours.'] },
  dark: { pet: ['Pat me. It\'s the only thing between me and your shoes.', 'This is fine. Everything is fine.', 'Evidence that I\'m loved. Logged for the record.'], over: ['Stop. Or I start chewing the things you like.', 'Enough. My nose has filed a complaint.'], sleep: ['I was asleep. Now we\'re both awake. Congratulations.', 'Wake me again and I\'ll dream about you. Not nicely.'] }
};
const comp = d => COMP[VGROUP[voiceOf(d).traits[0]]] || COMP.sweet;
const pick = a => a[Math.floor(Math.random() * a.length)];
const MOODTXT = {
  night: ['Off duty until morning.', 'Asleep. Dreaming about something I\'m not allowed to eat.'],
  watch: ['I\'ve left you a note above. Nothing dramatic. Probably.', 'Small thing flagged above. I\'m fine. Read it anyway.'],
  flag: ['I\'ve flagged something above. Humour me and have a look.', 'Something\'s up. It\'s in the notes above. I\'d check, if I were you.'],
  overdue: ['Something on my plan is overdue. I\'m trying not to make it a thing.', 'Overdue thing. I\'m fine. I\'m being very brave.'],
  justwalked: ['Post-walk glow. Do not disturb the vibe.', 'I smelled everything. Everything.'],
  allrings: ['Full day. I\'ll allow myself one smug lie-down.', 'Walked, fed, adored. Peak dog.'],
  nowalk: ['No walk yet. I\'ve started eyeing the sofa cushions.', 'Still no walk. The lead is RIGHT THERE.'],
  nofood: ['Dinner? Just asking. Again.', 'I can hear my own stomach. It\'s judging you.'],
  morning: ['Up. Barely.', 'Morning. Coffee for you, breakfast for me.'],
  afternoon: ['Peak nap hours. Respect them.', 'Siesta. Wake me for food or squirrels.'],
  default: ['All quiet. Suspiciously quiet.', 'Just here. Being gorgeous.']
};
function moodNow(d) {
  const h = new Date().getHours(), c = careOf(d), R = ringsFor(d, Date.now()), now = Date.now();
  const last = c.log.reduce((a, b) => !a || b.t > a.t ? b : a, null);
  const top = insightsFor(d)[0];
  if (top && top.lvl === 'urgent') return ['worried', 'Needs a look', 'flag'];
  if (h >= 22 || h < 6) return ['sleepy', 'Asleep', 'night'];
  if (top && top.lvl === 'warn') return ['worried', 'Needs a look', 'flag'];
  if (top && top.lvl === 'info' && ['potty', 'health', 'meal'].includes(top.ic)) return ['calm', 'Keeping an eye', 'watch'];
  if (R.overdue) return ['worried', 'Concerned', 'overdue'];
  if (last && now - last.t < 45 * 60000 && (last.k === 'walk' || last.k === 'play')) return ['happy', 'Thrilled', 'justwalked'];
  if (R.walk >= 1 && R.bond >= 1 && R.care >= 1) return ['happy', 'Content', 'allrings'];
  if (h >= 16 && R.walk < 0.5) return ['grumpy', 'Restless', 'nowalk'];
  if (h >= 18 && R.meals === 0) return ['alert', 'Peckish', 'nofood'];
  if (h < 9) return ['calm', 'Waking up', 'morning'];
  if (h >= 13 && h < 16) return ['calm', 'Siesta mode', 'afternoon'];
  return ['', 'All good', 'default'];
}
function buddySVG(d) {
  return `<svg class="dog buddy" viewBox="10 -40 240 290" aria-hidden="true">${dressed(Breeds.dogSVG(Breeds.artFor(d.breeds), palOf(d)).replace('id="dogArt"', 'class="dart"'), d)}</svg>`;
}
// typewriter that never leaves partial text for speech or screen readers
const typing = new WeakMap();
function typeInto(el, text) {
  if (!el) return; el.dataset.full = text; el.setAttribute('aria-label', text); if (el.id === 'hSay') { el.classList.remove('plain'); fitHead(el); }
  clearInterval(typing.get(el));
  if (calmMotion() || !text) { el.textContent = text; return; }
  let i = 0; el.textContent = '';
  const step = Math.max(1, Math.round(text.length / 60));
  typing.set(el, setInterval(() => { i = Math.min(text.length, i + step); el.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typing.get(el)); }, 22));
}
const B = { key: '', sayUntil: 0, mood: '', taps: [], chatter: 0, lastAct: Date.now(), saveT: null, why: '' };
function mountBuddy(d) {
  const key = [d.id, (d.breeds || []).join('+'), d.colour || '', d.coat || '', JSON.stringify((d.prog && d.prog.wear) || {})].join('|');
  if (B.key === key && $('tdBuddy')) return;
  B.key = key; $('tdBuddy').innerHTML = buddySVG(d); $('tdBuddy').setAttribute('aria-label', `Pet ${d.name}`);
}
function setMood(d, force) {
  const [m, label, why] = moodNow(d), sv = document.querySelectorAll('.buddy');
  for (const s of sv) if (!s.dataset.hold) s.dataset.mood = m;
  if (label !== $('tdChip').textContent) { $('tdChip').textContent = label; $('tdChip').classList.remove('flip'); void $('tdChip').offsetWidth; $('tdChip').classList.add('flip'); }
  $('tdChip').dataset.m = m || 'ok';
  if (Date.now() > B.sayUntil && (why !== B.why || force)) { B.why = why; typeInto($('tdSay'), pick(MOODTXT[why])); }
}
function say(text, ms) {
  const d = activeDog(), e = $('thSay'); if (!d || !e || curView !== 'home' || headline(d).T.plain) return; B.line = text; B.sayUntil = Date.now() + (ms || 6000); e.style.setProperty('--k', heroSize(text.length)); typeInto(e, text); clearTimeout(B.sayT); B.sayT = setTimeout(() => { B.line = ''; refresh(); }, (ms || 6000) + 50);
}
function holdMood(m, ms) {
  for (const s of document.querySelectorAll('.buddy')) { s.dataset.mood = m; s.dataset.hold = '1'; }
  clearTimeout(B.holdT); B.holdT = setTimeout(() => { for (const s of document.querySelectorAll('.buddy')) delete s.dataset.hold; const d = activeDog(); if (d) setMood(d); }, ms);
}
const FX = {
  heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21l-8.8-8.6a5.5 5.5 0 0 1 7.8-7.8L12 5.7l1-1.1a5.5 5.5 0 0 1 7.8 7.8z"/></svg>',
  paw: '<svg viewBox="0 0 24 24" fill="currentColor"><ellipse cx="12" cy="16" rx="5" ry="4.2"/><circle cx="5.5" cy="10" r="2.2"/><circle cx="9.5" cy="6" r="2.3"/><circle cx="14.5" cy="6" r="2.3"/><circle cx="18.5" cy="10" r="2.2"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.6 5 2.9 7.4 8 8-5.1.6-7.4 3-8 8-.6-5-2.9-7.4-8-8 5.1-.6 7.4-3 8-8z"/></svg>',
  crumb: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="5"/></svg>',
  ball: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#c7e04a"/><path d="M4 9c5 1 9 5 9 12M11 3c1 6 5 9 10 9" stroke="#fff" stroke-width="1.6" fill="none"/></svg>'
};
function burst(kind, n, opts) {
  if (calmMotion()) return; const fx = $('thFx'); if (!fx || !fx.offsetParent) return;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span'); s.className = `bp bp-${kind}`; s.innerHTML = FX[kind];
    const a = (opts && opts.angle != null ? opts.angle : -90) + (Math.random() - .5) * (opts && opts.spread || 120);
    const dist = (opts && opts.dist || 60) + Math.random() * 30;
    s.style.setProperty('--dx', `${(Math.cos(a * Math.PI / 180) * dist).toFixed(0)}px`); s.style.setProperty('--dy', `${(Math.sin(a * Math.PI / 180) * dist).toFixed(0)}px`);
    s.style.setProperty('--r', `${((Math.random() - .5) * 60).toFixed(0)}deg`); s.style.animationDelay = `${i * (opts && opts.stagger || 60)}ms`;
    fx.appendChild(s); setTimeout(() => s.remove(), 1600 + i * (opts && opts.stagger || 60));
  }
}
function pawTrail() {
  if (calmMotion()) return; const fx = $('thFx'); if (!fx || !fx.offsetParent) return;
  for (let i = 0; i < 6; i++) { const s = document.createElement('span'); s.className = 'bp bp-trail'; s.innerHTML = FX.paw; s.style.left = `${-40 + i * 34}px`; s.style.top = `${i % 2 ? 6 : -8}px`; s.style.animationDelay = `${i * 110}ms`; fx.appendChild(s); setTimeout(() => s.remove(), 1800 + i * 110); }
}
function animBuddy(cls) {
  for (const s of document.querySelectorAll('.buddy')) { s.classList.remove('re-walk', 're-meal', 're-play', 're-potty', 're-groom', 're-boop', 're-over'); void s.getBoundingClientRect(); s.classList.add(cls); }
  setTimeout(() => { for (const s of document.querySelectorAll('.buddy')) s.classList.remove(cls); }, 1300);
}
function buddyReact(k) {
  sfx('pop'); haptic(12);
  const d = activeDog(); if (!d || !$('tdBuddy')) return;
  if (k === 'walk') { holdMood('happy', 2600); animBuddy('re-walk'); pawTrail(); }
  else if (k === 'meal') { holdMood('happy', 2200); animBuddy('re-meal'); burst('crumb', 6, { spread: 160, dist: 40 }); }
  else if (k === 'play') { holdMood('happy', 2400); animBuddy('re-play'); burst('ball', 1, { spread: 30, dist: 70 }); }
  else if (k === 'potty') { holdMood('alert', 1800); animBuddy('re-potty'); }
  else if (k === 'groom') { holdMood('happy', 2200); animBuddy('re-groom'); burst('spark', 6, { spread: 300, dist: 50 }); }
  else if (k === 'party') { holdMood('happy', 3000); animBuddy('re-play'); burst('heart', 8, { spread: 220, dist: 70, stagger: 40 }); }
}
function petBuddy(e) {
  const d = activeDog(); if (!d) return; B.lastAct = Date.now();
  const now = Date.now(); if (now < (B.cool || 0)) return; B.taps = B.taps.filter(t => now - t < 4000); B.taps.push(now);
  try { navigator.vibrate && navigator.vibrate(12); } catch {}
  const sleeping = moodNow(d)[0] === 'sleepy';
  if (B.taps.length >= 6) { holdMood('grumpy', 2600); animBuddy('re-over'); say(pick(comp(d).over), 5000); B.taps = []; B.cool = now + 2600; }
  else if (sleeping && B.taps.length === 1) { holdMood('alert', 1800); animBuddy('re-boop'); say(pick(comp(d).sleep), 5000); }
  else { holdMood('happy', 1600); animBuddy('re-boop'); burst('heart', 2, { spread: 70, dist: 55 }); if (B.taps.length === 1 || Math.random() < .4) say(pick(comp(d).pet), 4500); }
  d.pets = (d.pets || 0) + 1; clearTimeout(B.saveT); B.saveT = setTimeout(() => { Store.saveDog(d).catch(() => {}); checkMilestones(d, 300); }, 1500);
}
document.addEventListener('click', e => { if (e.target.closest('#tdBuddy')) petBuddy(e); });
// eyes follow your finger; idle glances when you're not touching
let bRaf = 0, bLastMove = 0;
function buddyLook(x, y) {
  if (calmMotion()) return; cancelAnimationFrame(bRaf);
  bRaf = requestAnimationFrame(() => { for (const s of document.querySelectorAll('.buddy')) { const r = s.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue; const e = s.querySelector('.eyes'); if (!e) continue; const dx = Math.max(-1, Math.min(1, (x - r.left - r.width / 2) / 160)), dy = Math.max(-1, Math.min(1, (y - r.top - r.height / 2) / 200)); e.style.translate = `${(dx * 5).toFixed(1)}px ${(dy * 4).toFixed(1)}px`; } });
}
document.addEventListener('pointermove', e => { bLastMove = Date.now(); B.lastAct = Date.now(); buddyLook(e.clientX, e.clientY); }, { passive: true });
document.addEventListener('pointerdown', e => { bLastMove = Date.now(); B.lastAct = Date.now(); buddyLook(e.clientX, e.clientY); }, { passive: true });
setInterval(() => {
  if (document.hidden) return;
  if (Date.now() - bLastMove > 2500 && !calmMotion()) for (const s of document.querySelectorAll('.buddy')) { const e = s.querySelector('.eyes'); if (!e || s.dataset.mood === 'sleepy') continue; e.style.translate = Math.random() < .35 ? '' : `${((Math.random() - .5) * 8).toFixed(1)}px ${((Math.random() - .5) * 5).toFixed(1)}px`; }
  // occasional ambient chatter while you're on Home and idle
  const d = activeDog(), card = $('hToday'); if (!d || curView !== 'home' || !card || B.chatter >= 3 || Date.now() - B.lastAct < 30000 || Date.now() < B.sayUntil + 20000) return;
  const r = card.getBoundingClientRect(); if (r.bottom < 80 || r.top > innerHeight - 80) return;
  if (Math.random() < .5) { B.chatter++; B.lastAct = Date.now(); const m = moodNow(d); animBuddy('re-boop'); say(m[2] === 'night' ? pick(comp(d).sleep) : pick(lines(d).quips || MOODTXT.default), 6500); }
}, 3200);
function skyFor(hour) { return hour < 6 || hour >= 21 ? 'night' : hour < 9 ? 'dawn' : hour >= 17 ? 'dusk' : 'day'; }


/* ---------- Second brain: stitches logs, readings, weather, food and plan into guidance ---------- */
const SRC = {
  pdsaV: ['PDSA: vomiting in dogs', 'https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/symptoms/vomiting-in-dogs'],
  pdsaD: ['PDSA: diarrhoea in dogs', 'https://www.pdsa.org.uk/diarrhoea-in-dogs'],
  pdsaE: ['PDSA: my dog isn\'t eating properly', 'https://pdsa.org.uk/pet-help-and-advice/pet-health-hub/symptoms/my-dog-isn-t-eating-properly'],
  pdsaC: ['PDSA: dog constipation', 'https://pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/dog-constipation'],
  pdsaF: ['PDSA: diarrhoea after a change of food', 'https://pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/diarrhoea-after-a-change-of-food'],
  blue: ['Blue Cross: diarrhoea in dogs', 'https://www.bluecross.org.uk/advice/dog/diarrhoea-in-dogs'],
  rvc: ['RVC VetCompass: heat-related illness in dogs', 'https://www.rvc.ac.uk/Media/Default/VetCompass/BWG%20Heat%20related%20illness%20in%20dogs.pdf'],
  pain: ['Reid et al. 2007, Glasgow pain scale', 'https://impact.ref.ac.uk/CaseStudies/CaseStudy.aspx?Id=35862'],
  aaha: ['AAHA weight management guidelines', 'https://www.aaha.org/aaha-guidelines/weight-management/'],
  bvna: ['BVNA Veterinary Nursing Journal 2022, on WSAVA guidance', 'https://vnj.bvna.org.uk/volume-38-july-2022/0150847001656508635/p29'],
  govlic: ['gov.ie: dog licences', 'https://www.gov.ie/en/service/1059161009-dog-licence'],
  wsava: ['WSAVA global nutrition guidelines', 'https://wsava.org/global-guidelines/global-nutrition-guidelines/'],
  akcOff: ['AKC: subtle signs your dog may need a vet', 'https://www.akc.org/articles/5-surprising-signs-your-pet-might-need-to-see-a-vet']
};
const LVL = { urgent: 0, warn: 1, info: 2, good: 3 };
function wxAt(t) {
  const w = store.get('wx2', null); if (!w || !w.hours) return null;
  let best = null; for (const h of w.hours) if (Math.abs(h.t - t) <= 45 * 60000 && (!best || Math.abs(h.t - t) < Math.abs(best.t - t))) best = h;
  return best;
}
function snapWx(x) { const d = activeDog(), h = wxAt(x.t); if (d && h) { const r = rateHour(d, h); x.wx = { temp: Math.round(h.temp), feels: Math.round(h.feels != null ? h.feels : h.temp), s: r.s, why: r.why.slice(0, 2), code: h.code }; } }
function monthsOld(d) { return d.birthday ? (Date.now() - d.birthday) / (30.44 * DAY) : null; }
function loggedDays(c, k, days, pred) { const s = new Set(); for (const x of c.log) if (x.k === k && Date.now() - x.t < days * DAY && (!pred || pred(x))) s.add(ymd(x.t)); return s.size; }
function insightsFor(d) {
  if (!d) return [];
  const c = careOf(d), P = pron(d), N = d.name, now = Date.now(), h = new Date().getHours(), n = needsOf(d), L = wxLimits(d), t0 = day0(now), out = [];
  const age = monthsOld(d), young = n.stage === 'puppy' || (age != null && age < 6), vulnerable = young || n.stage === 'senior';
  const recent = (k, ms, pred) => c.log.filter(x => x.k === k && now - x.t < ms && (!pred || pred(x)));
  const add = o => out.push(o);
  const poos = recent('potty', 3 * DAY, x => x.poo);
  { const s = sickInsight(d); if (s) add(s); }
  // ---- poo ----
  const blood = poos.filter(x => x.blood && now - x.t < 2 * DAY), black = poos.filter(x => x.black && now - x.t < 2 * DAY);
  if (black.length) add({ id: 'black', lvl: 'urgent', ic: 'health', title: `Black, tarry poo logged`, sum: `This can mean bleeding higher up in ${P.pos} gut. Call your vet today.`, what: `Very dark, sticky, tar-like poo can be digested blood. Some foods, supplements and medicines darken poo too, so tell the vet anything new ${P.subj}'s had.`, todo: ['Take a photo, or bag a sample in case the vet asks for it.', `Note whether ${P.subj}'s eating, drinking and behaving normally.`], vet: 'Call your vet today. Go straight away if she\'s weak, pale, vomiting or collapses.'.replace(/she/g, P.subj), src: ['pdsaD'], act: ['Vet summary', 'vet'] });
  if (blood.length) add({ id: 'blood', lvl: 'urgent', ic: 'health', title: `Blood in ${P.pos} poo`, sum: `Worth a call to your vet today, sooner if ${P.subj} seems unwell.`, what: `Blood or mucus can come from an irritated gut or colitis after eating something ${P.subj} shouldn't, but it can also be something more serious, such as haemorrhagic gastroenteritis.`, todo: ['Note the colour: bright red streaks or dark and tarry.', 'Keep fresh water available and skip treats.', 'Keep logging each poo so the vet can see the pattern.'], vet: `Call your vet today. Go straight away if ${P.subj}'s vomiting, very flat, or there's a lot of blood.`, src: ['pdsaD'], act: ['Vet summary', 'vet'] });
  const loose = poos.filter(x => ['runny', 'watery'].includes(x.stool)), loose24 = loose.filter(x => now - x.t < DAY);
  const switched = c.food && c.food.switched && now - c.food.switched < 14 * DAY;
  if (loose24.length && !blood.length && !black.length) {
    const first = Math.min(...loose.map(x => x.t)), ongoing = now - first > DAY, watery = loose24.some(x => x.stool === 'watery') || loose24.length >= 3;
    const lvl = ongoing || watery || vulnerable ? 'warn' : 'info';
    add({ id: 'loose', lvl, ic: 'potty', title: ongoing ? `Loose poo for more than a day` : `${loose24.length > 1 ? `${loose24.length} loose poos` : 'Loose poo'} today`,
      sum: ongoing ? 'PDSA advises calling your vet once it\'s gone past 24 hours.' : vulnerable ? `${young ? 'Puppies' : 'Older dogs'} dehydrate faster, so check in with your vet sooner.` : `Often passes in a day or two if ${P.subj}'s otherwise bright. Here's what to watch.`,
      what: `Common causes are eating something ${P.subj} shouldn't, a sudden change of food, stress or excitement, worms, or a gut infection.${switched ? ` ${N} switched food ${Math.round((now - c.food.switched) / DAY)} days ago: a sudden change very often causes soft poo or diarrhoea.` : ''}`,
      todo: ['Fresh water, little and often.', 'No treats, chews or rich food until it settles.', switched ? 'If the new food was switched suddenly, ask your vet whether to go back and change over gradually.' : 'Ask your vet before fasting or changing food.', 'Log each poo with its consistency, so you can see if it\'s settling.'],
      vet: `Call your vet if it's gone on more than 24 hours, it's very watery or frequent, there's blood or mucus, or ${P.subj}'s vomiting, off food, lethargic or not drinking.${vulnerable ? ` As a ${young ? 'puppy' : 'senior'}, ${P.subj} should be checked sooner.` : ''}`,
      src: ['pdsaD', 'blue'].concat(switched ? ['pdsaF'] : []), act: ['Log a poo', 'potty'] });
  }
  const soft = poos.filter(x => x.stool === 'soft' && now - x.t < 2 * DAY);
  if (soft.length >= 2 && !loose24.length) add({ id: 'soft', lvl: 'info', ic: 'potty', title: 'Softer poos than ideal', sum: `${soft.length} soft poos in two days. Not urgent, worth watching.`, what: `Soft but formed poo often follows extra treats, scavenged snacks or a food change.${switched ? ` ${N} changed food recently.` : ''}`, todo: ['Cut back on treats and table scraps for a few days.', 'Keep logging consistency.'], vet: 'PDSA says to contact your vet if soft stools carry on for more than 24 hours.', src: ['pdsaD'] });
  const hard = poos.filter(x => x.stool === 'hard' && now - x.t < 3 * DAY);
  if (hard.length >= 2) add({ id: 'hard', lvl: 'info', ic: 'potty', title: 'Hard, dry poos', sum: `${hard.length} in three days. A hint ${P.subj} might need more water or movement.`, what: 'Anything that dehydrates a dog or slows the gut can make poo hard and difficult to pass.', todo: ['Make sure water is always available, and topped up after walks.', 'Regular walks help keep the gut moving.'], vet: `Contact your vet if ${P.subj}'s straining and passing only a little, or seems uncomfortable.`, src: ['pdsaC'] });
  const pooDays = loggedDays(c, 'potty', 8, x => x.poo), lastPoo = c.log.filter(x => x.k === 'potty' && x.poo).reduce((a, x) => Math.max(a, x.t), 0);
  if (pooDays >= 5 && lastPoo && now - lastPoo > 2 * DAY) add({ id: 'nopoo', lvl: 'info', ic: 'potty', title: 'No poo logged for two days', sum: `If ${P.subj} really hasn't been, call your vet. If ${P.subj}'s been going in the garden unlogged, ignore me.`, what: `You usually log ${P.pos} poos, so this is a gap in the pattern.`, todo: ['Check the garden, honestly.'], vet: `If ${P.subj} hasn't been, call your vet, sooner if ${P.subj}'s straining, off food or vomiting.`, src: ['pdsaC'] });
  // ---- food ----
  const mealDays = loggedDays(c, 'meal', 8, x => x.what !== 'Treat' && x.what !== 'Chew' && x.t < t0);
  const ate = (from, to) => c.log.some(x => x.k === 'meal' && x.what !== 'Treat' && x.what !== 'Chew' && x.t >= from && x.t < to);
  if (mealDays >= 4 && !ate(t0, now)) {
    const noneYday = !ate(t0 - DAY, t0);
    if (noneYday && h >= 12) add({ id: 'nomeal2', lvl: 'urgent', ic: 'meal', title: 'No meals logged for over a day', sum: `If ${P.subj} really hasn't eaten for more than 24 hours, PDSA says to see a vet very quickly.`, what: `Changes in eating habits are often a sign of a problem: pain, nausea, dental trouble, stress or illness.`, todo: [`Offer ${P.pos} usual food and log whether ${P.subj} eats it.`, `Check ${P.subj}'s drinking.`], vet: `See a vet very quickly if ${P.subj} hasn't eaten for more than 24 hours. Not eating AND not drinking: call straight away.${young ? ' Puppies need to be seen the same day.' : ''}`, src: ['pdsaE'], act: ['Log a meal', 'meal'] });
    else if (h >= (young ? 13 : 19)) add({ id: 'nomeal', lvl: young ? 'warn' : 'info', ic: 'meal', title: 'No meal logged today', sum: young ? 'Puppies shouldn\'t skip meals. If it\'s not just a missed log, call your vet today.' : `Probably just not logged. If ${P.subj}'s refusing food, here's when it matters.`, what: `Skipping one meal isn't unusual, especially on hot days or somewhere new. But a change in eating habits is often the first sign something's up.`, todo: ['If you fed her, log it so the picture stays accurate.'.replace('her', P.obj), `If ${P.subj} refused it, note anything else: vomiting, drooling, quieter than usual.`], vet: `See a vet very quickly if ${P.subj} goes more than 24 hours without eating, or straight away if ${P.subj}'s not drinking either.`, src: ['pdsaE'], act: ['Log a meal', 'meal'] });
  }
  const treats = c.log.filter(x => x.k === 'meal' && x.what === 'Treat' && x.t >= t0).length;
  if (treats >= 4) add({ id: 'treats', lvl: 'info', ic: 'meal', title: `${treats} treats today`, sum: 'Treats should be no more than about 10% of the day\'s food.', what: 'Extra treats are the most common way dogs gain weight without anyone noticing.', todo: [`Take treats out of ${P.pos} daily food allowance, or use pieces of ${P.pos} kibble as rewards.`], vet: '', src: ['wsava', 'aaha'] });
  if (c.food && c.food.gPerDay) {
    const days = {}; for (const x of c.log) if (x.k === 'meal' && x.g && x.what !== 'Treat' && x.what !== 'Chew' && now - x.t < 7 * DAY && x.t < t0) days[ymd(x.t)] = (days[ymd(x.t)] || 0) + x.g;
    const v = Object.values(days); if (v.length >= 3) { const avg = v.reduce((a, b) => a + b, 0) / v.length, r = avg / c.food.gPerDay;
      if (r > 1.15 || r < 0.85) add({ id: 'grams', lvl: 'info', ic: 'meal', title: r > 1 ? 'Feeding a bit more than planned' : 'Feeding a bit less than planned', sum: `About ${Math.round(avg)} g a day logged, against ${c.food.gPerDay} g planned.`, what: r > 1 ? 'Around 15% extra a day adds up to steady weight gain over months.' : 'Consistently under the plan can mean weight loss, or that the plan needs updating.', todo: ['Weigh meals rather than using a scoop: scoops vary a lot.', 'Re-check the plan with a food scan if the food has changed.'], vet: '', src: ['aaha'] }); }
  }
  // ---- exercise and weather ----
  const walks7 = recent('walk', 7 * DAY), play7 = recent('play', 7 * DAY), timed = walks7.filter(x => x.dur), mins = timed.reduce((a, x) => a + x.dur, 0);
  const target = young ? null : exTarget(d).min;
  const walkDays = loggedDays(c, 'walk', 21);
  if (walkDays >= 5 && !young) {
    if (walks7.length < n.walkGoal * 7 * 0.5 && (!target || timed.length < walks7.length / 2 || mins < target * 7 * 0.5)) add({ id: 'lowwalk', lvl: 'info', ic: 'walk', title: 'Fewer walks than usual for her type'.replace('her', P.pos), sum: `${walks7.length} walk${walks7.length === 1 ? '' : 's'} logged this week; ${N} usually needs about ${n.walkGoal} a day${target ? `, around ${target} minutes in total` : ''}.`, what: `Under-exercised dogs often find their own entertainment: chewing, barking, restlessness at night. ${n.energy === 'high' ? 'High-energy breeds feel it fastest.' : ''}`, todo: [n.brachy ? 'Several short, easy walks beat one long one for flat-faced breeds.' : 'Split it into two or three walks, plus a few minutes of play or sniffing games.', 'Sniff walks and food puzzles count: mental work tires dogs out too.'], vet: '', src: [] , act: ['Start a walk', 'walk'] });
    if (n.energy === 'high' && !play7.length && loggedDays(c, 'play', 30) >= 3) add({ id: 'noplay', lvl: 'info', ic: 'play', title: 'No play logged this week', sum: `Breeds like ${P.obj} need brain work as well as miles.`, what: 'Play and training are how high-energy dogs burn off mental energy, not just physical.', todo: ['Five minutes of fetch, tug or a trick session counts.'], vet: '', src: [] });
  }
  const longOnes = walks7.filter(x => x.dur && (n.brachy ? x.dur > 60 : young ? x.dur > 30 : false));
  if (longOnes.length) add({ id: 'toolong', lvl: n.brachy ? 'warn' : 'info', ic: 'walk', title: n.brachy ? 'Long walks for a flat-faced dog' : 'Long walks for a puppy', sum: n.brachy ? `${longOnes.length} walk${longOnes.length > 1 ? 's' : ''} over an hour this week. Flat-faced breeds tire and overheat quickly.` : `Growing joints do better with short sessions than long hikes.`, what: n.brachy ? `Breeds like ${P.obj} can't cool themselves efficiently by panting. RVC research found French Bulldogs at about 6 times the heatstroke risk of Labradors, and most cases followed exercise.` : 'Vets generally recommend building puppy exercise up gradually, with lots of free play and rest; there\'s no exact proven limit.', todo: n.brachy ? ['Keep walks shorter and steady, with rests in shade.', 'Stop if the panting gets loud, wide-mouthed or frantic.'] : ['Short walks plus free play and naps.'], vet: n.brachy ? 'Heavy panting that doesn\'t settle with rest, a dark red tongue, stumbling or collapse: cool with water (not ice-cold) and call a vet immediately.' : '', src: n.brachy ? ['rvc'] : [] });
  const hotWalks = recent('walk', 7 * DAY).map(x => { if (!x.wx) snapWx(x); return x; }).filter(x => x.wx && (x.wx.feels >= L.hot || (n.brachy && x.wx.feels >= L.warm)));
  if (hotWalks.length) { const w = hotWalks.sort((a, b) => b.wx.feels - a.wx.feels)[0];
    add({ id: 'hotwalk', lvl: w.wx.feels >= L.hot ? 'warn' : 'info', ic: 'sun', title: `${now - w.t < DAY ? 'Today\'s' : fmtDate(w.t)} walk was in ${w.wx.feels}° heat`, sum: `That's above the comfortable limit for ${n.brachy ? 'a flat-faced dog' : P.obj}${n.brachy ? ` (about ${L.warm}°)` : ''}.`, what: `Most dog heatstroke happens during exercise, not in hot cars. ${n.brachy ? `RVC VetCompass found French Bulldogs at about 6 times, and Bulldogs about 14 times, the risk of Labradors.` : ''}`, todo: ['Walk early morning or late evening on warm days.', 'Test the pavement with the back of your hand: too hot for 5 seconds, too hot for paws.', 'Bring water and take shade breaks.'], vet: 'Signs of heatstroke: heavy panting, drooling, a dark red tongue, wobbliness, vomiting or collapse. Cool with water (not ice-cold) and call a vet immediately.', src: ['rvc'], act: ['Best walk times', 'wx'] }); }
  const coldWalks = L.coldy ? recent('walk', 7 * DAY).filter(x => x.wx && x.wx.feels <= L.cool) : [];
  if (coldWalks.length) add({ id: 'coldwalk', lvl: 'info', ic: 'walk', title: 'Cold walks this week', sum: `${coldWalks.length} walk${coldWalks.length > 1 ? 's' : ''} at ${Math.min(...coldWalks.map(x => x.wx.feels))}° or below. ${N}'s breed feels the cold.`, what: 'Short coats, small bodies and lean breeds lose heat fast.', todo: ['A fitted coat on cold days.', 'Dry off paws and belly after wet walks; rinse off grit and salt.'], vet: 'Shivering that doesn\'t stop once warm, or pale, cold ears and paws: warm gently and call your vet.', src: [] });
  const stormy = recent('walk', 3 * DAY).filter(x => x.wx && x.wx.code >= 95);
  if (stormy.length) add({ id: 'storm', lvl: 'info', ic: 'walk', title: 'A walk in a thunderstorm', sum: 'Storms are a common cause of noise fear, and a bolting risk.', what: 'Noise-scared dogs can panic and slip a collar.', todo: ['Use a harness and lead during storms, and keep it to a quick toilet trip.'], vet: '', src: [] });
  // ---- readings ----
  const rs = S.readings.filter(r => now - r.t < 7 * DAY), UNEASY = ['anxious', 'fearful', 'appeasing', 'uncomfortable', 'frustrated', 'warning'];
  const notes = rs.filter(painNote), uneasy = rs.filter(r => UNEASY.includes(r.state));
  const offFood = out.some(o => o.id === 'nomeal' || o.id === 'nomeal2'), tummy = out.some(o => ['loose', 'blood', 'black'].includes(o.id));
  if (notes.length) add({ id: 'care-' + notes[0].id, lvl: (offFood || tummy) ? 'urgent' : 'warn', ic: 'health', title: notes.length > 1 ? `${notes.length} readings flagged possible discomfort` : 'A reading flagged possible discomfort', sum: cleanNote(notes[0].care_note), what: `The camera picked up signs vets use when assessing pain, such as a hunched or rigid posture, reluctance to move or vocalising.${offFood || tummy ? ` Together with ${offFood ? 'not eating' : 'an upset tummy'}, that's worth taking seriously.` : ''}`, todo: [`Watch how ${P.subj} moves, lies down and gets up.`, 'Gently check for any sore spot, but stop if it hurts.', 'Film again later to compare.'], vet: (offFood || tummy) ? `Signs of discomfort plus ${offFood ? 'not eating' : 'tummy trouble'}: call your vet today.` : `If it continues, or comes with limping, stiffness, appetite changes or yelping when touched, book a vet check.`, src: ['pain'] });
  else if (uneasy.length >= 3) add({ id: 'uneasy', lvl: 'info', ic: 'health', title: `Mostly uneasy readings this week`, sum: `${uneasy.length} of ${rs.length} readings read as worried or frustrated.`, what: `Repeated unease often has a trigger in the routine: noise, visitors, being left alone, other dogs. But pain often shows up as irritability, restlessness or withdrawal first.`, todo: ['Look for the pattern: same time, place or person?', 'Film in a calm moment too, to compare.'], vet: 'If this is new for her, or comes with changes in eating, sleeping or moving, get a vet check to rule out pain.'.replace('her', P.obj), src: ['pain'] });
  // ---- weight ----
  const ws = (c.weights || []).slice().sort((a, b) => a.t - b.t), wl = ws[ws.length - 1], wOld = ws.filter(x => wl && wl.t - x.t >= 21 * DAY && wl.t - x.t <= 90 * DAY)[0];
  if (wl && wOld && now - wl.t < 30 * DAY) { const ch = (wl.kg - wOld.kg) / wOld.kg;
    if (Math.abs(ch) >= 0.05) { const diet = c.bcs && c.bcs >= 4; add({ id: 'weight', lvl: ch <= -0.1 && !diet ? 'warn' : 'info', ic: 'scale', title: `${ch > 0 ? 'Up' : 'Down'} ${Math.abs(ch * 100).toFixed(0)}% in ${Math.round((wl.t - wOld.t) / (7 * DAY))} weeks`, sum: `${wOld.kg} kg to ${wl.kg} kg.`, what: ch < 0 ? (diet ? 'If this is a planned diet, AAHA suggests 1 to 2% of body weight a week as a safe pace.' : 'Unplanned weight loss can be an early sign of illness, even when a dog seems well.') : 'Gradual gain is usually food and treats creeping up, but sudden gain can be fluid or hormonal.', todo: ['Weigh at the same time of day, on the same scales.', 'Check the food plan in Needs.'], vet: ch < 0 && !diet ? (ch <= -0.1 ? 'Unplanned loss of 10% or more should be checked by a vet as a priority.' : 'Mention it at the next vet visit, sooner if it keeps dropping or anything else changes.') : '', src: ch < 0 && !diet ? ['bvna'] : ['aaha'] }); } }
  // ---- insurance: money left on the table ----
  { const old = vetBills(d).filter(x => billState(x) === 'to' && now - x.t > 14 * DAY), amt = old.reduce((s, x) => s + (+x.amt || 0), 0);
    if (old.length && policyOf(d)) add({ id: 'claims', lvl: 'info', ic: 'doc', title: `${money(amt, 2)} of vet bills not claimed yet`, sum: `${old.length} bill${old.length === 1 ? '' : 's'} older than two weeks. Most insurers set a time limit for claims.`, what: 'Check your policy for the claim deadline: it\'s often a few months from treatment.', todo: ['Export the claim PDF from Care > Spending > Bills and export.', 'Mark them as sent once you\'ve submitted.'], vet: '', src: [], act: ['Open bills', 'ins'] }); }
  // ---- dog licence ----
  { const li = licenceInfo(d); if (li && li.days != null && li.days < 0) add({ id: 'licence', lvl: 'info', ic: 'doc', title: 'Dog licence has expired', sum: IRL ? 'Every dog in Ireland needs a licence: €20 a year or €140 for life, at licences.ie or any post office.' : 'Renew it with your local council or licensing body.', what: IRL ? 'Dog wardens check licences, and having no licence can mean an on-the-spot fine.' : '', todo: IRL ? ['Renew online at licences.ie, or at any post office.', 'A lifetime licence costs the same as 7 years of annual ones.'] : ['Renew with your local licensing body.'], vet: '', src: IRL ? ['govlic'] : [] });
  else if (IRL && !careOf(d).record.licNo && !careOf(d).record.licType && (careOf(d).totals.walk || 0) > 10) add({ id: 'nolicence', lvl: 'info', ic: 'doc', title: 'Add her dog licence'.replace('her', P.pos), sum: `Keep the number here so you, and anyone minding ${N}, always have it.`, what: 'Every dog in Ireland over four months old needs a licence: €20 a year or €140 for the dog\'s lifetime.', todo: ['Find the licence number on the licence An Post sent you.', 'Add it under Vet, in Health.'], vet: '', src: ['govlic'], act: ['Add licence', 'lic'] }); }
  // ---- against her own normal ----
  { let walkFlag = out.some(o => o.id === 'lowwalk'); for (const f of normalFlags(d)) { const isWalk = ['base-walks', 'base-walkMin', 'base-km'].includes(f.id); if (isWalk && walkFlag) continue; if (isWalk) walkFlag = true; add(f); } }
  // ---- good news, only when nothing else is going on ----
  const ideal = recent('potty', 5 * DAY, x => x.poo && x.stool);
  if (!out.length && ideal.length >= 4 && ideal.every(x => x.stool === 'ideal')) add({ id: 'goodpoo', lvl: 'good', ic: 'potty', title: 'Ideal poos all week', sum: 'Boring is beautiful. Gut looks happy.', what: '', todo: [], vet: '', src: [] });
  const snooze = store.get('insSnooze', {});
  return out.filter(o => !(snooze[d.id + ':' + o.id] > now)).sort((a, b) => LVL[a.lvl] - LVL[b.lvl]);
}
function insightHTML(o, open) {
  const src = (o.src || []).map(k => SRC[k]).filter(Boolean);
  return `<div class="ins ins-${o.lvl}${open ? ' open' : ''}" data-ins="${esc(o.id)}"><button type="button" class="insh" aria-expanded="${!!open}"><i>${icon(o.ic || 'health')}</i><span><b>${esc(o.title)}</b><small>${esc(o.sum)}</small></span><em aria-hidden="true">›</em></button>
  <div class="insb">${o.what ? `<h5>What it could mean</h5><p>${esc(o.what)}</p>` : ''}${o.todo && o.todo.length ? `<h5>What you can do</h5><ul>${o.todo.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${o.vet ? `<div class="insvet"><b>When to call the vet</b><p>${esc(o.vet)}</p></div>` : ''}
  ${src.length ? `<p class="inssrc">Based on ${src.map(s => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(' · ')}. General guidance, not a diagnosis.</p>` : ''}
  <div class="insact">${o.act ? `<button type="button" class="btn dark" data-insact="${esc(o.act[1])}">${esc(o.act[0])}</button>` : ''}<button type="button" class="btn" data-insok="${esc(o.id)}">Got it</button><button type="button" class="tlink inslink" data-askq="${esc(o.title)}">Ask about this</button></div></div></div>`;
}
function renderInsights(d) {
  const box = $('hIns'); if (!box) return; const list = d ? insightsFor(d) : [];
  box.hidden = !list.length; if (!list.length) { box.innerHTML = ''; return; }
  const show = box.dataset.all ? list : list.slice(0, 3), n = list.filter(o => o.lvl !== 'good').length;
  box.innerHTML = `<div class="head"><h3 style="margin:0">${n ? `What I've noticed` : 'Good news'}</h3>${n ? `<span class="small muted">${n} thing${n === 1 ? '' : 's'}</span>` : ''}</div>` + show.map((o, i) => insightHTML(o, i === 0 && o.lvl === 'urgent')).join('') + (list.length > 3 ? `<button type="button" class="pill hlmore" data-insall>${box.dataset.all ? 'Show less' : `Show all ${list.length}`}</button>` : '');
}
document.addEventListener('click', e => {
  const hd = e.target.closest('.insh'); if (hd) { const el = hd.parentElement, o = el.classList.toggle('open'); hd.setAttribute('aria-expanded', String(o)); return; }
  const ok = e.target.closest('[data-insok]'); if (ok) { const d = activeDog(), s = store.get('insSnooze', {}); s[d.id + ':' + ok.dataset.insok] = Date.now() + DAY; for (const k of Object.keys(s)) if (s[k] < Date.now()) delete s[k]; store.set('insSnooze', s); renderInsights(d); setMood(d); return; }
  if (e.target.closest('[data-insall]')) { const b = $('hIns'); b.dataset.all ? delete b.dataset.all : (b.dataset.all = '1'); renderInsights(activeDog()); return; }
  const a = e.target.closest('[data-insact]'); if (a) { const k = a.dataset.insact;
    if (k === 'walk') startWalk(); else if (k === 'meal' || k === 'potty') openLog(null, k); else if (k === 'vet') { const b = document.querySelector('[data-open="vet"], #vetBtn, #cVet'); b ? b.click() : showTab('care'); } else if (k === 'wx') { renderForecast(); openSheetById('fcSheet'); } else if (k === 'lic') $('cRecEdit').click(); else if (k === 'ins') { showTab('care'); setTimeout(() => { const p = document.querySelector('[data-c="spend"]'); p && p.click(); openYear(Date.now()); }, 60); } }
});


/* ---------- First-run tour: four cards, once ---------- */
const INTRO_DOGS = [{ breeds: ['frenchie'], colour: 'fawn' }, { breeds: ['gsd'], colour: 'sable' }, { breeds: ['cocker'], colour: 'golden' }];
function tourCards(d, phase) {
  if (phase === 'intro') return [
    { dog: INTRO_DOGS[0], m: 'happy', t: 'Speaks dog.', s: 'Film them and Pawlez-vous reads posture, face and sounds, then tells you what they\'re probably thinking, in their own voice.' },
    { dog: INTRO_DOGS[1], m: 'alert', t: 'Never forgets a walk.', s: 'Or a meal, a poo, a flea treatment or a vet bill. Walks, food, health, training and insurance in one place. It connects the dots and tells you when something looks off.' },
    { dog: INTRO_DOGS[2], m: 'happy', t: 'First things first: who\'s the good dog?', s: 'Name, breed and a photo. About a minute. You can add more dogs later.', cta: 'Meet your dog' }
  ];
  const P = pron(d), N = d.name, seen = store.get('introSeen', 0);
  return [
    { dog: d, m: 'happy', t: `Hi. I'm ${N}. I live here now.`, s: `Tap my words to hear me say them. Tap my name for everything about me. Tap my nose and see what happens.` },
    ...(seen ? [] : [{ dog: d, m: 'alert', t: `Film me and I'll tell you what I'm thinking.`, s: `Translate reads posture, face and sounds, using animal-behaviour research. Tell me when I've got it wrong and I get better.` }]),
    { dog: d, m: 'calm', t: `Log my day. I'll do the worrying.`, s: `Meals and walks sit in a row under me. Tap one when it’s done. The rest of my life goes in the diary.`, cta: 'Let\'s go' }
  ];
}
let tourI = 0, tourPhase = 'hello', tourList = [];
function openTour(phase) {
  tourPhase = phase || 'hello'; const d = activeDog(); if ((tourPhase === 'hello' && !d) || !$('tour')) return;
  if (tourPhase === 'intro') store.set('introSeen', 1); else store.set('tourDone', 1);
  tourList = tourCards(d, tourPhase);
  const SC = tourPhase === 'intro' ? ['dusk', 'dawn', 'night'] : ['day', 'dusk', 'night'];
  $('tourTrack').innerHTML = tourList.map((c, i) => `<section class="tcard" aria-label="${i + 1} of ${tourList.length}" style="background-image:url(scenes/${SC[i % 3]}.jpg)"><svg class="lineart draw" aria-hidden="true"></svg><canvas class="cutc" aria-hidden="true"></canvas><div class="tdshade"></div><div class="ttxt"><h2 class="voice">${esc(c.t)}</h2><p>${esc(c.s)}</p></div></section>`).join('');
  requestAnimationFrame(() => [...$('tourTrack').children].forEach(async (el, i) => { const c = tourList[i], h = el.querySelector('h2'); fitHead(h, 46, 30); const o = tourPhase === 'intro' ? await olArt(c.dog) : olNow(c.dog) || await Promise.race([olFor(c.dog), new Promise(r => setTimeout(r, 2500))]) || await olArt(c.dog); if (!o || !el.isConnected) return; const W3 = el.clientWidth, WW = Math.min(W3, 520), bot = el.querySelector('.ttxt').offsetTop + 12, P = olPlace(o, WW, 120, bot); P.l += (W3 - WW) / 2; const L = olCss(o, P), sv = el.querySelector('svg'), cv = el.querySelector('canvas'); olPaint(cv, o, P, SC[i % 3]); cv.style.setProperty('--fade', `${Math.max(40, Math.min(92, (bot - 60 - P.t) / (o.h * P.s) * 100)).toFixed(0)}%`); sv.innerHTML = litLine(L, { tone: 'warm', w: 3, glow: .9 }); }));
  $('tourDots').innerHTML = tourList.map((_, i) => `<i data-i="${i}"></i>`).join('');
  $('tourBrand').hidden = tourPhase !== 'intro'; $('tour').hidden = false; document.body.classList.add('touring'); tourI = 0; $('tourTrack').scrollLeft = 0; tourPaint();
  requestAnimationFrame(() => $('tour').classList.add('in'));
}
function tourPaint() {
  const n = $('tourTrack').children.length;
  for (const [i, el] of [...$('tourDots').children].entries()) el.classList.toggle('on', i === tourI);
  for (const [i, el] of [...$('tourTrack').children].entries()) el.classList.toggle('on', i === tourI);
  const c = tourList[tourI] || {}, pal = palOf(c.dog); $('tour').style.setProperty('--st1', pal.stage[0]); $('tour').style.setProperty('--st2', pal.stage[1]);
  $('tourNext').textContent = tourI === n - 1 ? (c.cta || 'Let\'s go') : 'Next'; $('tourSkip').style.visibility = tourI === n - 1 ? 'hidden' : '';
  $('tourSkip').textContent = tourPhase === 'intro' ? 'Skip to setup' : 'Skip';
}
function tourGo(i) { const n = $('tourTrack').children.length; tourI = Math.max(0, Math.min(n - 1, i)); $('tourTrack').scrollTo({ left: tourI * $('tourTrack').clientWidth, behavior: calmMotion() ? 'auto' : 'smooth' }); tourPaint(); }
function closeTour() { const phase = tourPhase; $('tour').classList.remove('in'); document.body.classList.remove('touring'); setTimeout(() => { $('tour').hidden = true; if (phase === 'intro') { if (!activeDog()) openEditor(null); return; } const d = activeDog(); if (d) { buddyReact('party'); say(pick(comp(d).pet), 5000); } }, calmMotion() ? 0 : 350); }
$('tourNext').addEventListener('click', () => tourI >= $('tourTrack').children.length - 1 ? closeTour() : tourGo(tourI + 1));
$('tourSkip').addEventListener('click', closeTour);
$('tourTrack').addEventListener('scroll', () => { const i = Math.round($('tourTrack').scrollLeft / $('tourTrack').clientWidth); if (i !== tourI) { tourI = i; tourPaint(); } }, { passive: true });
$('tourDots').addEventListener('click', e => { const i = e.target.closest('[data-i]'); if (i) tourGo(+i.dataset.i); });
document.addEventListener('keydown', e => { if ($('tour').hidden) return; if (e.key === 'ArrowRight') tourGo(tourI + 1); if (e.key === 'ArrowLeft') tourGo(tourI - 1); if (e.key === 'Escape') closeTour(); });
function maybeTour() { if (store.get('tourDone', 0) || !activeDog() || !$('tour').hidden) return; setTimeout(() => { if (!openSheetId && !store.get('tourDone', 0) && curView === 'home' && $('tour').hidden) openTour('hello'); }, 700); }


/* ---------- Long game: owner level, owner type, streak tracks ---------- */
const OWN_LEVELS = [[0, 'Treat Dispenser'], [150, 'Lead Holder'], [400, 'Poo Bag Professional'], [800, 'Sniff Walk Sommelier'], [1400, 'Belly Rub Technician'], [2200, 'Certified Good Human'], [3300, 'Head of Snacks'], [4700, 'Pack Leader'], [6500, 'Dog Whisperer'], [9000, 'Legend of the Lead']];
function xpOf(d) {
  const c = careOf(d), T = c.totals || {}, rs = S.readings.filter(r => !r.dogId || r.dogId === d.id);
  return Math.round(10 * (T.walk || 0) + 3 * (T.meal || 0) + 4 * (T.potty || 0) + 6 * (T.play || 0) + 6 * (T.groom || 0) + 15 * c.trainLog.filter(x => x.reps).length + 12 * rs.length + 5 * rs.filter(r => r.feedback).length + 25 * c.done.length + 10 * c.weights.length + 20 * Object.keys(d.ms || {}).length + 8 * (c.checks || []).length + ((d.prog && d.prog.gxp) || 0));
}
function levelOf(xp) { let i = 0; while (i < OWN_LEVELS.length - 1 && xp >= OWN_LEVELS[i + 1][0]) i++; const next = OWN_LEVELS[i + 1]; return { n: i + 1, title: OWN_LEVELS[i][1], xp, from: OWN_LEVELS[i][0], to: next ? next[0] : null, next: next ? next[1] : null }; }
const graceOf = it => it.u === 'd' ? 12 * 3600000 : 3 * DAY;
function runStreak(days, sh) {
  sh = sh || 0; const today = ymd(Date.now()); let n = 0, t = day0(Date.now()); const rest = {};
  if (!days.has(today)) t -= DAY;
  for (let i = 0; i < 800; i++, t -= DAY) { const k = ymd(t); if (days.has(k)) { n++; continue; } const m = k.slice(0, 7); if ((rest[m] || 0) < 2 && n > 0) { rest[m] = (rest[m] || 0) + 1; continue; } if (n > 0 && sh > 0) { sh--; continue; } break; }
  return n;
}
function weekKey(t) { const x = new Date(day0(t)); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x.getTime()); }
function weekStreak(times, min) {
  const per = {}; for (const t of times) { const k = weekKey(t); per[k] = (per[k] || 0) + 1; }
  let n = 0, t = Date.now(); if (!((per[weekKey(t)] || 0) >= min)) t -= 7 * DAY;
  for (let i = 0; i < 200; i++, t -= 7 * DAY) { if ((per[weekKey(t)] || 0) >= min) n++; else break; }
  return n;
}
function upToDate(d) {
  const c = careOf(d); if (!c.items.length) return null;
  const now = Date.now(); if (c.items.some(it => dueOf(it) + graceOf(it) < now)) return 0;
  const lateAt = c.done.filter(x => x.late).reduce((a, x) => Math.max(a, x.t), 0);
  const since = Math.max(lateAt, Math.min(...c.items.map(it => it.start || it.last || now)));
  return Math.max(0, Math.floor((day0(now) - day0(since)) / DAY));
}
function tracksOf(d) {
  const c = careOf(d), rs = S.readings.filter(r => !r.dogId || r.dogId === d.id);
  const walkDays = new Set(c.log.filter(x => x.k === 'walk').map(x => ymd(x.t)));
  const utd = upToDate(d);
  return [
    { id: 'care', ic: 'star', n: streakOf(d).n, u: 'day', name: 'Daily care', hint: 'Walks, meals, water and some play' },
    { id: 'walk', ic: 'walk', n: runStreak(walkDays, (d.prog && d.prog.shields) || 0), u: 'day', name: 'Walks', hint: 'At least one walk a day' },
    { id: 'vet', ic: 'health', n: utd, u: 'day', name: 'Up to date', hint: utd == null ? 'Add a care plan to start' : 'Nothing on the care plan overdue' },
    { id: 'train', ic: 'train', n: weekStreak(c.trainLog.filter(x => x.reps).map(x => x.t), 2), u: 'week', name: 'Training', hint: 'Two sessions a week' },
    { id: 'bond', ic: 'chat', n: weekStreak(rs.map(r => r.t), 1), u: 'week', name: 'Check-ins', hint: 'Film her once a week' }
  ];
}
const OWNER = {
  adventurer: ['The Adventurer', 'You walk me like we\'re training for something. We\'re not. I\'m not complaining.'],
  chef: ['The Personal Chef', 'You weigh my food and read labels. I\'d leave a review, but: no thumbs.'],
  gut: ['The Gut Whisperer', 'You know more about my poo than anyone should. It\'s weirdly touching.'],
  coach: ['The Coach', 'Sit, down, paw. You\'re relentless. I\'m brilliant. We make it work.'],
  reader: ['The Mind Reader', 'You actually want to know what I\'m thinking. Dangerous, but sweet.'],
  planner: ['The Planner', 'Jabs, worming, fleas: never late. Frankly, it\'s a bit intense. I love it.'],
  all: ['The All-Rounder', 'Walks, food, health, brain games. You\'re basically a whole staff.']
};
function ownerType(d) {
  const c = careOf(d), now = Date.now(), M = 30 * DAY, rs = S.readings.filter(r => (!r.dogId || r.dogId === d.id) && now - r.t < M);
  const first = Math.min(...c.log.map(x => x.t), ...rs.map(r => r.t), now);
  if (now - first < 7 * DAY || c.log.length < 10) return null;
  const n = needsOf(d), L = c.log.filter(x => now - x.t < M);
  const sc = {
    adventurer: L.filter(x => x.k === 'walk').length / (n.walkGoal * 30) + L.filter(x => x.k === 'walk' && (x.dist || x.route)).length / 30,
    chef: (L.filter(x => x.k === 'meal' && x.g).length / 40) + (c.checks || []).filter(x => now - x.t < M).length / 4,
    gut: L.filter(x => x.k === 'potty' && x.stool).length / 25,
    coach: c.trainLog.filter(x => x.reps && now - x.t < M).length / 10,
    reader: (rs.length + rs.filter(r => r.feedback).length) / 12,
    planner: c.done.filter(x => now - x.t < M && !x.late).length / 4
  };
  const ks = Object.keys(sc).sort((a, b) => sc[b] - sc[a]), top = sc[ks[0]], second = sc[ks[1]];
  const key = top > 0.25 && second > 0.6 * top && sc[ks[2]] > 0.5 * top ? 'all' : top > 0.25 ? ks[0] : null;
  return key ? { key, t: OWNER[key][0], line: OWNER[key][1] } : null;
}
const STREAK_MARKS = [3, 7, 14, 30, 50, 100, 200, 365];
function checkProgress(d) {
  if (!d) return; d.prog = d.prog || { best: {}, seen: {} }; let msg = checkWeek(d) || null; msg = checkMonthAndWeek(d) || msg;
  const lv = levelOf(xpOf(d));
  if (d.prog.lvl && lv.n > d.prog.lvl && (!msg || msg[0] === 'goal')) msg = ['level', `Level ${lv.n}`, lv.title, pick(['You\'ve been promoted. No pay rise. I\'m a dog.', 'New title unlocked. I\'ll expect it on the post.', 'Look at you, being responsible. Gross. Proud of you.'])];
  d.prog.lvl = Math.max(d.prog.lvl || 0, lv.n);
  for (const t of tracksOf(d)) {
    if (t.n == null) continue; d.prog.best[t.id] = Math.max(d.prog.best[t.id] || 0, t.n);
    const mark = STREAK_MARKS.filter(m => t.n >= m).pop(); if (mark && mark > (d.prog.seen[t.id] || 0)) { const first = !d.prog.seen[t.id] && t.n > mark; d.prog.seen[t.id] = mark; if (!msg && !first) msg = ['streak', `${mark} ${t.u}s`, `${t.name} streak`, pick(['Look at us. Consistent. Who knew.', 'Don\'t make it weird, but I\'m impressed.', 'Streaks like this are why I tolerate you.'])]; }
  }
  const ot = ownerType(d); if (ot && d.prog.type !== ot.key) { const had = d.prog.type; d.prog.type = ot.key; if (had && !msg) msg = ['type', 'New owner type', ot.t, ot.line]; }
  Store.saveDog(d).catch(() => {});
  if (msg) setTimeout(() => cheer(d, msg), 500);
}
function cheer(d, [kind, big, title, line]) {
  if (!$('cele').hidden || !$('tour').hidden) return;
  setTimeout(() => { sfx('chime'); haptic([12, 40, 12]); }, 120);
  $('celeBud').innerHTML = buddySVG(d).replace('class="dog buddy"', 'class="dog buddy" data-mood="happy"');
  B.celeKind = kind; $('celeShare').textContent = kind === 'find' ? 'Her stash' : kind === 'fact' ? 'Collection' : kind === 'treat' || kind === 'pts' ? 'Progress' : kind === 'goal' || kind === 'perfect' || kind === 'week' ? 'This week' : 'Progress';
  $('celeK').textContent = big; $('celeT').textContent = title; $('celeL').textContent = `“${line}”`;
  $('cele').hidden = false; requestAnimationFrame(() => $('cele').classList.add('in'));
  try { navigator.vibrate && navigator.vibrate([20, 40, 30]); } catch {}
  if (!calmMotion()) { const fx = $('celeFx'); fx.innerHTML = ''; for (let i = 0; i < 26; i++) { const s = document.createElement('i'); s.style.setProperty('--x', `${(Math.random() - .5) * 340}px`); s.style.setProperty('--y', `${-120 - Math.random() * 260}px`); s.style.setProperty('--r', `${Math.random() * 720 - 360}deg`); s.style.background = ['#e2457a', '#f2a15a', '#f2b632', '#3f9a8a', '#7c84c8'][i % 5]; s.style.animationDelay = `${Math.random() * 120}ms`; fx.appendChild(s); } }
  $('tabMe').classList.add('new');
}
function closeCheer() { $('cele').classList.remove('in'); setTimeout(() => { $('cele').hidden = true; buddyReact('party'); }, calmMotion() ? 0 : 300); }
$('celeOk').addEventListener('click', closeCheer);
$('cele').addEventListener('click', e => { if (e.target === $('cele')) closeCheer(); });
$('celeShare').addEventListener('click', () => { const k = B.celeKind; closeCheer(); setTimeout(() => openOwner(k === 'fact' || k === 'find' ? 'facts' : k === 'level' ? 'levels' : k === 'type' ? 'streaks' : k === 'long' ? 'goals' : 'week'), 350); });
function renderProgress(d) {
  const lv = levelOf(xpOf(d)), tr = tracksOf(d), pct = lv.to ? Math.round((lv.xp - lv.from) / (lv.to - lv.from) * 100) : 100;
  $('tdStreak').innerHTML = `<button type="button" class="lvrow" data-own><span class="lvn">${lv.n}</span><span class="lvt"><b>${esc(lv.title)}</b><span class="lvbar"><i style="width:${pct}%"></i></span><small>${lv.to ? `${lv.to - lv.xp} points to ${esc(lv.next)}` : 'Top level. Legend.'}</small></span><em>›</em></button>
  <div class="schips" role="list">${tr.map(t => `<button type="button" role="listitem" class="schip${t.n ? ' lit' : ''}" data-own title="${esc(t.hint)}"><i>${icon(t.ic)}</i><b>${t.n == null ? '–' : t.n}</b><span>${esc(t.name)}<br><small>${t.n == null ? 'Not started' : `${t.u}${t.n === 1 ? '' : 's'}`}</small></span></button>`).join('')}</div>`;
}
document.addEventListener('click', e => { const o = e.target.closest('[data-own]'); if (o) openOwner(o.dataset.own || 'week'); });


// colour weather glyphs: readable at a glance, unlike line icons
const WXC = {
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="#f0b266" stroke-width="2" stroke-linecap="round"><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M5.4 18.6l1.5-1.5M17.1 6.9l1.5-1.5"/></g><circle cx="12" cy="12" r="4.6" fill="#f0b266"/></svg>',
  moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.6A7.6 7.6 0 0 1 9.4 4.5a7.6 7.6 0 1 0 10.1 10.1z" fill="#f2d27a"/></svg>',
  part: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="9" r="4.4" fill="#f0b266"/><path d="M9 2.4v1.6M3.4 9h-1.6M4.9 4.9l1.1 1.1M13.1 4.9 12 6" stroke="#f0b266" stroke-width="1.8" stroke-linecap="round"/><path d="M8.5 20h9.3a3.6 3.6 0 0 0 .4-7.2 5.2 5.2 0 0 0-9.9 1.3 3 3 0 0 0 .2 5.9z" fill="#fff" stroke="#c9d3df" stroke-width="1.2"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 19h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 19z" fill="#fff" stroke="#aab6c4" stroke-width="1.3"/></svg>',
  fog: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16M3 13h18M5 17h14" stroke="#9aa6b4" stroke-width="2.2" stroke-linecap="round"/></svg>',
  rain: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 15z" fill="#fff" stroke="#9aa9bb" stroke-width="1.3"/><path d="M8.5 17.6l-1 2.6M12.5 17.6l-1 2.6M16.5 17.6l-1 2.6" stroke="#a9bccd" stroke-width="2" stroke-linecap="round"/></svg>',
  snow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 15z" fill="#fff" stroke="#9aa9bb" stroke-width="1.3"/><g fill="#a9bccd"><circle cx="8.5" cy="19" r="1.3"/><circle cx="12.5" cy="20.5" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/></g></svg>',
  storm: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 14z" fill="#e9edf2" stroke="#8a97a8" stroke-width="1.3"/><path d="M12.5 14l-2.5 4h3l-2 4" stroke="#f5b400" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
/* ---------- Living weather on the Home photo, and her note about walks ---------- */
function wxNow() { const w = store.get('wx2', null); if (!w || !w.hours || Date.now() - w.at > 6 * 3600000) return null; const n = Date.now(); let best = null; for (const h of w.hours) if (h.t <= n && (!best || h.t > best.t)) best = h; return best; }
function wxKindOf(h) {
  if (!h) return null; const c = h.code;
  return c >= 95 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : (c >= 51 && c <= 57) ? 'drizzle' : (c >= 61 && c <= 67) || (c >= 80 && c <= 82) ? 'rain' : c === 45 || c === 48 ? 'fog' : c === 3 ? 'clouds' : c === 2 || c === 1 ? 'part' : 'clear';
}
const FXS = { raf: 0, kind: '', night: false, parts: [], drops: [], clouds: [], flash: 0, nextFlash: 0, last: 0, vis: true, w: 0, h: 0, dpr: 1, shoot: null };
function fxSize() { const cv = $('hFx'); if (!cv) return; const r = cv.parentElement.getBoundingClientRect(); FXS.dpr = Math.min(2, devicePixelRatio || 1); FXS.w = r.width; FXS.h = r.height; cv.width = Math.round(r.width * FXS.dpr); cv.height = Math.round(r.height * FXS.dpr); }
function fxSeed() {
  const { w, h, kind } = FXS, R = Math.random, P = [], n = { rain: 120, drizzle: 60, storm: 160, snow: 90, clear: 16, stars: 46, fog: 0 }[kind] || 0;
  for (let i = 0; i < n; i++) P.push({ x: R() * w, y: R() * h, z: .4 + R() * .6, s: R() * Math.PI * 2, r: R() }); FXS.parts = P; FXS.drops = [];
  FXS.clouds = kind === 'fog' ? Array.from({ length: 4 }, (_, i) => ({ y: h * (.2 + i * .13), s: R() * 7 })) : [];
}
function fxStart(kind, night) {
  const cv = $('hFx'); if (!cv) return;
  if (kind === FXS.kind && night === FXS.night && FXS.raf) return;
  FXS.kind = kind; FXS.night = night; $('hHero').dataset.wx = kind || '';
  fxSize(); fxSeed(); cancelAnimationFrame(FXS.raf); FXS.raf = 0;
  if (!kind) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); return; }
  if (calmMotion()) { fxDraw(0, true); return; }
  const loop = t => { FXS.raf = requestAnimationFrame(loop); if (!FXS.vis || document.hidden || t - FXS.last < 30) return; const dt = Math.min(3, (t - FXS.last) / 16.7 || 1); FXS.last = t; fxDraw(dt, false, t); };
  FXS.raf = requestAnimationFrame(loop);
}
function fxDraw(dt, still, t) {
  const cv = $('hFx'); if (!cv) return; const g = cv.getContext('2d'), { w, h, kind } = FXS; t = t || 0; g.setTransform(FXS.dpr, 0, 0, FXS.dpr, 0, 0); g.clearRect(0, 0, w, h);
  if (kind === 'rain' || kind === 'drizzle' || kind === 'storm') {
    const sp = kind === 'drizzle' ? 7 : 13, len = kind === 'drizzle' ? 10 : 24; g.lineCap = 'round';
    for (const p of FXS.parts) { p.y += sp * p.z * dt; p.x -= 1.500 * p.z * dt; if (p.y > h * .9) { p.y = -30; p.x = Math.random() * (w + 60); } g.strokeStyle = `rgba(226,238,246,${(.10 + .20 * p.z) * Math.max(0, 1 - Math.max(0, p.y - h * .5) / (h * .3))})`; g.lineWidth = .5 + p.z * .7; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - len * .115 * p.z, p.y + len * p.z); g.stroke(); }
    if (kind === 'storm' && !still) { if (t > FXS.nextFlash) { FXS.flash = .22; FXS.nextFlash = t + 7000 + Math.random() * 9000; } if (FXS.flash > 0) { g.fillStyle = `rgba(226,236,250,${FXS.flash})`; g.fillRect(0, 0, w, h * .6); FXS.flash -= .018 * dt; } }
  }
  if (kind === 'snow') for (const p of FXS.parts) { p.y += (.3 + p.z * .9) * dt; p.x += Math.sin(p.s + t / 1500) * .4 * dt; if (p.y > h * .85) { p.y = -6; p.x = Math.random() * w; } g.fillStyle = `rgba(255,255,255,${(.3 + .5 * p.z) * Math.max(0, 1 - Math.max(0, p.y - h * .5) / (h * .32))})`; g.beginPath(); g.arc(p.x, p.y, .7 + p.z * 1.900, 0, 7); g.fill(); }
  if (kind === 'fog') for (const c of FXS.clouds) { const y = c.y + Math.sin(t / 9000 + c.s) * 16, a = .10 + .05 * Math.sin(t / 5000 + c.s), fg = g.createLinearGradient(0, y - 60, 0, y + 60); fg.addColorStop(0, 'rgba(225,230,228,0)'); fg.addColorStop(.5, `rgba(225,230,228,${a})`); fg.addColorStop(1, 'rgba(225,230,228,0)'); g.fillStyle = fg; g.fillRect(0, y - 60, w, 120); }
  if (kind === 'stars') { for (const p of FXS.parts) { if (p.y > h * .32) p.y *= .32; g.fillStyle = `rgba(255,255,255,${.1 + .7 * Math.abs(Math.sin(p.s + t / (1100 + p.r * 1600)))})`; g.beginPath(); g.arc(p.x, p.y, .4 + p.z * .6, 0, 7); g.fill(); }
    if (!still) { if (!FXS.shoot && Math.random() < .0014 * dt) FXS.shoot = { x: Math.random() * w * .6, y: 40 + Math.random() * h * .16, l: 0 }; const s = FXS.shoot; if (s) { s.l += 8 * dt; const a = Math.max(0, 1 - s.l / 210), lg = g.createLinearGradient(s.x + s.l - 60, s.y + (s.l - 60) * .35, s.x + s.l, s.y + s.l * .35); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, `rgba(255,255,255,${a})`); g.strokeStyle = lg; g.lineWidth = 1.300; g.beginPath(); g.moveTo(s.x + s.l - 60, s.y + (s.l - 60) * .35); g.lineTo(s.x + s.l, s.y + s.l * .35); g.stroke(); if (a <= 0) FXS.shoot = null; } } }
  // on a dry day, a little drifting light
  if (kind === 'clear') for (const p of FXS.parts) { p.x += .10 * p.z * dt; p.y += Math.sin(p.s + t / 2600) * .06 * dt; if (p.x > w + 10) p.x = -10; const y = h * (.3 + p.r * .26), a = .10 + .16 * Math.abs(Math.sin(p.s + t / 3400)); g.fillStyle = `rgba(255,232,190,${a})`; g.beginPath(); g.arc(p.x, y, .8 + p.z * 1.600, 0, 7); g.fill(); }
}
function fxApply() {
  if (!activeDog() || !$('hFx')) return; const C = sceneNow(); $('hHero').dataset.fx = C.wet || C.kind === 'snow' ? 'front' : 'back';
  fxStart(C.wet ? C.kind : C.kind === 'snow' ? 'snow' : C.kind === 'fog' ? 'fog' : C.scene === 'night' ? 'stars' : C.scene === 'cloud' ? '' : 'clear', C.scene === 'night');
}
if ('IntersectionObserver' in window) new IntersectionObserver(es => { for (const e of es) FXS.vis = e.isIntersecting; }).observe($('hHero'));
addEventListener('resize', () => { if (FXS.kind) { fxSize(); fxSeed(); } });
// the hero changes height as its words change: keep the canvas matched, or the sun stretches into an egg
if ('ResizeObserver' in window) { let rw = 0, rh = 0; new ResizeObserver(es => { const r = es[0].contentRect; if (Math.abs(r.width - rw) < 2 && Math.abs(r.height - rh) < 2) return; rw = r.width; rh = r.height; if (FXS.kind) { fxSize(); fxSeed(); if (calmMotion()) fxDraw(0, true); } }).observe($('hHero')); }

function walkNote(d) {
  const P = pron(d), w2 = store.get('wx2', null), hr = new Date().getHours(), R = ringsFor(d, Date.now()), done = R.walks, goal = R.goal, L = wxLimits(d), V = lines(d);
  if (!w2 || !w2.hours || Date.now() - w2.at > 6 * 3600000) return { v: 'set', t: 'Tell me where we are and I\'ll tell you when to walk me. Bossily.', s: 'Set your location' };
  const now = wxNow(), r = now ? rateHour(d, now) : null, lab = now ? WMO(now.code)[0].toLowerCase() : '', temp = now ? Math.round(now.feels != null ? now.feels : now.temp) : null, tf = now && now.feels != null && Math.round(now.feels) !== Math.round(now.temp) ? `feels like ${temp}` : `${temp}`;
  const HD = dayHours(d), end = day0(Date.now()) + (HD.b - 1.5) * 3600000, later = bestWindow(d, w2.hours, Date.now() + 3600000, end), tmrw = bestWindow(d, w2.hours, day0(Date.now()) + DAY + HD.w * 3600000, day0(Date.now()) + DAY + (HD.b - 1.5) * 3600000);
  const win = x => x ? (x.end > x.start ? `${hh(x.start)}–${hh(x.end + 3600000)}` : `around ${hh(x.start)}`) : '';
  const soon = w2.hours.filter(x => x.t > Date.now() && x.t < Date.now() + 3 * 3600000), turns = soon.find(x => rateHour(d, x).s <= 1 && (x.pp >= 60 || x.rain >= 1));
  const tally = done === 0 ? 'No walks yet today.' : done >= goal ? `${done} walk${done > 1 ? 's' : ''} done.` : `${done} of ${goal} walks so far.`;
  if (hr >= Math.min(23, HD.b - 1) || hr < HD.w - 1) return { v: 'night', t: done >= goal ? `${tally} I'm off duty. Tomorrow's best: ${win(tmrw) || 'morning'}.` : `Too late now, I'm in my pyjamas. First thing tomorrow, ${win(tmrw) || 'morning'}. ${done < goal ? 'You owe me.' : ''}`.trim(), s: tally };
  if (done >= goal) return { v: 'done', t: r && r.s >= 3 && hr < 19 ? `${tally} But it's ${tf}° and ${lab}. A bonus sniff would not be refused.` : `${tally} I'm retiring to the sofa. Wake me for dinner.`, s: `${cap(tf)}° · ${lab}` };
  if (r && r.s >= 2) return { v: 'now', t: turns ? `Now. It's ${lab} and ${tf}°, but ${WMO(turns.code)[0].toLowerCase()} from ${hh(turns.t)}. Grab the lead.` : `Walk me now. ${cap(tf)}°, ${lab}. ${done ? 'One more would be lovely.' : 'I\'ve been very patient.'}${now && !now.day ? ' Bring a light.' : ''}`, s: tally };
  const why = r && r.why[0] ? r.why[0].replace(/^\d+°: /, '') : lab;
  if (later && later.s >= 2) return { v: 'later', win: win(later), t: `Not now: ${why}. ${(s => s.charAt(0).toUpperCase() + s.slice(1))(win(later))} looks better. Quick loo trip till then.`, s: tally };
  if (L.brachy && temp >= L.warm) return { v: 'skip', t: `Too hot for my face today. Short loo trips in the shade, then I'm lying on the tiles.`, s: tally };
  return { v: 'skip', t: V.wxBad || `It's grim all day. Quick loo trips only.`, s: tally };
}
function renderNote(d) {
  const el = $('hNote'); if (!el) return; if (!d) { el.hidden = true; return; }
  const n = walkNote(d), h = wxNow(), k = h ? WMO(h.code)[1] : 'sun';
  el.hidden = false; el.dataset.v = n.v; const act = n.v === 'set' ? '<button type="button" class="btn dark" data-fcopen>Set location</button>' : `${n.v === 'night' ? '' : `<button type="button" class="btn ${n.v === 'now' ? 'dark' : ''}" data-walkgo>Start a walk</button>`}<button type="button" class="btn" data-fcopen>Forecast</button>`;
  el.innerHTML = `<span class="wnh"><i>${wxIcon(n.v === 'night' ? 'moon' : k)}</i>Note from ${esc(d.name)}<em>${n.v === 'now' ? 'Walk now' : n.v === 'later' ? 'Walk later' : n.v === 'done' ? 'Walked' : n.v === 'night' ? 'Tomorrow' : n.v === 'set' ? '' : 'Short ones'}</em></span><span class="wnt">${esc(n.t)}</span>${n.s ? `<span class="wns">${esc(n.s)}</span>` : ''}<span class="wnact">${act}</span>`;
}
document.addEventListener('click', e => { if (e.target.closest('[data-walkgo]')) return startWalk(); if (e.target.closest('[data-fcopen]') || (e.target.closest('#hNote') && !e.target.closest('button'))) { renderForecast(); openSheetById('fcSheet'); } });


/* ---------- Goals: this week's targets, long-term goals, lifetime totals ---------- */
function weekStart(t) { const x = new Date(day0(t)); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); }
function lifeOf(d) {
  const c = careOf(d), a = c.arch || { km: 0, min: 0, walks: 0 }, w = c.log.filter(x => x.k === 'walk');
  return { km: a.km + w.reduce((s, x) => s + (x.dist || 0), 0), min: a.min + w.reduce((s, x) => s + (x.dur || 0), 0), walks: (c.totals.walk || 0), reads: S.readings.length, tricks: masteredOf(d).length };
}
function masteredOf(d) {
  const c = careOf(d), by = {};
  for (const x of c.trainLog) if (x.reps && x.skill) (by[x.skill] = by[x.skill] || []).push(x);
  return Object.keys(by).filter(k => { const s = by[k].sort((a, b) => a.t - b.t).slice(-2); return s.length === 2 && s.every(x => x.hits / x.reps >= .8); });
}
// This week's targets are fixed when the week starts: a floor, or about 10% above your last three weeks, whichever is higher (with a ceiling)
function weekTargets(d) {
  const c = careOf(d), n = needsOf(d), ws = weekStart(Date.now()), key = ymd(ws), young = n.stage === 'puppy';
  d.prog = d.prog || { best: {}, seen: {} }; d.prog.wt = d.prog.wt || {};
  if (d.prog.wt[key]) return d.prog.wt[key];
  const past = (f, k) => { const out = []; for (let w = 1; w <= 3; w++) { const a = ws - w * 7 * DAY, b = a + 7 * DAY; out.push(f(a, b)); } return out.reduce((s, x) => s + x, 0) / 3; };
  const cnt = (arr) => (a, b) => arr.filter(x => x.t >= a && x.t < b).length;
  const firstUse = Math.min(...c.log.map(x => x.t), Date.now()), history = ws - firstUse >= 14 * DAY;
  const adapt = (floor, cap, avg) => Math.min(cap, Math.max(floor, history ? Math.round(avg * 1.1) : floor));
  const T = {
    play: adapt(n.energy === 'high' ? 6 : n.energy === 'low' ? 4 : 5, 10, past(cnt(c.log.filter(x => x.k === 'play')))),
    train: adapt(young ? 5 : 4, 10, past(cnt(c.trainLog.filter(x => x.reps)))),
    bond: adapt(3, 7, past(cnt(S.readings)))
  };
  d.prog.wt[key] = T; for (const k of Object.keys(d.prog.wt)) if (fromYmd(k) < ws - 60 * DAY) delete d.prog.wt[k];
  Store.saveDog(d).catch(() => {}); return T;
}
function weeklyGoals(d) {
  const c = careOf(d), n = needsOf(d), ws = weekStart(Date.now()), inW = x => x.t >= ws, young = n.stage === 'puppy', WT = weekTargets(d);
  const mins = young ? 0 : exTarget(d).min;
  const walks = c.log.filter(x => x.k === 'walk' && inW(x));
  const G = [
    mins ? { id: 'walk', ic: 'walk', name: 'Walk time', unit: 'min', have: walks.reduce((a, x) => a + (x.dur || 20), 0), goal: mins * 7, why: `About ${mins} minutes a day suits ${n.energyLabel || 'her'} energy level. Walks without a time count as 20 minutes.` }
      : { id: 'walk', ic: 'walk', name: 'Walks', unit: '', have: walks.length, goal: n.walkGoal * 7, why: 'Short, frequent outings suit growing joints.' },
    { id: 'train', ic: 'train', name: 'Training', unit: '', have: c.trainLog.filter(x => x.reps && inW(x)).length, goal: WT.train, why: 'Short, frequent sessions beat one long one. Use the guided tricks in Behaviour.' },
    { id: 'play', ic: 'play', name: 'Play', unit: '', have: c.log.filter(x => x.k === 'play' && inW(x)).length, goal: WT.play, why: 'Play and sniffing games tire the brain as well as the legs.' },
    { id: 'bond', ic: 'chat', name: 'Check-ins', unit: '', have: S.readings.filter(inW).length, goal: WT.bond, why: 'Regular check-ins build the picture of how she\'s really feeling, and make changes easier to spot.' }
  ];
  for (const g of G) { g.pct = Math.min(1, g.have / g.goal); g.done = g.have >= g.goal; g.why = g.why.replace(/\bher\b/g, pron(d).pos === 'his' ? 'his' : 'her').replace(/\bshe\b/g, pron(d).subj); }
  return G;
}
const LONG_GOALS = [
  { id: 'km50', ic: 'walk', name: 'Walk 50 km together', unit: 'km', goal: 50, have: (d, L) => L.km, rate: d => kmRate(d) },
  { id: 'km250', ic: 'walk', name: 'Walk 250 km together', unit: 'km', goal: 250, have: (d, L) => L.km, rate: d => kmRate(d) },
  { id: 'tricks3', ic: 'train', name: 'Master 3 tricks', unit: '', goal: 3, have: (d, L) => L.tricks, tip: 'A trick counts as mastered at 80% success two sessions running.' },
  { id: 'tricks8', ic: 'train', name: 'Master every trick', unit: '', goal: 8, have: (d, L) => L.tricks },
  { id: 'streak30', ic: 'walk', name: '30-day walk streak', unit: 'days', goal: 30, have: d => tracksOf(d)[1].n || 0, tip: 'Two rest days a month don\'t break it.' },
  { id: 'perfect4', ic: 'star', name: '4 perfect weeks', unit: '', goal: 4, have: d => Object.values((d.prog && d.prog.weeks) || {}).filter(w => w.perfect).length, tip: 'Hit all four weekly goals in a week.' },
  { id: 'reads25', ic: 'chat', name: '25 check-ins', unit: '', goal: 25, have: (d, L) => L.reads },
  { id: 'weight', ic: 'scale', name: 'Reach a healthy weight', unit: 'kg', only: d => !!weightPlan(d), goal: d => weightPlan(d).lose, have: d => weightPlan(d).lost, rate: d => weightRate(d), tip: 'Aim for 1 to 2% of body weight a week (AAHA).' }
];
function weightPlan(d) {
  const c = careOf(d); if (!c.bcs || c.bcs < 4 || !c.weights.length) return null;
  const ws = c.weights.slice().sort((a, b) => a.t - b.t), start = (d.goalStart && d.goalStart.kg) || ws[0].kg, now = ws[ws.length - 1].kg, target = Math.round(start / (c.bcs >= 5 ? 1.35 : 1.15) * 10) / 10;
  return { start, now, target, lose: Math.round((start - target) * 10) / 10, lost: Math.max(0, Math.round((start - now) * 10) / 10) };
}
function kmRate(d) { const c = careOf(d), w = c.log.filter(x => x.k === 'walk' && Date.now() - x.t < 28 * DAY); return w.reduce((s, x) => s + (x.dist || 0), 0) / 28; }
function weightRate(d) { const ws = careOf(d).weights.filter(x => Date.now() - x.t < 42 * DAY).sort((a, b) => a.t - b.t); return ws.length >= 2 ? Math.max(0, (ws[0].kg - ws[ws.length - 1].kg) / Math.max(1, (ws[ws.length - 1].t - ws[0].t) / DAY)) : 0; }
function activeGoals(d) {
  const ok = LONG_GOALS.filter(g => !g.only || g.only(d));
  if (!d.goals) d.goals = [ok.find(g => g.id === 'weight') ? 'weight' : 'km50', 'tricks3', 'streak30'].filter(id => ok.some(g => g.id === id));
  const L = lifeOf(d);
  return d.goals.map(id => ok.find(g => g.id === id)).filter(Boolean).map(g => {
    const goal = typeof g.goal === 'function' ? g.goal(d) : g.goal, have = Math.min(goal, Math.max(0, g.have(d, L))), r = g.rate ? g.rate(d) : 0;
    const left = goal - have, eta = r > 0 && left > 0 ? Math.ceil(left / r) : null;
    return { ...g, goal, have, pct: goal ? have / goal : 0, done: have >= goal, eta };
  });
}
const fmtN = (v, u) => u === 'km' ? (Math.round(v * 10) / 10).toString() : Math.round(v).toString();
function miniRing(p, cls) { const C = 2 * Math.PI * 15; return `<svg class="mring ${cls || ''}" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="bg"/>${p > 0 ? `<circle cx="18" cy="18" r="15" class="fg" stroke-dasharray="${(C * Math.min(1, p)).toFixed(1)} ${C.toFixed(1)}"/>` : ''}</svg>`; }
function checkWeek(d) {
  d.prog = d.prog || { best: {}, seen: {} }; d.prog.weeks = d.prog.weeks || {}; const ws = weekStart(Date.now()), k = ymd(ws), W = d.prog.weeks[k] = d.prog.weeks[k] || { done: [] };
  let msg = null;
  for (const g of weeklyGoals(d)) if (g.done && !W.done.includes(g.id)) { W.done.push(g.id); d.prog.gxp = (d.prog.gxp || 0) + 40; msg = msg || ['goal', 'Weekly goal', `${g.name}: done`, pick(['Goal smashed. I\'ll pretend I wasn\'t keeping score.', 'Look at us, hitting targets like a proper household.', 'Done. I expect a medal. A biscuit-shaped one.'])]; }
  if (W.done.length >= 4 && !W.perfect) { W.perfect = 1; d.prog.gxp = (d.prog.gxp || 0) + 100; msg = ['perfect', 'Perfect week', 'All four goals hit', 'Walked, trained, played and understood. I\'ve never been so well managed.']; }
  for (const g of activeGoals(d)) { d.prog.gdone = d.prog.gdone || {}; if (g.done && !d.prog.gdone[g.id]) { d.prog.gdone[g.id] = Date.now(); d.prog.gxp = (d.prog.gxp || 0) + 150; msg = ['long', 'Goal complete', g.name, 'Long game, won. Pick a new goal, overachiever.']; } }
  for (const key of Object.keys(d.prog.weeks)) if (fromYmd(key) < ws - 120 * DAY) delete d.prog.weeks[key];
  return msg;
}
function renderGoalsCard(d) {
  const box = $('hProg'); if (!box) return; if (!d) { box.hidden = true; return; }
  const G = weeklyGoals(d), n = G.filter(g => g.done).length, lv = levelOf(xpOf(d)), pct = lv.to ? Math.round((lv.xp - lv.from) / (lv.to - lv.from) * 100) : 100;
  const dleft = 7 - Math.floor((day0(Date.now()) - weekStart(Date.now())) / DAY);
  box.hidden = false;
  box.innerHTML = `<div class="head"><h3>This week</h3><button class="tlink" data-own="week">See all</button></div>
  <p class="gsub">${n === 4 ? 'All four goals hit. Perfect week.' : `${n} of 4 goals · ${dleft} day${dleft === 1 ? '' : 's'} left`}</p>
  <div class="gwk">${G.map(g => `<button type="button" class="gw${g.done ? ' done' : ''}" data-own="week"><span class="gr">${miniRing(g.pct)}<i>${g.done ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : icon(g.ic)}</i></span><b>${esc(g.name)}</b><small>${g.done ? 'Done' : `${fmtN(g.have)}/${fmtN(g.goal)}${g.unit ? ' ' + g.unit : ''}`}</small></button>`).join('')}</div>
  ${(() => { const mc = monthChallenge(d); return `<button type="button" class="mline${mc.done ? ' done' : ''}" data-own="week"><span><b>${esc(mc.month)} challenge · ${esc(mc.name)}</b><small>${mc.done ? 'Badge earned' : `${fmtN(mc.have)} of ${mc.goal} ${esc(mc.unit)} · ${mc.daysLeft} days left`}</small></span><span class="gbar warm"><i style="width:${Math.round(mc.pct * 100)}%"></i></span></button>`; })()}
  <button type="button" class="lvrow" data-own="levels"><span class="lvn">${lv.n}</span><span class="lvt"><b>${esc(lv.title)}</b><span class="lvbar"><i style="width:${pct}%"></i></span><small>${lv.to ? `${lv.to - lv.xp} points to ${esc(lv.next)}` : 'Top level. Legend.'}</small></span><em>›</em></button>`;
}

/* ---------- Habit loops: daily treat, monthly challenge, shields, reminders ---------- */
const FACTS = [
  ['nose', 'Dogs have roughly 40 times more scent receptors than we do: around 220 to 300 million, against our 5 or 6 million.'],
  ['nose2', 'A dog\'s nose print is unique, a bit like a fingerprint.'],
  ['sniff', 'Dogs breathe in and out of their nose separately: air going out leaves through the side slits, so it doesn\'t blow away the smell they\'re reading.'],
  ['eyes', 'Dogs see mostly in blues and yellows. Red and green look much the same to them.'],
  ['lid', 'Dogs have a third eyelid that sweeps across the eye to clean and protect it.'],
  ['ears', 'Dogs hear much higher sounds than we do, up to about 45,000 Hz. We top out around 20,000.'],
  ['sweat', 'Dogs barely sweat. They cool down mainly by panting, which is why heat hits flat-faced breeds so hard.'],
  ['teeth', 'Adult dogs have 42 teeth. Puppies have 28 baby teeth, which fall out from around 3 to 4 months.'],
  ['pups', 'Puppies are born with their eyes and ears closed. Their eyes open at about two weeks old.'],
  ['dream', 'Dogs go through the same sleep stages as us, including REM sleep, which is when twitchy paws and muffled woofs happen.'],
  ['gaze', 'When dogs and their owners gaze at each other, oxytocin rises in both. It\'s the same bonding hormone as between parent and baby (Nagasawa et al., Science, 2015).'],
  ['point', 'Dogs understand human pointing better than chimpanzees do. Even young puppies follow a pointed finger (Hare et al., 2002).'],
  ['wag', 'Tail wags lean: more to the dog\'s right when they feel positive, more to the left when they\'re uneasy (Quaranta et al., 2007).'],
  ['words', 'Dogs process words and tone of voice in different halves of the brain, a bit like we do (Andics et al., Science, 2016).'],
  ['yawn', 'Dogs can catch yawns from people, especially from people they know (Romero et al., 2013).'],
  ['taste', 'Dogs have about 1,700 taste buds. We have around 9,000, which may be why kibble doesn\'t bother them.'],
  ['water', 'Dogs drink by curling the tip of their tongue backwards into a ladle and flicking water up.'],
  ['whiskers', 'Whiskers are touch sensors. They pick up air movement and help dogs judge close objects in the dark.'],
  ['basenji', 'Basenjis don\'t really bark. They yodel.'],
  ['play', 'The play bow, front down and bum up, means "everything after this is a game". Dogs use it to keep rough play friendly.'],
  ['calm', 'Lip licks, yawns and looking away are often calming signals: a polite "I\'m a bit uncomfortable".'],
  ['whale', 'A half-moon of white in a dog\'s eye, called whale eye, often means they\'re worried.'],
  ['shake', 'A whole-body shake-off after a tense moment is a dog resetting their stress, like letting out a breath.'],
  ['frenchie', 'French Bulldogs descend from toy Bulldogs that English lace workers took to France in the 1800s.'],
  ['swim', 'Many flat-faced breeds, like French Bulldogs and Pugs, struggle to swim. A dog life jacket is a good idea near water.'],
  ['time', 'Dogs seem to sense how long you\'ve been gone. In one study, they greeted owners more intensely after two hours than after 30 minutes (Rehn & Keeling, 2011).'],
  ['puppy', 'The key socialisation window in puppies is roughly 3 to 14 weeks. What they meet then shapes how they see the world.'],
  ['chew', 'Chewing and licking are calming for dogs. A lick mat or chew can genuinely help on stressful days.'],
  ['sleep', 'Adult dogs sleep around 12 to 14 hours a day. Puppies and seniors often sleep more.'],
  ['left', 'Dogs pick up on their owner\'s mood. Studies show they respond differently to happy and angry human faces.']
];
const MONTHS = [
  ['Fresh start', 'walk', 'walks', 40], ['Brain gains', 'train', 'training sessions', 8], ['Spring sniffs', 'km', 'km walked', 30], ['Play month', 'play', 'play sessions', 15],
  ['Walk it out', 'walk', 'walks', 45], ['Mind reader', 'bond', 'check-ins', 6], ['Early birds', 'early', 'walks before 9am', 15], ['Trick summer', 'train', 'training sessions', 10],
  ['Back to routine', 'walk', 'walks', 40], ['Spooky season', 'bond', 'check-ins', 6], ['Cosy month', 'play', 'play sessions', 12], ['Advent of sniffs', 'walk', 'walks', 24]
];
function monthChallenge(d) {
  const now = new Date(), m = now.getMonth(), [name, kind, unit, goal] = MONTHS[m], c = careOf(d);
  const m0 = new Date(now.getFullYear(), m, 1).getTime(), inM = x => x.t >= m0, end = new Date(now.getFullYear(), m + 1, 1).getTime();
  const walks = c.log.filter(x => x.k === 'walk' && inM(x));
  const have = kind === 'walk' ? walks.length : kind === 'km' ? walks.reduce((s, x) => s + (x.dist || 0), 0) : kind === 'early' ? walks.filter(x => new Date(x.t).getHours() < 9).length : kind === 'play' ? c.log.filter(x => x.k === 'play' && inM(x)).length : kind === 'train' ? c.trainLog.filter(x => x.reps && inM(x)).length : S.readings.filter(inM).length;
  const key = `${now.getFullYear()}-${String(m + 1).padStart(2, '0')}`;
  return { key, name, unit, goal, have: Math.min(goal, have), pct: Math.min(1, have / goal), done: have >= goal, daysLeft: Math.ceil((end - Date.now()) / DAY), month: now.toLocaleDateString(undefined, { month: 'long' }) };
}
function treatReady(d) { return d && (!d.prog || d.prog.treat !== ymd(Date.now())); }
function openTreat() {
  const d = activeDog(); if (!treatReady(d)) return; d.prog = d.prog || { best: {}, seen: {} };
  d.prog.treat = ymd(Date.now()); d.prog.facts = d.prog.facts || [];
  const left = FACTS.filter(f => !d.prog.facts.includes(f[0])), r = Math.random();
  let msg;
  if (r < .07 && (d.prog.shields || 0) < 3) { d.prog.shields = (d.prog.shields || 0) + 1; msg = ['treat', 'Rare find', 'A streak shield', 'Keep it. If you miss a day, it quietly covers for you. I\'m generous like that.']; }
  else if (left.length && r < .72) { const f = left[Math.floor(Math.random() * left.length)]; d.prog.facts.push(f[0]); msg = ['fact', `Fact ${d.prog.facts.length} of ${FACTS.length}`, 'Something I know', f[1]]; }
  else { const pts = [10, 15, 20, 25, 50][Math.floor(Math.random() * (Math.random() < .2 ? 5 : 4))]; d.prog.gxp = (d.prog.gxp || 0) + pts; msg = ['pts', `+${pts} points`, pts >= 50 ? 'Jackpot' : 'A little bonus', pts >= 50 ? 'Don\'t get used to it.' : 'For being here. Again tomorrow?']; }
  Store.saveDog(d).catch(() => {}); cheer(d, msg); renderHome(); renderToday();
}
async function exportRitual(hour) {
  const d = activeDog(); if (!d) return; const t = new Date(); t.setHours(hour, 0, 0, 0); if (t < new Date()) t.setDate(t.getDate() + 1);
  const p2 = n => String(n).padStart(2, '0'), dt = `${t.getFullYear()}${p2(t.getMonth() + 1)}${p2(t.getDate())}T${p2(hour)}0000`, stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const msg = hour < 11 ? `${d.name} has thoughts about today's walk. Check the note.` : hour < 15 ? `Lunchtime check-in: how's ${d.name}'s day going?` : `Finish ${d.name}'s day, and open today's surprise.`;
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LaurCan//Pawlez-vous//EN', 'BEGIN:VEVENT', `UID:ritual-${d.id}@pawlez-vous`, `DTSTAMP:${stamp}`, `DTSTART:${dt}`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', `SUMMARY:${d.name} 🐾`, `DESCRIPTION:${msg}`, `URL:${location.origin + location.pathname}`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${msg}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  if (inClaude) { const dl = await claudeUse('downloads').catch(() => null); if (dl) { try { await dl.save({ filename: `${d.name} daily check-in.ics`, data: text }); return; } catch {} } toast('Open Pawlez-vous in Safari to add this to your calendar.'); return; }
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })), a = document.createElement('a'); a.href = url; a.download = `${d.name} daily check-in.ics`.replace(/[^\w .-]/g, ''); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  d.prog.ritual = hour; Store.saveDog(d).catch(() => {});
}
function checkMonthAndWeek(d) {
  d.prog = d.prog || { best: {}, seen: {} }; d.prog.months = d.prog.months || {};
  const mc = monthChallenge(d); let msg = null;
  if (mc.done && !d.prog.months[mc.key]) { d.prog.months[mc.key] = 1; d.prog.gxp = (d.prog.gxp || 0) + 200; msg = ['month', `${mc.month} challenge`, mc.name, 'Badge earned. I\'ll be insufferable about this for weeks.']; }
  const wk = ymd(weekStart(Date.now()));
  if (d.prog.lastWeek && d.prog.lastWeek !== wk && !msg) { const prev = (d.prog.weeks || {})[d.prog.lastWeek]; const n = prev ? prev.done.length : 0; msg = ['week', 'New week', n >= 4 ? 'Last week was perfect' : `Last week: ${n} of 4 goals`, n >= 4 ? 'Do it again. I dare you.' : n >= 2 ? 'Not bad. New goals are up. Let\'s beat it.' : 'Fresh start. Nobody needs to know about last week.']; }
  d.prog.lastWeek = wk;
  return msg;
}
/* ---------- Progress sheet: week, goals, streaks, levels, collection ---------- */
let ownTab = 'week';
function openOwner(tab) {
  const d = activeDog(); if (!d) return; if (typeof tab === 'string') ownTab = tab;
  const tabs = [['week', 'Week'], ['goals', 'Goals'], ['streaks', 'Streaks'], ['levels', 'Levels'], ['facts', 'Stash']];
  $('ownTabs').innerHTML = tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${k === ownTab}" data-otab="${k}">${l}</button>`).join('');
  $('ownBody').innerHTML = ownPane(d, ownTab);
  if (!$('ownSheet').classList.contains('on')) openSheetById('ownSheet');
}
function ownPane(d, tab) {
  const prog = d.prog || {}, ot = ownerType(d);
  const bar = (p, cls) => `<span class="gbar ${cls || ''}"><i style="width:${Math.round(Math.min(1, p) * 100)}%"></i></span>`;
  if (tab === 'week') {
    const G = weeklyGoals(d), mc = monthChallenge(d), n = G.filter(g => g.done).length, dleft = 7 - Math.floor((day0(Date.now()) - weekStart(Date.now())) / DAY);
    return `<div class="gbig"><div class="gbring">${miniRing(n / 4, 'big')}<b>${n}<small>/4</small></b></div><div><h3>${n === 4 ? 'Perfect week' : `${4 - n} goal${4 - n === 1 ? '' : 's'} to go`}</h3><p class="small muted">${dleft} day${dleft === 1 ? '' : 's'} left · Perfect weeks earn 100 bonus points. New goals every Monday, set a little above what you've managed lately.</p></div></div>
    <div class="glist">${G.map(g => `<div class="gitem${g.done ? ' done' : ''}"><i>${icon(g.ic)}</i><div><span class="ghead"><b>${esc(g.name)}</b><span class="gnum">${g.done ? `Done · ${fmtN(g.have)}${g.unit ? ' ' + g.unit : ''}` : `${fmtN(g.have)} of ${fmtN(g.goal)}${g.unit ? ' ' + g.unit : ''}`}</span></span>${bar(g.pct)}<small>${esc(g.why)}</small></div></div>`).join('')}</div>
    <h3 class="owh">${esc(mc.month)} challenge</h3><div class="mcard${mc.done ? ' done' : ''}"><b>${esc(mc.name)}</b><span>${fmtN(mc.have)} of ${mc.goal} ${esc(mc.unit)} · ${mc.done ? 'Badge earned' : `${mc.daysLeft} days left`}</span>${bar(mc.pct, 'warm')}</div>
    <h3 class="owh">Daily reminder</h3><p class="small muted" style="margin:0 0 10px">Add a daily nudge to your calendar, so ${esc(d.name)} reminds you to check in.${prog.ritual != null ? ` Currently set for ${prog.ritual}:00.` : ''}</p>
    <div class="pickchips">${[[8, 'Morning'], [12, 'Lunchtime'], [18, 'Evening']].map(([h, l]) => `<button type="button" data-ritual="${h}" aria-pressed="${prog.ritual === h}">${l}</button>`).join('')}</div>`;
  }
  if (tab === 'goals') {
    const A = activeGoals(d), L = lifeOf(d), ok = LONG_GOALS.filter(g => !g.only || g.only(d));
    return `<div class="lstats"><div><b>${fmtN(L.km, 'km')}</b><span>km together</span></div><div><b>${Math.round(L.min / 60)}</b><span>hours walked</span></div><div><b>${L.walks}</b><span>walks</span></div><div><b>${L.tricks}</b><span>tricks mastered</span></div></div>
    <h3 class="owh">Your goals</h3><div class="glist">${A.map(g => `<div class="gitem${g.done ? ' done' : ''}"><i>${icon(g.ic)}</i><div><span class="ghead"><b>${esc(g.name)}</b><span class="gnum">${fmtN(g.have, g.unit)} of ${fmtN(g.goal, g.unit)}${g.unit ? ' ' + g.unit : ''}</span></span>${bar(g.pct)}<small>${g.done ? 'Done. Pick a new one below.' : g.eta ? `At this pace, about ${g.eta} day${g.eta === 1 ? '' : 's'} to go.` : esc(g.tip || 'Keep going.')}</small></div></div>`).join('') || '<p class="muted">Pick up to three goals below.</p>'}</div>
    <h3 class="owh">Choose up to three</h3><div class="pickchips gpick">${ok.map(g => `<button type="button" data-gpick="${g.id}" aria-pressed="${(d.goals || []).includes(g.id)}">${esc(g.name)}</button>`).join('')}</div>`;
  }
  if (tab === 'streaks') {
    const tr = tracksOf(d), best = prog.best || {};
    return `<div class="owtype">${ot ? `<span class="small muted">What kind of owner you are</span><h2>${esc(ot.t)}</h2><p class="vq">“${esc(ot.line)}”</p><span class="small muted">Based on your last 30 days. It can change.</span>` : `<span class="small muted">What kind of owner you are</span><h2>Still deciding</h2><p class="vq">“Give me a week of logging. I'm a dog, not a psychic.”</p>`}</div>
    <div class="owtr" style="margin-top:14px">${tr.map(t => `<div class="owt${t.n ? ' lit' : ''}"><i>${icon(t.ic)}</i><span><b>${esc(t.name)}</b><small>${esc(t.hint)}</small></span><em><b>${t.n == null ? '–' : t.n}</b><small>${t.n == null ? '' : `${t.u}${t.n === 1 ? '' : 's'}`}${best[t.id] > (t.n || 0) ? ` · best ${best[t.id]}` : ''}</small></em></div>`).join('')}</div>
    <div class="shieldrow"><i>${icon('star')}</i><span><b>${prog.shields || 0} streak shield${prog.shields === 1 ? '' : 's'}</b><small>Each one covers a missed day on your daily streaks, on top of the two rest days a month. Find them in daily treats.</small></span></div>`;
  }
  if (tab === 'levels') {
    const lv = levelOf(xpOf(d)), pct = lv.to ? Math.round((lv.xp - lv.from) / (lv.to - lv.from) * 100) : 100;
    return `<div class="lvrow static"><span class="lvn">${lv.n}</span><span class="lvt"><b>${esc(lv.title)}</b><span class="lvbar"><i style="width:${pct}%"></i></span><small>${lv.xp} points${lv.to ? ` · ${lv.to - lv.xp} to ${esc(lv.next)}` : ''}</small></span></div>
    <p class="small muted" style="margin:12px 0 0">Points come from looking after ${esc(d.name)}: 10 a walk, 15 a training session, 25 for care done on time, 40 a weekly goal, 150 a long-term goal. Nothing for just opening the app.</p>
    <ol class="owlist" style="margin-top:14px">${OWN_LEVELS.map(([x, t], i) => `<li class="${i + 1 < lv.n ? 'done' : i + 1 === lv.n ? 'now' : ''}"><b>${i + 1}</b><span>${esc(t)}</span><small>${x}</small></li>`).join('')}</ol>
    <button class="btn wide" data-go="me" data-close style="margin-top:14px">See ${esc(d.name)}'s milestones</button>`;
  }
  const got = prog.facts || [], months = Object.keys(prog.months || {}).sort();
  const F = prog.finds || {}, tiers = [['l', 'Legendary'], ['r', 'Rare'], ['u', 'Good'], ['c', 'Common']];
  return `<div class="wardcta"><span>${BONE}<b>${bonesOf(d)} bones</b><small>Earned by looking after ${esc(d.name)}, and from walk finds.</small></span><button type="button" class="btn dark" data-ward>Wardrobe</button></div>
  <div class="ghead" style="margin-top:18px"><h3 class="owh" style="margin:0">Walk finds · ${Object.keys(F).length} of ${FINDS.length}</h3>${Object.keys(F).length ? '<button type="button" class="tlink" data-stashcard>Share</button>' : ''}</div><p class="small muted" style="margin:-4px 0 10px">${esc(d.name)} brings something back from every walk, up to three a day.</p>
  <div class="finds">${tiers.map(([t, l]) => FINDS.filter(f => f[0] === t).map(f => F[f[1]] ? `<div class="find r-${t}"><b>${esc(f[1])}</b><small>${l}${F[f[1]] > 1 ? ` · ×${F[f[1]]}` : ''}</small></div>` : `<div class="find locked r-${t}"><b>?</b><small>${l}</small></div>`).join('')).join('')}</div>
  <h3 class="owh">Facts · ${(prog.facts || []).length} of ${FACTS.length}</h3><p class="small muted" style="margin:-4px 0 12px">Open ${esc(d.name)}'s daily surprise to collect these. It\'s under ${pron(d).pos} name. ${got.length} of ${FACTS.length} found.</p>
  <div class="facts">${FACTS.map((f, i) => got.includes(f[0]) ? `<div class="fact"><span>${i + 1}</span><p>${esc(f[1])}</p></div>` : `<div class="fact locked"><span>${i + 1}</span><p>Not found yet</p></div>`).join('')}</div>
  ${months.length ? `<h3 class="owh">Monthly badges</h3><div class="pickchips">${months.map(k => `<span class="badge">${esc(MONTHS[+k.slice(5) - 1][0])} · ${k.slice(0, 4)}</span>`).join('')}</div>` : ''}`;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-otab]'); if (t) { ownTab = t.dataset.otab; openOwner(); $('ownBody').scrollTop = 0; return; }
  const r = e.target.closest('[data-ritual]'); if (r) { exportRitual(+r.dataset.ritual).then(() => openOwner()); return; }
  const g = e.target.closest('[data-gpick]'); if (g) { const d = activeDog(), id = g.dataset.gpick; d.goals = d.goals || []; if (d.goals.includes(id)) d.goals = d.goals.filter(x => x !== id); else { if (d.goals.length >= 3) d.goals.shift(); d.goals.push(id); if (id === 'weight') { const w = careOf(d).weights.slice().sort((a, b) => b.t - a.t)[0]; if (w) d.goalStart = { kg: w.kg, t: Date.now() }; } } Store.saveDog(d).catch(() => {}); openOwner(); renderGoalsCard(d); return; }
  if (e.target.closest('#hTreat')) openTreat();
});


/* ---------- Up next: one prioritised list across today, this week and further ahead ---------- */
function agendaFor(d) {
  const c = careOf(d), n = needsOf(d), now = Date.now(), t0 = day0(now), hr = new Date().getHours(), P = pron(d);
  const meals = c.log.filter(x => x.k === 'meal' && x.what !== 'Treat' && x.what !== 'Chew' && x.t >= t0).length;
  const walks = c.log.filter(x => x.k === 'walk' && x.t >= t0).length, goal = n.walkGoal, wn = walkNote(d);
  const perDay = n.stage === 'puppy' ? 3 : 2, today = [], week = [], later = [];
  const slots = perDay === 3 ? [['Breakfast', 7, 11], ['Lunch', 12, 15], ['Dinner', 17, 20]] : [['Breakfast', 7, 11], ['Dinner', 17, 20]];
  slots.forEach(([name, from, to], i) => { const done = meals > i, late = !done && hr >= to; today.push({ id: 'meal' + i, ic: 'meal', t: name, meta: done ? 'Logged' : late ? 'Not logged yet' : hr >= from ? 'Now-ish' : `Around ${hh(t0 + from * 3600000)}`, done, warn: late, act: 'log:meal', due: from }); });
  for (let i = 0; i < goal; i++) { const done = walks > i, nextUp = walks === i; today.push({ id: 'walk' + i, ic: 'walk', t: goal > 1 ? `${['First', 'Second', 'Third', 'Fourth'][i] || 'Another'} walk` : 'Walk', meta: done ? 'Done' : nextUp && wn.v === 'now' ? 'Good time now' : nextUp && wn.v === 'later' ? (wn.win ? `Best ${wn.win}` : 'Later today') : nextUp && wn.v === 'skip' ? 'Keep it short today' : 'Later', done, act: 'log:walk', due: i === 0 ? 9 : 17 }); }
  { const w = c.log.find(x => x.k === 'water' && x.t >= t0); today.push({ id: 'water', ic: 'water', t: 'Fresh water', meta: w ? `Done ${hh(w.t)}` : 'Wash the bowl, refill with fresh water', done: !!w, act: 'log:water', due: 8, warn: !w && hr >= 14 }); }
  for (const it of c.items) {
    const due = dueOf(it), days = Math.round((day0(due) - t0) / DAY), doneToday = it.last && it.last >= t0;
    if (it.u === 'd') { today.push({ id: 'it-' + it.id, ic: it.kind, t: it.label, meta: doneToday ? 'Done' : 'Due today', done: doneToday, act: 'done:' + it.id, due: 12, warn: !doneToday && hr >= 20 }); continue; }
    const row = { id: 'it-' + it.id, ic: it.kind, t: it.label, meta: days < 0 ? `Overdue by ${-days} day${days === -1 ? '' : 's'}` : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : cap(dueText(due)), warn: days < 0, act: 'done:' + it.id, days };
    if (days <= 0) today.push(row); else if (days <= 7) week.push(row); else if (days <= 365) later.push(row);
  }
  if (0) for (const g of weeklyGoals(d)) if (!g.done && g.id !== 'walk') week.push({ id: 'g-' + g.id, ic: g.ic, t: `${g.name}: ${g.goal - Math.floor(g.have)} to go`, meta: `${fmtN(g.have)} of ${fmtN(g.goal)} this week`, act: g.id === 'train' ? 'go:training' : g.id === 'bond' ? 'film' : 'log:play', pct: g.pct });
  const mc = monthChallenge(d); if (0 && !mc.done) later.unshift({ id: 'mc', ic: 'star', t: `${mc.month} challenge: ${mc.name}`, meta: `${fmtN(mc.have)} of ${mc.goal} ${mc.unit} · ${mc.daysLeft} days left`, act: 'own:week', pct: mc.pct, days: mc.daysLeft });
  { const pol = policyOf(d); if (pol && pol.renew) { const py = policyYear(pol, Date.now()), days = Math.round((py.to - t0) / DAY); if (days <= 30) (days <= 7 ? week : later).push({ id: 'insr', ic: 'doc', t: `${pol.insurer || 'Insurance'} renews`, meta: `${fmtDate(py.to, true)}. Claim anything outstanding first, and compare quotes.`, act: 'ins', days }); } }
  { const li = licenceInfo(d); if (li && li.days != null && li.days <= 60) (li.days <= 0 ? today : li.days <= 7 ? week : later).push({ id: 'lic', ic: 'doc', t: 'Renew dog licence', meta: li.days < 0 ? `Expired ${-li.days} day${li.days === -1 ? '' : 's'} ago` : li.days === 0 ? 'Expires today' : `Expires ${fmtDate(li.exp, true)}`, warn: li.days < 0, act: 'lic', days: li.days }); }
  for (const pr of progsActive(d)) if (!pr.st.days[ymd(Date.now())] || !pr.st.days[ymd(Date.now())].r) today.push({ id: 'prog-' + pr.p.id, ic: 'train', t: `${pr.p.t}: check in`, meta: `Stage ${pr.st.stage + 1}: ${pr.p.st[pr.st.stage].t}`, act: 'prog:' + pr.p.id, days: 0, due: 20 });
  { const sw = foodSwitch(d); if (sw && sw.pct < 100) today.push({ id: 'fsw', ic: 'meal', t: `Food switch, day ${sw.day} of 7`, meta: `Mix in about ${sw.pct}% ${sw.to || 'new food'}, ${100 - sw.pct}% ${sw.from || 'old food'}`, act: 'fuelinfo', days: 0, due: 8 }); }
  for (const w of packWalksSoon()) { const days = Math.round((day0(w.t) - t0) / DAY), row = { id: 'pw-' + w.id, ic: 'pack', t: w.mine ? 'Pack walk' : `Pack walk with ${w.host || 'friends'}`, meta: `${days === 0 ? '' : days === 1 ? 'Tomorrow, ' : new Date(w.t).toLocaleDateString(undefined, { weekday: 'long' }) + ', '}${hh(w.t)} · ${w.place}`, act: 'pack', days, due: new Date(w.t).getHours() }; (days <= 0 ? today : week).push(row); }
  if (d.birthday) { const b = new Date(d.birthday), nb = new Date(new Date().getFullYear(), b.getMonth(), b.getDate()); if (nb < new Date(t0)) nb.setFullYear(nb.getFullYear() + 1); const days = Math.round((nb - t0) / DAY); if (days > 0 && days <= 60) later.push({ id: 'bday', ic: 'star', t: `${d.name}'s birthday`, meta: days === 1 ? 'Tomorrow!' : `In ${days} days`, days, act: '' }); }
  later.sort((a, b) => (a.days || 0) - (b.days || 0));
  // the one thing that matters most right now
  const ins = insightsFor(d)[0], overdue = today.find(r => r.warn && r.act.startsWith('done:')), hungry = today.find(r => r.ic === 'meal' && r.warn), nextWalk = today.find(r => r.ic === 'walk' && !r.done);
  let top;
  if (ins && ins.lvl === 'urgent') top = { k: 'alert', label: 'Needs a look', t: ins.title, s: ins.sum, btn: ['See what to do', 'ins:' + ins.id] };
  else if (overdue) top = { k: 'warn', label: 'Overdue', t: overdue.t, s: `${overdue.meta}. Mark it done once it's sorted.`, btn: ['Mark done', overdue.act] };
  else if (hungry) top = { k: 'warn', label: `${hungry.t} time`, t: `${hungry.t} isn't logged yet`, s: `If ${P.subj}'s eaten, log it. If ${P.subj} refused it, keep an eye on ${P.obj}: I'll flag it if it carries on.`, btn: ['Log a meal', 'log:meal'] };
  else if (nextWalk && wn.v !== 'set' && wn.v !== 'night') top = { k: wn.v === 'now' ? 'go' : 'wait', label: wn.v === 'now' ? 'Walk now' : wn.v === 'later' ? 'Walk later' : 'Short walks today', t: wn.t, s: wn.s, btn: ['Start a walk', 'walk'], btn2: ['Forecast', 'fc'], voice: 1 };
  else if (wn.v === 'set') top = { k: 'wait', label: 'Walk weather', t: wn.t, s: 'I\'ll tell you the best time to walk, every day.', btn: ['Set location', 'fc'], voice: 1 };
  else { const w = week[0]; top = { k: 'calm', label: hr >= 21 ? 'Tonight' : 'All done for now', t: hr >= 21 ? wn.t : `Everything for today is done. ${w ? `Next: ${w.t.toLowerCase()}.` : 'Go and do something nice.'}`, s: wn.s, btn: w ? ['See the week', 'own:week'] : null, voice: 1 }; }
  return { top, today, week: week.slice(0, 4), later: later.slice(0, 4) };
}
function agRow(r) {
  const tick = r.act && (r.act.startsWith('log:') || r.act.startsWith('done:'));
  return `<li class="ag${r.done ? ' done' : ''}${r.warn ? ' warn' : ''}">${tick ? `<button type="button" class="agtick" data-ag="${esc(r.act)}" ${r.done ? 'disabled' : ''} aria-label="${r.done ? 'Done' : `Mark ${esc(r.t)} done`}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>` : `<span class="agic">${icon(r.ic)}</span>`}
  <button type="button" class="agbody" data-ag="${esc(r.act || '')}" ${r.act && !r.done ? '' : 'tabindex="-1"'}><b>${esc(r.t)}</b><small>${esc(r.meta)}</small>${r.pct != null ? `<span class="gbar"><i style="width:${Math.round(r.pct * 100)}%"></i></span>` : ''}</button></li>`;
}
function quickLog(k) {
  const d = activeDog(); if (!d) return; const c = careOf(d), entry = { id: uidGen(), t: Date.now(), k };
  c.log.push(entry); c.totals[k] = (c.totals[k] || 0) + 1; saveCare(d); renderHome(); renderToday(); buddyReact(k === 'water' ? 'meal' : k);
  try { navigator.vibrate && navigator.vibrate(15); } catch {}
  afterLog(d, entry);
  toast(lines(d).log[k] || pick(['Fresh water. I\'ll still drink from puddles.', 'Clean bowl. Fancy. I\'ll try not to get my ears in it.', 'Water: refreshed. Me: hydrated and smug.']), () => removeLog(entry.id), 'Undo');
  checkMilestones(d, 1500);
}
function renderAgenda(d) {
  const box = $('hUp'); if (!box) return; if (!d) { box.hidden = true; return; }
  const A = agendaFor(d), T = A.top, left = A.today.filter(r => !r.done).length, all = A.today.length;
  box.hidden = false; box.dataset.k = T.k;
  const sec = (title, rows, extra) => rows.length ? `<div class="agsec"><div class="aghead"><h4>${title}</h4>${extra || ''}</div><ul>${rows.map(agRow).join('')}</ul></div>` : '';
  box.innerHTML = `<div class="agtop"><span class="agk">${esc(T.label)}</span><p class="${T.voice ? 'vq' : ''}">${esc(T.t)}</p>${T.s ? `<small>${esc(T.s)}</small>` : ''}
    ${T.btn ? `<div class="agbtns"><button type="button" class="btn dark" data-ag="${esc(T.btn[1])}">${esc(T.btn[0])}</button>${T.btn2 ? `<button type="button" class="btn" data-ag="${esc(T.btn2[1])}">${esc(T.btn2[0])}</button>` : ''}</div>` : ''}</div>
    ${sec('Today', A.today, `<span class="agcount">${all - left} of ${all}</span>`)}${sec('This week', A.week)}${sec('Coming up', A.later, '<button type="button" class="tlink" data-go="care" data-pane="plan">Care plan</button>')}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ag]'); if (!b || !b.dataset.ag || b.disabled) return; const a = b.dataset.ag, d = activeDog();
  if (a === 'log:water') { const li = b.closest('.ag'); li && li.classList.add('ticking'); setTimeout(() => quickLog('water'), calmMotion() ? 0 : 260); return; }
  if (a.startsWith('log:')) { const k = a.slice(4); if (b.classList.contains('agtick')) { const li = b.closest('.ag'); li && li.classList.add('ticking'); try { navigator.vibrate && navigator.vibrate(15); } catch {} setTimeout(() => { const q = document.querySelector(`#qlog [data-log="${k}"]`); q ? q.click() : openLog(null, k); }, calmMotion() ? 0 : 260); } else openLog(null, k); }
  else if (a.startsWith('done:')) { const li = b.closest('.ag'); li && li.classList.add('ticking'); setTimeout(() => { markDone(a.slice(5)); renderHome(); }, calmMotion() ? 0 : 260); }
  else if (a === 'walk') startWalk();
  else if (a === 'pack') openPack();
  else if (a.startsWith('prog:')) openProg(a.slice(5));
  else if (a === 'fuelinfo') showFact('Switching food', 'Over about a week: a little new food mixed in for three days, half and half by day 4, three quarters by day 6, all new by day 7 or 8. Go slower if her poo gets soft.', 'switch', 50);
  else if (a === 'lic') { $('cRecEdit').click(); }
  else if (a === 'ins') { showTab('care'); setTimeout(() => { const p = document.querySelector('[data-c="spend"]'); p && p.click(); openYear(Date.now()); }, 60); }
  else if (a === 'fc') { renderForecast(); openSheetById('fcSheet'); }
  else if (a === 'film') $('inVideo').click();
  else if (a.startsWith('own:')) openOwner(a.slice(4));
  else if (a === 'go:training') showTab('learn');
  else if (a.startsWith('ins:')) { const el = document.querySelector(`#hIns [data-ins="${a.slice(4)}"]`); if (el) { el.classList.add('open'); el.scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth', block: 'center' }); } }
});


/* ---------- Sitter handover: a link the sitter opens on their own phone ---------- */
// GitHub Pages addresses are case-sensitive, so links use wherever this copy is really running
const PUBLIC_URL = /\.github\.io$/.test(location.hostname) ? location.origin + location.pathname.replace(/[^/]*$/, '') : 'https://canningla-cpu.github.io/Claude/pawlez-vous/';
const IRL = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Dublin' || /-IE$/i.test(navigator.language); } catch { return false; } })();
const b64u = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); const b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function packStay(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  try { const cs = new CompressionStream('deflate-raw'), out = new Response(new Blob([raw]).stream().pipeThrough(cs)); return 'z' + b64u(new Uint8Array(await out.arrayBuffer())); } catch { return 'j' + b64u(raw); }
}
async function unpackStay(s) {
  const bytes = unb64u(s.slice(1));
  if (s[0] === 'z') { const ds = new DecompressionStream('deflate-raw'); return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(ds)).text()); }
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function thumbOf(d) {
  const src = dogPhoto(d); if (!src) return '';
  try { const img = new Image(); img.crossOrigin = 'anonymous'; img.src = src; await img.decode(); const cv = document.createElement('canvas'), s = 180; cv.width = cv.height = s; const g = cv.getContext('2d'), m = Math.min(img.naturalWidth, img.naturalHeight); g.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, s, s); return cv.toDataURL('image/jpeg', .62); } catch { return ''; }
}
const fmtD = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
async function handoverData(d, st) {
  const c = careOf(d), P = pron(d), p = d.profile || {}, v = voiceOf(d), n = needsOf(d), L = wxLimits(d), r = c.record || {}, ct = c.contacts || {}, H = d.house || {};
  const from = st.from || day0(Date.now()), to = st.to || from + 7 * DAY;
  const mealHrs = typicalHours(c, 'meal', 2) , walkHrs = typicalHours(c, 'walk', n.walkGoal);
  const perMeal = c.food && c.food.gPerDay ? Math.round(c.food.gPerDay / Math.max(1, mealHrs.length || 2)) : null;
  const meds = c.items.filter(i => i.kind === 'meds').map(m => ({ l: m.label, d: m.dose || '', e: everyText(m) }));
  const due = c.items.filter(i => i.kind !== 'meds').map(i => ({ l: i.label, t: dueOf(i) })).filter(x => x.t >= from - DAY && x.t <= to + DAY).map(x => ({ l: x.l, t: day0(x.t) }));
  const walks = c.log.filter(x => x.k === 'walk' && x.dur && Date.now() - x.t < 21 * DAY), wmin = walks.length ? Math.round(walks.reduce((a, x) => a + x.dur, 0) / walks.length / 5) * 5 : null;
  const lines0 = lines(d);
  return {
    v: 1, name: d.name, sex: P.subj, breeds: d.breeds, colour: d.colour, coat: d.coat, breed: breedLine(d), age: d.birthday ? ageText(d) : '', ph: await thumbOf(d), you: v.callsYou || 'my human',
    hi: `Hi. I'm ${d.name}.`, stay: { who: st.who || '', from, to },
    food: { name: (c.food && c.food.name) || '', perMeal, hrs: mealHrs, where: H.food || '', treats: 'No more than a few small treats a day.' },
    walk: { n: n.walkGoal, mins: wmin, hrs: walkHrs, notes: H.walk || '', brachy: !!n.brachy, warm: L.warm, hot: L.hot, cold: L.coldy ? L.cool : null },
    meds, due, cond: [r.conditions, r.meds].filter(Boolean).join('. '),
    loves: [...new Set([...(p.loves || []), ...((d.lists || {}).loves || [])])].slice(0, 8), hates: [...new Set([...(p.unsettled_by || []), ...((d.lists || {}).nemeses || [])])].slice(0, 8),
    tells: (p.tells || []).slice(0, 5).map(t => [t.signal, t.meaning]), cues: SKILLS.filter(s => (c.train[s[0]] || {}).done).map(s => s[1]), quirks: v.quirks || '',
    house: { bed: H.bed || '', rules: H.rules || '', other: H.other || '' },
    ct: { owner: r.ownerPhone || '', backN: H.backN || '', backP: H.backP || '', vetN: (ct.vet || {}).n || '', vetP: (ct.vet || {}).p || '', ohN: (ct.emerg || {}).n || '', ohP: (ct.emerg || {}).p || '' },
    chip: r.chip || '', lic: r.licNo ? `${r.licNo}${r.licType ? ` (${r.licType})` : ''}` : '', ins: r.insurer ? `${r.insurer}${r.policy ? `, policy ${r.policy}` : ''}` : '', irl: IRL
  };
}
function typicalHours(c, k, want) {
  const xs = c.log.filter(x => x.k === k && Date.now() - x.t < 21 * DAY && x.what !== 'Treat'); if (xs.length < 3) return [];
  const hrs = {}; for (const x of xs) { const h = new Date(x.t).getHours(); hrs[h] = (hrs[h] || 0) + 1; }
  const top = Object.entries(hrs).sort((a, b) => b[1] - a[1]).map(([h]) => +h), out = [];
  for (const h of top) if (out.every(o => Math.abs(o - h) >= 3)) { out.push(h); if (out.length >= want) break; }
  return out.sort((a, b) => a - b);
}
function handoverText(D) {
  const o = [`Looking after ${D.name}`, `${fmtD(D.stay.from)} to ${fmtD(D.stay.to)}`, '', `${D.breed}${D.age ? `, ${D.age}` : ''}.`, ''];
  o.push('ROUTINE'); for (const r of routineOf(D)) o.push(`${r[0]}  ${r[1]}${r[2] ? `: ${r[2]}` : ''}`);
  if (D.meds.length || D.due.length) { o.push('', 'MEDICATION AND CARE'); for (const m of D.meds) o.push(`- ${m.l}${m.d ? `, ${m.d}` : ''}, ${m.e}`); for (const x of D.due) o.push(`- ${x.l}: ${fmtD(x.t)}`); }
  if (D.cond) o.push('', `HEALTH: ${D.cond}`);
  o.push('', 'NEVER FEED: chocolate, grapes or raisins, onion or garlic, anything with xylitol (sugar-free sweets, some peanut butter), macadamia nuts, alcohol, coffee.');
  o.push('', 'EMERGENCIES'); const C = D.ct;
  if (C.vetN || C.vetP) o.push(`Vet: ${[C.vetN, C.vetP].filter(Boolean).join(', ')}`); if (C.ohN || C.ohP) o.push(`Out of hours: ${[C.ohN, C.ohP].filter(Boolean).join(', ')}`);
  if (C.owner) o.push(`${cap(D.you)}: ${C.owner}`); if (C.backN || C.backP) o.push(`Backup: ${[C.backN, C.backP].filter(Boolean).join(', ')}`);
  if (D.chip) o.push(`Microchip: ${D.chip}`); if (D.lic) o.push(`Dog licence: ${D.lic}`); if (D.ins) o.push(`Insurance: ${D.ins}`);
  return o.join('\n');
}
function routineOf(D) {
  const R = [], hh2 = h => new Date(2000, 0, 1, h).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const mh = D.food.hrs.length ? D.food.hrs : [8, 18], wh = D.walk.hrs.length ? D.walk.hrs : D.walk.n >= 2 ? [9, 17] : [9];
  mh.forEach((h, i) => R.push([h, hh2(h), `${mh.length > 1 ? (i === 0 ? 'Breakfast' : i === mh.length - 1 ? 'Dinner' : 'Lunch') : 'Meal'}${D.food.perMeal ? `, ${D.food.perMeal} g` : ''}`, 'meal']));
  wh.forEach((h, i) => R.push([h, hh2(h), `Walk${D.walk.mins ? `, about ${D.walk.mins} min` : ''}`, 'walk']));
  if (D.meds.some(m => /daily|day/i.test(m.e))) R.push([D.food.hrs[0] || 8, hh2(D.food.hrs[0] || 8), `Medication: ${D.meds.map(m => m.l).join(', ')}`, 'meds']);
  R.push([22, hh2(22), D.house.bed ? `Bedtime: ${D.house.bed}` : 'Last loo trip and bed', 'bed']);
  return R.sort((a, b) => a[0] - b[0]).map(r => [r[1], r[2].split(':')[0], r[2].includes(':') ? r[2].split(':').slice(1).join(':').trim() : '', r[3]]);
}
// ---- the owner's side: set up and share
function openHandover() {
  const d = activeDog(); if (!d) return; const H = d.house || {}, S0 = d.stay || {}, c = careOf(d);
  const iso = t => { const x = new Date(t); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
  $('hoWho').value = S0.who || ''; $('hoFrom').value = iso(S0.from || Date.now()); $('hoTo').value = iso(S0.to || Date.now() + 7 * DAY);
  $('hoFood').value = H.food || ''; $('hoWalk').value = H.walk || ''; $('hoBed').value = H.bed || ''; $('hoRules').value = H.rules || ''; $('hoOther').value = H.other || ''; $('hoBackN').value = H.backN || ''; $('hoBackP').value = H.backP || '';
  const miss = []; const r = c.record || {}, ct = c.contacts || {};
  if (!r.ownerPhone) miss.push('your phone'); if (!(ct.vet && ct.vet.p)) miss.push('vet phone'); if (!r.chip) miss.push('microchip');
  $('hoMiss').hidden = !miss.length; $('hoMiss').innerHTML = miss.length ? `Worth adding first: ${miss.join(', ')}. <button type="button" class="tlink" id="hoFix">Add them</button>` : '';
  openSheetById('hoSheet');
}
function readHandover() {
  const d = activeDog(); d.house = { food: $('hoFood').value.trim(), walk: $('hoWalk').value.trim(), bed: $('hoBed').value.trim(), rules: $('hoRules').value.trim(), other: $('hoOther').value.trim(), backN: $('hoBackN').value.trim(), backP: $('hoBackP').value.trim() };
  d.stay = { who: $('hoWho').value.trim(), from: fromYmd($('hoFrom').value) || day0(Date.now()), to: fromYmd($('hoTo').value) || day0(Date.now()) + 7 * DAY, sent: (d.stay || {}).sent || 0 };
  if (d.stay.to < d.stay.from) d.stay.to = d.stay.from; Store.saveDog(d).catch(() => {}); return d;
}
$('cSitter').addEventListener('click', openHandover);
document.addEventListener('click', e => { if (e.target.closest('#hoFix')) { closeSheets(); setTimeout(() => $('cRecEdit').click(), 350); } });
$('hoPreview').addEventListener('click', async () => { const d = readHandover(); const D = await handoverData(d, d.stay); closeSheets(); renderSitter(D, true); });
$('hoShare').addEventListener('click', async () => {
  const d = readHandover(); d.stay.sent = Date.now(); Store.saveDog(d).catch(() => {}); refresh(); const D = await handoverData(d, d.stay), code = await packStay(D), base = inClaude ? PUBLIC_URL : location.origin + location.pathname, url = `${base}#sit=${code}`;
  const text = `Here's everything you need for looking after ${d.name}${D.stay.who ? `, ${D.stay.who}` : ''}: routine, food, medication, emergency numbers and a daily checklist.`;
  if (navigator.share && !inClaude) { try { await navigator.share({ title: `Looking after ${d.name}`, text, url }); return; } catch (er) { if (er && er.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Link copied. Paste it into a message to your sitter.'); } catch { showDocSheet('Sitter link', `${text}\n\n${url}`); }
});
$('hoText').addEventListener('click', async () => { const d = readHandover(); d.stay.sent = Date.now(); Store.saveDog(d).catch(() => {}); refresh(); const D = await handoverData(d, d.stay); closeSheets(); setTimeout(() => showDocSheet('Sitter handover', handoverText(D)), 350); });

// ---- the sitter's side
function sitKey(D) { return `pv:sit:${D.name}:${D.stay.from}`; }
function renderSitter(D, preview) {
  const C = D.ct, P = D.sex === 'he' ? { pos: 'his', obj: 'him', subj: 'he' } : { pos: 'her', obj: 'her', subj: 'she' }, today = day0(Date.now());
  const nights = Math.max(1, Math.round((D.stay.to - D.stay.from) / DAY)), dayN = Math.floor((today - D.stay.from) / DAY) + 1;
  const pal = Breeds.colourById[D.colour || 'fawn'] || Breeds.colourById.fawn, bud = `<svg class="dog buddy" data-mood="happy" viewBox="10 -40 240 290" aria-hidden="true">${Breeds.dogSVG(Breeds.artFor(D.breeds || ['mixed']), pal).replace('id="dogArt"', 'class="dart"')}</svg>`;
  const tel = (n, p, cls) => p ? `<a class="scall ${cls || ''}" href="tel:${esc(p.replace(/[^\d+]/g, ''))}"><span><b>${esc(n)}</b><small>${esc(p)}</small></span><i>Call</i></a>` : '';
  const R = routineOf(D);
  const checks = [...R.filter(r => r[3] !== 'bed').map((r, i) => [`r${i}`, r[1], r[0] + (r[2] ? ` · ${r[2]}` : '')]), ['water', 'Fresh water', 'Topped up and clean'], ['poo', 'Poo check', 'Firm and normal? If not, see Health below']];
  let st = {}; try { st = JSON.parse(localStorage.getItem(sitKey(D)) || '{}'); } catch {}
  const doneToday = st[ymd(today)] || [];
  const dueSoon = D.due.filter(x => x.t >= today - DAY);
  const wxLine = D.walk.brachy ? `${D.breed.split(',')[0]}s overheat easily. Above about ${D.walk.warm}° keep walks short and in shade; above ${D.walk.hot}° stick to early mornings and late evenings.` : D.walk.cold != null ? `${D.name} feels the cold. Below about ${D.walk.cold}°, a coat helps.` : '';
  $('sitView').innerHTML = `
  <header class="shero" style="--st1:${pal.stage[0]};--st2:${pal.stage[1]}">
    ${preview ? '<button class="pill sback" id="sitClose">Back to the app</button>' : ''}
    <div class="sph">${D.ph ? `<img src="${D.ph}" alt="">` : bud}</div>
    <p class="sk">${dayN >= 1 && dayN <= nights + 1 ? `Day ${dayN} of ${nights + 1}` : `${fmtD(D.stay.from)} – ${fmtD(D.stay.to)}`}</p>
    <h1>Looking after ${esc(D.name)}</h1>
    <p class="shi vq">“${esc(D.hi)} Thanks for looking after me${D.stay.who ? `, ${esc(D.stay.who)}` : ''}. Read the bits that matter. I'll judge the rest.”</p>
  </header>
  <main class="sbody">
    <section class="scard"><div class="shd"><h2>Today</h2><span id="sitCount"></span></div>
      <ul class="schk">${checks.map(([k, t, s]) => `<li><button type="button" class="ag${doneToday.includes(k) ? ' done' : ''}" data-sitk="${k}"><span class="agtick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span class="agbody"><b>${esc(t)}</b><small>${esc(s)}</small></span></button></li>`).join('')}</ul>
      ${C.owner ? `<button type="button" class="btn dark wide" id="sitUpd">Send ${D.you === 'my human' ? `${esc(D.name)}'s owner` : esc(D.you)} an update</button>` : ''}</section>
    <section class="scard semerg"><div class="shd"><h2>If something goes wrong</h2></div>
      ${tel(D.you === 'my human' ? 'Owner' : cap(D.you), C.owner)}${tel(C.vetN || 'Vet', C.vetP)}${tel(C.ohN || 'Out-of-hours vet', C.ohP)}${tel(C.backN || 'Backup contact', C.backP)}
      <div class="sids">${D.chip ? `<span><small>Microchip</small><b>${esc(D.chip)}</b></span>` : ''}${D.lic ? `<span><small>Dog licence</small><b>${esc(D.lic)}</b></span>` : ''}${D.ins ? `<span><small>Insurance</small><b>${esc(D.ins)}</b></span>` : ''}</div>
      <details class="sdet"><summary>If ${esc(D.name)} gets lost</summary><ol><li>Call ${esc(D.you === 'my human' ? 'the owner' : D.you)} straight away${C.owner ? ` (${esc(C.owner)})` : ''}.</li><li>Search close by first and call ${P.pos} name: most lost dogs are found nearby.</li><li>Ring local vets and the ${D.irl ? 'council dog warden' : 'local dog warden or animal control'} with ${P.pos} microchip number${D.chip ? ` (${esc(D.chip)})` : ''}.</li><li>Post on local lost-dog groups with a photo.</li></ol></details>
      <details class="sdet"><summary>Call the vet straight away if…</summary><ul><li>${esc(D.name)} eats something toxic: chocolate, grapes or raisins, xylitol (sugar-free sweets, some peanut butter), onion, garlic, macadamias.</li>${D.walk.brachy ? '<li>Heavy panting that won\'t settle, a dark red tongue, wobbliness or collapse. Cool with water (not ice-cold) on the way.</li>' : '<li>Signs of heatstroke: heavy panting, drooling, wobbliness, collapse.</li>'}<li>Blood in poo or vomit, or black, tarry poo.</li><li>Repeated vomiting, a swollen tummy, struggling to breathe, or collapse.</li><li>Not eating for more than a day, or not drinking.</li></ul></details>
    </section>
    <section class="scard"><div class="shd"><h2>Food</h2></div>
      <p>${D.food.name ? `<b>${esc(D.food.name)}</b>` : 'Usual food'}${D.food.perMeal ? `, ${D.food.perMeal} g a meal. Weigh it if you can; scoops vary a lot.` : '.'}</p>${D.food.where ? `<p>${esc(D.food.where)}</p>` : ''}<p>${esc(D.food.treats)}</p>
      <div class="snever"><b>Never</b> chocolate, grapes, raisins, sultanas, onion, garlic, xylitol (sugar-free sweets and gum, some peanut butters), macadamias, alcohol, coffee, cooked bones.</div></section>
    <section class="scard"><div class="shd"><h2>Walks</h2></div><p>${D.walk.n} a day${D.walk.mins ? `, about ${D.walk.mins} minutes each` : ''}.</p>${D.walk.notes ? `<p>${esc(D.walk.notes)}</p>` : ''}${wxLine ? `<p class="swarn">${esc(wxLine)}</p>` : ''}</section>
    ${D.meds.length || dueSoon.length || D.cond ? `<section class="scard"><div class="shd"><h2>Medication and health</h2></div>${D.meds.map(m => `<p><b>${esc(m.l)}</b>${m.d ? `, ${esc(m.d)}` : ''} · ${esc(m.e)}</p>`).join('')}${dueSoon.map(x => `<p><b>${esc(x.l)}</b> · due ${esc(fmtD(x.t))}</p>`).join('')}${D.cond ? `<p>${esc(D.cond)}</p>` : ''}<p class="small muted">Normal for ${esc(D.name)}: eats every meal, firm poo, bright and nosy.</p></section>` : ''}
    ${D.loves.length || D.hates.length || D.tells.length || D.cues.length || D.quirks ? `<section class="scard"><div class="shd"><h2>How to read me</h2></div>${D.tells.map(t => `<p><b>${esc(t[0])}</b> ${esc(t[1])}</p>`).join('')}${D.loves.length ? `<p><b>I love</b> ${esc(D.loves.join(', '))}</p>` : ''}${D.hates.length ? `<p><b>I'm not keen on</b> ${esc(D.hates.join(', '))}</p>` : ''}${D.cues.length ? `<p><b>Cues I know</b> ${esc(D.cues.join(', '))}</p>` : ''}${D.quirks ? `<p>${esc(D.quirks)}</p>` : ''}</section>` : ''}
    ${D.house.bed || D.house.rules || D.house.other ? `<section class="scard"><div class="shd"><h2>House notes</h2></div>${D.house.bed ? `<p><b>Bedtime</b> ${esc(D.house.bed)}</p>` : ''}${D.house.rules ? `<p><b>Rules</b> ${esc(D.house.rules)}</p>` : ''}${D.house.other ? `<p>${esc(D.house.other)}</p>` : ''}</section>` : ''}
    <p class="sfoot">Made with Pawlez-vous · by LaurCan. This page lives in the link: nothing is stored online.</p>
  </main>`;
  document.body.classList.add('sitmode'); $('sitView').hidden = false; scrollTo(0, 0);
  const paint = () => { const n = document.querySelectorAll('#sitView .schk .ag.done').length; $('sitCount').textContent = `${n} of ${checks.length}`; };
  paint();
  $('sitView').onclick = async e => {
    const k = e.target.closest('[data-sitk]'); if (k) { k.classList.toggle('done'); try { navigator.vibrate && navigator.vibrate(12); } catch {} const ids = [...document.querySelectorAll('#sitView .schk .ag.done')].map(x => x.dataset.sitk); st[ymd(today)] = ids; try { localStorage.setItem(sitKey(D), JSON.stringify(st)); } catch {} paint(); return; }
    if (e.target.closest('#sitClose')) { document.body.classList.remove('sitmode'); $('sitView').hidden = true; return; }
    if (e.target.closest('#sitUpd')) {
      const done = [...document.querySelectorAll('#sitView .schk .ag')].map(x => `${x.classList.contains('done') ? '✓' : '·'} ${x.querySelector('b').textContent}`).join('\n');
      const msg = `${D.name}'s day, ${fmtD(Date.now())}:\n${done}\nAll good here 🐾`;
      if (navigator.share) { try { await navigator.share({ text: msg }); return; } catch (er) { if (er && er.name === 'AbortError') return; } }
      location.href = `sms:${C.owner.replace(/[^\d+]/g, '')}&body=${encodeURIComponent(msg)}`;
    }
  };
}
async function openSitterFromHash() {
  try { const D = await unpackStay(location.hash.slice(5)); renderSitter(D, false); document.title = `Looking after ${D.name}`; return true; }
  catch { document.body.innerHTML = '<p style="font:17px system-ui;padding:40px 24px">This sitter link looks incomplete. Ask for it to be sent again.</p>'; return true; }
}
// ---- dog licence
function licenceInfo(d) {
  const r = careOf(d).record || {}; if (!r.licType && !r.licNo) return null;
  const exp = r.licType === 'Lifetime' ? null : fromYmd(r.licExp || '') || null;
  return { type: r.licType || '', no: r.licNo || '', exp, days: exp ? Math.round((day0(exp) - day0(Date.now())) / DAY) : null };
}


/* ---------- Pet insurance: policy, vet bills with receipts, policy years, claim export ---------- */
function policyOf(d) {
  const r = careOf(d).record || {}; if (!r.insurer && !r.insRenew) return null;
  return { insurer: r.insurer || '', policy: r.policy || '', renew: r.insRenew ? fromYmd(r.insRenew) : null, excess: +r.insExcess || 0, limit: +r.insLimit || 0, claims: r.insClaims || '' };
}
// policy year that contains t, from the renewal anniversary
function policyYear(pol, t) {
  if (!pol || !pol.renew) { const y = new Date(t).getFullYear(); return { from: new Date(y, 0, 1).getTime(), to: new Date(y + 1, 0, 1).getTime(), label: String(y) }; }
  const r = new Date(pol.renew), x = new Date(t); let s = new Date(x.getFullYear(), r.getMonth(), r.getDate()); if (s.getTime() > t) s = new Date(x.getFullYear() - 1, r.getMonth(), r.getDate());
  const e = new Date(s.getFullYear() + 1, r.getMonth(), r.getDate());
  return { from: s.getTime(), to: e.getTime(), label: `${s.getFullYear()}–${String(e.getFullYear()).slice(2)}` };
}
const vetBills = d => careOf(d).spend.filter(x => x.cat === 'Vet' || x.claim || x.img);
const billState = x => x.paid ? 'paid' : x.claimed ? 'sent' : x.claim === false ? 'no' : 'to';
const STATE_L = { to: 'To claim', sent: 'Claim sent', paid: 'Paid back', no: 'Not claiming' };
function yearSummary(d, py) {
  const xs = vetBills(d).filter(x => x.t >= py.from && x.t < py.to).sort((a, b) => b.t - a.t), sum = f => xs.filter(f).reduce((s, x) => s + (+x.amt || 0), 0);
  return { xs, total: sum(() => true), to: sum(x => billState(x) === 'to'), sent: sum(x => billState(x) === 'sent'), paidBack: xs.filter(x => x.paid).reduce((s, x) => s + (+x.paidAmt || 0), 0), n: xs.length };
}
function renderInsurance(d) {
  const box = $('insCard'); if (!box) return; const pol = policyOf(d), py = policyYear(pol, Date.now()), Y = yearSummary(d, py);
  const renewIn = pol && pol.renew ? Math.round((py.to - day0(Date.now())) / DAY) : null;
  box.innerHTML = `<div class="head"><h3>Insurance</h3><button class="tlink" id="insEdit">${pol ? 'Policy' : 'Add policy'}</button></div>
  ${pol ? `<p class="gsub">${esc(pol.insurer || 'Your insurer')}${pol.policy ? ` · ${esc(pol.policy)}` : ''}${renewIn != null ? ` · renews ${fmtDate(py.to, true)}${renewIn <= 30 ? ` (${renewIn} days)` : ''}` : ''}</p>` : `<p class="gsub">Snap vet receipts as you go. At claim time, everything for the policy year is in one PDF.</p>`}
  ${Y.total || Y.paidBack ? `<div class="insy"><div><b>${money(Y.total, 2)}</b><span>vet bills ${pol && pol.renew ? 'this policy year' : 'this year'}</span></div><div class="${Y.to ? 'hot' : ''}"><b>${money(Y.to, 2)}</b><span>still to claim</span></div><div><b>${money(Y.paidBack, 2)}</b><span>paid back</span></div></div>` : ''}
  ${pol && pol.limit ? `<div class="inslim"><span>${money(Y.total, 0)} of ${money(pol.limit, 0)} annual limit used</span><span class="gbar"><i style="width:${Math.min(100, Math.round(Y.total / pol.limit * 100))}%"></i></span></div>` : ''}
  <div class="insbtns"><button class="btn dark" id="billAdd">Add a vet bill</button><button class="btn" id="insYear"${vetBills(d).length ? '' : ' disabled'}>Bills and export</button></div>`;
}
let billEd = null, billImg = '';
function openBill(id) {
  const d = activeDog(), c = careOf(d); const x = id ? c.spend.find(s => s.id === id) : null;
  billEd = x ? { ...x } : { id: uidGen(), t: Date.now(), cat: 'Vet', claim: true, isNew: true }; billImg = '';
  $('blTitle').textContent = x ? 'Vet bill' : 'Add a vet bill';
  $('blAmt').value = billEd.amt || ''; $('blDate').value = ymd(billEd.t); $('blDate').max = ymd(Date.now()); $('blWhere').value = billEd.clinic || ''; $('blWhat').value = billEd.note && billEd.note !== 'Vet bill' ? billEd.note : ''; $('blCond').value = billEd.cond || '';
  $('blPaid').value = billEd.paidAmt || ''; paintBillState(); $('blDel').hidden = !x;
  const src = billEd.img ? safeImg(billEd.img) : ''; $('blPrev').hidden = !src; if (src) $('blPrev').src = src; $('blPhotoL').textContent = src ? 'Retake receipt photo' : 'Photograph the receipt';
  $('blRead').hidden = true; openSheetById('billSheet');
}
function paintBillState() { const s = billState(billEd); for (const b of $('blState').children) b.setAttribute('aria-pressed', String(b.dataset.st === s)); $('blPaidF').hidden = s !== 'paid'; }
$('blState').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (!b) return; const s = b.dataset.st; billEd.claim = s !== 'no'; billEd.claimed = s === 'sent' || s === 'paid'; billEd.paid = s === 'paid'; if (s === 'sent' && !billEd.sentAt) billEd.sentAt = Date.now(); paintBillState(); });
$('blPhoto').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const cv = await fileToCanvas(f, 1800); billImg = cv.toDataURL('image/jpeg', .82); $('blPrev').src = billImg; $('blPrev').hidden = false; $('blPhotoL').textContent = 'Retake receipt photo'; $('blRead').hidden = false; } catch { toast('That photo couldn\'t be read. Try another.'); }
});
$('blRead').addEventListener('click', async () => {
  if (!billImg) return; const b = $('blRead'); b.disabled = true; b.textContent = 'Reading the receipt…';
  try {
    const blob = await (await fetch(billImg)).blob(); const { text } = await ask(`Read this veterinary receipt or invoice. Extract only what is printed; never guess. Reply with ONLY JSON: {"total": number (the final amount paid, including VAT, in the receipt's currency, no symbol), "date": "YYYY-MM-DD" or "", "clinic": "practice name" or "", "items": "a short plain list of what was charged for, max 12 words", "condition": "the illness or injury if stated, else empty"}. If it's not a vet receipt, return {"total": null}.`, [blob], { tier: 'sonnet', maxTokens: 400 }); const j = repairJson(text) || {};
    if (j && j.total != null) { if (j.total) $('blAmt').value = j.total; if (j.date) $('blDate').value = j.date; if (j.clinic) $('blWhere').value = j.clinic; if (j.items) $('blWhat').value = j.items; if (j.condition && !$('blCond').value) $('blCond').value = j.condition; toast('Filled in from the receipt. Check the total before saving.'); }
    else toast('That doesn\'t look like a vet receipt. Fill it in by hand.');
  } catch { toast('Couldn\'t read it. Fill it in by hand.'); } finally { b.disabled = false; b.textContent = 'Fill in from the photo'; }
});
$('blSave').addEventListener('click', async () => {
  const d = activeDog(), c = careOf(d), amt = parseFloat(String($('blAmt').value).replace(',', '.')); if (!(amt > 0)) { toast('Add the amount from the receipt.'); return; }
  const x = billEd; x.amt = Math.round(amt * 100) / 100; x.t = fromYmd($('blDate').value) || x.t; x.clinic = $('blWhere').value.trim(); x.note = $('blWhat').value.trim() || 'Vet bill'; x.cond = $('blCond').value.trim(); x.cat = 'Vet';
  x.paidAmt = x.paid ? (parseFloat(String($('blPaid').value).replace(',', '.')) || 0) : 0;
  $('blSave').disabled = true; try { if (billImg) { const im = await Store.saveImage(billImg); x.img = im.img || billImg; } } catch {} finally { $('blSave').disabled = false; }
  const isNew = x.isNew; delete x.isNew; const i = c.spend.findIndex(s => s.id === x.id); if (i >= 0) c.spend[i] = x; else c.spend.push(x);
  saveCare(d); closeSheets(); renderCare(); toast(isNew ? `${money(x.amt, 2)} added to ${policyYear(policyOf(d), x.t).label}.` : 'Saved.');
  if (!$('yrSheet').classList.contains('on') && !isNew) return; if (!isNew) openYear();
});
$('blDel').addEventListener('click', () => { const d = activeDog(), c = careOf(d), i = c.spend.findIndex(s => s.id === billEd.id); if (i < 0) return; const [x] = c.spend.splice(i, 1); saveCare(d); closeSheets(); renderCare(); toast('Bill removed.', () => { c.spend.push(x); saveCare(d); renderCare(); }, 'Undo'); });
let yrAt = Date.now();
function openYear(at) {
  const d = activeDog(); if (at) yrAt = at; const pol = policyOf(d), py = policyYear(pol, yrAt), Y = yearSummary(d, py);
  const years = [...new Set(vetBills(d).map(x => policyYear(pol, x.t).from))].sort((a, b) => b - a); if (!years.includes(py.from)) years.unshift(py.from);
  $('yrPick').innerHTML = years.map(f => `<button type="button" data-yr="${f + DAY}" aria-pressed="${f === py.from}">${esc(policyYear(pol, f + DAY).label)}</button>`).join('');
  $('yrRange').textContent = `${fmtDate(py.from, true)} to ${fmtDate(py.to - DAY, true)}`;
  $('yrTot').innerHTML = `<div><b>${money(Y.total, 2)}</b><span>${Y.n} bill${Y.n === 1 ? '' : 's'}</span></div><div class="${Y.to ? 'hot' : ''}"><b>${money(Y.to, 2)}</b><span>to claim</span></div><div><b>${money(Y.sent, 2)}</b><span>claim sent</span></div><div><b>${money(Y.paidBack, 2)}</b><span>paid back</span></div>`;
  $('yrList').innerHTML = Y.xs.map(x => `<li><button type="button" class="yrrow" data-bill="${esc(x.id)}">${x.img ? `<img src="${esc(safeImg(x.img))}" alt="">` : '<i class="noimg">No photo</i>'}<span><b>${esc(x.clinic || x.note)}</b><small>${esc(fmtDate(x.t, true))}${x.clinic && x.note !== 'Vet bill' ? ` · ${esc(x.note)}` : ''}</small><em class="st st-${billState(x)}">${STATE_L[billState(x)]}${x.paid && x.paidAmt ? ` · ${money(x.paidAmt, 2)}` : ''}</em></span><b>${money(x.amt, 2)}</b></button></li>`).join('') || '<li class="none"><div><b>No bills in this policy year</b></div></li>';
  $('yrNote').textContent = pol && pol.excess ? `Your excess is ${money(pol.excess, 2)}. How it applies (per claim, per condition, or per policy year) depends on your policy.` : 'Add your excess and limit under Policy to see them here.';
  $('yrExport').disabled = !Y.n; $('yrMark').hidden = !Y.to;
  if (!$('yrSheet').classList.contains('on')) openSheetById('yrSheet');
}
$('yrPick').addEventListener('click', e => { const b = e.target.closest('[data-yr]'); if (b) openYear(+b.dataset.yr); });
$('yrList').addEventListener('click', e => { const b = e.target.closest('[data-bill]'); if (b) { closeSheets(); setTimeout(() => openBill(b.dataset.bill), 320); } });
$('yrMark').addEventListener('click', () => { const d = activeDog(), py = policyYear(policyOf(d), yrAt); let n = 0; for (const x of vetBills(d)) if (x.t >= py.from && x.t < py.to && billState(x) === 'to') { x.claimed = true; x.sentAt = Date.now(); n++; } saveCare(d); renderCare(); openYear(); toast(`${n} bill${n === 1 ? '' : 's'} marked as claim sent.`); });
let pdfP = null;
const loadPdf = () => pdfP || (pdfP = new Promise((res, rej) => { if (window.jspdf) return res(window.jspdf); const s = document.createElement('script'); s.src = 'jspdf.umd.min.js?v=252'; s.onload = () => res(window.jspdf); s.onerror = () => { pdfP = null; rej(new Error('pdf')); }; document.head.appendChild(s); }));
async function imgData(src) { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = src; await im.decode(); const cv = document.createElement('canvas'), k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)); cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); return { url: cv.toDataURL('image/jpeg', .85), w: cv.width, h: cv.height }; }
$('yrExport').addEventListener('click', async () => {
  const d = activeDog(), pol = policyOf(d) || {}, py = policyYear(policyOf(d), yrAt), Y = yearSummary(d, py), r = careOf(d).record || {}, b = $('yrExport');
  b.disabled = true; b.textContent = 'Making the PDF…';
  try {
    const { jsPDF } = await loadPdf(), doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, M = 18; let y = 24;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text(`Vet bills: ${d.name}`, M, y); y += 8;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(90);
    const meta = [`Policy year ${fmtDate(py.from, true)} to ${fmtDate(py.to - DAY, true)}`, [pol.insurer, pol.policy ? `Policy ${pol.policy}` : ''].filter(Boolean).join(' · '), `${breedLine(d)}${d.birthday ? `, born ${fmtDate(d.birthday, true)}` : ''}${r.chip ? ` · Microchip ${r.chip}` : ''}`, `Prepared ${fmtDate(Date.now(), true)} with Pawlez-vous`].filter(Boolean);
    for (const m of meta) { doc.text(m, M, y); y += 5.5; }
    y += 4; doc.setTextColor(20); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
    const cols = [M, M + 28, M + 100, M + 140, W - M]; doc.text('Date', cols[0], y); doc.text('Clinic and treatment', cols[1], y); doc.text('Condition', cols[2], y); doc.text('Status', cols[3], y); doc.text('Amount', cols[4], y, { align: 'right' }); y += 2; doc.setDrawColor(200); doc.line(M, y, W - M, y); y += 5;
    doc.setFont('helvetica', 'normal');
    for (const [i, x] of Y.xs.slice().reverse().entries()) {
      const desc = doc.splitTextToSize(`${x.clinic || ''}${x.clinic && x.note ? ': ' : ''}${x.note || ''}`, 68), cond = doc.splitTextToSize(x.cond || '', 36), hgt = Math.max(desc.length, cond.length, 1) * 4.6 + 2;
      if (y + hgt > 270) { doc.addPage(); y = 24; }
      doc.text(fmtDate(x.t, true), cols[0], y); doc.text(desc, cols[1], y); doc.text(cond, cols[2], y); doc.text(STATE_L[billState(x)], cols[3], y); doc.text(money(x.amt, 2), cols[4], y, { align: 'right' }); doc.setTextColor(150); doc.text(`Receipt ${i + 1}`, cols[1], y + desc.length * 4.6); doc.setTextColor(20); y += hgt + 3;
    }
    doc.line(M, y - 2, W - M, y - 2); y += 4; doc.setFont('helvetica', 'bold'); doc.text('Total', cols[3], y); doc.text(money(Y.total, 2), cols[4], y, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setTextColor(90); y += 6; doc.text(`Still to claim ${money(Y.to, 2)} · Claim sent ${money(Y.sent, 2)} · Paid back ${money(Y.paidBack, 2)}`, M, y);
    for (const [i, x] of Y.xs.slice().reverse().entries()) {
      if (!x.img) continue; let im; try { im = await imgData(safeImg(x.img)); } catch { continue; }
      doc.addPage(); doc.setTextColor(20); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text(`Receipt ${i + 1}: ${x.clinic || x.note} · ${fmtDate(x.t, true)} · ${money(x.amt, 2)}`, M, 16);
      const mw = W - 2 * M, mh = 297 - 40, k = Math.min(mw / im.w, mh / im.h); doc.addImage(im.url, 'JPEG', M + (mw - im.w * k) / 2, 24, im.w * k, im.h * k);
    }
    const name = `${d.name} vet bills ${py.label.replace('–', '-')}.pdf`.replace(/[^\w .-]/g, ''), blob = doc.output('blob');
    if (inClaude) { const dl = await claudeUse('downloads').catch(() => null); if (dl) { try { await dl.save({ filename: name, data: blob }); return; } catch (e) { if (e && e.code === 'declined') return; } } toast('Open Pawlez-vous in Safari to save the PDF.'); return; }
    const file = new File([blob], name, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { toast('The PDF couldn\'t be made. Try again.'); } finally { b.disabled = false; b.textContent = 'Export claim PDF'; }
});
const INS_FIELDS = [['inInsurer', 'insurer'], ['inPolicy', 'policy'], ['inRenew', 'insRenew'], ['inExcess', 'insExcess'], ['inLimit', 'insLimit'], ['inClaims', 'insClaims']];
document.addEventListener('click', e => {
  if (e.target.closest('#insEdit')) { const r = careOf(activeDog()).record; for (const [el, k] of INS_FIELDS) $(el).value = r[k] || ''; openSheetById('insSheet'); }
  else if (e.target.closest('#billAdd')) openBill();
  else if (e.target.closest('#insYear')) openYear(Date.now());
});
$('inSave').addEventListener('click', () => { const d = activeDog(), r = careOf(d).record; for (const [el, k] of INS_FIELDS) r[k] = $(el).value.trim(); saveCare(d); closeSheets(); renderCare(); });


/* ---------- Discoverability: search + directory, setup checklist, shortcuts ---------- */

const scrollTo2 = id => { const el = $(id); el && el.scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth', block: 'center' }); };
const DIRECTORY = [
  ['Every day', [
    ['walk', 'Start a walk', 'Timer, distance and route map', 'gps track live tracker exercise', () => startWalk()],
    ['sun', 'Walk forecast', 'Best times to walk today and tomorrow', 'weather rain heat cold', () => { renderForecast(); openSheetById('fcSheet'); }],
    ['meal', 'Check a food', 'Scan a barcode: is it safe, and how much to feed', 'barcode toxic chocolate grapes portions kibble', () => $('scanBtn').click()],
    ['chat', 'Translate', 'Film her and hear what she\'s thinking', 'video camera reading mood', () => showTab('now')],
    ['book2', 'Her diary', 'Walks, photos, firsts and notes, by week, month or year', 'journal history timeline diary memory trends', () => showTab('diary')],
    ['water', 'Log fresh water', 'Washed and refilled the bowl', 'bowl drink', () => quickLog('water')],
    ['potty', 'Log a poo', 'With consistency, so I can spot problems', 'stool diarrhoea toilet', () => openLog(null, 'potty')],
    ['star', 'Today\'s treat', 'A daily surprise: facts, points, shields', 'gift reward', () => treatReady(activeDog()) ? openTreat() : toast('Already opened today. Back tomorrow.')]
  ]],
  ['Health', [
    ['health', 'Health log', 'Symptoms, vet visits, anything odd', 'sick vomit limp itch vet visit', () => goCare('health', () => $('hlAdd').click())],
    ['scale', 'Weight and body shape', 'Weigh-ins and a body-shape check', 'kg fat overweight bcs diet', () => goCare('health', () => $('cWeight').click())],
    ['doc', 'Microchip and dog licence', 'Numbers, expiry and photos', 'chip licence certificate registration', () => goCare('health', () => $('cRecEdit').click())],
    ['doc', 'Scan a vet document', 'Vaccination cards, bills, prescriptions, in plain English', 'vaccine card prescription lab report', () => goCare('health', () => $('scanIn').click())],
    ['doc', 'Vet summary', 'Everything the vet needs, ready to share', 'appointment history', () => goCare('plan', () => $('cVet').click())],
    ['health', 'Not well', 'What to do, and who to ring', 'sick ill vomit limp unwell symptom', () => openIll()],
    ['heart', 'What she needs', 'Exercise, food, coat and mind for her breed and age', 'needs breed life stage puppy senior education', () => goCare('needs')],
    ['health', 'How she\'s been', 'Weight, food, walks, toilet and notes, over a week or a year', 'trend chart history progress numbers', () => openHow()]
  ]],
  ['Plan and money', [
    ['doc', 'Reminders', 'Flea, worming, vaccines, medication', 'care plan schedule due calendar', () => goCare('plan', () => $('cAdd').click())],
    ['meal', 'Food and reorder', 'Daily amount and when the bag runs out', 'bag kibble reorder portions', () => $('cFood').click()],
    ['doc', 'Contacts', 'Vet, out-of-hours, groomer, sitter', 'phone numbers emergency', () => goCare('plan', () => $('ctEdit').click())],
    ['doc', 'Insurance and vet bills', 'Snap receipts, track claims, export a claim PDF', 'claim receipt policy renewal excess', () => goCare('spend', () => scrollTo2('insCard'))],
    ['doc', 'Spending', 'What she costs you, by month and category', 'money budget', () => goCare('spend')]
  ]],
  ['Training', [
    ['train', 'Guided tricks', 'Step-by-step courses with a clicker and progress', 'sit stay paw recall lessons', () => openTraining()]
  ]],
  ['Food', [
    ['meal', 'Food energy', 'Calories eaten today against her target', 'calories kcal energy diet weight target apple health', () => openEnergy()],
    ['meal', 'Can dogs eat…?', 'Foods to keep away from her, and what\'s fine to share', 'toxic poison safe chocolate grapes onion xylitol can dogs eat human food', () => openFoodSafe()]
  ]],
  ['Pack', [
    ['pack', 'Your pack', 'Friends\' dogs, their week, and walking together', 'friends community social group share', () => openPack()],
    ['walk', 'Plan a pack walk', 'Invite friends and their dogs with a link', 'meet up walk together invite friends', () => openPw()],
    ['photo', 'Photo of the month', 'A monthly theme, shared and voted on by your pack', 'competition contest vote picture', () => openPom()],
    ['star', 'Wardrobe', 'Spend bones on bandanas, hats and glasses', 'clothes outfit accessories bones dress up', () => openWard()]
  ]],
  ['Share', [
    ['walk', 'Share a walk', 'Her route, distance and calories, as a picture to share', 'strava walk route map share instagram distance calories', () => { const d = activeDog(), w = careOf(d).log.filter(x => x.k === 'walk').sort((p, q) => q.t - p.t)[0]; if (w) shareWalk(d, w); else toast('Go for a walk first. Start one from Walks and I\'ll track the route.'); }],
    ['chat', 'Why does she do that?', 'Common dog behaviours, what they mean, when to call the vet', 'behaviour behavior habits weird normal meaning why does my dog guide body language', () => openBehav()],
    ['health', 'Emergency and first aid', 'Poisoning, heatstroke, choking, bleeding, seizures; vet numbers', 'emergency first aid poison heatstroke choking bleeding seizure fit bloat accident vet number', () => openAid()],
    ['chat', 'Ask about her', 'Questions about her health, food or a vet report', 'ask question chat ai assistant help symptom report blood test results', () => openAsk()],
    ['train', 'Training programmes', 'Toilet training, puppy biting, home alone, jumping up, reactivity', 'programme program toilet potty house training biting nipping alone separation jumping reactive lunging barking dogs', () => openTraining()],
    ['star', 'Wrapped', 'Her year in walks, photos, moods and milestones', 'wrapped year review recap annual spotify', () => openWrap()],
    ['star', 'Today\'s dog lesson', 'One quick question a day about how dogs think', 'quiz lesson learn daily streak duolingo body language', () => { showTab('learn'); setTimeout(() => scrollTo2('hLesson'), 300); }],
    ['health', 'Normal for her', 'This week against her own usual', 'baseline normal usual change pattern trend different', () => openHow(1)],
    ['photo', 'Her photos', 'An album of her, tagged by where you were', 'album pictures gallery camera places locations', () => openAlbum()],
    ['star', 'Her look', 'A picture of her in her outfit', 'outfit wardrobe share instagram', () => shareCardOf(lookCard(activeDog()))],
    ['walk', 'Her walk finds', 'Her stash, as a picture to share', 'finds stash share instagram', () => shareCardOf(stashCard(activeDog()))],
    ['doc', 'Sitter handover', 'A link with her routine, meds and a daily checklist', 'dog sitter minder holiday kennel share', () => $('cSitter').click()],
    ['doc', 'Lost-dog poster', 'Print or share in seconds', 'missing lost', () => $('cLost').click()],
    ['chat', 'Share a thought', 'Turn a translation into an Instagram Story', 'instagram story post photo share card', () => { openSaid(); toast('Open any line, then tap Share.'); }],
    ['star', 'Week recap', 'Her week, ready to share', 'summary weekly', () => $('hRecapShare').click()],
    ['pack', 'Her pack', 'Family, sitters and dog friends in one place', 'family sitter minder friends nana holiday', () => openPackPage()]
  ]],
  ['Progress', [
    ['star', 'Goals and this week', 'Weekly targets, long-term goals, monthly challenge', 'targets challenge km', () => openOwner('week')],
    ['star', 'Streaks and owner type', 'What kind of owner you are', 'streak shield', () => openOwner('streaks')],
    ['walk', 'Walk finds and facts', 'Everything she\'s brought back, and facts from treats', 'finds collection stash facts', () => openOwner('facts')],
    ['doc', 'Daily reminder in your calendar', 'A nudge to check in each day', 'notification reminder calendar alarm', () => openOwner('week')],
    ['star', 'Milestones', 'Badges she\'s earned', 'badges achievements', () => openDays()]
  ]],
  ['Her and the app', [
    ['heart', 'Who she is', 'Her personality and voice, in her words', 'profile personality voice traits', () => openLike()],
    ['heart', 'Edit her details', 'Photo, breed, colour, traits, birthday', 'photo name breed colour birthday', () => openEditor(activeDog())],
    ['heart', 'Add another dog', 'Each dog gets its own app', 'second dog multiple', () => openEditor(null)],
    ['doc', 'Settings', 'Voice, speaking aloud, connection', 'settings voice speak', () => $('setBtn').click()],
    ...(a2hsOK ? [['doc', 'Add to Home Screen', 'Open it like an app', 'install icon', () => openA2hs()]] : []),
    ['star', 'Replay the tour', 'The quick intro again', 'help tutorial', () => openTour('hello')]
  ]]
];
function dirRows(q) {
  const d = activeDog(), P = d ? pron(d) : { pos: 'her' }, norm = s => s.toLowerCase();
  const fix = s => d ? s.replace(/\bshe\b/g, P.subj).replace(/\bher\b/g, P.pos).replace(/\bHer\b/g, cap(P.pos)) : s;
  const terms = norm(q || '').split(/\s+/).filter(Boolean);
  return DIRECTORY.map(([g, items]) => [g, items.filter(([, t, s, k]) => !terms.length || terms.every(w => norm(`${t} ${s} ${k}`).includes(w)))]).filter(([, it]) => it.length)
    .map(([g, it]) => `<div class="dirg"><h4>${esc(g)}</h4>${it.map(([ic, t, s]) => `<button type="button" class="dirrow" data-dir="${esc(t)}"><i>${icon(ic)}</i><span><b>${esc(fix(t))}</b><small>${esc(fix(s))}</small></span><em>›</em></button>`).join('')}</div>`).join('')
    || `<p class="muted" style="padding:20px 4px">Nothing called that yet. Try “licence”, “walk” or “insurance”.</p>`;
}
function openDir() { $('dirQ').value = ''; $('dirList').innerHTML = dirRows(''); openSheetById('dirSheet'); }
$('dirBtn').addEventListener('click', openDir);
$('dirQ').addEventListener('input', () => { $('dirList').innerHTML = dirRows($('dirQ').value); });
$('dirList').addEventListener('click', e => { const b = e.target.closest('[data-dir]'); if (!b) return; if (b.dataset.dir === 'Scan a vet document') { $('scanIn').click(); closeSheets(); setTimeout(() => goCare('health'), 320); return; } for (const [, items] of DIRECTORY) for (const it of items) if (it[1] === b.dataset.dir) { closeSheets(); setTimeout(it[4], 320); return; } });

// Setup checklist: what makes the app useful for this dog, until it's all done
function setupItems(d) {
  const c = careOf(d), r = c.record || {}, ct = c.contacts || {};
  return [
    ['hours', 'When she gets up and goes to bed', 'So walks land at sensible times', !!d.hours, () => openHours()],
    ['photo', 'Add her photo', 'It goes on every screen, share cards and the sitter page', !!d.photo && !!(d.photo.img || d.photo.asset), () => openEditor(d)],
    ['geo', 'Turn on the walk forecast', 'Best times to walk, heat warnings', !!store.get('geo', null), () => { renderForecast(); openSheetById('fcSheet'); }],
    ['film', 'Film her for the first time', 'Hear what she\'s thinking', S.readings.length > 0, () => showTab('now')],
    ['food', 'Set up her food', 'Daily amount and reorder reminders', !!(c.food && c.food.gPerDay), () => $('cFood').click()],
    ['plan', 'Add her care plan', 'Flea, worming and vaccines, reminded on time', c.items.length > 0, () => goCare('plan', () => $('cAdd').click())],
    ['vet', 'Add your vet', 'One tap to call in an emergency', !!(ct.vet && (ct.vet.p || ct.vet.n)), () => goCare('plan', () => $('ctEdit').click())],
    ['ids', 'Microchip and licence', 'Numbers and photos, always to hand', !!(r.chip && (r.licNo || r.licType)), () => goCare('health', () => $('cRecEdit').click())],
    ['ins', 'Insurance', 'Track vet bills and claims', !!(r.insurer || r.insRenew), () => goCare('spend', () => $('insEdit') ? $('insEdit').click() : null)],
    ['weight', 'Weigh her', 'Food amounts and health checks need it', c.weights.length > 0, () => goCare('health', () => $('cWeight').click())]
  ].map(([id, t, s, done, act]) => ({ id, t, s, done, act }));
}
function renderSetup(d) {
  const box = $('hSetup'); if (!box) return; if (!d || (d.prog && d.prog.setupHidden)) { box.hidden = true; return; }
  const P = pron(d), items = setupItems(d), left = items.filter(x => !x.done), n = items.length - left.length;
  if (!left.length) { box.hidden = true; return; }
  const fix = s => s.replace(/\bher\b/g, P.pos === 'his' ? (/^(Weigh|Film)/.test(s) ? 'him' : 'his') : 'her').replace(/\bshe\b/g, P.subj);
  box.hidden = false; const all = !!box.dataset.all, show = all ? left : left.slice(0, 3);
  box.innerHTML = `<div class="head"><h3>Finish setting up ${esc(d.name)}</h3><button class="tlink" data-setuphide>Hide</button></div>
  <div class="supbar"><span class="gbar"><i style="width:${Math.round(n / items.length * 100)}%"></i></span><small>${n} of ${items.length}</small></div>
  <ul class="suplist">${show.map(x => `<li><button type="button" class="suprow" data-setup="${x.id}"><span class="supdot"></span><span><b>${esc(fix(x.t))}</b><small>${esc(fix(x.s))}</small></span><em>›</em></button></li>`).join('')}</ul>
  ${left.length > 3 ? `<button type="button" class="tlink" data-setupall style="margin-top:4px">${all ? 'Show less' : `Show all ${left.length}`}</button>` : ''}`;
}
document.addEventListener('click', e => {
  const s = e.target.closest('[data-setup]'); if (s) { const d = activeDog(), it = setupItems(d).find(x => x.id === s.dataset.setup); it && it.act(); return; }
  if (e.target.closest('[data-setupall]')) { const b = $('hSetup'); b.dataset.all ? delete b.dataset.all : (b.dataset.all = '1'); renderSetup(activeDog()); return; }
  if (e.target.closest('[data-setuphide]')) { const d = activeDog(); d.prog = d.prog || { best: {}, seen: {} }; d.prog.setupHidden = 1; Store.saveDog(d).catch(() => {}); renderSetup(d); toast(`Hidden. Everything is still in search, on ${activeDog().name}'s page.`); return; }
  const k = e.target.closest('[data-short]'); if (k) { const a = k.dataset.short; if (a === 'walk') startWalk(); else if (a === 'pack') openPack(); else if (a === 'fc') { renderForecast(); openSheetById('fcSheet'); } else if (a === 'food') $('scanBtn').click(); else if (a === 'bill') goCare('spend', () => openBill()); else if (a === 'more') openDir(); }
});


/* ---------- Bones, wardrobe and walk finds ---------- */
const MONTH_NOW = new Date().getMonth();
const WARD = [
  // [id, slot, name, price, svg, onlyMonth]
  ['band-red', 'neck', 'Red bandana', 40, '<path d="M70 212 Q130 244 190 212 L134 266 Q130 270 126 266 Z" fill="#ff8f78"/><circle cx="112" cy="232" r="3" fill="#fff" opacity=".85"/><circle cx="148" cy="232" r="3" fill="#fff" opacity=".85"/><circle cx="130" cy="248" r="3" fill="#fff" opacity=".85"/>'],
  ['band-navy', 'neck', 'Navy bandana', 40, '<path d="M70 212 Q130 244 190 212 L134 266 Q130 270 126 266 Z" fill="#23365e"/><path d="M96 228 l8 4 M120 238 l8 4 M144 234 l8 -4 M128 254 l4 4" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>'],
  ['band-plaid', 'neck', 'Plaid bandana', 70, '<path d="M70 212 Q130 244 190 212 L134 266 Q130 270 126 266 Z" fill="#2f6b4f"/><path d="M84 222 L172 222 M98 238 L162 238 M112 252 L148 252 M110 218 L128 262 M150 218 L132 262" stroke="#e0b84a" stroke-width="3" opacity=".7"/>'],
  ['bowtie', 'neck', 'Bow tie', 60, '<path d="M130 228 L100 212 L100 246 Z M130 228 L160 212 L160 246 Z" fill="#1f1b1a"/><circle cx="130" cy="228" r="8" fill="#3a3330"/>'],
  ['pearls', 'neck', 'Pearls', 120, Array.from({ length: 11 }, (_, i) => { const t = i / 10, x = 72 + t * 116, y = 216 + Math.sin(t * Math.PI) * 26; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="#f7f3ea" stroke="#d9cfbd" stroke-width="1.5"/>`; }).join('')],
  ['scarf', 'neck', 'Winter scarf', 80, '<path d="M64 208 Q130 250 196 208 L198 226 Q130 268 62 226 Z" fill="#f0b266"/><path d="M150 232 L158 288 L178 284 L168 226 Z" fill="#f0b266"/><path d="M158 288 l2 8 M166 287 l2 8 M174 285 l2 8" stroke="#f0b266" stroke-width="3" stroke-linecap="round"/><path d="M80 222 Q130 254 182 222" stroke="#f0b266" stroke-width="4" fill="none" opacity=".8"/>', [10, 11, 0, 1]],
  ['party', 'head', 'Party hat', 50, '<g transform="rotate(-14 140 60)"><path d="M112 78 L140 8 L168 78 Z" fill="#a9bccd"/><path d="M120 58 L160 58 M128 38 L152 38" stroke="#f0b266" stroke-width="5"/><circle cx="140" cy="8" r="8" fill="#f0b266"/></g>'],
  ['beanie', 'head', 'Bobble beanie', 70, '<path d="M78 96 C78 40 182 40 182 96 Z" fill="#a9bccd"/><rect x="72" y="86" width="116" height="18" rx="9" fill="#a9bccd"/><circle cx="130" cy="38" r="12" fill="#f7f3ea"/>'],
  ['flowers', 'head', 'Flower crown', 90, [[86, 86], [104, 74], [124, 68], [144, 68], [164, 74], [182, 86]].map(([x, y], i) => `<g><circle cx="${x}" cy="${y}" r="10" fill="${['#f2a1b2', '#f7f3ea', '#f2b632', '#c9506e', '#f7f3ea', '#f2a1b2'][i]}"/><circle cx="${x}" cy="${y}" r="3.5" fill="#f0b266"/></g>`).join('') + '<path d="M80 90 Q130 60 188 90" stroke="#a9bccd" stroke-width="3" fill="none"/>'],
  ['crown', 'head', 'Tiny crown', 150, '<path d="M100 74 L104 40 L118 58 L130 34 L142 58 L156 40 L160 74 Z" fill="#f0b266" stroke="#f0b266" stroke-width="2"/><circle cx="130" cy="34" r="4" fill="#f0b266"/><circle cx="104" cy="40" r="3.5" fill="#a9bccd"/><circle cx="156" cy="40" r="3.5" fill="#a9bccd"/>'],
  ['santa', 'head', 'Santa hat', 60, '<path d="M84 92 C84 50 120 30 160 34 C190 38 204 64 206 92 Z" fill="#ff8f78"/><path d="M160 34 C190 30 214 52 222 84" stroke="#ff8f78" stroke-width="18" fill="none" stroke-linecap="round"/><circle cx="224" cy="90" r="12" fill="#f7f3ea"/><rect x="76" y="84" width="136" height="20" rx="10" fill="#f7f3ea"/>', [11]],
  ['bow', 'head', 'Hair bow', 35, '<path d="M164 84 L144 70 L146 98 Z M164 84 L184 70 L182 98 Z" fill="#f2a1b2"/><circle cx="164" cy="84" r="6" fill="#f0b266"/>'],
  ['shades', 'face', 'Sunglasses', 60, '<rect x="84" y="116" width="40" height="26" rx="10" fill="#1f1b1a" opacity=".92"/><rect x="136" y="116" width="40" height="26" rx="10" fill="#1f1b1a" opacity=".92"/><path d="M124 124 Q130 120 136 124" stroke="#1f1b1a" stroke-width="4" fill="none"/><path d="M90 122 l10 -3" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/><path d="M142 122 l10 -3" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>'],
  ['hearts', 'face', 'Heart glasses', 80, '<path d="M104 146 C84 132 86 112 100 114 C104 114 104 118 104 118 C104 118 104 114 108 114 C122 112 124 132 104 146 Z" fill="#f0b266" opacity=".92" transform="translate(-2 -4) scale(1.02)"/><path d="M156 146 C136 132 138 112 152 114 C156 114 156 118 156 118 C156 118 156 114 160 114 C174 112 176 132 156 146 Z" fill="#f0b266" opacity=".92"/><path d="M120 124 Q130 118 140 124" stroke="#f0b266" stroke-width="4" fill="none"/>'],
  ['rosette', 'neck', 'Winner\'s rosette', 0, '<circle cx="130" cy="236" r="22" fill="#f0b266" stroke="#f0b266" stroke-width="3"/><circle cx="130" cy="236" r="13" fill="#f0b266"/><path d="M118 254 L110 284 L122 278 L128 290 L132 256 Z M142 254 L150 284 L138 278 L132 290 L128 256 Z" fill="#f0b266"/><path d="M126 236 l3 3 6 -7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>', 'won'],
  ['monocle', 'face', 'Monocle', 110, '<circle cx="160" cy="128" r="18" fill="#cfe6f2" fill-opacity=".25" stroke="#f0b266" stroke-width="4"/><path d="M174 142 Q190 180 176 214" stroke="#f0b266" stroke-width="2" fill="none"/>']
];
const wardById = Object.fromEntries(WARD.map(w => [w[0], w]));
const wardAvail = w => !w[5] || w[5].includes(MONTH_NOW);
function bonesOf(d) { const p = d.prog || {}; return Math.max(0, Math.floor(xpOf(d) / 4) + (p.fb || 0) - (p.spent || 0)); }
function wearSVG(d) { const w = (d && d.prog && d.prog.wear) || {}; return ['neck', 'face', 'head'].map(s => w[s] && wardById[w[s]] ? `<g transform="${wearFit(s, d)}">${wardById[w[s]][4]}</g>` : '').join(''); }
// one dressed dog, used everywhere she appears
function dressed(svg, d) { const acc = wearSVG(d); if (!acc) return svg; const i = svg.lastIndexOf('</g>'); return i < 0 ? svg : svg.slice(0, i) + `<g class="wear">${acc}</g>` + svg.slice(i); }
let wardTab = 'neck', wardPick = null;
function openWard(tab) {
  const d = activeDog(); if (!d) return; d.prog = d.prog || { best: {}, seen: {} }; d.prog.own = d.prog.own || []; d.prog.wear = d.prog.wear || {}; if (tab) wardTab = tab; wardPick = null;
  paintWard(); openSheetById('wardSheet');
}
function paintWard() {
  const d = activeDog(), p = d.prog, b = bonesOf(d);
  $('wdBones').textContent = b;
  const preview = { ...d, prog: { ...p, wear: { ...p.wear, ...(wardPick ? { [wardById[wardPick][1]]: wardPick } : {}) } } };
  $('wdNote').hidden = !dogPhoto(d); $('wdNote').textContent = `${pron(d).Subj} wears it in ${pron(d).pos} portrait and on shared cards. ${cap(pron(d).pos)} photo stays as it is.`;
  $('wdPrev').innerHTML = buddySVG(preview).replace('class="dog buddy"', 'class="dog buddy" data-mood="happy"');
  $('wdTabs').innerHTML = [['neck', 'Neck'], ['head', 'Head'], ['face', 'Face']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${k === wardTab}" data-wtab="${k}">${l}</button>`).join('');
  const items = WARD.filter(w => w[1] === wardTab && (wardAvail(w) || p.own.includes(w[0])));
  $('wdGrid').innerHTML = items.map(w => { const own = p.own.includes(w[0]), on = p.wear[w[1]] === w[0], seasonal = !!w[5];
    return `<button type="button" class="wi${on ? ' on' : ''}${wardPick === w[0] ? ' pick' : ''}" data-wi="${w[0]}"><span class="wiv">${buddySVG({ ...d, prog: { wear: { [w[1]]: w[0] } } })}</span><b>${esc(w[2])}</b><small>${on ? 'Wearing' : own ? 'Owned' : `${w[3]} bones`}${seasonal && !own ? ' · this month only' : ''}</small></button>`; }).join('');
  const w = wardPick && wardById[wardPick], own = w && p.own.includes(w[0]), on = w && p.wear[w[1]] === w[0];
  $('wdAct').hidden = !w; if (w) { $('wdAct').textContent = on ? 'Take it off' : own ? 'Wear it' : b >= w[3] ? `Buy for ${w[3]} bones` : `Need ${w[3] - b} more bones`; $('wdAct').disabled = !own && b < w[3]; }
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-wtab]'); if (t) { wardTab = t.dataset.wtab; wardPick = null; paintWard(); return; }
  const i = e.target.closest('[data-wi]'); if (i) { wardPick = wardPick === i.dataset.wi ? null : i.dataset.wi; paintWard(); return; }
  if (e.target.closest('[data-ward]')) openWard();
});
$('wdAct').addEventListener('click', () => {
  const d = activeDog(), p = d.prog, w = wardById[wardPick]; if (!w) return;
  const own = p.own.includes(w[0]);
  if (!own) { if (bonesOf(d) < w[3]) return; p.spent = (p.spent || 0) + w[3]; p.own.push(w[0]); p.wear[w[1]] = w[0]; try { navigator.vibrate && navigator.vibrate([15, 30, 15]); } catch {} toast(pick([`${w[2]}. I look incredible. Obviously.`, `${w[2]}? Bold. I'll allow it.`, `Fashion. Finally someone gets me.`])); }
  else if (p.wear[w[1]] === w[0]) delete p.wear[w[1]]; else p.wear[w[1]] = w[0];
  Store.saveDog(d).catch(() => {}); wardPick = null; paintWard(); B.key = ''; renderHome(); renderToday(); $('hAv').dataset.k = '';
});
// ---- walk finds: a variable reward for the thing that matters most
const FINDS = [
  ['c', 'A stick', 'Perfect weight. Perfect length. Mine.'], ['c', 'A pine cone', 'Crunchy. Mysterious. Not food, apparently.'], ['c', 'A crisp packet', 'Salt and vinegar. I could smell it from the park.'],
  ['c', 'A leaf', 'One specific leaf. Out of all of them. Trust the process.'], ['c', 'Half a tennis ball', 'Someone else loved this once. Now I do.'], ['c', 'A smell', 'You can\'t see it. It was magnificent.'],
  ['u', 'A whole tennis ball', 'Fuzzy, round, and only slightly damp. A classic.'], ['u', 'A mysterious sock', 'Not one of yours. Probably. Don\'t ask.'], ['u', 'A pigeon feather', 'The pigeon didn\'t need it as much as I did.'],
  ['u', 'A lost glove', 'Someone in the park has one cold hand. Not my problem.'], ['u', 'A rope toy', 'Abandoned by a lesser dog. I\'ve adopted it.'],
  ['r', 'A squirrel\'s respect', 'We made eye contact. It knows what it did.'], ['r', 'Half a sandwich', 'Ham. I got two bites before you noticed. Worth it.'], ['r', 'The postman\'s attention', 'He said "good girl". I\'m choosing to believe he meant it.'],
  ['l', 'An entire sausage roll', 'Unattended. Flaky. I\'ve never been so happy, and I never will be again.'], ['l', 'The perfect puddle', 'Deep enough to lie in. I did. You\'re welcome.']
];
const RAR = { c: ['Common find', 5], u: ['Good find', 12], r: ['Rare find', 30], l: ['Legendary find', 80] };
function walkFind(d) {
  d.prog = d.prog || { best: {}, seen: {} }; const today = ymd(Date.now()); d.prog.fd = d.prog.fd || {}; if ((d.prog.fd[today] || 0) >= 3) return;
  d.prog.fd = { [today]: (d.prog.fd[today] || 0) + 1 };
  const r = Math.random(), tier = r < .015 ? 'l' : r < .09 ? 'r' : r < .32 ? 'u' : 'c', pool = FINDS.filter(f => f[0] === tier), f = pool[Math.floor(Math.random() * pool.length)];
  const P = pron(d), line = f[2].replace(/good girl/g, P.subj === 'he' ? 'good boy' : 'good girl');
  const pwb = packWalkNow(); if (pwb) { d.prog.fb = (d.prog.fb || 0) + 20; setTimeout(() => toast('Pack walk bonus: +20 bones. We\'re a team now.'), 4200); }
  d.prog.finds = d.prog.finds || {}; const first = !d.prog.finds[f[1]]; d.prog.finds[f[1]] = (d.prog.finds[f[1]] || 0) + 1; d.prog.fb = (d.prog.fb || 0) + RAR[tier][1];
  Store.saveDog(d).catch(() => {}); try { renderToday(); } catch {}
  if (tier === 'c' && !first) { setTimeout(() => toast(`${d.name} found ${f[1].toLowerCase()}. +${RAR.c[1]} bones`), 1800); return; }
  setTimeout(() => cheer(d, ['find', `${RAR[tier][0]} · +${RAR[tier][1]} bones`, f[1], line]), 1400);
}


/* ---------- Pack: friends' dogs, pack walks and photo of the month, shared through links ---------- */
// There's no server yet, so a pack lives in your group chat: each person posts a link, and tapping it adds or refreshes their dog.
ICONS.book2 = '<path d="M12 6.500C9.500 5 6.500 4.800 4 5.300v13c2.500-.5 5.500-.3 8 1.200 2.500-1.500 5.500-1.700 8-1.200v-13c-2.500-.5-5.500-.3-8 1.200zM12 6.500v13"/>'; ICONS.pack = '<circle cx="8" cy="8.5" r="2.6"/><circle cx="16.5" cy="7.5" r="2.2"/><path d="M3.5 19c0-3 2-5.2 4.5-5.2S12.5 16 12.5 19"/><path d="M13.5 13.6c.9-.7 1.9-1.1 3-1.1 2.3 0 4 2 4 4.9"/>';
ICONS.photo = '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M8.5 6l1.6-2.5h3.8L15.5 6"/><circle cx="12" cy="13" r="3.6"/>';
const POM_THEMES = ['Cosiest nap', 'Best side-eye', 'Muddiest paws', 'Spring sniffs', 'Zoomies', 'Sun lounger', 'Beach or bust', 'Tongue out', 'Best boop', 'Spookiest look', 'Rainy-day face', 'Festive'];
const mKey = t => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; };
const themeOf = mk => POM_THEMES[+mk.slice(5) - 1];
const monthName = mk => new Date(+mk.slice(0, 4), +mk.slice(5) - 1, 1).toLocaleDateString(undefined, { month: 'long' });
const linkBase = () => inClaude ? PUBLIC_URL : location.origin + location.pathname;
function packGet() { const p = store.get('pack', null) || {}; if (!p.me) { p.me = 'm' + Math.random().toString(36).slice(2, 10); store.set('pack', p); } p.members = p.members || {}; p.walks = p.walks || []; p.vote = p.vote || {}; p.votes = p.votes || {}; p.won = p.won || {}; return p; }
const packSet = p => store.set('pack', p);
async function shareLink(title, text, url, copied) {
  if (navigator.share && !inClaude) { try { await navigator.share({ title, text, url }); return; } catch (er) { if (er && er.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast(copied || 'Link copied. Paste it into your group chat.'); } catch { showDocSheet(title, `${text}\n\n${url}`); }
}
async function squareThumb(src, s, q) {
  if (!src) return '';
  try { const img = await loadImg(src); const cv = document.createElement('canvas'); cv.width = cv.height = s; const m = Math.min(img.naturalWidth, img.naturalHeight); cv.getContext('2d').drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, s, s); return cv.toDataURL('image/jpeg', q); } catch { return ''; }
}
const dogLite = d => ({ n: d.name, b: d.breeds, c: d.colour, co: d.coat, sx: pron(d).subj === 'he' ? 'm' : 'f', w: (d.prog && d.prog.wear) || {} });
// a friend's dog, drawn from what their link carried
const liteDog = x => ({ id: 'x', name: x.n, breeds: x.b || ['mixed'], colour: x.c, coat: x.co, pronoun: x.sx === 'm' ? 'he' : 'she', prog: { wear: x.w || {} } });
const andList = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
function walkMinsWeek(d) { const ws = weekStart(Date.now()), w = careOf(d).log.filter(x => x.k === 'walk' && x.t >= ws); return { m: Math.round(w.reduce((a, x) => a + (x.dur || 20), 0)), n: w.length }; }
async function mySnap() {
  const p = packGet(), mk = mKey(Date.now()), dogs = [];
  for (const d of S.dogs) {
    const wk = walkMinsWeek(d), e = d.prog && d.prog.pom && d.prog.pom[mk], g = weeklyGoals(d).find(x => x.id === 'walk');
    dogs.push({ ...dogLite(d), ph: await squareThumb(dogPhoto(d), 96, .6), lv: levelOf(xpOf(d)).n, wm: wk.m, wn: wk.n, wg: g && g.unit === 'min' ? g.goal : 300, f: Object.keys((d.prog && d.prog.finds) || {}).length, pom: e ? { cap: e.cap || '', th: e.th } : null });
  }
  return { v: 1, id: p.me, who: store.get('packMe', ''), at: Date.now(), ws: ymd(weekStart(Date.now())), mk, dogs, vote: p.vote[mk] || '' };
}
async function sendPack(invite) {
  if (!S.dogs.length) return; if (!store.get('packMe', '')) { openPack(); setTimeout(() => { $('pkWho') && $('pkWho').focus(); }, 400); toast('Add your name first, so the pack knows who you are.'); return; }
  const s = await mySnap(), url = `${linkBase()}#pack=${await packStay(s)}`, names = andList(s.dogs.map(x => x.n)), many = s.dogs.length > 1;
  const mins = s.dogs.reduce((a, x) => a + x.wm, 0);
  const text = invite ? `Join ${names}'s pack on Pawlez-vous. Tap to add ${many ? 'them' : pron(S.dogs[0]).obj}, then send yours back.` : `${names} ${mins ? `walked ${mins} minutes this week` : `${many ? 'are' : 'is'} checking in`}. Tap to update ${many ? 'them' : pron(S.dogs[0]).obj} in your pack.`;
  await shareLink('Pawlez-vous pack', text, url);
}
function packRecord(p, s) { if (s.mk && s.vote) { p.votes[s.mk] = p.votes[s.mk] || {}; p.votes[s.mk][s.id] = s.vote; } }
async function receivePack(h) {
  try {
    const s = await unpackStay(h.slice(6)), p = packGet(); if (!s || !s.id || !Array.isArray(s.dogs)) throw 0;
    try { history.replaceState(null, '', location.pathname + location.search); } catch {}
    if (s.id === p.me) { toast('That\'s your own link. Send it to your friends.'); return; }
    const old = p.members[s.id]; if (!old || old.at <= s.at) p.members[s.id] = s; packRecord(p, s); packSet(p);
    const names = andList(s.dogs.map(x => x.n));
    setTimeout(() => { openPack(); toast(old ? `${names}${s.dogs.length > 1 ? '\'' : '\'s'} update is in.` : `${names} joined your pack.`); try { navigator.vibrate && navigator.vibrate([15, 30, 15]); } catch {} }, 700);
  } catch { toast('That pack link looks incomplete. Ask for it to be sent again.'); }
}
const agoP = t => { const dd = Math.round((day0(Date.now()) - day0(t)) / DAY); return dd <= 0 ? 'today' : dd === 1 ? 'yesterday' : dd < 7 ? `${dd} days ago` : fmtDate(t, true); };
function avHTML(x) { return x.ph ? `<img src="${esc(x.ph)}" alt="">` : buddySVG(liteDog(x)); }
// every entry this month, yours and the pack's; votes come from everyone's latest link
function pomEntries(p, mk) {
  const out = [];
  S.dogs.forEach((d, i) => { const e = d.prog && d.prog.pom && d.prog.pom[mk]; if (e) out.push({ key: `${p.me}:${i}`, mine: true, n: d.name, who: 'You', th: e.th, cap: e.cap || '', dog: dogLite(d) }); });
  for (const s of Object.values(p.members)) if (s.mk === mk) s.dogs.forEach((x, i) => { if (x.pom) out.push({ key: `${s.id}:${i}`, n: x.n, who: s.who || '', th: x.pom.th, cap: x.pom.cap, dog: x }); });
  const tally = {}, V = { ...(p.votes[mk] || {}) }; if (p.vote[mk]) V[p.me] = p.vote[mk];
  for (const k of Object.values(V)) tally[k] = (tally[k] || 0) + 1;
  const top = Math.max(0, ...out.map(e => tally[e.key] || 0));
  return out.map(e => ({ ...e, votes: tally[e.key] || 0, lead: top > 0 && (tally[e.key] || 0) === top })).sort((a, b) => b.votes - a.votes);
}
// the month after: whoever led gets the rosette
function packAward() {
  const p = packGet(), now = new Date(), pm = mKey(new Date(now.getFullYear(), now.getMonth(), 0).getTime());
  if (p.won[pm] != null) return; const E = pomEntries(p, pm); if (!E.length) { p.won[pm] = ''; packSet(p); return; }
  const lead = E.filter(e => e.lead), mine = lead.find(e => e.mine); p.won[pm] = mine ? mine.key : (lead[0] ? lead[0].key : ''); packSet(p);
  if (!mine) return; const d = S.dogs[+mine.key.split(':')[1]]; if (!d) return;
  d.prog = d.prog || { best: {}, seen: {} }; d.prog.own = d.prog.own || []; d.prog.wear = d.prog.wear || {};
  if (!d.prog.own.includes('rosette')) d.prog.own.push('rosette'); d.prog.wear.neck = 'rosette'; d.prog.fb = (d.prog.fb || 0) + 50; Store.saveDog(d).catch(() => {});
  setTimeout(() => cheer(d, ['pom', `${monthName(pm)} photo of the month · +50 bones`, 'Pack winner', 'I won. Obviously. The rosette is going on immediately and staying on forever.']), 1500);
}
function openPack() { if (!S.dogs.length) return; packAward(); renderPack(); openSheetById('packSheet'); }
function renderPack() {
  const p = packGet(), mk = mKey(Date.now()), wsK = ymd(weekStart(Date.now())), who = store.get('packMe', ''), d = activeDog();
  const me = { id: p.me, who: who || 'You', at: Date.now(), dogs: S.dogs.map(x => ({ ...dogLite(x), ph: '', wm: walkMinsWeek(x).m, wn: walkMinsWeek(x).n, lv: levelOf(xpOf(x)).n, f: Object.keys((x.prog && x.prog.finds) || {}).length, wg: (weeklyGoals(x).find(g => g.id === 'walk') || {}).goal || 300 })), ws: wsK, mine: true };
  const others = Object.values(p.members).sort((a, b) => b.at - a.at), all = [me, ...others], n = others.length;
  const cur = all.filter(s => s.ws === wsK), dogsW = cur.flatMap(s => s.dogs.map(x => ({ ...x, who: s.mine ? 'You' : s.who })));
  const tot = dogsW.reduce((a, x) => a + (x.wm || 0), 0), goal = dogsW.reduce((a, x) => a + (x.wg || 300), 0), best = [...dogsW].sort((a, b) => (b.wm || 0) - (a.wm || 0))[0];
  const walks = p.walks.filter(w => w.t > Date.now() - 3 * 3600000).sort((a, b) => a.t - b.t), E = pomEntries(p, mk), myE = d.prog && d.prog.pom && d.prog.pom[mk];
  const daysLeft = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() - new Date().getDate();
  const row = s => `<li class="pkm">${s.dogs.slice(0, 3).map(x => `<span class="pkav">${avHTML(x)}</span>`).join('')}<span class="pkt"><b>${esc(andList(s.dogs.map(x => x.n)))}</b><small>${s.mine ? 'You' : esc(s.who || 'Someone')} · ${s.ws === wsK ? `${s.dogs.reduce((a, x) => a + (x.wm || 0), 0)} min walked this week` : 'No update this week yet'}</small><small>Level ${Math.max(...s.dogs.map(x => x.lv || 1))} · ${s.dogs.reduce((a, x) => a + (x.f || 0), 0)} finds${s.mine ? '' : ` · updated ${agoP(s.at)}`}</small></span>${s.mine ? '' : `<button type="button" class="pkx" data-pkdel="${esc(s.id)}" aria-label="Remove from your pack">×</button>`}</li>`;
  $('pkBody').innerHTML = `
  <div class="pkwho">${who ? `<span>You're <b>${esc(who)}</b> in the pack</span><button type="button" class="tlink" data-pkname>Change</button>` : `<label for="pkWho">What should your pack call you?</label><div class="pkwr"><input id="pkWho" placeholder="Your first name" autocomplete="given-name"><button type="button" class="btn dark" data-pksave>Save</button></div>`}</div>
  ${n ? `<div class="pkweek"><div class="ghead"><b>This week the pack walked ${tot} min</b><small>${Math.round(Math.min(1, tot / Math.max(1, goal)) * 100)}%</small></div><span class="gbar"><i style="width:${Math.round(Math.min(1, tot / Math.max(1, goal)) * 100)}%"></i></span><small class="muted">${best && best.wm ? `Most walked: ${esc(best.n)} (${best.wm} min). ` : ''}The goal adds up everyone's weekly walk time.</small><button type="button" class="tlink" data-pkcard>Share the pack's week</button></div>` : `<div class="pkempty"><p><b>Your pack is just you so far.</b> Add the dogs your friends and family walk with: you'll see their week, plan walks together and vote on photo of the month.</p></div>`}
  <div class="pkacts"><button type="button" class="btn dark" data-pksend="${n ? 'update' : 'invite'}">${n ? 'Send my update' : 'Invite someone'}</button><button type="button" class="btn" data-pwnew>Plan a pack walk</button></div>
  <p class="small muted pkhow">Post your link in your group chat. Anyone who taps it gets ${esc(andList(S.dogs.map(x => x.name)))} in their pack. Updates aren't live: tap someone's latest link to refresh them.</p>
  ${walks.length ? `<h3 class="owh">Pack walks</h3><ul class="pkwalks">${walks.map(w => `<li><span class="pkwd"><b>${esc(new Date(w.t).toLocaleDateString(undefined, { weekday: 'short' }))}</b><small>${esc(hh(w.t))}</small></span><span class="pkt"><b>${esc(w.place || 'Somewhere nice')}</b><small>${w.mine ? `Your walk · ${fmtD(w.t)}` : `${esc(w.host || 'A friend')}'s walk · ${fmtD(w.t)}`}${w.note ? ` · ${esc(w.note)}` : ''}</small><span class="pkwb">${w.mine ? `<button type="button" class="tlink" data-pwsend="${esc(w.id)}">Send again</button>` : ''}<button type="button" class="tlink" data-pwics="${esc(w.id)}">Calendar</button><button type="button" class="tlink" data-pwpic="${esc(w.id)}">Picture</button><button type="button" class="tlink muted" data-pwdel="${esc(w.id)}">Remove</button></span></span></li>`).join('')}</ul>` : ''}
  <div class="pomhead"><h3 class="owh">Photo of the month</h3><small>${daysLeft ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} left` : 'Last day'}</small></div>
  <div class="pomtheme"><span>${esc(monthName(mk))}'s theme</span><b>${esc(themeOf(mk))}</b><button type="button" class="btn ${myE ? '' : 'dark'}" data-pom>${myE ? `Change ${esc(d.name)}'s entry` : `Enter ${esc(d.name)}`}</button></div>
  ${E.length ? `<div class="pomgrid">${E.map(e => `<figure class="pome${e.lead ? ' lead' : ''}"><img src="${esc(e.th)}" alt="${esc(e.n)}"><figcaption><b>${esc(e.n)}</b><small>${e.mine ? 'Yours' : esc(e.who)}${e.cap ? ` · ${esc(e.cap)}` : ''}</small></figcaption><span class="pomv">${e.lead ? '<em>Leading</em>' : ''}${e.votes} vote${e.votes === 1 ? '' : 's'}</span>${e.mine ? '' : `<button type="button" class="pomvote${p.vote[mk] === e.key ? ' on' : ''}" data-vote="${esc(e.key)}">${p.vote[mk] === e.key ? 'Your vote' : 'Vote'}</button>`}</figure>`).join('')}</div><p class="small muted" style="margin:8px 0 0">Your vote goes out with your next update. The winner gets a rosette for the wardrobe.</p>` : `<p class="small muted" style="margin:6px 0 0">No entries yet. Be first, and ask the pack to enter theirs.</p>`}
  <h3 class="owh">Members</h3><ul class="pkmem">${all.map(row).join('')}</ul>`;
}
document.addEventListener('click', async e => {
  const t = e.target;
  if (t.closest('[data-pack]')) { openPack(); return; }
  if (t.closest('[data-pksend]')) { sendPack(t.closest('[data-pksend]').dataset.pksend === 'invite'); return; }
  if (t.closest('[data-pksave]')) { const v = ($('pkWho').value || '').trim().slice(0, 30); if (!v) { $('pkWho').focus(); return; } store.set('packMe', v); renderPack(); return; }
  if (t.closest('[data-pkname]')) { store.set('packMe', ''); renderPack(); setTimeout(() => $('pkWho') && $('pkWho').focus(), 50); return; }
  const del = t.closest('[data-pkdel]'); if (del) { const p = packGet(), s = p.members[del.dataset.pkdel]; if (s && confirm(`Remove ${andList(s.dogs.map(x => x.n))} from your pack? Tapping their link again adds them back.`)) { delete p.members[del.dataset.pkdel]; packSet(p); renderPack(); renderHome(); } return; }
  const v = t.closest('[data-vote]'); if (v) { const p = packGet(), mk = mKey(Date.now()); p.vote[mk] = p.vote[mk] === v.dataset.vote ? '' : v.dataset.vote; packSet(p); renderPack(); if (p.vote[mk]) { try { navigator.vibrate && navigator.vibrate(12); } catch {} toast('Vote saved. It goes out with your next update.'); } return; }
  if (t.closest('[data-pom]')) { openPom(); return; }
  if (t.closest('[data-pkcard]')) { shareCardOf(packWeekCard()); return; }
  if (t.closest('[data-pwnew]')) { openPw(); return; }
  const ws = t.closest('[data-pwsend],[data-pwics],[data-pwpic],[data-pwdel]'); if (ws) {
    const p = packGet(), id = ws.dataset.pwsend || ws.dataset.pwics || ws.dataset.pwpic || ws.dataset.pwdel, w = p.walks.find(x => x.id === id); if (!w) return;
    if (ws.dataset.pwsend) sendPw(w); else if (ws.dataset.pwics) icsFor(w); else if (ws.dataset.pwpic) shareCardOf(pwCard(w)); else { p.walks = p.walks.filter(x => x.id !== id); packSet(p); renderPack(); renderHome(); }
  }
});
// ---- pack walks
function openPw() {
  const t = new Date(Date.now() + 2 * 3600000); t.setMinutes(t.getMinutes() < 30 ? 30 : 60, 0, 0);
  const loc = new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  $('pwWhen').value = loc; $('pwWhen').min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  $('pwWhere').value = store.get('pwLast', ''); $('pwNote').value = ''; openSheetById('pwSheet');
}
$('pwSend').addEventListener('click', async () => {
  const t = new Date($('pwWhen').value).getTime(), place = $('pwWhere').value.trim().slice(0, 80), note = $('pwNote').value.trim().slice(0, 120);
  if (!t || isNaN(t)) { $('pwWhen').focus(); return; } if (!place) { $('pwWhere').focus(); toast('Add where you\'re meeting.'); return; }
  const p = packGet(), w = { id: uidGen(), t, place, note, host: store.get('packMe', ''), dogs: S.dogs.map(dogLite), mine: 1 };
  p.walks.push(w); p.walks = p.walks.filter(x => x.t > Date.now() - 2 * DAY); packSet(p); store.set('pwLast', place);
  closeSheets(); renderHome(); await sendPw(w);
});
async function sendPw(w) {
  const { mine, ...W } = w, url = `${linkBase()}#pw=${await packStay(W)}`, names = andList(w.dogs.map(x => x.n));
  const when = `${day0(w.t) === day0(Date.now()) ? 'today' : day0(w.t) === day0(Date.now()) + DAY ? 'tomorrow' : 'on ' + new Date(w.t).toLocaleDateString(undefined, { weekday: 'long' })} at ${hh(w.t)}`;
  await shareLink(`Walk with ${names}`, `${names} ${w.dogs.length > 1 ? 'are' : 'is'} going for a walk ${when}, ${w.place}. Come with us?`, url);
}
const icsT = t => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsE = s => String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
function icsFor(w) {
  const names = andList(w.dogs.map(x => x.n));
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pawlez-vous//EN', 'BEGIN:VEVENT', `UID:${w.id}@pawlez-vous`, `DTSTAMP:${icsT(Date.now())}`, `DTSTART:${icsT(w.t)}`, `DTEND:${icsT(w.t + 3600000)}`, `SUMMARY:${icsE(`Walk with ${names}`)}`, `LOCATION:${icsE(w.place)}`, `DESCRIPTION:${icsE(w.note || 'Pack walk, planned in Pawlez-vous')}`, 'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Pack walk in 30 minutes', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'pack-walk.ics'; document.body.appendChild(a); a.click(); a.remove();
}
const packWalkNow = () => packGet().walks.some(w => Math.abs(w.t + 30 * 60000 - Date.now()) < 2.5 * 3600000);
function packWalksSoon() { const now = Date.now(); return packGet().walks.filter(w => w.t > now - 2 * 3600000 && w.t < now + 7 * DAY).sort((a, b) => a.t - b.t); }
// the invite, as the person who was invited sees it: no app or access code needed
async function openPwFromHash() {
  let W; try { W = await unpackStay(location.hash.slice(4)); if (!W || !W.t) throw 0; } catch { document.body.innerHTML = '<p style="font:17px system-ui;padding:40px 24px">This walk invite looks incomplete. Ask for it to be sent again.</p>'; return; }
  document.body.classList.add('sitmode'); document.title = `Walk with ${andList(W.dogs.map(x => x.n))}`;
  const x0 = W.dogs[0] || {}, pal = Breeds.colourById[x0.c || 'fawn'] || Breeds.colourById.fawn, names = andList(W.dogs.map(x => x.n)), past = W.t < Date.now() - 2 * 3600000;
  let hasApp = false; try { hasApp = !inClaude && (JSON.parse(localStorage.getItem('pv:dogs') || '[]') || []).length > 0; } catch {}
  const lines0 = ['Bring snacks. And your dog. Mostly snacks.', 'Sniffing is better in company. Everyone knows that.', 'I\'ll be the one pulling. You\'ll recognise me.', 'Dress code: muddy. Attendance: compulsory.'];
  $('sitView').innerHTML = `<header class="shero" style="--st1:${pal.stage[0]};--st2:${pal.stage[1]}">
    <div class="pwdogs">${W.dogs.slice(0, 3).map(x => `<span>${buddySVG(liteDog(x)).replace('class="dog buddy"', 'class="dog buddy" data-mood="happy"')}</span>`).join('')}</div>
    <p class="sk">Pack walk${W.host ? ` · from ${esc(W.host)}` : ''}</p><h1>Walk with ${esc(names)}</h1>
    <p class="shi vq">“${esc(past ? 'This walk already happened. Hope there were sticks.' : lines0[Math.floor(Math.random() * lines0.length)])}”</p></header>
  <div class="sbody"><section class="scard"><div class="pwinfo"><span><small>When</small><b>${esc(new Date(W.t).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }))}</b><b>${esc(hh(W.t))}</b></span><span><small>Where</small><b>${esc(W.place)}</b><a href="https://maps.apple.com/?q=${encodeURIComponent(W.place)}" target="_blank" rel="noopener">Open in Maps</a></span></div>${W.note ? `<p class="pwnote">${esc(W.note)}</p>` : ''}</section>
  ${past ? '' : `<div class="pwbtns"><button class="btn dark" id="pwYes">We're coming</button><button class="btn" id="pwCal">Add to calendar</button>${hasApp ? '<button class="btn" id="pwSave">Save in Pawlez-vous</button>' : ''}</div>`}
  <p class="sfoot">Planned with <a href="${esc(PUBLIC_URL)}">Pawlez-vous</a> · Understand &amp; care for your dog</p></div>`;
  $('sitView').hidden = false;
  if (past) return;
  $('pwCal').onclick = () => icsFor(W);
  $('pwYes').onclick = async () => { const msg = `Count us in for ${new Date(W.t).toLocaleDateString(undefined, { weekday: 'long' })} at ${hh(W.t)}, ${W.place}.`; if (navigator.share) { try { await navigator.share({ text: msg }); return; } catch (er) { if (er && er.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(msg); toast('Reply copied. Paste it into the chat.'); } catch { location.href = `sms:&body=${encodeURIComponent(msg)}`; } };
  if ($('pwSave')) $('pwSave').onclick = () => { const p = packGet(); if (!p.walks.some(x => x.id === W.id)) p.walks.push(W); packSet(p); location.replace(location.pathname + location.search); };
}
// ---- photo of the month
let pomNew = null;
function openPom() {
  const d = activeDog(), mk = mKey(Date.now()), e = d.prog && d.prog.pom && d.prog.pom[mk]; pomNew = null;
  $('pomTitle').textContent = `${monthName(mk)}: ${themeOf(mk)}`; $('pomSub').textContent = `Your best photo of ${d.name} for this month's theme. Share it, and enter it in your pack's vote.`;
  $('pomCap').value = (e && e.cap) || ''; paintPom(e ? (e.img || e.th) : '');
  const past = Object.entries((d.prog && d.prog.pom) || {}).filter(([k]) => k !== mk).sort((a, b) => b[0].localeCompare(a[0]));
  $('pomPast').innerHTML = past.length ? `<h3 class="owh">${esc(d.name)}'s photos of the month</h3><div class="pompast">${past.map(([k, x]) => `<figure><img src="${esc(x.th)}" alt=""><figcaption>${esc(monthName(k))}${packGet().won[k] && packGet().won[k].startsWith(packGet().me) ? ' · Winner' : ''}</figcaption></figure>`).join('')}</div>` : '';
  openSheetById('pomSheet');
}
function paintPom(src) { $('pomPrev').innerHTML = src ? `<img src="${esc(src)}" alt="">` : `<span>${icon('photo')}<b>Choose a photo</b><small>Square works best</small></span>`; $('pomSave').disabled = !src; $('pomShare').disabled = !src; }
$('pomPrev').addEventListener('click', () => $('pomIn').click());
$('pomIn').addEventListener('change', async e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; try { const cv = await fileToCanvas(f, 1080); pomNew = cv.toDataURL('image/jpeg', .82); paintPom(pomNew); } catch { toast('Couldn\'t open that photo.'); } });
async function savePom() {
  const d = activeDog(), mk = mKey(Date.now()); d.prog = d.prog || { best: {}, seen: {} }; d.prog.pom = d.prog.pom || {}; const old = d.prog.pom[mk] || {};
  if (pomNew) { const im = await Store.saveImage(pomNew).catch(() => ({ img: pomNew })); old.img = im.img || pomNew; old.th = await squareThumb(pomNew, 240, .62); S.sessionImg['pom-' + mk] = pomNew; pomNew = null; }
  old.cap = $('pomCap').value.trim().slice(0, 60); old.t = Date.now(); d.prog.pom[mk] = old;
  const ks = Object.keys(d.prog.pom).sort(); while (ks.length > 12) delete d.prog.pom[ks.shift()];
  await Store.saveDog(d).catch(() => {}); return old;
}
$('pomSave').addEventListener('click', async () => { $('pomSave').disabled = true; try { await savePom(); renderHome(); openPack(); toast('Entered. Send your update so the pack can vote.', () => sendPack(false), 'Send'); } finally { $('pomSave').disabled = false; } });
$('pomShare').addEventListener('click', async () => { const e = await savePom(), d = activeDog(), mk = mKey(Date.now()); shareCardOf(pomCard(d, mk, S.sessionImg['pom-' + mk] || e.img || e.th, e.cap)); });
// ---- Home: one small pack card
function renderPackHome(d) {
  const box = $('hPack'); if (!box) return; if (!d) { box.hidden = true; return; }
  const p = packGet(), ms = Object.values(p.members), w = packWalksSoon()[0], mk = mKey(Date.now()), E = pomEntries(p, mk), mine = E.some(e => e.mine);
  if (!ms.length && !w && store.get('packHide', 0)) { box.hidden = true; return; }
  box.hidden = false;
  if (!ms.length) { box.innerHTML = `<div class="head"><h3>Start a pack</h3><button class="tlink" data-packhide>Hide</button></div><p class="small muted" style="margin:0 0 12px">Add the dogs ${esc(d.name)} walks with. See their week, plan walks together, and vote on photo of the month. This month's theme: ${esc(themeOf(mk))}.</p><div class="pkacts"><button type="button" class="btn dark" data-pksend="invite">Invite someone</button><button type="button" class="btn" data-pack>See the pack</button></div>`; return; }
  const wsK = ymd(weekStart(Date.now())), cur = [{ ws: wsK, dogs: S.dogs.map(x => ({ wm: walkMinsWeek(x).m })) }, ...ms].filter(s => s.ws === wsK), tot = cur.reduce((a, s) => a + s.dogs.reduce((b, x) => b + (x.wm || 0), 0), 0);
  const avs = [...S.dogs.map(x => ({ ...dogLite(x), ph: '' })), ...ms.flatMap(s => s.dogs)].slice(0, 6);
  box.innerHTML = `<button type="button" class="pkhome" data-pack><span class="pkavs">${avs.map(x => `<span class="pkav">${avHTML(x)}</span>`).join('')}</span><span class="pkt"><b>Your pack</b><small>${tot} min walked together this week</small>${w ? `<small class="pknext">Pack walk ${day0(w.t) === day0(Date.now()) ? 'today' : esc(new Date(w.t).toLocaleDateString(undefined, { weekday: 'long' }))} at ${esc(hh(w.t))}</small>` : `<small>Photo of the month: ${esc(themeOf(mk))}${mine ? ' · entered' : ''}</small>`}</span><em>›</em></button>`;
}
document.addEventListener('click', e => { if (e.target.closest('[data-packhide]')) { store.set('packHide', 1); renderHome(); } });
// ---- share cards: one layout for every moment worth showing off
// on its own an SVG has no page CSS, so the happy face is set here: no sleep z's, no frowns, tongue out
async function svgImg(svg) { const s = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/data-mood="[a-z]+"/, '').replace(/(<svg[^>]*>)/, '$1<style>.flat,.brw,.brg,.zz,.shut{opacity:0}</style>'); const u = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })); try { return await loadImg(u); } finally { setTimeout(() => URL.revokeObjectURL(u), 2000); } }
async function makeCard(o) {
  if (sharePic === 'art') o = { ...o, photo: null, svgs: o.svgs || [dressedSVG(o.d)] }; else if (sharePic && sharePic !== 'clear') o = { ...o, photo: sharePic };
  await voiceFont(); const W = 1080, H = 1350, d = o.d, c = mkCanvas(W, H), g = c.getContext('2d');
  if (o.photo) { await cvPhoto(g, d, o.photo, W, H, H * .78, o.noLine); cvShade(g, W, H, .36); }
  else { cvGround(g, W, H); const svgs = o.svgs && o.svgs.length ? o.svgs.slice(0, 6) : null, plain = svgs && svgs.length === 1 && !/wear|look|stash/.test(o.name || '') && !(d.prog && d.prog.wear && Object.values(d.prog.wear).some(Boolean));
    if (!svgs || plain) await cvHer(g, d, W, 130, 800); else { const n = svgs.length, size = n === 1 ? 620 : n === 2 ? 470 : n <= 4 ? 350 : 300, rowN = n <= 3 ? n : Math.ceil(n / 2), rows = Math.ceil(n / rowN); for (let i = 0; i < n; i++) { const im = await svgImg(svgs[i]), r = Math.floor(i / rowN), k = i % rowN, inRow = Math.min(rowN, n - r * rowN), x = (W - inRow * size) / 2 + k * size, y = 150 + (640 - rows * size * 1.02) / 2 + r * size * 1.02; g.save(); g.shadowColor = 'rgba(240,178,102,.55)'; g.shadowBlur = 34; g.drawImage(im, x, y, size, size * 290 / 240); g.restore(); } } cvShade(g, W, H, .46); }
  g.textAlign = 'left'; const foot = 84, Q = o.quote ? cvText(g, o.quote, 72, 0, W - 144, 46, 34, 3, 1.18, fV, 'rgba(255,255,255,.8)') : null, S2 = o.sub ? cvText(g, o.sub, 72, 0, W - 144, 32, 26, 2, 1.3, fU, 'rgba(255,255,255,.68)') : null, T = cvText(g, o.title, 72, 0, W - 144, 96, 48, 3, 1.02, fV);
  let y = H - foot - 92; if (Q) { y -= Q.h; Q.draw(y); y -= 30; } if (S2) { y -= S2.h; S2.draw(y); y -= 22; } y -= T.h; T.draw(y); g.font = TF(400, 32); g.fillStyle = '#ffd9a3'; g.fillText(o.kicker, 72, y - 34); wordmark(g, 72, H - foot); return blobOf(c);
}
const shareCardOf = o => openShareChooser({ name: slug(o.name), title: o.kicker, make: () => makeCard(o), def: o.photo || '' });
const dressedSVG = (d, mood) => buddySVG(d).replace('class="dog buddy"', `class="dog buddy" data-mood="${mood || 'happy'}"`);
function packWeekCard() {
  const p = packGet(), wsK = ymd(weekStart(Date.now())), d = activeDog();
  const all = [{ dogs: S.dogs.map(x => ({ ...dogLite(x), wm: walkMinsWeek(x).m })), ws: wsK }, ...Object.values(p.members)].filter(s => s.ws === wsK).flatMap(s => s.dogs);
  const tot = all.reduce((a, x) => a + (x.wm || 0), 0), best = [...all].sort((a, b) => (b.wm || 0) - (a.wm || 0))[0];
  return { d, name: 'pack-week', kicker: 'Our pack this week', svgs: all.map(x => buddySVG(liteDog(x))), title: `${tot} minutes of walks`, sub: andList(all.map(x => x.n)), quote: best && best.wm ? `${best.n} walked the most. The rest of us were pacing ourselves.` : 'Quiet week. We were saving ourselves.' };
}
function pwCard(w) { const x = w.dogs[0] || {}; return { d: liteDog(x), pal: Breeds.colourById[x.c || 'fawn'], name: 'pack-walk', kicker: 'Pack walk', svgs: w.dogs.map(y => buddySVG(liteDog(y))), title: `Walk with ${andList(w.dogs.map(y => y.n))}`, sub: `${new Date(w.t).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}, ${hh(w.t)} · ${w.place}`, quote: 'Bring snacks. And your dog. Mostly snacks.' }; }
function pomCard(d, mk, photo, cap) { return { d, name: `${d.name}-photo-of-the-month`, kicker: `Photo of the month · ${monthName(mk)}`, photo, title: `${d.name}: ${themeOf(mk)}`, quote: cap || pick(['I know. I know. You can stop staring now.', 'Talent like this can\'t be taught.', 'Vote for me. I\'ve been very good. Mostly.']) }; }
function lookCard(d) { const w = (d.prog && d.prog.wear) || {}, items = ['head', 'face', 'neck'].map(s => w[s] && wardById[w[s]] && wardById[w[s]][2].toLowerCase().replace('santa', 'Santa')).filter(Boolean); return { d, name: `${d.name}-new-look`, kicker: 'New look', svgs: [dressedSVG(d)], title: items.length ? `${d.name} in ${andList(items.map(x => x.replace(/^(?!a |an )/, 'a ').replace(/^a ([aeiou])/, 'an $1')))}` : `${d.name}, au naturel`, quote: pick(['I look incredible. Obviously.', 'Fashion is my love language. Also snacks.', 'Take the photo. Take it now. Before I eat this.']) }; }
function stashCard(d) { const F = (d.prog && d.prog.finds) || {}, got = FINDS.filter(f => F[f[1]]), rank = { l: 0, r: 1, u: 2, c: 3 }, best = got.sort((a, b) => rank[a[0]] - rank[b[0]])[0]; return { d, name: `${d.name}-stash`, kicker: 'Walk finds', svgs: [dressedSVG(d)], title: `${d.name}'s stash: ${Object.keys(F).length} of ${FINDS.length}`, sub: best ? `Best find so far: ${best[1].toLowerCase()} (${RAR[best[0]][0].toLowerCase()})` : 'Nothing yet. Give it a walk.', quote: best ? best[2] : 'I\'ll find something. I always find something.' }; }
$('celeSend').addEventListener('click', () => { const d = activeDog(); closeCheer(); shareCardOf({ d, name: `${d.name}-${B.celeKind || 'moment'}`, kicker: $('celeK').textContent, svgs: [dressedSVG(d)], title: $('celeT').textContent, quote: $('celeL').textContent.replace(/^“|”$/g, '') }); });
$('wdLook').addEventListener('click', () => shareCardOf(lookCard(activeDog())));
document.addEventListener('click', e => { if (e.target.closest('[data-stashcard]')) shareCardOf(stashCard(activeDog())); });


/* ---------- Home layout: hero, plan, meters, today, quick log, then one note at a time ---------- */
function composeHome() {
  // one note at a time on Today: running out of something, then setting up, then the season, then her year
  const al = $('hAlert'), urgent = al && !al.hidden && /\bstock\b/.test(al.className), order = [urgent ? 'hAlert' : '', 'hSetup', 'hWrapN', 'hAlert'].filter(Boolean); let shown = '';
  for (const id of order) { const el = $(id); if (el && !el.hidden && !shown) shown = id; } for (const id of ['hAlert', 'hSetup', 'hWrapN']) if ($(id)) $(id).classList.toggle('hiout', id !== shown); refresh();
}
function renderTeaser() {}

document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('#hTeaser'); if (t) showTab(t.dataset.to || 'care'); });

/* ---------- Pages: drill-down screens you can swipe back from, like iOS ---------- */
const PG = [];
function pushPage({ title, nodes = [], back, titleNode, acts = [], onPop }) {
  const el = document.createElement('section'); el.className = 'npage'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title || '');
  const prev = PG.length ? PG[PG.length - 1].title : (TAB_T[curView] || 'Back');
  el.innerHTML = `<header class="npbar"><button type="button" class="npback"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span></span></button><span class="npact"></span></header><div class="nptitle"></div><div class="npbody"></div>`;
  const ttl = title || (titleNode && titleNode.textContent) || ''; const bl = (back || prev).length + ttl.length > 28 ? 'Back' : (back || prev);
  el.querySelector('.npback span').textContent = bl; el.querySelector('.npback').setAttribute('aria-label', `Back to ${back || prev}`);
  const moved = [], move = (n, into) => { const ph = document.createComment('pg'); n.parentNode.insertBefore(ph, n); moved.push({ n, ph, hidden: n.hidden }); n.hidden = false; into.append(n); };
  if (titleNode) move(titleNode, el.querySelector('.nptitle')); else el.querySelector('.nptitle').textContent = title || '';
  for (const n of acts) move(n, el.querySelector('.npact'));
  for (const n of nodes) move(n, el.querySelector('.npbody'));
  document.body.append(el); document.body.classList.add('paged');
  const rec = { el, moved, onPop, title: title || (titleNode && titleNode.textContent) || '' }; PG.push(rec);
  el.querySelector('.npback').addEventListener('click', () => popPage());
  if (calmMotion()) el.classList.add('in'); else requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  // swipe from the left edge to go back
  let sx = null, dx = 0; el.addEventListener('touchstart', e => { const x = e.touches[0].clientX; if (x < 28) { sx = x; dx = 0; el.style.transition = 'none'; } }, { passive: true });
  el.addEventListener('touchmove', e => { if (sx == null) return; dx = Math.max(0, e.touches[0].clientX - sx); el.style.transform = `translateX(${dx}px)`; }, { passive: true });
  el.addEventListener('touchend', () => { if (sx == null) return; sx = null; el.style.transition = ''; el.style.transform = ''; if (dx > innerWidth * .3) popPage(); });
  haptic(4); return rec;
}
function popPage(instant) {
  const rec = PG.pop(); if (!rec) return; let gone = false;
  const done = () => { if (gone) return; gone = true; for (const m of rec.moved.reverse()) { m.ph.parentNode.insertBefore(m.n, m.ph); m.ph.remove(); m.n.hidden = m.hidden; if (m.n.dataset && m.n.dataset.tmp) m.n.remove(); } rec.el.remove(); if (!PG.length) document.body.classList.remove('paged'); };
  try { rec.onPop && rec.onPop(); } catch {}
  if (instant || calmMotion()) done(); else { rec.el.classList.remove('in'); rec.el.addEventListener('transitionend', done, { once: true }); setTimeout(done, 450); }
}
function popAll(instant) { while (PG.length) popPage(instant); }
// browse screens that used to slide up as sheets now push in as pages
function isPageSheet(id) { return ['bhSheet', 'pgSheet', 'alSheet', 'aidSheet', 'fsfSheet', 'enSheet'].includes(id); }
function sheetAsPage(id) {
  closeSheets(); const at = PG.findIndex(r => r.sheet === id); if (at >= 0) { while (PG.length - 1 > at) popPage(true); return; }
  const sh = $(id), h2 = sh.querySelector('.shead h2'), acts = [...sh.querySelectorAll('.shead button:not([data-close])')];
  const nodes = [...sh.children].filter(c => !c.classList.contains('grab') && !c.classList.contains('shead'));
  const rec = pushPage({ title: h2 ? h2.textContent : '', titleNode: h2, nodes, acts }); rec.sheet = id; rec.el.classList.add('pg-' + id);
}

document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-journal]')) { if (curView !== 'me') showTab('me'); openJournal(); } });

/* ---------- Health: a short summary, then browse by category ---------- */
function renderBrowse(d) {
  const box = $('cBrowse'); if (!box || !d) return; const c = careOf(d), P = pron(d);
  const next = sortedItems(c)[0], w = lastWeight(c), ct = c.contacts || {}, notes = (c.health || []).filter(x => Date.now() - x.t < 30 * DAY).length;
  let month = 0; try { month = (c.spend || []).filter(x => x.t >= new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime()).reduce((s, x) => s + (+x.amt || 0), 0); } catch {}
  const rows = [
    ['plan', 'vacc', 'Reminders', next ? `${next.it.label} due ${fmtDate(next.due, true)}` : 'Vaccines, flea, worming, medication'],
    ['needs', 'meal', 'Food and daily needs', c.food && c.food.name ? `${c.food.name}${c.food.gPerDay ? `, ${c.food.gPerDay} g a day` : ''}` : 'Food, exercise, grooming, life stage'],
    ['health', 'health', 'Health log and records', `${w ? `${w.kg} kg` : 'Weight, notes'}${notes ? ` · ${notes} note${notes > 1 ? 's' : ''} this month` : ''}`],
    ['contacts', 'phone', 'Vet and sharing', ct.vet && ct.vet.n ? `${ct.vet.n} · vet summary, sitter link` : 'Add your vet · vet summary, sitter link'],
    ['spend', 'money', 'Insurance and costs', month ? `${money(month, 0)} this month` : 'Vet bills, claims, spending']
  ];
  box.innerHTML = rows.map(([p, ic, t, s]) => `<button type="button" class="brow" data-pane="${p}"><i>${icon(ic)}</i><span><b>${esc(t)}</b><small>${esc(s)}</small></span><em>›</em></button>`).join('');
}
/* ---------- Feel: haptics, sounds and small pops ---------- */
// iOS Safari has no vibration API; toggling a hidden switch gives a light tick on iOS 18 and later
const hapEl = (() => { const l = document.createElement('label'); l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; l.append(i); document.body.append(l); return l; })();
function haptic(p) { try { if (navigator.vibrate) navigator.vibrate(p || 10); else hapEl.click(); } catch {} }
let AC = null;
const SFX = { pop: [[740, 0, .07, 1.35]], tick: [[660, 0, .05, 1.2], [990, .055, .09, 1.1]], chime: [[784, 0, .14, 1], [1047, .09, .16, 1], [1319, .18, .3, 1]], coin: [[988, 0, .06, 1], [1319, .06, .16, 1]] };
function sfx(kind) {
  if (!store.get('sfx', true)) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const t = AC.currentTime;
    for (const [f, dt, dur, bend] of SFX[kind] || []) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t + dt); o.frequency.exponentialRampToValueAtTime(f * bend, t + dt + dur); g.gain.setValueAtTime(.0001, t + dt); g.gain.exponentialRampToValueAtTime(.07, t + dt + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dt + dur); o.connect(g).connect(AC.destination); o.start(t + dt); o.stop(t + dt + dur + .03); } } catch {}
}
const popEl = el => { if (!el) return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 520); };
document.addEventListener('click', e => {
  const q = e.target.closest('.qlog button,[data-done],.agtick,[data-ag^="tick"],[data-vote],.wi,[data-wi]'); if (q) { haptic(8); popEl(q.querySelector('i') || q); }
}, true);
$('sfxOn').checked = store.get('sfx', true); $('sfxOn').addEventListener('change', () => { store.set('sfx', $('sfxOn').checked); if ($('sfxOn').checked) sfx('tick'); });


/* ---------- Why it matters: a sourced fact after each thing you log, plus food checks ---------- */
const FSRC = {
  tiira: ['Tiira & Lohi 2015, PLOS ONE', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4631323/'],
  lofgren: ['Lofgren et al. 2014, Applied Animal Behaviour Science', 'https://pure.sruc.ac.uk/en/publications/management-and-personality-in-labrador-retriever-dogs/'],
  hakanen: ['Hakanen et al. 2020, Scientific Reports', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7426946/'],
  puurunen: ['Puurunen et al. 2020, Scientific Reports', 'https://doi.org/10.1038/s41598-020-60546-w'],
  westgarth: ['Westgarth et al. 2015, BMC Veterinary Research', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4435921/'],
  warren: ['Warren et al. 2011, British Journal of Nutrition', 'https://www.cambridge.org/core/product/54F91A02B10FB87B5B15E33BE90E5F66/core-reader'],
  dogstrust: ['Dogs Trust', 'https://www.dogstrust.org.uk/dog-advice/training/unwanted-behaviours/escaping-and-running-away'],
  akcrun: ['American Kennel Club', 'https://www.akc.org/expert-advice/training/why-do-dogs-run-away/'],
  jensen: ['Jensen et al. 2026, Royal Society Open Science', 'https://liu.se/en/news-item/lek-ger-starkare-relation-med-hunden'],
  rooney: ['Rooney & Bradshaw 2003, Journal of Applied Animal Welfare Science', 'https://pubmed.ncbi.nlm.nih.gov/12909524/'],
  bray: ['Bray et al. 2022, GeroScience (Dog Aging Project)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9213604/'],
  cornell: ['Cornell Riney Canine Health Center', 'https://www.vet.cornell.edu/departments-centers-and-institutes/riney-canine-health-center/canine-health-topics/gastric-dilatation-volvulus-gdv-or-bloat'],
  puzzle: ['German & Kashani, puzzle feeder study', 'https://www.vin.com/doc/?id=5328507'],
  kennel: ['Study of military working dogs (thesis)', 'https://core.ac.uk/download/33134237.pdf'],
  aaha: ['AAHA 2021 Nutrition Guidelines', 'https://www.aaha.org/globalassets/02-guidelines/2021-nutrition-and-weight-management/resourcepdfs/nutritiongl_box1.pdf'],
  bermingham: ['Bermingham et al. 2014, PLOS ONE', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4196927/'],
  taste: ['American Kennel Club', 'https://www.akc.org/expert-advice/nutrition/accounting-taste-probing-mysteries-dogs-find-delicious/'],
  eulabel: ['EU Regulation 767/2009 (WikiVet)', 'https://en.wikivet.net/EU_Pet_Food_Labels'],
  moist: ['WikiVet: legal definitions of pet food', 'https://en.wikivet.net/Legal_Definitions_of_Pet_Food'],
  aspca: ['ASPCA Animal Poison Control', 'https://www.aspca.org/pet-care/aspca-poison-control/people-foods-avoid-feeding-your-pets'],
  aspcasafe: ['ASPCA Animal Poison Control', 'https://www.aspcapro.org/sites/default/files/apcc-food-magnet.pdf'],
  avma: ['American Veterinary Medical Association', 'https://www.avma.org/public/PetCare/Pages/foods-to-avoid.aspx'],
  humane: ['Humane World for Animals', 'https://www.humaneworld.org/resources/foods-can-be-poisonous-pets'],
  agria: ['Agria Vet Guide', 'https://agriavetguide.kb.kundo.se/guide/fluid-requirements-dog-and-cat'],
  purinah: ['Purina', 'https://www.purina.com/articles/dog/puppy/health/puppy-dehydration'],
  castro: ['Vieira de Castro et al. 2020, PLOS ONE', 'https://doi.org/10.1371/journal.pone.0225023'],
  stavisky: ['Stavisky et al. 2011, Preventive Veterinary Medicine', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7132454/'],
  rvc: ['Royal Veterinary College VetCompass, 2025', 'https://www.rvc.ac.uk/vetcompass/news/new-rvc-study-gets-to-the-bottom-of-what-causes-doggy-diarrhoea'],
  courcier: ['Courcier et al. 2010, University of Glasgow', 'https://gla.ac.uk/news/archiveofnews/2010/july/headline_164795_en.html'],
  switch: ['Royal Canin feeding guide', 'https://www.royalcanin.com/ca/dogs/health-and-wellbeing/a-guide-to-changing-your-dogs-food'],
  msu: ['Mississippi State University College of Veterinary Medicine', 'https://extension.msstate.edu/node/17336'],
  aahatreat: ['AAHA 2021 Nutrition Guidelines', 'https://www.aaha.org/resources/2021-aaha-nutrition-and-weight-management-guidelines/weight-reduction-in-the-obese-pet/']
};
const kgOf = d => { const w = careOf(d).weights.slice().sort((a, b) => b.t - a.t)[0]; return w ? w.kg : null; };
// [kind, text (string or function of the dog), source]
const WHY = [
  ['walk', d => `In a Finnish study of 3,264 dogs, the ones with separation anxiety (the chewing, howling and pacing when left alone) and noise fears had less daily exercise. ${d.name}'s walks count.`, 'tiira'],
  ['walk', 'Labradors that got less daily exercise were rated more excitable and more fearful than Labradors that got more, in a survey of nearly 2,000 dogs.', 'lofgren'],
  ['walk', 'Across 9,600 dogs, the ones that did the most activities with their owners, walks included, were the least fearful of fireworks, thunder and new situations.', 'hakanen'],
  ['walk', 'Inactivity was one of the factors linked with fear of strangers and other dogs, in a study of about 6,000 pet dogs.', 'puurunen'],
  ['walk', 'Dogs that walked more steps each day had leaner bodies, in a pedometer study of pet dogs. The walk is the cheapest weight plan there is.', 'warren'],
  ['walk', 'Bored, under-exercised dogs go looking for fun elsewhere. Dogs Trust lists meeting exercise needs as one of the ways to stop a dog escaping.', 'dogstrust'],
  ['walk', 'For dogs that bolt, vets suggest walks, scent work and food puzzles to keep boredom at bay, alongside a secure harness.', 'akcrun'],
  ['walk', 'In one UK study, dogs in multi-dog homes were much less likely to get a daily walk. Every dog needs their own outing, even if they share a garden.', 'westgarth'],
  ['walk', d => /bloat|dane|bernard|weimaraner|setter|doberman|gsd|rottweiler|standard|newfoundland|akita|greyhound|lurcher|boxer|gsp|vizsla/.test((d.breeds || []).join(' ')) ? `Deep-chested breeds like ${d.name}'s are prone to bloat. Cornell advises against exercising soon after eating, so leave a gap between dinner and the zoomies.` : 'Big meals followed by hard exercise raise the risk of bloat in deep-chested dogs, so vets suggest a gap between eating and running.', 'cornell'],
  ['play', 'Owners who added a little extra play every day for four weeks felt closer to their dogs, and the dogs started more interactions. Extra training didn\'t have the same effect.', 'jensen'],
  ['play', 'How dogs play reflects their relationship with you. Games with lots of body contact may be linked with how attached a dog is.', 'rooney'],
  ['play', 'Dogs that did more activities with their owners were the least fearful of new things, in a study of 9,600 Finnish dogs. Play counts as an activity.', 'hakanen'],
  ['meal', d => { const kg = kgOf(d); if (!kg) return 'Resting energy for a dog is 70 × weight in kg to the power of 0.75. Most pet dogs need 1.2 to 1.8 times that each day, depending on life stage and activity.'; const r = Math.round(70 * Math.pow(kg, .75)); return `At ${kg} kg, ${d.name} burns about ${r} kcal a day just resting (70 × kg^0.75). Most pet dogs need 1.2 to 1.8 times that: roughly ${Math.round(r * 1.2)}–${Math.round(r * 1.8)} kcal.`; }, 'aaha'],
  ['meal', 'Two dogs of the same weight can need very different amounts of food: one review found energy needs varied by about 40% either way. The scale and her waistline are the real judges.', 'bermingham'],
  ['meal', 'In the Dog Aging Project, dogs fed once a day had lower odds of several health problems than dogs fed more often. It\'s an association, not proof, so talk to your vet before changing anything.', 'bray'],
  ['meal', d => /dane|bernard|weimaraner|setter|doberman|gsd|rottweiler|standard|newfoundland|akita|boxer|gsp|vizsla/.test((d.breeds || []).join(' ')) ? `For deep-chested breeds like ${d.name}'s, one big meal a day and eating fast are both listed as bloat risks. Two smaller meals are the safer pattern.` : 'Eating too fast is a risk factor for bloat in large, deep-chested dogs. A slow feeder or puzzle helps the speed-eaters.', 'cornell'],
  ['meal', 'One puzzle feeder made dogs take almost 20 times longer to finish their food. Slower eating may help stop overeating.', 'puzzle'],
  ['meal', 'In a study of military working dogs in kennels, a predictable routine was one of the factors that mattered most for welfare. Meals at the same times help.', 'kennel'],
  ['meal', 'In a UK study, dogs whose diet had recently changed had 3.5 times the odds of diarrhoea. Variety feels kind; a steady main food is kinder to the gut.', 'stavisky'],
  ['meal', 'About 1 in 12 UK dogs needs the vet for sudden diarrhoea each year. Scavenging and sudden changes of food are among the most common causes.', 'rvc'],
  ['meal', 'Changing food? Do it over about a week: a little new food mixed in, half and half by day 4, three quarters by day 6, all new by day 7 or 8.', 'switch'],
  ['meal', 'Swapping between foods, even good ones, keeps the gut adjusting and makes it hard to tell which food caused an upset tummy. One main food makes problems easier to spot.', 'stavisky'],
  ['meal', 'Dogs fed home-cooked diets had 4 times the odds of diarrhoea in the same UK study. Home cooking needs a vet nutritionist\'s recipe to be complete.', 'stavisky'],
  ['meal', 'Dogs given scraps from the table every month were more likely to be obese, in a University of Glasgow study.', 'courcier'],
  ['meal', 'Leftovers are usually fattier and saltier than dog food. Vets see pancreatitis in dogs fed high-fat human food, and the extra calories add up fast.', 'msu'],
  ['meal', 'Dogs have about 1,700 taste buds; you have about 9,000. They make up for it with their nose.', 'taste'],
  ['meal', 'Dogs have taste buds at the tip of the tongue just for water, so to them water probably isn\'t tasteless.', 'taste'],
  ['meal', 'In the EU, a food labelled "complete" must meet all of a dog\'s needs on its own. "Complementary" (most treats and toppers) needs feeding alongside a complete food.', 'eulabel'],
  ['meal', 'Dry food is 14% water or less, so kibble-fed dogs need to drink more than dogs on wet food.', 'moist'],
  ['treat', 'Treats should be no more than about 10% of a day\'s calories, or they start to unbalance a complete diet.', 'aahatreat'],
  ['treat', 'Reward-based training is linked with less stress and better welfare than training with punishment. Treats are a training tool, not just a snack.', 'castro'],
  ['treat', 'Carrots, apples, blueberries, bananas, strawberries, broccoli and cauliflower are all fine to share in small, plain, cut-up pieces.', 'aspcasafe'],
  ['treat', 'Dogs don\'t make much lactase, the enzyme that digests milk, so dairy can cause diarrhoea. Cheese is fine as a small treat for most.', 'aspca'],
  ['treat', 'Fatty and fried scraps can cause vomiting, diarrhoea and even pancreatitis. Plain is best.', 'avma'],
  ['treat', 'Scraps from the table every month were linked with obesity in a Glasgow study. If you share, take it out of her dinner.', 'courcier'],
  ['treat', 'Some peanut butters contain xylitol, a sweetener that\'s dangerous to dogs. Check the label before you share.', 'aspcasafe'],
  ['water', d => { const kg = kgOf(d); return kg ? `A healthy dog drinks roughly 50–70 ml per kg a day. For ${d.name} at ${kg} kg, that's about ${Math.round(kg * 50 / 50) * 50}–${Math.round(kg * 70 / 50) * 50} ml, more on hot days and dry food.` : 'A healthy dog drinks roughly 50–70 ml per kg of body weight a day, more on hot days and dry food.'; }, 'agria'],
  ['water', 'Dogs on wet food usually drink less than dogs on kibble, because their food is already mostly water.', 'purinah'],
  ['water', 'If a dog stops drinking for more than a day, call the vet, sooner for very young or old dogs.', 'agria'],
  ['water', 'Dogs taste water: they have taste buds for it at the tip of the tongue, the bit that curls to scoop it up.', 'taste']
];
// foods people log: what's fine in moderation, and what isn't
const FOOD_OK = [
  [/\bcarrot/i, 'Carrots are on the ASPCA\'s safe-to-share list: crunchy, low in calories, best cut into pieces.', 'aspcasafe'],
  [/\bapple/i, 'Apple is fine in small pieces. Take out the core and seeds first.', 'humane'],
  [/\bbanana/i, 'Banana is on the ASPCA\'s safe list. It\'s sugary, so a few slices, not the whole thing.', 'aspcasafe'],
  [/blueberr/i, 'Blueberries are a safe, bite-sized treat, and small enough to use for training.', 'aspcasafe'],
  [/strawberr/i, 'Strawberries are on the ASPCA\'s safe list: plain, cut up, in moderation.', 'aspcasafe'],
  [/broccoli|cauliflower/i, 'Broccoli and cauliflower are safe in small, plain pieces. Too much can cause wind.', 'aspcasafe'],
  [/\bcheese/i, 'Cheese is fine as a small treat. Dogs make little lactase, so too much dairy can upset their stomach.', 'aspca'],
  [/popcorn/i, 'Plain popcorn is fine. Skip the salt and butter.', 'aspcasafe'],
  [/peanut ?butter/i, 'Peanut butter is a favourite, but check the label for xylitol, a sweetener that\'s dangerous to dogs.', 'aspcasafe'],
  [/leftover|scraps?\b|table food|our dinner|roast|sunday dinner|takeaway/i, 'Leftovers count: dogs given table scraps every month were more likely to be obese, and fatty human food is linked with pancreatitis. Small, plain and taken out of her dinner.', 'courcier'],
  [/\b(milk|yogh?urt|ice ?cream)/i, 'Dairy can cause diarrhoea: dogs don\'t make much lactase, the enzyme that digests milk.', 'aspca'],
  [/\b(ham|bacon|sausage|crisps?|chips?|salami|pizza|chips|fries|takeaway|gravy)/i, 'Fatty and salty foods can cause vomiting, diarrhoea and even pancreatitis. Small amounts, rarely, or not at all.', 'avma'],
  [/\b(kibble|dry food|biscuit)/i, 'Dry food is 14% water or less, so make sure the water bowl is full.', 'moist'],
  [/\b(wet food|pouch|tin|can|pate|pâté)/i, 'Wet food is mostly water, so dogs on it often drink less. That\'s normal.', 'purinah']
];
const FOOD_BAD = [
  [/chocolate|cocoa|brownie/i, 'Chocolate', 'Chocolate contains theobromine and caffeine, which are toxic to dogs. The darker it is, the more dangerous: baking chocolate and cocoa powder are worst, white chocolate the least.', 'aspca'],
  [/\b(grapes?|raisins?|sultanas?|currants?|mince ?pie|christmas pudding|christmas cake|fruit ?cake|hot cross)/i, 'Grapes or raisins', 'Grapes, raisins, sultanas and currants can cause kidney failure in dogs, and the amount that\'s dangerous varies from dog to dog. Christmas pudding, mince pies and fruit cake contain them.', 'aspca'],
  [/xylitol|sugar[- ]?free|chewing gum|\bgum\b/i, 'Xylitol', 'Xylitol, a sweetener in sugar-free gum, sweets and some peanut butters, is dangerous to dogs even in small amounts.', 'avma'],
  [/\b(onions?|garlic|chives?|leeks?|shallots?|stuffing)/i, 'Onion or garlic', 'Onions, garlic and chives can damage red blood cells. Larger amounts are the worry, including in stuffing and gravies.', 'aspca'],
  [/macadamia/i, 'Macadamia nuts', 'Macadamia nuts can cause weakness, vomiting, tremors and overheating in dogs, usually within 12 hours.', 'aspca'],
  [/\b(alcohol|beer|wine|cider|vodka|gin|whisk(e)?y|prosecco|baileys)/i, 'Alcohol', 'Alcohol can cause vomiting, poor coordination and worse in dogs, even in small amounts.', 'aspca'],
  [/\b(coffee|espresso|caffeine|tea\b|energy drink)/i, 'Caffeine', 'Coffee, tea and energy drinks contain caffeine, which is toxic to dogs in the same way as chocolate.', 'aspca'],
  [/\b(raw dough|bread dough|yeast dough|pizza dough)/i, 'Raw dough', 'Raw yeast dough can expand in the stomach and produce alcohol as it ferments.', 'aspca'],
  [/avocado/i, 'Avocado', 'The AVMA lists avocado among foods to keep away from pets.', 'avma'],
  [/\b(cherry|peach|plum|apricot) (pit|stone)s?|\bpits?\b|\bstones?\b/i, 'Fruit stones', 'Cherry, peach and apricot stones are on the list of things to keep away from dogs.', 'humane'],
  [/mou?ldy|compost/i, 'Mouldy food', 'Mouldy food is on the list of things that can poison pets.', 'humane']
];
let factLast = 0;
function nextWhy(kind, d) {
  const pool = WHY.map((f, i) => [f, i]).filter(([f]) => f[0] === kind); if (!pool.length) return null;
  const seen = store.get('whySeen', {}), s = new Set(seen[kind] || []); let left = pool.filter(([, i]) => !s.has(i)); if (!left.length) { left = pool; s.clear(); }
  const [f, i] = left[Math.floor(Math.random() * left.length)]; s.add(i); seen[kind] = [...s]; store.set('whySeen', seen);
  return { text: typeof f[1] === 'function' ? f[1](d) : f[1], src: f[2] };
}
function showFact(label, text, src, delay) {
  setTimeout(() => {
    const el = $('factCard'), S2 = FSRC[src] || ['', ''];
    el.innerHTML = `<span class="fck">${esc(label)}</span><p>${esc(text)}</p>${S2[1] ? `<a href="${esc(S2[1])}" target="_blank" rel="noopener">${esc(S2[0])}</a>` : ''}<button type="button" class="fcx" aria-label="Close">×</button>`;
    el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    clearTimeout(el._t); el._t = setTimeout(() => { el.classList.remove('in'); setTimeout(() => { el.hidden = true; }, 350); }, 11000);
  }, delay || 1600);
}
$('factCard').addEventListener('click', e => { if (e.target.closest('.fcx')) { const el = $('factCard'); clearTimeout(el._t); el.classList.remove('in'); setTimeout(() => { el.hidden = true; }, 300); } });
// after any log: a food warning beats everything, then a food-specific fact, then a "why it matters"
function afterLog(d, x) {
  if (!d || !x) return;
  const txt = `${x.what || ''} ${x.note || ''}`;
  if (x.k === 'meal' && txt.trim()) { const bad = FOOD_BAD.find(([re]) => re.test(txt)); if (bad) { setTimeout(() => foodAlert(d, bad), 500); return; }
    const ok = FOOD_OK.find(([re]) => re.test(txt)); if (ok) { showFact('Food fact', ok[1], ok[2] || 'aspcasafe'); factLast = Date.now(); return; } }
  if (store.get('factDay', 0) === day0(Date.now()) || !$('walkDone').hidden) return;
  const kind = x.k === 'meal' && /treat|chew/i.test(x.what || '') ? 'treat' : x.k, f = nextWhy(kind, d); if (!f) return;
  factLast = Date.now(); store.set('factDay', day0(Date.now())); showFact(kind === 'meal' || kind === 'treat' ? 'Food fact' : 'Why it matters', f.text, f.src);
}
function foodAlert(d, [, name, why, src]) {
  const c = careOf(d), vet = c.contacts && (c.contacts.emerg || c.contacts.vet), tel = vet && (vet.p || '').replace(/[^\d+]/g, '');
  $('faTitle').textContent = `${name}: not safe for dogs`;
  $('faBody').innerHTML = `<p>${esc(why)}</p><p><b>If ${esc(d.name)} has eaten some,</b> note roughly how much and when, and call your vet or out-of-hours vet now, even if ${pron(d).subj} seems fine. Don't try to make ${pron(d).obj} sick unless a vet tells you to.</p><p class="small muted">Source: <a href="${esc(FSRC[src][1])}" target="_blank" rel="noopener">${esc(FSRC[src][0])}</a></p>`;
  $('faCall').hidden = !tel; if (tel) { $('faCall').href = `tel:${tel}`; $('faCall').textContent = `Call ${vet.n || 'the vet'}`; }
  openSheetById('faSheet'); try { haptic([20, 60, 20]); } catch {}
}
// the reference: can dogs eat...?
function openFoodSafe(q) {
  $('fsQ').value = q || ''; paintFoodSafe(); openSheetById('fsfSheet');
}
const SAFE_LIST = [['Carrots', 'crunchy, low calorie'], ['Apples', 'core and seeds out'], ['Blueberries', 'good training size'], ['Bananas', 'a few slices; sugary'], ['Strawberries', 'cut up'], ['Broccoli', 'small amounts'], ['Cauliflower', 'small amounts'], ['Cheese', 'small bits; dairy can upset some'], ['Plain popcorn', 'no salt or butter'], ['Peanut butter', 'only xylitol-free']];
const BAD_LIST = [['Chocolate', 'theobromine and caffeine; darker is worse', 'aspca'], ['Grapes, raisins, sultanas', 'can cause kidney failure', 'aspca'], ['Xylitol', 'sugar-free gum and sweets, some peanut butters', 'avma'], ['Onions, garlic, chives', 'damage red blood cells', 'aspca'], ['Macadamia nuts', 'weakness, tremors, overheating', 'aspca'], ['Alcohol', 'vomiting, poor coordination', 'aspca'], ['Coffee, tea, energy drinks', 'caffeine', 'aspca'], ['Raw yeast dough', 'expands and ferments', 'aspca'], ['Avocado', 'on the AVMA\'s list', 'avma'], ['Fatty and fried food', 'vomiting, pancreatitis', 'avma'], ['Salty snacks', 'crisps, pretzels, salted popcorn', 'aspca'], ['Fruit stones and pits', 'cherry, peach, apricot', 'humane'], ['Mouldy food', 'can contain toxins', 'humane']];
function paintFoodSafe() {
  const q = ($('fsQ').value || '').trim().toLowerCase(), m = s => !q || s.toLowerCase().includes(q);
  const bad = BAD_LIST.filter(([n, w]) => m(n + ' ' + w)), ok = SAFE_LIST.filter(([n, w]) => m(n + ' ' + w));
  $('fsList').innerHTML = (bad.length ? `<h3 class="owh">Keep away</h3><ul class="fsl bad">${bad.map(([n, w, s]) => `<li><b>${esc(n)}</b><span>${esc(w)}</span><a href="${esc(FSRC[s][1])}" target="_blank" rel="noopener" aria-label="Source">${esc(FSRC[s][0].split(' ')[0])}</a></li>`).join('')}</ul>` : '') +
    (ok.length ? `<h3 class="owh">Fine in small, plain pieces</h3><ul class="fsl ok">${ok.map(([n, w]) => `<li><b>${esc(n)}</b><span>${esc(w)}</span></li>`).join('')}</ul><p class="small muted">Safe-to-share list from the <a href="${FSRC.aspcasafe[1]}" target="_blank" rel="noopener">ASPCA</a>. Treats should stay under about 10% of her daily calories.</p>` : '') +
    (!bad.length && !ok.length ? `<p class="muted">Not on either list. If you're unsure, leave it out and ask your vet.</p>` : '');
}
$('fsQ').addEventListener('input', paintFoodSafe);
document.addEventListener('click', e => { if (e.target.closest('[data-foodsafe]')) openFoodSafe(); });


/* ---------- Energy: calories eaten against her daily target, Apple Health style, without a fake "burned" number ---------- */
// Target: AAHA's resting energy (70 × kg^0.75) times a life-stage factor. Intake: meals from the calories on her food bag,
// treats when you add them. Over a few weeks her weight trend shows what she really needs, and the target learns from it.
const ENERGY_SRC = {
  aaha: ['AAHA 2021 Nutrition and Weight Management Guidelines', 'https://www.aaha.org/globalassets/02-guidelines/2021-nutrition-and-weight-management/resourcepdfs/nutritiongl_box1.pdf'],
  vary: ['Bermingham et al. 2014, PLOS ONE', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4196927/'],
  accel: ['University of Minnesota accelerometer study', 'https://experts.umn.edu/en/publications/accelerometer-validity-and-placement-for-detection-of-changes-in-/'],
  treats: ['AAHA 2021 Nutrition Guidelines', 'https://www.aaha.org/resources/2021-aaha-nutrition-and-weight-management-guidelines/weight-reduction-in-the-obese-pet/']
};
const isTreat = x => x.what === 'Treat' || x.what === 'Chew';
function mealKcal(d, x) {
  if (x.ate === 'none') return { k: 0, est: false }; if (x.ate === 'some') { const m = mealKcal(d, { ...x, ate: '' }); return m && { k: Math.round(m.k / 2), est: true }; }
  if (x.kcal > 0) return { k: x.kcal, est: false };
  const f = careOf(d).food; if (!f || !(f.kcal100 > 0) || isTreat(x) || x.what === 'Something else') return null;
  const perDay = needsOf(d).stage === 'puppy' ? 3 : 2, g = x.g > 0 ? x.g : f.gPerDay > 0 ? f.gPerDay / perDay : null; if (!g) return null;
  return { k: Math.round(g * f.kcal100 / 100), est: !(x.g > 0) };
}
function energyDay(d, t0) {
  const xs = careOf(d).log.filter(x => x.k === 'meal' && x.t >= t0 && x.t < t0 + DAY); let kcal = 0, treat = 0, unknown = 0, est = false;
  for (const x of xs) { const m = mealKcal(d, x); if (!m) { unknown++; continue; } kcal += m.k; if (isTreat(x)) treat += m.k; if (m.est) est = true; }
  return { kcal, treat, unknown, est, n: xs.length };
}
// what her weight says she actually needs, once there's enough to go on
function learnedNeed(d) {
  const c = careOf(d), now = Date.now(), from = day0(now) - 28 * DAY, ws = c.weights.filter(w => w.t >= from).sort((a, b) => a.t - b.t);
  if (ws.length < 2 || ws[ws.length - 1].t - ws[0].t < 14 * DAY) return null;
  const days = []; for (let t = from; t < day0(now); t += DAY) { const e = energyDay(d, t); if (e.n && !e.unknown) days.push(e.kcal); }
  if (days.length < 16) return null;
  const avg = Math.round(days.reduce((a, b) => a + b, 0) / days.length / 10) * 10, ch = (ws[ws.length - 1].kg - ws[0].kg) / ws[0].kg;
  return { avg, ch, state: Math.abs(ch) <= .015 ? 'steady' : ch > 0 ? 'gain' : 'loss', days: days.length };
}
function energyTarget(d) {
  const n = needsOf(d), kr = kcalRange(d, n); if (!kr) return null;
  const c = careOf(d), b = (c.bcs || []).slice().sort((x, y) => y.t - x.t)[0], L = learnedNeed(d);
  if (L && L.state === 'steady' && (!b || b.s === 2)) return { lo: L.avg - 30, hi: L.avg + 30, mid: L.avg, how: 'learned', L, kr };
  if (b && b.s >= 3 && n.stage !== 'puppy') { const plan = c.food && c.food.kcal100 ? feedingPlan(d, c.food.kcal100) : null; if (plan && plan.loseK) return { lo: plan.loseK - 20, hi: plan.loseK + 20, mid: plan.loseK, how: 'lose', kr, plan }; }
  return { lo: kr[0], hi: kr[1], mid: Math.round((kr[0] + kr[1]) / 2), how: 'formula', kr, L };
}
// a food switch, day by day: 25% new for three days, half and half, then three quarters, then all new
function foodSwitch(d) { const f = careOf(d).food; if (!f || !f.switched) return null; const day = Math.floor((day0(Date.now()) - day0(f.switched)) / DAY) + 1; if (day > 8) return null; const pct = day <= 3 ? 25 : day <= 5 ? 50 : day <= 7 ? 75 : 100; return { day, pct, from: f.prev, to: f.name }; }
function renderFuel(d) {
  const box = $('hFuel'); if (!box) return; if (!d) { box.hidden = true; return; }
  const f = careOf(d).food, T = energyTarget(d), e = energyDay(d, day0(Date.now()));
  box.hidden = false;
  if (!f || !(f.kcal100 > 0)) { box.innerHTML = `<button type="button" class="fuelset" data-fuelsetup><b>Track ${esc(d.name)}'s calories</b><span>Add the calories per 100 g from ${pron(d).pos} food bag, or scan it, and I'll count every meal against ${pron(d).pos} daily target.</span><em>Set up</em></button>`; return; }
  if (!T) { box.innerHTML = `<button type="button" class="fuelset" data-fuelweigh><b>Weigh ${esc(d.name)} to get a calorie target</b><span>The target comes from ${pron(d).pos} weight.</span><em>Add weight</em></button>`; return; }
  const max = Math.max(T.hi * 1.25, e.kcal), pct = v => Math.min(100, v / max * 100), tr = e.kcal ? Math.round(e.treat / e.kcal * 100) : 0;
  box.innerHTML = `<button type="button" class="fuel" data-fuel aria-label="Food energy today: ${e.kcal} kilocalories of ${T.lo} to ${T.hi}">
    <span class="fuelh"><span>Food energy</span><small>${T.how === 'learned' ? 'learned target' : T.how === 'lose' ? 'weight-loss target' : 'target'} ${T.lo}–${T.hi} kcal</small></span>
    <span class="fuelv"><b>${e.kcal}</b><i>kcal today${e.est ? ' (some estimated)' : ''}${e.unknown ? ` · ${e.unknown} without calories` : ''}</i></span>
    <span class="fuelbar"><span class="band" style="left:${pct(T.lo)}%;width:${pct(T.hi) - pct(T.lo)}%"></span><span class="fill" style="width:${pct(e.kcal)}%"></span>${e.treat ? `<span class="tr" style="left:${pct(e.kcal - e.treat)}%;width:${pct(e.treat)}%"></span>` : ''}</span>
    ${e.treat ? `<small class="fueln${tr > 10 ? ' warn' : ''}">Treats ${tr}% of today${tr > 10 ? ' · aim for 10% or less' : ''}</small>` : ''}</button>`;
}
function openEnergy() {
  const d = activeDog(), c = careOf(d), f = c.food || {}, T = energyTarget(d), n = needsOf(d), w = lastWeight(c), P = pron(d);
  const days = Array.from({ length: 7 }, (_, i) => { const t = day0(Date.now()) - (6 - i) * DAY; return { t, ...energyDay(d, t) }; });
  const max = Math.max(...days.map(x => x.kcal), T ? T.hi * 1.2 : 100), y = v => 100 - v / max * 100;
  const wk = days.filter(x => x.n), wkK = wk.reduce((a, x) => a + x.kcal, 0), wkT = wk.reduce((a, x) => a + x.treat, 0), wkTr = wkK ? Math.round(wkT / wkK * 100) : 0;
  const factor = n.stage === 'puppy' ? '2–3 (growing)' : n.stage === 'senior' ? '1.2–1.4 (senior)' : '1.4–1.6 (adult, typical for a neutered pet)';
  const L = T && T.L || learnedNeed(d), S = k => `<a href="${ENERGY_SRC[k][1]}" target="_blank" rel="noopener">${ENERGY_SRC[k][0]}</a>`;
  $('enBody').innerHTML = `
    ${T ? `<div class="enchart"><div class="enplot"><div class="enband" style="top:${y(T.hi)}%;height:${y(T.lo) - y(T.hi)}%"></div></div>${days.map(x => `<div class="encol${day0(Date.now()) === x.t ? ' today' : ''}"><i style="height:${100 - y(x.kcal)}%"><em style="height:${x.kcal ? x.treat / x.kcal * 100 : 0}%"></em></i><b>${x.kcal || ''}</b><span>${new Date(x.t).toLocaleDateString([], { weekday: 'narrow' })}</span></div>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 16px">The shaded band is ${esc(d.name)}'s target. The darker top of each bar is treats.</p>` : ''}
    <div class="enrows">
      <div><b>${T ? `${T.lo}–${T.hi} kcal` : '—'}</b><span>daily target</span></div>
      <div><b>${wk.length ? Math.round(wkK / wk.length) : '—'}</b><span>average a day, last 7 days</span></div>
      <div><b class="${wkTr > 10 ? 'warn' : ''}">${wk.length ? wkTr + '%' : '—'}</b><span>from treats (aim ≤10%)</span></div>
    </div>
    <h3 class="owh">How the target works</h3>
    ${w ? `<p>Resting energy is 70 × weight in kg to the power of 0.75. At ${w.kg} kg that's about ${Math.round(70 * Math.pow(w.kg, .75))} kcal a day. Then a life-stage factor: ${factor}. ${S('aaha')}</p>` : `<p>Add ${P.pos} weight and I'll work it out.</p>`}
    ${T && T.how === 'lose' ? `<p>Because ${P.pos} last body-shape check was above ideal, the target is set for gentle weight loss: ${T.mid} kcal, based on ${P.pos} ideal weight of about ${T.plan.ideal} kg.</p>` : ''}
    <p>The formula is a starting point. Dogs of the same weight can need very different amounts, about 40% either way. ${S('vary')}</p>
    <h3 class="owh">Learning what ${esc(d.name)} really needs</h3>
    <p>${L ? (L.state === 'steady' ? `Over the last ${L.days} logged days ${P.subj} averaged ${L.avg} kcal and ${P.pos} weight held steady. ${T && T.how === 'learned' ? `That's now ${P.pos} target.` : 'Once a body-shape check says ideal, that becomes the target.'}` : L.state === 'gain' ? `${cap(P.subj)} averaged ${L.avg} kcal a day and gained ${Math.round(L.ch * 1000) / 10}% in weight. ${cap(P.pos)} real need is below that.` : `${cap(P.subj)} averaged ${L.avg} kcal a day and lost ${Math.round(-L.ch * 1000) / 10}% in weight. If that wasn't the plan, ${P.subj} needs more.`) : `Log meals (with grams if you can) and weigh ${P.obj} every couple of weeks. After about a month I'll compare what ${P.subj} ate with what the scales say, and tune the target to ${P.obj}.`}</p>
    <h3 class="owh">Why there's no "calories burned"</h3>
    <p>Activity trackers can tell how fast a dog moves, but not how much energy it costs: in one study they couldn't detect the extra effort of walking uphill. A burned number would look precise and be made up, so walks stay in minutes and kilometres. ${S('accel')}</p>
    <h3 class="owh">${esc(f.name || cap(P.pos) + ' food')}</h3>
    <p>${f.kcal100 ? `${f.kcal100} kcal per 100 g. A meal logged without grams counts as half ${P.pos} daily amount (${f.gPerDay ? Math.round(f.gPerDay / (n.stage === 'puppy' ? 3 : 2)) + ' g' : 'set grams a day'}).` : 'No calories set yet.'} Treats only count if you add their calories when you log them.</p>
    <button type="button" class="btn wide" data-fuelsetup>Edit food and calories</button>`;
  openSheetById('enSheet');
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-fuel]')) { openEnergy(); return; }
  if (e.target.closest('[data-fuelsetup]')) { closeSheets(); setTimeout(() => $('cFood').click(), 250); return; }
  if (e.target.closest('[data-fuelweigh]')) { goCare('health'); }
});

/* ---------- Log entries: details, edit, delete ---------- */
const STOOL = [['hard', 'Hard', 'Pellets'], ['ideal', 'Normal', 'Firm, holds together'], ['soft', 'Soft', 'Mushy'], ['runny', 'Runny', 'Loose'], ['watery', 'Watery', 'Liquid']];
const LOGNAME = { walk: 'Walk', meal: 'Meal', play: 'Play', potty: 'Toilet', groom: 'Brush', water: 'Clean water' };
const uidOf = x => x.id || (x.id = uidGen());
function routeKm(r) { let s = 0; for (let i = 1; i < (r || []).length; i++) s += hav(r[i - 1], r[i]); return s; }
function hav(a, b) { const R = 6371, dLa = (b[0] - a[0]) * Math.PI / 180, dLo = (b[1] - a[1]) * Math.PI / 180, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
function routeSVG(r, w, h) {
  if (!r || r.length < 2) return '';
  const lat = r.map(p => p[0]), lon = r.map(p => p[1]), k = Math.cos(lat[0] * Math.PI / 180);
  const x0 = Math.min(...lon) * k, x1 = Math.max(...lon) * k, y0 = Math.min(...lat), y1 = Math.max(...lat), sc = Math.min((w - 12) / ((x1 - x0) || 1e-9), (h - 12) / ((y1 - y0) || 1e-9));
  const pts = r.map(p => `${(6 + (p[1] * k - x0) * sc + ((w - 12) - (x1 - x0) * sc) / 2).toFixed(1)},${(h - 6 - (p[0] - y0) * sc - ((h - 12) - (y1 - y0) * sc) / 2).toFixed(1)}`);
  return `<svg class="rt" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts.join(' ')}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts[0].split(',')[0]}" cy="${pts[0].split(',')[1]}" r="4" fill="currentColor"/></svg>`;
}
function logSummary(x) {
  const bits = [];
  if (x.dur) bits.push(`${x.dur} min`); if (x.dist) bits.push(`${x.dist} km`);
  if (x.g) bits.push(`${x.g} g`); if (x.what) bits.push(x.what);
  if (x.k === 'potty') { bits.push(x.pee && !x.poo ? 'Pee' : x.poo && !x.pee ? 'Poo' : x.poo && x.pee ? 'Pee and poo' : ''); if (x.stool) bits.push((STOOL.find(s => s[0] === x.stool) || [])[1]); if (x.blood) bits.push('blood'); if (x.mucus) bits.push('mucus'); if (x.black) bits.push('black, tarry'); }
  if (x.note) bits.push(x.note);
  return bits.filter(Boolean).join(' · ');
}
let logEd = null;
function openLog(id, k) {
  const d = activeDog(), c = careOf(d); let x = id ? c.log.find(e => uidOf(e) === id) : null;
  if (!x) { x = { id: uidGen(), t: Date.now(), k: k || 'walk', isNew: true }; }
  logEd = { ...x, route: x.route || null };
  $('lgTitle').textContent = `${LOGNAME[logEd.k]}${logEd.isNew ? '' : ` · ${new Date(logEd.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}`;
  const n = new Date(logEd.t); n.setMinutes(n.getMinutes() - n.getTimezoneOffset()); $('lgWhen').value = n.toISOString().slice(0, 16);
  const f = careOf(d).food; const P = pron(d);
  const F = {
    walk: `<div class="row2"><label class="field"><span class="small muted fw">Minutes</span><input id="lgDur" type="number" min="1" max="600" inputmode="numeric" value="${logEd.dur || ''}"></label><label class="field"><span class="small muted fw">Distance (km)</span><input id="lgDist" type="number" min="0" step="0.1" inputmode="decimal" value="${logEd.dist || ''}"></label></div>
      ${logEd.route ? `<div class="lgroute">${routeSVG(logEd.route, 320, 140)}</div>` : ''}<label class="photopick"><span>${logEd.route ? 'Replace route from a GPX file' : 'Import route from a GPX file (Strava, WorkOutDoors, Health export)'}</span><input id="lgGpx" type="file" accept=".gpx,application/gpx+xml,application/xml,text/xml"></label>`,
    meal: `<div class="row2"><label class="field"><span class="small muted fw">Amount (g)</span><input id="lgG" type="number" min="1" max="3000" inputmode="numeric" value="${logEd.g || ''}" placeholder="${f && f.gPerDay ? Math.round(f.gPerDay / 2) : ''}"></label><label class="field"><span class="small muted fw">What</span><select class="sel" id="lgWhat"><option>Main meal</option><option${logEd.what === 'Treat' ? ' selected' : ''}>Treat</option><option${logEd.what === 'Chew' ? ' selected' : ''}>Chew</option><option${logEd.what === 'Something else' ? ' selected' : ''}>Something else</option></select></label></div>`,
    potty: `<div class="pickchips" id="lgPP"><button type="button" data-pp="pee" aria-pressed="${!!logEd.pee}">Pee</button><button type="button" data-pp="poo" aria-pressed="${!!logEd.poo}">Poo</button></div>
      <div id="lgStoolBox" ${logEd.poo ? '' : 'hidden'}><span class="small muted fw" style="display:block;margin:12px 0 6px">Consistency</span><div class="stool" id="lgStool">${STOOL.map(([v, l, s]) => `<button type="button" data-st="${v}" aria-pressed="${logEd.stool === v}"><b>${l}</b><span>${s}</span></button>`).join('')}</div>
      <div class="pickchips" style="margin-top:10px"><button type="button" data-fl="blood" aria-pressed="${!!logEd.blood}">Blood</button><button type="button" data-fl="mucus" aria-pressed="${!!logEd.mucus}">Mucus</button><button type="button" data-fl="black" aria-pressed="${!!logEd.black}">Black, tarry</button></div>
      <p class="small muted" style="margin:8px 0 0">Blood, or several runny or watery poos in a day or two, is worth a call to your vet.</p></div>`,
    play: `<label class="field"><span class="small muted fw">Minutes</span><input id="lgDur" type="number" min="1" max="300" inputmode="numeric" value="${logEd.dur || ''}"></label>`,
    water: '',
    groom: `<label class="field"><span class="small muted fw">Minutes</span><input id="lgDur" type="number" min="1" max="300" inputmode="numeric" value="${logEd.dur || ''}"></label>`
  };
  $('lgFields').innerHTML = logEd.k === 'meal' ? mealFieldsHTML(d) : F[logEd.k] + `<label class="field"><span class="small muted fw">Note. Optional</span><input id="lgNote" type="text" maxlength="80" value="${esc(logEd.note || '')}"></label>`; if (logEd.k === 'meal') paintMeal();
  if (logEd.k === 'walk' && !logEd.isNew) { const kc = walkKcal(d, logEd); $('lgFields').insertAdjacentHTML('afterbegin', `<div class="lgwalkx"><p>${kc ? `<b>About ${kc} kcal</b> burned<small>Estimate from ${pron(d).pos} weight and distance</small>` : `<b>${esc(d.name)}'s walk</b><small>${logEd.dist ? `Add ${pron(d).pos} weight to see calories burned` : 'Add the distance to see calories burned'}</small>`}</p><button type="button" class="btn dark" id="lgShare">Share walk</button></div>`); $('lgShare').onclick = () => { const x = c.log.find(e => uidOf(e) === uidOf(logEd)) || logEd; shareWalk(d, x); }; }
  $('lgDel').hidden = !!logEd.isNew;
  openSheetById('logSheet');
}
document.addEventListener('click', e => {
  const pp = e.target.closest('#lgPP [data-pp]'); if (pp) { const on = pp.getAttribute('aria-pressed') !== 'true'; pp.setAttribute('aria-pressed', String(on)); logEd[pp.dataset.pp] = on; $('lgStoolBox').hidden = !logEd.poo; return; }
  const st = e.target.closest('#lgStool [data-st]'); if (st) { for (const b of $('lgStool').children) b.setAttribute('aria-pressed', String(b === st)); logEd.stool = st.dataset.st; return; }
  const fl = e.target.closest('[data-fl]'); if (fl) { const on = fl.getAttribute('aria-pressed') !== 'true'; fl.setAttribute('aria-pressed', String(on)); logEd[fl.dataset.fl] = on; return; }
  const ed = e.target.closest('[data-logid]'); if (ed) openLog(ed.dataset.logid);
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'lgGpx') return; const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const xml = new DOMParser().parseFromString(await f.text(), 'application/xml');
    const pts = [...xml.getElementsByTagName('trkpt'), ...xml.getElementsByTagName('rtept')].map(p => ({ la: +p.getAttribute('lat'), lo: +p.getAttribute('lon'), t: (p.getElementsByTagName('time')[0] || {}).textContent }));
    if (pts.length < 2) throw new Error('No route points in that file.');
    const step = Math.max(1, Math.floor(pts.length / 400)); logEd.route = pts.filter((_, i) => i % step === 0).map(p => [Math.round(p.la * 1e5) / 1e5, Math.round(p.lo * 1e5) / 1e5]);
    const km = Math.round(routeKm(pts.map(p => [p.la, p.lo])) * 100) / 100; $('lgDist').value = km;
    const t0 = Date.parse(pts[0].t), t1 = Date.parse(pts[pts.length - 1].t); if (t0 && t1 > t0) { $('lgDur').value = Math.round((t1 - t0) / 60000); logEd.t = t0; const n = new Date(t0); n.setMinutes(n.getMinutes() - n.getTimezoneOffset()); $('lgWhen').value = n.toISOString().slice(0, 16); }
    toast(`Route imported: ${km} km.`);
    $('lgFields').querySelector('.photopick span').textContent = 'Route added. Replace from another GPX file';
  } catch (er) { toast((er && er.message) || 'That file couldn\'t be read.'); }
});
$('lgSave').addEventListener('click', () => {
  const d = activeDog(), c = careOf(d), x = logEd; if (!x) return;
  x.t = $('lgWhen').value ? Math.min(Date.now(), new Date($('lgWhen').value).getTime()) : x.t;
  const num = id => { const el = $(id); const v = el && el.value !== '' ? +el.value : null; return v > 0 ? v : null; };
  if (x.k === 'walk') { x.dur = num('lgDur'); x.dist = num('lgDist') ? Math.round(num('lgDist') * 100) / 100 : null; }
  if (x.k === 'play' || x.k === 'groom') x.dur = num('lgDur');
  if (x.k === 'meal') mealSave(d, x); else x.note = $('lgNote').value.trim();
  const isNew = x.isNew; delete x.isNew; if (x.k === 'walk') snapWx(x);
  const i = c.log.findIndex(e => uidOf(e) === x.id);
  if (i >= 0) c.log[i] = x; else { c.log.push(x); c.totals[x.k] = (c.totals[x.k] || 0) + 1; }
  saveCare(d); closeSheets(); renderHome(); renderToday(); if (curView === 'journal') renderJournal();
  if (x.k === 'potty' && (x.blood || x.black || ['runny', 'watery', 'hard'].includes(x.stool))) { toast('Logged. There’s some guidance in Health.', () => { showTab('care'); setTimeout(() => $('hIns').scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); }, 'Show me'); }
  else if (isNew) { if (!(x.k === 'meal' && x.ate === 'none')) toast(lines(d).log[x.k] || 'Logged.'); else if (MS.left) { MS.left = 0; toast('Noted. One missed meal, written down.'); } if (x.k === 'walk') walkFind(d); afterLog(d, x); }
  checkMilestones(d, 1500);
});
$('lgDel').addEventListener('click', () => { closeSheets(); removeLog(logEd.id); });
// Long-press a quick-log button to log with details; tap the count to see and edit today's entries.
let qlT = null, qlLong = false;
$('qlog').addEventListener('pointerdown', e => { const b = e.target.closest('[data-log]'); if (!b) return; qlLong = false; qlT = setTimeout(() => { qlLong = true; openLog(null, b.dataset.log); }, 500); });
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('qlog').addEventListener(ev, () => clearTimeout(qlT));
function openDayLog(k) {
  const d = activeDog(), c = careOf(d), t0 = day0(Date.now());
  const xs = c.log.filter(x => x.k === k && x.t >= t0).sort((a, b) => b.t - a.t);
  $('dlTitle').textContent = `${LOGNAME[k]}s today`;
  $('dlList').innerHTML = xs.map(x => `<button class="dlrow" data-logid="${esc(uidOf(x))}"><b>${new Date(x.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</b><span>${esc(logSummary(x) || 'Tap to add details')}</span>${x.route ? routeSVG(x.route, 64, 40) : ''}<i>›</i></button>`).join('') || '<p class="muted">Nothing logged today.</p>';
  $('dlAdd').dataset.k = k; $('dlAdd').textContent = `Add a ${LOGNAME[k].toLowerCase()} with details`;
  saveCare(d); openSheetById('daySheet');
}
$('dlAdd').addEventListener('click', () => openLog(null, $('dlAdd').dataset.k));

function renderTodayLog(d, today) {
  const xs = [...today].sort((a, b) => b.t - a.t), box = $('hLog'); box.hidden = !xs.length; if (!xs.length) return;
  const open = !!box.dataset.open;
  box.innerHTML = `<button type="button" class="hltog" data-hltoggle aria-expanded="${open}"><span>${xs.length} logged today</span><em>${open ? 'Hide' : 'Edit'}</em></button>` + (open ? xs.map(x => `<div class="hlrow"><button type="button" class="hlmain" data-logid="${esc(uidOf(x))}" aria-label="Edit ${LOGNAME[x.k]}"><i>${icon(x.k)}</i><span><b>${LOGNAME[x.k]}${x.k === 'potty' && x.poo ? ': poo' : ''}</b><small>${new Date(x.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}${logSummary(x) ? ' · ' + esc(logSummary(x)) : ''}</small></span>${x.route ? routeSVG(x.route, 48, 32) : ''}</button><button type="button" class="hlx" data-logdel="${esc(uidOf(x))}" aria-label="Remove ${LOGNAME[x.k]}">×</button></div>`).join('') : '');
}
document.addEventListener('click', e => { if (e.target.closest('[data-hltoggle]')) { const b = $('hLog'); b.dataset.open ? delete b.dataset.open : (b.dataset.open = '1'); renderHome(); } });
function removeLog(id) {
  const d = activeDog(), c = careOf(d), i = c.log.findIndex(e => uidOf(e) === id); if (i < 0) return;
  const [x] = c.log.splice(i, 1); c.totals[x.k] = Math.max(0, (c.totals[x.k] || 1) - 1); saveCare(d); renderHome(); renderToday(); if (curView === 'journal') renderJournal();
  toast(`${LOGNAME[x.k]} removed.`, () => { c.log.push(x); c.totals[x.k]++; saveCare(d); renderHome(); renderToday(); if (curView === 'journal') renderJournal(); }, 'Undo');
}
document.addEventListener('click', e => {
  const del = e.target.closest('[data-logdel]'); if (del) { e.stopPropagation(); return removeLog(del.dataset.logdel); }
  if (e.target.closest('[data-hlmore]')) { const b = $('hLog'); b.dataset.all ? delete b.dataset.all : (b.dataset.all = '1'); renderHome(); }
}, true);

/* ---------- Live walk: timer, distance, route ---------- */
const W = { on: false, paused: false, t0: 0, pausedMs: 0, pauseAt: 0, route: [], km: 0, watch: null, timer: null, lock: null, map: null, line: null, dot: null, potties: [] };
let mapP = null;
function loadMap() {
  return mapP || (mapP = new Promise((res, rej) => {
    if (window.maplibregl) return res(window.maplibregl);
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'maplibre-gl.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'maplibre-gl.js?v=471'; s.onload = () => window.maplibregl ? res(window.maplibregl) : rej(new Error('map')); s.onerror = () => { mapP = null; rej(new Error('map')); }; document.head.appendChild(s);
  }));
}
const mapStyle = () => `https://tiles.openfreemap.org/styles/dark`;
const asLine = r => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: r.map(p => [p[1], p[0]]) } });
function mapFallback() { if (W.map) { try { W.map.remove(); } catch {} W.map = null; } $('wkMap').innerHTML = `<div class="wkfallback" id="wkTrace">${routeSVG(W.route, 340, 260)}</div>`; }
const PEP = {
  km: { 0.5: 'Half a kilometre. I\'ve read every lamppost\'s messages.', 1: 'One kilometre. My legs are short. Remember that.', 2: 'Two kilometres. Tell my bed I love it.', 3: 'Three kilometres. I\'m writing my memoirs about this walk.', 5: 'Five kilometres. Who ARE we.' },
  min: { 5: 'Five minutes in. Sniff report: excellent.', 15: 'Fifteen minutes. Peak walk. Don\'t ruin it by turning back.', 30: 'Thirty minutes. I\'ve been personally offended by two cats.', 45: 'Forty-five minutes. I\'ll be asleep for the rest of the day. You\'re welcome.' }
};
function walkPep(ms) {
  const m = ms / 60000; W.pep = W.pep || {};
  for (const k of Object.keys(PEP.km)) if (W.km >= +k && !W.pep['k' + k]) { W.pep['k' + k] = 1; typeInto($('wkSay'), PEP.km[k]); wkHop(); return; }
  for (const k of Object.keys(PEP.min)) if (m >= +k && !W.pep['m' + k]) { W.pep['m' + k] = 1; typeInto($('wkSay'), PEP.min[k]); wkHop(); return; }
}
function wkHop() { const b = $('wkBuddy'); b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); }
function wPaint() {
  const ms = W.on ? (W.paused ? W.pauseAt : Date.now()) - W.t0 - W.pausedMs : 0, s = Math.floor(ms / 1000);
  $('wkTime').textContent = `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(Math.floor(s / 3600) ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
  if (W.on && !W.paused) walkPep(ms);
  $('wkDist').textContent = W.km.toFixed(2); 

}
const sniffGeo = L => ({ type: 'FeatureCollection', features: L.map(q => ({ type: 'Feature', properties: { r: 7 + Math.min(20, Math.sqrt(q[2]) * 1.5), r2: (7 + Math.min(20, Math.sqrt(q[2]) * 1.5)) * 1.9 }, geometry: { type: 'Point', coordinates: [q[1], q[0]] } })) });
function paintSniffs() { const s = sniffsOf(W.tr, W.potties); if (s.length > (W.sn || 0)) { W.sn = s.length; haptic(8); $('wkSniff').textContent = s.length; } if (W.map && W.ready && W.map.getSource('sniffs')) W.map.getSource('sniffs').setData(sniffGeo(s)); }
async function startWalk() {
  const d = activeDog(); if (!d) return openEditor(null);
  if (inClaude || !navigator.geolocation) { toast('Live walks need Safari: the Claude app doesn\'t allow location. You can still log a walk with minutes and distance.', () => openLog(null, 'walk'), 'Log one'); return; }
  Object.assign(W, { on: true, paused: false, t0: Date.now(), pausedMs: 0, route: [], tr: [], km: 0, potties: [] });
  $('walkView').hidden = false; document.body.style.overflow = 'hidden'; document.body.classList.add('walking'); pooBtn(); $('wkPause').textContent = 'Pause'; W.pep = {}; $('wkBuddy').innerHTML = buddySVG(d); $('wkBuddy').classList.add('trot'); $('wkBuddy').firstElementChild.dataset.mood = 'happy'; typeInto($('wkSay'), pick(['Lead on. I\'ll handle the sniffing.', 'Walk mode: on. Squirrels: warned.', 'Out we go. Try to keep up.']));
  $('wkGps').textContent = 'Finding you…'; W.sn = 0; $('wkSniff').textContent = '0';
  try { W.lock = await navigator.wakeLock.request('screen'); } catch {}
  W.timer = setInterval(wPaint, 1000); wPaint();
  $('wkMap').innerHTML = ''; W.ready = false;
  loadMap().then(ML => {
    if (!W.on) return; if (W.map) { try { W.map.remove(); } catch {} }
    const m = W.map = new ML.Map({ container: 'wkMap', style: mapStyle(), center: [-6.26, 53.35], zoom: 15.5, attributionControl: false, pitchWithRotate: false, dragRotate: false });
    m.addControl(new ML.AttributionControl({ compact: false }), 'bottom-right');
    const el = document.createElement('div'); el.className = 'wkdot'; W.dot = new ML.Marker({ element: el });
    let ok = false; m.on('load', () => {
      ok = true; W.ready = true;
      m.addSource('walk', { type: 'geojson', data: asLine(W.route) });
      m.addLayer({ id: 'walk-casing', type: 'line', source: 'walk', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#f0b266', 'line-width': 16, 'line-blur': 12, 'line-opacity': .6 } });
      m.addLayer({ id: 'walk', type: 'line', source: 'walk', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffe2b3', 'line-width': 3 } });
      m.addSource('sniffs', { type: 'geojson', data: sniffGeo([]) }); m.addLayer({ id: 'sniffs-glow', type: 'circle', source: 'sniffs', paint: { 'circle-radius': ['get', 'r2'], 'circle-color': '#f0b266', 'circle-opacity': .28, 'circle-blur': .8 } }); m.addLayer({ id: 'sniffs', type: 'circle', source: 'sniffs', paint: { 'circle-radius': ['get', 'r'], 'circle-color': '#f0b266', 'circle-opacity': .16, 'circle-stroke-color': '#ffe1b0', 'circle-stroke-width': 1, 'circle-stroke-opacity': .85 } });
      const last = W.route[W.route.length - 1]; if (last) { W.dot.setLngLat([last[1], last[0]]).addTo(m); m.jumpTo({ center: [last[1], last[0]], zoom: 16.5 }); }
    });
    m.on('error', () => { if (!ok) mapFallback(); });
    setTimeout(() => { if (W.on && !ok) mapFallback(); }, 12000);
  }).catch(mapFallback);
  W.watch = navigator.geolocation.watchPosition(p => {
    if (!W.on) return; const acc = p.coords.accuracy; $('wkGps').textContent = acc <= 20 ? 'GPS good' : acc <= 50 ? 'GPS okay' : 'Weak GPS';
    if (W.paused || acc > 50) return;
    if (!W.route.length && W.map && W.ready) { W.dot.setLngLat([p.coords.longitude, p.coords.latitude]).addTo(W.map); W.map.jumpTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 16.5 }); }
    const pt = [p.coords.latitude, p.coords.longitude], last = W.route[W.route.length - 1];
    if (acc <= 35) { W.tr.push([pt[0], pt[1], Date.now()]); if (W.tr.length % 4 === 0) paintSniffs(); }
    if (last) { const dk = hav(last, pt); if (dk < 0.004) return; if (dk > 0.5) return; W.km += dk; }
    W.route.push(pt);
    if (W.map && W.ready) { W.map.getSource('walk').setData(asLine(W.route)); W.dot.setLngLat([pt[1], pt[0]]).addTo(W.map); W.route.length === 1 ? W.map.jumpTo({ center: [pt[1], pt[0]], zoom: 16.5 }) : W.map.easeTo({ center: [pt[1], pt[0]], duration: 800 }); } else if ($('wkTrace')) $('wkTrace').innerHTML = routeSVG(W.route, 340, 260);
    wPaint();
  }, er => { $('wkGps').textContent = er.code === 1 ? 'Location blocked' : 'No GPS yet'; if (er.code === 1) toast('Location is blocked for this site. Allow it in Settings > Safari > Location, or log the walk by hand.'); }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
}
function stopWalk(save) {
  const d = activeDog(); clearInterval(W.timer); if (W.map) { try { W.map.remove(); } catch {} W.map = null; } if (W.watch != null) navigator.geolocation.clearWatch(W.watch); W.watch = null;
  try { W.lock && W.lock.release(); } catch {} W.lock = null;
  const ms = (W.paused ? W.pauseAt : Date.now()) - W.t0 - W.pausedMs; W.on = false;
  $('walkView').hidden = true; document.body.style.overflow = ''; document.body.classList.remove('walking');
  if (!save) return;
  const c = careOf(d), step = Math.max(1, Math.floor(W.route.length / 400));
  const x = { id: uidGen(), t: W.t0, k: 'walk', dur: Math.max(1, Math.round(ms / 60000)), dist: W.km ? Math.round(W.km * 100) / 100 : null, route: W.route.length > 1 ? W.route.filter((_, i) => i % step === 0).map(p => [Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5]) : null };
  { const sn = sniffsOf(W.tr, W.potties); if (sn.length) x.sniffs = sn.slice(0, 40); }
  snapWx(x); c.log.push(x); c.totals.walk = (c.totals.walk || 0) + 1;
  for (const pt of W.potties) { c.log.push({ id: uidGen(), t: pt, k: 'potty', poo: true }); c.totals.potty = (c.totals.potty || 0) + 1; }
  saveCare(d); renderHome(); renderToday(); buddyReact('walk'); openWalkDone(d, x); walkFind(d); checkMilestones(d, 1500);

}
$('hWalk').addEventListener('click', startWalk);
$('wkPause').addEventListener('click', () => { if (!W.on) return; if (W.paused) { W.pausedMs += Date.now() - W.pauseAt; W.paused = false; $('wkPause').textContent = 'Pause'; $('wkBuddy').classList.add('trot'); $('wkBuddy').firstElementChild.dataset.mood = 'happy'; typeInto($('wkSay'), 'And we\'re off again.'); } else { W.paused = true; W.pauseAt = Date.now(); $('wkPause').textContent = 'Resume'; $('wkBuddy').classList.remove('trot'); $('wkBuddy').firstElementChild.dataset.mood = 'calm'; typeInto($('wkSay'), 'Paused. I\'ll just stare at this blade of grass, then.'); } wPaint(); });
$('wkEnd').addEventListener('click', () => stopWalk(true));
$('wkCancel').addEventListener('click', () => { if (W.km > 0.05 || Date.now() - W.t0 > 120000) { if (!confirm('Discard this walk?')) return; } stopWalk(false); });
$('wkCam').addEventListener('change', async e => { const fs = [...(e.target.files || [])]; e.target.value = ''; if (!fs.length) return; const d = activeDog(), last = W.route[W.route.length - 1];
  const n = await addPics(d, fs, { place: 'On a walk', walk: 1, ll: last ? [Math.round(last[0] * 1e4) / 1e4, Math.round(last[1] * 1e4) / 1e4] : null });
  if (n.length) { W.pics = (W.pics || 0) + n.length; $('wkCamN').textContent = W.pics; $('wkCamN').hidden = false; haptic(12); typeInto($('wkSay'), pick(['Get my good side. That\'s all of them.', 'Saved to my portfolio.', 'Candid. Totally candid.'])); } else toast('Couldn\'t save that photo. Try again.'); });
function pooBtn() { const n = W.potties.length; $('wkPoo').innerHTML = n ? `Poo stop <em>${n}</em>` : 'Poo stop'; }
$('wkPoo').addEventListener('click', () => {
  W.potties.push(Date.now()); pooBtn(); wkHop(); $('wkBuddy').firstElementChild && ($('wkBuddy').firstElementChild.dataset.mood = 'alert', setTimeout(() => $('wkBuddy').firstElementChild && ($('wkBuddy').firstElementChild.dataset.mood = 'happy'), 1500)); const b = $('wkPoo'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  try { navigator.vibrate && navigator.vibrate(30); } catch {}
  const last = W.route[W.route.length - 1];
  if (last && W.map && W.ready && window.maplibregl) { const el = document.createElement('div'); el.className = 'wkpoo'; el.textContent = '💩'; new maplibregl.Marker({ element: el }).setLngLat([last[1], last[0]]).addTo(W.map); }
  toast(`${lines(activeDog()).log.potty} Logged at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Add consistency after the walk.`, () => { W.potties.pop(); pooBtn(); }, 'Undo');
});

/* ---------- Start ---------- */
function startUI() { renderVoices(); startApp(); }


/* ---------- Photos: an album per dog, tagged by where you were ---------- */
// full photos live in this browser's IndexedDB (localStorage is too small for pictures); in Claude they go to the file store
const PicDB = (() => { let p = null; const open = () => p || (p = new Promise((res, rej) => { try { const r = indexedDB.open('pv-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (er) { rej(er); } }));
  const run = async (m, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('img', m), q = fn(t.objectStore('img')); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }); };
  return { put: (k, v) => run('readwrite', s => s.put(v, k)), get: k => run('readonly', s => s.get(k)), del: k => run('readwrite', s => s.delete(k)) }; })();
const PICS = {};
let persistAsked = false;
// Safari can clear a site's storage after 7 days unused; Home Screen apps are exempt, and asking to persist helps
async function askPersist() { if (persistAsked) return; persistAsked = true; try { if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch {} }
const albumOf = d => (d.album = d.album || []);
const atPlace = (d, p) => p ? `${d.name} ${/^on /i.test(p) ? p.replace(/^On/, 'on') : 'at ' + p.replace(/^The /, 'the ')}` : d.name;
async function picSrc(p, full) {
  const c = PICS[p.id] || {}, k = full ? 'full' : 'th'; if (c[k]) return c[k];
  const u = safeImg(full ? p.img : p.th); if (u) { PICS[p.id] = { ...c, [k]: u }; return u; }
  try { const v = await PicDB.get(p.id); if (v) { PICS[p.id] = v; return v[k] || ''; } } catch {}
  return '';
}
async function addPics(d, files, meta) {
  const out = [];
  for (const f of files.slice(0, 30)) {
    try {
      const cv = await fileToCanvas(f, 1600), full = cv.toDataURL('image/jpeg', .82), th = await squareThumb(full, 360, .72);
      const p = { id: uidGen(), t: Math.min(Date.now(), f.lastModified || Date.now()), place: (meta.place || '').trim().slice(0, 40), cap: (meta.cap || '').trim().slice(0, 80) };
      if (meta.ll) p.ll = meta.ll; if (meta.walk) p.walk = 1;
      let kept = false;
      if (Store.mode === 'db') { const A = await Store.saveImage(full), B = await Store.saveImage(th); if (A.img && B.img) { p.img = A.img; p.th = B.img; kept = true; } }
      if (!kept) await PicDB.put(p.id, { full, th });
      PICS[p.id] = { full, th }; albumOf(d).push(p); out.push(p);
    } catch {}
  }
  albumOf(d).sort((x, y) => y.t - x.t);
  if (out.length) { await Store.saveDog(d).catch(() => {}); askPersist(); if (!$('viewMe').hidden) renderMeAlbum(d); }
  return out;
}
async function fillThumbs(root, A) { for (const im of root.querySelectorAll('img[data-picth]')) { const p = A.find(x => x.id === im.dataset.picth); if (p) { const s = await picSrc(p); if (s) im.src = s; } } }
const picTile = p => `<button type="button" class="altile" data-pic="${esc(p.id)}" aria-label="${esc(p.place || 'Photo')}"><img alt="" data-picth="${esc(p.id)}">${p.place ? `<span>${esc(p.place)}</span>` : ''}</button>`;
function renderMeAlbum(d) {
  const box = $('meAlGrid'); if (!box || !d) return; const A = albumOf(d), np = new Set(A.map(p => p.place).filter(Boolean)).size;
  $('meAlN').textContent = A.length ? `${A.length} photo${A.length > 1 ? 's' : ''}${np ? ` · ${np} place${np > 1 ? 's' : ''}` : ''}` : '';
  box.innerHTML = A.length ? A.slice(0, A.length > 6 ? 5 : 6).map(picTile).join('') + (A.length > 6 ? `<button type="button" class="altile more" data-alopen>All ${A.length}</button>` : '') : `<div class="alempty"><span>Photos of ${esc(d.name)}, tagged by where you were: the beach, the park, Gran's garden. Use them on share cards.</span><button class="btn dark" data-aladd>Add photos</button></div>`;
  fillThumbs(box, A);
}
let alFilter = '';
function openAlbum() { const d = activeDog(); if (!d) return; alFilter = ''; $('alTitle').textContent = `${d.name}'s photos`; paintAlbum(); openSheetById('alSheet'); }
function paintAlbum() {
  const d = activeDog(), A = albumOf(d), cnt = {}; for (const p of A) if (p.place) cnt[p.place] = (cnt[p.place] || 0) + 1;
  const places = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x]);
  $('alPlaces').innerHTML = places.length ? [['', 'All', A.length], ...places.map(x => [x, x, cnt[x]])].map(([v, l, n]) => `<button type="button" class="${alFilter === v ? 'on' : ''}" data-alf="${esc(v)}">${esc(l)}<em>${n}</em></button>`).join('') : '';
  const L = A.filter(p => !alFilter || p.place === alFilter);
  $('alGrid').innerHTML = L.length ? L.map(picTile).join('') : `<div class="alempty"><b>No photos yet</b><span>Add some from your phone, or tap the camera while you're out on a walk. Say where you were and they're grouped by place.</span><button class="btn dark" data-aladd>Add photos</button></div>`;
  fillThumbs($('alGrid'), A);
}
// adding: pick photos, then say where
let apFiles = [];
function placeIdeas(d) {
  const s = [], add = x => { x = (x || '').trim(); if (x && !s.some(y => y.toLowerCase() === x.toLowerCase())) s.push(x); };
  albumOf(d).forEach(p => add(p.place)); const g = store.get('geo', null); if (g && g.place) add(g.place);
  try { packGet().walks.forEach(w => add(w.place)); } catch {}
  ['Home', 'The park', 'The beach', 'The woods', 'On holiday'].forEach(add); return s.slice(0, 10);
}
function openAddPics(files) {
  const d = activeDog(); if (!d || !files.length) return; apFiles = files.slice(0, 30);
  $('apTitle').textContent = apFiles.length > 1 ? `Add ${apFiles.length} photos` : 'Add a photo';
  for (const im of $('apPrev').querySelectorAll('img')) URL.revokeObjectURL(im.src);
  $('apPrev').innerHTML = apFiles.slice(0, 12).map(f => `<img alt="" src="${URL.createObjectURL(f)}">`).join('');
  $('apPlace').value = ''; $('apCap').value = ''; paintPlaceIdeas(d); openSheetById('apSheet');
}
function paintPlaceIdeas(d) { const v = $('apPlace').value.trim().toLowerCase(); $('apChips').innerHTML = placeIdeas(d).map(x => `<button type="button" class="${x.toLowerCase() === v ? 'on' : ''}" data-apc="${esc(x)}">${esc(x)}</button>`).join(''); }
$('apPlace').addEventListener('input', () => paintPlaceIdeas(activeDog()));
$('alIn').addEventListener('change', e => { const fs = [...(e.target.files || [])]; e.target.value = ''; openAddPics(fs); });
$('hSnap').addEventListener('click', () => $('alIn').click());
$('apSave').addEventListener('click', async () => {
  const d = activeDog(), b = $('apSave'); b.disabled = true; b.textContent = 'Saving…';
  try { const n = await addPics(d, apFiles, { place: $('apPlace').value, cap: $('apCap').value }); closeSheets(); haptic(12);
    if (!n.length) { toast('Couldn\'t save those photos. Try again.'); return; }
    toast(`${n.length} photo${n.length > 1 ? 's' : ''} saved${n[0].place ? ` under ${n[0].place}` : ''}.`, () => openAlbum(), 'See photos'); }
  finally { b.disabled = false; b.textContent = 'Save'; }
});
// one photo: rename the place, share it, or make it her main photo
let pvCur = null;
async function openPic(id) {
  const d = activeDog(), p = albumOf(d).find(x => x.id === id); if (!p) return; pvCur = p;
  $('pvTitle').textContent = p.place || 'Photo'; $('pvImg').src = await picSrc(p) || '';
  $('pvMeta').textContent = `${new Date(p.t).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${p.walk ? ' · taken on a walk' : ''}`;
  $('pvPlace').value = p.place || ''; $('pvCap').value = p.cap || ''; openSheetById('pvSheet');
  const f = await picSrc(p, true); if (pvCur === p && f) $('pvImg').src = f;
}
function savePv() { const d = activeDog(), p = pvCur; if (!p) return; p.place = $('pvPlace').value.trim().slice(0, 40); p.cap = $('pvCap').value.trim().slice(0, 80); $('pvTitle').textContent = p.place || 'Photo'; Store.saveDog(d).catch(() => {}); renderMeAlbum(d); }
$('pvPlace').addEventListener('change', savePv); $('pvCap').addEventListener('change', savePv);
const PHOTO_LINES = ['Candid. Totally candid. I definitely didn\'t pose.', 'Every side is my good side. Check.', 'I was promised a treat for this. Still waiting.', 'Location tagged so my fans know where to find me.', 'Yes, I always look this good. It\'s exhausting.'];
const photoCard = (d, p, src) => ({ d, name: `${d.name}-${p.place || 'photo'}`, kicker: p.walk ? 'On a walk' : p.place ? 'Out and about' : fmtDate(p.t, true), photo: src, title: p.cap || atPlace(d, p.place), sub: p.cap && p.place ? `${p.place} · ${fmtDate(p.t, true)}` : p.place ? fmtDate(p.t, true) : '', quote: pick(PHOTO_LINES) });
$('pvCard').addEventListener('click', async () => { savePv(); const d = activeDog(), p = pvCur; const src = await picSrc(p, true); shareCardOf(photoCard(d, p, src)); });
$('pvRaw').addEventListener('click', async () => { const d = activeDog(), p = pvCur; try { const blob = await (await fetch(await picSrc(p, true))).blob(); await shareImage(blob, `${slug(atPlace(d, p.place))}.jpg`, atPlace(d, p.place)); } catch { toast('Couldn\'t open that photo. Try again.'); } });
$('pvMain').addEventListener('click', async () => { const d = activeDog(), p = pvCur; const sq = await squareThumb(await picSrc(p, true), 600, .86); if (!sq) return; try { const im = await Store.saveImage(sq); d.photo = { img: im.img || '', asset: im.asset || '' }; S.sessionImg['photo-' + d.id] = sq; delete d.ol; d.heroK = ''; try { await PicDB.put('hero-' + d.id, { full: await picSrc(p, true) }); d.heroK = uidGen(); } catch {} await Store.saveDog(d); closeSheets(); renderHome(); renderMe(); toast(`That's ${d.name}'s main photo now.`); } catch { toast('That didn\'t save. Try again.'); } });
$('pvDel').addEventListener('click', async () => { const d = activeDog(), p = pvCur; if (!p || !confirm('Delete this photo from Pawlez-vous? It stays in your phone\'s Photos if it came from there.')) return; d.album = albumOf(d).filter(x => x.id !== p.id); delete PICS[p.id]; PicDB.del(p.id).catch(() => {}); await Store.saveDog(d).catch(() => {}); pvCur = null; renderMeAlbum(d); if ($('alSheet')) { paintAlbum(); openSheetById('alSheet'); } else closeSheets(); });
document.addEventListener('click', e => {
  const t = e.target; if (!t.closest) return;
  if (t.closest('[data-aladd]')) { $('alIn').click(); return; }
  if (t.closest('[data-alopen]')) { openAlbum(); return; }
  const f = t.closest('[data-alf]'); if (f) { alFilter = f.dataset.alf; paintAlbum(); return; }
  const c = t.closest('[data-apc]'); if (c) { $('apPlace').value = c.dataset.apc; paintPlaceIdeas(activeDog()); return; }
  const q = t.closest('[data-pic]'); if (q) { openPic(q.dataset.pic); return; }
});
// the share sheet: choose which picture goes on the card
let sharePic = null;
function paintSharePics(o) {
  const d = activeDog(), box = $('shPics'); if (!box) return; box.parentElement.hidden = !d; if (!d) return;
  const A = albumOf(d).slice(0, 40), main = dogPhoto(d), def = o.def || '';
  const artT = o.artHTML || `<span class="shart">${dressedSVG(d)}</span>`, artL = o.artLabel || 'Illustration';
  const tiles = [`<button type="button" class="shpic on" data-shp="">${def ? `<img src="${esc(def)}" alt="">` : artT}<small>${def ? (o.defLabel || 'As is') : artL}</small></button>`];
  if (def) tiles.push(`<button type="button" class="shpic" data-shp="art">${artT}<small>${artL}</small></button>`);
  if (o.clear) tiles.push(`<button type="button" class="shpic" data-shp="clear"><span class="shdef shclear"></span><small>No background</small></button>`);
  if (main && main !== def) tiles.push(`<button type="button" class="shpic" data-shp="main"><img src="${esc(main)}" alt=""><small>Main photo</small></button>`);
  for (const p of A) tiles.push(`<button type="button" class="shpic" data-shp="p:${esc(p.id)}"><img alt="" data-picth="${esc(p.id)}"><small>${esc(p.place || fmtDate(p.t))}</small></button>`);
  tiles.push(`<label class="shpic" data-shadd><span class="shdef">${icon('photo')}</span><small>From phone</small><input type="file" accept="image/*" id="shIn" class="vh"></label>`);
  box.innerHTML = tiles.join(''); box.scrollLeft = 0; fillThumbs(box, A);
  $('shIn').addEventListener('change', async e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; try { sharePic = (await fileToCanvas(f, 1600)).toDataURL('image/jpeg', .85); const l = box.querySelector('[data-shadd]'); l.querySelector('.shdef').outerHTML = `<img class="shdef" src="${sharePic}" alt="">`; shSel(l); } catch { toast('Couldn\'t open that photo.'); } });
}
function shSel(el) { for (const x of $('shPics').children) x.classList.toggle('on', x === el); }
$('shPics').addEventListener('click', async e => {
  const b = e.target.closest('[data-shp]'); if (!b) return; const d = activeDog(), v = b.dataset.shp; shSel(b);
  $('shHint').hidden = v !== 'clear';
  if (!v) sharePic = null; else if (v === 'art') sharePic = 'art'; else if (v === 'clear') sharePic = 'clear'; else if (v === 'main') sharePic = dogPhoto(d);
  else { const p = albumOf(d).find(x => x.id === v.slice(2)); sharePic = p ? (await picSrc(p, true)) || null : null; }
});


/* ---------- Walk cards: route, distance and an estimate of what she burned ---------- */
// net cost of moving for mammals and birds: 10.7 × mass^-0.32 J per kg per metre (Taylor, Heglund & Maloiy 1982)
const walkKcal = (d, x) => { const w = lastWeight(careOf(d)); if (!w || !(w.kg > 0) || !(x.dist > 0)) return null; return Math.max(1, Math.round(10.7 * Math.pow(w.kg, -0.32) * w.kg * x.dist * 1000 / 4184)); };
const walkPhotoOf = (d, x) => { const end = x.t + ((x.dur || 60) + 10) * 60000, p = albumOf(d).filter(p => p.t >= x.t - 5 * 60000 && p.t <= end).sort((a, b) => b.t - a.t)[0]; return p || null; };
const partOfDay = t => { const h = new Date(t).getHours(); return h < 5 ? 'Night' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : h < 21 ? 'Evening' : 'Night'; };
const durTxt = m => m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : `${m} min`;
function walkStats(d, x) {
  const kc = walkKcal(d, x), poos = careOf(d).log.filter(e => e.k === 'potty' && e.poo && e.t >= x.t && e.t <= x.t + (x.dur || 0) * 60000 + 60000).length;
  const s = [];
  if (x.dist) s.push([x.dist.toFixed(2), 'km']); s.push([x.dur >= 60 ? `${Math.floor(x.dur / 60)}:${String(x.dur % 60).padStart(2, '0')}` : `${x.dur || 0}`, x.dur >= 60 ? 'h:mm' : 'min']);
  if (x.dist && x.dur) { const p = x.dur / x.dist; s.push([`${Math.floor(p)}:${String(Math.round((p % 1) * 60)).padStart(2, '0')}`, 'min/km']); }
  if (kc) s.push([`${kc}`, 'kcal burned']);
  if (poos) s.push([`${poos}`, poos > 1 ? 'poo stops' : 'poo stop']);
  else if (x.wx && x.wx.temp != null) s.push([`${x.wx.temp}°`, 'outside']);
  return s.slice(0, 6);
}
function routePath(g, r, bx, by, bw, bh) {
  const lat = r.map(p => p[0]), lon = r.map(p => p[1]), k = Math.cos(lat[0] * Math.PI / 180), x0 = Math.min(...lon) * k, x1 = Math.max(...lon) * k, y0 = Math.min(...lat), y1 = Math.max(...lat);
  const sc = Math.min(bw / ((x1 - x0) || 1e-9), bh / ((y1 - y0) || 1e-9)), ox = bx + (bw - (x1 - x0) * sc) / 2, oy = by + (bh - (y1 - y0) * sc) / 2;
  const P = r.map(p => [ox + (p[1] * k - x0) * sc, oy + (y1 - p[0]) * sc]); g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); return P;
}
// three numbers, or six: never a row with a gap in it
function cardStats(d, x) { const kc = walkKcal(d, x), n = (x.sniffs || []).length, base = walkStats(d, x), find = l => base.find(q => q[1].startsWith(l)), out = [find('km'), find('min') || find('h:mm'), n ? [String(n), n > 1 ? 'sniff stops' : 'sniff stop'] : null, kc ? [String(kc), 'kcal burned'] : null, find('min/km'), find('poo'), find('outside')].filter((q, i, a) => q && a.indexOf(q) === i); return out.length >= 6 ? out.slice(0, 6) : out.slice(0, 3); }
async function walkCard(d, x, tall) {
  await voiceFont(); const W = 1080, H = tall ? 1920 : 1350, cv = mkCanvas(W, H), g = cv.getContext('2d'), clear = sharePic === 'clear', wp = walkPhotoOf(d, x), src = clear || sharePic === 'art' ? '' : sharePic || (wp ? await picSrc(wp, true) : '');
  if (src) { try { await cvPhoto(g, d, src, W, H, H, 1); g.fillStyle = 'rgba(10,13,11,.34)'; g.fillRect(0, 0, W, H); } catch { cvGround(g, W, H); } cvShade(g, W, H, .3); } else if (!clear) cvGround(g, W, H);
  if (clear || src) { g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 16; } const top = tall ? 230 : 100, soft = 'rgba(255,255,255,.72)';
  g.font = TF(400, 32); g.fillStyle = soft; g.fillText(`${partOfDay(x.t)} walk, ${new Date(x.t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}`, 72, top); g.textAlign = 'right'; g.fillText(`${hh(x.t)} to ${hh(x.t + (x.dur || 0) * 60000)}`, W - 72, top); g.textAlign = 'left';
  const rT = top + 60, S2 = cardStats(d, x), rows = S2.length > 3 ? 2 : 1, sH = rows * 150, T = cvText(g, walkLine(d, x), 72, 0, W - 144, tall ? 108 : 92, 50, 3, 1.02, fV), foot = tall ? 250 : 84, yS = H - foot - 90 - sH, yT = yS - 46 - T.h, rB = yT - 50;
  if (x.route && x.route.length > 1) { const r = x.route, k = Math.cos(r[0][0] * Math.PI / 180), P = routePath(g, r, 130, rT + 30, W - 260, rB - rT - 60); cvLine(g, P, 'amber', 8); const lat = r.map(p => p[0]), lon = r.map(p => p[1] * k), x0 = Math.min(...lon), x1 = Math.max(...lon), y0 = Math.min(...lat), y1 = Math.max(...lat), bw = W - 260, bh = rB - rT - 60, sc = Math.min(bw / ((x1 - x0) || 1e-9), bh / ((y1 - y0) || 1e-9)), ox = 130 + (bw - (x1 - x0) * sc) / 2, oy = rT + 30 + (bh - (y1 - y0) * sc) / 2;
    for (const q of x.sniffs || []) { const X = ox + (q[1] * k - x0) * sc, Y = oy + (y1 - q[0]) * sc, R = 20 + Math.min(54, Math.sqrt(q[2]) * 4), a = g.createRadialGradient(X, Y, 0, X, Y, R * 1.900); a.addColorStop(0, 'rgba(240,178,102,.55)'); a.addColorStop(1, 'rgba(240,178,102,0)'); g.fillStyle = a; g.beginPath(); g.arc(X, Y, R * 1.900, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,225,176,.85)'; g.lineWidth = 3; g.beginPath(); g.arc(X, Y, R, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, 7, 0, 7); g.fill(); }
    const e = P[P.length - 1]; g.shadowBlur = 0; g.fillStyle = '#f6f1e6'; g.beginPath(); g.arc(e[0], e[1], 38, 0, 7); g.fill(); cvMark(g, e[0] - 28, e[1] - 26, 56, '#14160f', 1.700); } else if (!src && !clear) await cvHer(g, d, W, rT + 40, rB);
  T.draw(yT); const cw = (W - 144) / 3; S2.forEach(([v, l], i) => { const X = 72 + (i % 3) * cw, Y = yS + Math.floor(i / 3) * 150; g.font = NF(76); g.fillStyle = '#fff'; g.fillText(v, X, Y + 66); g.font = TF(400, 28); g.fillStyle = soft; g.fillText(l, X, Y + 106); });
  g.shadowBlur = 0; wordmark(g, 72, H - foot); if (S2.some(q => /kcal/.test(q[1]))) { g.textAlign = 'right'; g.font = TF(400, 24); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText('Calories are an estimate', W - 72, H - foot); g.textAlign = 'left'; } return blobOf(cv);
}
function shareWalk(d, x) {
  const wp = walkPhotoOf(d, x), rt = x.route && x.route.length > 1 ? `<span class="shdef shroute">${routeSVG(x.route, 56, 56)}</span>` : `<span class="shdef shgrad"></span>`;
  const o = { make: () => walkCard(d, x, false), story: () => walkCard(d, x, true), name: `${slug(d.name)}-walk`, title: `${d.name}'s walk`, clear: true, artHTML: rt, artLabel: x.route ? 'Route' : 'Colours' };
  if (wp) { o.def = PICS[wp.id] && PICS[wp.id].th || ''; o.defLabel = 'Walk photo'; }
  openShareChooser(o);
  if (wp && !o.def) picSrc(wp).then(s => { const im = $('shPics').querySelector('[data-shp=""] img'); if (s && im) im.src = s; });
}

/* ---------- Behaviour guide: what she's doing, whether it's normal, when to call the vet ---------- */
const BHV = [{"id": "kick", "cat": "Toilet time", "t": "Scrapes the grass with her back legs after a poo", "kw": "kick scratch scrape grass ground back legs feet after poo pee toilet", "v": "ok", "m": "{Subj}'s leaving a message, not tidying up. Dogs have scent glands in their paw pads and between their toes, so the scraping spreads {pos} scent along with the poo's. Boys and girls both do it.", "tip": "Nothing to do. Let {her} finish before you bag it, unless you want a face full of grass.", "say": "Signed, sealed, delivered. You're welcome, neighbourhood.", "src": "vcaKick"}, {"id": "circle", "cat": "Toilet time", "t": "Circles and circles before {she} poos", "kw": "circle circling spin turn before poo toilet north south magnetic", "v": "ok", "m": "Normal. {Subj}'s picking a spot, checking smells and getting comfortable. One study of 70 dogs found they preferred to face north–south when pooing on days the Earth's magnetic field was calm. Why is still a mystery.", "tip": "Nothing to do. If {she} strains for a long time or nothing comes out, that's worth a call to your vet.", "say": "The alignment has to be perfect. I don't make the rules.", "src": "hart2013"}, {"id": "poo", "cat": "Toilet time", "t": "Eats poo", "kw": "eat poop poo eating stools coprophagia own other dogs", "v": "mostly", "m": "Gross but common. In a UC Davis survey, 16% of dogs ate poo often (seen at least six times), and it wasn't linked to diet or age. Greedy eaters were more likely to do it. One theory is an old instinct to keep the den clean.", "tip": "Pick up straight away and keep {her} busy with a treat when {she}'s done. If it starts suddenly, or {she}'s losing weight or seems hungrier than usual, check with your vet.", "say": "A connoisseur never explains.", "src": "hart2018"}, {"id": "grass", "cat": "Toilet time", "t": "Eats grass", "kw": "eat grass plants chewing grass sick vomit", "v": "ok", "m": "Very common, and usually not because {she}'s ill. In one study 79% of dogs with access to plants ate them, only 9% often looked unwell beforehand, and only 22% often vomited afterwards.", "tip": "Fine in clean, unsprayed areas. If {she} eats grass frantically and is often sick, or seems off colour, check with your vet.", "say": "It's a salad. I'm being healthy.", "src": "sueda"}, {"id": "scoot", "cat": "Toilet time", "t": "Drags {pos} bum along the floor", "kw": "scoot scooting dragging bum bottom butt carpet", "v": "vet", "m": "Something back there is itchy or sore. Common causes are full or blocked anal glands, worms, skin problems, or something stuck to {pos} bottom.", "tip": "Check under {pos} tail. Unless it's obvious and easy to fix at home, book a vet appointment. Never try to empty anal glands yourself unless your vet has shown you how.", "say": null, "src": "pdsaScoot"}, {"id": "scav", "cat": "On the lead", "t": "Hoovers up everything on walks", "kw": "scavenging eating things on walks rubbish bins food pavement", "v": "mostly", "m": "Normal dog behaviour, but risky. Scavenging is one of the most common suspected causes of sudden diarrhoea in UK dogs, alongside sudden diet changes.", "tip": "Teach a 'leave it' and swap for a treat. Keep {her} on lead near bins and picnics. Check the 'Can dogs eat…?' list if you're not sure what {she} got.", "say": "Finders keepers. That's the law of the pavement.", "src": "rvcDia"}, {"id": "wag", "cat": "Body language", "t": "Wags {pos} tail", "kw": "tail wag wagging happy right left side stiff", "v": "mostly", "m": "A wag means {she}'s engaged, not always happy. Dogs tend to wag more to their right when they see something they like, such as their owner, and more to their left with something they're unsure of. Other dogs can tell the difference. A stiff, high, flagging tail is a warning sign.", "tip": "Read the whole dog: a loose, wiggly body and soft face means happy. A stiff body and a high, stiff wag means give {her} space.", "say": "My tail has opinions. Mostly about you.", "src": "quaranta"}, {"id": "bow", "cat": "Body language", "t": "Bows down, bum in the air", "kw": "play bow front legs down bum in air bouncing", "v": "ok", "m": "A play bow: an invitation to play. It also tells the other dog that the rough stuff that follows is just a game.", "tip": "Play back, or if it's another dog, watch for both of them taking turns.", "say": "Game on. Obviously.", "src": "akcPlay"}, {"id": "lick", "cat": "Body language", "t": "Licks {pos} lips or yawns when {she} isn’t hungry or tired", "kw": "lip licking nose licking yawning stress calming signals uncomfortable", "v": "mostly", "m": "Often a sign {she}'s a bit uncomfortable or wants to calm things down. Researchers call these displacement or appeasement signals. They're more common when dogs are close together, and a dog showing them is usually not looking for trouble.", "tip": "Look at what's happening around {her}. Give {her} a bit more space, or end the hug or the photo shoot.", "say": "I'm fine. This is my 'I'm fine' face.", "src": "appease"}, {"id": "whale", "cat": "Body language", "t": "Shows the whites of {pos} eyes, freezes or stares hard", "kw": "whale eye whites of eyes freeze freezing stiff hard stare still", "v": "watch", "m": "These are early warning signs. 'Whale eye' is when a dog looks away but keeps watching, so the whites show. Freezing and a hard, fixed stare mean {she}'s uneasy and may bite if things carry on.", "tip": "Stop what's happening and give {her} space. Don't punish it: these signals are {pos} way of asking politely. If you see them often, talk to your vet or an accredited behaviourist.", "say": null, "src": "akcWarn"}, {"id": "growl", "cat": "Body language", "t": "Growls", "kw": "growl growling grumbling warning play growl", "v": "mostly", "m": "Growling is communication. Dogs growl in play and excitement, but also when scared, sore or guarding something. During play it can sound louder than you'd expect. Body language tells you which.", "tip": "Never punish a growl. It stops the warning, not the feeling, and a dog that can't warn may go straight to a snap. Work out what's bothering {her}; for a stress growl, give space.", "say": "I'm using my words. Appreciate it.", "src": "akcGrowl"}, {"id": "hackles", "cat": "Body language", "t": "The fur on {pos} back stands up", "kw": "hackles raised fur back piloerection", "v": "watch", "m": "Raised hackles mean {she}'s highly aroused: excited, startled or worried. With a stiff, forward-leaning body and a hard stare, it's a warning.", "tip": "Calmly move away from whatever set {her} off and let {her} settle.", "say": null, "src": "hackles"}, {"id": "zoom", "cat": "Body language", "t": "Zooms around like a maniac", "kw": "zoomies frap running crazy circles burst energy after bath", "v": "ok", "m": "The zoomies, or frenetic random activity periods (FRAPs). Normal and healthy: a burst of pent-up energy, often after a bath, a poo or the vet.", "tip": "Let {her} run, but away from stairs, slippery floors and roads.", "say": "Couldn't tell you why. Had to be done.", "src": "cornellZoom"}, {"id": "ladder", "cat": "Body language", "t": "Turns {pos} head away or sniffs the ground when you approach", "kw": "turns away head turn looks away avoiding sniffing ground ignoring", "v": "mostly", "m": "Turning away and sudden sniffing are polite ways of saying 'I'm not a threat' or 'this is a bit much'. They're the first rungs on the 'ladder of communication' that ends with a growl or a snap.", "tip": "Notice it early and back off a little. Spotting the small signs means {she} never needs the big ones.", "say": "I'm not ignoring you. I'm managing you.", "src": "ladder"}, {"id": "bum", "cat": "With other dogs", "t": "Sniffs other dogs’ bums", "kw": "sniff bum butt bottom greeting other dogs smell", "v": "ok", "m": "It's how dogs say hello. Glands either side of the bottom carry chemical information, a bit like reading someone's name badge and their news at once.", "tip": "Let them do a quick sniff, then move on if either dog looks uncomfortable.", "say": "It's called manners. Look it up.", "src": "vcaSniff"}, {"id": "playfight", "cat": "With other dogs", "t": "Plays rough with another dog: is it play or a fight?", "kw": "rough play fighting wrestling biting neck play fight vs real fight", "v": "mostly", "m": "Healthy play is bouncy and loose, with play bows, pauses, and dogs taking turns being on top or being chased. Bigger or stronger dogs often hold back. In a real fight, bodies are stiff and one dog tries to get away.", "tip": "Watch for both dogs going back for more. If one keeps trying to leave or hide, call a break.", "say": "I let her win. Sometimes.", "src": "bekoff"}, {"id": "rollplay", "cat": "With other dogs", "t": "Rolls onto {pos} back while playing", "kw": "roll over back belly up play submission", "v": "ok", "m": "In play, rolling over is usually part of the game, not surrender. It's a way of 'self-handicapping' so dogs of different sizes can play fairly.", "tip": "Nothing to do, as long as both dogs keep coming back for more.", "say": "Strategic. Very strategic.", "src": "rollover"}, {"id": "curve", "cat": "With other dogs", "t": "Curves around other dogs instead of walking straight up", "kw": "curve arc approach sideways greeting polite other dogs", "v": "ok", "m": "Good manners. Walking in a curve, slowing down and sniffing the ground are polite approaches between dogs. Head-on approaches are more likely to cause a reaction.", "tip": "Let {her} take the curve. On narrow paths, give extra space.", "say": "Straight at someone? How rude.", "src": "bath"}, {"id": "mount", "cat": "With other dogs", "t": "Humps other dogs, toys or legs", "kw": "hump humping mounting legs toys other dogs dominance", "v": "mostly", "m": "Usually excitement, play, stress or attention-seeking, and sometimes hormones. It's very rarely about dominance. Puppies of both sexes do it in play.", "tip": "Calmly redirect {her} to something else. If it's constant, or {she} gets cross when stopped, talk to your vet, who may refer you to an accredited behaviourist.", "say": "I got carried away. It happens to the best of us.", "src": "ucdMount"}, {"id": "muzzlelick", "cat": "With other dogs", "t": "Licks other dogs’ mouths", "kw": "licks mouth other dogs face muzzle licking", "v": "ok", "m": "A friendly, appeasing gesture, mostly aimed at dogs {she} knows.", "tip": "Nothing to do, unless the other dog doesn't like it.", "say": "It's a kiss. Don't make it weird.", "src": "mariti"}, {"id": "pull", "cat": "On the lead", "t": "Pulls on the lead", "kw": "pulling lead leash walking pulls drag", "v": "mostly", "m": "Mostly learned: pulling has worked before, because it gets {her} where {she} wants to go faster. Every step forward on a tight lead rewards it.", "tip": "Stop when the lead goes tight and reward {her} when it's loose. A well-fitted harness is kinder on the neck, especially for flat-faced breeds.", "say": "The world is out there and you walk so slowly.", "src": "dtPull"}, {"id": "lunge", "cat": "On the lead", "t": "Barks and lunges at other dogs on the lead", "kw": "lunging barking reactive reactivity other dogs on lead leash aggressive", "v": "watch", "m": "Often called reactivity. It's not always aggression: {she} may be worried, frustrated, overwhelmed or in pain. On a lead {she} can't move away, so {she} makes the other dog leave instead, and it works, so it repeats.", "tip": "Create distance: cross the road or turn away before {she} reacts, and keep the lead loose. Talk to your vet or an accredited behaviourist for a training plan.", "say": null, "src": "dtReactive"}, {"id": "frustrated", "cat": "On the lead", "t": "Fine with dogs off lead, a nightmare on lead", "kw": "fine off lead bad on lead frustrated greeter wants to say hi", "v": "mostly", "m": "Some dogs who love other dogs get frustrated when the lead stops them saying hello. That frustration comes out as pulling, barking or spinning.", "tip": "Practise calm walking past dogs at a distance, with rewards, and build up slowly.", "say": "Let me go and say hi. Please. Now.", "src": "woodgreen"}, {"id": "sniff", "cat": "On the lead", "t": "Wants to sniff absolutely everything", "kw": "sniffing walks slow stops sniff everything nose", "v": "ok", "m": "Sniffing is how {she} reads the world, and it's good for {her}. In one study, dogs who did two weeks of sniffing games became more 'optimistic' than dogs who practised heelwork.", "tip": "Build sniff time into walks. A slower, sniffier walk can be as satisfying as a long one.", "say": "I'm reading the news. Give me a minute.", "src": "duranton"}, {"id": "freeze", "cat": "On the lead", "t": "Stops dead and won’t move", "kw": "stops refuses to walk plants feet stubborn won t move freeze", "v": "mostly", "m": "Usually a great smell, or something ahead that worries {her}. If {she}'s stiff and staring, {she} may be scared. Tired or hot dogs stop too.", "tip": "Check what {she}'s looking at and give {her} a moment, or change direction. If it's new, or {she} seems sore, check with your vet.", "say": null, "src": "upenn"}, {"id": "roll", "cat": "Habits and quirks", "t": "Rolls in fox poo and other disgusting things", "kw": "roll rolling fox poo smelly dead things stink", "v": "ok", "m": "Nobody knows for sure. Theories include masking {pos} own scent or carrying news home, but it may simply be that {she} enjoys it.", "tip": "Keep {her} close where foxes are about. For fox poo, a dog shampoo and patience.", "say": "I smell incredible. You wouldn't understand.", "src": "akcRoll"}, {"id": "tail", "cat": "Habits and quirks", "t": "Chases {pos} tail", "kw": "tail chasing spinning circles", "v": "mostly", "m": "An occasional chase in play is normal. Chasing that's frequent, hard to interrupt or causes injury can be a compulsive behaviour, seen most in Bull Terriers and German Shepherds and usually starting at 3–6 months old.", "tip": "If it's frequent or you can't easily distract {her}, talk to your vet.", "say": "It keeps following me.", "src": "tiira"}, {"id": "paws", "cat": "Habits and quirks", "t": "Licks or chews {pos} paws", "kw": "licking paws chewing feet itchy allergies", "v": "mostly", "m": "A bit of paw licking is normal grooming. Constant licking is often allergies or parasites, but can also be an injury, boredom or stress.", "tip": "If it's frequent, or the paws are red, swollen or sore, call your vet.", "say": "Self-care. Look it up.", "src": "pdsaPaw"}, {"id": "noise", "cat": "Habits and quirks", "t": "Shakes, hides or clings to you at bangs and fireworks", "kw": "fireworks thunder noise fear shaking trembling hiding scared bangs", "v": "watch", "m": "Noise fear is very common: about half of dogs in one large study showed fear of fireworks, mostly starting in their first year. Owners often miss signs like trembling, hiding or seeking people.", "tip": "Let {her} hide and come to you for comfort, and keep doors closed. Talk to your vet well before firework season about help and medication.", "say": null, "src": "riemer"}, {"id": "revsneeze", "cat": "Habits and quirks", "t": "Snorts loudly, like a sneeze in reverse", "kw": "reverse sneeze sneezing snorting honking inhaling", "v": "mostly", "m": "A reverse sneeze: {she} rapidly sucks air in through the nose. It sounds alarming but is nearly always harmless, and more common in small and flat-faced breeds.", "tip": "Stay calm and let it pass. If it's frequent, or {she} seems unwell between episodes, tell your vet.", "say": "Excuse me. That was dignified.", "src": "pdsaRev"}, {"id": "snore", "cat": "Health flags", "t": "Snores, snorts or breathes noisily (flat-faced breeds)", "kw": "snoring snorting noisy breathing french bulldog pug bulldog boas flat faced", "v": "vet", "m": "Dogs with healthy airways breathe quietly. In flat-faced breeds like French Bulldogs and Pugs, snoring or noisy breathing at rest or on light exercise is a sign the airway is narrowed (BOAS). It's common in these breeds, but not normal or healthy.", "tip": "Mention it to your vet, even if it seems normal for the breed. Breathing problems usually get worse with age, and treatment can help. Avoid heat and overexertion.", "say": null, "src": "rvcNoisy"}, {"id": "pant", "cat": "Health flags", "t": "Pants when {she}’s resting and not hot", "kw": "panting at rest heavy breathing not hot", "v": "vet", "m": "A relaxed dog shouldn't be panting. With no obvious cause, it can mean pain, stress or illness.", "tip": "If {she}'s struggling to breathe, has pale or blue gums, or collapses, call a vet now. Otherwise book a check-up.", "say": null, "src": "pdsaPant"}, {"id": "drink", "cat": "Health flags", "t": "Drinks a lot more than usual", "kw": "drinking more thirsty water bowl peeing more", "v": "vet", "m": "Unless it's hot or {she}'s been busy, drinking more than usual can be an early sign of illness.", "tip": "Use the water log to see how much more, and mention it to your vet.", "say": null, "src": "akcSigns"}, {"id": "head", "cat": "Health flags", "t": "Presses {pos} head against a wall or corner", "kw": "head pressing pushing head wall corner furniture", "v": "now", "m": "Pressing the head into a wall, corner or furniture for no reason is usually a sign of a neurological problem. It's different from pushing {pos} head into you for a cuddle, which is affection.", "tip": "Contact your vet straight away.", "say": null, "src": "petmdHead"}];
const BSRC = {"vcaKick": ["VCA Animal Hospitals", "https://vcahospitals.com/resources/behavior-dog/why-dogs-kick-grass-after-nature-calls"], "akcKick": ["American Kennel Club", "https://www.akc.org/expert-advice/lifestyle/why-does-my-dog-kick-the-dirt-after-he-goes-to-the-bathroom/"], "hart2013": ["Hart et al. 2013, Frontiers in Zoology", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3882779/"], "hart2018": ["Hart et al. 2018, Veterinary Medicine and Science", "https://pmc.ncbi.nlm.nih.gov/articles/PMC5980124/"], "sueda": ["Sueda, Hart & Cliff 2008, Applied Animal Behaviour Science", "https://agris.fao.org/search/en/records/65de42de7c7033e84bea5ee4"], "pdsaScoot": ["PDSA", "https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/symptoms/scooting-in-dogs"], "rvcDia": ["Royal Veterinary College VetCompass, 2025", "https://www.rvc.ac.uk/vetcompass/news/new-rvc-study-gets-to-the-bottom-of-what-causes-doggy-diarrhoea"], "cornellZoom": ["Cornell Riney Canine Health Center", "https://www.vet.cornell.edu/departments/riney-canine-health-center/canine-health-information/what-are-zoomies"], "pdsaRev": ["PDSA", "https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/reverse-sneezing-in-dogs"], "petmdHead": ["PetMD", "https://www.petmd.com/dog/symptom/head-pressing-in-dogs"], "duranton": ["Duranton & Horowitz 2019, Applied Animal Behaviour Science", "https://caninewelfare.centers.purdue.edu/resource/let-me-sniff-nosework-induces-positive-judgment-bias-in-pet-dogs"], "akcPlay": ["American Kennel Club", "https://www.akc.org/expert-advice/training/dogs-playing-or-fighting/"], "bekoff": ["Marc Bekoff, Psychology Today", "https://www.psychologytoday.com/us/blog/animal-emotions/201709/the-power-play-dogs-just-want-have-fun"], "rollover": ["Scientific American", "https://www.scientificamerican.com/blog/dog-spies/why-do-dogs-roll-over-during-play/"], "appease": ["Animal Cognition, 2023: appeasement signals study", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10066101/"], "mariti": ["Mariti et al., calming signals pilot study", "https://mun.ca/serg/CalmingsignalsArticle1.pdf"], "ladder": ["PDSA: the ladder of communication", "https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/puppies-dogs/canine-ladder-of-communication"], "akcGrowl": ["American Kennel Club", "https://www.akc.org/expert-advice/training/why-dogs-growl-and-how-to-handle-it/"], "akcWarn": ["American Kennel Club", "https://www.akc.org/expert-advice/training/common-behavior-issues/warning-signs-aggressive-dog-fight-bite-barking/"], "upenn": ["Penn Vet", "https://www.vet.upenn.edu/wp-content/uploads/2024/12/dogbodylanguagebasics-pdf.pdf"], "dtReactive": ["Dogs Trust", "https://www.dogstrust.org.uk/dog-advice/training/unwanted-behaviours/reactive-dog"], "dtPull": ["Dogs Trust", "https://www.dogstrust.org.uk/dog-advice/training/unwanted-behaviours/pulling-on-lead"], "aspcaLead": ["ASPCA", "https://www.aspcapro.org/sites/default/files/aspca-reactive-dogs-on-leash.pdf"], "woodgreen": ["Woodgreen Pets Charity", "https://woodgreen.org.uk/pet-advice/dog/ask-the-experts-a-training-guide-for-reactive-dog-owners/"], "bath": ["Bath Cats & Dogs Home", "https://www.bathcatsanddogshome.org.uk/pet-care-advice/passing-other-dogs-without-the-drama"], "camBoas": ["University of Cambridge BOAS Research Group", "https://www.vet.cam.ac.uk/boas/about-boas/recognition-diagnosis"], "rvcNoisy": ["Royal Veterinary College and ICECDogs, 2025", "https://www.rvc.ac.uk/Media/Default/Press%20Release/250711%20ICECDOgs%20Position%20-%20Noisy%20breathing.pdf"], "ucdMount": ["UC Davis School of Veterinary Medicine", "https://healthtopics.vetmed.ucdavis.edu/node/1066"], "pdsaHump": ["PDSA", "https://pdsa.org.uk/pet-help-and-advice/pet-health-hub/symptoms/humping-behaviour-in-dogs"], "quaranta": ["Quaranta et al. 2007 and Siniscalchi et al. 2013, Current Biology", "https://pubmed.ncbi.nlm.nih.gov/24184108/"], "pdsaPaw": ["PDSA", "https://pdsa.org.uk/what-we-do/blog/vet-qa-why-is-my-dog-bitinglicking-their-paws"], "akcRoll": ["American Kennel Club", "https://www.akc.org/expert-advice/lifestyle/why-dogs-roll-smelly-stuff/"], "tiira": ["Tiira et al. 2012, PLoS ONE", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3406045/"], "riemer": ["Riemer 2019, PLoS ONE", "https://pubmed.ncbi.nlm.nih.gov/31490926/"], "blackwell": ["Blackwell et al. 2013, University of Bristol", "https://www.bristol.ac.uk/news/2013/9152.html"], "vcaSniff": ["VCA Animal Hospitals", "https://vcahospitals.com/know-your-pet/why-dogs-sniff-butts"], "pdsaPant": ["PDSA", "https://pdsa.org.uk/what-we-do/blog/vet-qa-is-my-dog-is-panting-too-much"], "akcSigns": ["American Kennel Club", "https://www.akc.org/articles/5-surprising-signs-your-pet-might-need-to-see-a-vet"], "hackles": ["Adopt-a-Pet", "https://www.adoptapet.com/blog/behavior-training/aggressive-dog-body-language"]};

const BV = { ok: 'Normal', mostly: 'Usually normal', watch: 'Keep an eye on it', vet: 'Check with your vet', now: 'Vet now' };
const BREATH_IDS = ['snore', 'pant', 'revsneeze', 'pull'];
let bhCat = '';
const bhFill = (s, d) => { const P = pron(d); return s.replace(/\{she\}/g, P.subj).replace(/\{Subj\}/g, P.Subj).replace(/\{her\}/g, P.obj).replace(/\{pos\}/g, P.pos).replace(/\{name\}/g, d.name); };
function openBehav(id) {
  const d = activeDog(); if (!d) return; bhCat = ''; $('bhQ').value = '';
  $('bhTitle').textContent = `Why does ${d.name} do that?`; paintBehav(id); openSheetById('bhSheet');
  if (id) setTimeout(() => { const r = $('bhList').querySelector(`[data-bh="${id}"]`); if (r) r.scrollIntoView({ block: 'center' }); }, 350);
}
function paintBehav(openId) {
  const d = activeDog(), q = $('bhQ').value.trim().toLowerCase(), brachy = needsOf(d).brachy, cats = [...new Set(BHV.map(b => b.cat))];
  $('bhCats').innerHTML = [['', 'All'], ...cats.map(c => [c, c])].map(([v, l]) => `<button type="button" class="${bhCat === v ? 'on' : ''}" data-bhc="${esc(v)}">${esc(l)}</button>`).join('');
  const words = q.split(/\s+/).filter(Boolean);
  let L = BHV.filter(b => (!bhCat || b.cat === bhCat) && (!words.length || words.every(w => (b.t + ' ' + b.kw + ' ' + b.cat).toLowerCase().includes(w))));
  if (brachy && !q && !bhCat) L = [...BREATH_IDS.map(i => L.find(b => b.id === i)).filter(Boolean), ...L.filter(b => !BREATH_IDS.includes(b.id))];
  $('bhList').innerHTML = L.length ? L.map(b => { const s = BSRC[b.src] || ['', ''], hl = brachy && BREATH_IDS.includes(b.id);
    return `<details class="bhrow${hl ? ' breed' : ''}" data-bh="${b.id}"${b.id === openId ? ' open' : ''}><summary><span><b>${esc(bhFill(b.t, d))}</b>${hl ? `<small class="bhbreed">Important for flat-faced breeds</small>` : ''}</span><em class="bhv ${b.v}">${BV[b.v]}</em></summary>
      <div class="bhbody"><p>${esc(bhFill(b.m, d))}</p><div class="bhdo"><b>What to do</b><p>${esc(bhFill(b.tip, d))}</p></div>${BH_PROG[b.id] ? `<button type="button" class="btn dark bhprog" data-prog="${BH_PROG[b.id]}">Start the ${esc(PROGS.find(p => p.id === BH_PROG[b.id]).t.toLowerCase())} programme</button>` : ''}${b.say ? `<p class="bhsay">“${esc(b.say)}”</p>` : ''}<span class="bhsrc">Source: <a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a></span></div></details>`; }).join('')
    : `<div class="bhempty">Nothing matches “${esc(q)}”. Try a simpler word, like “grass” or “lead”. If it's new or worrying you, call your vet.</div>`;
}
$('bhQ').addEventListener('input', () => paintBehav());
document.addEventListener('click', e => { const t = e.target; if (!t.closest) return; if (t.closest('[data-bguide]')) { openBehav(); return; } const c = t.closest('[data-bhc]'); if (c) { bhCat = c.dataset.bhc; paintBehav(); } });


/* ---------- Normal for her: this week against her own last five weeks ---------- */
const NRM = [
  // key, label, unit, value per day from that day's entries, when to include, direction that's a concern
  ['walks', 'Walks', '', E => E.filter(x => x.k === 'walk').length, 'down'],
  ['walkMin', 'Walking time', 'min', E => E.filter(x => x.k === 'walk').reduce((s, x) => s + (x.dur || 0), 0), 'down'],
  ['km', 'Distance walked', 'km', E => E.filter(x => x.k === 'walk').reduce((s, x) => s + (x.dist || 0), 0), 'down'],
  ['play', 'Play', 'min', E => E.filter(x => x.k === 'play').reduce((s, x) => s + (x.dur || 0), 0), 'down'],
  ['food', 'Main meals', 'g', E => E.filter(x => x.k === 'meal' && x.what !== 'Treat' && x.what !== 'Chew').reduce((s, x) => s + (x.g || 0), 0), 'both'],
  ['treats', 'Treats', '', E => E.filter(x => x.k === 'meal' && x.what === 'Treat').length, 'up'],
  ['poos', 'Poos', '', E => E.filter(x => x.k === 'potty' && x.poo).length, 'both'],
  ['pees', 'Pees', '', E => E.filter(x => x.k === 'potty' && x.pee).length, 'both']
];
const NRM_MIN = { walks: .5, walkMin: 10, km: .5, play: 5, food: 25, treats: 1, poos: .5, pees: .7 };
const meanOf = v => v.reduce((s, x) => s + x, 0) / (v.length || 1), sdevOf = v => { const m = meanOf(v); return Math.sqrt(meanOf(v.map(x => (x - m) ** 2))); };
const fmtNr = (v, u) => u === 'km' ? v.toFixed(1) : u === 'g' ? String(Math.round(v / 5) * 5) : v >= 10 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toString();
function normalFor(d) {
  const c = careOf(d), t0 = day0(Date.now()), byDay = {};
  for (const x of c.log) { if (x.t >= t0 || x.t < t0 - 42 * DAY) continue; (byDay[ymd(x.t)] = byDay[ymd(x.t)] || []).push(x); }
  // only days with something logged count, so a forgotten day doesn't read as a quiet one
  const days = Object.keys(byDay), base = days.filter(k => new Date(k).getTime() < t0 - 7 * DAY - 12 * 3600e3), rec = days.filter(k => new Date(k).getTime() >= t0 - 7 * DAY - 12 * 3600e3);
  const out = { base: base.length, rec: rec.length, rows: [] };
  if (base.length < 14 || rec.length < 4) return out;
  const usedIn = (k, f) => days.filter(dk => f(byDay[dk]) > 0).length;
  for (const [k, l, u, f, dir] of NRM) {
    const B = base.map(dk => f(byDay[dk])), R = rec.map(dk => f(byDay[dk])), on = B.filter(v => v > 0).length;
    if (k === 'km' && c.log.filter(x => x.k === 'walk' && x.dist).length < c.log.filter(x => x.k === 'walk').length * .5) continue;
    if (k === 'walkMin' && c.log.filter(x => x.k === 'walk' && x.dur).length < c.log.filter(x => x.k === 'walk').length * .5) continue;
    if (['play', 'food', 'pees'].includes(k) ? on < base.length * .5 : ['treats'].includes(k) ? on < 5 : on < base.length * .3) continue;
    const m = meanOf(B), s = sdevOf(B), r = meanOf(R), se = Math.max(s / Math.sqrt(R.length), m * .05, .05), z = (r - m) / se, rel = m ? (r - m) / m : 0;
    const moved = Math.abs(rel) >= .3 && Math.abs(z) >= 2 && Math.abs(r - m) >= NRM_MIN[k];
    const way = r > m ? 'up' : 'down', concern = moved && (dir === 'both' || dir === way);
    out.rows.push({ k, l, u, m, r, rel, moved, way, concern });
  }
  // poo quality and mood are shares, not counts
  const sc = (lo, hi) => c.log.filter(x => x.k === 'potty' && x.poo && x.stool && x.t >= lo && x.t < hi);
  { const B = sc(t0 - 42 * DAY, t0 - 7 * DAY), R = sc(t0 - 7 * DAY, t0); if (B.length >= 8 && R.length >= 3) { const bad = v => v.filter(x => x.stool !== 'ideal').length / v.length, m = bad(B), r = bad(R), moved = r - m >= .25 && r >= .4; out.rows.push({ k: 'stool', l: 'Less-than-ideal poos', u: '%', m: m * 100, r: r * 100, rel: r - m, moved, way: r > m ? 'up' : 'down', concern: moved }); } }
  { const UN = ['anxious', 'fearful', 'appeasing', 'uncomfortable', 'frustrated', 'warning'], rs = S.readings.filter(x => x.dogId ? x.dogId === d.id : true), B = rs.filter(x => x.t >= t0 - 42 * DAY && x.t < t0 - 7 * DAY), R = rs.filter(x => x.t >= t0 - 7 * DAY);
    if (B.length >= 8 && R.length >= 3) { const sh = v => v.filter(x => UN.includes(x.state)).length / v.length, m = sh(B), r = sh(R), moved = r - m >= .25 && r >= .4; out.rows.push({ k: 'mood', l: 'Uneasy readings', u: '%', m: m * 100, r: r * 100, rel: r - m, moved, way: r > m ? 'up' : 'down', concern: moved }); } }
  return out;
}
const NRM_TXT = {
  walks: ['Walking less than usual', 'Bad weather or a busy week? If {she} seems less keen, stiff or tired, mention it to your vet.'],
  walkMin: ['Shorter walks than usual', 'Bad weather or a busy week? If {she} seems less keen, stiff or tired, mention it to your vet.'],
  km: ['Covering less ground than usual', 'If {she}\'s slowing down or lagging behind, that can be pain or tiredness worth a vet check.'],
  play: ['Playing less than usual', 'Less interest in play can be boredom, weather or feeling under the weather. Watch for other changes.'],
  food: ['Eating a different amount', 'A change in appetite is one of the earliest signs that something\'s up. If {she}\'s eating less for more than a day or two, call your vet.'],
  treats: ['More treats than usual', 'Treats should stay under about 10% of the day\'s food.'],
  poos: ['Pooing a different amount', 'A change in how often {she} goes can follow a food change, scavenging or stress. Look at the consistency too.'],
  pees: ['Peeing a different amount', 'Peeing a lot more can go with drinking more, which is worth a vet check if it carries on.'],
  stool: ['More soft or runny poos than usual', 'Usually food, scavenging or stress. Blood, or several runny poos in a day or two, is worth a call to your vet.'],
  mood: ['More uneasy readings than usual', 'Look for what\'s changed in {her} routine. Unease that comes with other changes can meanOf discomfort.']
};
function normalFlags(d) {
  const N = normalFor(d), P = pron(d), fill = s => s.replace(/\{she\}/g, P.subj).replace(/\{her\}/g, P.obj);
  return N.rows.filter(r => r.concern).map(r => ({ id: 'base-' + r.k, lvl: (r.k === 'food' && r.way === 'down') || r.k === 'stool' ? 'warn' : 'info', ic: { walks: 'walk', walkMin: 'walk', km: 'walk', play: 'play', food: 'meal', treats: 'meal', poos: 'potty', pees: 'potty', stool: 'potty', mood: 'health' }[r.k],
    title: fill(NRM_TXT[r.k][0]).replace('usual', `usual for ${d.name}`), sum: `${r.u === '%' ? `${Math.round(r.r)}%` : `${fmtNr(r.r, r.u)}${r.u ? ' ' + r.u : ''} a day`} this week, against ${P.pos} usual ${r.u === '%' ? `${Math.round(r.m)}%` : fmtNr(r.m, r.u) + (r.u ? ' ' + r.u : '')}.`,
    what: `Compared with ${d.name}'s own last five weeks, not a general rule, and only on days you logged something. ${fill(NRM_TXT[r.k][1])}`, todo: ['Keep logging this week so the picture is clear.', 'Note anything else that\'s different: energy, appetite, sleep, mood.'], vet: '', src: ['akcOff'] }));
}
function renderNormal(d) { paintCareHero(d); }

/* ---------- Daily dog lesson: one question a day, from the behaviour guide ---------- */
const LESSONS = [{"id": "kick", "q": "{name} scrapes the grass with {pos} back legs after a poo. What's {she} doing?", "a": "Spreading {pos} scent from glands in {pos} paws", "w": ["Trying to cover the poo, like a cat", "Cleaning mud off {pos} feet"]}, {"id": "bow", "q": "Another dog drops {pos} front end down with {pos} bum in the air. What does it mean?", "a": "An invitation to play", "w": ["A warning to back off", "{Subj}'s stretching a sore back"]}, {"id": "lick", "q": "{name} licks {pos} lips and yawns while you hug {her}. {Subj}'s not hungry or tired. What's likely going on?", "a": "{Subj}'s a bit uncomfortable with the hug", "w": ["{Subj}'s about to fall asleep", "{Subj} wants a treat"]}, {"id": "whale", "q": "{name} goes still, stares hard, and the whites of {pos} eyes show. What should you do?", "a": "Stop and give {her} space", "w": ["Keep going so {she} gets used to it", "Tell {her} off for being rude"]}, {"id": "growl", "q": "{name} growls when someone reaches for {pos} chew. What's the best response?", "a": "Work out why, and give space. Don't punish the growl", "w": ["Tell {her} off so {she} learns not to growl", "Ignore it; growls never matter"]}, {"id": "wag", "q": "A dog's tail is wagging high and stiffly, and its body is rigid. What does that tell you?", "a": "The dog is tense. Give it space", "w": ["The dog is happy to see you", "The dog is tired"]}, {"id": "zoom", "q": "{name} suddenly races around the house after a bath. Is it a problem?", "a": "No. Zoomies are normal; just keep {her} off slippery floors", "w": ["Yes. {Subj} needs to see a vet", "Yes. It means {she}'s angry about the bath"]}, {"id": "poo", "q": "{name} eats another dog's poo. Roughly how common is frequent poo-eating?", "a": "About 1 in 6 dogs", "w": ["About 1 in 100 dogs", "Almost every dog"]}, {"id": "grass", "q": "{name} eats grass on walks. What does research suggest?", "a": "It's common and usually not because {she}'s ill", "w": ["{Subj} always does it to make {her}self sick", "It means {she} needs more fibre"]}, {"id": "scoot", "q": "{name} drags {pos} bum along the carpet. What's the most likely reason?", "a": "Something's itchy or sore back there, often the anal glands", "w": ["{Subj}'s marking {pos} territory", "It's a way of saying sorry"]}, {"id": "circle", "q": "Dogs often turn in circles before they poo. In one study, which way did they prefer to face on calm days?", "a": "North–south", "w": ["East–west", "Towards their owner"]}, {"id": "bum", "q": "Why do dogs sniff each other's bums when they meet?", "a": "It's how they say hello and pick up information", "w": ["It's a sign one dog is dominant", "They're checking for fleas"]}, {"id": "playfight", "q": "Two dogs are wrestling and growling. Which sign best tells you it's still play?", "a": "They take turns being on top or chasing", "w": ["One dog keeps trying to get away", "Both bodies are stiff and still"]}, {"id": "rollplay", "q": "In play, a bigger dog rolls onto its back for a smaller one. Why?", "a": "To keep the game fair for the smaller dog", "w": ["Because it's scared of the smaller dog", "Because it's tired"]}, {"id": "curve", "q": "Which is the more polite way for a dog to approach another dog?", "a": "In a curve, with a sniff of the ground", "w": ["Straight on, head up, staring", "At a run, to say hello quickly"]}, {"id": "mount", "q": "{name} humps a visitor's leg. What's the most likely reason?", "a": "Excitement or stress", "w": ["{Subj}'s trying to dominate them", "{Subj}'s too hot"]}, {"id": "pull", "q": "Why do most dogs pull on the lead?", "a": "Pulling has worked before: it gets them there faster", "w": ["They're trying to be the leader", "The lead is too long"]}, {"id": "lunge", "q": "{name} barks and lunges at dogs on the lead. What usually helps most?", "a": "Create distance early and keep the lead loose", "w": ["Pull {her} back hard each time", "Walk straight past at close range so {she} gets used to it"]}, {"id": "frustrated", "q": "{name} loves dogs off the lead but barks and spins at them on the lead. Why might that be?", "a": "Frustration at not being able to say hello", "w": ["{Subj}'s secretly scared of all dogs", "{Subj}'s bored of walks"]}, {"id": "sniff", "q": "A two-week study gave dogs sniffing games. What happened?", "a": "They became more 'optimistic' in a test", "w": ["They pulled more on the lead", "Nothing changed"]}, {"id": "roll", "q": "Why do dogs roll in fox poo?", "a": "Nobody knows for sure", "w": ["To cool down", "Because they're ill"]}, {"id": "tail", "q": "When does tail chasing become something to ask your vet about?", "a": "When it's frequent or hard to interrupt", "w": ["Any time it happens", "Never; it's always play"]}, {"id": "paws", "q": "{name} licks {pos} paws now and then after walks. Is it a worry?", "a": "Usually not. Constant licking or red, sore paws is", "w": ["Yes, always see a vet", "Yes, it means {she}'s hungry"]}, {"id": "noise", "q": "About how many dogs showed fear of fireworks in one large study?", "a": "About half", "w": ["About 1 in 20", "Almost none"]}, {"id": "revsneeze", "q": "{name} makes loud snorting gasps, like a sneeze backwards, then is fine. What is it?", "a": "A reverse sneeze, nearly always harmless", "w": ["A heart attack", "Hiccups"]}, {"id": "snore", "q": "A flat-faced dog snores and breathes noisily while awake and resting. Is that normal for the breed?", "a": "No. It's a sign of a narrowed airway worth telling the vet", "w": ["Yes, all flat-faced dogs sound like that", "Only if {she}'s overweight"]}, {"id": "pant", "q": "{name} is panting while resting in a cool room. What should you think?", "a": "It's worth a vet check, as it can meanOf pain or illness", "w": ["{Subj}'s just happy", "{Subj} needs a walk"]}, {"id": "head", "q": "A dog presses its head into a wall or corner for no reason. What should you do?", "a": "Call the vet straight away", "w": ["Give it a cuddle; it wants attention", "Nothing; dogs do this when sleepy"]}, {"id": "ladder", "q": "{name} turns {pos} head away and suddenly sniffs the floor as a stranger leans over {her}. What does it mean?", "a": "{Subj}'s politely saying 'this is a bit much'", "w": ["{Subj}'s found a crumb", "{Subj}'s being rude"]}, {"id": "scav", "q": "Scavenging on walks is one of the most common suspected causes of what?", "a": "Sudden diarrhoea", "w": ["Ear infections", "Itchy skin"]}];

const lesFill = (s, d) => { const P = pron(d); return s.replace(/\{name\}/g, d.name).replace(/\{she\}/g, P.subj).replace(/\{Subj\}/g, P.Subj).replace(/\{her\}/g, P.obj).replace(/\{pos\}/g, P.pos); };
function lesState() { return store.get('lesson', { seen: {}, streak: 0, last: '', best: 0, n: 0, right: 0 }); }
function lesToday() {
  const s = lesState(), today = ymd(Date.now());
  if (s.today && s.today.day === today) return s.today;
  // wrong answers come back after three days; otherwise the next one not seen yet
  const due = LESSONS.filter(l => s.seen[l.id] && !s.seen[l.id].ok && Date.now() - s.seen[l.id].t > 3 * DAY), fresh = LESSONS.filter(l => !s.seen[l.id]);
  const pool = due.length ? due : fresh.length ? fresh : LESSONS.slice().sort((x, y) => (s.seen[x.id].t || 0) - (s.seen[y.id].t || 0));
  const l = pool[0], seed = (today.split('-').join('') * 7) % 3, opts = [l.a, ...l.w]; const order = [[0, 1, 2], [1, 0, 2], [2, 1, 0]][seed];
  s.today = { day: today, id: l.id, order, pick: null }; store.set('lesson', s); return s.today;
}
function renderLesson() {
  const box = $('hLesson'), d = activeDog(); if (!box) return; if (!d) { box.hidden = true; return; }
  const s = lesState(), T = lesToday(), l = LESSONS.find(x => x.id === T.id); if (!l) { box.hidden = true; return; }
  const opts = [l.a, ...l.w], live = s.last === ymd(Date.now()) || s.last === ymd(Date.now() - DAY), streak = live ? s.streak : 0;
  box.hidden = false;
  const head = `<div class="head"><h3 style="margin:0">Today's dog lesson</h3><small>${streak ? `${streak}-day streak` : s.n ? `${s.n} done` : ''}</small></div>`;
  if (T.pick == null) { box.innerHTML = head + `<p class="lesq">${esc(lesFill(l.q, d))}</p><div class="lesopts">${T.order.map(i => `<button type="button" data-les="${i}">${esc(lesFill(opts[i], d))}</button>`).join('')}</div>`; return; }
  const b = BHV.find(x => x.id === l.id), ok = T.pick === 0;
  box.innerHTML = head + `<p class="lesq">${esc(lesFill(l.q, d))}</p><div class="lesopts">${T.order.map(i => `<button type="button" disabled class="${i === 0 ? 'right' : i === T.pick ? 'wrong' : ''}">${esc(lesFill(opts[i], d))}</button>`).join('')}</div>
    <div class="lesres"><b>${ok ? pick(['Spot on.', 'Correct. Annie\'s impressed.'.replace('Annie', esc(d.name)), 'Nailed it.']) : 'Not quite.'}${ok ? ' +5 bones' : ' +2 bones for trying'}</b>${b ? esc(bhFill(b.m, d)) : ''}</div>
    <div class="lesacts"><button type="button" class="btn" data-lesmore="${esc(l.id)}">Read more</button><span class="small muted" style="align-self:center">Next lesson tomorrow</span></div>`;
}
document.addEventListener('click', e => {
  const t = e.target; if (!t.closest) return;
  const o = t.closest('[data-les]'); if (o) { const d = activeDog(), s = lesState(), T = lesToday(); if (T.pick != null) return; const i = +o.dataset.les, ok = i === 0, today = ymd(Date.now());
    T.pick = i; s.today = T; s.seen[T.id] = { t: Date.now(), ok }; s.n = (s.n || 0) + 1; if (ok) s.right = (s.right || 0) + 1;
    if (s.last !== today) { s.streak = s.last === ymd(Date.now() - DAY) ? (s.streak || 0) + 1 : 1; s.last = today; s.best = Math.max(s.best || 0, s.streak); }
    store.set('lesson', s); d.prog = d.prog || { best: {}, seen: {} }; d.prog.fb = (d.prog.fb || 0) + (ok ? 5 : 2); Store.saveDog(d).catch(() => {});
    haptic(ok ? 14 : [8, 40, 8]); sfx(ok ? 'chime' : 'tick'); renderLesson(); return; }
  const m = t.closest('[data-lesmore]'); if (m) { openBehav(m.dataset.lesmore); return; }
});

/* ---------- Wrapped: her year, Spotify-style ---------- */
// totals for months that have dropped out of the 60-day log
function rollMonths(c, old) {
  if (!old.length) return; c.mon = c.mon || {};
  for (const x of old) { const k = ymd(x.t).slice(0, 7), M = c.mon[k] || (c.mon[k] = { w: 0, km: 0, min: 0, poo: 0, meal: 0, play: 0, pd: [0, 0, 0, 0], lw: null });
    if (x.k === 'walk') { M.w++; M.km += x.dist || 0; M.min += x.dur || 0; const h = new Date(x.t).getHours(); M.pd[h < 12 ? 0 : h < 17 ? 1 : h < 21 ? 2 : 3]++; if (x.dist && (!M.lw || x.dist > M.lw.km)) M.lw = { km: x.dist, min: x.dur || 0, t: x.t }; }
    else if (x.k === 'potty' && x.poo) M.poo++; else if (x.k === 'meal') M.meal++; else if (x.k === 'play') M.play += x.dur || 0; }
}
function wrapYear() { const n = new Date(); return n.getMonth() === 0 && n.getDate() <= 14 ? n.getFullYear() - 1 : n.getFullYear(); }
function wrapData(d, Y) {
  const c = careOf(d), y = String(Y), M = {};
  for (const [k, v] of Object.entries(c.mon || {})) if (k.startsWith(y)) M[k] = JSON.parse(JSON.stringify(v));
  rollMonthsInto(M, c.log.filter(x => new Date(x.t).getFullYear() === Y));
  const months = Object.entries(M), sum = f => months.reduce((s, [, v]) => s + f(v), 0);
  const W = { Y, walks: sum(v => v.w), km: sum(v => v.km), min: sum(v => v.min), poo: sum(v => v.poo), meal: sum(v => v.meal), play: sum(v => v.play), pd: [0, 1, 2, 3].map(i => sum(v => v.pd[i])) };
  W.topMonth = months.slice().sort((a, b) => b[1].w - a[1].w)[0]; W.lw = months.map(([, v]) => v.lw).filter(Boolean).sort((a, b) => b.km - a.km)[0] || null;
  const A = albumOf(d).filter(p => new Date(p.t).getFullYear() === Y), pl = {}; for (const p of A) if (p.place) pl[p.place] = (pl[p.place] || 0) + 1;
  W.photos = A.length; W.places = Object.entries(pl).sort((a, b) => b[1] - a[1]).slice(0, 3); W.bestPhoto = A[0] || null;
  const rs = S.readings.filter(r => new Date(r.t).getFullYear() === Y), st = {}; for (const r of rs) if (r.state_label) { const k = r.state_label.toLowerCase(); st[k] = (st[k] || 0) + 1; }
  W.reads = rs.length; W.topMoods = Object.entries(st).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const ms = d.ms || {}; W.ms = Object.values(ms).filter(t => new Date(t).getFullYear() === Y).length;
  W.finds = Object.keys((d.prog && d.prog.finds) || {}).length; W.les = lesState().right || 0;
  return W;
}
function rollMonthsInto(M, list) { const c = { mon: M }; rollMonths(c, list); }
const PD = ['morning', 'afternoon', 'evening', 'night'];
function wrapSlides(d) {
  const W = wrapData(d, wrapYear()), P = pron(d), N = esc(d.name), S2 = [], hrs = Math.round(W.min / 60), art = `<div class="dogart">${dressedSVG(d)}</div>`;
  S2.push(`${art}<p class="k">${W.Y}</p><p class="t">${N}, wrapped.</p><p class="say">“Put together by me. Obviously.”</p>`);
  if (W.walks) S2.push(`<p class="k">This year ${N} went on</p><p class="big">${W.walks}</p><p class="bigl">walks${W.km >= 1 ? `, ${W.km.toFixed(W.km < 100 ? 1 : 0)} km` : ''}</p><p class="p">${hrs ? `That's ${hrs} hours out together.` : ''}${W.km >= 42.2 ? ` Or ${(W.km / 42.195).toFixed(1)} marathons, on legs this size.` : ''}</p><p class="say">“${W.km >= 300 ? 'I am basically an athlete now.' : 'Every lamppost, personally inspected.'}”</p>`);
  if (W.walks >= 5) { const i = W.pd.indexOf(Math.max(...W.pd)), tm = W.topMonth; S2.push(`<p class="k">${N} is a</p><p class="t">${cap(PD[i])} dog</p><p class="p">${Math.round(W.pd[i] / W.walks * 100)}% of ${P.pos} walks were in the ${PD[i]}.${tm ? ` Busiest month: ${new Date(tm[0] + '-01').toLocaleDateString(undefined, { month: 'long' })}, with ${tm[1].w} walks.` : ''}${W.lw ? ` Longest walk: ${W.lw.km.toFixed(1)} km on ${fmtDate(W.lw.t)}.` : ''}</p><p class="say">“${i === 0 ? 'Early bird gets the best smells.' : i === 3 ? 'Night patrol. Someone has to.' : 'I like to ease into the day.'}”</p>`); }
  if (W.photos) { const ph = W.bestPhoto && PICS[W.bestPhoto.id] && PICS[W.bestPhoto.id].th; S2.push(`${ph ? `<img class="photo" src="${esc(ph)}" alt="">` : ''}<p class="k">You took</p><p class="big">${W.photos}</p><p class="bigl">photo${W.photos > 1 ? 's' : ''} of ${N}</p>${W.places.length ? `<ul class="list">${W.places.map(([p, n]) => `<li>${esc(p)}<span>${n}</span></li>`).join('')}</ul>` : ''}<p class="say">“The camera loves me. Can't blame it.”</p>`); }
  if (W.poo) S2.push(`<p class="k">Logged with great care</p><p class="big">${W.poo}</p><p class="bigl">poos</p><p class="say">“Each one a masterpiece. You're welcome.”</p>`);
  if (W.reads) S2.push(`<p class="k">You asked what ${N} was thinking</p><p class="big">${W.reads}</p><p class="bigl">time${W.reads > 1 ? 's' : ''}</p>${W.topMoods.length ? `<ul class="list">${W.topMoods.map(([m, n]) => `<li>${esc(cap(m))}<span>${n}</span></li>`).join('')}</ul>` : ''}<p class="say">“Still not telling you everything.”</p>`);
  if (d.profile && d.profile.archetype) S2.push(`${art}<p class="k">After all that, ${N} is</p><p class="t">${esc(d.profile.archetype)}</p><p class="p">${W.ms ? `${W.ms} milestone${W.ms > 1 ? 's' : ''} this year. ` : ''}${W.finds ? `${W.finds} walk finds in the stash.` : ''}</p>`);
  const pl = (n, o, m) => +n === 1 ? o : m, g = [[W.walks, pl(W.walks, 'walk', 'walks')], [W.km >= 1 ? W.km.toFixed(0) : 0, 'km'], [W.photos, pl(W.photos, 'photo', 'photos')], [W.poo, pl(W.poo, 'poo', 'poos')], [W.reads, pl(W.reads, 'thought read', 'thoughts read')], [W.les, pl(W.les, 'lesson right', 'lessons right')]].filter(x => +x[0]);
  S2.push(`<p class="k">${N}'s ${W.Y}</p><p class="t">Same again next year?</p><div class="grid">${g.slice(0, 6).map(([v, l]) => `<div><b>${v}</b><small>${l}</small></div>`).join('')}</div><p class="say">“Same time next year. Bring snacks.”</p>`);
  return { S: S2, W };
}
let WR = null;
function openWrap() {
  const d = activeDog(); if (!d) return; const { S: S2, W } = wrapSlides(d); if (S2.length < 3) { toast(`Not enough logged yet this year. Keep walking ${d.name} and I'll build ${pron(d).pos} Wrapped.`); return; }
  const pal = palOf(d), acc = /^#[0-9a-f]{6}$/i.test(pal.accent) ? pal.accent : '#ef7a3b', st = /^#[0-9a-f]{6}$/i.test(pal.stage[1]) ? pal.stage[1] : '#b98a5e';
  WR = { d, S: S2, W, i: 0, bg: ['dusk', 'dawn', 'night', 'day', 'rain', 'fog', 'snow'].map(s => `linear-gradient(rgba(10,13,11,.1) 0%,rgba(10,13,11,.55) 46%,rgba(10,13,11,.94) 78%),url("scenes/${s}.jpg") center/cover #0d100d`)};
  $('wrBars').innerHTML = S2.map(() => '<i><b></b></i>').join(''); $('wrapView').hidden = false; document.body.style.overflow = 'hidden'; document.body.classList.add('wrapping'); showWrap(0);
}
function showWrap(i) {
  if (!WR) return; if (i < 0) i = 0; if (i >= WR.S.length) { closeWrap(); return; } WR.i = i;
  const el = $('wrSlide'); el.classList.remove('in'); el.innerHTML = WR.S[i]; void el.offsetWidth; el.classList.add('in');
  $('wrapView').style.background = WR.bg[i % WR.bg.length];
  [...$('wrBars').children].forEach((b, k) => { b.className = k < i ? 'done' : k === i ? 'on' : ''; const n = b.firstChild; n.style.animation = 'none'; void n.offsetWidth; n.style.animation = ''; });
  clearTimeout(WR.tm); if (!calmMotion()) WR.tm = setTimeout(() => showWrap(WR.i + 1), 7000); haptic(6);
  $('wrShare').textContent = i === WR.S.length - 1 ? 'Share my year' : 'Share';
}
function closeWrap() { if (WR) clearTimeout(WR.tm); WR = null; $('wrapView').hidden = true; document.body.style.overflow = ''; document.body.classList.remove('wrapping'); }
$('wrClose').addEventListener('click', closeWrap);
$('wrNext').addEventListener('click', () => WR && showWrap(WR.i + 1));
$('wrPrev').addEventListener('click', () => WR && showWrap(WR.i - 1));
for (const ev of ['pointerdown', 'pointerup', 'pointercancel']) $('wrapView').addEventListener(ev, e => { if (!WR || e.target.closest('button:not(#wrNext):not(#wrPrev)')) return; if (ev === 'pointerdown') { $('wrapView').classList.add('paused'); clearTimeout(WR.tm); } else { $('wrapView').classList.remove('paused'); if (!calmMotion()) WR.tm = setTimeout(() => showWrap(WR.i + 1), 4000); } });
document.addEventListener('keydown', e => { if (!WR) return; if (e.key === 'Escape') closeWrap(); if (e.key === 'ArrowRight') showWrap(WR.i + 1); if (e.key === 'ArrowLeft') showWrap(WR.i - 1); });
$('wrShare').addEventListener('click', () => { if (!WR) return; const d = WR.d; clearTimeout(WR.tm); openShareChooser({ make: () => wrapCard(d, false), story: () => wrapCard(d, true), name: `${slug(d.name)}-wrapped-${WR.W.Y}`, title: `${d.name}'s ${WR.W.Y}`, def: '' }); });
async function wrapCard(d, tall) {
  const W = wrapData(d, wrapYear()), ph = sharePic && sharePic !== 'art' && sharePic !== 'clear' ? sharePic : '';
  return statCard(d, String(W.Y), `${d.name}’s year`, [[W.walks, 'walks'], [W.km >= 1 ? W.km.toFixed(0) : 0, 'km'], [W.photos, 'photos'], [W.poo, 'poos'], [W.reads, 'thoughts read'], [W.ms, 'milestones']].filter(x => +x[0]).slice(0, 6), 'Same time next year. Bring snacks.', ph, tall);
}
function wrapReady(d) { const W = wrapData(d, wrapYear()); return W.walks >= 10 || (W.walks + W.photos + W.reads) >= 20; }
function renderWrapJ(d) { const b = $('jWrap'); if (!b) return; const ok = wrapReady(d), dec = new Date().getMonth() === 11 || (new Date().getMonth() === 0 && new Date().getDate() <= 14); b.hidden = !ok;
  if (ok) b.innerHTML = `<span><b>${esc(d.name)}'s ${wrapYear()}${dec ? ', wrapped' : ' so far'}</b><small>${dec ? 'Walks, photos, moods and milestones. Ready to share.' : 'Peek now. The full Wrapped lands in December.'}</small></span><em>›</em>`; }
function renderWrapNote(d) { const b = $('hWrapN'); if (!b) return; const dec = new Date().getMonth() === 11 || (new Date().getMonth() === 0 && new Date().getDate() <= 14), seen = store.get('wrapSeen', '') === d.id + wrapYear();
  b.hidden = !d || !dec || seen || !wrapReady(d); if (!b.hidden) b.innerHTML = `<button type="button" class="wrapnote" data-wrap style="all:unset;display:block;width:100%;cursor:pointer"><b>${esc(d.name)}'s ${wrapYear()} is wrapped</b><small>Tap to see ${pron(d).pos} year in walks, photos and moods.</small></button>`; }
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-wrap]')) { const d = activeDog(); store.set('wrapSeen', d.id + wrapYear()); openWrap(); renderWrapNote(d); composeHome(); } });


/* ---------- Training programmes: step-by-step plans for the tricky stuff ---------- */
const PROGS = [{"id": "toilet", "t": "Toilet training", "sub": "Going outside, every time", "track": "Accidents indoors today", "less": true, "st": [{"t": "Set the routine", "goal": "Lots of chances to get it right outside.", "do": ["Take {her} out straight after waking, after eating or drinking, and after play.", "Go to the same spot, wait quietly, and reward the moment {she} goes.", "Watch for sniffing and circling indoors, and take {her} out calmly."], "next": "Most toilets happen outside for three days running."}, {"t": "Build the habit", "goal": "Fewer accidents, more successes.", "do": ["Keep the after-sleep, after-food, after-play trips going.", "Add a cue word as {she} goes, like \"busy\", so you can ask later.", "Clean any accident with a biological or enzyme cleaner so the smell doesn’t draw {her} back."], "next": "No more than one accident a day for a week."}, {"t": "Stretch the gaps", "goal": "Holding on a little longer between trips.", "do": ["Slowly lengthen the time between trips in the day.", "Keep a last trip before bed and a first one at dawn.", "Keep rewarding outside, every time, for now."], "next": "A week with no accidents. Then celebrate."}], "manage": ["Puppies usually wee within about 15 minutes of eating and poo within half an hour.", "Meals at the same times make toilet times easier to predict.", "Supervise indoors, or use a puppy pen when you can’t watch."], "avoid": ["Never tell {her} off or rub {pos} nose in it: {she} learns to hide from you to go, not to go outside.", "Don’t rush back in the moment {she}’s done: some play outside first stops {her} learning that going ends the fun."], "help": "Talk to your vet if {she} suddenly starts having accidents after being clean, is weeing much more, or strains to go. It can be a medical problem.", "src": ["dtToilet", "kcToilet", "pdsaToilet"]}, {"id": "bite", "t": "Puppy biting", "sub": "Gentle mouths, teeth on toys", "track": "Rough biting episodes today", "less": true, "st": [{"t": "Spot the triggers", "goal": "Know when the bitey times are.", "do": ["Note when it happens: overtired evenings, after the crate, when you move your feet.", "Keep a toy in every room so one is always in reach.", "Play with toys, never with hands."], "next": "You can predict most bitey moments."}, {"t": "Redirect and pause", "goal": "Teeth on toys, not on you.", "do": ["When teeth touch skin, go still, don’t snatch your hand away, then offer a toy.", "If {she} keeps going, calmly stop the game for 30 seconds.", "Praise and play when {she} chooses the toy."], "next": "Most episodes end on a toy for a few days running."}, {"t": "Naps and calm", "goal": "Fewer overtired meltdowns.", "do": ["Schedule naps: puppies need far more sleep than most people think.", "At the bitey time of day, swap wild games for a chew or a sniffing game.", "Keep greetings and play calm when {she}’s wound up."], "next": "Hard biting is rare and {she} settles after play."}], "manage": ["Mouthing is normal: puppies explore with their mouths, and most grow out of it, often by around five months.", "Teething lasts to about six or seven months, so keep safe chews handy."], "avoid": ["Don’t shout, tap {pos} nose or hold {pos} mouth shut: it winds puppies up and can make biting worse.", "Don’t pull hands or feet away fast; it turns into a chase game."], "help": "If biting looks stiff, comes with growling and a hard stare, or continues in an adult dog, talk to your vet or an accredited behaviourist.", "src": ["dtBite", "akcBite"]}, {"id": "alone", "t": "Happy home alone", "sub": "Calm when you’re out", "track": "Calm minutes alone today", "less": false, "st": [{"t": "Out of sight, still home", "goal": "Being in another room is no big deal.", "do": ["Step into another room for a few seconds, come back calmly, no fuss.", "Give a long-lasting chew or stuffed toy as you go.", "Build up seconds at a time while {she}’s relaxed."], "next": "{Subj} stays relaxed for five minutes with you in another room."}, {"t": "The door", "goal": "The door closing doesn’t mean panic.", "do": ["Touch the door handle, then come back. Then open it. Then step out briefly.", "Come back before {she} gets worried, not after.", "Keep comings and goings calm and boring."], "next": "{Subj} stays relaxed while you step outside for a minute or two."}, {"t": "Short trips out", "goal": "Real absences, built up slowly.", "do": ["Leave for a few minutes after a walk, with a chew.", "Build up gradually: a few minutes, then ten, then twenty.", "If you can, film {her} to check {she}’s really settled."], "next": "Relaxed for 30 minutes alone."}], "manage": ["Dogs Trust advises not leaving dogs alone for more than about four hours at a time.", "A walk and a sniff before you go helps {her} settle.", "If you need to be out longer, arrange for someone to pop in."], "avoid": ["Never punish {her} for what happened while you were out: it makes separation problems worse.", "Don’t rush ahead: if {she} shows any worry, go back a step."], "help": "Barking, howling, destroying things, toileting or trying to escape when alone can mean separation anxiety. Talk to your vet, who can rule out pain and refer you to a behaviourist; sometimes medication helps alongside training.", "src": ["dtAlone", "rspcaAlone", "dtSA"]}, {"id": "jump", "t": "No more jumping up", "sub": "Four paws on the floor", "track": "Jumps at people today", "less": true, "st": [{"t": "Reward four paws", "goal": "{Subj} learns that the floor pays.", "do": ["When {she} comes to greet you, drop treats on the floor before {she} can jump.", "Talk to and stroke {her} only while all four paws are down.", "Practise at quiet times, with family first."], "next": "{Subj} greets family with paws down most of the time."}, {"t": "Jumping gets nothing", "goal": "Jumping switches attention off.", "do": ["If {she} jumps, turn away and go still and quiet.", "The moment {pos} paws land, turn back and reward.", "Everyone in the house does the same, every time."], "next": "Jumping at family is rare."}, {"t": "Visitors and the door", "goal": "Polite hellos with guests.", "do": ["Have treats or a chew ready before you open the door.", "Keep {her} on a lead or behind a gate at first, and reward paws down.", "Ask visitors to greet {her} only when {her} paws are on the floor."], "next": "Most visitors get a four-paws hello."}], "manage": ["Most dogs jump up for attention, so any attention, even \"no\" or pushing {her} off, can reward it.", "Keep greetings low-key at first while {she} learns."], "avoid": ["Don’t knee {her} or shout: it can make {her} worried and jump more to appease you.", "Don’t hold treats high by your chest; drop them to the floor."], "help": "If jumping comes with mouthing, growling or seems anxious rather than excited, talk to an accredited behaviourist.", "src": ["dtJump", "battJump"]}, {"id": "react", "t": "Calmer walks past dogs", "sub": "Less barking and lunging on the lead", "track": "Reactions on walks today", "less": true, "st": [{"t": "Find {pos} distance", "goal": "Know how close is too close.", "do": ["Notice the distance where {she} sees a dog but stays calm: that’s the working distance.", "Keep walks quieter for now: off-peak times and places.", "Cross the road or turn away before {she} reacts."], "next": "You know {pos} working distance and walks mostly stay under it."}, {"t": "Dog means treat", "goal": "Other dogs predict good things.", "do": ["At the working distance, the moment {she} sees a dog, feed treats.", "When the dog leaves, the treats stop.", "Keep the lead loose; a tight lead can make {her} feel trapped."], "next": "{Subj} looks back to you for a treat when {she} sees a dog."}, {"t": "Get a bit closer", "goal": "Calm at shorter distances.", "do": ["Very gradually reduce the distance, only while {she} stays relaxed.", "Walk in curves past dogs, never head-on.", "If {she} reacts, add distance and keep going calmly."], "next": "Calm walks past dogs at a closer distance most days."}], "manage": ["Dogs often react because they’re worried, frustrated or in pain, not because they’re aggressive.", "On a lead {she} can’t move away, so barking and lunging is {pos} way of making the other dog leave. When it works, it repeats.", "It’s fine to avoid greetings on the lead."], "avoid": ["Never use pain or harsh corrections: {she} may connect the pain with other dogs and get worse.", "Don’t walk head-on into other dogs to \"get {her} used to it\"."], "help": "Reactivity is best helped with a plan from an accredited behaviourist, and a vet check to rule out pain. Get help now if {she} has bitten or you’re struggling to hold {her}.", "src": ["dtReact", "bathPass", "aspcaLead"]}];
const PSRC = {"dtToilet": ["Dogs Trust: toilet training", "https://www.dogstrust.org.uk/help-advice/training/house-or-toilet-training"], "kcToilet": ["The Kennel Club: toilet training", "https://thekennelclub.org.uk/dog-training/getting-started-in-dog-training/dog-training-and-games/how-do-i-toilet-train-my-dog"], "pdsaToilet": ["PDSA: toilet training your puppy", "https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/puppies-dogs/toilet-training-your-puppy"], "dtBite": ["Dogs Trust: mouthing and puppy biting", "https://www.dogstrust.org.uk/dog-advice/unwanted-behaviours/stop-your-dog-chewing-mouthing"], "akcBite": ["AKC: puppy mouthing", "https://www.akc.org/expert-advice/training/puppy-mouthing-expert-tips/"], "dtAlone": ["Dogs Trust: time alone", "https://www.dogstrust.ie/dog-advice/training/home/help-your-dog-spend-time-alone"], "rspcaAlone": ["RSPCA: training your dog to be left alone", "https://www.rspca.org.uk/adviceandwelfare/pets/dogs/behaviour/alone"], "dtSA": ["Dogs Trust: separation anxiety", "https://www.dogstrust.org.uk/dog-advice/understanding-your-dog/separation-anxiety-in-dogs"], "dtJump": ["Dogs Trust: jumping up", "https://www.dogstrust.ie/dog-advice/training/outdoors/jumping-up-training"], "battJump": ["Battersea: jumping up", "https://www.battersea.org.uk/pet-advice/dog-advice/how-teach-your-dog-not-jump"], "dtReact": ["Dogs Trust: reactive dogs", "https://www.dogstrust.org.uk/dog-advice/training/unwanted-behaviours/reactive-dog"], "bathPass": ["Bath Cats & Dogs Home: passing other dogs", "https://www.bathcatsanddogshome.org.uk/pet-care-advice/passing-other-dogs-without-the-drama"], "aspcaLead": ["ASPCA: reactive dogs on lead", "https://www.aspcapro.org/sites/default/files/aspca-reactive-dogs-on-leash.pdf"]};

const BH_PROG = { lunge: 'react', frustrated: 'react', jump: 'jump', mount: 'jump', poo: '', noise: '' };
for (const k of Object.keys(BH_PROG)) if (!BH_PROG[k] || !PROGS.find(p => p.id === BH_PROG[k])) delete BH_PROG[k];
BH_PROG.lunge = 'react'; BH_PROG.frustrated = 'react';
const pgFill = (s, d) => { const P = pron(d); return s.replace(/\{she\}/g, P.subj).replace(/\{Subj\}/g, P.Subj).replace(/\{her\}/g, P.obj).replace(/\{pos\}/g, P.pos).replace(/\{name\}/g, d.name); };
function progState(d, id) { const c = careOf(d); c.progs = c.progs || {}; return c.progs[id] || null; }
function progsActive(d) { if (!d) return []; const c = careOf(d); return Object.entries(c.progs || {}).filter(([, s]) => !s.done).map(([id, st]) => ({ p: PROGS.find(p => p.id === id), st })).filter(x => x.p); }
function progReady(p, st) { const days = Object.entries(st.days || {}).filter(([k, v]) => v.stage === st.stage && v.r).sort((x, y) => x[0].localeCompare(y[0])).slice(-4).map(([, v]) => v.r); return { ready: days.length >= 3 && days.filter(r => r === 'better').length >= 3, stuck: days.length >= 3 && days.filter(r => r === 'worse').length >= 2, n: days.length }; }
const ageMo = d => { if (!d || !d.birthday) return null; const b = new Date(d.birthday), n = new Date(); return (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth(); };
function renderProgs() {
  const box = $('cProgs'), d = activeDog(); if (!box || !d) return; const m = ageMo(d), pup = m == null || m < 12, card = p => { const st = progState(d, p.id), n = p.st.length, pct = st ? (st.done ? 100 : Math.round(st.stage / n * 100)) : 0;
    return `<button type="button" class="pgcard" data-prog="${p.id}"><b>${esc(p.t)}</b><small>${esc(p.sub)}</small><em>${st ? (st.done ? 'Done' : `Stage ${st.stage + 1} of ${n}`) : 'Start'}</em>${st ? `<span class="pgbar"><i style="width:${Math.max(6, pct)}%"></i></span>` : ''}</button>`; }, late = p => !pup && ['toilet', 'bite'].includes(p.id) && !progState(d, p.id);
  const L = PROGS.filter(p => !late(p)), Y = PROGS.filter(late); box.innerHTML = L.map(card).join('') + (Y.length ? `<details class="zmore"><summary>For puppies, or accidents indoors</summary>${Y.map(card).join('')}</details>` : '');
}
let pgOpen = null;
function openProg(id) { const p = PROGS.find(x => x.id === id), d = activeDog(); if (!p || !d) return; pgOpen = id; paintProg(); openSheetById('pgSheet'); }
function paintProg() {
  const d = activeDog(), p = PROGS.find(x => x.id === pgOpen); if (!p || !d) return; const st = progState(d, p.id), F = s => esc(pgFill(s, d)), today = ymd(Date.now());
  $('pgTitle').textContent = p.t;
  const srcs = p.src.map(k => PSRC[k]).filter(Boolean).map(s => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(' · ');
  const extra = `<div class="pgsec"><h5>Good to know</h5><ul>${p.manage.map(x => `<li>${F(x)}</li>`).join('')}</ul></div><div class="pgsec"><h5>Never</h5><ul>${p.avoid.map(x => `<li>${F(x)}</li>`).join('')}</ul></div><div class="pgsec"><h5>Get help if</h5><p>${F(p.help)}</p></div><p class="small muted" style="margin:12px 0 0">Based on ${srcs}.</p>`;
  if (!st) { $('pgBody').innerHTML = `<p class="pgsub">${F(p.sub)}. ${p.st.length} stages, a few minutes a day. Most dogs take a few days to a couple of weeks per stage.</p><div class="pgstages">${p.st.map((s, i) => `<span>${i + 1}. ${F(s.t)}</span>`).join('')}</div><button class="btn dark wide" id="pgStart" style="width:100%">Start with ${esc(d.name)}</button>${extra}`; $('pgStart').onclick = () => { const c = careOf(d); c.progs = c.progs || {}; c.progs[p.id] = { stage: 0, start: Date.now(), days: {} }; saveCare(d); paintProg(); renderProgs(); renderHome(); }; return; }
  if (st.done) { $('pgBody').innerHTML = `<p class="pgsub">Finished on ${fmtDate(st.done, true)}. Keep the habits going; a quick refresher now and then helps.</p><button class="btn" id="pgAgain">Start again</button>${extra}`; $('pgAgain').onclick = () => { st.done = null; st.stage = 0; saveCare(d); paintProg(); renderProgs(); }; return; }
  const S = p.st[st.stage], day = st.days[today] || {}, R = progReady(p, st), last = p.st.length - 1;
  const dots = []; for (let i = 13; i >= 0; i--) { const k = ymd(Date.now() - i * DAY), v = st.days[k]; dots.push(`<i class="${v && v.r ? v.r : ''}" role="img" aria-label="${k}: ${v && v.r ? ({ better: 'better', same: 'same', worse: 'harder' })[v.r] : 'no check-in'}"></i>`); }
  const adv = R.ready ? `${esc(d.name)}'s doing well on this stage. ${st.stage < last ? 'Ready for the next one when you are.' : 'That\'s the last stage: mark it done when you\'re happy.'}` : R.stuck ? 'A few harder days. That\'s normal. Make it easier: shorter sessions, fewer distractions, bigger rewards, or go back a stage for a bit.' : `Move on when: ${F(S.next)}`;
  $('pgBody').innerHTML = `<div class="pgstages">${p.st.map((s, i) => `<span class="${i < st.stage ? 'done' : i === st.stage ? 'now' : ''}">${i + 1}. ${F(s.t)}</span>`).join('')}</div>
    <div class="pgnow"><h4>${F(S.t)}</h4><p class="goal">${F(S.goal)}</p>
      <ul class="pgdo">${S.do.map((x, i) => `<li><button type="button" class="${(day.done || []).includes(i) ? 'on' : ''}" data-pgdo="${i}"><i>${(day.done || []).includes(i) ? '✓' : ''}</i><span>${F(x)}</span></button></li>`).join('')}</ul>
      <p class="pgci">How did today go?</p><div class="pgrate">${[['better', 'Better'], ['same', 'Same'], ['worse', 'Harder']].map(([k, l]) => `<button type="button" class="${day.r === k ? 'on' : ''}" data-pgr="${k}">${l}</button>`).join('')}</div>
      <div class="pgcount"><span>${esc(p.track)}</span><span><button type="button" data-pgn="-1" aria-label="Less">−</button><b>${day.n || 0}</b><button type="button" data-pgn="1" aria-label="More">+</button></span></div>
      <div class="pgdots">${dots.join('')}</div><p class="small muted" style="margin:0">Last 14 days: <span class="lg better">better</span> <span class="lg same">same</span> <span class="lg worse">harder</span></p>
      <p class="pgadv">${adv}</p>
      <div class="pgbtns">${st.stage < last ? `<button type="button" class="btn ${R.ready ? 'dark' : ''}" data-pgmove="1">Next stage</button>` : `<button type="button" class="btn ${R.ready ? 'dark' : ''}" data-pgmove="done">${esc(pron(d).Subj)}'s got it</button>`}${st.stage > 0 ? `<button type="button" class="btn" data-pgmove="-1">Back a stage</button>` : ''}<button type="button" class="tlink" data-pgmove="stop" style="margin-left:auto">Stop</button></div>
    </div>${extra}`;
}
document.addEventListener('click', e => {
  const t = e.target; if (!t.closest) return;
  const o = t.closest('[data-prog]'); if (o) { closeSheets(); setTimeout(() => openProg(o.dataset.prog), 60); return; }
  if (!pgOpen || !t.closest('#pgBody')) return; const d = activeDog(), st = progState(d, pgOpen), today = ymd(Date.now()); if (!st) return;
  const day = st.days[today] = st.days[today] || { stage: st.stage }; day.stage = st.stage;
  const x = t.closest('[data-pgdo]'); if (x) { const i = +x.dataset.pgdo; day.done = day.done || []; day.done = day.done.includes(i) ? day.done.filter(j => j !== i) : [...day.done, i]; haptic(8); saveCare(d); paintProg(); return; }
  const r = t.closest('[data-pgr]'); if (r) { const first = !day.r; day.r = r.dataset.pgr; if (first) { d.prog = d.prog || { best: {}, seen: {} }; d.prog.fb = (d.prog.fb || 0) + 3; } haptic(10); saveCare(d); paintProg(); renderHome(); return; }
  const n = t.closest('[data-pgn]'); if (n) { day.n = Math.max(0, (day.n || 0) + +n.dataset.pgn); saveCare(d); paintProg(); return; }
  const m = t.closest('[data-pgmove]'); if (m) { const v = m.dataset.pgmove, p = PROGS.find(q => q.id === pgOpen);
    if (v === 'stop') { if (!confirm('Stop this programme? Your check-ins are kept if you start again.')) return; st.done = null; delete careOf(d).progs[pgOpen]; saveCare(d); closeSheets(); renderProgs(); renderHome(); return; }
    if (v === 'done') { st.done = Date.now(); d.prog = d.prog || { best: {}, seen: {} }; d.prog.fb = (d.prog.fb || 0) + 30; toast(`${p.t}: done. +30 bones. Proud of you both.`); }
    else st.stage = Math.max(0, Math.min(p.st.length - 1, st.stage + +v));
    saveCare(d); paintProg(); renderProgs(); renderHome(); return; }
});

/* ---------- Ask about her: answers that use her own logs ---------- */
let ASK = { dog: null, msgs: [], imgs: [], busy: false };
function askContext(d) {
  const c = careOf(d), n = needsOf(d), P = pron(d), now = Date.now(), r = c.record || {}, L = [];
  const w = lastWeight(c), bcs = (c.bcs || []).slice().sort((a, b) => b.t - a.t)[0];
  L.push(`${d.name}: ${breedLine(d)}, ${P.subj === 'he' ? 'male' : 'female'}${d.birthday ? `, ${ageText(d)}` : ''}${w ? `, ${w.kg} kg (weighed ${fmtDate(w.t, true)})` : ''}${bcs && BCS[bcs.s] ? `, body condition (owner-assessed): ${BCS[bcs.s][0]}` : ''}. Life stage: ${n.stage}. Flat-faced breed: ${n.brachy ? 'yes' : 'no'}.`);
  if (r.conditions) L.push(`Known conditions (owner's words): ${r.conditions}`); if (r.meds) L.push(`Medication (owner's words): ${r.meds}`);
  if (c.food) L.push(`Main food: ${c.food.name || 'unnamed'}${c.food.gPerDay ? `, ${c.food.gPerDay} g a day` : ''}${c.food.kcal100 ? `, ${c.food.kcal100} kcal per 100 g` : ''}${c.food.switched && now - c.food.switched < 14 * DAY ? `, switched from ${c.food.prev || 'another food'} ${Math.round((now - c.food.switched) / DAY)} days ago` : ''}.`);
  const L14 = c.log.filter(x => now - x.t < 14 * DAY), cnt = k => L14.filter(x => x.k === k);
  const walks = cnt('walk'), meals = cnt('meal'), poos = L14.filter(x => x.k === 'potty' && x.poo), st = {}; for (const p of poos) if (p.stool) st[p.stool] = (st[p.stool] || 0) + 1;
  L.push(`Last 14 days of logs: ${walks.length} walks (${walks.reduce((s, x) => s + (x.dur || 0), 0)} min total), ${meals.filter(x => x.what !== 'Treat' && x.what !== 'Chew').length} meals, ${meals.filter(x => x.what === 'Treat').length} treats, ${poos.length} poos${Object.keys(st).length ? ` (${Object.entries(st).map(([k, v]) => `${v} ${k}`).join(', ')})` : ''}${poos.some(p => p.blood) ? ', blood seen in a poo' : ''}${poos.some(p => p.mucus) ? ', mucus seen' : ''}.`);
  const notes = (c.health || []).filter(x => now - x.t < 30 * DAY).sort((a, b) => b.t - a.t).slice(0, 8); if (notes.length) L.push(`Health notes in the last 30 days: ${notes.map(x => `${fmtDate(x.t)} ${x.type}${x.note ? ` (${x.note})` : ''}`).join('; ')}.`);
  const meal = c.log.filter(x => x.k === 'meal' && now - x.t < 3 * DAY && x.note).slice(-4); if (meal.length) L.push(`Recent meal notes: ${meal.map(x => x.note).join('; ')}.`);
  const ins = insightsFor(d).slice(0, 6); if (ins.length) L.push(`App alerts right now: ${ins.map(o => o.title).join('; ')}.`);
  const due = (c.items || []).map(it => ({ it, due: dueOf(it) })).sort((a, b) => a.due - b.due).slice(0, 5); if (due.length) L.push(`Care reminders: ${due.map(x => `${x.it.label} due ${fmtDate(x.due, true)}`).join('; ')}.`);
  const rs = S.readings.slice(0, 4); if (rs.length) L.push(`Recent mood readings from videos: ${rs.map(x => `${fmtDate(x.t)} ${x.state_label || x.state}`).join('; ')}.`);
  L.push(`Owner location: ${typeof IRL !== 'undefined' && IRL ? 'Ireland' : 'UK or Ireland'}. Today is ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`);
  return L.join('\n');
}
function askPrompt(d, hasImgs) {
  const P = pron(d), hist = ASK.msgs.slice(-10).map(m => `${m.r === 'u' ? 'OWNER' : 'YOU'}: ${m.t}`).join('\n\n');
  return `You are the assistant inside Pawlez-vous, a dog care app, answering ${d.name}'s owner. You are not a vet and you don't diagnose. Use the dog's data below where it's relevant, and say when you're using it ("${P.Subj}'s log shows…").

DOG
${askContext(d)}

RULES
- Start your reply with exactly one line: LEVEL: now, LEVEL: soon, LEVEL: ok or LEVEL: info. "now" means contact a vet or out-of-hours vet now; "soon" means book a vet visit in the next day or two; "ok" means it can be watched at home; "info" means a general question.
- Use LEVEL: now for any possible emergency: collapse, breathing difficulty, pale or blue gums, a seizure over 2 minutes or more than one in 24 hours, swollen belly with retching and nothing coming up, suspected poisoning, signs of heatstroke, heavy bleeding, hit by a car, straining without passing urine, severe pain, eye injuries, or a puppy, senior or flat-faced dog with vomiting or diarrhoea and lethargy. Put the instruction to call the vet first.
- First aid only as mainstream UK veterinary guidance gives it (for example: heatstroke, cool first with water then transport; never make a dog sick unless a vet says to).
- Never give medication doses, and never suggest human medicines, supplements or home remedies with drugs in them.
- Give the most likely explanations in plain words, how sure you are, what to watch for, and exactly when to call the vet. If you don't know, say so.
- Base what you say on mainstream veterinary guidance (PDSA, RVC, BSAVA, WSAVA, AAHA, Dogs Trust, Cornell). Name the organisation when you rely on one. Never invent studies or numbers.
- ${hasImgs ? 'The owner has attached photos (likely a vet report, lab results, a label or a symptom). If it is a report or lab result: explain each item in plain English, say which ones the report itself marks as high or low, suggest 2–3 questions to ask the vet, and do not contradict or second-guess the vet\'s plan. Only read what is clearly visible; if something is unreadable, say so. If it is a photo of the dog or a symptom, describe what you can see cautiously and still say when to see a vet.' : 'If they want a vet report explained, ask them to tap the camera and add a photo of each page.'}
- Only answer about dogs and this dog's care. Politely decline anything else.
- Style: British and Irish spelling, warm and plain. Short: under 170 words, or up to 300 for a report. Short paragraphs; bullets with "- " only if listing steps. No headings. A light touch of wit is fine when nothing is wrong; never joke about illness, pain or distress.

CONVERSATION
${hist}

Reply to the owner's last message now, starting with the LEVEL line.`;
}
function askRender() {
  const d = activeDog(), box = $('askMsgs'); if (!d) return; const P = pron(d), c = careOf(d), vet = c.contacts && (c.contacts.emerg || c.contacts.vet), tel = vet && (vet.p || '').replace(/[^\d+]/g, '');
  $('askTitle').textContent = `Ask about ${d.name}`; $('askQ').placeholder = `Ask anything about ${d.name}`; $('askNew').hidden = !ASK.msgs.length;
  const fmt = s => { const lines = esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n'); let out = '', ul = false; for (const l of lines) { if (/^\s*[-•] /.test(l)) { if (!ul) { out += '<ul>'; ul = true; } out += `<li>${l.replace(/^\s*[-•] /, '')}</li>`; } else { if (ul) { out += '</ul>'; ul = false; } if (l.trim()) out += `<p>${l}</p>`; } } return out + (ul ? '</ul>' : ''); };
  let html = '';
  if (!ASK.msgs.length) { const sugg = [`Is ${P.pos} poo normal this week?`, `How much should ${P.subj} eat a day?`, `Is it OK to walk ${P.obj} in this weather?`, `Explain ${P.pos} vet report`, `Why is ${P.subj} scratching so much?`];
    html = `<p class="askhello">Ask me about ${esc(d.name)}'s health, food, behaviour or a vet report. I'll use what you've logged. For a report, tap the camera and add a photo of each page.</p><div class="asksugg">${sugg.map(s => `<button type="button" data-asks="${esc(s)}">${esc(s)}</button>`).join('')}</div>`; }
  for (const m of ASK.msgs) {
    if (m.r === 'u') html += `<div class="askmsg u">${m.th ? m.th.map(s => `<img src="${esc(s)}" alt="">`).join('') + '<br>' : ''}${esc(m.t)}</div>`;
    else html += `<div class="askmsg a">${m.lvl === 'now' ? `<div class="askurg">This could be urgent. Call your vet or out-of-hours vet now.${tel ? ` <a href="tel:${tel}">Call ${esc(vet.n || 'the vet')}</a>` : ''}</div>` : ''}${fmt(m.t)}</div>`;
  }
  if (ASK.busy) html += `<div class="asktyping">Thinking about ${esc(d.name)}…</div>`;
  box.innerHTML = html; box.scrollTop = box.scrollHeight;
  $('askImgs').innerHTML = ASK.imgs.map((im, i) => `<span><img src="${esc(im.th)}" alt=""><button type="button" data-askrm="${i}" aria-label="Remove">×</button></span>`).join('');
  $('askGo').disabled = ASK.busy;
}
function openAsk(q) {
  const d = activeDog(); if (!d) return; if (ASK.dog !== d.id) ASK = { dog: d.id, msgs: [], imgs: [], busy: false };
  askRender(); openSheetById('askSheet'); if (q) { $('askQ').value = q; } setTimeout(() => $('askQ').focus(), 300);
}
async function askSend() {
  const d = activeDog(), q = $('askQ').value.trim(); if (!d || ASK.busy || (!q && !ASK.imgs.length)) return;
  const imgs = ASK.imgs; ASK.imgs = []; $('askQ').value = ''; $('askQ').style.height = '';
  ASK.msgs.push({ r: 'u', t: q || (imgs.length ? 'Can you explain this?' : ''), th: imgs.map(x => x.th) }); ASK.busy = true; askRender();
  try {
    const res = await ask(askPrompt(d, imgs.length), imgs.map(x => x.blob), { tier: 'sonnet', maxTokens: 900 });
    let t = (res.text || '').trim(), lvl = 'info'; const m = /^LEVEL:\s*(now|soon|ok|info)\s*\n?/i.exec(t); if (m) { lvl = m[1].toLowerCase(); t = t.slice(m[0].length).trim(); }
    ASK.msgs.push({ r: 'a', t: t || 'Sorry, I didn\'t catch that. Try asking another way.', lvl }); if (lvl === 'now') haptic([20, 60, 20]);
  } catch (er) { ASK.msgs.push({ r: 'a', t: (er && er.message) || 'That didn\'t go through. Try again.', lvl: 'info' }); }
  finally { ASK.busy = false; askRender(); }
}
$('askGo').addEventListener('click', askSend);
$('askQ').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); askSend(); } });
$('askQ').addEventListener('input', () => { const t = $('askQ'); t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight) + 'px'; });
$('askNew').addEventListener('click', () => { ASK.msgs = []; ASK.imgs = []; askRender(); });
$('askIn').addEventListener('change', async e => { const fs = [...(e.target.files || [])].slice(0, 4 - ASK.imgs.length); e.target.value = '';
  for (const f of fs) { try { const cv = await fileToCanvas(f, 1600), blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .85)), th = await squareThumb(cv.toDataURL('image/jpeg', .7), 120, .7); ASK.imgs.push({ blob, th }); } catch { toast('Couldn\'t open that photo.'); } }
  if (ASK.imgs.length && !$('askQ').value) $('askQ').value = 'Can you explain this?'; askRender(); });
document.addEventListener('click', e => { const t = e.target; if (!t.closest) return;
  if (t.closest('[data-ask]')) { openAsk(); return; }
  const s = t.closest('[data-asks]'); if (s) { if (/report/i.test(s.dataset.asks)) { $('askQ').value = s.dataset.asks; $('askIn').click(); return; } $('askQ').value = s.dataset.asks; askSend(); return; }
  const q = t.closest('[data-askq]'); if (q) { openAsk(`About "${q.dataset.askq}": what should I do?`); return; }
  const rm = t.closest('[data-askrm]'); if (rm) { ASK.imgs.splice(+rm.dataset.askrm, 1); askRender(); return; }
});

/* ---------- Emergency and first aid ---------- */
const AID = [{"id": "poison", "t": "Ate something poisonous", "sig": "Chocolate, grapes, xylitol, medicines, rat poison, antifreeze, slug pellets", "lvl": "now", "do": ["Move {her} away from it and keep the packet or a sample.", "Call your vet or out-of-hours vet now, even if {she} seems fine. Note what, how much and when.", "Do what the vet says. Many poisons need treatment within an hour or two."], "dont": ["Don’t make {her} sick unless a vet tells you to: it can make things worse.", "Don’t give milk, salt or anything else to \"neutralise\" it."], "src": ["apl", "vnPoison"]}, {"id": "heat", "t": "Overheating or heatstroke", "sig": "Heavy panting, drooling, wobbly, very red or pale gums, collapse", "lvl": "now", "do": ["Cool first, transport second: start cooling straight away, before the car.", "Put {her} in water if {she}’s conscious and you can, or pour water over {her}, any water cooler than {she} is, and fan {her}.", "Call your vet while you cool {her}. Travel with the windows open or air conditioning on."], "dont": ["Don’t wait to see if {she} improves, and don’t drive off before you’ve started cooling. Heatstroke can kill."], "src": ["rvcHeat"]}, {"id": "choke", "t": "Choking", "sig": "Struggling to breathe, pawing at the mouth, blue gums or tongue", "lvl": "now", "do": ["Coughing means air is getting in; choking means {she} can’t breathe at all.", "If you can see the object, grip it with tweezers or pliers and remove it.", "If you can’t, lay {her} on {pos} side and push quickly and firmly on the side of the ribcage 3 or 4 times. Repeat until it comes out.", "Call your vet straight away if it doesn’t come out."], "dont": ["Don’t put your fingers in a conscious dog’s mouth: a panicking dog can bite."], "src": ["pdsaChoke"]}, {"id": "seize", "t": "Seizure or fit", "sig": "Collapse, paddling legs, jerking, drooling, not responding", "lvl": "call", "do": ["Stay calm and time it. Film it if you can: it helps your vet.", "Move furniture away, turn the lights down and keep things quiet.", "Keep {her} cool; don’t wrap {her} up.", "Call your vet once {she} comes round. Call straight away if it lasts more than 2 minutes or it’s not the first one in 24 hours."], "dont": ["Keep your hands away from {pos} mouth. Dogs can’t swallow their tongue.", "Don’t try to hold {her} still."], "src": ["pdsaSeize"]}, {"id": "bloat", "t": "Swollen belly, retching with nothing coming up", "sig": "Retching, drooling, swollen or painful belly, restless, pale gums", "lvl": "now", "do": ["This could be bloat (GDV): the stomach can twist. It’s an emergency.", "Call your vet or out-of-hours vet now and go straight in.", "Keep {her} calm and quiet on the way."], "dont": ["Don’t wait and watch. Nothing can be done for GDV at home."], "src": ["pdsaGDV"]}, {"id": "bleed", "t": "Heavy bleeding", "sig": "Blood spurting or soaking through quickly", "lvl": "now", "do": ["Press firmly on the wound with a clean, dry cloth or dressing.", "If blood soaks through, add more on top and keep pressing. Don’t lift the first layer.", "If it’s still bleeding after five minutes, keep pressing and go straight to the vet. Call ahead."], "dont": ["If something is stuck in the wound, like glass, don’t pull it out or press on it."], "src": ["pdsaBleed"]}, {"id": "car", "t": "Hit by a car or a bad fall", "sig": "Even if {she} seems fine afterwards", "lvl": "now", "do": ["Make the area safe for you first.", "Call the vet and go in, even if {she} seems fine: there can be internal injuries.", "Move {her} gently and as little as possible, supporting {pos} whole body."], "dont": ["A hurt dog may bite. Use a soft muzzle or towel only if {she}’s breathing normally and has no face injuries."], "src": ["pdsaRTA"]}, {"id": "breath", "t": "Struggling to breathe", "sig": "Noisy, laboured breathing, gasping, blue or pale gums", "lvl": "now", "do": ["Keep {her} calm, cool and still. Stress and heat make it worse, especially in flat-faced dogs.", "Check {pos} mouth for anything stuck, without putting fingers in if {she}’s conscious.", "Call your vet now and go in."], "dont": ["Don’t wait for it to pass if {pos} gums look pale or blue."], "src": ["camBoas", "pdsaAid"]}, {"id": "bite", "t": "Bitten by another dog", "sig": "Puncture wounds, bleeding, limping", "lvl": "call", "do": ["If it’s bleeding heavily, press with a clean, dry dressing and go straight to the vet.", "For small bites that aren’t bleeding much, flush gently with clean water.", "Call your vet anyway: bite wounds often get infected and may need antibiotics."], "dont": ["Don’t put creams or antiseptics on without asking your vet."], "src": ["pdsaBite"]}];
const ASRC = {"rvcHeat": ["Royal Veterinary College: cool first, transport second", "https://rvc.ac.uk/vetcompass/news/the-rvc-urges-owners-of-hot-dogs-to-cool-first-transport-second"], "pdsaChoke": ["PDSA: first aid for choking", "https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/other-veterinary-advice/first-aid-for-choking"], "pdsaSeize": ["PDSA: what to do if your pet has a seizure", "https://www.pdsa.org.uk/pet-fits-first-aid"], "pdsaGDV": ["PDSA: GDV (bloat) in dogs", "https://pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/gdv-gastric-dilatation-volvulus-in-dogs"], "pdsaBleed": ["PDSA: first aid for bleeding wounds", "https://www.pdsa.org.uk/media/6199/phh_all_m_first-aid-for-bleeding-wounds.pdf"], "pdsaRTA": ["PDSA: road traffic accidents", "https://www.pdsa.org.uk/media/12272/phh_all_o_what-to-do-if-your-pet-is-involved-in-a-road-traffic-accident-rta.pdf"], "apl": ["Animal PoisonLine (VPIS)", "https://www.noahcompendium.co.uk/home/veterinary-poisons-information-service"], "vnPoison": ["Vet Help Direct: poisoning", "https://vethelpdirect.com/?p=45787"], "pdsaBite": ["PDSA: first aid for bite wounds", "https://www.pdsa.org.uk/media/8981/phh_all_m_firstaid-for-bite-wounds.pdf"], "pdsaAid": ["PDSA: first aid for pets", "https://www.pdsa.org.uk/firstaid"], "camBoas": ["University of Cambridge BOAS Research Group", "https://www.vet.cam.ac.uk/boas/about-boas/recognition-diagnosis"]};

function openAid(id) {
  const d = activeDog(); if (!d) return; const c = careOf(d), P = pron(d), F = s => esc(s.replace(/\{she\}/g, P.subj).replace(/\{Subj\}/g, P.Subj).replace(/\{her\}/g, P.obj).replace(/\{pos\}/g, P.pos));
  const ct = c.contacts || {}, tel = x => x && (x.p || '').replace(/[^\d+]/g, '');
  let calls = '';
  if (tel(ct.vet)) calls += `<a class="aidcall vet" href="tel:${tel(ct.vet)}"><b>${esc(ct.vet.n || 'Your vet')}</b><small>${esc(ct.vet.p)}</small><em>Call</em></a>`;
  if (tel(ct.emerg)) calls += `<a class="aidcall" href="tel:${tel(ct.emerg)}"><b>${esc(ct.emerg.n || 'Out-of-hours vet')}</b><small>${esc(ct.emerg.p)} · nights and weekends</small><em>Call</em></a>`;
  if (!tel(ct.vet) || !tel(ct.emerg)) calls += `<button type="button" class="aidcall add" id="aidAdd" style="width:100%;text-align:left;border:0"><b>Add ${tel(ct.vet) ? 'your out-of-hours vet' : 'your vet\'s number'}</b><small>So it's one tap away when you need it</small><em>Add</em></button>`;
  calls += `<a class="aidcall" href="tel:+441202509000"><b>Animal PoisonLine</b><small>UK, 24 hours, charges apply. Your own vet comes first.</small><em>Call</em></a>`;
  $('aidCalls').innerHTML = calls;
  $('aidList').innerHTML = AID.map(x => `<details class="bhrow" data-aidr="${x.id}"${x.id === id ? ' open' : ''}><summary><span><b>${esc(x.t)}</b><small class="aidsig">${F(x.sig)}</small></span><em class="bhv ${x.lvl === 'now' ? 'now' : 'vet'}">${x.lvl === 'now' ? 'Vet now' : 'Call your vet'}</em></summary>
    <div class="bhbody"><ol class="aidstep">${x.do.map(s => `<li>${F(s)}</li>`).join('')}</ol>${x.dont.length ? `<div class="aidno"><b>Don't</b>${x.dont.map(F).join(' ')}</div>` : ''}<span class="bhsrc">Source: ${x.src.map(k => ASRC[k]).filter(Boolean).map(s => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(' · ')}</span></div></details>`).join('');
  const add = $('aidAdd'); if (add) add.onclick = () => { closeSheets(); setTimeout(() => { goCare('plan'); setTimeout(() => $('ctEdit') && $('ctEdit').click(), 350); }, 60); };
  openSheetById('aidSheet');
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-aid]')) openAid(); });


/* ---------- Her outline: the one line the whole app is drawn with ----------
   A photo is cut out on the phone (outline.js, a small neural network), then her silhouette is traced and smoothed.
   The mask and the line are stored with the dog, so this only runs once per photo. No photo leaves the device. */
const OLV = 4, OLM = {}, OLJ = {};
let olLib = null, olChain = Promise.resolve();
function olLoad() { return olLib || (olLib = new Promise((res, rej) => { if (window.DogSeg) return res(window.DogSeg); const s = document.createElement('script'); s.src = 'outline.js'; s.onload = () => window.DogSeg ? res(window.DogSeg) : rej(new Error('outline')); s.onerror = () => { olLib = null; rej(new Error('outline')); }; document.head.append(s); })); }
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const olHash = s => { let h = 5381; const st = Math.max(1, Math.floor(s.length / 700)); for (let i = 0; i < s.length; i += st) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + s.length.toString(36); };
// distance from every cell to the nearest set cell (Felzenszwalb & Huttenlocher)
function edt(bin, W, H) {
  const n = Math.max(W, H), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), out = new Float32Array(W * H);
  const line = (len, get, set) => { for (let i = 0; i < len; i++) f[i] = get(i); let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < len; q++) { let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) * (q - v[k]) + f[v[k]]); } };
  for (let i = 0; i < out.length; i++) out[i] = bin[i] ? 0 : 1e9;
  for (let x = 0; x < W; x++) line(H, y => out[y * W + x], (y, d) => { out[y * W + x] = d; });
  for (let y = 0; y < H; y++) line(W, x => out[y * W + x], (x, d) => { out[y * W + x] = d; });
  for (let i = 0; i < out.length; i++) out[i] = Math.sqrt(out[i]); return out;
}
function bigBlob(bin, W, H) {
  const lab = new Int32Array(W * H), st = new Int32Array(W * H); let n = 0, best = 0, bestN = 0, tot = 0;
  for (let i = 0; i < bin.length; i++) { if (!bin[i] || lab[i]) continue; n++; let sp = 0, cnt = 0; st[sp++] = i; lab[i] = n;
    while (sp) { const p = st[--sp], x = p % W, y = (p / W) | 0; cnt++; if (x > 0 && bin[p - 1] && !lab[p - 1]) { lab[p - 1] = n; st[sp++] = p - 1; } if (x < W - 1 && bin[p + 1] && !lab[p + 1]) { lab[p + 1] = n; st[sp++] = p + 1; } if (y > 0 && bin[p - W] && !lab[p - W]) { lab[p - W] = n; st[sp++] = p - W; } if (y < H - 1 && bin[p + W] && !lab[p + W]) { lab[p + W] = n; st[sp++] = p + W; } }
    tot += cnt; if (cnt > bestN) { bestN = cnt; best = n; } }
  const out = new Uint8Array(W * H); for (let i = 0; i < out.length; i++) out[i] = best && lab[i] === best ? 1 : 0; return { bin: out, n: bestN, tot };
}
// walk round the edge of a shape, clockwise
function borderOf(b, W, H) {
  let s = -1; for (let i = 0; i < b.length; i++) if (b[i]) { s = i; break; } if (s < 0) return [];
  const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && b[y * W + x];
  const out = [], sx = s % W, sy = (s / W) | 0; let x = sx, y = sy, d = 6;
  for (let g = 0; g < W * H; g++) { out.push([x, y]); let k = 0; for (; k < 8; k++) { const q = (d + 6 + k) % 8, nx = x + D[q][0], ny = y + D[q][1]; if (at(nx, ny)) { x = nx; y = ny; d = q; break; } } if (k === 8 || (x === sx && y === sy && out.length > 2)) break; }
  return out;
}
function smoothLoop(P, sig) {
  const n = P.length, r = Math.min(n >> 1, Math.ceil(sig * 3)), k = []; let s = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * sig * sig)); k.push(v); s += v; }
  return P.map((_, i) => { let x = 0, y = 0; for (let j = -r; j <= r; j++) { const q = P[((i + j) % n + n) % n], w = k[j + r]; x += q[0] * w; y += q[1] * w; } return [x / s, y / s]; });
}
function resamp(P, n) {
  const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = D[D.length - 1], out = []; let j = 0;
  for (let i = 0; i < n; i++) { const t = L * i / (n - 1); while (j < P.length - 2 && D[j + 1] < t) j++; const u = (t - D[j]) / ((D[j + 1] - D[j]) || 1); out.push([P[j][0] + (P[j + 1][0] - P[j][0]) * u, P[j][1] + (P[j + 1][1] - P[j][1]) * u]); } return out;
}
// prob(x, y) in 0..1 across a w×h picture → her shape: box, which edges she runs off, and the line over her back and ears
function olTrace(prob, w, h, o = {}) {
  const K = 230 / Math.max(w, h), gw = Math.round(w * K), gh = Math.round(h * K), pad = 34, W = gw + pad * 2, H = gh + pad * 2;
  const raw = new Uint8Array(gw * gh); let sure = 0, on = 0; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const p = prob((x + .5) / gw, (y + .5) / gh); if (p > .45) { raw[y * gw + x] = 1; on++; sure += p; } }
  if (!on) return null; const bb = bigBlob(raw, gw, gh), area = bb.n / raw.length; if (area < .035 || area > .9 || bb.n / bb.tot < .62) return null;
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (bb.bin[y * gw + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, S = Math.max(bw, bh);
  const edge = (f, len, span) => { let c = 0; for (let i = 0; i < len; i++) if (f(i)) c++; return c > span * .1; };
  const t = { l: edge(y => bb.bin[y * gw + 1], gh, bh), r: edge(y => bb.bin[y * gw + gw - 2], gh, bh), b: edge(x => bb.bin[(gh - 2) * gw + x], gw, bw), t: edge(x => bb.bin[gw + x], gw, bw) };
  // where she runs off the picture, keep her going so the line leaves the frame instead of turning back at the edge
  const m = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const cx = x - pad, cy = y - pad, ix = cx < 0 ? (t.l ? 0 : -1) : cx >= gw ? (t.r ? gw - 1 : -1) : cx, iy = cy < 0 ? -1 : cy >= gh ? (t.b ? gh - 1 : -1) : cy; if (ix >= 0 && iy >= 0 && bb.bin[iy * gw + ix]) m[y * W + x] = 1; }
  if (t.t) { let a = -1; for (let x = 0; x <= gw; x++) { const on2 = x < gw && bb.bin[gw + x]; if (on2 && a < 0) a = x; if (!on2 && a >= 0) { const mid = (a + x) / 2, rw = (x - a) / 2, rh2 = Math.min(rw * .9, pad - 6); for (let yy = 0; yy <= rh2; yy++) { const hw2 = rw * Math.sqrt(Math.max(0, 1 - (yy / rh2) ** 2)); for (let xx = Math.ceil(mid - hw2); xx <= mid + hw2; xx++) m[(pad - yy) * W + xx + pad] = 1; } a = -1; } } }
  const rc = S * (o.close || .028), ro = S * (o.off || .034), d1 = edt(m, W, H), out = new Uint8Array(W * H); for (let i = 0; i < out.length; i++) out[i] = d1[i] > rc ? 1 : 0;
  const d2 = edt(out, W, H), fat = new Uint8Array(W * H); for (let i = 0; i < fat.length; i++) fat[i] = d2[i] > rc ? 1 : 0;
  for (let i = 0; i < fat.length; i++) if (m[i]) fat[i] = 1; const d3 = edt(fat, W, H), big = new Uint8Array(W * H); for (let i = 0; i < big.length; i++) big[i] = d3[i] <= ro ? 1 : 0;
  const loop = smoothLoop(borderOf(big, W, H), S * (o.sig || .03)); if (loop.length < 60) return null;
  let top = 0; loop.forEach((p, i) => { if (p[1] < loop[top][1]) top = i; });
  const cut = pad + y0 + bh * (o.cut || .8), L = t.l ? pad - ro * .5 : -1e9, R = t.r ? pad + gw + ro * .5 : 1e9, n = loop.length, bad = p => p[1] > cut || p[0] < L || p[0] > R;
  let a = 0, b = 0; while (a < n / 1.2 && !bad(loop[((top - a) % n + n) % n])) a++; while (b < n - a && !bad(loop[(top + b) % n])) b++;
  const arc = []; for (let i = -a; i <= b; i++) arc.push(loop[((top + i) % n + n) % n]); if (arc.length < 40) return null;
  return { w, h, box: [x0 / K, y0 / K, x1 / K, y1 / K], t, line: resamp(arc.map(p => [(p[0] - pad) / K, (p[1] - pad) / K]), 240), area, sure: sure / on, bin: bb.bin, gw, gh };
}
// the picture, cut out: a photo keeps its colours, a dog without a photo becomes a dark shape
function olCompose(im, o, maskCv) {
  const w = o.w, h = o.h, c = mkCanvas(w, h), g = c.getContext('2d'), m = mkCanvas(640, 640), mg = m.getContext('2d', { willReadFrequently: true }); mg.imageSmoothingQuality = 'high'; mg.drawImage(maskCv, 0, 0, 640, 640);
  const id = mg.getImageData(0, 0, 640, 640), p = id.data; for (let i = 3; i < p.length; i += 4) { const t = Math.max(0, Math.min(1, (p[i] / 255 - .4) / .36)); p[i] = t * t * (3 - 2 * t) * 255; } mg.putImageData(id, 0, 0);
  g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, w, h); g.globalCompositeOperation = 'source-in'; g.drawImage(im, 0, 0, w, h);
  g.globalCompositeOperation = 'destination-out'; const fe = Math.max(8, w * .035); if (o.t.t) { const q = g.createLinearGradient(0, 0, 0, fe * 1.500); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, fe * 1.500); } for (const [on, x, x2] of [[o.t.l, 0, fe], [o.t.r, w, w - fe]]) if (on) { const q = g.createLinearGradient(x, 0, x2, 0); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(Math.min(x, x2), 0, fe, h); }
  g.globalCompositeOperation = 'source-over'; return c;
}
async function olFromImage(src, max) {
  const im = await loadImg(src), k = Math.min(1, (max || 1200) / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k), c = mkCanvas(w, h); c.getContext('2d').drawImage(im, 0, 0, w, h);
  const lib = await olLoad(), job = olChain.then(() => lib.mask(c)); olChain = job.catch(() => {}); const M = await job;
  const prob = (u, v) => { const x = Math.min(319, Math.max(0, u * 320 - .5)), y = Math.min(319, Math.max(0, v * 320 - .5)), xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, X = Math.min(319, xi + 1), Y = Math.min(319, yi + 1); return (M[yi * 320 + xi] * (1 - fx) + M[yi * 320 + X] * fx) * (1 - fy) + (M[Y * 320 + xi] * (1 - fx) + M[Y * 320 + X] * fx) * fy; };
  const o = olTrace(prob, w, h); if (!o) return null;
  // keep only her: anything else the network picked out is dropped from the mask
  const near = edt(o.bin, o.gw, o.gh), mc = mkCanvas(320, 320), g = mc.getContext('2d'), id = g.createImageData(320, 320);
  for (let y = 0; y < 320; y++) for (let x = 0; x < 320; x++) { const gx = Math.min(o.gw - 1, (x * o.gw / 320) | 0), gy = Math.min(o.gh - 1, (y * o.gh / 320) | 0), i = y * 320 + x; id.data[i * 4 + 3] = near[gy * o.gw + gx] < 4 ? Math.round(M[i] * 255) : 0; }
  g.putImageData(id, 0, 0); delete o.bin; return { o, im: c, mask: mc };
}
// no photo yet: a head-and-shoulders shape for the breed, drawn by ear, skull and coat type
function bustShape(d) {
  const A = Breeds.artFor(d && d.breeds && d.breeds.length ? d.breeds : ['frenchie']), W = 780, H = 750, c = mkCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
  const hw = { narrow: 118, apple: 130, egg: 124, round: 138, wide: 168, big: 160 }[A.head] || 138, nw = { narrow: 84, apple: 82, egg: 104, round: 100, wide: 142, big: 138 }[A.head] || 100, fluff = /teddy|puff|topknot|shaggy|long/.test(A.coat), P2 = new Path2D();
  const half = sg => { const X = v => 390 + sg * v * hw, p = new Path2D(), C = (...a) => p.bezierCurveTo(X(a[0]), a[1], X(a[2]), a[3], X(a[4]), a[5]);
    // skull, neck and chest
    const jw = /wide|big/.test(A.head) ? 1.16 : 1, jy = /wide|big/.test(A.head) ? 14 : 0; p.moveTo(390, 170); C(.44, 170, .92, 206, 1, 300); C(1.05 * jw, 356, 1.07 * jw, 432 + jy, .82 * jw, 476 + jy); const n = nw / hw; C(n * .94, 498, n, 520, n * 1.08, 552); C(n * 1.2, 618, n * 2.1, 640, n * 2.5, 760); p.lineTo(390, 760); p.closePath();
    const e = new Path2D(), E = (...a) => e.bezierCurveTo(X(a[0]), a[1], X(a[2]), a[3], X(a[4]), a[5]);
    if (A.ears === 'bat') { e.moveTo(X(.2), 214); E(.40, 160, .56, 58, .90, 48); E(1.21, 42, 1.27, 200, 1.08, 340); }
    else if (A.ears === 'erect') { e.moveTo(X(.2), 214); E(.36, 140, .62, 70, .88, 44); E(1.10, 92, 1.20, 218, 1.02, 352); }
    else if (A.ears === 'semi') { e.moveTo(X(.24), 210); E(.4, 140, .56, 100, .82, 96); E(1.12, 92, 1.42, 130, 1.5, 196); E(1.3, 200, 1.16, 254, 1.02, 344); }
    else if (A.ears === 'rose') { e.moveTo(X(.42), 204); E(.62, 166, .98, 156, 1.26, 184); E(1.38, 208, 1.22, 256, 1.04, 344); }
    else if (!fluff) { const L = A.ears === 'long' ? 560 : 442, w = A.ears === 'long' ? 1.5 : 1.36; e.moveTo(X(.5), 202); E(.86, 190, 1.24, 214, w, 300); E(w + .08, L - 90, w + .02, L, 1.16, L + 8); E(.98, L, .94, 380, .9, 300); }
    e.closePath(); P2.addPath(p); P2.addPath(e); };
  half(1); half(-1); g.fillStyle = '#000'; g.fill(P2, 'nonzero'); const blob = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  if (A.coat === 'ruff') { blob(390, 540, hw * 1.55, 150); for (let i = 0; i < 26; i++) for (const s2 of [1, -1]) blob(390 + s2 * hw * (.98 + i * .029), 372 + i * 12.6, 30, 40); g.fillRect(390 - hw * 1.5, 600, hw * 3, 160); }
  if (fluff) { const long = A.coat === 'long'; blob(390, 320, hw * 1.2, 160); for (let i = 0; i <= 14; i++) { const a = Math.PI * (1.16 - i * 1.32 / 14), r = 34 + (i % 3) * 7; blob(390 + Math.cos(a) * hw * 1.18, 326 - Math.sin(a) * 158, r, r); } for (const s2 of [1, -1]) blob(390 + s2 * hw * 1.2, long ? 430 : 390, hw * .36, long ? 150 : 96); if (A.coat === 'topknot') blob(390, 160, hw * .72, 76); blob(390, 600, nw * 1.7, 130); }
  return c;
}
// the inside of a pricked ear catches a little light
const EARIN = { bat: [[.62, 262], [.62, 176], [.72, 112], [.90, 88], [1.05, 122], [1.07, 190], [.98, 262]], erect: [[.58, 246], [.62, 176], [.74, 122], [.88, 96], [.98, 132], [1.00, 184], [.92, 246]] };
// a smooth curve through a few points
const smoothP = P => { let s = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c; s += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (d[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (d[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`; } return s + 'Z'; };
// a dropped or folded ear is a soft line inside the shape
const FOLD = { drop: [[.52, 206], [.80, 222], [.93, 268], [.90, 330], [.93, 392], [1.10, 446]], long: [[.52, 206], [.80, 222], [.93, 276], [.89, 380], [.88, 470], [1.02, 560]], rose: [[.46, 206], [.70, 232], [.98, 252], [1.22, 214]], semi: [[.62, 150], [.92, 170], [1.24, 208], [1.46, 200]], hidden: [[.70, 214], [.90, 262], [.90, 330], [.96, 392], [1.14, 440]] };
const openP = P => smoothP(P).slice(0, -1);
function innerEars(g, A, hw) { const F = FOLD[A.ears]; if (F) { g.save(); g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,217,160,.34)'; for (const s of [-1, 1]) g.stroke(new Path2D(openP(F.map(([x, y]) => [390 + s * hw * x, y])))); g.restore(); return; }
  const E = EARIN[A.ears]; if (!E) return; const q = g.createLinearGradient(0, 80, 0, 262); q.addColorStop(0, 'rgba(255,226,186,.15)'); q.addColorStop(1, 'rgba(255,226,186,0)'); g.fillStyle = q; for (const s of [-1, 1]) g.fill(new Path2D(smoothP(E.map(([x, y]) => [390 + s * hw * x, y])))); }
async function olArt(d) {
  const c = bustShape(d), g = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, p = g.getImageData(0, 0, W, H).data;
  const o = olTrace((u, v) => p[(Math.min(H - 1, (v * H) | 0) * W + Math.min(W - 1, (u * W) | 0)) * 4 + 3] / 255, W, H, { off: .032, sig: .024, cut: .84, close: .06 }); if (!o) return null; delete o.bin;
  g.globalCompositeOperation = 'source-in'; const q = g.createLinearGradient(0, o.box[1], 0, o.box[3]); q.addColorStop(0, '#2a332e'); q.addColorStop(.5, '#181f1b'); q.addColorStop(1, '#0d110e'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  g.beginPath(); o.line.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineTo(o.line[o.line.length - 1][0], H); g.lineTo(o.line[0][0], H); g.closePath(); g.fill();   // the body meets its own line
  const A = Breeds.artFor(d && d.breeds && d.breeds.length ? d.breeds : ['frenchie']), hw = { narrow: 118, apple: 130, egg: 124, round: 138, wide: 168, big: 160 }[A.head] || 138;
  innerEars(g, A, hw);
  return { ...o, cut: c, sil: 1, eyes: { dx: hw * .47, y: A.head === 'wide' ? 330 : 318, r: Math.max(13, hw * .115), m: { short: 70, medium: 84, long: 98 }[A.muzzle] || 84, w: { short: 78, medium: 66, long: 58 }[A.muzzle] || 66 } };
}
// a dog without a photo is a shape in the dusk with two eyes: they look about, they blink, they judge
const GAZE = { x: .55, y: .1, shut: 0 }, SILS = new Map();
function silFace(g, e) { const y = e.y + e.m, q = g.createRadialGradient(390, y - 6, 4, 390, y, e.w * 1.150); q.addColorStop(0, 'rgba(255,236,206,.12)'); q.addColorStop(.7, 'rgba(255,236,206,.05)'); q.addColorStop(1, 'rgba(255,236,206,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(390, y + 8, e.w * 1.150, e.w * .86, 0, 0, 7); g.fill(); g.fillStyle = '#0a0d0b'; g.beginPath(); g.ellipse(390, y - e.w * .30, e.w * .30, e.w * .205, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,236,206,.42)'; g.lineWidth = 2.400; g.lineCap = 'round'; g.beginPath(); g.ellipse(390, y - e.w * .30, e.w * .22, e.w * .13, 0, Math.PI * 1.180, Math.PI * 1.620); g.stroke(); g.strokeStyle = 'rgba(10,13,11,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(390, y - e.w * .10); g.lineTo(390, y + e.w * .10); g.stroke(); g.beginPath(); g.moveTo(390 - e.w * .34, y + e.w * .16); g.quadraticCurveTo(390 - e.w * .12, y + e.w * .27, 390, y + e.w * .10); g.quadraticCurveTo(390 + e.w * .12, y + e.w * .27, 390 + e.w * .34, y + e.w * .16); g.stroke(); }
function silEyes(g, e) { if (!e) return; silFace(g, e); for (const s of [-1, 1]) { const x = 390 + s * e.dx, y = e.y, r = e.r; if (GAZE.shut) { g.strokeStyle = 'rgba(246,239,224,.75)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r * .9, y + 2); g.quadraticCurveTo(x, y + r * .5, x + r * .9, y + 2); g.stroke(); continue; } g.save(); g.beginPath(); g.rect(x - r * 2, y - r * .42, r * 4, r * 3); g.clip(); g.fillStyle = '#f6efe0'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#141916'; g.beginPath(); g.arc(x + GAZE.x * r * .46, y + GAZE.y * r * .4, r * .56, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(x + GAZE.x * r * .46 + r * .16, y - r * .14, r * .13, 0, 7); g.fill(); g.restore(); } }
function silTick() { for (const [cv, q] of SILS) { if (!cv.isConnected) SILS.delete(cv); else if (cv.offsetParent) olPaint(cv, q.o, q.P, q.scene); } }
setInterval(() => { if (document.hidden || !SILS.size || calmMotion()) return; const r = Math.random(); if (r < .5) { GAZE.shut = 1; silTick(); setTimeout(() => { GAZE.shut = 0; silTick(); }, 130); } else if (r < .8) { GAZE.x = [-.75, -.2, .55, .85][Math.floor(Math.random() * 4)]; GAZE.y = [.1, -.1, .45][Math.floor(Math.random() * 3)]; silTick(); } }, 1900);
const DOGV = {};
function dogVector(art, pal) {
  const key = [art.head, art.ears, art.coat, art.muzzle].join(); let V = DOGV[key];
  if (!V) { const c = bustShape({ breeds: [art.id] }), W = c.width, H = c.height, p = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, at = (u, v) => p[(Math.min(H - 1, (v * H) | 0) * W + Math.min(W - 1, (u * W) | 0)) * 4 + 3] / 255, m = [];
    const o = olTrace(at, W, H, { off: .030, sig: .022, cut: .90, close: .06 }), f = olTrace(at, W, H, { off: .002, sig: .008, cut: .999, close: .012 }), hw = { narrow: 118, apple: 130, egg: 124, round: 138, wide: 168, big: 160 }[art.head] || 138, ey = art.head === 'wide' ? 330 : 318, k = .5, q = P => P.map(([x, y]) => [130 + (x - 390) * k, 130 + (y - ey) * k]);
    if (!o || !f) return ''; V = DOGV[key] = { line: resamp(q(o.line), 120), body: resamp(q(o.line), 160), fold: FOLD[art.ears] ? [-1, 1].map(s => openP(q(FOLD[art.ears].map(([x, y]) => [390 + s * hw * x, y])))).join('') : '', ears: EARIN[art.ears] ? [-1, 1].map(s => smoothP(q(EARIN[art.ears].map(([x, y]) => [390 + s * hw * x, y])))).join('') : '', dx: hw * .47 * k, r: Math.max(13, hw * .115) * k * 1.080, my: ({ short: 70, medium: 84, long: 98 }[art.muzzle] || 84) * k, mw: ({ short: 78, medium: 66, long: 58 }[art.muzzle] || 66) * k }; }
  const id = 'dv' + (++olId), { dx, r, my, mw } = V, y = 130, ny = y + my - mw * .30, tint = /^#[0-9a-f]{6}$/i.test(pal.fur || '') ? mixHex(pal.fur, '#242c28', .90) : '#29322d', B2 = V.body, L = V.line, eye = s => { const x = 130 + s * dx; return `<g class="blink" style="transform-box:fill-box;transform-origin:50% 50%"><circle cx="${x}" cy="${y}" r="${r}" fill="#f6efe0"/><g class="eyes"><circle cx="${(x + r * .25).toFixed(1)}" cy="${y}" r="${(r * .57).toFixed(1)}" fill="#141916"/><circle cx="${(x + r * .42).toFixed(1)}" cy="${(y - r * .16).toFixed(1)}" r="${(r * .15).toFixed(1)}" fill="#fff"/></g><path class="lid" d="M${(x - r * 1.200).toFixed(1)} ${(y - r * 1.200).toFixed(1)}h${(r * 2.400).toFixed(1)}v${(r * .80).toFixed(1)}h${(-r * 2.400).toFixed(1)}z" fill="#1d2420"/><path class="shut" d="M${(x - r).toFixed(1)} ${y}q${r} ${r * .7} ${2 * r} 0" stroke="#f6efe0" stroke-width="2" stroke-linecap="round" fill="none"/></g>`; };
  const nd = pth(L), glow = GLOW.map(([w, op]) => `<path d="${nd}" stroke-width="${(w * .62).toFixed(1)}" stroke-opacity="${(op * 1.050).toFixed(3)}"/>`).join('');
  return `<g id="dogArt"><defs><linearGradient id="${id}a" x1="0" y1="-20" x2="0" y2="252" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${tint}"/><stop offset=".55" stop-color="#1a211d"/><stop offset=".78" stop-color="#121713"/><stop offset=".95" stop-color="#121713" stop-opacity="0"/></linearGradient><linearGradient id="${id}b" x1="0" y1="-24" x2="0" y2="236" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff6e6"/><stop offset=".62" stop-color="#ffd9a0"/><stop offset=".84" stop-color="#f0b266" stop-opacity=".7"/><stop offset="1" stop-color="#f0b266" stop-opacity="0"/></linearGradient><linearGradient id="${id}g" x1="0" y1="-24" x2="0" y2="228" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff9f3d"/><stop offset=".72" stop-color="#ff9f3d"/><stop offset="1" stop-color="#ff9f3d" stop-opacity="0"/></linearGradient><linearGradient id="${id}e" x1="0" y1="-10" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe2ba" stop-opacity=".17"/><stop offset="1" stop-color="#ffecce" stop-opacity="0"/></linearGradient><radialGradient id="${id}c"><stop offset="0" stop-color="#ffecce" stop-opacity=".17"/><stop offset=".7" stop-color="#ffecce" stop-opacity=".07"/><stop offset="1" stop-color="#ffecce" stop-opacity="0"/></radialGradient></defs>
<g class="dgl" fill="none" stroke="url(#${id}g)" stroke-linecap="round" stroke-linejoin="round">${glow}</g><path d="${pth(B2)}L${B2[B2.length - 1][0].toFixed(1)} 256L${B2[0][0].toFixed(1)} 256Z" fill="url(#${id}a)"/>${V.ears ? `<path d="${V.ears}" fill="url(#${id}e)"/>` : ''}${V.fold ? `<path d="${V.fold}" fill="none" stroke="#ffd9a0" stroke-opacity=".42" stroke-width="2" stroke-linecap="round"/>` : ''}<path class="dln" d="${nd}" fill="none" stroke="url(#${id}b)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<ellipse cx="130" cy="${(y + my + 4).toFixed(1)}" rx="${(mw * 1.150).toFixed(1)}" ry="${(mw * .88).toFixed(1)}" fill="url(#${id}c)"/>${eye(-1)}${eye(1)}
<path class="brw" d="M${130 - dx - r} ${y - r * 1.500}q${r} ${-r * .8} ${r * 2} ${-r * .3}M${130 + dx + r} ${y - r * 1.500}q${-r} ${-r * .8} ${-r * 2} ${-r * .3}" stroke="#ffecce" stroke-opacity=".7" stroke-width="2.200" fill="none" stroke-linecap="round"/><path class="brg" d="M${130 - dx - r} ${y - r * 1.700}l${r * 2} ${r * .8}M${130 + dx + r} ${y - r * 1.700}l${-r * 2} ${r * .8}" stroke="#ffecce" stroke-opacity=".7" stroke-width="2.200" fill="none" stroke-linecap="round"/>
<ellipse cx="130" cy="${ny.toFixed(1)}" rx="${(mw * .31).toFixed(1)}" ry="${(mw * .21).toFixed(1)}" fill="#070a08"/><path d="M${(130 - mw * .17).toFixed(1)} ${(ny - mw * .09).toFixed(1)}q${(mw * .12).toFixed(1)} ${(-mw * .07).toFixed(1)} ${(mw * .22).toFixed(1)} ${(-mw * .04).toFixed(1)}" stroke="#ffecce" stroke-opacity=".6" stroke-width="1.500" fill="none" stroke-linecap="round"/>
<path d="M130 ${(ny + mw * .2).toFixed(1)}v${(mw * .2).toFixed(1)}" stroke="#070a08" stroke-width="2.200" stroke-linecap="round"/><path class="smile" d="M${(130 - mw * .36).toFixed(1)} ${(ny + mw * .46).toFixed(1)}q${(mw * .22).toFixed(1)} ${(mw * .14).toFixed(1)} ${(mw * .36).toFixed(1)} ${(-mw * .06).toFixed(1)}q${(mw * .14).toFixed(1)} ${(mw * .2).toFixed(1)} ${(mw * .36).toFixed(1)} ${(mw * .06).toFixed(1)}" stroke="#070a08" stroke-width="2.200" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path class="flat" d="M${(130 - mw * .26).toFixed(1)} ${(ny + mw * .52).toFixed(1)}q${(mw * .26).toFixed(1)} ${(-mw * .12).toFixed(1)} ${(mw * .52).toFixed(1)} 0" stroke="#070a08" stroke-width="2.200" fill="none" stroke-linecap="round"/><text class="zz" x="206" y="96">z</text><text class="zz" x="220" y="76">z</text></g>`;
}
const olSrc = d => dogPhoto(d);
const olKey = d => { const s = olSrc(d); return s ? `p${OLV}${olHash(s)}${d.heroK || ''}` : `a${OLV}${(d.breeds || []).join('-')}`; };
// ready now, or null while it's being worked out
const olNow = d => { const m = d && OLM[d.id]; return m && m.k === olKey(d) ? m : null; };
function olFor(d) {
  if (!d) return Promise.resolve(null); const k = olKey(d), have = olNow(d); if (have) return Promise.resolve(have); if (OLJ[d.id + k]) return OLJ[d.id + k];
  const job = (async () => {
    let r = null; const src = olSrc(d);
    if (src) {
      let hd = ''; if (d.heroK) { try { const v = await PicDB.get('hero-' + d.id); hd = (v && v.full) || ''; } catch {} }
      if (d.ol && d.ol.k === k) { try { const im = await loadImg(d.ol.hd && hd ? hd : src), mk = await loadImg(d.ol.m), o = { ...d.ol, w: d.ol.w, h: d.ol.h, line: d.ol.line.map(p => [p[0], p[1]]) }; r = { ...o, cut: olCompose(im, o, mk) }; } catch {} }
      if (!r && !(d.ol && d.ol.k === k && d.ol.no)) {
        let res = null, usedHd = 0; if (hd) { res = await olFromImage(hd, 1200).catch(() => null); usedHd = res ? 1 : 0; } if (!res) res = await olFromImage(src, 1200).catch(e => { if (/outline/.test(e && e.message)) throw e; return null; });
        if (res) { const o = res.o; r = { ...o, cut: olCompose(res.im, o, res.mask) }; const q = v => Math.round(v * 10) / 10; d.ol = { k, hd: usedHd, w: o.w, h: o.h, box: o.box.map(q), t: o.t, line: o.line.map(p => [q(p[0]), q(p[1])]), m: res.mask.toDataURL('image/png') }; }
        else { d.ol = { k, no: 1 }; setTimeout(() => toast(`I couldn’t pick ${d.name} out of that photo. One where ${pron(d).subj} stands out from the background works best.`, () => openEditor(d), 'Change it'), 900); }
        Store.saveDog(d).catch(() => {});
      }
    }
    if (!r) r = await olArt(d); if (r) { r.k = k; OLM[d.id] = r; } return r;
  })().catch(async () => { const r = await olArt(d).catch(() => null); if (r) { r.k = k; r.tmp = 1; OLM[d.id] = r; } return r; }).finally(() => { delete OLJ[d.id + k]; });
  return OLJ[d.id + k] = job;
}
// where she goes on a screen: feet or fade at `bot`, never above `top`, running off the side she runs off in the photo
function olPlace(o, W, top, bot, o2 = {}) {
  const [x0, y0, x1, y1] = o.box, bw = x1 - x0, bh = y1 - y0, room = bot - top; let s = W * (o2.w || (o.t.l || o.t.r ? 1.0 : o.sil ? .98 : .84)) / bw; const max = room / bh;
  if (s > max) s = o.t.b ? Math.min(s, Math.max(max, s * .001 + max * 1.42)) : max; if (o2.max) s = Math.min(s, o2.max / bh);
  const l = o.t.r && !o.t.l ? W + bw * s * .02 - x1 * s : o.t.l && !o.t.r ? -bw * s * .02 - x0 * s : W / 2 - (x0 + bw / 2) * s; const hh2 = bh * s, t = hh2 > room ? top - y0 * s : bot - y1 * s; return { s, l, t };
}
const olCss = (o, P) => o.line.map(p => [p[0] * P.s + P.l, p[1] * P.s + P.t]);
const pth = P => 'M' + P.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L');
const ptAt = (P, f) => P[Math.round(Math.max(0, Math.min(1, f)) * (P.length - 1))];
const seg01 = (P, a, b) => P.slice(Math.round(Math.max(0, a) * (P.length - 1)), Math.round(Math.min(1, b) * (P.length - 1)) + 1);
const LT = { warm: ['#ffffff', '#fff0d6', '#ff9f3d'], amber: ['#fff3dd', '#f3b368', '#f0b266'], cool: ['#f2f8fb', '#b9ccd8', '#cfe0ea'] };
let olId = 0;
const lenOf = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return Math.ceil(s) + 2; };
// Safari ignores blur filters inside a drawing, so the glow is built from stacked strokes: wide and faint to narrow and bright
const GLOW = [[44, .022], [36, .026], [29, .034], [23, .044], [18, .058], [13.500, .076], [9.500, .10], [6.500, .13]];
function litLine(P, o = {}) { if (P.length < 2) return ''; const [a, b, gl] = LT[o.tone || 'amber'], id = 'lw' + (++olId), pp = pth(P), k = (o.gw || 10) / 10, g = (o.glow == null ? .7 : o.glow) * 1.150, n = lenOf(P), st = `style="--len:${n}"`; return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><g fill="none" stroke="${gl}" stroke-linecap="round" stroke-linejoin="round">${GLOW.map(([w, op]) => `<path class="lgw" ${st} d="${pp}" stroke-width="${(w * k).toFixed(1)}" stroke-opacity="${(op * g).toFixed(3)}"/>`).join('')}</g><path class="lln" ${st} d="${pp}" fill="none" stroke="url(#${id})" stroke-width="${o.w || 2.8}" stroke-linecap="round" stroke-linejoin="round"/>`; }
const dimLine = (P, o = .55, w = 1.3) => P.length < 2 ? '' : `<path d="${pth(P)}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`;
// scenes light her: the same photo, graded to match the sky she's standing under
const GRADE = {
  dawn: ['#e9cfc6', .85, 'l', '255,190,150', .30, '70,74,110', .28], day: ['#eef0ea', .5, 'r', '255,250,235', .16, '50,70,90', .16], cloud: ['#cdd3d2', .75, 'r', '210,220,222', .08, '50,60,66', .24],
  dusk: ['#e6cfae', .85, 'r', '255,176,92', .34, '44,58,72', .34], night: ['#93a2c0', .82, 'r', '160,190,235', .22, '12,18,38', .34], rain: ['#aebabd', .92, 'r', '190,206,212', .08, '30,40,46', .36], snow: ['#d5dce4', .7, 'l', '235,242,250', .14, '70,82,98', .2], fog: ['#c3cac8', .85, 'r', '225,228,220', .1, '80,90,90', .2], studio: ['#d9d2c6', .7, 'l', '255,222,180', .12, '20,24,22', .4]
};
function olGrade(o, scene) {
  if (o.sil) { const c = mkCanvas(o.cut.width, o.cut.height); const g = c.getContext('2d'); g.drawImage(o.cut, 0, 0); silEyes(g, o.eyes); return c; }
  o.gr = o.gr || {}; if (o.gr.k === scene) return o.gr.c; const G = GRADE[scene] || GRADE.studio, w = o.cut.width, h = o.cut.height, c = mkCanvas(w, h), g = c.getContext('2d'), [x0, , x1] = o.box, lx = G[2] === 'r' ? x1 : x0, dx = G[2] === 'r' ? x0 : x1;
  g.drawImage(o.cut, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = G[1]; g.fillStyle = G[0]; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
  const sh = g.createLinearGradient(dx, 0, (x0 + x1) / 2, 0); sh.addColorStop(0, `rgba(${G[5]},${G[6]})`); sh.addColorStop(1, `rgba(${G[5]},0)`); g.globalCompositeOperation = 'source-over'; g.fillStyle = sh; g.fillRect(0, 0, w, h);
  const li = g.createLinearGradient(lx, 0, (x0 + x1) / 2, 0); li.addColorStop(0, `rgba(${G[3]},${G[4]})`); li.addColorStop(1, `rgba(${G[3]},0)`); g.globalCompositeOperation = 'screen'; g.fillStyle = li; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(o.cut, 0, 0); o.gr = { k: scene, c }; return c;
}
// draw her cutout into a <canvas> that's already on the page
function olPaint(cv, o, P, scene) { if (o.sil) SILS.set(cv, { o, P, scene }); else SILS.delete(cv); const s = olGrade(o, scene); if (cv.width !== s.width || cv.height !== s.height) { cv.width = s.width; cv.height = s.height; } const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(s, 0, 0); cv.style.width = `${(o.w * P.s).toFixed(1)}px`; cv.style.height = `${(o.h * P.s).toFixed(1)}px`; cv.style.left = `${P.l.toFixed(1)}px`; cv.style.top = `${P.t.toFixed(1)}px`; }
/* ---------- The wardrobe, redrawn for the new dog: quiet colours, one lit edge, fitted to each breed's head ---------- */
const RIM = 'stroke="#fff3dd" stroke-opacity=".72" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
const bandana = (a, b, pat) => `<path d="M70 210Q130 240 190 210Q172 236 136 256Q130 259 124 256Q88 236 70 210Z" fill="${a}"/>${pat}<path d="M70 210Q130 240 190 210L186 218Q130 248 74 218Z" fill="${b}"/><path d="M70 210Q130 240 190 210" fill="none" ${RIM}/>`;
const bloom = (x, y, r, c) => `<g>${[0, 72, 144, 216, 288].map(a => { const t = (a - 90) * Math.PI / 180; return `<circle cx="${(x + Math.cos(t) * r * .62).toFixed(1)}" cy="${(y + Math.sin(t) * r * .62).toFixed(1)}" r="${(r * .52).toFixed(1)}" fill="${c}"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="${(r * .34).toFixed(1)}" fill="#f3b368"/></g>`;
const WARDART = {
  'band-red': bandana('#d8503f', '#b63c2f', '<g fill="#ffe9d6"><circle cx="104" cy="237" r="2.4"/><circle cx="156" cy="237" r="2.4"/><circle cx="130" cy="249" r="2.4"/><circle cx="117" cy="246" r="1.7"/><circle cx="143" cy="246" r="1.7"/></g>'),
  'band-navy': bandana('#3c5c9e', '#2c4680', '<path d="M101 236l5 3M122 248l5 1M138 246l5-3M155 237l4-3" stroke="#f2ead9" stroke-width="2.400" stroke-linecap="round"/>'),
  'band-plaid': bandana('#3f7d5e', '#2f6248', '<path d="M92 232L168 232M112 246L148 246M104 226L122 253M130 236L130 257M156 226L138 253" stroke="#e8c98a" stroke-opacity=".75" stroke-width="2"/>'),
  bowtie: `<path d="M130 226C118 209 102 205 96 211C92 221 92 233 96 243C102 249 118 245 130 230ZM130 226C142 209 158 205 164 211C168 221 168 233 164 243C158 249 142 245 130 230Z" fill="#8a3345" ${RIM}/><path d="M104 219Q114 223 122 227M104 236Q114 232 122 229M156 219Q146 223 138 227M156 236Q146 232 138 229" stroke="#5e1f2d" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="122" y="218" width="16" height="19" rx="6" fill="#a8455a" ${RIM}/>`,
  pearls: Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = 71 + t * 118, y = 211 + Math.sin(t * Math.PI) * 24, r = 4.2 + Math.sin(t * Math.PI) * 1.900; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#efe4d0"/><circle cx="${(x - r * .3).toFixed(1)}" cy="${(y - r * .35).toFixed(1)}" r="${(r * .32).toFixed(1)}" fill="#fff"/>`; }).join(''),
  scarf: `<path d="M150 228L156 262Q165 265 174 261L169 222Z" fill="#a94434" ${RIM}/><path d="M154.500 250L172.500 247" stroke="#f1e3c8" stroke-width="4"/><path d="M66 205Q130 243 194 205Q198 214 196 224Q130 262 64 224Q62 214 66 205Z" fill="#c9563f"/><path d="M84 214L82 232M106 222L105 241M154 222L155 241M176 214L178 232" stroke="#f1e3c8" stroke-width="5" stroke-linecap="round"/><path d="M66 205Q130 243 194 205" fill="none" ${RIM}/>`,
  party: `<g transform="rotate(-9 130 90)"><path d="M104 90L126 24Q130 16 134 24L156 90Q130 99 104 90Z" fill="#7f9cc2" ${RIM}/><path d="M111 70Q130 77 149 70L153 82Q130 90 107 82Z" fill="#f3b368"/><path d="M118 48Q130 53 142 48L145 58Q130 64 115 58Z" fill="#f1e3c8"/><circle cx="130" cy="18" r="8" fill="#f3b368"/></g>`,
  beanie: `<path d="M80 86C80 34 180 34 180 86Z" fill="#c9563f" ${RIM}/><path d="M104 82Q106 58 118 49M130 82L130 46M156 82Q154 58 142 49" stroke="#a94434" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="73" y="78" width="114" height="20" rx="10" fill="#f1e3c8"/><path d="M92 83L92 93M111 83L111 93M130 83L130 93M149 83L149 93M168 83L168 93" stroke="#d5c19b" stroke-width="2.400" stroke-linecap="round"/><circle cx="130" cy="40" r="12" fill="#f7efdf"/>`,
  flowers: `<path d="M80 92Q130 62 180 92" stroke="#6f9a7f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M93 80q-8 -9 -2 -14q8 4 6 13zM167 80q8 -9 2 -14q-8 4 -6 13zM118 70q-6 -10 1 -15q7 6 4 15zM143 70q6 -10 -1 -15q-7 6 -4 15z" fill="#6f9a7f"/>${bloom(84, 88, 9, '#efe4d0')}${bloom(106, 77, 11, '#e58a9c')}${bloom(130, 72, 13, '#f7efdf')}${bloom(154, 77, 11, '#d8606f')}${bloom(176, 88, 9, '#efe4d0')}`,
  crown: `<path d="M98 90L92 50L113 68L130 38L147 68L168 50L162 90Q130 99 98 90Z" fill="#f0b266" ${RIM}/><path d="M97 80Q130 89 163 80L162 90Q130 99 98 90Z" fill="#c98534"/><circle cx="130" cy="38" r="4.500" fill="#fff3dd"/><circle cx="92" cy="50" r="3.600" fill="#fff3dd"/><circle cx="168" cy="50" r="3.600" fill="#fff3dd"/><circle cx="130" cy="74" r="4.500" fill="#d8503f"/>`,
  santa: `<path d="M84 86C86 48 118 24 158 34C186 41 204 62 208 88C196 74 186 66 176 63C178 72 178 80 176 86Z" fill="#cf4436" ${RIM}/><path d="M158 34C168 42 174 52 176 63" stroke="#a83227" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="76" y="78" width="108" height="21" rx="10.500" fill="#f7efdf"/><circle cx="209" cy="94" r="11" fill="#f7efdf"/>`,
  bow: `<g transform="rotate(14 166 82)"><path d="M166 80C156 66 144 64 141 69C139 77 139 87 141 95C144 100 156 98 166 84ZM166 80C176 66 188 64 191 69C193 77 193 87 191 95C188 100 176 98 166 84Z" fill="#e58a9c" ${RIM}/><rect x="160" y="74" width="12" height="16" rx="5" fill="#f2b3bf" ${RIM}/></g>`,
  shades: `<path d="M75 118Q100 113 124 119Q126 144 104 146Q78 146 75 118ZM185 118Q160 113 136 119Q134 144 156 146Q182 146 185 118Z" fill="#0a0d0c" ${RIM.replace('.72', '.95').replace('1.6', '2.2')}/><path d="M124 121Q130 117 136 121" stroke="#fff3dd" stroke-width="2.600" fill="none"/><path d="M84 123L93 122M145 123L154 122" stroke="#fff3dd" stroke-opacity=".8" stroke-width="2.600" stroke-linecap="round"/><path d="M84 138L104 121M146 138L166 121" stroke="#f3b368" stroke-opacity=".28" stroke-width="6" stroke-linecap="round"/>`,
  hearts: `<path d="M100 148C82 137 76 126 79 118C83 110 95 111 100 120C105 111 117 110 121 118C124 126 118 137 100 148ZM160 148C142 137 136 126 139 118C143 110 155 111 160 120C165 111 177 110 181 118C184 126 178 137 160 148Z" fill="#d8506a" fill-opacity=".94" ${RIM.replace('.72', '.95').replace('1.6', '2.2')}/><path d="M122 121Q130 116 138 121" stroke="#fff3dd" stroke-width="2.600" fill="none"/><path d="M87 121Q89 117 93 118M147 121Q149 117 153 118" stroke="#fff" stroke-opacity=".8" stroke-width="2.400" fill="none" stroke-linecap="round"/>`,
  rosette: `<path d="M120 236L111 261L122 256L129 264L133 238ZM140 236L149 261L138 256L131 264L127 238Z" fill="#c9563f"/>${Array.from({ length: 12 }, (_, i) => { const t = i * Math.PI / 6; return `<circle cx="${(130 + Math.cos(t) * 15).toFixed(1)}" cy="${(226 + Math.sin(t) * 15).toFixed(1)}" r="5.400" fill="#f0b266"/>`; }).join('')}<circle cx="130" cy="226" r="14" fill="#f0b266"/><circle cx="130" cy="226" r="11" fill="#fff3dd"/><path d="M125 226l3.500 4 7 -8" stroke="#8a4a1c" stroke-width="2.800" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  monocle: '<circle cx="160" cy="130" r="17" fill="#fff3dd" fill-opacity=".10" stroke="#f3b368" stroke-width="3.400"/><path d="M151 122Q155 117 161 117" stroke="#fff" stroke-opacity=".8" stroke-width="2.200" fill="none" stroke-linecap="round"/><path d="M175 139Q188 172 176 206" stroke="#f3b368" stroke-width="1.800" fill="none"/>'
};
for (const w of WARD) if (WARDART[w[0]]) w[4] = WARDART[w[0]];
// every head is a different shape, so collars, glasses and hats are placed from the drawing itself
function wearFit(slot, d) {
  const art = Breeds.artFor(d && d.breeds && d.breeds.length ? d.breeds : ['frenchie']), key = [art.head, art.ears, art.coat, art.muzzle].join(); if (!DOGV[key]) { try { dogVector(art, {}); } catch {} }
  const V = DOGV[key]; if (!V) return ''; const R = V.line.filter(p => p[0] > 130), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  if (slot === 'face') { const k = clamp(V.dx / 30, .72, 1.4); return `translate(130 130) scale(${k.toFixed(3)}) translate(-130 -130)`; }
  if (slot === 'head') { const top = Math.min(...V.line.filter(p => Math.abs(p[0] - 130) < 7).map(p => p[1])), k = V.ears ? clamp(V.dx / 40, .58, .82) : clamp(V.dx / 32, .72, 1.050); return `translate(130 ${(top + 13).toFixed(1)}) scale(${k.toFixed(3)}) translate(-130 -90)`; }
  const at = y => { let b = R[0]; for (const p of R) if (p[1] > 160 && Math.abs(p[1] - y) < Math.abs(b[1] - y)) b = p; return b[0] - 130; }, low = Math.max(...R.map(p => p[1])), y = Math.min(204, low - 6), k = clamp(at(y + 4) / 60, .62, 1.300);
  return `translate(130 ${y.toFixed(1)}) scale(${k.toFixed(3)} ${clamp(k, .70, .94).toFixed(3)}) translate(-130 -212)`;
}
/* ---------- When she's unwell: anything you've noted in the last two days outranks every cheerful headline ---------- */
const ILL_ACUTE = ['Vomiting', 'Diarrhoea', 'Not eating', 'Low energy', 'Limping', 'Coughing or sneezing', 'Drinking a lot'], BETTER = 'Feeling better';
function sickNow(d) {
  const c = careOf(d), now = Date.now(), all = (c.health || []).filter(x => now - x.t < 2 * DAY && x.t <= now + 6e4), okAt = Math.max(0, ...all.filter(x => x.type === BETTER).map(x => x.at || x.t)), list = all.filter(x => x.type !== BETTER && (x.at || x.t) > okAt).sort((a, b) => b.t - a.t); if (!list.length) return null;
  const P = pron(d), kinds = [...new Set(list.map(x => x.type))], real = kinds.filter(k => k !== 'Other'), acute = real.filter(k => ILL_ACUTE.includes(k)), age = monthsOld(d), st = needsOf(d).stage, frail = st === 'puppy' || st === 'senior' || (age != null && age < 6), gut = acute.some(k => ['Vomiting', 'Diarrhoea', 'Not eating'].includes(k)), sickTwice = list.filter(x => x.type === 'Vomiting').length > 1;
  const names = real.map(lcf), said = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] || '', when = list.every(x => x.t >= day0(now)) ? 'today' : 'in the last two days', num = (c.contacts && (c.contacts.emerg || c.contacts.vet)) || null, tel = num && (num.p || '').replace(/[^\d+]/g, '');
  const base = { list, kinds: real, said, when, tel, vet: num && num.n };
  if (!real.length) return { ...base, lvl: 'note', big: 'You noted something', small: when, t: `You noted something about ${P.obj} ${when}`, s: `${list[0].note ? `“${list[0].note.slice(0, 90)}”. ` : ''}If ${P.subj} seems unwell or you’re worried, call your vet.` };
  if (acute.length > 1 || sickTwice || (frail && gut)) return { ...base, lvl: 'urgent', big: real.length > 1 ? `${real.length} signs` : real[0], small: `noted ${when}`, t: 'Ring your vet today', s: `You’ve noted ${said}${sickTwice && real.length === 1 ? ' more than once' : ''} ${when}.${frail && acute.length < 2 && !sickTwice ? ` ${st === 'senior' ? 'Older dogs' : 'Puppies'} can get worse quickly.` : ''} Ring now if ${P.subj} collapses, struggles to breathe or keeps getting worse.` };
  return { ...base, lvl: 'warn', big: real[0], small: `noted ${when}`, t: `Keep a close eye on ${P.obj}`, s: `You’ve noted ${said} ${when}. Call your vet if it happens again, ${P.subj} has any other signs, or you’re worried.` };
}
function sickInsight(d) {
  const s = sickNow(d); if (!s || s.lvl === 'note') return null; const P = pron(d), v = s.kinds.includes('Vomiting');
  return { id: 'symptoms', lvl: s.lvl, ic: 'health', title: s.lvl === 'urgent' ? 'Ring your vet today' : `${s.kinds[0]} noted ${s.when}`, sum: s.s, what: '', todo: ['Tell the vet what you saw, how often and when. It’s all in the vet summary.', `Note whether ${P.subj}’s eating, drinking and going to the toilet as usual.`].concat(v || s.kinds.includes('Diarrhoea') ? ['Offer small amounts of water often. Ask your vet before giving any medicine or stopping food.'] : []), vet: `Straight away if ${P.subj} collapses, struggles to breathe, has a fit, has a swollen belly, keeps retching with nothing coming up, or may have eaten something poisonous.`, src: v ? ['pdsaV'] : s.kinds.includes('Diarrhoea') ? ['pdsaD'] : [], act: ['Add another sign', 'health'] };
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-better],[data-sickvet]'); if (!b) return; const d = activeDog(); if (!d) return; if ('sickvet' in b.dataset) { $('ctEdit').click(); return; }
  const n = Date.now(), en = { id: uidGen(), t: n, at: n, type: BETTER, note: '', img: '' }, c = careOf(d); c.health.push(en); const paint = () => { saveCare(d); renderCare(); paintCareHero(d); paintToday(); }; paint(); toast(`Good. It stays in ${d.name}’s notes in case the vet asks.`, () => { const i = c.health.indexOf(en); if (i >= 0) c.health.splice(i, 1); paint(); }, 'Undo'); });

/* ---------- The sky she's standing under: real sunrise, sunset and weather pick the scene ---------- */
const MARK = 'M7.4 19.2C5.1 17.7 4.2 15.2 4.6 12.5 3.2 9.3 2.9 5.5 4.4 3.9 6.3 2.7 8.4 5.6 9.4 8.3 11 7.8 13 7.8 14.6 8.3 15.6 5.6 17.7 2.7 19.6 3.9 21.1 5.5 20.8 9.3 19.4 12.5 19.8 15.2 18.9 17.7 16.6 19.200M11.2 14.600h1.6';
const markSvg = (w = 1.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${MARK}"/></svg>`;
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
function sunTimes() {
  const w2 = store.get('wx2', null), n = Date.now(), d0 = day0(n), hit = a => a && a.find(s => s > d0 && s < d0 + DAY + 3 * 3600000), sr = w2 && hit(w2.sunrise), ss = w2 && hit(w2.sunset);
  // without a location: a rough guess for the time of year, only used to choose the picture
  if (sr && ss) return { sr, ss, real: 1, next: (w2.sunrise || []).find(s => s > n) }; const k = Math.cos((new Date().getMonth() + new Date().getDate() / 30 - 5.700) / 12 * Math.PI * 2); return { sr: d0 + (7 - 1.500 * k) * 3600000, ss: d0 + (18.500 + 2 * k) * 3600000 };
}
function sceneNow() {
  const w = wxNow(), k = w ? wxKindOf(w) : '', n = Date.now(), s = sunTimes(), M = 60000;
  const tod = n < s.sr - 40 * M || n > s.ss + 45 * M ? 'night' : n < s.sr + 70 * M ? 'dawn' : n > s.ss - 95 * M ? 'dusk' : 'day';
  let scene = tod; const wet = ['rain', 'drizzle', 'storm'].includes(k);
  if (tod !== 'night') { if (wet) scene = 'rain'; else if (k === 'snow') scene = 'snow'; else if (k === 'fog') scene = 'fog'; else if (k === 'clouds' && tod === 'day') scene = 'cloud'; }
  return { scene, tod, kind: k, wet, tone: ['rain', 'cloud', 'snow', 'fog'].includes(scene) ? 'cool' : 'warm', s, w };
}
const minsTxt = m => m < 50 ? `${Math.max(5, Math.round(m / 5) * 5)} minutes` : m < 80 ? 'An hour' : m < 105 ? 'An hour and a half' : `${Math.round(m / 60)} hours`;
// top right of Today: the one fact about outside that matters now
function skyLine() {
  const C = sceneNow(), n = Date.now(), w2 = store.get('wx2', null), w = C.w; if (!w) return 'Set location';
  const ahead = w2.hours.filter(h => h.t > n - 3600000 && h.t < n + 14 * 3600000), isWet = h => ['rain', 'drizzle', 'storm'].includes(wxKindOf(h));
  if (C.wet) { const dry = ahead.find((h, i) => i && !isWet(h)); return dry ? `Rain until ${hh(dry.t)}` : 'Rain all day'; }
  if (C.kind === 'snow') return 'Snow. Big day'; const rain = ahead.find(h => h.t > n && h.t < n + 4 * 3600000 && isWet(h)); if (rain && C.tod !== 'night') return `Dry until ${hh(rain.t)}`;
  if (C.tod === 'night') { const nx = C.s.next; return nx ? `Sunrise ${hh(nx)}` : `${Math.round(w.temp)}° and dark`; }
  if (C.s.real && C.s.ss - n < 5 * 3600000 && C.s.ss > n) return `Light until ${hh(C.s.ss)}`;
  return `${Math.round(w.temp)}° and ${WMO(w.code)[0].toLowerCase()}`;
}

/* ---------- One line, in her voice, for the moment she's in ---------- */
const lcf = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
const HEAD = {
  sass: { first: ['No walk yet. I’ve noticed.', 'My lead is right there.', 'I’m dressed. Are you?'], one: ['One walk down. One outstanding.'], more: ['Good start. Now do it again.', 'That was the warm-up.'], rain: ['It’s raining. I’ve made plans.', 'I don’t do drizzle.'], grim: ['It’s grim. I’m staying in.', 'Quick loo trips. I mean quick.'], hot: ['It’s too hot for this face.', 'I’ll be on the tiles.'], done: ['Walks done. You may go.', 'I’m off duty.'], night: ['I’m in my pyjamas.', 'Office hours are over.'], hungry: m => [`${m} is late. Explain.`, 'My bowl. It’s empty.'], over: w => [`${w}. Overdue. Just saying.`] },
  posh: { first: ['One hasn’t been walked.', 'The lead, if you’d be so kind.'], one: ['A second outing would suit.'], more: ['Splendid start. Do continue.', 'A second outing would suit.'], rain: ['I don’t do drizzle, darling.', 'This weather is beneath me.'], grim: ['Frightful out. I shan’t go far.', 'Brief outings only, I think.'], hot: ['Far too warm for a promenade.', 'I shall recline on the tiles.'], done: ['That will be all.', 'I’m quite content. Carry on.'], night: ['I have retired for the evening.', 'One doesn’t do evenings.'], hungry: m => [`${m} appears to be late.`, 'The kitchen has gone quiet.'], over: w => [`${w} is overdue. Do see to it.`] },
  drama: { first: ['No walk. NONE. I’m fading.', 'I’ve forgotten what grass is.'], one: ['One walk? ONE? More, please.'], more: ['Again! Let’s go again!', 'Don’t let it end there!'], rain: ['The sky is falling. Literally.', 'Rain! My hair! My life!'], grim: ['Outside is cancelled.', 'Nobody go out. It’s a disaster.'], hot: ['I’m melting. Fetch the fan.', 'We live on the sun now.'], done: ['Best day of my whole life.', 'I walked. I conquered. I nap.'], night: ['It’s dark. Hold me.', 'Goodnight. I’ll miss you terribly.'], hungry: m => ['I haven’t eaten in YEARS.', `${m}! Where is ${lcf(m)}?!`], over: w => [`${w} is OVERDUE. Do something!`] },
  sweet: { first: ['Is it walk time? I’m ready.', 'Could we go out soon?'], one: ['That was lovely. Again later?'], more: ['One more walk together?', 'That was lovely. Again later?'], rain: ['It’s raining. Cuddle first?', 'We could wait for the sun.'], grim: ['Not a nice day. Stay close?', 'Let’s stay in, you and me.'], hot: ['It’s very hot. Shade, please?', 'I’m warm. Water and tiles?'], done: ['Such a good day. Thank you.', 'I’m happy right here.'], night: ['Sleepy now. Stay a while?', 'Goodnight. I’m right here.'], hungry: m => [`Is it nearly ${lcf(m)}?`, 'My tummy says it’s time.'], over: w => [`Could we do my ${lcf(w)}?`] },
  goof: { first: ['Walk? WALK? Did you say walk?', 'I found the lead! It’s chewy!'], one: ['Another one! Another one!'], more: ['I have legs left. Use them.', 'Another one! Another one!'], rain: ['Puddles! Later. Puddles later!', 'Wet outside. Zoomies inside.'], grim: ['Indoor zoomies it is.', 'Weather’s broken. Got a sock?'], hot: ['Too hot. Brain’s gone floppy.', 'I’m a puddle now.'], done: ['All walked out. Snack?', 'Legs empty. Heart full.'], night: ['Bed! I love bed! Bed!', 'Sleepy. Who’s that? Oh, me.'], hungry: m => [`${m}! ${m}! ${m}!`, 'Is it food? It’s food, right?'], over: w => [`We forgot ${lcf(w)}. Classic us.`] },
  dark: { first: ['No walk yet. I’m taking notes.', 'I’ve told the neighbours.'], one: ['One walk. The inquiry continues.'], more: ['Again, or the slipper gets it.', 'One walk. The inquiry continues.'], rain: ['It’s raining. How fitting.', 'The sky and I agree today.'], grim: ['The weather has chosen violence.', 'Grim. My kind of day. Not going.'], hot: ['The sun has it in for me.', 'I’ll be in the shade. Plotting.'], done: ['You’ve earned my silence.', 'Walks done. The slippers live.'], night: ['I see better in the dark.', 'Sleep well. I’ll be watching.'], hungry: m => [`${m} is late. I know where you sleep.`, 'The bowl is empty. So is my mercy.'], over: w => [`${w} is overdue. I keep a list.`] },
  chill: { first: ['Whenever you’re ready.', 'No walk yet. No rush.'], one: ['Nice one. Maybe one more.'], more: ['Could stroll. Could nap.', 'Nice one. Maybe one more.'], rain: ['Raining. Cool. I’ll nap.', 'It’ll stop. I’ll nap.'], grim: ['Rough out there. Nap day.', 'Today’s a sofa day.'], hot: ['Too warm. Tiles are nice.', 'Shade, water, nap.'], done: ['All good here.', 'Good walk. Good sofa.'], night: ['Night, then.', 'Already half asleep.'], hungry: m => [`${m}, when you get a sec.`, 'Could eat.'], over: w => [`${w} is due. No stress.`] }
};
const vgroup = d => { const g = VGROUP[voiceOf(d).traits[0]]; return HEAD[g] ? g : 'sweet'; };
function headFor(d, k, arg) { let v = (HEAD[vgroup(d)] || HEAD.sweet)[k]; if (typeof v === 'function') v = v(arg); if (!v) return ''; return v[(new Date().getDate() + new Date().getMonth() * 3 + (k.length % 3)) % v.length]; }
function lightLeft(C) { const m = (C.s.ss - Date.now()) / 60000; return !C.s.real ? '' : C.tod === 'night' ? 'Dark out, so take a light.' : m > 0 && m < 210 ? `${cap(minsTxt(m))} of light left.` : ''; }
// what Today says and what its one button does
function todayState(d) {
  const c = careOf(d), A = agendaFor(d), wn = walkNote(d), C = sceneNow(), hr = new Date().getHours(), P = pron(d), T = A.today, walks = T.filter(r => r.ic === 'walk'), wd = walks.filter(r => r.done).length, left = walks.length - wd, L = lines(d);
  const ins = insightsFor(d)[0], over = T.find(r => r.warn && r.act && r.act.startsWith('done:')), hungry = T.find(r => r.ic === 'meal' && r.warn && !r.done), w = C.w, tf = w ? String(Math.round(w.feels != null ? w.feels : w.temp)).replace('-', '−') : null, tn = w ? (w.feels != null ? w.feels : w.temp) : 0;
  const wx = w ? `${C.wet ? cap(WMO(w.code)[0].toLowerCase()) : C.kind === 'snow' ? 'Snow' : w.code >= 45 && w.code <= 48 ? 'Foggy' : 'Dry'} and ${tf}°.` : '', walked = c.log.filter(x => x.k === 'walk' && x.t >= day0(Date.now())), mins = walked.reduce((a, x) => a + (x.dur || 0), 0);
  const film = { t: `Film ${d.name}`, a: 'film' }, go = { t: 'Start the walk', a: 'walk' }, fc = { t: w ? 'See the forecast' : 'Set your location', a: 'fc' };
  const sk = sickNow(d); if (sk && sk.lvl !== 'note') return { k: 'alert', plain: 1, t: sk.t, s: sk.s, b: { t: 'See what to do', a: 'insgo:symptoms' } };
  if (ins && ins.lvl === 'urgent') return { k: 'alert', plain: 1, t: ins.title, s: ins.sum, b: { t: 'See what to do', a: 'insgo:' + ins.id } };
  if (isBirthday(d)) return { k: 'bday', t: L.bday, s: ageText(d) ? `${cap(d.name)} is ${ageText(d).replace(' old', '')} today.` : 'Happy birthday.', b: left ? go : film };
  if (Date.now() - (d.created || 0) < 12 * 3600000 && !S.readings.length && !walked.length) return { k: 'hello', t: L.hello(d.name, voiceOf(d).callsYou), s: `Film ${P.obj} for a few seconds and I’ll read the rest.`, b: film };
  if (over) return { k: 'over', t: headFor(d, 'over', over.t), s: `${over.t}: ${lcf(over.meta)}.`, b: { t: 'Mark it done', a: over.act } };
  if (hungry && hr < 22) return { k: 'hungry', t: headFor(d, 'hungry', hungry.t), s: `${hungry.t} isn’t logged yet. If ${P.subj} turned it down, keep an eye on ${P.obj}.`, b: { t: `Log ${lcf(hungry.t)}`, a: 'log:meal' } };
  if (hr >= 21 || hr < 6) return { k: 'night', t: headFor(d, 'night'), s: walked.length ? `${walked.length === 1 ? 'One walk' : `${walked.length} walks`}${mins ? `, ${mins} minutes` : ''} today.` : 'Nothing logged today.', b: film };
  if (!left) return { k: 'done', t: d.daily && d.daily.day === ymd(Date.now()) && d.daily.text && d.daily.text.length < 70 ? d.daily.text : headFor(d, 'done'), s: `${walked.length === 1 ? 'One walk' : `${walked.length} walks`}${mins ? `, ${mins} minutes` : ''}. ${wx}`.trim(), b: film };
  if (wn.v === 'later') return { k: 'rain', t: headFor(d, C.wet ? 'rain' : w && tn >= wxLimits(d).warm ? 'hot' : 'grim'), s: `${cap(wn.win)} looks better. Quick loo trip till then.`, b: fc };
  if (wn.v === 'skip') { const hot = w && tn >= wxLimits(d).warm; return { k: 'grim', t: headFor(d, hot ? 'hot' : 'grim'), s: hot ? `Feels like ${tf}°. ${isBrachy(d) ? 'Flat-faced dogs overheat fast, so short trips in the shade.' : 'Short trips in the shade, and plenty of water.'}` : `${wx} Short trips only today.`.trim(), b: fc }; }
  const missed = homeMsg.away || (awayH >= 6 && awayH < 72 && !homeMsg.awaySaid ? (homeMsg.awaySaid = true, homeMsg.away = L.away(Math.round(awayH))) : '');
  return { k: 'walk', t: !wd && missed && missed.length < 64 ? missed : headFor(d, !wd ? 'first' : wd === 1 && left === 1 ? 'one' : 'more'), s: `${wx} ${lightLeft(C)}`.trim() || 'A good time for a walk.', b: go };
}

/* ---------- Her day, drawn along her outline: 7 in the morning at one side of her, 10 at night at the other ---------- */
const DAY_A = 7, DAY_B = 22, dayF = t => { const d = new Date(t); return (d.getHours() + d.getMinutes() / 60 - DAY_A) / (DAY_B - DAY_A); };
function dayDots(d) {
  const c = careOf(d), t0 = day0(Date.now()), now = Date.now(), A = agendaFor(d).today, out = [], { S: W, extra, H } = walkPlan(d), mh = typicalHours(c, 'meal', 3), len = H.b - H.w;
  for (const x of c.log) if (x.t >= t0 && x.k === 'meal' && x.what !== 'Treat' && x.what !== 'Chew') out.push({ t: x.t, done: 1, k: 'meal', id: x.id, l: mealName(d, x), m: `${hh(x.t)}${x.g ? `, ${x.g} g` : ''}` });
  for (const x of [...W.filter(s => s.x).map(s => s.x), ...extra]) out.push({ t: x.t, done: 1, k: 'walk', id: uidOf(x), l: 'Walk', m: `${hh(x.t)}${x.dur ? `, ${x.dur} min` : ''}` });
  for (const s of W) if (!s.x) out.push({ t: s.t, k: 'walk', l: 'Walk', late: s.late, m: s.late ? 'Not logged' : `Around ${hh(s.t)}`, slot: s, act: 'walk', b: 'Start' });
  for (const r of A) if (!r.done && r.ic === 'meal' && /^meal/.test(r.id)) { const at = { Breakfast: H.w + .75, Lunch: H.w + len * .38, Dinner: H.w + len * .72 }[r.t] || r.due + 1, u = mh.find(h => Math.abs(h - at) <= 3), t = t0 + Math.round((u == null ? at : u) * 4) / 4 * 3600000; out.push({ t, k: 'meal', l: r.t, late: t < now - 3600000, m: t < now ? 'Not logged yet' : `Around ${hh(t)}`, act: 'log:meal', b: 'Log' }); }
  return out.sort((a, b) => a.t - b.t);
}
const TD = { k: '', P: null };
function stageBox(el) { const w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight; return { W: Math.min(w, 520), ox: (w - Math.min(w, 520)) / 2, w, h }; }

function ddClose() { const t = $('hTip'); if (t) t.hidden = true; }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-dd]'); if (!b) { if (!(e.target.closest && e.target.closest('#hTip'))) ddClose(); return; }
  const x = TD.D[+b.dataset.dd], p = TD.pts[+b.dataset.dd], t = $('hTip'), W2 = $('hHero').clientWidth; if (!x) return; haptic(6);
  t.innerHTML = `<span><b>${esc(x.l)}</b><small>${esc(x.m)}</small></span>${x.done ? `<button type="button" data-ddlog="${esc(x.id)}">Edit</button>` : `<button type="button" data-ag="${x.act}">${x.b}</button>`}`; t.hidden = false; const w = t.offsetWidth; t.style.left = `${Math.max(16, Math.min(W2 - w - 16, p[0] - w / 2))}px`; t.style.top = `${p[1] < 170 ? p[1] + 26 : p[1] - 76}px`;
});
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ddlog]'); if (b) { ddClose(); openLog(b.dataset.ddlog); } });
let fitT = 0;
function fitHead(el, max, min) { const n = (el.dataset.full || el.textContent).length, s = Math.max(min || 27, Math.min(max || 43, n <= 34 ? 43 : n <= 46 ? 38 : n <= 62 ? 33 : n <= 84 ? 29 : 26)); el.style.setProperty('--fs', s); }
function renderToday30(d) {
  const T = todayState(d), say = $('hSay'); st30.t = T;
  say.classList.toggle('plain', !!T.plain); if (say.dataset.full !== T.t) { say.dataset.full = T.t; say.textContent = T.t; } fitHead(say); $('hSub').textContent = T.s || '';
  const g = $('hGo'); g.innerHTML = `<span>${esc(T.b.t)}</span>${ARROW}`; g.dataset.act = T.b.a; g.classList.toggle('alert', T.k === 'alert'); paintHead(); requestAnimationFrame(() => paintToday(d));
}
const st30 = {};
function doAct(a) { const d = activeDog(); if (a === 'film') { showTab('now'); return; } if (a.startsWith('insgo:')) { showTab('care'); return; } const x = document.createElement('button'); x.dataset.ag = a; x.hidden = true; document.body.append(x); x.click(); x.remove(); }
$('hGo').addEventListener('click', () => { const a = $('hGo').dataset.act; if (a) doAct(a); });
$('hPlus').addEventListener('click', () => { paintLogPick(); openSheetById('lgSheet'); });
function paintLogPick() {
  const d = activeDog(); if (!d) return; const c = careOf(d), t0 = day0(Date.now()), td = c.log.filter(x => x.t >= t0), n = k => td.filter(x => x.k === k).length;
  $('lgList').innerHTML = [...QLOG, ['water', 'Fresh water']].map(([k, l]) => `<button type="button" class="lgrow" data-lg="${k}"><i>${icon(k)}</i><span>${esc({ walk: 'A walk', meal: 'Food', play: 'Play', potty: 'Toilet', groom: 'A brush' }[k] || l)}</span><small>${n(k) ? `${n(k)} today` : ''}</small></button>`).join('') + `<button type="button" class="lgrow" data-lg="photo"><i>${icon('photo')}</i><span>Photos</span><small></small></button>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-lg]'); if (!b) return; const k = b.dataset.lg; closeSheets(); if (k === 'photo') $('alIn').click(); else if (k === 'water') quickLog('water'); else { const q = document.querySelector(`#qlog [data-log="${k}"]`); q && q.click(); } });
// the header: her name on the left, one fact on the right

const agoShort = t => { const m = (Date.now() - t) / 60000; return m < 3 ? 'Just now' : cap(ago(t)); };
$('hdR').addEventListener('click', () => { if (curView === 'now') { const l = document.querySelector('#viewNow .trlist'); if (l && S.readings.length) l.scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth' }); } });
addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(() => { const d = activeDog(); if (d && curView === 'home') paintToday(d); if (d && curView === 'care') paintCareHero(d); if (d && curView === 'learn') paintSignal(); if (d && curView === 'me') paintMeHero(d); if (curView === 'now') layTranslate(); }, 180); });
setInterval(() => { if (document.hidden || curView !== 'home' || PG.length) return; const d = activeDog(); if (d) { paintHead(); paintToday(d); } }, 60000);
// whenever a stage changes size (rotation, text size, fonts arriving), lay her out again
if ('ResizeObserver' in window) { const sz = new WeakMap(), stRO = new ResizeObserver(es => { for (const e of es) { const el = e.target, k = Math.round(el.clientWidth) + 'x' + Math.round(el.clientHeight); if (!el.clientHeight || sz.get(el) === k) continue; const had = sz.has(el); sz.set(el, k); if (!had && el.id !== 'hHero') continue; const d = activeDog(); if (el.id === 'hHero') { TD.k = TD.k && TD.k + '*'; d ? paintToday(d) : paintWelcome(); } else if (el.id === 'stage') layTranslate(); else if (el.id === 'lnHero' && d) paintSignal(); else if (el.id === 'meHero' && d) paintMeHero(d); } }); for (const id of ['hHero', 'stage', 'lnHero', 'meHero']) stRO.observe($(id)); }
async function paintGate() { const el = $('gate'), h = $('gateHero'); if (el.hidden) return; const o = await olArt(null).catch(() => null); if (!o) return; const W3 = h.clientWidth, WW = Math.min(W3, 520), bot = el.querySelector('.box').getBoundingClientRect().top + 14, P = olPlace(o, WW, Math.min(120, bot * .2), Math.max(200, bot)); P.l += (W3 - WW) / 2; const cv = h.querySelector('canvas'); olPaint(cv, o, P, 'night'); cv.style.setProperty('--fade', `${Math.max(40, Math.min(92, (bot - 60 - P.t) / (o.h * P.s) * 100)).toFixed(0)}%`); h.querySelector('svg').innerHTML = litLine(olCss(o, P), { tone: 'warm', w: 3, glow: .9 }); }

/* ---------- Translate: her photo fills the screen and the line traces her while she's being read ---------- */
const TR = { src: '', o: null, pct: 0, marks: [], tok: 0 };
function trStage(src, marks, ol) {
  const tok = ++TR.tok; TR.src = src || ''; TR.marks = marks || []; TR.o = null; TR.anim = 1; $('trMarks').innerHTML = ''; $('trLine').innerHTML = ''; const d = activeDog();
  if (!src) { olFor(d).then(o => { if (tok !== TR.tok) return; TR.o = o; TR.sil = 1; layTranslate(); }); return; } TR.sil = 0;
  if (ol && ol.line) { TR.o = ol; const im = $('stageImg'); im.complete && im.naturalWidth ? layTranslate() : (im.onload = layTranslate); return; }
  const im = $('stageImg'); im.onload = () => { if (tok === TR.tok) layTranslate(); };
  // the main photo already has her outline; anything new is traced now
  if (d && src === dogPhoto(d)) { olFor(d).then(o => { if (tok === TR.tok && o && !o.sil && !(d.ol && d.ol.hd)) { TR.o = o; layTranslate(); } else if (tok === TR.tok && d.ol && d.ol.hd) traceFor(src, tok); }); return; }
  return traceFor(src, tok);
}
async function traceFor(src, tok) { try { const K = TR.seen && TR.seen[src]; if (K) { if (tok === TR.tok) { TR.o = K.o; TR.mask = K.mask; layTranslate(); } return K.o; } const r = await olFromImage(src, 900); if (r && TR.seen) TR.seen[src] = r; if (!r || tok !== TR.tok) return null; TR.o = r.o; TR.mask = r.mask; layTranslate(); return r.o; } catch { return null; } }

function trProgress() { for (const p of $('trLine').querySelectorAll('.lln,.lgw')) { const n = parseFloat(p.style.getPropertyValue('--len')) || 2000; p.style.strokeDasharray = `${n} ${n}`; p.style.strokeDashoffset = String(n * (1 - TR.pct / 100)); } }
const sureT = n => n >= 60 ? 'Fairly sure' : n >= 35 ? 'A fair guess' : 'Just a guess';
function trConf(r) {
  if (r.dog_visible === false) { $('trConf').innerHTML = ''; return; }
  const A = r.alternatives && r.alternatives[0];
  $('trConf').innerHTML = `<div class="cf on"><span>${esc(r.state_label)}</span><span>${sureT(r.confidence || 0)}</span></div>` + (A && A.state_label ? `<div class="cf"><span>${esc(A.state_label)}</span><span>Could also be</span></div>` : '');
}
function trIdle() {
  const st = $('stage'), d = activeDog(); if (!st || st.classList.contains('busy')) return; st.classList.add('idle'); $('trConf').innerHTML = ''; $('acts').hidden = true; $('trFilm').hidden = false; const p = d && dogPhoto(d);
  st.classList.toggle('photo', !!p); if (p) $('stageImg').src = p; $('say').textContent = lines(d).idle; fitHead($('say'), 43, 30); $('trHint').hidden = false; TR.box = null; trStage(p || '');
}

/* ---------- Health: this week, drawn against her usual shape ---------- */
// she can talk about her routine, never about being well: the app only sees walks, food, weight and poos
const CARE_SAY = {
  sass: ['Same walks. Same dinners. Do stop looking.', 'I’m studying you too, you know.'], posh: ['One’s routine is just as it should be.', 'Do take notes. I’m fascinating.'], drama: ['NOTHING has changed. Tell everyone.', 'Watch me closely. Adoringly.'], sweet: ['A very ordinary week. My favourite.', 'You’re getting to know me.'],
  goof: ['Same walks! Same snacks! Same me!', 'Still working me out? Same.'], dark: ['Same routine as ever. Suspicious, isn’t it.', 'I’m being watched. I approve.'], chill: ['Usual routine. As you were.', 'Take your time.']
};
const DIFF_T = { walks: ['More walks', 'Fewer walks'], km: ['Going further', 'Less distance'], food: ['Eating more', 'Eating less'], weight: ['Heavier', 'Lighter'], poos: ['More poos', 'Fewer poos'] };
function careFive(d) {
  const N = normalFor(d), g = ks => { const a = ks.map(k => N.rows.find(r => r.k === k)).filter(Boolean); return a.find(r => r.moved && r.concern) || a.find(r => r.moved) || a[0]; }, ws = careOf(d).weights.slice().sort((a, b) => a.t - b.t), lw = ws[ws.length - 1], ref = lw && ws.slice().reverse().find(w => lw.t - w.t >= 14 * DAY && lw.t - w.t < 200 * DAY);
  const out = [['walks', 'Walks', g(['walks', 'walkMin'])], ['km', 'Distance', g(['km', 'walkMin'])], ['food', 'Food', g(['food', 'treats'])], ['weight', 'Weight', null], ['poos', 'Poos', g(['stool', 'poos'])]].map(([k, l, r]) => ({ k, l, r, v: r ? Math.max(-1.700, Math.min(1.700, (r.u === '%' ? r.rel / .25 : r.rel / .3) * .62)) : null, off: !!(r && r.moved && r.concern) }));
  if (lw) { const rel = ref ? (lw.kg - ref.kg) / ref.kg : 0; Object.assign(out[3], { v: Math.max(-1.700, Math.min(1.700, rel / .05 * .62)), off: Math.abs(rel) >= .05, w: lw, ref, rel, txt: `${lw.kg} kg` }); }
  return { N, five: out };
}

document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ch]'); if (!b) return; const k = b.dataset.ch, d = activeDog(); if (k === 'weight') { $('cWeight').click(); return; } const x = careFive(d).five.find(q => q.k === k), r = x && x.r; toast(r ? `${r.l}: ${r.u === '%' ? Math.round(r.r) + '%' : fmtNr(r.r, r.u) + (r.u ? ' ' + r.u : '') + ' a day'} this week, usually ${r.u === '%' ? Math.round(r.m) + '%' : fmtNr(r.m, r.u) + (r.u ? ' ' + r.u : '')}.` : `Not enough logged yet to know ${pron(d).pos} usual ${x ? x.l.toLowerCase() : ''}.`); });

/* ---------- Learn: one signal at a time, asked by the dog ---------- */
const SIGQ = { kick: 'Why do I kick the grass?', circle: 'Why do I circle before I go?', poo: 'Why do I eat poo?', grass: 'Why do I eat grass?', scav: 'Why do I hoover the pavement?', wag: 'What is my tail telling you?', bow: 'Why is my bum in the air?', lick: 'Why do I lick my lips?', growl: 'What does my growl mean?', zoom: 'Why do I get the zoomies?', ladder: 'Why do I look away from you?', bum: 'Why do I sniff bums?', playfight: 'Is this play, or a fight?', rollplay: 'Why do I flop on my back?', curve: 'Why do I walk in a curve?', mount: 'Why do I hump things?', muzzlelick: 'Why do I lick other dogs’ faces?', pull: 'Why do I pull?', frustrated: 'Why am I worse on the lead?', sniff: 'Why must I sniff everything?', freeze: 'Why do I stop dead?', roll: 'Why do I roll in fox poo?', tail: 'Why do I chase my tail?', paws: 'Why do I lick my paws?', revsneeze: 'What’s that backwards sneeze?' };
const SIGP = { scoot: 'Dragging {pos} bum along the floor', whale: 'Showing the whites of {pos} eyes', hackles: 'Fur standing up along {pos} back', lunge: 'Barking and lunging on the lead', noise: 'Scared of bangs and fireworks', snore: 'Noisy breathing and snoring', pant: 'Panting when {she}’s resting', drink: 'Drinking more than usual', head: 'Pressing {pos} head against a wall' };
LT.coral = ['#ffe9df', '#ff9d80', '#ff6a55'];
const seenSigs = d => Object.keys((store.get('sigs', {}) || {})[d.id] || {}).filter(k => BHV.some(b => b.id === k));
const SG = { i: -1 };
function sigStart() { const d = activeDog(), s = new Set(seenSigs(d)), T = lesState().today, f = BHV.findIndex(b => !s.has(b.id) && !(T && T.day === ymd(Date.now()) && T.pick == null && T.id === b.id)); SG.i = f >= 0 ? f : new Date().getDate() % BHV.length; SG.d = d.id; }
function paintSignal(dir) {
  const st = $('lnHero'), d = activeDog(); if (!st || !st.clientWidth || !d) return; if (SG.i < 0 || SG.d !== d.id) sigStart(); const b = BHV[SG.i], vet = b.v === 'vet' || b.v === 'now', cool = b.v === 'watch' || vet;
  const all = store.get('sigs', {}) || {}; (all[d.id] = all[d.id] || {})[b.id] = 1; store.set('sigs', all); if (curView === 'learn') paintHead();
  $('lnTag').className = 'vtag ' + b.v; $('lnTag').innerHTML = `<i></i>${esc({ ok: 'Perfectly normal', mostly: 'Usually normal' }[b.v] || BV[b.v])}`; const q = SIGQ[b.id] || bhFill(SIGP[b.id] || b.t, d); $('lnQ').textContent = q; $('lnQ').classList.toggle('plain', !SIGQ[b.id]); fitHead($('lnQ'), 43, 30);
  const ss = bhFill(b.m, d).split(/(?<=[.!?])\s+/); let a = ''; for (const x of ss) { if (a && (a + ' ' + x).length > 176) break; a = a ? a + ' ' + x : x; } $('lnA').textContent = a; $('lnMore').dataset.id = b.id; $('lnMore').textContent = b.v === 'now' ? 'What to do' : 'More';
  if (dir && !calmMotion()) { st.classList.remove('swap'); void st.offsetWidth; st.classList.add('swap'); }
  const o = olNow(d); if (!o) { olFor(d).then(() => { if (activeDog() === d) paintSignal(); }); return; }
  const W2 = Math.min(st.clientWidth, 480), ox = (st.clientWidth - W2) / 2, bot = st.querySelector('.lntext').offsetTop + 6, P = olPlace(o, W2, 128, bot, { w: o.sil ? .9 : .72 }); P.l += ox; const L = olCss(o, P); olPaint($('lnCut'), o, P, 'studio'); $('lnCut').style.setProperty('--fade', `${Math.max(40, Math.min(90, (bot - 56 - P.t) / (o.h * P.s) * 100)).toFixed(0)}%`); $('lnCut').hidden = !!o.photoOnly;
  const s = $('lnLine'); s.style.setProperty('--lf', `${bot - 6}px`); s.innerHTML = litLine(L, { tone: cool ? 'coral' : 'amber', w: 2.800, glow: b.v === 'mostly' ? .5 : .8 });
}
$('lnNext').addEventListener('click', () => { SG.i = (SG.i + 1) % BHV.length; const s = new Set(seenSigs(activeDog())); if (s.size < BHV.length) for (let k = 0; k < BHV.length && s.has(BHV[SG.i].id); k++) SG.i = (SG.i + 1) % BHV.length; paintSignal(1); haptic(6); });
$('lnMore').addEventListener('click', e => openBehav(e.currentTarget.dataset.id));

/* ---------- Her own page: her name, and her in front of it ---------- */
function paintMeHero(d) {
  const st = $('meHero'); if (!st || !st.clientWidth || !d) return; $('meBig').textContent = d.name; $('meBig').style.setProperty('--n', Math.max(3, d.name.length)); const o = olNow(d); if (!o) { olFor(d).then(() => { if (activeDog() === d) paintMeHero(d); }); return; }
  const W2 = Math.min(st.clientWidth, 480), ox = (st.clientWidth - W2) / 2, H2 = st.clientHeight, bot = st.querySelector('.metext').offsetTop + 8, nb = $('meBig').offsetTop + $('meBig').offsetHeight * .84, P = olPlace(o, W2, Math.max(150, nb), bot, { w: o.sil ? .94 : .84 }); P.l += ox; const L = olCss(o, P); olPaint($('meCut'), o, P, 'studio'); $('meCut').hidden = !!o.photoOnly; $('meCut').style.setProperty('--fade', `${Math.max(40, Math.min(90, (bot - 56 - P.t) / (o.h * P.s) * 100)).toFixed(0)}%`);
  $('meLine').style.setProperty('--lf', `${bot - 8}px`); $('meLine').innerHTML = litLine(L, { w: 2.600, glow: .7 });
}

/* ---------- Walks: every pause becomes a glow on the map ---------- */
// one trace, time-stamped: standing within about 12 m for 12 seconds or more counts as a sniff
function sniffsOf(tr, poos) {
  const out = []; let i = 0; while (tr && i < tr.length) { let j = i; while (j + 1 < tr.length && hav([tr[i][0], tr[i][1]], [tr[j + 1][0], tr[j + 1][1]]) < .012) j++; const s = (tr[j][2] - tr[i][2]) / 1000; if (s >= 12 && s < 900) { const k = tr.slice(i, j + 1), la = meanOf(k.map(p => p[0])), lo = meanOf(k.map(p => p[1])); if (!(poos || []).some(t => t >= tr[i][2] - 4000 && t <= tr[j][2] + 4000)) out.push([Math.round(la * 1e5) / 1e5, Math.round(lo * 1e5) / 1e5, Math.round(s)]); i = j + 1; } else i++; }
  return out;
}
function routeArt(x, w, h, o = {}) {
  const r = x.route; if (!r || r.length < 2) return ''; const k = Math.cos(r[0][0] * Math.PI / 180), X = r.map(p => p[1] * k), Y = r.map(p => p[0]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), pd = o.pad || 34, sc = Math.min((w - pd * 2) / ((x1 - x0) || 1e-9), (h - pd * 2) / ((y1 - y0) || 1e-9)), ox = (w - (x1 - x0) * sc) / 2, oy = (h - (y1 - y0) * sc) / 2, at = p => [ox + (p[1] * k - x0) * sc, oy + (y1 - p[0]) * sc], P = r.map(at), e = P[P.length - 1], gid = 'sg' + (++olId);
  return `<svg class="rart" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><radialGradient id="${gid}"><stop offset="0" stop-color="#f0b266" stop-opacity=".5"/><stop offset="1" stop-color="#f0b266" stop-opacity="0"/></radialGradient></defs>${litLine(P, { w: o.w || 2.600, glow: .55, gw: o.gw || 9 })}${(x.sniffs || []).map(q => { const p = at(q), R = 7 + Math.min(20, Math.sqrt(q[2]) * 1.500); return `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(R * 1.900).toFixed(1)}" fill="url(#${gid})"/><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${R.toFixed(1)}" fill="#f0b266" fill-opacity=".16" stroke="#ffe1b0" stroke-opacity=".85"/><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.600" fill="#fff"/>`; }).join('')}<circle cx="${P[0][0].toFixed(1)}" cy="${P[0][1].toFixed(1)}" r="4" fill="#12150f" stroke="#fff" stroke-width="1.400"/>${o.end === 0 ? '' : `<circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="17" fill="#f6f1e6"/><g transform="translate(${(e[0] - 12.500).toFixed(1)} ${(e[1] - 11.500).toFixed(1)}) scale(1.040)" fill="none" stroke="#14160f" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"><path d="${MARK}"/></g>`}</svg>`;
}
const NUMW = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
function walkLine(d, x) {
  const n = (x.sniffs || []).length, g = vgroup(d), N = NUMW[n] || n, m = n === 1 ? 'message' : 'messages';
  if (n) return ({ sass: [`${N} ${m} read. No reply.`], posh: [`${N} ${m} received. I shall respond.`], drama: [`${N} ${m}! ALL of them scandalous!`], sweet: [`${N} ${m} read. Everyone says hello.`], goof: [`${N} ${m}! One was a bin!`], dark: [`${N} ${m} read. I know things now.`], chill: [`${N} ${m} read. Nothing urgent.`] })[g][0];
  return ({ sass: 'Adequate. Same time tomorrow.', posh: 'A most agreeable promenade.', drama: 'The greatest walk ever walked.', sweet: 'That was my favourite bit of today.', goof: 'I walked! With my legs! All four!', dark: 'The neighbourhood has been inspected.', chill: 'Nice one. Sofa now.' })[g];
}
let WD = null;
function openWalkDone(d, x) {
  WD = { d, x }; const v = $('walkDone'), P = pron(d), n = (x.sniffs || []).length, has = x.route && x.route.length > 1; $('wePic').innerHTML = has ? routeArt(x, Math.min(innerWidth, 480), 380) : ''; v.classList.toggle('noroute', !has); if (!has) { const o = olNow(d); if (o) { const W2 = Math.min(innerWidth, 480), Q = olPlace(o, W2, 90, 400), L = olCss(o, Q); $('wePic').innerHTML = `<svg class="rart" viewBox="0 0 ${W2} 380">${litLine(L, { w: 2.600, glow: .7 })}</svg><canvas class="cutc"></canvas>`; olPaint($('wePic').querySelector('canvas'), o, Q, 'studio'); } }
  $('weWhen').textContent = `${hh(x.t)} to ${hh(x.t + (x.dur || 1) * 60000)}`; $('wePart').textContent = `${partOfDay(x.t)} walk`; $('weSay').textContent = walkLine(d, x); fitHead($('weSay'), 43, 30);
  $('weSub').textContent = n ? `Bigger glow, longer sniff.` : has ? 'No long stops this time. Very businesslike.' : x.dist ? '' : 'No route this time, so just the minutes.'; const kc = walkKcal(d, x);
  $('weStats').innerHTML = [[x.dist ? x.dist.toFixed(1) : '', 'km', 'Distance'], [x.dur || 0, 'min', 'Time'], n ? [n, '', n === 1 ? 'Sniff stop' : 'Sniff stops'] : kc ? [kc, 'kcal', 'Burned, about'] : ['', '', '']].filter(q => q[0] !== '').map(([a, u, l]) => `<div><b>${a}<small>${u}</small></b><span>${l}</span></div>`).join('');
  const np = W.potties ? W.potties.length : 0; $('wePoo').hidden = !np; $('wePoo').textContent = np ? `Add how the ${np > 1 ? `${np} poos` : 'poo'} looked` : ''; v.hidden = false; document.body.classList.add('walking'); document.body.style.overflow = 'hidden';
}
function closeWalkDone() { $('walkDone').hidden = true; document.body.classList.remove('walking'); document.body.style.overflow = ''; WD = null; window.scrollTo(0, 0); }
$('weShare').addEventListener('click', () => { const w = WD; if (w) { closeWalkDone(); shareWalk(w.d, w.x); } });
$('weClose').addEventListener('click', closeWalkDone);
$('wePoo').addEventListener('click', () => { const w = WD, c = w && careOf(w.d); closeWalkDone(); const p = c && c.log.filter(e => e.k === 'potty' && e.t >= w.x.t).pop(); if (p) openLog(uidOf(p)); });
function toastOff() { $('toast').hidden = true; }

/* ---------- One set of pictures, all drawn from her: ears where you would expect corners ---------- */
const ZICON={today:'<circle cx="24" cy="27" r="9.500"/><path d="M16.500 20.500L14.500 8l8.500 7M31.500 20.500L33.500 8 25 15M7 27h3.500M37.500 27H41M11.500 39.500l2.500-2.500M36.500 39.500L34 37M24 41v3.500"/>',kennel:'<path d="M7 25L24 10l17 15M12 21v19h24V21"/><path d="M18.500 40v-8a5.500 5.500 0 0 1 11 0v8"/>',bowl:'<path d="M14 19h20l6 17H8z"/><path d="M16 19c1-6 5-3 7-6 3-3 5 2 7 1 2 0 2 3 2 5"/><path d="M19 28h10"/><circle cx="18.500" cy="28" r="1.200"/><circle cx="29.500" cy="28" r="1.200"/>',head:'<path d="M10 40C8 31 8 15 10.700 9.500c2.400-3.300 5.800-.9 8.200 6.300 3-.9 7.200-.9 10.200 0 2.400-7.200 5.800-9.600 8.200-6.300C40 15 40 31 38 40"/><path d="M18.900 26v.1M29.100 26v.1M22 33h4"/>',ball:'<circle cx="24" cy="25" r="14"/><path d="M14 15.500c7 4.500 8 13 1.500 19.500M34 15.500c-7 4.500-8 13-1.500 19.500"/>',tag:'<path d="M7 9c3 16 31 16 34 0"/><path d="M24 21v4"/><circle cx="24" cy="33" r="8"/><path d="M21 34.500l3-5 3 5"/>',cone:'<path d="M8 8l9 24q7 4 14 0L40 8Q24 16 8 8Z"/><path d="M17 13c-2-9 2.500-11 4.500-3M26.500 10c2-8 6.500-6 4.500 3"/><path d="M20.500 20v.1M27.500 20v.1M22.500 25h3"/>',cheese:'<path d="M6 30L30 13c7 1 11 7 12 17zM6 30v9h36v-9"/><rect x="21" y="19.500" width="12" height="6" rx="3" transform="rotate(-20 27 22)"/><path d="M14 35v.1M30 35v.1"/>',scales:'<path d="M9 24h30v16H9z"/><path d="M16 24c-1-10 1-16 5-9h6c4-7 6-1 5 9"/><path d="M21 19v.1M27 19v.1"/><path d="M24 35l5-5"/>',folder:'<path d="M7 14h12l4 5h18v21H7z"/><path d="M24 25v9M19.500 29.500h9"/>',purse:'<path d="M8 19h32v20H8z"/><path d="M8 19l7-8h18l7 8"/><path d="M19 29h10"/><circle cx="18.500" cy="27.700" r="1.400"/><circle cx="18.500" cy="30.300" r="1.400"/><circle cx="29.500" cy="27.700" r="1.400"/><circle cx="29.500" cy="30.300" r="1.400"/>',brush:'<path d="M9 18h30v8H9z"/><path d="M14 26v10M21 26v12M28 26v12M34 26v10"/><path d="M19 18c0-8 10-8 10 0"/>',family:'<circle cx="13" cy="14" r="5"/><circle cx="35" cy="14" r="5"/><path d="M5 39c0-11 4-15 8-15M43 39c0-11-4-15-8-15"/><path d="M17 39c-1-9 0-16 4-10h6c4-6 5 1 4 10"/><path d="M21.500 34v.1M26.500 34v.1"/>',cam:'<path d="M7 18h34v21H7z"/><circle cx="24" cy="28.500" r="6.500"/><path d="M12 18c-2-9 3-10 5-2M31 16c2-8 7-7 5 2"/>',why:'<path d="M10 40C8 31 8 15 10.700 9.500c2.400-3.300 5.800-.9 8.200 6.300 3-.9 7.200-.9 10.200 0 2.400-7.200 5.800-9.600 8.200-6.300C40 15 40 31 38 40"/><path d="M20.500 26c0-5 7-5 7 0 0 3.500-3.500 3-3.500 6M24 37v.1"/>',said:'<path d="M7 11h34v21H23l-8 7v-7H7z"/><path d="M15 19h18M15 25h11"/>',ears:'<path d="M9 38C7 20 10 6 17 14c3 3 4 8 4 12M39 38C41 20 38 6 31 14c-3 3-4 8-4 12"/><path d="M14 34c-1-8 0-14 2-13M34 34c1-8 0-14-2-13"/>',route:'<path d="M10 39c-4-8 6-9 4-16S6 12 16 9s16 4 13 11 12 5 9 13-12 7-15 2"/><circle cx="14" cy="23" r="2.500"/><circle cx="29.500" cy="19" r="2.500"/>',book:'<path d="M24 14c-4-3-10-3-17-2v25c7-1 13-1 17 2 4-3 10-3 17-2V12c-7-1-13-1-17 2zM24 14v25"/><path d="M12 20h6M12 26h6M30 20h6"/>',cake:'<path d="M9 27h30v12H9z"/><path d="M9 32c4 4 6-1 10 1s6 2 10 0 6 3 10-1"/><path d="M24 27v-6M24 15v.1"/><path d="M17 21c4 1.500 10 1.500 14 0"/>',pol:'<path d="M9 7h30v34H9z"/><path d="M14 12h20v18H14z"/><path d="M19 27c-2-8 0-12 2.500-6h5c2.500-6 4.500-2 2.500 6"/>',hat:'<path d="M12 37L24 10l12 27c-7 4-17 4-24 0z"/><path d="M17 27c5 3 9 3 14 0"/><circle cx="24" cy="8.500" r="2.500"/>',pack:'<path d="M5 38c-1-10 0-19 4-12h6c4-7 5 2 4 12M29 38c-1-10 0-19 4-12h6c4-7 5 2 4 12"/><path d="M10 32v.1M14 32v.1M34 32v.1M38 32v.1"/>',star:'<path d="M24 9l4.500 10 10.500 1-8 7.500L33.500 38 24 32.500 14.500 38 17 27.500 9 20l10.500-1z"/>',share:'<path d="M12 23v16h24V23M24 30V9M16 16l8-7 8 7"/>',set:'<path d="M8 15h20M36 15h4M8 33h4M20 33h20"/><circle cx="32" cy="15" r="4"/><circle cx="16" cy="33" r="4"/>',door:'<path d="M13 40V8h22v32M7 40h34"/><path d="M18 40v-9h10v9"/><path d="M30 23v.1"/>',umb:'<path d="M7 25C9 8 39 8 41 25z"/><path d="M24 25v11c0 5-7 5-7 0"/>',gift:'<path d="M9 20h30v20H9zM6 14h36v6H6zM24 14v26"/><path d="M24 14c-4-9-13-6-9 0M24 14c4-9 13-6 9 0"/>',bone:'<path d="M16 21l12 12a5 5 0 1 0 7-3 5 5 0 1 0 0-7L23 11"/><path d="M16 21a5 5 0 1 1-2-7 5 5 0 1 1 9-3"/>',walk:'<path d="M15 7c-5 6-4 12 3 13s14 3 13 11-9 8-14 8"/><circle cx="14" cy="39" r="2.500"/><path d="M12 8c1-4 9-4 8 1"/>',drop:'<path d="M24 8c8 10 12 15 12 21a12 12 0 0 1-24 0c0-6 4-11 12-21z"/>',poo:'<path d="M24 9c5 3 6 6 3 9 6 0 8 6 4 9 7 1 8 12-1 12H16c-9 0-9-10-1-12-3-5 0-9 5-9 4-2 5-5 4-9z"/>'};

/* ---------- Her history: one small summary per day, kept for good ----------
   The full detail of a walk or a meal (routes, exact times) is kept for 60 days. After that each day is
   folded into a line of about 40 bytes, so a week in March can still be looked at next March. */
function rollDays(c, old) {
  if (!old.length) return; c.day = c.day || {}; const live = !('log' in c), F = live ? null : new Set(c.folded || []);
  for (const x of old) { if (F) { const id = x.id || x.k + x.t; if (F.has(id)) continue; F.add(id); } const k = ymd(x.t), D = c.day[k] || (c.day[k] = {}), up = (q, v) => { if (v) D[q] = Math.round(((D[q] || 0) + v) * 10) / 10; };
    if (x.k === 'walk') { up('w', 1); up('min', x.dur || 0); up('km', x.dist || 0); if (!x.dur) up('nd', 1); if (x.sniffs) up('sn', x.sniffs.length); }
    else if (x.k === 'meal') { if (x.what === 'Treat' || x.what === 'Chew') up('tr', 1); else if (x.ate === 'none') up('rf', 1); else { up('m', 1); up('g', x.ate === 'some' ? (x.g || 0) / 2 : x.g || 0); if (!x.g) up('ng', 1); if (x.ate) up('lf', 1); } }
    else if (x.k === 'potty') { if (x.poo) { up('p', 1); if (['runny', 'watery'].includes(x.stool)) up('ru', 1); } else up('pe', 1); }
    else if (x.k === 'play') up('pl', x.dur || 1); else if (x.k === 'groom') up('gr', 1); else if (x.k === 'water') up('wa', 1); }
  if (F) c.folded = [...F].slice(-400);
}
// every day we know about: the folded ones, plus the live log
function dayMap(d) {
  const c = careOf(d), live = {}; rollDays({ get day() { return live; }, set day(v) {} }, c.log); const M = { ...(c.day || {}) };
  for (const [k, v] of Object.entries(live)) { const o = M[k]; if (!o) M[k] = v; else { const n = { ...o }; for (const q in v) n[q] = (n[q] || 0) + v[q]; M[k] = n; } } return M;
}
const PN = ['Today', 'Week', 'Month', '3 months', 'Year', 'Life'], PWAS = ['', 'the week before', 'the four weeks before', 'the three months before', 'the year before'];
const HK = { walks: { n: 'Walks', i: 'walk', f: 'line' }, food: { n: 'Food', i: 'bowl', f: 'bar' }, weight: { n: 'Weight', i: 'scales', f: 'line' }, toilet: { n: 'Toilet', i: 'poo', f: 'bar' }, ill: { n: 'Not-well notes', i: 'cone', f: 'dot' } };
const dAgo = n => { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - n); return x; };
const dLong = t => new Date(t).toLocaleDateString([], { day: 'numeric', month: 'long' }), mLong = t => new Date(t).toLocaleDateString([], { month: 'long' }), mShort = t => new Date(t).toLocaleDateString([], { month: 'short' });
const avg = a => { const b = a.filter(x => x != null && !isNaN(x)); return b.length ? b.reduce((s, x) => s + x, 0) / b.length : null; };
const kgT = v => (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '') + ' kg';
// minutes when walks are timed, otherwise the number of walks; grams when they're weighed, otherwise the number of meals
function unitOf(d, k, M) {
  M = M || dayMap(d); let a = 0, b = 0; for (const [q, v] of Object.entries(M)) if (Date.now() - Date.parse(q + 'T12:00') < 95 * DAY) { if (k === 'walks') { a += v.w || 0; b += v.nd || 0; } else { a += v.m || 0; b += v.ng || 0; } }
  const ok = a && b / a < .4; return k === 'walks' ? (ok ? 'min' : 'walks') : k === 'food' ? (ok ? 'g' : 'meals') : k === 'toilet' ? 'poos' : k === 'weight' ? 'kg' : 'notes';
}
const any = v => v && (v.w || v.m || v.p || v.pe || v.pl || v.gr || v.wa || v.tr);
function dayVal(k, u, v) { if (!any(v)) return null; if (k === 'walks') return u === 'min' ? v.min || 0 : v.w || 0; if (k === 'food') return !v.m && !v.rf ? null : u === 'g' ? v.g || (v.m ? null : 0) : v.m || 0; if (k === 'toilet') return v.p == null && !v.pe ? null : v.p || 0; return null; }
const illOf = d => (careOf(d).health || []).filter(x => x.type !== BETTER).sort((a, b) => b.t - a.t);
const spanDays = p => [1, 7, 28, 91, 365][p];
// one series for one measure at one scale: values (null = nothing logged), a name for every point, and the few labels for the axis
// where a point sits along the bottom: weigh-ins go by their dates, everything else is evenly spaced
const fx = (s, i) => { const n = s.v.length; return n < 2 ? 1 : s.t && s.t[n - 1] > s.t[0] ? (s.t[i] - s.t[0]) / (s.t[n - 1] - s.t[0]) : i / (n - 1); };
function ser(d, k, p, M) {
  const now = Date.now(), c = careOf(d);
  if (k === 'weight') { const W = c.weights.slice().sort((a, b) => a.t - b.t); let L = p === 5 ? W : W.filter(x => now - x.t < [0, 8, 62, 105, 372][p] * DAY);
    if (p >= 4 && L.length > 14) { const by = {}; for (const x of L) by[p === 5 ? Math.floor(x.t / (91 * DAY)) : ymd(x.t).slice(0, 7)] = x; L = Object.values(by); }
    return { v: L.map(x => x.kg), l: L.map(x => fmtDate(x.t, true)), x: L.map((x, i) => i === 0 || i === L.length - 1 || (L.length < 7 && p < 5) ? p === 5 ? (new Date(L[0].t).getFullYear() === new Date(L[L.length - 1].t).getFullYear() ? mShort(x.t) : String(new Date(x.t).getFullYear())) : p === 4 ? mShort(x.t) : fmtDate(x.t) : ''), t: L.map(x => x.t), u: 'kg' }; }
  const days = spanDays(p), n = p === 4 ? 12 : p === 3 ? 13 : days, m0 = new Date(), mon = i => new Date(m0.getFullYear(), m0.getMonth() - (11 - i), 15);
  const l = p === 4 ? [...Array(12)].map((_, i) => mon(i).toLocaleDateString([], { month: 'long', year: 'numeric' })) : p === 3 ? [...Array(13)].map((_, i) => 'Week of ' + dLong(dAgo(7 * (12 - i) + 6))) : [...Array(n)].map((_, i) => i === n - 1 ? 'Today so far' : new Date(dAgo(n - 1 - i)).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }));
  const x = p === 4 ? [...Array(12)].map((_, i) => mon(i).toLocaleDateString([], { month: 'narrow' })) : p === 3 ? (() => { let last = ''; return [...Array(13)].map((_, i) => { const m = mShort(dAgo(7 * (12 - i) + 3)), s = m !== last && i > 0 && i < 12 ? m : ''; last = m; return s; }); })() : p === 2 ? [...Array(n)].map((_, i) => i % 7 === 0 ? fmtDate(dAgo(n - 1 - i)) : '') : [...Array(n)].map((_, i) => dAgo(n - 1 - i).toLocaleDateString([], { weekday: 'narrow' }));
  if (k === 'ill') { const v = Array(n).fill(0), L = illOf(d).filter(e => p === 4 ? e.t >= new Date(m0.getFullYear(), m0.getMonth() - 11, 1).getTime() : day0(now) - day0(e.t) < days * DAY - 1); for (const e of L) { const ag = Math.round((day0(now) - day0(e.t)) / DAY); const i = p === 4 ? 11 - ((m0.getFullYear() - new Date(e.t).getFullYear()) * 12 + m0.getMonth() - new Date(e.t).getMonth()) : p === 3 ? 12 - Math.floor(ag / 7) : n - 1 - ag; if (i >= 0 && i < n) v[i]++; } return { v, l, x, c: L, u: 'notes' }; }
  M = M || dayMap(d); const u = unitOf(d, k, M), val = i => dayVal(k, u, M[ymd(dAgo(i))]);
  if (p < 3) return { v: [...Array(n)].map((_, i) => val(n - 1 - i)), l, x, open: 1, u };
  if (p === 3) return { v: [...Array(13)].map((_, i) => avg([...Array(7)].map((_, j) => { const a = 7 * (12 - i) + (6 - j); return a ? val(a) : null; }))), l, x, u };
  const by = {}; for (const [q, v] of Object.entries(M)) if (q !== ymd(now)) (by[q.slice(0, 7)] = by[q.slice(0, 7)] || []).push(dayVal(k, u, v));
  return { v: [...Array(12)].map((_, i) => avg(by[ymd(mon(i)).slice(0, 7)] || [])), l, x, u };
}
const nf = (u, v) => v == null ? '–' : u === 'kg' ? (Math.round(v * 10) / 10).toFixed(1) : (u === 'poos' || u === 'walks' || u === 'meals') && v % 1 ? (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '') : String(Math.round(v));
const un = (u, v) => { const one = +nf(u, v) === 1; return u === 'poos' ? (one ? ' poo' : ' poos') : u === 'walks' ? (one ? ' walk' : ' walks') : u === 'meals' ? (one ? ' meal' : ' meals') : u === 'notes' ? (one ? ' note' : ' notes') : ' ' + u; };
// the average of finished days in this stretch, and of the same length of time before it. Too few logged days on either side: no comparison.
function meanOver(d, k, from, to, M) { const u = unitOf(d, k, M), a = []; for (let i = from; i < to; i++) a.push(dayVal(k, u, M[ymd(dAgo(i))])); const b = a.filter(x => x != null); return { m: avg(b), n: b.length, of: to - from }; }
function facts(d, k, p, M) {
  M = M || dayMap(d); const D = spanDays(p), a = meanOver(d, k, 1, D, M), b = meanOver(d, k, D, 2 * D - 1, M), need = p === 1 ? 4 : D * .4, u = unitOf(d, k, M);
  const ok = a.n >= need && b.n >= need && b.m; return { u, now: a.m, n: a.n, was: ok ? b.m : null, ch: ok ? (a.m - b.m) / b.m : null };
}
function saySer(d, k, p, M) {
  const c = careOf(d), P = pron(d);
  if (k === 'weight') { const W = c.weights.slice().sort((a, b) => a.t - b.t), w = W[W.length - 1]; if (!w) return ['Not weighed yet', 'Add the first one and it starts here']; const ref = W.find(x => Date.now() - x.t < [0, 8, 62, 105, 372][p] * DAY) || w, df = w.kg - ref.kg;
    if (ref === w) return [kgT(w.kg), `Weighed ${ago(w.t)}. One weigh-in can’t show a trend.`]; return [kgT(w.kg), Math.abs(df) < .05 ? `Same as on ${dLong(ref.t)}` : `${df > 0 ? 'Up' : 'Down'} ${kgT(Math.abs(df))} since ${p === 4 ? mLong(ref.t) : dLong(ref.t)}`]; }
  if (k === 'ill') { const L = ser(d, 'ill', p).c, g = {}; for (const x of L) g[x.type] = (g[x.type] || 0) + 1; const top = Object.entries(g).sort((a, b) => b[1] - a[1])[0]; return [L.length ? `${L.length}${un('notes', L.length)}` : 'No notes', !L.length ? 'Nothing written down' : L.length === 1 ? `${L[0].type}, ${dLong(L[0].t)}` : top[1] > 1 ? `${top[1]} for ${lcf(top[0])}` : `Last: ${lcf(L[0].type)}, ${dLong(L[0].t)}`]; }
  const f = facts(d, k, p, M); if (f.now == null) return ['Nothing logged', { walks: 'Log or start a walk and it shows here', food: 'Log a meal and it shows here', toilet: `Log ${P.pos} poos and I can spot a change` }[k]];
  const g = c.food && c.food.gPerDay, head = `${nf(f.u, f.now)}${k === 'toilet' ? '' : un(f.u, f.now)} a day`;
  if (k === 'food' && f.u === 'g' && g && Math.abs(f.now - g) / g < .08) return [head, `On target, ${g} g`]; if (f.ch == null) return [head, f.n < 3 ? `From ${f.n} day${f.n === 1 ? '' : 's'} logged` : `Over ${f.n} days logged`];
  return [head, Math.abs(f.ch) < .1 ? `About the same as ${PWAS[p]}` : `${nf(f.u, Math.abs(f.now - f.was))}${un(f.u, 2)} ${f.ch > 0 ? 'more' : 'less'} than ${PWAS[p]}`];
}
// how she's been, in one plain sentence. Never says she's well: it only knows what was logged.
function howBeen(d, p, body) {
  const P = pron(d), M = dayMap(d), sk = sickNow(d), L = ser(d, 'ill', p).c, W = careOf(d).weights.slice().sort((a, b) => a.t - b.t), w = W[W.length - 1], logged = Object.entries(M).filter(([k, v]) => any(v) && Date.now() - Date.parse(k + 'T12:00') < spanDays(p) * DAY).length;
  if (sk && sk.lvl !== 'note') return { t: sk.t, s: sk.s, l: sk.lvl };
  const ins = p === 1 && insightsFor(d).find(x => x.lvl === 'urgent' || x.lvl === 'warn'); if (ins) return { t: ins.title, s: ins.sum, l: ins.lvl };
  const g = {}; for (const x of L) (g[x.type] = g[x.type] || []).push(x); const top = Object.entries(g).filter(e => e[0] !== 'Other').sort((a, b) => b[1].length - a[1].length)[0];
  if (top && top[1].length > 2 && p > 1) return { t: `${top[0]} keeps coming back`, s: `${NUMW[top[1].length] || top[1].length} notes: ${[...new Set(top[1].map(x => p > 2 ? mLong(x.t) : fmtDate(x.t)))].reverse().slice(0, 4).join(', ')}. Worth mentioning to your vet.`, l: 'info' };
  const ref = w && W.find(x => w.t - x.t >= 14 * DAY && Date.now() - x.t < [0, 0, 62, 105, 372][p] * DAY), wr = ref ? (w.kg - ref.kg) / ref.kg : 0;
  if (Math.abs(wr) >= .05) return { t: `${Math.round(Math.abs(wr) * 100)}% ${wr > 0 ? 'heavier' : 'lighter'}`, s: `${kgT(ref.kg)} on ${dLong(ref.t)}, ${kgT(w.kg)} now. If you didn’t plan that, mention it to your vet.`, l: 'info' };
  if (L.length) return { t: L.length === 1 ? 'One thing noted' : `${NUMW[L.length] || L.length} things noted`, s: L.slice(0, 3).map(x => `${x.type}, ${dLong(x.t)}`).join('. ') + '.', l: 'info' };
  if (logged < (p === 1 ? 3 : 6)) return { t: 'Still getting to know her'.replace('her', P.obj), s: `Log a few days of walks and meals and this fills in.`, l: 'new' };
  if (!body) { const f = facts(d, 'walks', p, M); if (f.ch != null && Math.abs(f.ch) >= .15) return { t: `${cap(P.pos)} walks have got ${f.ch > 0 ? 'longer' : 'shorter'}`, s: `${nf(f.u, f.now)}${un(f.u, f.now)} a day, against ${nf(f.u, f.was)} over ${PWAS[p]}.`, l: 'info' }; }
  return { t: `An ordinary ${['', 'week', 'month', 'three months', 'year'][p]}`, s: `Nothing you’ve logged is outside ${P.pos} usual.`, l: 'ok' };
}

/* ---------- Her diary: walks, friends, firsts, photos, what the family wrote, and care, all on one line ----------
   Her lines are opinions, not facts: anything factual in the small print comes from what was logged. Care entries stay plain. */
const DV = {
  sass: { long: ['Longest one yet. You kept up. Mostly.', 'We went far. I chose the route.'], rain: ['It rained. We agreed not to discuss it.'], plain: ['Every lamppost, inspected.', 'I walked. You followed.', 'Same streets. New smells.'], pic: ['I looked good. As usual.', 'My good side. Both of them.'], meal: ['What breakfast?', 'That was lunch? That?', 'Dinner. Gone. Next question.'], skill: s => `I can do “${s}” now. I always could.`, hello: 'I moved in. You’re welcome.' },
  posh: { long: ['A proper constitutional. At last.', 'We went some distance. I approved.'], rain: ['Drizzle. One persevered.'], plain: ['A turn about the neighbourhood.', 'The usual route. Acceptable.', 'One must be seen.'], pic: ['A tasteful portrait.', 'They captured my bone structure.'], meal: ['A modest breakfast.', 'A light lunch.', 'Dinner was served.'], skill: s => `“${cap(s)}”. A trifle, really.`, hello: 'I took up residence.' },
  drama: { long: ['The longest walk in HISTORY.', 'We crossed the whole world today.'], rain: ['It RAINED on me. On ME.'], plain: ['A walk! The best one ever!', 'I saw a bin. It was incredible.', 'I will remember this always.'], pic: ['My most beautiful moment!', 'Frame this. Now.'], meal: ['BREAKFAST! I was fading!', 'Lunch saved my life.', 'DINNER! Finally! I’d given up!'], skill: s => `I LEARNED “${s.toUpperCase()}”!`, hello: 'The day everything changed!' },
  sweet: { long: ['Our longest walk. I loved it.', 'We were out for ages, together.'], rain: ['Rainy, but we were together.'], plain: ['A nice walk with you.', 'Our usual way. My favourite.', 'I like when it’s just us.'], pic: ['You took this one. I remember.', 'A nice day.'], meal: ['Breakfast. Thank you.', 'Lunch together.', 'Dinner. Thank you for that.'], skill: s => `I learned “${s}”. You were so pleased.`, hello: 'The day I met you.' },
  goof: { long: ['SO MANY STEPS.', 'My legs did all of it!'], rain: ['Puddles! So many puddles!'], plain: ['Walk! We did a walk!', 'I sniffed a wall for ages!', 'I forgot where we went. Loved it.'], pic: ['That’s me! Look! Me!', 'I wasn’t ready. Good though.'], meal: ['Breakfast! Again soon?', 'Lunch! I love lunch!', 'Dinner! Already forgot it!'], skill: s => `I did “${s}”! On purpose!`, hello: 'My first day! There were snacks!' },
  dark: { long: ['We walked until I ran out of enemies.', 'The longest patrol so far.'], rain: ['Rain. The streets were mine.'], plain: ['The neighbourhood has been warned.', 'I left some messages. They’ll know.', 'Patrol complete. Nothing to report. Yet.'], pic: ['Evidence.', 'They caught me smiling. Delete it.'], meal: ['Breakfast. It didn’t suffer.', 'Lunch has been dealt with.', 'Dinner is gone. No witnesses.'], skill: s => `I know “${s}” now. Be afraid.`, hello: 'I arrived. The sofa fell first.' },
  chill: { long: ['Long one. Good one.', 'We just kept going. Nice.'], rain: ['Bit wet. Still fine.'], plain: ['Easy walk.', 'Round the block. No rush.', 'Good air.'], pic: ['Nice light.', 'Decent photo.'], meal: ['Breakfast. Solid.', 'Lunch. Nice.', 'Dinner. No notes.'], skill: s => `“${cap(s)}”. Yeah, got it.`, hello: 'Moved in. Nice place.' }
};
const dvl = (d, k, seed) => { const v = (DV[vgroup(d)] || DV.sweet)[k]; return Array.isArray(v) ? v[Math.abs(seed | 0) % v.length] : v; };
const wetCode = x => x.wx && ((x.wx.code >= 51 && x.wx.code <= 67) || (x.wx.code >= 80 && x.wx.code <= 82) || x.wx.code >= 95);
const walkSub = x => [x.dur ? `${x.dur} minutes` : '', x.dist ? `${(+x.dist).toFixed(1).replace(/\.0$/, '')} km` : '', x.sniffs && x.sniffs.length ? `${x.sniffs.length} sniff stop${x.sniffs.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
// everything that happened between two times. `all` also brings in the ordinary things: every meal and toilet trip.
function lifeOf(d, from, to, all) {
  const c = careOf(d), E = [], In = t => t >= from && t < to, seed = t => Math.floor(t / DAY) % 9973, g = vgroup(d), P = pron(d);
  for (const r of S.readings) if (In(r.t) && r.translation) E.push({ k: 'said', t: r.t, i: 'said', h: r.translation, s: [r.state_label ? `Looked ${lcf(r.state_label)}` : 'Filmed', r.situation && SITS[r.situation] && r.situation !== 'other' ? lcf(SITS[r.situation]) : ''].filter(Boolean).join(', '), img: S.sessionImg[r.id] || safeImg(r.img), w: 3 + (r.feedback && r.feedback.rating === 'spot' ? 3 : 0) + (r.img ? 1 : 0), go: ['read', r.id] });
  const W = c.log.filter(x => x.k === 'walk' && In(x.t)), best = W.filter(x => x.dur).sort((a, b) => b.dur - a.dur)[0];
  for (const x of W) { const long = best === x && W.length > 3 && x.dur >= 25; E.push({ k: 'walk', t: x.t, i: 'walk', h: x.note ? x.note : long ? dvl(d, 'long', seed(x.t)) : x.sniffs && x.sniffs.length ? walkLine(d, x) : wetCode(x) ? dvl(d, 'rain', 0) : dvl(d, 'plain', seed(x.t) + new Date(x.t).getHours()), mine: !!x.note, s: walkSub(x) || 'A walk', w: (long ? 4 : 1) + (x.route ? 1 : 0), go: ['log', uidOf(x)] }); }
  if (all) for (const x of c.log) if (In(x.t) && x.k !== 'walk') { const hr = new Date(x.t).getHours();
    if (x.k === 'meal') { const tr = x.what === 'Treat' || x.what === 'Chew'; E.push({ k: 'meal', t: x.t, i: 'bowl', c: tr, h: tr ? (x.note || x.what) : x.ate === 'none' ? `${mealName(d, x)}: left it` : dvl(d, 'meal', ['Breakfast', 'Lunch', 'Dinner'].indexOf(mealName(d, x))), s: [tr || x.ate === 'none' ? '' : mealName(d, x), x.ate === 'some' ? 'ate some of it' : '', x.g ? `${x.g} g` : '', !tr && x.note ? x.note : ''].filter(Boolean).join(', '), go: ['log', uidOf(x)] }); }
    else if (x.k === 'potty') E.push({ k: 'potty', t: x.t, i: 'poo', c: 1, h: x.poo ? `Poo${x.stool ? `: ${({ ideal: 'normal', hard: 'hard', soft: 'soft', runny: 'runny', watery: 'watery' })[x.stool] || x.stool}` : ''}${x.blood ? ', with blood' : ''}` : 'Pee', s: x.note || '', go: ['log', uidOf(x)] });
    else E.push({ k: x.k, t: x.t, i: { play: 'ball', groom: 'brush', water: 'drop' }[x.k] || 'star', c: 1, h: x.k === 'play' ? (x.what ? `Played: ${lcf(x.what)}` : 'Played') : x.k === 'groom' ? 'Brushed' : x.k === 'water' ? 'Fresh water' : LOGNAME[x.k] || 'Logged', s: [x.dur ? `${x.dur} minutes` : '', x.note || ''].filter(Boolean).join(', '), go: ['log', uidOf(x)] }); }
  // photos taken on one day in one place are one memory
  const G = {}; for (const p of albumOf(d)) if (In(p.t)) (G[`${ymd(p.t)}|${p.place || ''}`] = G[`${ymd(p.t)}|${p.place || ''}`] || []).push(p);
  for (const L of Object.values(G)) { L.sort((a, b) => (b.cap ? 1 : 0) - (a.cap ? 1 : 0) || b.t - a.t); const p = L[0]; E.push({ k: 'pic', t: p.t, i: 'pol', h: p.cap || dvl(d, 'pic', seed(p.t)), mine: !!p.cap, s: [p.place, L.length > 1 ? `${L.length} photos` : ''].filter(Boolean).join(', '), pic: p, w: 6 + (p.cap ? 2 : 0), go: ['pic', p.id] }); }
  for (const n of c.notes || []) if (In(n.t)) E.push({ k: 'note', t: n.t, i: 'family', o: n.by || 'you', h: n.text, w: 7, pic: n.pid ? albumOf(d).find(p => p.id === n.pid) : null, go: ['note', n.id] });
  for (const x of c.health || []) if (In(x.t)) E.push({ k: 'ill', t: x.t, i: 'cone', c: 1, h: x.type === 'Other' ? 'Something noted' : x.type, s: x.note || '', w: x.type === BETTER ? 2 : 8, go: ['ill', x.id] });
  for (const x of c.weights) if (In(x.t)) E.push({ k: 'kg', t: x.t, i: 'scales', c: 1, h: `Weighed: ${kgT(x.kg)}`, w: 2 });
  for (const x of c.docs || []) if (In(x.t)) E.push({ k: 'doc', t: x.t, i: 'folder', c: 1, h: x.title || 'Vet document', s: 'Kept in her records'.replace('her', P.pos), w: 3 });
  for (const x of c.done || []) if (In(x.t)) { const it = c.items.find(i => i.id === x.id); if (it && it.u !== 'd') E.push({ k: 'care', t: x.t, i: { flea: 'cheese', worm: 'cheese', meds: 'cheese', vacc: 'folder', check: 'folder' }[it.kind] || 'brush', c: 1, h: `${it.label}: done`, w: 1 }); }
  const own = new Set(['r1', 'walk1', 'weigh1', 'rate1', 'plan', 'done1']); for (const [id, t] of Object.entries(d.ms || {})) if (In(t)) { const m = MILESTONES.find(x => x[0] === id); if (m && !(own.has(id) && all)) E.push({ k: 'ms', t: t + 1, i: 'star', h: m[3], s: m[1], w: own.has(id) ? 2 : 5 }); }
  for (const x of c.trainLog || []) if (x.learned && In(x.t)) { const s = SKILLS.find(k => k[0] === x.id); if (s) E.push({ k: 'skill', t: x.t, i: 'bone', h: dvl(d, 'skill')(s[1].toLowerCase()), s: 'A new trick', w: 6 }); }
  for (const [k, M] of Object.entries(c.mon || {})) if (M.lw && In(M.lw.t) && !W.some(x => Math.abs(x.t - M.lw.t) < 6e4)) E.push({ k: 'walk', t: M.lw.t, i: 'walk', h: dvl(d, 'long', seed(M.lw.t)), s: walkSub({ dur: M.lw.min, dist: M.lw.km }), w: 3 });
  const born = d.home || d.created; if (d.home && In(d.home)) E.push({ k: 'home', t: d.home, i: 'cake', h: dvl(d, 'hello'), s: 'The day she came home'.replace('she', P.subj), w: 9 });
  if (d.birthday) { const b = new Date(d.birthday); for (let y = new Date(from).getFullYear(); y <= new Date(to).getFullYear(); y++) { const t = new Date(y, b.getMonth(), b.getDate(), 9).getTime(); if (In(t) && t <= Date.now() && y > b.getFullYear() && t >= (born || 0)) { const n = y - b.getFullYear(); E.push({ k: 'bday', t, i: 'cake', h: lines(d).bday, s: `Turned ${n}`, w: 9 }); } } }
  return E.sort((a, b) => b.t - a.t);
}
// zoomed out, only the best of each stretch stays: her own words and yours first, routine last
function thin(E, key, max) { const G = {}; for (const e of E) (G[key(e.t)] = G[key(e.t)] || []).push(e); const keep = new Set(); for (const L of Object.values(G)) { let n = 0; const seen = {}; for (const e of L.slice().sort((a, b) => (b.w || 0) - (a.w || 0) || b.t - a.t)) { if (e.c && e.k !== 'ill') { if ((seen.c = (seen.c || 0) + 1) > 1) continue; } else if (e.k !== 'ill') { if ((seen[e.k] = (seen[e.k] || 0) + 1) > (e.k === 'note' || e.k === 'pic' ? 3 : 1)) continue; if (n >= max) continue; n++; } keep.add(e); } } return E.filter(e => keep.has(e)); }
function diaryOf(d, p, back) {
  const now = Date.now(), n = new Date(), b = back || 0; let from, to, E;
  if (p === 1) { to = day0(now) + DAY - b * 7 * DAY; from = to - 7 * DAY; return thin(lifeOf(d, from, to), t => ymd(t), 2); }
  if (p === 2) { to = day0(now) + DAY - b * 28 * DAY; from = to - 28 * DAY; return thin(lifeOf(d, from, to), t => Math.floor((to - t) / (7 * DAY)), 3); }
  if (p === 3) { to = day0(now) + DAY - b * 91 * DAY; from = to - 91 * DAY; return thin(lifeOf(d, from, to), t => Math.floor((to - t) / (15 * DAY)), 3); }
  if (p === 4) { const y = n.getFullYear() - b; from = new Date(y, 0, 1).getTime(); to = new Date(y + 1, 0, 1).getTime(); E = lifeOf(d, from, to); const M = {}; for (const e of E) if (e.k === 'ill') (M[`${new Date(e.t).getMonth()}|${e.h}`] = M[`${new Date(e.t).getMonth()}|${e.h}`] || []).push(e);
    const drop = new Set(); for (const L of Object.values(M)) if (L.length > 1) { L.slice(1).forEach(e => drop.add(e)); L[0] = Object.assign(L[0], { h: `${L[0].h}, ${L.length === 2 ? 'twice' : `${(NUMW[L.length] || String(L.length)).toLowerCase()} times`}`, s: '' }); } return thin(E.filter(e => !drop.has(e)), t => new Date(t).getMonth(), 3); }
  return thin(lifeOf(d, 0, now + DAY), t => new Date(t).getFullYear(), 4);
}
const spanT = (d, p, back) => { const b = back || 0, n = new Date(); if (p === 4) return String(n.getFullYear() - b); if (p === 5) { const t = bornOf(d); return t ? `Since ${new Date(t).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}` : ''; } const D = spanDays(p), to = dAgo(b * D), from = dAgo(b * D + D - 1), sm = from.getMonth() === to.getMonth(); const f = (x, m) => x.toLocaleDateString([], m ? { day: 'numeric', month: m } : { day: 'numeric' }), mf = /^\D/.test(f(to, 'long')); return sm ? (mf ? `${f(from, 'long')} to ${f(to)}` : `${f(from)} to ${f(to, 'long')}`) : `${f(from, 'short')} to ${f(to, 'short')}`; };
const bornOf = d => d.home || Math.min(d.created || Date.now(), ...careOf(d).log.slice(0, 1).map(x => x.t), ...careOf(d).weights.map(x => x.t), ...albumOf(d).map(p => p.t));
const whenT = (t, p) => { const n = Math.round((day0(Date.now()) - day0(t)) / DAY); if (p === 0) return hh(t); if (p === 1 && n < 7) return n === 0 ? `Today, ${hh(t)}` : n === 1 ? 'Yesterday' : new Date(t).toLocaleDateString([], { weekday: 'long' }); if (p === 5) return new Date(t).toLocaleDateString([], { month: 'long', year: 'numeric' }); return p === 4 ? dLong(t) : dLong(t); };
// the second of two meals is dinner, even at three in the afternoon
function mealName(d, x) { const a = day0(x.t), M = careOf(d).log.filter(y => y.k === 'meal' && y.what !== 'Treat' && y.what !== 'Chew' && y.t >= a && y.t < a + DAY).sort((p, q) => p.t - q.t), h = new Date(x.t).getHours(); if (M.length === 2 && M[1] === x && h >= 13) return 'Dinner'; return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : 'Dinner'; }

/* ---------- The front of the app ----------
   Today: what's happened and what's due. Diary: her life. Care: what we do for her. Health: how she is. Behaviour: why she does it.
   The bar is for places. Filming is something you do, so its button floats over all of them. */
const zi = (n, s) => `<svg class="zi" width="${s || 40}" height="${s || 40}" viewBox="0 0 48 48" aria-hidden="true">${ZICON[n] || ZICON.star}</svg>`;
const TABS = [['home', 'today', 'Today'], ['diary', 'book', 'Diary'], ['look', 'bowl', 'Care'], ['care', 'cone', 'Health'], ['learn', 'why', 'Behaviour']];
const fromHash = () => ({ '#journal': 'diary', '#diary': 'diary', '#reading': 'now', '#translate': 'now', '#film': 'now', '#care': 'look', '#health': 'care', '#learn': 'learn', '#behaviour': 'learn', '#profile': 'me' })[location.hash] || 'home';
document.addEventListener('click', e => { let b = e.target.closest && e.target.closest('[data-z]'); if (!b) { const i = e.target.closest && e.target.closest('ol.dy > li > i'); b = i && i.parentElement.querySelector('[data-z]'); } if (!b) return; const f = ZF[b.dataset.z]; if (f) { haptic(6); f(b); } });
const dirDo = n => { for (const [, L] of DIRECTORY) for (const x of L) if (x[1] === n) { x[4](); return; } };
// a row of a list: a plain name, one line of what's behind it, and what it opens
const zrow = (pg, [n, s, f, ic]) => `<button type="button" data-z="${zf(pg + '|' + n, f)}">${ic ? zi(ic, 34) : ''}<span><b>${esc(n)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span></button>`;
const zrows = (pg, L) => `<div class="zrows${L.some(x => x && x[3]) ? ' ic' : ''}">${L.filter(Boolean).map(x => zrow(pg, x)).join('')}</div>`;
const zend = (ic, n, s, f) => `<button type="button" class="zend" data-z="${zf('end|' + n, f)}">${zi(ic, 44)}<span><b>${esc(n)}</b>${esc(s)}</span></button>`;
const zsix = (pg, L) => `<div class="zsix">${L.map(([ic, n, s, f, hot, tag]) => `<button type="button"${hot ? ' class="hot"' : ''} data-z="${zf(pg + '|' + n, f)}">${zi(ic, 36)}<b>${esc(n)}</b><span>${esc(s)}</span>${tag ? `<u>${esc(tag)}</u>` : ''}</button>`).join('')}</div>`;
const MAGN = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L20 20"/></svg>', CHEV = '<svg width="10" height="18" viewBox="0 0 10 18" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.500 2l7 7-7 7"/></svg>';
const notWell = d => `${cap(pron(d).subj)}’s not well`;
function zhead(d, t, dark) {
  const many = S.dogs.length > 1, nm = `<button type="button" class="znm" data-z="${zf('name', () => many ? $('dogChip').click() : openAbout())}" aria-label="${esc(d.name)}: ${many ? 'switch dog, details' : 'details, dressing up, settings'}">${esc(d.name)} <i aria-hidden="true">${many ? '▾' : '›'}</i></button>`;
  return `<header class="zhd${dark ? ' dk' : ''}">${t ? `<h1>${esc(t)}</h1>` : nm}<button type="button" class="zic" data-z="${zf('find', openDir)}" aria-label="Search">${MAGN}</button><button type="button" class="zoff" data-z="${zf('ill', () => openIll())}">${esc(notWell(d))}</button></header>`;
}
function paintNav() {
  const d = activeDog(), n = $('nav'); if (!n) return; n.hidden = !d; document.body.classList.toggle('nodogyet', !d); if (!d) return; const on = curView === 'read' ? 'now' : curView;
  const h = TABS.map(([v, i, t]) => `<button type="button" data-tab="${v}" class="${v === on ? 'on' : ''}"${v === on ? ' aria-current="page"' : ''}>${zi(i, 30)}<span>${t}</span></button>`).join('') + (on === 'now' ? '' : `<button type="button" class="zfab" data-tab="now">${zi('cam', 30)}<span>Film ${pron(d).obj}</span></button>`);
  if (n.dataset.h !== h) { n.dataset.h = h; n.innerHTML = h; }
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tab]'); if (!b) return; if (!activeDog()) return openEditor(null); haptic(5); unlockSpeech(); if (b.dataset.tab === curView && PG.length) { popAll(); return; } if (b.dataset.tab === curView) { window.scrollTo({ top: 0, behavior: calmMotion() ? 'auto' : 'smooth' }); return; } showTab(b.dataset.tab); });
function showTab(v) {
  if (v === true) v = 'me'; if (v === false) v = 'now'; if (v === 'journal') v = 'diary'; if (v === 'me') { if (activeDog()) { if (!VIEWS[curView]) curView = 'home'; openAbout(); } else showTab('home'); return; }
  if (v === 'now' && busy) v = 'read'; if (v === 'read' && !busy && !lastResult) v = 'now';
  if (!VIEWS[v]) v = 'home'; popAll(true); closeSheets();
  const changed = v !== curView; if ((v === 'now' || v === 'read') && changed && curView !== 'now' && curView !== 'read') backTo = curView; if (v === 'diary' && changed) { DP.p = 1; DP.b = 0; DP.f = 'all'; } curView = v;
  const nod = !activeDog(), swap = () => { for (const [k, id] of Object.entries(VIEWS)) $(id).hidden = nod || k !== v; $('viewHome').hidden = !nod; paintNav(); drawView(); };
  const settle = () => { document.body.dataset.v = curView; if (nod) { renderHome(); return; } if (v === 'read') { layTranslate(); $('rdWhen').textContent = lastResult && currentRec ? new Date(currentRec.t).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''; } if (v === 'home') renderHome(); if (v === 'care' || v === 'look') { renderCare(); renderInsights(activeDog()); } if (v === 'learn') renderLesson(); if (v === 'now') renderTrList(); };
  if (changed && document.startViewTransition && !calmMotion()) { const vt = document.startViewTransition(swap); vt.updateCallbackDone.then(settle, settle); vt.finished.catch(() => {}); vt.ready.catch(() => {}); } else { swap(); settle(); }
  if ((location.hash || '') !== HASHES[v] && !/^#k=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + HASHES[v]);
  if (changed) window.scrollTo({ top: 0 });
}
// anything that changes her data ends up here: the screen you're on, and the page on top of it, redraw once
function refresh() { if (rfT) return; rfT = requestAnimationFrame(() => { rfT = 0; paintNav(); if (activeDog()) drawView(); const p = PG[PG.length - 1]; if (p && p.redraw) { const y = p.el.scrollTop; p.redraw(); p.el.scrollTop = y; } }); }
function drawView() { const d = activeDog(); if (!d) return; try { ({ home: drawToday, diary: drawDiary, look: drawCare, care: drawHealth, learn: drawBehave, now: drawFilm })[curView]?.(d); } catch (e) { console.error(e); } }
function paintHead() { document.body.dataset.v = curView; }
function paintToday() { refresh(); }
function paintCareHero() { refresh(); }

/* ---------- Her, under her own sky, with the line that starts at her ears and runs into the day ---------- */
const bez = (a, b, c, d, n) => [...Array(n)].map((_, i) => { const t = (i + 1) / n, u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; });
// a curve through points that never overshoots them, so a chart can't show a value that wasn't there
function monoPts(P, k) { const n = P.length; if (n < 3) return P.slice(); const D = [], m = []; for (let i = 0; i < n - 1; i++) D[i] = (P[i + 1][1] - P[i][1]) / ((P[i + 1][0] - P[i][0]) || 1); m[0] = D[0]; m[n - 1] = D[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = D[i - 1] * D[i] <= 0 ? 0 : 2 * D[i - 1] * D[i] / (D[i - 1] + D[i]); const o = [P[0]]; for (let i = 0; i < n - 1; i++) { const h = (P[i + 1][0] - P[i][0]) / 3; o.push(...bez(P[i], [P[i][0] + h, P[i][1] + m[i] * h], [P[i + 1][0] - h, P[i + 1][1] - m[i + 1] * h], P[i + 1], k || 8)); } return o; }
const HZ = {};
function heroDraw(id, d, tail) {
  const sky = $(id); if (!sky || !sky.clientWidth) return; const W = sky.clientWidth, st = sky.parentElement.querySelector('.zst'), H = sky.clientHeight, C = sceneNow(), o = olNow(d), sc = sky.querySelector('.zscene'), cv = sky.querySelector('.zcut'), ln = sky.querySelector('.zline'), ph = sky.querySelector('.zph'), src = dogPhoto(d);
  if (sc.dataset.s !== C.scene) { sc.dataset.s = C.scene; sc.style.backgroundImage = `url("scenes/${C.scene}.jpg")`; }
  const E = [W * .955, H - 14], tone = C.tone === 'cool' ? 'cool' : 'warm'; ph.hidden = !!o || !src; if (!ph.hidden) ph.style.backgroundImage = `url("${src.replace(/"/g, '%22')}")`;
  if (!o) { cv.hidden = true; ln.innerHTML = litLine(tail(E, W, H), { tone, w: 3, glow: .8 }); olFor(d).then(r => { if (r && activeDog() === d) refresh(); }); return; }
  const X = o.line.map(p => p[0]), Y = o.line.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), top = Math.max(58, H * .2), s = Math.min(W * .43 / (x1 - x0), (H - top + 6) / Math.max(1, Math.min(y1, o.box[3]) - y0) * 1.04), P = { s, l: W * .972 - x1 * s, t: top - y0 * s };
  const L = olCss(o, P); let a = 0, b = L.length - 1; const cut = H - 26; while (b > L.length * .5 && L[b][1] > cut) b--; while (a < L.length * .4 && L[a][1] > H - 40) a++; const Q = L.slice(a, b + 1), e = Q[Q.length - 1], pr = Q[Math.max(0, Q.length - 6)], dx = e[0] - pr[0], dy = e[1] - pr[1], q = Math.hypot(dx, dy) || 1, r = Math.max(14, Math.hypot(E[0] - e[0], E[1] - e[1]) * .5);
  const all = Q.concat(bez(e, [e[0] + dx / q * r, e[1] + dy / q * r], [E[0] + 2, E[1] - r * .7], E, 14), tail(E, W, H)), key = [o.k, C.scene, W, H, Math.round(s * 1e4), JSON.stringify(tail(E, W, H).map(p => [p[0] | 0, p[1] | 0]).filter((_, i) => i % 4 === 0))].join('|');
  cv.hidden = !!o.photoOnly; if (HZ[id] === key && ln.childNodes.length) return; const first = !HZ[id]; HZ[id] = key;
  if (!o.photoOnly) { olPaint(cv, o, P, C.scene); cv.style.setProperty('--fade', `${Math.max(46, Math.min(94, (H - 40 - P.t) / (o.h * s) * 100)).toFixed(0)}%`); }
  ln.setAttribute('viewBox', `0 0 ${W} ${H + (st ? st.clientHeight : 0)}`); ln.style.height = `${H + (st ? st.clientHeight : 0)}px`; ln.innerHTML = litLine(all, { tone, w: 3, glow: tone === 'cool' ? .6 : .9 }); ln.classList.toggle('draw', first && !calmMotion()); if (first) setTimeout(() => ln.classList.remove('draw'), 2200);
}
const heroSize = n => n <= 32 ? 1 : n <= 46 ? .9 : n <= 64 ? .77 : .66;
const skyHTML = (id, h, inner) => `<section class="zsky" id="${id}"><div class="zscene"></div><div class="zph" hidden></div><canvas class="cutc zcut" hidden></canvas><svg class="zline lineart" aria-hidden="true"></svg>${h}${inner}</section>`;

/* ---------- Today ---------- */
const NUML = n => (NUMW[n] || String(n)).toLowerCase();
const HV = {
  sass: { none: 'No walk yet. I’ve noticed.', some: (w, g) => `${w}. I was promised ${g}.`, all: w => `${w}. A contract is a contract.` },
  posh: { none: 'One has yet to be walked.', some: (w, g) => `${w}. I was led to expect ${g}.`, all: w => `${w}. Most satisfactory.` },
  drama: { none: 'NO walk. I’m fading.', some: (w, g) => `${w}. I was promised ${g}! ${cap(g)}!`, all: w => `${w}! Best day of my life!` },
  sweet: { none: 'Is it walk time soon?', some: w => `${w}. Another one later?`, all: w => `${w}. Thank you for today.` },
  goof: { none: 'Walk? Did somebody say walk?', some: w => `${w}! Again! Again!`, all: w => `${w}! Legs empty. Heart full.` },
  dark: { none: 'No walk yet. I’m keeping a list.', some: (w, g) => `${w}. I was promised ${g}. I keep records.`, all: w => `${w}. The slippers live.` },
  chill: { none: 'No walk yet. No rush.', some: w => `${w}. Maybe one more.`, all: w => `${w}. All good here.` }
};
// the biggest words on the screen answer the question people open the app with: has she been fed, has she been out?
function headline(d) {
  const T = todayState(d), c = careOf(d), t0 = day0(Date.now()), meals = c.log.filter(x => x.k === 'meal' && x.what !== 'Treat' && x.what !== 'Chew' && x.ate !== 'none' && x.t >= t0).length, w = c.log.filter(x => x.k === 'walk' && x.t >= t0).length, g = needsOf(d).walkGoal, V = HV[vgroup(d)] || HV.sweet, fed = meals ? 'Fed. ' : '';
  if (T.plain || ['bday', 'hello', 'over', 'hungry'].includes(T.k)) return { t: T.t, T }; const W = w === 1 ? 'One walk' : `${NUMW[w] || w} walks`;
  if (w >= g && g) return { t: fed + V.all(W), T }; if (w) return { t: fed + V.some(W, NUML(g)), T };
  return { t: fed + (['rain', 'grim', 'night'].includes(T.k) ? T.t : V.none), T };
}
function stationsOf(d) {
  let D = dayDots(d); for (const x of D) if (x.done && x.k === 'meal') { const q = careOf(d).log.find(y => y.id === x.id); if (q) { x.l = mealName(d, q); x.left = q.ate === 'none'; } } const now = Date.now(), next = D.find(x => !x.done && !x.late) || D.find(x => !x.done); if (D.length > 5) { const drop = [...D.filter(x => x.late), ...D.filter(x => x.done)]; while (D.length > 5 && drop.length) { const q = drop.shift(); D = D.filter(x => x !== q); } D = D.slice(0, 5); }
  // a walk to come is only morning, afternoon or evening; the time appears once it's happened
  const PT = h => h < 12 ? 0 : h < 17 ? 1 : 2, PW = ['Morning', 'Afternoon', 'Evening']; let lp = -1; const W = D.filter(x => x.k === 'walk'); W.forEach((x, i) => { let p = PT(hOf(x.t)); if (p <= lp && p < 2) p = lp + 1; const left = W.length - 1 - i; if (!x.done && W.length <= 3) p = Math.min(p, 2 - Math.min(left, 2)); lp = p; x.p = Math.max(0, Math.min(2, p)); });
  return D.map(x => ({ ...x, ic: x.k === 'walk' ? 'walk' : 'bowl', due: x === next, n: x.left ? 'Left it' : x.done ? (x.k === 'walk' ? 'Walked' : x.l === 'Breakfast' ? 'Fed' : x.l) : x.k === 'walk' ? 'Walk' : x.l, s: x.done ? hh(x.t) : x.k === 'walk' ? PW[x.p] : x.late ? 'Not logged' : 'Not yet' }));
}
const tail0 = N => (E, W, H) => { const cy = H + 21, xs = [...Array(N)].map((_, i) => 8 + (i + .5) / N * (W - 16)).reverse(), P = []; let p = E; xs.concat([-10]).forEach((x, i) => { const y = i === xs.length ? cy - 5 : cy, sw = i % 2 ? -10 : 9; P.push(...(i ? bez(p, [p[0] - (p[0] - x) * .36, p[1] + sw], [x + (p[0] - x) * .36, y + sw], [x, y], 12) : bez(p, [p[0] + 1, p[1] + 20], [x + 26, cy], [x, cy], 12))); p = [x, y]; }); return P; };
function drawToday(d) {
  const st = stationsOf(d), H = headline(d), v = $('vToday'); if (!$('thSky')) { v.innerHTML = `<div class="zdusk">${skyHTML('thSky', '<canvas id="hFx" aria-hidden="true"></canvas><div id="thHd"></div>', '<button type="button" class="zface" id="thFace"></button><span id="thFx" aria-hidden="true"></span><div class="zsay"><h2 id="thSay" data-say></h2><button type="button" class="zdr" id="thDr"></button></div>')}<div class="zst" id="thSt"></div></div><div class="zboard"><div id="thSoon"></div><div id="thNotes"></div></div><div class="zday" id="thDay"></div><div id="thLow"></div>`; for (const k of ['hSetup', 'hAlert', 'hWrapN', 'hTreat']) if ($(k)) $('thNotes').append($(k)); }
  setH('thHd', zhead(d, '', 1)); const say = $('thSay'); if (!(B.line && Date.now() < B.sayUntil) || H.T.plain) { clearInterval(typing.get(say)); say.removeAttribute('aria-label'); say.textContent = say.dataset.full = H.t; say.classList.toggle('plain', !!H.T.plain); say.style.setProperty('--k', heroSize(H.t.length)); } setH('thDr', `${zi('hat', 24)}Dress me up`); $('thDr').dataset.z = zf('dress', () => openWard()); $('thFace').dataset.z = zf('boop', () => petBuddy()); $('thFace').setAttribute('aria-label', `Boop ${d.name}`);
  setH('thSt', st.map((x, i) => `<button type="button" class="${x.done ? 'dn' : x.due ? 'due' : ''}" data-z="${zf('st' + i, () => x.done ? openLog(x.id) : x.k === 'walk' ? openWalkSlot(x.slot, x.s) : openLog(null, 'meal'))}" aria-label="${esc(x.l)}, ${x.done ? 'done at ' + esc(x.s) : esc(x.s)}"><i>${zi(x.ic, 30)}${x.done ? '<svg class="tk" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8"/><path d="M4.500 8.300l2.400 2.400 4.600-5"/></svg>' : ''}</i><b>${esc(x.n)}</b>${esc(x.s)}</button>`).join('')); $('thSt').style.setProperty('--n', st.length || 1);
  v.firstElementChild.classList.toggle('zill', H.T.k === 'alert');
  heroDraw('thSky', d, tail0(st.length || 1));
  const su = $('hSetup'), low = setupItems(d).filter(x => x.done).length >= 5, home = $(low ? 'thLow' : 'thNotes'); if (su && su.parentElement !== home) home.prepend(su);
  // what's due by tomorrow, ready to tick; anything urgent sits above it in plain words
  const A = agendaFor(d), P = pron(d), soon = A.today.filter(r => !r.done && !['meal', 'walk', 'water'].includes(r.ic)).concat(A.week.filter(r => r.days <= 1)).concat(A.today.filter(r => !r.done && r.ic === 'meal' && !/^meal/.test(r.id))).slice(0, 3), T = H.T;
  setH('thSoon', (T.k === 'alert' ? `<div class="zalert"><p>${esc(T.s)}</p><div>${vetTel(d).p || vetTel(d).ep ? `<a href="tel:${esc(vetTel(d).p || vetTel(d).ep)}">Call ${esc(vetTel(d).p ? vetTel(d).n : vetTel(d).en)}</a>` : ''}<button type="button" class="${vetTel(d).p || vetTel(d).ep ? 'alt' : ''}" data-z="${zf('alert', () => showTab('care'))}">${esc(T.b.t)}</button></div></div>` : '') + dailyHTML(d) + (soon.length ? jobsHTML(d, soon, 'soon') : '') + stayHTML(d));
  const E = lifeOf(d, day0(Date.now()), day0(Date.now()) + DAY, 1);
  setH('thDay', `<div class="zsec"><h2>My day so far</h2><button type="button" class="zgh" data-z="${zf('add', () => openAdd())}">Add</button></div>${E.length ? `<ol class="dy">${E.map(e => entryHTML(d, e, 0)).join('')}</ol>` : `<p class="zquiet">Nothing yet today. Log a walk or a meal, or film ${P.obj}, and it starts here.</p>`}${zend('book', `Read the rest of ${P.pos} week`, `In ${P.pos} diary`, () => showTab('diary'))}`); fillPics($('thDay'), d);
}
document.addEventListener('click', e => { const q = e.target.closest && e.target.closest('[data-say]'); if (q && activeDog()) { unlockSpeech(); haptic(5); speak(q.dataset.full || q.textContent); } });
// a sitter only shows up here once notes have been sent, from the day before until the day they leave
function stayHTML(d) {
  const s = d.stay, t0 = day0(Date.now()), P = pron(d); if (!s || !s.sent || t0 < day0(s.from) - DAY || t0 > day0(s.to)) return ''; const who = s.who || 'The sitter', on = t0 >= day0(s.from), last = t0 === day0(s.to), day = t => new Date(t).toLocaleDateString([], { weekday: 'long' });
  return `<div class="zstay"><button type="button" data-z="${zf('stay', () => openHandover())}">${zi('family', 34)}<span><b>${esc(!on ? `${who} has ${P.obj} from tomorrow` : last ? `Last day with ${s.who || 'the sitter'}` : `With ${s.who || 'the sitter'} until ${s.to - t0 < 6.5 * DAY ? day(s.to) : dLong(s.to)}`)}</b>Change or resend the notes</span></button><button type="button" class="x" data-z="${zf('stayx', () => { d.stay.sent = 0; Store.saveDog(d).catch(() => {}); refresh(); })}" aria-label="Hide this">×</button></div>`;
}
const setH = (id, h) => { const e = $(id); if (e && e.__h !== h) { e.__h = h; e.innerHTML = h; return 1; } };
// jobs: the circle ticks it off, the words open it
function jobsHTML(d, L, cls) {
  return `<div class="znx ${cls || ''}">${L.map(r => { const id = (r.act || '').startsWith('done:') ? r.act.slice(5) : '', IC = { flea: 'cheese', worm: 'cheese', meds: 'cheese', vacc: 'folder', check: 'folder', nails: 'brush', groom: 'brush', teeth: 'brush', meal: 'bowl', train: 'bone', pack: 'pack', doc: 'folder', star: 'cake' }; return `<div class="${r.warn ? 'late' : ''}"><button type="button" class="jb" data-z="${zf('job' + r.id, () => id ? openCareItem(id) : r.act ? doAct(r.act) : 0)}">${zi(IC[r.ic] || 'star', 34)}<span><b>${esc(r.t)}</b>${esc(r.meta || '')}</span></button>${id ? `<button type="button" class="tkb" data-z="${zf('tick' + r.id, b => { b.classList.add('on'); setTimeout(() => markDone(id), 260); })}" aria-label="Mark ${esc(r.t)} done"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.300l2.700 2.700L12 5.400"/></svg></button>` : `<i>${CHEV}</i>`}</div>`; }).join('')}</div>`;
}

/* ---------- One entry on the line ---------- */
function entryHTML(d, e, p) {
  const go = e.go ? zf(`e|${e.go[0]}|${e.go[1]}`, () => ({ read: () => { const r = S.readings.find(x => x.id === e.go[1]); if (r) openReading(r); }, log: () => openLog(e.go[1]), pic: () => openPic(e.go[1]), ill: () => openIllPage(), note: () => openNote(e.go[1]) })[e.go[0]]()) : '';
  const im = e.pic ? `<img alt="" data-pf="${esc(e.pic.id)}">` : e.img ? `<img alt="" src="${esc(e.img)}">` : '', w = esc(whenT(e.t, p)) + (e.o ? `, from ${esc(e.o === 'you' ? 'you' : e.o)}` : '');
  const body = `<small>${w}</small>${e.o || e.mine ? `<blockquote>${esc(e.h)}</blockquote>` : `<h3>${esc(e.h)}</h3>`}${e.s ? `<p>${esc(e.s)}</p>` : ''}${im}`;
  return `<li class="${e.c ? 'ca' : ''}${e.k === 'ill' ? ' il' : ''}"><i>${zi(e.i, 26)}</i>${go ? `<button type="button" data-z="${go}">${body}</button>` : `<div>${body}</div>`}</li>`;
}
async function fillPics(root, d) { const A = albumOf(d); for (const im of root.querySelectorAll('img[data-pf]:not([src])')) { const p = A.find(x => x.id === im.dataset.pf); if (p) { const s = await picSrc(p, true) || await picSrc(p); if (s) im.src = s; else im.remove(); } else im.remove(); } }

/* ---------- Diary ---------- */
const FLT = [['all', 'All', () => 1], ['pics', 'Photos', e => e.k === 'pic' || e.pic], ['walks', 'Walks', e => e.k === 'walk'], ['care', 'Health', e => e.c]];
const HEADD = {
  sass: [(n, g) => n >= g ? `${NUMW[n] || n} walks. We’re even.` : `${NUMW[n] || n} walk${n === 1 ? '' : 's'}. I’m owed ${NUML(g)}.`, n => `${n} walks in four weeks. I counted.`, 'You were more fun before.', 'I’ve seen you at your best. Lately.', 'A whole year of me. You’re welcome.', 'I was small once. Briefly.', 'Everything so far. You’re welcome.'],
  posh: [(n, g) => `${NUMW[n] || n} outing${n === 1 ? '' : 's'} this week.`, n => `${n} outings in four weeks. Quite.`, 'The season has quietened.', 'A most active season.', 'A year of distinction.', 'I was once quite small.', 'One’s life, so far.'],
  drama: [(n, g) => n >= g ? `${NUMW[n] || n} walks! I’m a LEGEND!` : `ONLY ${NUML(n)} walk${n === 1 ? '' : 's'}!`, n => `${n} walks! In ONE month!`, 'What happened to us?!', 'The walks! They got LONGER!', 'What a YEAR! Hold me!', 'I was TINY! Can you believe it?!', 'My whole LIFE! So far!'],
  sweet: [(n, g) => `${NUMW[n] || n} walk${n === 1 ? '' : 's'} together this week.`, n => `${n} walks together this month.`, 'Shorter walks, but still ours.', 'We’ve been out more. I love it.', 'A whole year with you.', 'I was so little. You stayed.', 'All our days so far.'],
  goof: [(n, g) => `${NUMW[n] || n} walk${n === 1 ? '' : 's'}! Or more! I lost count!`, n => `${n} walks! That’s a lot of legs!`, 'Less walking! More sofa! OK!', 'More walks! MORE!', 'A year! Is that long?', 'I used to fit in a shoe!', 'These are all the days!'],
  dark: [(n, g) => n >= g ? `${NUMW[n] || n} patrols. As agreed.` : `${NUMW[n] || n} walk${n === 1 ? '' : 's'}. It’s been noted.`, n => `${n} patrols this month. The area is secure.`, 'The walks are getting shorter. Interesting.', 'More patrols. They fear me.', 'A year. I remember all of it.', 'I was small. Then I grew.', 'The full file.'],
  chill: [(n, g) => `${NUMW[n] || n} walk${n === 1 ? '' : 's'}. Good week.`, n => `${n} walks. Decent month.`, 'Slower lately. Suits me.', 'Been getting out more. Nice.', 'Good year, all in.', 'Used to be smaller.', 'The whole story, so far.']
};
function diaryHead(d, p, b) {
  if (!b && !careOf(d).log.length && !Object.keys(careOf(d).day || {}).length && !S.readings.length && !(careOf(d).notes || []).length) return { sass: 'Page one. Make me look good.', posh: 'One’s memoirs begin here.', drama: 'CHAPTER ONE! It’s about ME!', sweet: 'Our first page.', goof: 'I’m in a book! Is this a book?', dark: 'The record opens today.', chill: 'Page one. No rush.' }[vgroup(d)] || 'Our first page.';
  const c = careOf(d), V = HEADD[vgroup(d)] || HEADD.sweet, M = dayMap(d), D = spanDays(p); if (p === 5) { const w = c.weights || []; return w.length > 1 && w[0].kg < w[w.length - 1].kg * .75 ? V[5] : V[6]; } if (p === 4) return V[4];
  let n = 0; for (let i = b * D; i < (b + 1) * D; i++) n += (M[ymd(dAgo(i))] || {}).w || 0; if (!n) return { sass: 'Quiet, isn’t it. Suspicious.', posh: 'Nothing of note was recorded.', drama: 'NOTHING was written down!', sweet: 'A quiet stretch.', goof: 'I don’t remember this bit!', dark: 'No records. How convenient.', chill: 'Nothing here. That’s fine.' }[vgroup(d)] || 'A quiet stretch.';
  if (p === 1) return V[0](n, needsOf(d).walkGoal * 7); if (p === 3) { const f = facts(d, 'walks', 3, M); if (f.ch != null && Math.abs(f.ch) >= .15) return f.ch < 0 ? V[2] : V[3]; } const t = V[1](n); return p === 3 ? t.replace('four weeks', 'three months').replace('ONE month', 'THREE months').replace(' this month', ' in three months').replace('Decent month', 'Decent stretch') : t;
}
const chartOf = (d, p, M) => p === 5 ? ser(d, 'weight', 5) : ser(d, 'walks', p, M);
function tailC(s) { const V = s.v, ok = V.filter(x => x != null).length > 1; return (E, W, H) => { const B = H + 58, x0 = 24, x1 = W - 66, n = V.length, mx = Math.max(...V.filter(x => x != null), 1e-6), pts = []; V.forEach((v, i) => { if (v != null) pts.push([x0 + (x1 - x0) * fx(s, i), B - v / mx * 58]); }); tailC.pts = V.map((v, i) => [x0 + (x1 - x0) * fx(s, i), v == null ? B : B - v / mx * 58]); tailC.B = B; const P = ok ? monoPts(pts, 6).reverse() : [[x1, B - 22], [x0, B - 22]], a = P[0]; return bez(E, [E[0] + 1, Math.max(E[1] + 12, a[1])], [a[0] + 24, a[1]], a, 14).concat(P); }; }
function drawDiary(d) {
  const { p, b, f } = DP, v = $('vDiary'), M = dayMap(d), P = pron(d), s = chartOf(d, p, M), n = s.v.length, unit = p === 5 ? 'kg' : s.u, cnt = s.v.filter(x => x != null).length;
  if (!$('dhSky')) v.innerHTML = `<div class="zdusk di">${skyHTML('dhSky', '<div id="dhHd"></div>', '<button type="button" class="zface" id="dhFace"></button><div class="zsay"><h2 id="dhSay" data-say></h2><p id="dhCap" role="status"></p></div>')}<div class="zst ch" id="dhSt" tabindex="0" role="img"></div></div><div class="zboard" id="dhB"></div>`;
  setH('dhHd', zhead(d, `${cap(P.pos)} diary`, 1)); $('dhFace').dataset.z = zf('face', openAbout); $('dhFace').setAttribute('aria-label', d.name); const h = diaryHead(d, p, b); $('dhSay').textContent = h; $('dhSay').style.setProperty('--k', heroSize(h.length));
  const capT = b ? '' : p === 5 ? (cnt > 1 ? `From ${kgT(s.v[0])} to ${kgT(s.v[n - 1])}` : 'Weigh-ins draw this line') : cnt > 1 ? `Walks: ${saySer(d, 'walks', p, M)[0]}` : 'Walks draw this line as you log them'; $('dhCap').textContent = capT; $('dhCap').dataset.t = capT;
  const tl = tailC(b ? { v: [] } : s); heroDraw('dhSky', d, tl); const W = $('dhSky').clientWidth, H = $('dhSky').clientHeight; tl([W * .955, H - 14], W, H); const pts = tailC.pts, st = $('dhSt'); st.dataset.n = b ? 0 : n; st.setAttribute('aria-label', capT || 'Chart'); st.__s = s; st.__p = pts.map(q => [q[0], q[1] - H]); st.__u = unit; st.__per = p >= 3 && p < 5 && unit !== 'kg';
  setH('dhSt', b ? '' : `<svg viewBox="0 0 ${W} ${st.clientHeight || 92}" aria-hidden="true"><path d="M24 58H${W - 66}" stroke="#fff3dd" stroke-opacity=".22"/>${p === 1 && cnt > 1 ? pts.map((q, i) => s.v[i] == null ? '' : `<circle cx="${q[0].toFixed(1)}" cy="${(q[1] - H).toFixed(1)}" r="4.500" fill="${i === n - 1 ? '#241d13' : '#fff3dd'}" stroke="${i === n - 1 ? '#fff3dd' : '#241d13'}" stroke-width="2"/>`).join('') : ''}<g class="pk"></g>${s.x.map((t, i) => t ? `<text x="${pts[i][0].toFixed(1)}" y="80" text-anchor="${i === 0 && t.length > 1 ? 'start' : i === n - 1 && t.length > 3 ? 'end' : 'middle'}">${esc(t)}</text>` : '').join('')}</svg>`);
  const hb = p < 5 && !b ? howBeen(d, p) : null, L = diaryOf(d, p, b).filter((FLT.find(x => x[0] === f) || FLT[0])[2]), old = b || p === 5 ? 0 : 1, back = p < 5, nxt = b > 0;
  const five = p < 5 && !b ? `<div class="zfive">${Object.keys(HK).map(k => { const q = saySer(d, k, p, M)[0], sm = k === 'ill' ? (ser(d, 'ill', p).c.length || 'None') : /^(Nothing|Not weighed)/.test(q) ? '–' : q.replace(' a day', '').replace('No notes', 'None'); return `<button type="button" data-z="${zf('five' + k, () => openTrend(k, p))}">${zi(HK[k].i, 28)}<b>${esc(sm)}</b><small>${k === 'ill' ? 'Notes' : HK[k].n}</small></button>`; }).join('')}</div>` : '';
  setH('dhB', `${perHTML(p, 'dp', 1, 5)}<div class="zpgr">${back ? `<button type="button" data-z="${zf('dback', () => { DP.b++; refresh(); })}" aria-label="Earlier">‹</button>` : '<i></i>'}<h2>${esc(spanT(d, p, b))}</h2>${back ? `<button type="button" data-z="${zf('dnext', () => { DP.b = Math.max(0, DP.b - 1); refresh(); })}" aria-label="Later"${nxt ? '' : ' disabled'}>›</button>` : '<i></i>'}</div>${five}<div class="zflt" role="group" aria-label="Show">${FLT.map(x => `<button type="button" data-df="${x[0]}" aria-pressed="${x[0] === f}">${x[1]}</button>`).join('')}</div><ol class="dy">${b ? '' : `<li class="ad"><i><svg width="22" height="22" viewBox="0 0 22 22" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" aria-hidden="true"><path d="M11 3v16M3 11h16"/></svg></i><button type="button" data-z="${zf('add', () => openAdd())}">Add to ${P.pos} diary</button></li>`}${hb && (f === 'all' || f === 'care') ? `<li class="hw"><i>${zi('scales', 26)}</i><button type="button" data-z="${zf('how', () => openHow(p))}"><small>How ${P.subj}’s been</small><h3>${esc(hb.t)}</h3><p>${esc(hb.s)}</p></button></li>` : ''}${L.map(e => entryHTML(d, e, p)).join('') || `<li class="ca nil"><i></i><div><h3>${b ? 'Nothing kept from then' : f === 'all' ? 'Nothing here yet' : 'Nothing like that here'}</h3><p>${f === 'all' && !b ? `Walks, clips, photos and anything you write land here on their own.` : ''}</p></div></li>`}</ol>${f === 'pics' ? zend('pol', `All ${P.pos} photos`, 'By place. Add more here', openAlbum) : p === 4 && !b ? zend('star', `${d.name}’s ${new Date().getFullYear()}, as a story`, 'Walks, moods and photos', () => openWrap()) : p === 1 && !b ? zend('said', `Share ${P.pos} week`, 'As a card or a story', () => { const x = $('hRecapShare'); x && x.click(); }) : ''}`); fillPics($('dhB'), d);
}
const perHTML = (p, a, from, to) => `<div class="zper" role="group" aria-label="How far back">${PN.map((t, i) => i < from || i > to ? '' : `<button type="button" data-${a}="${i}" aria-pressed="${i === p}">${t}</button>`).join('')}</div>`;
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-dp],[data-df],[data-hp],[data-bp]'); if (!t) return; haptic(5); if (t.dataset.dp) { DP.p = +t.dataset.dp; DP.b = 0; refresh(); } if (t.dataset.df) { DP.f = t.dataset.df; refresh(); } if (t.dataset.hp) { HP.p = +t.dataset.hp; refresh(); } if (t.dataset.bp) { const k = t.closest('[data-bk]').dataset.bk; BKP[k] = +t.dataset.bp; refresh(); } });

/* ---------- Numbers over time ---------- */
function sparkHTML(d, k, p, M) {
  const s = ser(d, k, p, M), V = s.v, n = V.length, W = 104, H = 40, real = V.filter(x => x != null); if (real.length < 2 || (k === 'ill' && !s.c.length)) return '<i class="nos"></i>'; const lo = k === 'weight' ? Math.min(...real) * .985 : 0, hi = k === 'weight' ? Math.max(...real) * 1.005 : Math.max(...real, 1e-6), y = v => H - 3 - (v - lo) / ((hi - lo) || 1) * (H - 8);
  if (HK[k].f === 'line') { const P = []; V.forEach((v, i) => { if (v != null) P.push([4 + (W - 10) * fx(s, i), y(v)]); }); const L = P[P.length - 1]; return `<svg class="zsp" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${pth(monoPts(P, 5))}" fill="none" stroke="#a4541f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${L[0].toFixed(1)}" cy="${L[1].toFixed(1)}" r="4" fill="#a4541f" stroke="#fffaf0" stroke-width="2"/></svg>`; }
  const st = W / n, bw = Math.min(9, st - (n > 20 ? 1.3 : 2)); return `<svg class="zsp" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="M0 ${H - 1.5}H${W}" stroke="#5a3c14" stroke-opacity=".25"/>${V.map((v, i) => k === 'ill' ? [...Array(Math.min(3, v))].map((_, j) => `<circle cx="${((i + .5) * st).toFixed(1)}" cy="${H - 8 - j * 11}" r="4.500" fill="#a4541f"/>`).join('') : v ? `<rect x="${(i * st + (st - bw) / 2).toFixed(1)}" y="${y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(H - 2 - y(v)).toFixed(1)}" rx="${Math.min(2, bw / 2)}" fill="#a4541f"${s.open && i === n - 1 ? ' fill-opacity=".4"' : ''}/>` : '').join('')}</svg>`;
}
const trsHTML = (d, L, p, M) => `<div class="ztrs">${L.map(k => { const s = saySer(d, k, p, M); return `<button type="button" data-z="${zf('tr' + k, () => openTrend(k, p))}">${zi(HK[k].i, 34)}<span><small>${HK[k].n}</small><b>${esc(s[0])}</b><em>${esc(s[1])}</em></span>${sparkHTML(d, k, p, M)}</button>`; }).join('')}</div>`;
const soHTML = h => `<div class="zso ${h.l}"><b>${esc(h.t)}</b><p>${esc(h.s)}</p></div>`;
// one measure, bigger: an axis, a value for any point you touch, and the numbers as a list
function blockHTML(d, k, p) {
  const M = dayMap(d), s = ser(d, k, p, M), T = saySer(d, k, p, M), V = s.v, n = V.length, real = V.filter(x => x != null), W = Math.min(document.documentElement.clientWidth, 520) - 64, H = 150, B = H - 24, u = s.u, X0 = 34, tgt = k === 'food' && u === 'g' && (careOf(d).food || {}).gPerDay, hiR = Math.max(...real, tgt || 0, 0), nice = v => { const q = Math.pow(10, Math.floor(Math.log10(v || 1))); return [1, 2, 2.5, 4, 5, 8, 10].map(x => x * q).find(x => x >= v) || v; };
  let lo = 0, hi = k === 'ill' ? Math.max(2, hiR) : u === 'poos' || u === 'walks' || u === 'meals' ? Math.max(2, Math.ceil(hiR)) : nice(hiR || 1), tk = u === 'poos' || u === 'walks' || u === 'meals' || k === 'ill' ? (hi <= 4 ? [...Array(hi + 1)].map((_, i) => i) : [0, Math.round(hi / 2), hi]) : [0, hi / 2, hi];
  if (k === 'weight' && real.length) { const a = Math.min(...real), b = Math.max(...real), r = Math.max(.5, Math.ceil((b - a) * 1.5) / 2); lo = Math.max(0, Math.floor((a + b - 2 * r + .5)) / 2); while (lo + 2 * r < b) lo += .5; hi = lo + 2 * r; tk = [lo, lo + r, hi]; }
  const y = v => B - (v - lo) / ((hi - lo) || 1) * (B - 12), st = (W - X0) / n, line = HK[k].f === 'line', x = i => line ? X0 + 8 + (W - X0 - 16) * (n > 1 ? fx(s, i) : .5) : X0 + st * (i + .5), bw = Math.max(2, Math.min(24, st - 2)), P = V.map((v, i) => [x(i), v == null ? B : y(v)]), LP = P.filter((_, i) => V[i] != null), draw = k === 'ill' ? s.c.length > 0 : real.length > 1;
  const id = `bk_${k}`; BKS[k] = { s, P, u, per: p >= 3 && u !== 'kg' && u !== 'notes' };
  return `<div class="zbk" data-bk="${k}">${perHTML(p, 'bp', 1, k === 'weight' ? 5 : 4)}<div class="fig"><b>${esc(T[0])}</b><p>${esc(T[1])}</p></div>${!draw ? '' : `<svg class="zbig" id="${id}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" tabindex="0" aria-label="${HK[k].n}: ${esc(T.join('. '))}">${tk.map(v => `<path d="M${X0} ${y(v).toFixed(1)}H${W}" stroke="#5a3c14" stroke-opacity="${v === lo ? .35 : .13}"/><text x="${X0 - 7}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${k === 'weight' ? (+v).toFixed(1) : +(+v).toFixed(1)}</text>`).join('')}${line ? `<path d="${pth(monoPts(LP, 8))}" fill="none" stroke="#a4541f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${(LP.length <= 16 ? LP : LP.slice(-1)).map(q => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="4" fill="#a4541f" stroke="#fffaf0" stroke-width="2"/>`).join('')}` : k === 'ill' ? V.map((v, i) => [...Array(v)].map((_, j) => `<circle cx="${x(i).toFixed(1)}" cy="${y(j + 1).toFixed(1)}" r="${Math.min(6, st / 2)}" fill="#a4541f"/>`).join('')).join('') : V.map((v, i) => { if (!v) return ''; const h = B - y(v), r = Math.min(4, bw / 2, h); return `<path d="M${(x(i) - bw / 2).toFixed(1)} ${B}v${(-h + r).toFixed(1)}q0 ${-r} ${r} ${-r}h${(bw - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}v${(h - r).toFixed(1)}z" fill="#a4541f"${s.open && i === n - 1 ? ' fill-opacity=".4"' : ''}/>`; }).join('')}${tgt ? `<path d="M${X0} ${y(tgt).toFixed(1)}H${W}" stroke="#231c10" stroke-width="1.5" stroke-dasharray="6 4"/>` : ''}<g class="pk"></g>${s.x.map((t, i) => t ? `<text x="${x(i).toFixed(1)}" y="${H - 5}" text-anchor="${i === 0 && t.length > 3 ? 'start' : i === n - 1 && t.length > 3 ? 'end' : 'middle'}">${esc(t)}</text>` : '').join('')}</svg><p class="rd" role="status">${tgt ? `Dashed line: target, ${tgt} g. ` : ''}${s.open ? 'Today isn’t over, so it’s not in the average. ' : ''}Touch the chart for any ${k === 'weight' ? 'weigh-in' : p === 4 ? 'month' : p === 3 ? 'week' : 'day'}.</p>`}${!draw ? '' : `<details><summary>See the numbers</summary><table>${V.map((v, i) => v == null || (k === 'ill' && !v) ? '' : `<tr><td>${esc(s.l[i])}</td><td>${nf(u, v)}${un(u, v)}</td></tr>`).reverse().join('')}</table></details>`}</div>`;
}
const BKS = {};
// touch, mouse or arrow keys: the nearest point, in words
function probeAt(el, cx, step) {
  const big = el.classList.contains('zbig'), q = big ? BKS[el.id.slice(3)] : { s: el.__s, P: el.__p, u: el.__u, per: el.__per }; if (!q || !q.s) return; const V = q.s.v, idx = V.map((v, i) => v == null ? -1 : i).filter(i => i >= 0); if (!idx.length) return; let i;
  if (step) { const at = idx.indexOf(el.__i == null ? idx[idx.length - 1] : el.__i); i = idx[Math.max(0, Math.min(idx.length - 1, at + step))]; } else { const r = el.getBoundingClientRect(), X = (cx - r.left) * (big ? el.viewBox.baseVal.width / r.width : 1); i = idx.reduce((a, b) => Math.abs(q.P[b][0] - X) < Math.abs(q.P[a][0] - X) ? b : a); }
  el.__i = i; const g = el.querySelector('.pk'), c = big ? ['#231c10', '#fffaf0'] : ['#f3b368', '#241d13'], p = q.P[i]; if (g) g.innerHTML = `<path d="M${p[0].toFixed(1)} ${big ? 8 : Math.min(p[1], 0).toFixed(1)}V${big ? 126 : 58}" stroke="${c[0]}" stroke-opacity=".5"/><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="6" fill="${c[0]}" stroke="${c[1]}" stroke-width="2"/>`;
  const t = `${q.s.l[i]}: ${nf(q.u, V[i])}${un(q.u, V[i])}${q.per ? ' a day' : ''}`; (big ? el.nextElementSibling : $('dhCap')).textContent = t;
}
for (const ev of ['pointerdown', 'pointermove']) document.addEventListener(ev, e => { const el = e.target.closest && e.target.closest('.zbig,.zst.ch'); if (el && (ev === 'pointerdown' || e.pointerType === 'mouse' || e.buttons)) probeAt(el, e.clientX); });
document.addEventListener('keydown', e => { const el = document.activeElement; if (el && el.matches && el.matches('.zbig,.zst.ch') && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); probeAt(el, 0, e.key === 'ArrowLeft' ? -1 : 1); } });

/* ---------- Pages behind the tiles ---------- */
function zPage(o) {
  const el = document.createElement('section'); el.className = 'zpg'; el.dataset.tmp = '1'; $('attic').append(el); const rec = pushPage({ title: o.t, nodes: [el].concat(o.nodes || []) }); rec.el.classList.add('zp'); if (o.id) rec.id = o.id;
  rec.redraw = () => { const d = activeDog(); if (!d) return; const s = typeof o.s === 'function' ? o.s(d) : o.s, h = `<div class="zpgh">${zi(o.i, 52)}<div><h1>${esc(o.t)}</h1>${s ? `<p>${esc(s)}</p>` : ''}</div></div>${o.html(d)}`; if (el.__h !== h) { el.__h = h; el.innerHTML = h; } fillPics(el, d); }; rec.redraw(); return rec;
}
const h2z = t => `<h2 class="zh2">${esc(t)}</h2>`, totKm = d => { const c = careOf(d), a = c.arch || { km: 0 }; return (a.km || 0) + c.log.filter(x => x.k === 'walk').reduce((s, x) => s + (+x.dist || 0), 0); };
const KINDI = { flea: 'cheese', worm: 'cheese', meds: 'cheese', vacc: 'folder', check: 'folder', nails: 'brush', groom: 'brush', teeth: 'brush' };
const itemJob = it => { const due = dueOf(it), days = Math.round((day0(due) - day0(Date.now())) / DAY), today = it.last && it.last >= day0(Date.now()); return { id: 'it-' + it.id, ic: it.kind, t: it.label, meta: `${it.u === 'd' && today ? 'Done today' : cap(dueText(due))}${it.last && !today ? `. Last done ${dLong(it.last)}` : ''}${it.left != null ? `. ${it.left} left` : ''}`, warn: days < 0, act: 'done:' + it.id, days }; };
const itemsOf = (d, kinds) => sortedItems(careOf(d)).filter(x => !kinds || kinds.includes(x.it.kind)).map(x => itemJob(x.it));
const vetTel = d => { const c = careOf(d).contacts || {}, t = x => x && (x.p || '').replace(/[^\d+]/g, ''); return { n: c.vet && (c.vet.n || (t(c.vet) && 'your vet')), p: t(c.vet), en: c.emerg && (c.emerg.n || (t(c.emerg) && 'out of hours')), ep: t(c.emerg) }; };
const hrNow = () => new Date().getHours();
function openTrend(k, p) { if (p) BKP[k] = p; ({ walks: openWalks, food: openFood, weight: openWeight, toilet: openToilet, ill: openIllPage })[k](); }
function openFood() {
  zPage({ id: 'food', i: 'bowl', t: 'Food', s: d => { const f = careOf(d).food; return f && f.name ? f.name : `What ${pron(d).subj} eats, and what ${pron(d).subj} can’t`; }, html: d => {
    const c = careOf(d), P = pron(d), f = c.food || {}, fd = foodDays(c), t0 = day0(Date.now()), m = c.log.filter(x => x.k === 'meal' && x.t >= t0 && x.what !== 'Treat' && x.what !== 'Chew').length, w = c.log.find(x => x.k === 'water' && x.t >= t0);
    return zrows('food', [['Log a meal', m ? `${m} so far today` : 'None logged today', () => openLog(null, 'meal')], [`Can ${P.subj} eat this?`, 'Search any food', () => openFoodSafe()], ['Scan a food', 'Barcode or ingredients, checked for dogs', () => $('scanBtn').click()], ['How much to feed', f.gPerDay ? `${f.gPerDay} g a day` : `Set up ${P.pos} food and I’ll work it out`, () => $('cFood').click()], ['Calories today', `Eaten against what ${P.subj} needs`, () => openEnergy()], ['When to reorder', fd != null ? `${Math.max(0, fd)} days left, so about ${dLong(Date.now() + fd * DAY)}` : 'Add the bag size and I’ll count it down', () => $('cFood').click()], ['Fresh water', w ? `Changed at ${hh(w.t)}` : 'Not logged today', () => quickLog('water')]]) + foodChangeHTML(d) + blockHTML(d, 'food', BKP.food || 3); } });
}
function openWalks() {
  zPage({ id: 'walks', i: 'walk', t: 'Walks', s: d => { const k = totKm(d); return k ? `${Math.round(k)} km so far` : 'Routes, weather and distance'; }, html: d => {
    const n = walkNote(d), P = pron(d), g = progsActive(d).length; return zrows('walks', [['Start a walk', 'Timer, distance and route', () => startWalk()], ['Best time to walk', n.v === 'now' ? 'Now' : n.v === 'later' ? (n.win || 'Later today') : n.v === 'set' ? 'Set your location first' : n.v === 'skip' ? 'Keep it short today' : 'See today and tomorrow', () => { renderForecast(); openSheetById('fcSheet'); }], ['Log a walk you’ve done', '', () => openLog(null, 'walk')], [`How ${P.pos} day runs`, (h => `Up ${clockT(h.w)}, bed ${clockT(h.b)}, ${NUML(needsOf(d).walkGoal)} walk${needsOf(d).walkGoal > 1 ? 's' : ''}, ${exTarget(d).min} min`)(dayHours(d)), () => openHours()], [`All ${P.pos} walks`, 'Routes, sniff stops and distance', openWalkList], ['Plan a walk with a friend', 'Send them a time and a place', () => openPw()], ['Won’t come back, or pulls', 'Step-by-step training', openTraining], [`Things ${P.subj}’s found`, `${P.pos === 'his' ? 'His' : 'Her'} collection from walks`, () => openOwner('facts')], ['Goals', 'This week, and the long ones', () => openOwner('week')]]) + blockHTML(d, 'walks', BKP.walks || 3); } });
}
function openWalkList() { zPage({ i: 'route', t: 'All walks', s: 'Tap one to see its route or share it', html: d => { const L = lifeOf(d, 0, Date.now() + DAY).filter(e => e.k === 'walk'); return L.length ? `<ol class="dy pg">${L.slice(0, 120).map(e => entryHTML(d, e, 2)).join('')}</ol>` : `<p class="zquiet">No walks yet. Start one and it lands here.</p>`; } }); }
function openToilet() {
  zPage({ id: 'toilet', i: 'poo', t: 'Toilet', s: d => { const n = careOf(d).log.filter(x => x.k === 'potty' && x.poo && x.t >= day0(Date.now())).length; return n ? `${n} poo${n > 1 ? 's' : ''} today` : 'None logged today'; }, html: d => { const P = pron(d), L = lifeOf(d, Date.now() - 14 * DAY, Date.now() + DAY, 1).filter(e => e.k === 'potty').slice(0, 12); return zrows('wc', [['Log a poo', 'Two taps, with how it looked', () => openLog(null, 'potty')], ['What’s normal, what isn’t', 'And when to ring the vet', () => openBehav()], ['Toilet training', 'For puppies, or accidents', () => openProg('toilet')]]) + blockHTML(d, 'toilet', BKP.toilet || 3) + (L.length ? h2z('Lately') + `<ol class="dy pg">${L.map(e => entryHTML(d, e, 1)).join('')}</ol>` : ''); } });
}
function openWeight() { zPage({ id: 'weight', i: 'scales', t: 'Weight and shape', s: d => { const w = lastWeight(careOf(d)); return w ? `${kgT(w.kg)}, ${ago(w.t)}` : 'Not weighed yet'; }, html: d => blockHTML(d, 'weight', BKP.weight || 4) + zrows('kg', [[`Weigh ${pron(d).obj}`, 'Or check the shape by hand', () => $('cWeight').click()], ['What the vet will see', 'One page, ready to show', () => $('cVet').click()]]) }); }
function openGroom() {
  zPage({ id: 'groom', i: 'brush', t: 'Grooming', s: 'Nails, coat, teeth, ears', html: d => { const c = careOf(d), J = itemsOf(d, ['nails', 'groom', 'teeth']), has = new Set(c.items.map(x => x.kind)), lb = c.log.filter(x => x.k === 'groom').sort((a, b) => b.t - a.t)[0], miss = [['nails', 'Nails', 'Every few weeks'], ['teeth', 'Teeth', 'Daily, if you can'], ['groom', 'Bath or groomer', 'Every couple of months']].filter(x => !has.has(x[0]));
    return (J.length ? jobsHTML(d, J) : '') + zrows('groom', [['Log a brush', lb ? `Last brushed ${ago(lb.t)}` : 'Not logged yet', () => openLog(null, 'groom')], ...miss.map(x => [`Remind me: ${x[1].toLowerCase()}`, x[2], () => openCareItem(null, x[0])]), ['What this coat needs', 'For the breed, season and age', () => setPane('needs')]]); } });
}
function openMeds() {
  zPage({ id: 'meds', i: 'cheese', t: 'Medicines', s: 'What’s due, and what’s been given', html: d => { const J = itemsOf(d, ['flea', 'worm', 'meds', 'vacc', 'check', 'custom']), E = lifeOf(d, Date.now() - 400 * DAY, Date.now() + DAY).filter(e => e.k === 'care').slice(0, 12), has = new Set(careOf(d).items.map(x => x.kind));
    return (J.length ? jobsHTML(d, J) : `<p class="zquiet">Nothing set up yet. Add flea and worming treatment, vaccines or tablets once, and they’ll come up on their own.</p>`) + zrows('meds', [...(has.has('flea') ? [] : [['Add flea and tick treatment', 'Usually monthly', () => openCareItem(null, 'flea')]]), ...(has.has('worm') ? [] : [['Add worming', 'Usually every three months', () => openCareItem(null, 'worm')]]), ...(has.has('vacc') ? [] : [['Add vaccines', 'Go by the vaccination card', () => openCareItem(null, 'vacc')]]), ['Add tablets or something else', '', () => openCareItem(null, 'meds')], ['Scan a card or prescription', 'I’ll read the dates and set them up', () => $('scanIn').click()], ['Put a daily reminder in your calendar', 'So your phone tells you', () => openOwner('week')]]) + (E.length ? h2z('Given so far') + `<ol class="dy pg">${E.map(e => entryHTML(d, e, 2)).join('')}</ol>` : ''); } });
}
function openVet() {
  zPage({ id: 'vet', i: 'folder', t: 'Vet', s: d => { const v = vetTel(d); return v.n && v.n !== 'your vet' ? v.n : 'Records, microchip, visits'; }, html: d => { const v = vetTel(d), P = pron(d), c = careOf(d), J = itemsOf(d, ['vacc', 'check']), r = c.record || {}, n = (c.docs || []).length;
    return `${v.p ? `<a class="zcall" href="tel:${esc(v.p)}">Call ${esc(v.n)}</a>` : `<button type="button" class="zcall" data-z="${zf('addvet', () => $('ctEdit').click())}">Add your vet’s number</button>`}${v.ep ? `<a class="zcall alt" href="tel:${esc(v.ep)}">Out of hours: ${esc(v.en)}</a>` : ''}` + zrows('vet', [[`${cap(P.subj)}’s eaten something bad`, 'What to do right now', () => openAid('poison')], ['Emergency and first aid', 'Choking, heatstroke, fits, bleeding', () => openAid()], ['Summary for the vet', 'One page, ready to show', () => $('cVet').click()], ['Ask about a report or a symptom', 'Plain English, not a diagnosis', () => openAsk()], ['Scan a vet document', 'Put into plain English', () => $('scanIn').click()], ['Microchip and licence', r.chip ? `Chip ${r.chip}` : 'Numbers, photos, expiry dates', () => $('cRecEdit').click()], ['Records and notes', n ? `${n} document${n > 1 ? 's' : ''}` : 'Documents, notes and numbers', () => setPane('health')], ['Phone numbers', 'Vet, out of hours, groomer, sitter', () => $('ctEdit').click()]]) + (J.length ? h2z('Coming up at the vet') + jobsHTML(d, J) : ''); } });
}
function openIllPage() {
  zPage({ id: 'ill', i: 'cone', t: 'Not-well notes', s: 'Everything you’ve written down', html: d => { const L = lifeOf(d, 0, Date.now() + DAY).filter(e => e.k === 'ill'); return blockHTML(d, 'ill', BKP.ill || 4) + `<button type="button" class="zcall alt" data-z="${zf('illnew', () => openIll())}">Note something new</button>` + (L.length ? `<ol class="dy pg">${L.map(e => entryHTML(d, { ...e, go: ['pane', 'health'] }, 5).replace(/data-z="[^"]*"/, `data-z="${zf('illpane', () => setPane('health'))}"`)).join('')}</ol>` : `<p class="zquiet">Nothing written down. If something seems off, note it, even if it passes: a pattern over months is what a vet can use.</p>`); } });
}
function openHow(p) { if (p && p < 5) HP.p = p; zPage({ id: 'how', i: 'scales', t: `How ${pron(activeDog()).subj}’s been`, s: 'Worked out from what you’ve logged', html: d => { const M = dayMap(d), P = pron(d); return perHTML(HP.p, 'hp', 1, 4) + soHTML(howBeen(d, HP.p)) + `<h3 class="zgl">${cap(P.obj)}</h3>` + trsHTML(d, ['weight', 'toilet', 'ill'], HP.p, M) + '<h3 class="zgl">What we did</h3>' + trsHTML(d, ['walks', 'food'], HP.p, M) + zend('folder', 'Take this to the vet', 'One page: weight, food, walks and every note', () => $('cVet').click()); } }); }

/* ---------- Her pack: everyone in her life, people and dogs ---------- */
function openPackPage() {
  zPage({ id: 'pack', i: 'family', t: `${cap(pron(activeDog()).pos)} pack`, s: d => `Everyone in ${pron(d).pos} life`, html: d => {
    const P = pron(d), c = careOf(d).contacts || {}, p = packGet(), fr = Object.values(p.members || {}), W = [['You', '', () => openSheetById('sheet')]], me = voiceOf(d).callsYou;
    W[0][1] = me ? me : ''; for (const [k, l] of [['sitter', 'Sitter'], ['groomer', 'Groomer'], ['vet', 'Vet']]) if (c[k] && c[k].n) W.push([c[k].n, l, () => { const t = (c[k].p || '').replace(/[^\d+]/g, ''); t ? (location.href = 'tel:' + t) : $('ctEdit').click(); }]); for (const m of S.dogs) if (m.id !== d.id) W.push([m.name, 'Lives here too', () => $('dogChip').click(), 1]); for (const f of fr) for (const g of (f.dogs || []).slice(0, 2)) W.push([g.n || g.name || 'A friend', f.who ? `${f.who}’s dog` : 'A friend', () => openPack(), 1]);
    return `<div class="zwho">${W.slice(0, 8).map(([n, s, f, dog], i) => `<button type="button" data-z="${zf('who' + i, f)}"><i class="${dog ? 'd' : ''}">${dog ? zi('head', 34) : esc(n[0].toUpperCase())}</i><b>${esc(n)}</b><span>${esc(s)}</span></button>`).join('')}</div>` + h2z(`When someone’s minding ${P.obj}`) + zrows('pack', [[`Hand ${P.obj} over to a sitter`, `${cap(P.pos)} routine, food, medicines and numbers, in one link`, () => $('cSitter').click()], ['Phone numbers', 'Sitter, groomer, kennels, vet', () => $('ctEdit').click()], ['Lost-dog poster', 'Ready to share in seconds', () => $('cLost').click()]]) + h2z(`${cap(P.pos)} dog friends`) + zrows('pack2', [['What the others are up to', fr.length ? `${fr.length} friend${fr.length > 1 ? 's' : ''} so far` : 'Invite the first one', () => openPack()], ['Plan a walk together', 'Pick a time and a place', () => openPw()], ['Photo of the month', 'A theme each month, voted on by the pack', () => openPom()]]); } });
}

/* ---------- About her ---------- */
function openAbout() {
  if (PG.some(r => r.id === 'about')) return; const d0 = activeDog(); if (!d0) return;
  zPage({ id: 'about', i: 'head', t: d0.name, s: d => [breedLine(d), ageText(d)].filter(Boolean).join(', '), html: d => { const P = pron(d), n = Object.keys(d.ms || {}).length, A = albumOf(d).length;
    return zrows('about', [[`${cap(P.pos)} details`, 'Photo, breed, birthday, how to talk', () => openEditor(d), 'tag'], [`Dress ${P.obj} up`, `${bonesOf(d)} bones to spend`, () => openWard(), 'hat'], [`${cap(P.pos)} photos`, A ? `${A}, by place` : 'Add the first', () => openAlbum(), 'pol'], [`What ${P.subj}’s like`, `Built from ${P.pos} clips and what you tell me`, openLike, 'head'], ['Big days and firsts', d.home ? `Home since ${dLong(d.home)}` : `${n} so far. Add the day ${P.subj} came home`, openDays, 'cake'], [`${cap(P.pos)} pack`, 'Family, sitters and dog friends', openPackPage, 'family'], [`${cap(P.pos)} year`, 'Walks, moods and photos, as a story', () => openWrap(), 'star'], ['Goals and streaks', 'And what kind of owner you are', () => openOwner('week'), 'route'], ...(treatReady(d) ? [['Today’s surprise', 'One a day', () => openTreat(), 'gift']] : [])]) + h2z('The app') + zrows('about2', [S.dogs.length > 1 ? ['Switch dog', S.dogs.map(x => x.name).join(', '), () => $('dogChip').click(), 'pack'] : ['Add another dog', 'Each one gets their own diary', () => openEditor(null), 'pack'], ['Settings', 'Voice, sound, connection', () => $('setBtn').click(), 'set'], ...(a2hsOK ? [['Add to your Home Screen', 'Opens full screen, like any app', () => openA2hs(), 'kennel']] : []), ['Find anything', 'Everything the app does, in one list', openDir, 'said'], ['Show me round again', '', () => openTour('hello'), 'door']]) + '<p class="zby">Pawlez-vous by LaurCan</p>'; } });
}
function openLike() { const s = document.querySelector('#viewMe .me'); if (!s) return; const r = pushPage({ title: `What ${pron(activeDog()).subj}’s like`, nodes: [s] }); r.el.classList.add('like'); renderMe(); renderVoiceCard(); renderLists(); renderMilestones(); }
function openDays() {
  zPage({ i: 'cake', t: 'Big days and firsts', html: d => { const P = pron(d), v = d.home ? ymd(d.home) : '', got = MILESTONES.filter(m => (d.ms || {})[m[0]]).sort((a, b) => d.ms[b[0]] - d.ms[a[0]]);
    return `<div class="zform"><label for="hmDay">The day ${P.subj} came home</label><div><input type="date" id="hmDay" value="${v}" max="${ymd(Date.now())}"><button type="button" class="zbtn" data-z="${zf('home', () => { const t = fromYmd($('hmDay').value); if (!t) { toast('Pick the date first. A guess is fine.'); return; } activeDog().home = t + 12 * 3600000; Store.saveDog(activeDog()).catch(() => {}); toast(`Kept. ${cap(P.pos)} diary starts there now.`); refresh(); })}">Keep</button></div><p>${cap(P.pos)} diary counts ${P.pos} life from here, and it won’t forget the date again.</p></div>` + zrows('days', [[`${cap(P.pos)} birthday`, d.birthday ? dLong(d.birthday) : 'Add it, or your best guess', () => openEditor(d)]]) + (got.length ? h2z('Firsts') + `<ol class="dy pg">${got.map(m => entryHTML(d, { t: d.ms[m[0]], i: 'star', h: m[3], s: m[1] }, 5)).join('')}</ol>` : ''); } });
}
function openSaid() { zPage({ i: 'said', t: 'Things said', s: `${S.readings.length} so far`, html: d => S.readings.length ? `<ol class="dy pg">${S.readings.filter(r => r.translation).slice(0, 150).map(r => entryHTML(d, { t: r.t, i: 'said', h: r.translation, s: r.state_label ? `Looked ${lcf(r.state_label)}` : '', img: S.sessionImg[r.id] || safeImg(r.img), go: ['read', r.id] }, 2)).join('')}</ol>` : `<p class="zquiet">Nothing yet. Film ${pron(d).obj} and the first line lands here.</p>` }); }
function openTraining() {
  if (PG.some(r => r.id === 'train')) return; const A = $('cProgs').closest('.card'), B = $('cSkills').closest('.card'), r = pushPage({ title: 'Training', nodes: [A, B] }); r.id = 'train'; renderCare(); renderProgs();
}
function openSignals() { const s = $('lnHero'), r = pushPage({ title: 'Read the signals', nodes: [s] }); r.el.classList.add('sig'); requestAnimationFrame(() => paintSignal()); }
// the older screens open on top of wherever you are, and go back there
function setPane(p) { if (p === 'train') { openTraining(); return; } const el = document.querySelector(`.cpane[data-c="${p}"]`); if (!el || PG.some(r => r.pane === p)) return; cPane = p; const r = pushPage({ title: PANE_T[p] || 'Health', nodes: [el] }); r.pane = p; renderCare(); if (p === 'needs') renderNeeds(); }
function goCare(pane, then) { setPane(pane); if (then) setTimeout(then, 90); }
function openJournal() { showTab('diary'); }

/* ---------- Care ---------- */
function drawCare(d) {
  const c = careOf(d), P = pron(d), n = c.log.filter(x => x.k === 'potty' && x.poo && x.t >= day0(Date.now())), bad = n.some(x => x.blood || x.black || ['runny', 'watery'].includes(x.stool)), fd = foodDays(c), J = itemsOf(d).filter(j => j.days <= 120 && !(j.meta || '').startsWith('Done today')).slice(0, 6); if (fd != null && fd <= 21) J.push({ id: 'order', ic: 'meal', t: `Order ${P.pos} food`, meta: `${Math.max(0, fd)} days left. By ${dLong(Date.now() + Math.max(0, fd - 2) * DAY)}`, act: 'fuelinfo', warn: fd <= 3 });
  setH('vCare', zhead(d, 'Care') + zsix('care', [['bowl', 'Food', 'What’s safe to eat', openFood], ['walk', 'Walks', 'Routes and weather', openWalks], ['poo', 'Toilet', n.length ? `${NUMW[n.length] || n.length} today${bad ? '' : ', normal'}` : 'None logged today', openToilet], ['brush', 'Grooming', 'Nails, coat, teeth', openGroom], ['family', `${cap(P.pos)} pack`, 'Sitters, family, friends', openPackPage], ['umb', `${cap(P.pos)} breed`, isBrachy(d) ? 'Heat, breathing, coat' : 'Coat, exercise, age', () => setPane('needs')]]) + `<div class="zsec ttl"><h2>Coming up</h2><button type="button" class="zgh" data-z="${zf('remind', () => openCareItem(null, 'custom'))}">Add</button></div>` + (J.length ? jobsHTML(d, J) : zrows('care0', [['Flea and tick treatment', 'Set it once, and I’ll keep count', () => openCareItem(null, 'flea'), 'cheese'], ['Worming', 'Usually every three months', () => openCareItem(null, 'worm'), 'cheese'], ['Vaccines', 'Scan the card, or type the date', () => openCareItem(null, 'vacc'), 'folder']])));
}

/* ---------- Health ---------- */
function drawHealth(d) {
  const v = $('vHealth'), P = pron(d), c = careOf(d), sk = sickNow(d), M = dayMap(d), pol = policyOf(d), T = vetTel(d); if (!$('vhA')) { v.innerHTML = '<div id="vhA"></div><div id="vhIns"></div><div id="vhB"></div>'; $('vhIns').append($('hIns')); }
  setH('vhA', zhead(d, 'Health') + (sk ? `<div class="zalert zfull"><h2>${esc(sk.t)}</h2><p>${esc(sk.s)}</p><div>${sk.lvl === 'note' ? '' : sk.tel ? `<a href="tel:${esc(sk.tel)}">Call ${esc(sk.vet || 'the vet')}</a>` : '<button type="button" data-sickvet>Add your vet’s number</button>'}<button type="button" class="alt" data-better>${cap(P.subj)}’s better now</button></div></div>` : '') + zsix('health', [['cone', 'Not well', 'What to do, who to ring', () => openIll(), 1], ['folder', 'Vet', 'Records, microchip', openVet], ['cheese', 'Medicines', `What ${P.subj}’s had`, openMeds], ['purse', 'Insurance', pol && pol.renew ? `Renews ${dLong(policyYear(pol, Date.now()).to)}` : 'Bills and claims', () => setPane('spend')]]));
  setH('vhB', h2z(`How ${P.subj}’s been`) + perHTML(HP.p, 'hp', 1, 4) + (sk ? '' : soHTML(howBeen(d, HP.p, 1))) + trsHTML(d, ['weight', 'toilet', 'ill'], HP.p, M) + zend('scales', `See this next to ${P.pos} walks and food`, 'It often explains the numbers', () => openHow()) + zend('folder', 'Take this to the vet', 'One page, ready to show', () => $('cVet').click()));
}

/* ---------- Behaviour ---------- */
function drawBehave(d) {
  const v = $('vBehave'), P = pron(d), learned = Object.values(careOf(d).train || {}).filter(t => t.done).length, act = progsActive(d), pick = ['circle', 'grass', isBrachy(d) ? 'revsneeze' : 'zoom', 'paws', 'pull'].map(k => BHV.find(b => b.id === k)).filter(Boolean); if (!$('vbA')) { v.innerHTML = '<div id="vbA"></div><div id="vbL"></div><div id="vbB"></div>'; $('vbL').append($('hLesson')); }
  setH('vbA', zhead(d, 'Behaviour') + `<button type="button" class="zdue" data-tab="now">${zi('cam', 44)}<span><b>What’s that look about?</b>Film ${P.obj} and find out</span></button>` + zsix('beh', [['bone', 'Training', act.length ? `${act[0].p.t}: stage ${act[0].st.stage + 1}` : learned ? `${learned} trick${learned > 1 ? 's' : ''} learned` : 'Recall, lead, tricks', openTraining], ['ears', `Read ${P.pos} body`, 'Ears, eyes, tail, weight', openSignals]]));
  setH('vbB', h2z(`Why does ${P.subj} do that?`) + zrows('why', [...pick.map(b => [bhFill(b.t, d), { ok: 'Normal', mostly: 'Usually normal' }[b.v] || BV[b.v] || '', () => openBehav(b.id)]), [`See all ${BHV.length}`, '', () => openBehav()]]) + zend('said', 'Ask me anything', `About ${P.pos} habits, health or food`, () => openAsk()));
}

/* ---------- Film ---------- */
function drawFilm(d) {
  const v = $('vFilm'), P = pron(d), r = S.readings[0]; if (!$('vfC')) { v.innerHTML = '<div id="vfA"></div><div class="zfilm"><canvas class="cutc" id="vfC"></canvas><svg class="lineart" id="vfL" aria-hidden="true"></svg><h2 id="vfS"></h2><div><label class="zbtn" for="inVideo" id="vfB"></label><label class="zbtn alt" for="inLib">From your photos</label></div></div><div id="vfD"></div>'; }
  setH('vfA', zhead(d, `Film ${P.obj}`)); $('vfS').textContent = lines(d).idle; $('vfS').style.setProperty('--k', heroSize(lines(d).idle.length)); $('vfB').textContent = `Film ${d.name}`;
  setH('vfD', `<p class="zhint">Five seconds is plenty. Ears, eyes and tail in the shot if you can.</p>` + (r && r.translation ? h2z('Last time') + `<ol class="dy pg">${entryHTML(d, { t: r.t, i: 'said', h: r.translation, s: r.state_label ? `Looked ${lcf(r.state_label)}` : '', img: S.sessionImg[r.id] || safeImg(r.img), go: ['read', r.id] }, 2)}</ol>` : '') + zsix('film', [['said', `Things ${P.subj}’s said`, `${S.readings.length} so far`, openSaid], ['head', `What ${P.subj}’s like`, `Built from ${P.pos} clips`, openLike]]));
  const box = v.querySelector('.zfilm'), o = olNow(d); if (!o) { olFor(d).then(q => q && refresh()); return; } const W = box.clientWidth, H = box.clientHeight; if (!W) return; const X = o.line.map(p => p[0]), Y = o.line.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), s = Math.min(W * .5 / (x1 - x0), (H - 76) / (Math.max(...Y) - y0)), Q = { s, l: W - 14 - x1 * s, t: H - o.box[3] * s }; if (Q.t + y0 * s < 62) Q.t = 62 - y0 * s; $('vfC').hidden = !!o.photoOnly; if (!o.photoOnly) { olPaint($('vfC'), o, Q, 'day'); $('vfC').style.setProperty('--fade', '96%'); } $('vfL').innerHTML = o.sil ? litLine(olCss(o, Q).filter(p => p[1] < H - 8), { w: 2.600, glow: .5 }) : '';
}

/* ---------- When she's not well: plain answers, no jokes ---------- */
const ILC = [['Being sick', 'Vomiting'], ['Runny poo', 'Diarrhoea'], ['Not eating', 'Not eating'], ['Low energy', 'Low energy'], ['Limping', 'Limping'], ['Coughing', 'Coughing or sneezing'], ['Scratching', 'Itching or scratching'], ['Drinking a lot', 'Drinking a lot'], ['Something else', 'Other']];
function openIll() { IL.sel = []; IL.more = null; renderIll(); openSheetById('illSheet'); $('illSheet').scrollTop = 0; }
function illVerdict(d) { const c = careOf(d), n = Date.now(), T = IL.sel.map(t => ({ t: n, at: n, type: t, note: '' })); if (IL.more === 'y') T.push({ t: n, at: n, type: 'Vomiting', note: '' }); c.health.push(...T); let r; try { r = sickNow(d); } finally { c.health.splice(c.health.length - T.length, T.length); } return r; }
function renderIll() {
  const d = activeDog(), P = pron(d), v = vetTel(d), S2 = IL.sel, V = S2.length ? illVerdict(d) : null, num = v.p || v.ep, call = num ? `<a class="zcall red" href="tel:${esc(num)}">Call ${esc(v.p ? v.n : v.en)}</a>` : `<button type="button" class="zcall red" data-z="${zf('illvet', () => $('ctEdit').click())}">Add your vet’s number</button>`;
  $('ilBody').innerHTML = `<div class="znow"><h3>Call the vet now if ${P.subj}</h3><ul><li>can’t breathe properly, or collapses</li><li>is having a fit</li><li>has a swollen belly, or keeps retching with nothing coming up</li><li>may have eaten something poisonous</li></ul>${call}<button type="button" class="zlnk" data-z="${zf('illaid', () => openAid())}">First aid while you ring</button></div><h3 class="zgl">Or tell me what you’ve seen</h3><div class="zch">${ILC.map(([l, t]) => `<button type="button" data-il="${esc(t)}" aria-pressed="${S2.includes(t)}">${l}</button>`).join('')}</div>${S2.includes('Vomiting') ? `<h3 class="zgl">More than once?</h3><div class="zch"><button type="button" data-ilm="y" aria-pressed="${IL.more === 'y'}">Yes</button><button type="button" data-ilm="n" aria-pressed="${IL.more === 'n'}">No</button></div>` : ''}${V ? `<div class="zans ${V.lvl}" role="status"><h3>${esc(V.t)}</h3><p>${esc(V.s)}</p>${V.lvl === 'urgent' ? call : ''}<button type="button" class="zcall" data-z="${zf('illsave', illSave)}">Save to ${P.pos} notes</button><button type="button" class="zlnk" data-z="${zf('illnote', () => { const t = S2[0]; $('hlAdd').click(); const b = [...$('hlTypes').children].find(x => x.dataset.t === t); b && b.click(); })}">Add a photo or a detail instead</button></div>` : ''}<p class="zfine">Based on PDSA advice about when to call. It can’t examine ${P.obj}, so if you’re worried, ring anyway.</p>`;
}
function illSave() {
  const d = activeDog(), c = careOf(d), n = Date.now(), add = IL.sel.map((t, i) => ({ id: uidGen(), t: n - i, at: n, type: t, note: '', img: '' })); if (IL.more === 'y') add.push({ id: uidGen(), t: n - 9, at: n, type: 'Vomiting', note: 'More than once', img: '' });
  c.health.push(...add); saveCare(d); closeSheets(); popAll(true); showTab('care'); renderCare(); refresh(); toast(`Noted, with the time. It’s in ${d.name}’s vet summary.`, () => { c.health = c.health.filter(x => !add.includes(x)); saveCare(d); renderCare(); refresh(); }, 'Undo');
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-il],[data-ilm]'); if (!b) return; haptic(5); if (b.dataset.il) { const i = IL.sel.indexOf(b.dataset.il); i < 0 ? IL.sel.push(b.dataset.il) : IL.sel.splice(i, 1); if (!IL.sel.includes('Vomiting')) IL.more = null; } else IL.more = b.dataset.ilm; renderIll(); const a = document.querySelector('#ilBody .zans'); if (a) a.scrollIntoView({ block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' }); });

/* ---------- Add to her day: log something, write something, or keep a photo ---------- */
function openAdd(ed) {
  const d = activeDog(), P = pron(d); if (!d) return; AD.ed = ed || null; AD.f = null; const who = [...new Set((careOf(d).notes || []).map(n => n.by).filter(b => b && b !== 'you'))].slice(0, 4), t = new Date(ed ? ed.t : Date.now()); t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
  $('adTitle').textContent = ed ? 'Change this' : `Add to ${P.pos} day`; $('adBody').innerHTML = (ed ? '' : `<div class="zlog">${[['walk', 'walk', 'Walk'], ['bowl', 'meal', 'Food'], ['poo', 'potty', 'Toilet'], ['ball', 'play', 'Play'], ['brush', 'groom', 'Brush'], ['drop', 'water', 'Water']].map(([i, k, l]) => `<button type="button" data-z="${zf('lg' + k, () => { closeSheets(); k === 'water' ? quickLog('water') : openLog(null, k); })}">${zi(i, 32)}<span>${l}</span></button>`).join('')}</div>`) + `<label class="zlb" for="adText">${ed ? 'What happened' : 'Or write it down'}</label><textarea id="adText" rows="3" maxlength="400" placeholder="A line is plenty.">${ed ? esc(ed.text) : ''}</textarea>
  <div class="zrow2"><label class="zf2"><span>When</span><input type="datetime-local" id="adWhen" value="${t.toISOString().slice(0, 16)}"></label><label class="zf2"><span>From</span><input type="text" id="adBy" list="adWho" maxlength="24" placeholder="You" value="${ed && ed.by && ed.by !== 'you' ? esc(ed.by) : ''}"><datalist id="adWho">${who.map(w => `<option value="${esc(w)}">`).join('')}</datalist></label></div>
  ${ed ? '' : `<label class="zbtn alt wide" id="adPicL"><input type="file" accept="image/*" id="adPic" class="vh"><span>Add a photo</span></label>`}<button type="button" class="zbtn wide" data-z="${zf('adsave', addSave)}">Keep it</button>${ed ? `<button type="button" class="zlnk red" data-z="${zf('addel', () => { const c = careOf(d), i = c.notes.indexOf(ed); if (i >= 0) c.notes.splice(i, 1); saveCare(d); closeSheets(); refresh(); toast('Gone.', () => { c.notes.push(ed); saveCare(d); refresh(); }, 'Undo'); })}">Delete this</button>` : ''}`;
  openSheetById('adSheet');
}
document.addEventListener('change', e => { if (e.target.id === 'adPic') { AD.f = e.target.files[0] || null; $('adPicL').querySelector('span').textContent = AD.f ? 'Photo added. Tap to change' : 'Add a photo'; } });
async function addSave() {
  const d = activeDog(), c = careOf(d), text = $('adText').value.trim(), by = $('adBy').value.trim() || 'you', t = Math.min(Date.now(), $('adWhen').value ? new Date($('adWhen').value).getTime() : Date.now()); if (!text && !AD.f) { $('adText').focus(); toast('Write a line or add a photo first.'); return; }
  if (AD.ed) { Object.assign(AD.ed, { text: text || AD.ed.text, by, t }); } else { let pid = ''; if (AD.f) { const out = await addPics(d, [AD.f], { cap: text && by === 'you' ? text : '' }); if (!out.length) { toast('That photo wouldn’t open. Try another one.'); return; } out[0].t = t; pid = out[0].id; albumOf(d).sort((a, b) => b.t - a.t); await Store.saveDog(d).catch(() => {}); } if (text && !(pid && by === 'you')) { (c.notes = c.notes || []).push({ id: uidGen(), t, text, by }); } }
  saveCare(d); closeSheets(); refresh(); toast(AD.ed ? 'Changed.' : ({ sass: 'Kept. I’ll want that read at parties.', posh: 'Recorded for posterity.', drama: 'WRITTEN DOWN! FOREVER!', sweet: 'Kept. I like that one.', goof: 'Saved! What was it again?', dark: 'It’s on the record now.', chill: 'Nice. Kept.' })[vgroup(d)] || 'Kept.');
}
function openNote(id) { const n = (careOf(activeDog()).notes || []).find(x => x.id === id); if (n) openAdd(n); }

/* ---------- What did she have? One box to search in, one button to scan with ---------- */
const MS = { pick: null, net: null, busy: '', msg: '' }, BARC = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M8 8v8M11 8v8M14 8v8M17 8v8"/></svg>';
const sameT = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
// her usual food first, then what she's had lately
function mealFoods(d) {
  const c = careOf(d), f = c.food || {}, out = f.name ? [{ n: f.name, k100: f.kcal100 || 0, usual: 1, pet: 1 }] : [];
  for (const x of c.log.filter(x => x.k === 'meal' && x.note).sort((a, b) => b.t - a.t)) { if (out.length > 5) break; if (!out.some(y => sameT(y.n, x.note))) out.push({ n: x.note, k100: x.k100 || 0, pet: x.pet ? 1 : 0 }); } return out;
}
// what the app can stand over about a food: the toxic list is checked in code, never guessed
function mealVerdict(d, f) {
  if (!f || !f.n) return null; const P = pron(d), txt = f.pet ? f.n : `${f.n} ${f.ingr || ''}`, petBad = f.pet ? FOOD_BAD.filter(x => !/Onion/.test(x[1])) : FOOD_BAD, bad = petBad.find(([re]) => re.test(txt));
  if (bad) return { l: 'bad', t: `${bad[1]}: not safe for dogs`, s: bad[2], bad }; const al = allergyHits(d, `${f.n} ${f.ingr || ''}`); if (al.length) return { l: 'warn', t: `Contains ${andList(al)}`, s: `That’s in ${P.pos} allergy notes.` };
  if (f.pet) return null; const ok = FOOD_OK.find(([re]) => re.test(f.n)); return ok ? { l: 'ok', t: '', s: ok[1] } : null;
}
const msText = () => ($('lgNote') ? $('lgNote').value.trim() : '');
function msFood() { const v = msText(), d = activeDog(); if (MS.pick && sameT(MS.pick.n, v)) return MS.pick; const u = careOf(d).food || {}; if (!v || sameT(u.name, v)) return u.name ? { n: u.name, k100: u.kcal100 || 0, usual: 1, pet: 1 } : null; return mealFoods(d).find(x => sameT(x.n, v)) || { n: v }; }
function mealFieldsHTML(d) {
  const P = pron(d), f = careOf(d).food || {}, x = logEd; Object.assign(MS, { pick: x.k100 || x.pet ? { n: x.note, k100: x.k100, pet: x.pet } : null, net: null, busy: '', msg: '' });
  return `<label class="field" for="lgNote"><span class="small muted fw">What did ${P.subj} have?</span></label><div class="msbox">${MAGN}<input id="lgNote" type="text" maxlength="80" autocomplete="off" enterkeyhint="search" placeholder="Search a food, or type it" value="${esc(x.note || (x.isNew ? '' : f.name || ''))}"><label class="msscan">${BARC}<span>Scan</span><input type="file" accept="image/*" capture="environment" id="msIn"></label></div><div id="msOut"></div>
  <div class="row2"><label class="field"><span class="small muted fw">Amount (g)</span><input id="lgG" type="number" min="1" max="3000" inputmode="numeric" value="${x.g || ''}" placeholder="${f.gPerDay ? Math.round(f.gPerDay / (needsOf(d).stage === 'puppy' ? 3 : 2)) : ''}"></label><label class="field"><span class="small muted fw">Kind</span><select class="sel" id="lgWhat">${['Main meal', 'Treat', 'Chew', 'Something else'].map(o => `<option${x.what === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label></div>
  <div class="field"><span class="small muted fw">How much did ${P.subj} eat?</span><div class="zch ms3" id="lgAte" role="group">${[['', 'All of it'], ['some', 'Some'], ['none', 'Left it']].map(([v, l]) => `<button type="button" data-ate="${v}" aria-pressed="${(x.ate || '') === v}">${l}</button>`).join('')}</div></div>
  <label class="field"><span class="small muted fw">Calories. Optional</span><input id="lgKcal" type="number" min="1" max="5000" inputmode="numeric" value="${x.kcal && !x.kauto ? x.kcal : ''}"></label>`;
}
const MSF = {};
function paintMeal() {
  const o = $('msOut'); if (!o || !logEd || logEd.k !== 'meal') return; const d = activeDog(), P = pron(d), v = msText(), q = v.toLowerCase(), F = mealFoods(d), f = msFood(), done = MS.pick && sameT(MS.pick.n, v) || F.some(x => sameT(x.n, v)), g = +($('lgG').value || $('lgG').placeholder) || 0, main = $('lgWhat').value === 'Main meal', V = v || !f ? mealVerdict(d, f) : null; let h = '';
  const row = (k, n, s, l) => { return `<button type="button" class="msr ${l || ''}" data-ms="${esc(k)}"><b>${esc(n)}</b>${s ? `<span>${esc(s)}</span>` : ''}</button>`; };
  for (const k in MSF) delete MSF[k];
  if (MS.busy) h = `<div class="fsbusy"><i></i>${esc(MS.busy)}</div>`;
  else if (!v) h = F.length ? `<div class="zch">${F.map((x, i) => { MSF['c' + i] = x; return `<button type="button" data-ms="c${i}" aria-pressed="${!!x.usual}">${esc(x.n)}</button>`; }).join('')}</div>` : `<p class="mshint">Scan the packet and I’ll fill this in. Once it’s set as ${P.pos} usual food, meals take two taps.</p>`;
  else if (!done && !(V && V.l === 'bad')) {
    const L = []; F.filter(x => x.n.toLowerCase().includes(q)).slice(0, 4).forEach((x, i) => { MSF['f' + i] = x; L.push(row('f' + i, x.n, x.usual ? `${cap(P.pos)} usual food` : `${cap(P.subj)}’s had this before`)); });
    if (q.length > 1) { BAD_LIST.filter(([n]) => n.toLowerCase().includes(q)).slice(0, 3).forEach(([n, w], i) => { MSF['b' + i] = { n: n.split(',')[0] }; L.push(row('b' + i, n, `Not safe: ${w}`, 'bad')); }); SAFE_LIST.filter(([n]) => n.toLowerCase().includes(q)).slice(0, 3).forEach(([n, w], i) => { MSF['s' + i] = { n }; L.push(row('s' + i, n, `Fine in small pieces: ${w}`)); }); }
    (MS.net || []).forEach((x, i) => { MSF['n' + i] = x; L.push(row('n' + i, x.n, [x.pet ? 'Dog food' : 'Human food', x.k100 ? `${x.k100} kcal per 100 g` : 'No calories listed'].join(', '))); });
    if (q.length > 2 && !inClaude && !MS.net) L.push(`<button type="button" class="msr go" data-msgo>${MAGN}<b>Search products for “${esc(v)}”</b></button>`); h = L.length ? `<div class="msl">${L.join('')}</div>` : '';
  }
  if (MS.msg && !MS.busy) h += `<p class="mshint">${esc(MS.msg)}</p>`;
  if (V && !MS.busy) h += `<div class="msv ${V.l}">${V.t ? `<b>${esc(V.t)}</b>` : ''}<p>${esc(V.s)}</p>${V.l === 'bad' ? `<button type="button" class="zlnk" data-msbad>${cap(P.subj)}’s already eaten it</button>` : ''}</div>`;
  if (main && v && f && !f.usual && !(V && V.l === 'bad') && !MS.busy && (done || (v.length > 3 && !BAD_LIST.some(([n]) => n.toLowerCase().includes(q))))) h += `<label class="msnew"><input type="checkbox" id="msNew"${logEd.nw ? ' checked' : ''}><span>This is ${P.pos} main food now</span></label>`;
  if (o.__h !== h) { o.__h = h; o.innerHTML = h; } const k = f && f.k100 && g && (main || !f.usual) ? Math.round(g * f.k100 / 100) : 0; $('lgKcal').placeholder = k ? `${k}, from the packet` : 'e.g. 30';
}
function msPick(f) { MS.pick = f; MS.net = null; MS.msg = ''; $('lgNote').value = f.usual ? '' : f.n.slice(0, 80); if (!f.pet && !f.usual && FOOD_OK.some(([re]) => re.test(f.n)) && $('lgWhat').value === 'Main meal') $('lgWhat').value = 'Treat'; $('lgNote').blur(); paintMeal(); }
const offItem = (p, host) => { const n = p.nutriments || {}, br = String(p.brands || '').split(',')[0].trim(), nm = String(p.product_name || '').trim(); return { n: (br && !nm.toLowerCase().includes(br.toLowerCase()) ? `${br} ${nm}` : nm).trim(), k100: Math.round(+n['energy-kcal_100g'] || 0) || 0, ingr: p.ingredients_text_en || p.ingredients_text || '', pet: host.includes('pet') ? 1 : 0 }; };
async function msSearch() {
  const v = msText(); if (v.length < 3) return; MS.busy = `Looking for “${v}”…`; MS.msg = ''; paintMeal(); const get = async host => { const r = await withTimeout(fetch(`https://${host}/cgi/search.pl?search_terms=${encodeURIComponent(v)}&search_simple=1&action=process&json=1&page_size=8&fields=code,product_name,brands,nutriments,ingredients_text,ingredients_text_en`), 9000, 'x'), j = await r.json(); return (j.products || []).map(p => offItem(p, host)).filter(x => x.n); };
  const [a, b] = await Promise.all(['world.openpetfoodfacts.org', 'world.openfoodfacts.org'].map(h => get(h).catch(() => null))); if (!$('lgNote') || msText() !== v) { MS.busy = ''; paintMeal(); return; }
  const L = [], seen = new Set(); for (const x of [...(a || []).slice(0, 5), ...(b || []).slice(0, 5)]) { const k = x.n.toLowerCase(); if (!seen.has(k)) { seen.add(k); L.push(x); } } MS.busy = ''; MS.net = L.slice(0, 8); MS.msg = !a && !b ? 'I couldn’t reach the food list just now. Type it in, or scan the packet.' : L.length ? '' : 'Not in the open food lists yet. Scan the packet, or just keep what you typed.'; paintMeal();
}
// one photo: the barcode if there is one, otherwise whatever is printed on the packet
async function msScan(file) {
  const d = activeDog(), was = logEd; MS.net = null; MS.msg = ''; MS.busy = 'Reading the packet…'; paintMeal(); let f = null, code = null; try { code = await readBarcode(file).catch(() => null); if (code && !inClaude) { fsMode = 'dog'; const p = await lookupProduct(code); if (p) f = offItem(p, p.src.includes('Pet') ? 'pet' : ''); }
    if (!f || !f.n) { const cv = await fileToCanvas(file, 1600), blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .85)), { text } = await ask(`This is a photo of a food packet someone is about to log for their dog. Copy only what is printed; never guess. Reply with ONLY JSON: {"name":"brand and product, or null","dog_food":true,"kcal_per_100g":null,"ingredients":"as printed, or null"}. If only kJ is printed, divide by 4.184. If there is no packet or name in the picture, name is null.`, [blob], { tier: 'sonnet', maxTokens: 700 }), j = repairJson(text) || {}; if (j.name) f = { n: String(j.name).slice(0, 80), k100: +j.kcal_per_100g > 0 && +j.kcal_per_100g < 1000 ? Math.round(+j.kcal_per_100g) : 0, ingr: String(j.ingredients || ''), pet: j.dog_food === false ? 0 : 1 }; }
  } catch (e) { if (!f) MS.msg = (e && e.message) || ''; }
  MS.busy = ''; if (logEd !== was || !$('lgNote')) return; if (f && f.n) { msPick(f); if (!f.k100) { MS.msg = 'No calories on that one. Add them if you’re counting.'; paintMeal(); } } else { MS.msg = `${code ? 'I read the barcode, but it isn’t in the food list.' : 'I couldn’t read that.'} Try the front of the packet, flat and in good light, or type it in.`; paintMeal(); }
}
function setFood(d, f) { const c = careOf(d), p = c.food || {}, now = Date.now(); c.food = { ...p, name: f.n, kcal100: f.k100 || null, opened: now }; if (p.name && !sameT(p.name, f.n)) { c.food.switched = now; c.food.prev = p.name; } }
function mealSave(d, x) {
  const num = id => { const v = $(id) && $(id).value !== '' ? +$(id).value : null; return v > 0 ? v : null; }, f = msFood(), v = msText(); x.g = num('lgG'); x.what = $('lgWhat').value === 'Main meal' ? '' : $('lgWhat').value; x.kcal = num('lgKcal'); delete x.kauto;
  const nw = $('msNew') && $('msNew').checked && v && f; if (nw) setFood(d, f); x.note = !v || (f && f.usual) || nw ? '' : v; x.k100 = f && !f.usual && f.k100 ? f.k100 : 0; x.pet = f && f.pet ? 1 : 0; delete x.nw; if (!x.kcal && x.k100 && x.g && x.note) { x.kcal = Math.round(x.g * x.k100 / 100); x.kauto = 1; } for (const k of ['k100', 'pet', 'ate']) if (!x[k]) delete x[k];
  if (x.ate === 'none') { const L = careOf(d).log.filter(y => y.k === 'meal' && y.ate === 'none' && y.id !== x.id && x.t - y.t < 1.5 * DAY && x.t - y.t >= 0), P = pron(d); if (L.length) setTimeout(() => toast(`That’s ${NUML(L.length + 1)} meals left. Is ${P.subj} all right?`, () => { openIll(); IL.sel = ['Not eating']; renderIll(); }, 'Check'), 900); else MS.left = 1; } if (nw) setTimeout(() => toast(`${f.n} it is. The right amount changes with the food, so check the bag.`, () => $('cFood').click(), 'Set it'), 700);
}
document.addEventListener('input', e => { if (e.target.id === 'lgNote' && logEd && logEd.k === 'meal') { MS.net = null; MS.msg = ''; paintMeal(); } if (e.target.id === 'lgG' && logEd && logEd.k === 'meal') paintMeal(); });
document.addEventListener('change', e => { if (e.target.id === 'lgWhat') paintMeal(); if (e.target.id === 'msNew' && logEd) logEd.nw = e.target.checked; if (e.target.id === 'msIn') { const f = e.target.files[0]; e.target.value = ''; if (f) msScan(f); } });
document.addEventListener('keydown', e => { if (e.target.id === 'lgNote' && e.key === 'Enter' && logEd && logEd.k === 'meal') { e.preventDefault(); if (inClaude) e.target.blur(); else msSearch(); } });
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-ms],[data-msgo],[data-msbad],[data-ate]'); if (!t || !logEd) return; haptic(5); if (t.dataset.ate != null) { logEd.ate = t.dataset.ate; for (const b of $('lgAte').children) b.setAttribute('aria-pressed', String(b === t)); return; } if (t.dataset.ms) { if (MSF[t.dataset.ms]) msPick(MSF[t.dataset.ms]); return; } if ('msgo' in t.dataset) { msSearch(); return; } const V = mealVerdict(activeDog(), msFood()); if (V && V.bad) foodAlert(activeDog(), V.bad); });

/* ---------- New food: did anything change? ---------- */
function foodChangeHTML(d) {
  const c = careOf(d), f = c.food || {}, P = pron(d), now = Date.now(); if (!f.switched || !f.prev) return ''; const n = Math.floor((day0(now) - day0(f.switched)) / DAY); if (n > 60) return ''; if (n < 7) return `<div class="zcmp"><h2>New food, day ${n + 1}</h2><p>Log poos and any itching as they happen. After a week I’ll put them beside the days on ${esc(f.prev)}.</p></div>`;
  const span = Math.min(28, n), t1 = day0(f.switched), IT = 'Itching or scratching', cnt = (a, b) => ({ ru: c.log.filter(x => x.k === 'potty' && ['runny', 'watery'].includes(x.stool) && x.t >= a && x.t < b).length + Object.entries(c.day || {}).filter(([k]) => { const t = fromYmd(k); return t >= a && t < b; }).reduce((s, [, v]) => s + (v.ru || 0), 0), it: c.health.filter(x => x.type === IT && x.t >= a && x.t < b).length, si: c.health.filter(x => x.type === 'Vomiting' && x.t >= a && x.t < b).length, le: c.log.filter(x => x.k === 'meal' && x.ate && x.t >= a && x.t < b).length }), A = cnt(t1 - span * DAY, t1), B2 = cnt(t1, t1 + span * DAY), any = Object.values(A).concat(Object.values(B2)).some(Boolean);
  return `<div class="zcmp"><h2>Since the new food</h2><p>${NUMW[span] || span} days on ${esc(f.name)}, beside the ${NUML(span)} before on ${esc(f.prev)}.</p><table><thead><tr><th></th><th scope="col">Before</th><th scope="col">Since</th></tr></thead><tbody>${[['Runny poos', 'ru'], ['Itching notes', 'it'], ['Being sick', 'si'], ['Meals left', 'le']].map(([l, k]) => `<tr><th scope="row">${l}</th><td>${A[k]}</td><td>${B2[k]}</td></tr>`).join('')}</tbody></table><p class="zfine">${any ? 'Only what you’ve logged, and other things can change at the same time, so it’s a clue and not proof. Your vet can say how long to give a new food.' : 'Nothing logged either side. That only means nothing was written down.'}</p></div>`;
}

/* ---------- Her day: when she's up, when she's in bed, and where the walks go in between ---------- */
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; }, hOf = t => { const x = new Date(t); return x.getHours() + x.getMinutes() / 60; };
// set by her owner, or learned from when the first and last things of the day get logged, or a plain guess until then
function dayHours(d) {
  if (d.hours && d.hours.w != null) return { w: d.hours.w, b: d.hours.b, how: 'set' }; const by = {}; for (const x of careOf(d).log) if (Date.now() - x.t < 30 * DAY && x.t < day0(Date.now())) (by[day0(x.t)] = by[day0(x.t)] || []).push(hOf(x.t));
  const L = Object.values(by).filter(a => a.length >= 3 && Math.max(...a) - Math.min(...a) > 6); if (L.length < 7) return { w: 7.5, b: 22, how: 'guess' }; return { w: Math.max(5, Math.min(10, Math.round((med(L.map(a => Math.min(...a))) - .5) * 4) / 4)), b: Math.max(21, Math.min(24.5, Math.round((med(L.map(a => Math.max(...a))) + 2) * 4) / 4)), how: 'learned' };
}
const clockT = h => hh(day0(Date.now()) + (h % 24) * 3600000);
// one place in the day for each walk. A missed one stays missed: it never gets piled on to the end of the night.
function walkPlan(d) {
  const c = careOf(d), now = Date.now(), t0 = day0(now), H = dayHours(d), n = needsOf(d).walkGoal, len = H.b - H.w, last = H.b - 2.5, base = ({ 1: [.07], 2: [.05, .66], 3: [.05, .41, .71] })[n] || [.05, .33, .57, .8].slice(0, n), wh = typicalHours(c, 'walk', n).filter(h => h >= H.w - 1 && h <= last), HR = 3600000;
  let S = base.map(f => Math.min(last, H.w + f * len)); if (wh.length === n && wh.every((h, i) => !i || h - wh[i - 1] >= 3)) S = wh.map(h => h + .25); else S = S.map(s => { const h = wh.find(h => Math.abs(h + .25 - s) <= 2); return h == null ? s : h + .25; }); S = S.map(s => ({ t: t0 + Math.round(s * 4) / 4 * HR }));
  const done = c.log.filter(x => x.k === 'walk' && x.t >= t0).sort((a, b) => a.t - b.t), extra = []; for (const x of done) { const o = S.filter(s => !s.x).sort((a, b) => Math.abs(a.t - x.t) - Math.abs(b.t - x.t))[0]; if (o) o.x = x; else extra.push(x); }
  const wx = store.get('wx2', null), W = wx && wx.hours ? wx.hours : [], lastDone = done.length ? done[done.length - 1].t : 0;
  for (const s of S) { if (s.x) continue; if (s.t < now - 1.5 * HR) { s.late = 1; continue; }
    const others = S.filter(o => o !== s && !o.late).map(o => o.x ? o.x.t : o.t), ok = t => t >= now - 30 * 6e4 && t >= t0 + (H.w + .25) * HR && t <= t0 + (H.b - 2) * HR && others.every(o => Math.abs(o - t) >= 2.5 * HR); if (lastDone && s.t - lastDone < 2.5 * HR && ok(lastDone + 3 * HR)) s.t = lastDone + 3 * HR;
    const near = W.filter(h => Math.abs(h.t - s.t) <= 2 * HR && ok(h.t)).map(h => ({ t: h.t, r: rateHour(d, h) })), at = W.find(h => s.t >= h.t && s.t < h.t + HR); if (at && near.length) { const r0 = rateHour(d, at), top = Math.max(...near.map(x => x.r.s)); s.wx = r0; if (top > r0.s) { const b = near.filter(x => x.r.s === top).sort((p, q) => Math.abs(p.t - s.t) - Math.abs(q.t - s.t))[0]; s.t = b.t; s.wx = b.r; s.moved = r0; } } }
  return { S, extra, H };
}
function openHours(after) {
  const d = activeDog(), P = pron(d), H = dayHours(d), X = exTarget(d), n = needsOf(d).walkGoal, f = h => { const q = Math.round((h % 24) * 60); return `${String(q / 60 | 0).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}`; };
  $('adTitle').textContent = `${cap(P.pos)} day`; $('adBody').innerHTML = `<div class="zrow2"><label class="zf2"><span>Gets up</span><input type="time" id="hrW" value="${f(H.w)}"></label><label class="zf2"><span>Goes to bed</span><input type="time" id="hrB" value="${f(H.b)}"></label></div><p class="zlb">Walks a day</p><div class="zseg" id="hrN" role="group">${[1, 2, 3, 4].map(k => `<button type="button" aria-pressed="${k === n}" data-z="${zf('hrn' + k, b => { for (const x of $('hrN').children) x.setAttribute('aria-pressed', String(x === b)); })}">${k}</button>`).join('')}</div><label class="zlb" for="hrM">Minutes of walking a day</label><input type="number" id="hrM" class="znum" inputmode="numeric" min="5" max="300" value="${X.min}"><p class="mshint">${esc(X.why)} If your vet has said something else, put that.</p><button type="button" class="zbtn wide" data-z="${zf('hrsave', () => { const g = id => { const [h, m] = ($(id).value || '').split(':').map(Number); return h + (m || 0) / 60; }, w = g('hrW'); let b = g('hrB'); if (!(w >= 0) || !(b >= 0)) { toast('Set both times first.'); return; } if (b < w || b < 5) b += 24; if (b - w < 8 || b - w > 21) { toast('Those two look too close together. Check them again.'); return; } const m = Math.round(+$('hrM').value), k = +($('hrN').querySelector('[aria-pressed=true]') || {}).textContent || n; if (!(m >= 5 && m <= 300)) { toast('Minutes should be between 5 and 300.'); return; } if (Math.abs(w - H.w) > .01 || Math.abs(b - H.b) > .01 || H.how === 'set' || !d.hours) d.hours = { w, b }; if (k !== n || d.wgoal) d.wgoal = k; if (m !== X.min) d.exMin = m; Store.saveDog(d).catch(() => {}); closeSheets(); toast('Saved. Her day is planned around that.'.replace('Her', cap(P.pos))); refresh(); })}">Save</button>`; openSheetById('adSheet');
}
// tap a walk that's still to come: the best time for it, why, and what you can do about it
function openWalkSlot(s, part) {
  const d = activeDog(), P = pron(d), { H } = walkPlan(d), r = s && s.wx, soon = s && !s.late && s.t <= Date.now() + 45 * 60000, why = !s || s.late ? `Nothing’s logged for this one. If it happened, log it. If not, now is as good a time as any.` : [`${soon ? 'Now suits' : `About ${hh(s.t)} suits`} ${P.obj} best. That keeps the walks apart and well before bed${H.how === 'guess' ? ', going by a guess at ' + P.pos + ' day' : ''}.`, r ? `It’s ${r.t}° then${r.lab ? `, ${String(r.lab).toLowerCase()}` : ''}.` : '', s.moved ? `I moved it off a worse hour${s.moved.why && s.moved.why[0] ? `: ${String(s.moved.why[0]).replace(/^-?\d+°: /, '').toLowerCase()}` : ''}.` : ''].filter(Boolean).join(' ');
  $('adTitle').textContent = `${part || 'Next'} walk`; $('adBody').innerHTML = `<p class="zwhy">${esc(why)}</p><button type="button" class="zbtn wide" data-z="${zf('ws1', () => { closeSheets(); startWalk(); })}">Start a walk now</button><button type="button" class="zbtn alt wide" data-z="${zf('ws2', () => { closeSheets(); openLog(null, 'walk'); })}">Log one we’ve done</button><button type="button" class="zlnk" data-z="${zf('ws3', () => openHours())}">Change ${P.pos} day</button>`; openSheetById('adSheet');
}

/* ---------- The reading: the frame she's best seen in, kept clear of the words, with a pointer to each thing that was read ---------- */
function layTranslate() {
  const st = $('stage'); if (!st || $('viewNow').hidden) return; const im = $('stageImg'), W2 = st.clientWidth, H2 = st.clientHeight, txt = st.querySelector('.trtext'), th = txt.offsetTop || H2 * .6, cv = $('trCut'), d = activeDog(), svg = $('trLine'), busyNow = st.classList.contains('busy'), idle = st.classList.contains('idle'); let o = TR.o, l, t, pw, ph; st.style.setProperty('--th', `${th}px`); $('trMarks').innerHTML = '';
  if (TR.sil) { cv.hidden = !o; if (!o) return; const C = sceneNow(); $('trPic').style.backgroundImage = `url("scenes/${C.scene}.jpg")`; const P = olPlace(o, Math.min(W2, 520), 120, th + 10); P.l += (W2 - Math.min(W2, 520)) / 2; olPaint(cv, o, P, C.scene); cv.style.setProperty('--fade', '70%'); l = P.l; t = P.t; pw = o.w * P.s; ph = o.h * P.s; }
  else {
    const VW = Math.min(W2, 600), vo = (W2 - VW) / 2; st.classList.toggle('wide', vo > 40); cv.hidden = true; $('trPic').style.backgroundImage = ''; const iw = im.naturalWidth, ih = im.naturalHeight; if (!iw) return;
    let ob = o ? o.box.map((v, i) => v / (i % 2 ? o.h : o.w)) : null; const B = TR.box; if (ob && B) { const x = Math.max(0, Math.min(ob[2], B[2]) - Math.max(ob[0], B[0])), y = Math.max(0, Math.min(ob[3], B[3]) - Math.max(ob[1], B[1])), a = (ob[2] - ob[0]) * (ob[3] - ob[1]), b = (B[2] - B[0]) * (B[3] - B[1]); if (x * y / (a + b - x * y) < .25) { o = null; ob = null; } }
    const box = ob || B || [.2, .15, .8, .85], top = 72, win = Math.max(150, th - top - 18), bw = (box[2] - box[0]) * iw, bh = (box[3] - box[1]) * ih, cover = VW / iw, s = Math.max(cover, Math.min(win * .98 / bh, VW * .74 / bw, cover * 3)); pw = iw * s; ph = ih * s;
    const cx = (box[0] + box[2]) / 2 * pw, by = box[1] * ph, hB = bh * s; l = vo + Math.min(0, Math.max(VW - pw, VW / 2 - cx)); t = hB > win ? top + 6 - by : top + (win - hB) / 2 - by; if (t > 0) t = Math.min(t, Math.max(0, top + 6 - by)); if (t + ph < th - 30) t = Math.min(0, th - 30 - ph) > t && top + 6 - by <= Math.min(0, th - 30 - ph) ? Math.min(0, th - 30 - ph) : t;
    st.classList.toggle('over', t > 1 || t + ph < th + 90); $('trBack').style.backgroundImage = `url("${im.src.replace(/"/g, '%22')}")`; im.style.width = `${pw}px`; im.style.height = `${ph}px`; im.style.left = `${l}px`; im.style.top = `${t}px`;
  }
  $('trLine').style.setProperty('--lf', `${th}px`); if (o) { const s = pw / o.w, L = o.line.map(p => [p[0] * s + l, p[1] * s + t]); svg.innerHTML = (busyNow ? dimLine(L, .35, 1.200) : '') + litLine(L, { w: 2.400, glow: .6 }); svg.classList.toggle('draw', !busyNow && !!TR.anim && !calmMotion()); if (busyNow) trProgress(); } else svg.innerHTML = ''; TR.anim = 0;
  if (!busyNow && !idle && !TR.sil && TR.marks.length) layMarks(W2, th, l, t, pw, ph, svg);
}
const MKO = ['Ears', 'Eyes', 'Head', 'Mouth', 'Voice', 'Posture', 'Body', 'Coat', 'Legs', 'Paws', 'Tail'];
// labels go down the two sides, in the order they sit on her, never over each other or the words
function layMarks(W, th, l, t, pw, ph, svg) {
  const M = $('trMarks'), lo = 82, hi = th - 26, gap = 34, P = TR.marks.map((m, i) => ({ ...m, i, X: m.x * pw + l, Y: m.y * ph + t })).filter(m => m.X > 4 && m.X < W - 4 && m.Y > 40 && m.Y < th + 6).slice(0, 7), n = P.length; if (!n) return; let g = '';
  for (const m of P) { const b = m.el = document.createElement('button'); b.type = 'button'; b.className = 'trmk'; b.dataset.mk = m.i; b.innerHTML = m.part === 'Voice' ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" aria-hidden="true"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.500v3"/></svg>${esc(m.label)}` : esc(m.label); if (m.means) b.setAttribute('aria-label', `${m.label}. ${m.means}`); M.append(b); m.w = b.offsetWidth; }
  // every way of sharing them between the two sides; keep the one with short lines, no crossings and no spot covered
  const room = Math.max(1, Math.floor((hi - lo) / gap) + 1), most = Math.min(room, Math.ceil(n * .7)), by = [...P].sort((a, b) => a.Y - b.Y); let best = null;
  const lay = (L, side) => { let y0 = lo - gap, sum = 0; const out = []; for (let k = 0; k < L.length; k++) { const m = L[k], end = hi - (L.length - 1 - k) * gap, x0 = side ? W - 10 - m.w : 10, x1 = x0 + m.w; let bc = 1e9, bY = y0 + gap; for (let y = y0 + gap; y <= end + .5; y += 4) { let c = Math.abs(y - m.Y + 4) * .9 + Math.max(0, (side ? x0 - m.X : m.X - x1)) * .5; for (const q of P) if (q.X > x0 - 9 && q.X < x1 + 9 && Math.abs(q.Y - y) < 25) c += q === m ? 90 : 140; if (c < bc) { bc = c; bY = y; } } sum += bc; y0 = bY; out.push(bY); } return [sum, out]; };
  for (let s = 0; s < 1 << n; s++) { const L = by.filter((_, i) => !(s >> i & 1)), R = by.filter((_, i) => s >> i & 1); if (L.length > most && n > 1 || R.length > most && n > 1) continue; const a = lay(L, 0), b = lay(R, 1), c = a[0] + b[0]; if (!best || c < best.c) best = { c, S: [[L, a[1]], [R, b[1]]] }; }
  if (!best) { M.innerHTML = ''; return; }
  best.S.forEach(([L, Y], side) => L.forEach((m, i) => {
    const y = Y[i], x0 = side ? W - 10 - m.w : 10, x1 = x0 + m.w; m.el.style.cssText = `${side ? 'right' : 'left'}:10px;top:${y - 15}px`; const under = m.X > x0 - 4 && m.X < x1 + 4, ex = under ? Math.max(x0 + 14, Math.min(x1 - 14, m.X)) : side ? x0 : x1, ey = under ? (m.Y > y ? y + 15 : y - 15) : y, D = Math.hypot(m.X - ex, m.Y - ey);
    if (D > 10) { const k = (D - 7.5) / D; g += `<path d="M${ex.toFixed(1)} ${ey.toFixed(1)}L${(ex + (m.X - ex) * k).toFixed(1)} ${(ey + (m.Y - ey) * k).toFixed(1)}" stroke="#fff" stroke-opacity=".9" stroke-width="1.400" fill="none"/>`; } g += `<circle cx="${m.X.toFixed(1)}" cy="${m.Y.toFixed(1)}" r="7.500" fill="rgba(20,16,10,.25)" stroke="#fff" stroke-opacity=".9" stroke-width="1.400"/><circle cx="${m.X.toFixed(1)}" cy="${m.Y.toFixed(1)}" r="3.200" fill="#fff"/>`;
  }));
  svg.insertAdjacentHTML('beforeend', `<g class="trld">${g}</g>`);
}
// tap a pointer and it says what it was taken to mean
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-mk]'); if (!b) return; const m = TR.marks[+b.dataset.mk]; if (!m) return; haptic(5); const on = b.classList.contains('on'); for (const x of $('trMarks').children) if (x.classList.contains('on')) { x.classList.remove('on'); const q = TR.marks[+x.dataset.mk]; x.lastChild.textContent = q.label; } if (!on && m.means) { b.classList.add('on'); b.lastChild.textContent = m.means; } });
// while a clip is being read, look through its stills and show the one with the most of her in it
async function bestStill(th, first, o) {
  const tok = TR.tok, A = o => o ? (o.box[2] - o.box[0]) * (o.box[3] - o.box[1]) / (o.w * o.h) : 0; let top = A(o), cur = first;
  for (const src of th) { if (src === first) continue; if (!busy || tok !== TR.tok) return; let r = null; try { r = await olFromImage(src, 900); } catch {} if (!r) continue; TR.seen[src] = r; if (A(r.o) > top * 1.3 + .02) { top = A(r.o); cur = src; } }
  if (cur !== first && busy && tok === TR.tok) { const im = $('stageImg'); im.src = cur; trStage(cur); }
}

/* ---------- The two everyday jobs that have no set time: poos and the water bowl ---------- */
const STW = { hard: 'hard', ideal: 'normal', soft: 'soft', runny: 'runny', watery: 'watery' };
// minutes of walking a day. Published figures where there are any for the breed; a guide for the type otherwise.
const EXM = { yorkie: 30, chihuahua: 30, minidachs: 30, dachshund: 60, bulldog: 60, cockapoo: 60, cocker: 60, cavalier: 60, frenchie: 60, pug: 60, minischnauzer: 60, schnauzer: 60, greyhound: 60, border: 60, borderterrier: 60, staffy: 90, westie: 90, bordercollie: 120, springer: 120, golden: 120, gsd: 120, lab: 120, boxer: 120 };
function exTarget(d) {
  const n = needsOf(d), ids = d.breeds || [], m = n.months, one = ids.length === 1 ? (Breeds.byId[ids[0]] || {}).n : ''; if (d.exMin) return { min: d.exMin, how: 'set', why: `You set this to ${d.exMin} minutes.`, cap: n.brachy || n.stage === 'puppy' };
  if (n.stage === 'puppy') { const v = Math.max(10, Math.min(60, Math.round(m || 3) * 10)); return { min: v, how: 'puppy', cap: 1, why: `For a puppy: five minutes for each month of age, up to twice a day, is The Kennel Club’s rule of thumb.` }; }
  const each = ids.map(i => EXM[i] || (ENERGY_HIGH.includes(i) ? 90 : ENERGY_LOW.includes(i) && ['toy'].includes((Breeds.byId[i] || {}).size) ? 40 : 60)); let v = each.length ? Math.round(each.reduce((a, x) => a + x, 0) / each.length / 5) * 5 : 60; const old = n.stage === 'senior'; if (old) v = Math.round(v * .75 / 5) * 5;
  return { min: v, how: 'breed', cap: n.brachy, why: `${ids.includes('frenchie') && one ? 'Up to an hour a day is what The Kennel Club and PDSA say for French bulldogs.' : one && EXM[ids[0]] ? `${v >= 120 && !old ? 'Two hours or more' : v === 90 ? 'One to two hours' : v === 60 ? 'About an hour' : `About ${v} minutes`} a day is Petplan’s guide for the breed.` : `About ${v} minutes a day is a guide for dogs of ${pron(d).pos} type, not a rule.`}${old ? ` I’ve taken a quarter off for ${pron(d).pos} age.` : ''}` };
}
function exNow(d) {
  const L = careOf(d).log.filter(x => x.k === 'walk' && x.t >= day0(Date.now())), X = exTarget(d), min = L.reduce((a, x) => a + (x.dur || 0), 0), nd = L.filter(x => !x.dur).length, H = dayHours(d), late = hOf(Date.now()) > H.b - 2.5, df = min - X.min, tol = Math.max(5, X.min * .08);
  return { min, n: L.length, nd, X, late, df, over: df > tol, ok: Math.abs(df) <= tol, f: Math.min(1, min / X.min), s: !min && nd ? `${nd === 1 ? 'Not timed' : `${NUMW[nd]} walks, not timed`}` : df > tol ? `${df} min over ${X.min}` : Math.abs(df) <= tol ? `Right on ${X.min}` : late ? `${-df} min under ${X.min}` : min ? `${-df} to go of ${X.min}` : `Out of ${X.min} a day` };
}
const PLAYK = [['Fetch', 'ball'], ['Tug', 'tug'], ['Sniffing game', 'nose'], ['Chase', 'chase'], ['Tricks', 'trick'], ['With another dog', 'dog']];
function dailyHTML(d) {
  const c = careOf(d), t0 = day0(Date.now()), L = c.log.filter(x => x.t >= t0).sort((a, b) => a.t - b.t), P = L.filter(x => x.k === 'potty' && x.poo), p = P[P.length - 1], w = L.filter(x => x.k === 'water').pop(), E = exNow(d), pl = L.filter(x => x.k === 'play'), pm = pl.reduce((a, x) => a + (x.dur || 0), 0), pw = [...new Set(pl.map(x => x.what).filter(Boolean))];
  const ps = !p ? 'None logged today' : `${P.length > 1 ? `${NUMW[P.length] || P.length}, last ${hh(p.t)}` : `${hh(p.t)}${p.stool ? `, ${STW[p.stool] || p.stool}` : ''}`}`, tk = '<svg class="tk" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8"/><path d="M4.500 8.300l2.400 2.400 4.600-5"/></svg>';
  const b = (id, i, t, s, on, cls, fn, al, f) => `<button type="button" class="${on ? 'dn' : ''} ${cls || ''}" data-z="${zf(id, fn)}" aria-label="${esc(al)}"><i${f != null ? ` class="rg" style="--f:${Math.round(f * 100)}"` : ''}>${zi(i, 28)}${on && cls !== 'bad' && cls !== 'ov' ? tk : ''}</i><span><b>${t}</b>${esc(s)}</span></button>`;
  return `<div class="ztwo">${b('d2ex', 'walk', E.min ? `${E.min} min walked` : E.nd ? `${NUMW[E.nd]} walk${E.nd > 1 ? 's' : ''}` : 'Walking', E.s, E.ok || (E.over && !E.X.cap), E.over && E.X.cap ? 'ov' : '', openEx, `Walking today. ${E.min} minutes. ${E.s}`, E.f)}${b('d2pl', 'ball', 'Play', pl.length ? `${pm ? `${pm} min` : 'Done'}${pw.length ? `, ${lcf(pw[pw.length - 1])}` : ''}` : 'Not yet today', pl.length, '', openPlay, `Play. ${pl.length ? `${pm} minutes today` : 'Not yet today'}`)}${b('d2poo', 'poo', 'Poo', ps, !!p, P.some(badPoo) ? 'bad' : '', openPoo, `Log a poo. ${ps}`)}${b('d2wat', 'drop', 'Clean water', w ? `Washed ${hh(w.t)}` : 'Wash and refill', !!w, '', () => w ? openLog(uidOf(w)) : quickLog('water'), w ? `Clean water, done at ${hh(w.t)}. Change it` : 'Clean water. Mark the bowl washed and refilled')}</div>`;
}
// how today's walking compares, and the week behind it
function openEx() {
  const d = activeDog(), P = pron(d), E = exNow(d), M = dayMap(d), wk = [1, 2, 3, 4, 5, 6, 7].map(i => M[ymd(dAgo(i))]).filter(any), av = wk.length ? Math.round(wk.reduce((a, v) => a + (v.min || 0), 0) / wk.length) : null;
  const t = E.over ? (E.X.cap ? `That’s ${E.df} more than the usual advice for ${P.obj}. Let ${P.obj} rest, and watch for heavy panting or stiffness.` : `That’s ${E.df} more than ${P.subj} needs. ${cap(P.subj)} won’t have complained.`) : E.ok ? 'That’s today’s walking done.' : E.min || !E.nd ? `${-E.df} minutes ${E.late ? 'short today. One day won’t matter; it’s the week that counts.' : 'still to go. It doesn’t have to be all at once.'}` : 'Today’s walks weren’t timed. Tap one in “My day so far” to add the minutes.';
  $('adTitle').textContent = `${E.min} of ${E.X.min} minutes`; $('adBody').innerHTML = `<div class="zexb"><i style="width:${Math.round(E.f * 100)}%" class="${E.over && E.X.cap ? 'ov' : ''}"></i></div><p class="zwhy">${esc(t)}${av != null && wk.length > 2 ? ` Over the last week it’s been about ${av} a day.` : ''}</p><p class="mshint">${esc(E.X.why)}</p><button type="button" class="zbtn wide" data-z="${zf('ex1', () => { closeSheets(); startWalk(); })}">Start a walk now</button><button type="button" class="zbtn alt wide" data-z="${zf('ex2', () => { closeSheets(); openLog(null, 'walk'); })}">Log one we’ve done</button><button type="button" class="zlnk" data-z="${zf('ex3', () => openHours())}">Change ${P.pos} target</button>`; openSheetById('adSheet');
}
// play: what, then how long, and it's logged
const PL = { w: '' };
function openPlay() {
  const d = activeDog(), P = pron(d); PL.w = ''; const fav = playFav(d), hot = needsOf(d).brachy;
  $('adTitle').textContent = 'What did you play?'; $('adBody').innerHTML = `<div class="zchips" id="plW">${PLAYK.map(([n, k]) => `<button type="button" aria-pressed="false" data-z="${zf('pl' + k, b => { const on = b.getAttribute('aria-pressed') !== 'true'; for (const x of $('plW').children) x.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', String(on)); PL.w = on ? n : ''; })}">${n}</button>`).join('')}</div><p class="zlb">For how long?</p><div class="zseg">${[5, 10, 20, 30].map(m => `<button type="button" data-z="${zf('plm' + m, () => playSave(m))}">${m} min</button>`).join('')}</div><p class="mshint">${fav ? `${esc(fav)} is what ${P.subj} plays most. ` : ''}There’s no agreed number of minutes for play. Vets and trainers suggest some every day, even if it’s only a few.${hot ? ` Keep it short and stop if ${P.subj} pants hard.` : ''}</p><button type="button" class="zlnk" data-z="${zf('plx', () => { closeSheets(); openLog(null, 'play'); })}">It was earlier, or add a note</button>`; openSheetById('adSheet');
}
function playFav(d) { const n = {}; for (const x of careOf(d).log) if (x.k === 'play' && x.what) n[x.what] = (n[x.what] || 0) + 1; const t = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; return t && t[1] >= 3 ? t[0] : ''; }
function playSave(m) { const d = activeDog(), c = careOf(d), x = { id: uidGen(), t: Date.now(), k: 'play', dur: m }; if (PL.w) x.what = PL.w; c.log.push(x); c.totals.play = (c.totals.play || 0) + 1; saveCare(d); closeSheets(); refresh(); haptic(10); try { buddyReact('play'); } catch {} toast(lines(d).log.play || 'Logged.', () => removeLog(x.id), 'Undo'); afterLog(d, x); checkMilestones(d, 1500); }
// what a reading's care note really says: "no pain signs seen" is good news, not a flag
const NONOTE = /\b(no|not|nothing|none|without|isn.t|aren.t|doesn.t|didn.t)\b[^.;]*\b(pain|distress|discomfort|signs?|concern|worr|problem|wrong|illness|symptom)/i, HURT = /\b(pain|sore|ache|hunch|rigid|stiff|limp|lame|guard|reluctan|yelp|whimper|groan|struggl|laboured|labored|wheez|collaps|overheat|heatstroke|swollen|swelling|vomit|retch|bloat|discomfort|distress|squint|trembl|shaking|bleed|blood|injur|wound|panting heavily|heavy pant|ill|unwell|vet)/i;
const cleanNote = s => { s = String(s || '').trim(); if (/^(none|n\/?a|nil|nothing)\.?$/i.test(s)) return ''; return s.split(/(?<=[.!?;])\s+/).map(x => { const P = x.split(/,?\s+\b(?:but|though|however|although|except)\b\s*:?,?\s*/i), K = P.filter(q => q && !NONOTE.test(q)); return K.length === P.length ? x : K.join(', but ').trim(); }).filter(Boolean).join(' ').trim().replace(/^[a-z]/, m => m.toUpperCase()); };
const painNote = r => HURT.test(cleanNote(r.care_note));
const badPoo = x => x.blood || x.black || ['runny', 'watery'].includes(x.stool);
// one tap on how it looked and it's logged
function openPoo() {
  const d = activeDog(), P = pron(d); if (!d) return; const L = careOf(d).log.filter(x => x.k === 'potty' && x.t >= day0(Date.now())).sort((a, b) => b.t - a.t);
  $('adTitle').textContent = 'How did it look?';
  $('adBody').innerHTML = `<div class="zpoo">${[['ideal', 'Normal', 'Firm, holds together'], ['soft', 'Soft', 'Mushy, still has a shape'], ['runny', 'Runny', 'No real shape'], ['watery', 'Watery', 'Mostly liquid'], ['hard', 'Hard', 'Dry pellets']].map(([k, t, s]) => `<button type="button" data-z="${zf('po' + k, () => pooSave({ stool: k }))}"><b>${t}</b>${s}</button>`).join('')}<button type="button" data-z="${zf('ponone', () => pooSave({}))}"><b>Didn’t look</b>Just count it</button></div>${zrows('pox', [['Blood in it, or black like tar', 'Log it with the details', () => { closeSheets(); openLog(null, 'potty'); logEd.poo = true; $('lgPP').querySelector('[data-pp=poo]').setAttribute('aria-pressed', 'true'); $('lgStoolBox').hidden = false; }], ['It was earlier, or only a pee', 'Set the time and what it was', () => { closeSheets(); openLog(null, 'potty'); }]].concat(L.length ? [[`Change ${L.length > 1 ? 'the last one' : 'today’s'}`, `Logged at ${hh(L[0].t)}`, () => { closeSheets(); openLog(uidOf(L[0])); }]] : []))}`;
  openSheetById('adSheet');
}
function pooSave(o) {
  const d = activeDog(), c = careOf(d), x = { id: uidGen(), t: Date.now(), k: 'potty', poo: true, ...o }, bad = badPoo(x), n = c.log.filter(y => y.k === 'potty' && Date.now() - y.t < 2 * DAY && badPoo(y)).length + (bad ? 1 : 0);
  c.log.push(x); c.totals.potty = (c.totals.potty || 0) + 1; saveCare(d); closeSheets(); refresh(); haptic(10);
  if (bad) toast(n > 1 ? `That’s ${n === 2 ? 'two' : n} loose ones in two days. Worth a call to your vet.` : 'Logged. If there’s another in the next day or two, it’s worth a call to your vet.', () => openIllPage(), 'What to do');
  else { toast(lines(d).log.potty || 'Logged.', () => removeLog(x.id), 'Undo'); afterLog(d, x); } checkMilestones(d, 1500);
}


startUI();
}
