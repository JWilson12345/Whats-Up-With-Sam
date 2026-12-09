// Everything in Scenario 3, "Just One More". Edit the words here.

// ---------------------------------------------------------------- THE FEED
// type: compare (makes Sam feel worse), funny, news, ad. thought = what Sam thinks after.
export const FEED = [
  { type: 'funny', user: '@catvids', emoji: '🐱🥒', bg: ['#f2b134', '#ef6f5e'], text: 'Cat vs cucumber (part 47)', likes: '1.2M' },
  { type: 'compare', user: '@sarah.studies', emoji: '🎓', bg: ['#2a9d8f', '#3d5a8a'], text: 'Got my results!! FIRST CLASS 🥹', likes: '4,302', thought: "She's in my year. I haven't even started revising." },
  { type: 'funny', user: '@memes', emoji: '😴', bg: ['#7b5ea7', '#3d5a8a'], text: 'Me pretending to listen in my 9am', likes: '890K', thought: "Ha. That's literally me tomorrow." },
  { type: 'compare', user: '@kyle_lifts', emoji: '💪', bg: ['#e76f51', '#7a2e2e'], text: '6am gym. who\'s with me? #grindset', likes: '212', thought: 'How is he awake at 6am? How am I awake at 1am?' },
  { type: 'compare', user: '@priya', emoji: '📸', bg: ['#f4a3b4', '#7b5ea7'], text: 'photo dump from the party!! (20 photos)', likes: '187', thought: "I'm not in any of them. Wait, Dan's in all of them." },
  { type: 'news', user: '@worldnews', emoji: '🧵', bg: ['#2a2430', '#474e58'], text: 'Everything is terrible: a thread (1/38)', likes: '56K', thought: 'Great. Now I\'m worried about that too.' },
  { type: 'funny', user: '@dogsofinsta', emoji: '🐶❄️', bg: ['#9ad0ec', '#3d5a8a'], text: "He's never seen snow before", likes: '3.4M' },
  { type: 'compare', user: '@travelwithtom', emoji: '🌴', bg: ['#2a9d8f', '#f2b134'], text: 'Bali, day 12. living my best life', likes: '9,876', thought: 'My best life is this bedroom. At 2am.' },
  { type: 'ad', user: 'Sponsored', emoji: '💊', bg: ['#5fae58', '#2a9d8f'], text: 'Struggling to sleep? Try our £89 sleep gummies!', likes: '', thought: "...I don't think gummies are the problem." },
  { type: 'compare', user: '@dan', emoji: '🎉', bg: ['#f2b134', '#2a9d8f'], text: 'GOT THE INTERNSHIP!!!', likes: '342', thought: 'When did Dan get an internship?! Everyone\'s doing better than me.' },
  { type: 'compare', user: '@that.girl', emoji: '☀️', bg: ['#ffd59a', '#ef6f5e'], text: 'My 5am morning routine (2L water, journal, run)', likes: '220K', thought: "If I fall asleep now I get five hours. Four. Three?" },
  { type: 'funny', user: '@fails', emoji: '🛹', bg: ['#ef6f5e', '#2a2430'], text: 'Skateboard fails compilation #12', likes: '2.1M' },
  { type: 'news', user: '@uni_confessions', emoji: '🤫', bg: ['#3d5a8a', '#2a2430'], text: 'is anyone else totally behind on everything??', likes: '1,104', thought: "Yes. Me. Right now. Instead of sleeping." },
  { type: 'compare', user: '@ex.bestfriend', emoji: '🥂', bg: ['#7b5ea7', '#f4a3b4'], text: 'new friends > old friends', likes: '98', thought: "Is that about me? It's probably about me." },
];
// When Sam tries to put the phone down (first night), sometimes this happens instead.
export const ONE_MORE = ['Okay. Last one.', 'Just one more...', 'Wait, this one looks good.', "I'll stop after this. Definitely."];

// ---------------------------------------------------------------- URGES + RACING THOUGHTS
export const URGES = ['What if someone messaged?', 'Just a quick check.', "I'll sleep better if I just look.", 'What am I missing?', 'One video. Then sleep.'];
export const RACING_NIGHT = [
  'What if I mess up the presentation tomorrow?', 'Did I reply to Kyle?', 'That embarrassing thing I said in Year 9...',
  'Is my heart beating weirdly?', 'I need to sleep NOW. Why can\'t I sleep?!', 'If I fall asleep right now, I get... five hours.',
  "Everyone else is asleep. Probably.", 'Did I lock the front door?',
];
export const RACING_FIX = ["It's on the list. Tomorrow's problem.", 'The presentation will be fine. I practised.', 'Mmm. Comfy.', 'Breathe in... and out...'];
export const RACING_FIX_NOLIST = ['What if I forget the presentation?', 'Did I reply to Kyle?', 'What was I meant to do tomorrow?'];

// ---------------------------------------------------------------- THE MORNING
export const MORNING = {
  alarm: 'NO. No no no. Five more minutes...',
  slow: 'Why does everything feel like walking through custard?',
  annoyed: 'Why is everything so ANNOYING today?',
  presentation: "I can't remember a single word of my presentation.",
  sad: "Everyone else has their life together. I can't even find my keys.",
  slump: 'Just... five... minutes...',
  goodWake: 'Huh. I actually feel okay.',
  goodKeys: "Keys, phone, slides. Sorted. I've even got time for toast.",
};
export const MUM_MORNING = "MORNING, LOVE! I'VE MADE TOAST!";
export const MUM_GRUMPY = [
  { say: '"I\'M NOT HUNGRY."', reply: 'SOMEONE GOT OUT OF THE WRONG SIDE OF BED.' },
  { say: '"Ugh. Whatever."', reply: 'CHARMING!' },
  { say: '"Can you STOP shouting?!"', reply: "I'M NOT SHOUTING! ...OKAY, I'M A BIT SHOUTING." },
];
export const MUM_NICE = { say: '"Morning Mum! Yes please!"', reply: "WELL, AREN'T YOU CHEERY! IT'S ON THE TABLE." };

// ---------------------------------------------------------------- WIND-DOWN
export const TODO = ['1. Practise presentation at 8:30', '2. Print slides in the library', '3. Reply to Kyle (tomorrow!)', '4. Breathe. It\'ll be fine.'];
export const BOOK = { title: 'The Very Long Book About Rocks', night: "Can't focus. The phone's RIGHT there.", fix: "The words are going blurry... in a good, sleepy way." };
export const PODCAST = { night: 'Boring. I\'ll just check my phone while it plays...', fix: 'A calm voice talking about lighthouses. Perfect.' };
export const BEDTIME_MODE = "Bedtime mode on. No notifications till 7am.";

// ---------------------------------------------------------------- EASTER EGGS (scenario 3)
export const EGGS3 = {
  window: ['The fox is out there. Is it ALSO doomscrolling?', 'Even the fox has gone to bed.'],
  duck: ["The duck's asleep. Lucky duck.", 'Quack... zzz.'],
  plant: ['The plant is photosynthesising. Or sleeping. Hard to tell.', 'Goodnight, plant.'],
};
