// happy.js — جرعة اليوم (three slots), برطمان السعادة (favourites), امتنان
// Fixed, hand-written pool. No generation, no templates. Lines render exactly as stored.
import { state, db, U } from './state.js';
import { t, getLang } from './i18n.js';

export const SLOTS = [
  { id: 'morning', ar: 'صبح', en: 'Morning' },
  { id: 'midday', ar: 'نص اليوم', en: 'Midday' },
  { id: 'end', ar: 'آخر اليوم', en: 'End of day' },
];

// his own saved كتكوتي lines — general, so they rotate through all three slots
export const KATKOTY = [
  {
    "text": "لديك حوالي سبعة أيام لتتخلص من ذلك الشيء الذي لا يستحق أن ينتقل معك إلى عامك الجديد؛ ربما شخص، عادة، أو فكرة."
  },
  {
    "text": "يُضئ الله لك بالظن الجميل نجومًا قد انطفأت بصدرك."
  },
  {
    "text": "بسم الله نبدأ يومًا جديدًا، آملين ألا تتعثّر خطانا، ألا نضِلّ أو نُضَلّ، ألا نزِلّ أو نُزَلّ. اللهم استخدمنا ولا تستبدلنا، وانفعنا وانفع بنا."
  },
  {
    "text": "ليس لك من الأمر شيء. إن صبرتم أُجرتم، وأمر الله نافذ. واعلم أن ما أصابك لم يكن ليخطئك، وما أخطأك لم يكن ليصيبك."
  },
  {
    "text": "وتقسو الحياة ليريك الله أن لا أحد يستقبلك بجميع مشاعرك ومزاجك وظروفك إلا الله. يسمعك، ويعلم حالك، ويدري ما سيسعدك، وبيده كل شيء."
  },
  {
    "text": "ربنا مش هيضيّع صبرك، هانت والجاي أيام جبرك."
  },
  {
    "text": "كلما ظننت بالله أنه سيُرضيك، سيُعطيك أضعاف ظنك."
  },
  {
    "text": "هتؤجر إن شاء الله على كل مرة كنت مش قادر تعافر وتحاول تاني، وهتؤجر على ضغطك على نفسك عشان تعدي الفترة اللي مش بتعدي."
  },
  {
    "text": "أصبَحنا نسألك معيّتك وحِفظك، فلا يضرّنا من أمر الدنيا شيء."
  },
  {
    "text": "لرُبما يعوضك الله بشيء أحب إليك مما فقدت."
  },
  {
    "text": "غدًا سيتحول التعب إلى بساتين من الأحلام الملموسة، وسنجلس في آخر الطريق فرحين بما آتانا الله من فضله."
  },
  {
    "text": "عساها تأتي كما تمنيت، وتُقدّر كما دعوت."
  },
  {
    "text": "من راعته عين الله لن تضره أعين الناس."
  },
  {
    "text": "الدنيا تأتي راغمة للمتخلي. فلا تُعلّق قلبك بها، وتذكّر أن من ترك شيئًا لله أعطاه الله فوق ما يتمناه."
  },
  {
    "text": "لو علِمت استماع الله لك حال دعائك، لاستحيت أن تظن أنها لن تُقبل. فاستغثه يُغثك، وألحّ عليه، فإنه يحب المُلحّين."
  },
  {
    "text": "لا تحزن إنّ الله معنا. ثقتك في أن الله معك كفيلة أن تُزيل أعمق نقطة من الحزن في قلبك."
  },
  {
    "text": "ثم ماذا؟ ثم يعوضك الله، ويغسل قلبك بفرحة تمحي كل خيبة وألم."
  },
  {
    "text": "اجعل يومك عامرًا بذكر الله، ولا تنسَ تحصين نفسك بأذكار الصباح: اللهم إني أسألك خير هذا اليوم، فتحه ونصره ونوره وبركته وهداه."
  },
  {
    "text": "كأنما الفجرُ مبعوثٌ يُنبئنا أن الشدائد يأتي بعدها الفرج."
  },
  {
    "text": "اللهم صيّبًا نافعًا ورزقًا واسعًا طيبًا مباركًا فيه، وافتح لي أبواب رحمتك وارزقني من حيث لا أحتسب."
  },
  {
    "text": "قد كان ربّك في سنوات عمرك كلها أرحم بك من كل ما تحدّثك به نفسك من مخاوف. فإذا كان هذا عهدك به في ما مضى، فليكن هذا ظنّك به في ما هو آت."
  }
];

export const AR = {
  morning: [
  {
    "text": "النهاردة مش محتاج تكون أحسن من حد، محتاج تكون أحسن من إمبارح بحاجة صغيرة."
  },
  {
    "text": "قبل ما الدنيا تطلب منك حاجة، اطلب من ربك التوفيق، والباقي هيمشي."
  },
  {
    "text": "ابدأ باللي قدامك، مش باللي في دماغك. الشغل هو اللي بيوضّح الطريق."
  },
  {
    "text": "الصبح فرصة تبدأ من غير ما تشيل أخطاء إمبارح معاك."
  },
  {
    "text": "متستناش يوم يكون فيه مزاج. اعمل ولو من غير مزاج، والمزاج بييجي وهو شايفك بتعمل."
  },
  {
    "text": "اللي هتعمله النهاردة في نص ساعة، أحسن من اللي ناوي تعمله بكرة في ساعة."
  },
  {
    "text": "يومك مش محتاج يكون مثالي، محتاج يكون مشغول بحاجة صح."
  },
  {
    "text": "ربنا بيبارك في القليل اللي معاك، فمتقللش من اللي في إيدك."
  }
],
  midday: [
  {
    "text": "انت في النص، والنص أصعب مكان. كمّل."
  },
  {
    "text": "التعب مش دليل إنك غلط، التعب دليل إنك بتعمل حاجة."
  },
  {
    "text": "اللي بيسيب في النص بيخسر التعب كله وما بياخدش النتيجة."
  },
  {
    "text": "مش كل يوم شغل بيبان، لكن كل يوم شغل بيتحسب."
  },
  {
    "text": "لو حسيت إنك بطيء، افتكر إن الثابت أقوى من السريع."
  },
  {
    "text": "الإصرار مش إنك متتعبش، الإصرار إنك تفضل بعد التعب."
  },
  {
    "text": "مفيش حاجة كويسة بتيجي بسهولة. دي مش تعزية، دي الفرق بين اللي بيكمل واللي بيقف."
  },
  {
    "text": "ساعة تركيز واحدة بتساوي يوم كامل مشتت."
  }
],
  end: [
  {
    "text": "اليوم خلص، وخلّي اللي فيه فيه. انت محتاج تنام، مش تحاسب نفسك."
  },
  {
    "text": "اللي عملته النهاردة كفاية، واللي مقدرتش تعمله هتعمله بكرة."
  },
  {
    "text": "الحمد لله على يوم عدّى، وعلى نعمة إنك لسه بتقدر تحاول."
  },
  {
    "text": "سيب اللي في دماغك على الورق، ونام."
  },
  {
    "text": "مفيش حد بيكسب كل يوم، المهم إنك لسه في اللعبة."
  },
  {
    "text": "دور على حاجة واحدة حلوة حصلت النهاردة. هتلاقيها."
  },
  {
    "text": "ربنا ما بينساش تعبك، حتى لو محدش شافه."
  },
  {
    "text": "ارتاح بجد. الراحة جزء من الشغل، مش ضده."
  }
],
};

export const EN = [
  {
    "text": "It is not that we have a short time to live, but that we waste a lot of it.",
    "author": "Seneca",
    "work": "On the Shortness of Life"
  },
  {
    "text": "He who has a why to live can bear almost any how.",
    "author": "Friedrich Nietzsche",
    "work": "Twilight of the Idols"
  },
  {
    "text": "When we are no longer able to change a situation, we are challenged to change ourselves.",
    "author": "Viktor Frankl",
    "work": "Man's Search for Meaning"
  },
  {
    "text": "You do not rise to the level of your goals. You fall to the level of your systems.",
    "author": "James Clear",
    "work": "Atomic Habits"
  },
  {
    "text": "First say to yourself what you would be; then do what you have to do.",
    "author": "Epictetus",
    "work": "Discourses"
  },
  {
    "text": "Waste no more time arguing about what a good man should be. Be one.",
    "author": "Marcus Aurelius",
    "work": "Meditations"
  },
  {
    "text": "Difficulties strengthen the mind, as labour does the body.",
    "author": "Seneca",
    "work": "Letters"
  }
];

const lang = () => (state.doseLang === 'en' ? 'en' : 'ar');
const dayNumber = () => Math.floor(U.parseISO(U.todayISO()).getTime() / 86400000);
const slotIndex = (id) => Math.max(0, SLOTS.findIndex((s) => s.id === id));

export function poolFor(slotId) {
  if (lang() === 'en') return EN;
  return AR[slotId].concat(KATKOTY);
}

export function doseOfDay(slotId) {
  const pool = poolFor(slotId);
  const step = lang() === 'en' ? 3 : 11;
  return pool[(dayNumber() + slotIndex(slotId) * step) % pool.length];
}

const isFav = (d) => state.jar.some((j) => j.text === d.text);
const nowSlot = () => {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 18 ? 'midday' : 'end';
};

export function doseHTML() {
  const today = U.todayISO();
  const g = state.gratitude.find((x) => x.id === today);
  const cur = nowSlot();
  return `<div class="dose">
    <div class="dose-top">
      <span class="dose-label">جرعة اليوم</span>
      <button class="dose-lang" data-act="doseLang">${lang() === 'en' ? 'EN' : 'ع'}</button>
    </div>
    ${SLOTS.map((s) => {
      const d = doseOfDay(s.id);
      const fav = isFav(d);
      return `<div class="dose-slot ${cur === s.id ? 'now' : ''}">
        <div class="dose-slot-head">
          <span class="dose-slot-name">${s.ar}</span>
          <span class="dose-slot-actions">
            <button class="dose-btn ${fav ? 'on' : ''}" data-act="doseFav" data-slot="${s.id}">${fav ? '★' : '☆'}</button>
            <button class="dose-btn" data-act="doseShare" data-slot="${s.id}">↗</button>
          </span>
        </div>
        <div class="dose-line ${lang() === 'en' ? 'en' : ''}">${U.esc(d.text)}</div>
        ${d.author ? `<div class="dose-by">— ${U.esc(d.author)}${d.work ? ', ' + U.esc(d.work) : ''}</div>` : ''}
      </div>`;
    }).join('')}
    <div class="dose-grat">
      <input class="dose-input" id="gratInput" placeholder="حاجة حمدت عليها النهاردة…" value="${U.esc(g ? g.text : '')}">
      <button class="dose-btn" data-act="gratSave">✓</button>
    </div>
    <button class="dose-jar" data-act="nav" data-tab="jar">برطمان السعادة (${state.jar.length})</button>
  </div>`;
}

export function jarHTML() {
  const list = state.jar.slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  const grats = state.gratitude.slice().sort((a, b) => String(b.id).localeCompare(String(a.id))).slice(0, 14);
  const slotName = (id) => (SLOTS.find((s) => s.id === id) || {}).ar || '';
  return `<div class="row between" style="margin-bottom:10px">
      <button class="btn sm ghost" data-act="nav" data-tab="today">رجوع</button>
      <span class="pill tiny">${list.length} رسالة</span>
    </div>
    <div class="section">
      <div class="section-head"><span class="section-title">برطمان السعادة</span></div>
      ${list.length ? list.map((j) => `<div class="card tight jar-item">
        ${j.slot ? `<div class="dose-slot-name" style="margin-bottom:4px">${slotName(j.slot)}</div>` : ''}
        <div class="dose-line ${j.lang === 'en' ? 'en' : ''}">${U.esc(j.text)}</div>
        ${j.author ? `<div class="dose-by">— ${U.esc(j.author)}${j.work ? ', ' + U.esc(j.work) : ''}</div>` : ''}
        <div class="dose-actions">
          <button class="dose-btn" data-act="jarShare" data-id="${j.id}">↗</button>
          <button class="dose-btn" data-act="jarRemove" data-id="${j.id}">✕</button>
        </div>
      </div>`).join('') : `<div class="empty">البرطمان فاضي. اضغط النجمة على أي جرعة وارجعله وقت ما تحتاجه.</div>`}
    </div>
    <div class="section">
      <div class="section-head"><span class="section-title">امتنان</span></div>
      ${grats.length ? grats.map((x) => `<div class="rev-row"><span>${U.esc(x.text)}</span><b class="tiny dim">${x.id}</b></div>`).join('') : `<div class="small dim">لسه مفيش حاجة</div>`}
    </div>`;
}
