// Everything in Scenario 4, "Payday". Edit the words here.
// (Money amounts are in pounds. If you change them, check BUDGET at the bottom still adds up.)

export const START_BALANCE = 11.40;
export const PAYDAY = 186.40;          // Sunday's wages from the supermarket

// ---------------------------------------------------------------- THE LETTERS
// Night run: Sam only ever sees the scary bit at the top. Fix-it run: Sam reads the whole thing.
// amount = what it costs (0 = good news / nothing to pay), react = what Sam thinks once it's open.
export const LETTERS = [
  { from: 'City Buses', title: 'Your bus pass runs out tomorrow', amount: 22, due: 'Renew by Friday', react: "£22. Okay. I can work round £22.", scary: 'RENEW NOW' },
  { from: 'PayLater', title: 'Payment 2 of 3: Trainers', amount: 24.99, due: 'Due Friday', react: "Those trainers I bought when I was sad. Still paying for them.", scary: 'PAYMENT DUE' },
  { from: 'Phone Co.', title: 'Your monthly bill', amount: 15, due: 'Taken on the 1st', react: "Just the phone bill. Same as every month.", scary: 'BILL' },
  { from: 'Uni Library', title: 'Overdue book fine', amount: 1.5, due: 'Pay at the desk', react: "£1.50. I've been scared of ONE POUND FIFTY.", scary: 'FINAL REMINDER' },
  { from: 'Student Finance', title: 'Your next loan payment arrives in January', amount: 0, due: 'Good news!', react: "Wait... that's GOOD news. I'd have known that weeks ago.", scary: 'IMPORTANT' },
  { from: 'Premium Duck Facts', title: 'Thanks for subscribing!', amount: 4.99, due: 'Every month', react: "I'm paying £4.99 a month for DUCK FACTS?!", scary: 'ACCOUNT NOTICE' },
  { from: 'FitLife Gym', title: 'Monthly membership', amount: 19.99, due: 'Every month', react: "£19.99 a month. I've been twice.", scary: 'OPEN NOW' },
];
export const NIGHT_LETTER = ["FINAL REMIN— nope. Nope nope nope.", "I can't look at this right now.", "Later. I'll open it later.", "Why are there SO MANY?", "If I don't open it, it isn't real."];

// ---------------------------------------------------------------- THE PHONE
export const BANK_LOW = [['Bank', '⚠️ Your balance is low']];
export const BANK_AVOID = ["Actually... I'll check it after tea.", "Not yet. I'm not ready.", "Nope. Ignorance is bliss."];
export const BANK_SHOCK = "£11.40. ELEVEN POUNDS FORTY.";
export const BANK_CALM = "£11.40. Not great. But now I actually know.";

export const DAN_ASK = [['Dan', "SATURDAY!! 🎂 meal at Bella's, £35 a head. send me ur deposit tonight pls x"]];
export const DAN_NIGHT = ['"Defo! Sending now 💸"', '"Wouldn\'t miss it!!"', '"Yeah course!! 🎉"'];
export const DAN_NIGHT_REPLY = [['Dan', 'yesss 🥳 £35 to me when u can x']];
export const DAN_HONEST = '"Money\'s tight till payday 😬 can I skip the meal and come for drinks after?"';
export const DAN_HONEST_REPLY = [['Dan', "course!! honestly same, I'm skint lol. see u at 9 🍻"]];
export const DAN_DODGE = '"Yeah course!! 🎉"';

export const BOSS_ASK = [['Bev (work)', 'Hi Sam, any chance u can do 9-5 tomorrow? Really short staffed 🙏']];
export const BOSS_NIGHT = ['"Yes, no problem!"', '"Sure!"', '"Of course! 😊"'];
export const BOSS_NIGHT_REPLY = [['Bev (work)', 'Legend!! See u at 9 👍']];
export const BOSS_NIGHT_THOUGHT = "...9 tomorrow. That's my seminar. I've already missed two.";
export const BOSS_HONEST = '"Sorry Bev, I\'ve got a seminar. I could do Saturday morning?"';
export const BOSS_HONEST_REPLY = [['Bev (work)', 'No worries! Sat 8-12 then. Cheers Sam 👍']];

export const FOOD_PING = [['Grubby 🍕', "Hungry, Sam? You deserve a treat! 20% off tonight"]];
export const PIZZA_DECLINED = ["Payment declined. Even the pizza doesn't believe in me.", "Declined. Again. In front of the pizza app."];
export const PAYLATER_PING = [['PayLater', '⚠️ £24.99 due tomorrow. Late fee: £6']];
export const BUS_FAIL = [['City Buses', '❌ Bus pass renewal failed: not enough money']];
export const SALE_PING = [['ShopNow', '⚡ FLASH SALE: 70% OFF HOODIES. ENDS IN 10 MINS']];

// ---------------------------------------------------------------- MUM (rent)
export const MUM_RENT = "SAM, LOVE? RENT'S DUE TOMORROW. FIFTY POUNDS. NO RUSH! ...WELL. TOMORROW.";
export const MUM_POST = 'POST FOR YOU, LOVE!';
export const MUM_POST2 = 'MORE POST! YOU ARE POPULAR!';
export const MUM_NIGHT = [
  { say: '"Yep! Tomorrow!"', reply: 'LOVELY. THANKS, LOVE.' },
  { say: '"I\'ll sort it, don\'t worry."', reply: "OKAY! I'M NOT WORRYING! ...ARE YOU?" },
  { say: '"Can we talk about it later?"', reply: 'ALRIGHT, LOVE. LATER.' },
];
export const MUM_HONEST = { say: '"Mum... I\'m short till Sunday. Can I give it to you on payday?"', reply: "OF COURSE YOU CAN, LOVE. THANK YOU FOR TELLING ME. AND SAM? NEVER BE SCARED TO ASK ME." };
export const MUM_PAID = 'THANK YOU, LOVE! AND THERE WAS ME THINKING YOU\'D FORGOTTEN!';

// ---------------------------------------------------------------- SAM'S HEAD
export const NIGHT_THOUGHTS = {
  start: "Payday's Sunday. Three days. I'll be fine. Probably.",
  notLooking: "I'm not looking. If I don't look, it isn't real.",
  doom1: '£11.40 divided by three days is... £3.80 a day. For everything.',
  doom2: 'Rent £50. Meal £35. Bus £22. PayLater £24.99. I can\'t do this maths.',
  everyone: "Everyone else seems fine with money. What's wrong with me?",
  danDeclined: "Declined. I said yes to Dan before I even checked.",
  danNoCheck: "...I didn't even check if I HAD £35.",
  bus: "How am I getting to uni now?",
  sale: '70% off! I deserve something nice after today...',
  saleBought: "£0 today! ...and then three more payments. Oh no.",
  ending: "It's too much. It's all too much.",
};
export const FIX_THOUGHTS = {
  start: "Same evening. Okay. Let's actually look at it this time.",
  needLetters: "Let's open the letters first, so I know what I'm dealing with.",
  needBank: "I need the real number first. Bank app.",
  saleNo: "No. That's how the PayLater thing happened.",
  done: "It's all written down. It's all sorted, or at least planned. I can breathe.",
};

// ---------------------------------------------------------------- THE BUDGET (fix-it run, on the laptop)
export const BUDGET = {
  meal: { title: "Dan's birthday meal: £35", opts: ['Skip the meal, go for drinks after (about £10)', 'Pay for the meal anyway (£35)'] },
  duck: { title: 'Premium Duck Facts: £4.99 a month', opts: ['Cancel it', 'Keep it (the duck facts are very good)'] },
  gym: { title: 'FitLife Gym: £19.99 a month (been twice)', opts: ['Freeze it till next term', 'Keep it, I WILL go'] },
  advice: { title: "Your uni has a Student Money Advice team. They help with budgets and hardship funds.", opts: ['Email them for a chat', 'Not right now'] },
  adviceReply: [['Student Money Advice', "Hi Sam! Thanks for getting in touch, lots of students do. Come and see us Friday at 11 😊"]],
};

// ---------------------------------------------------------------- EASTER EGGS
export const EGGS4 = {
  beanbag: ['£1.20, a crisp and a hair bobble. RICH.', 'Just crumbs now. And another crisp.'],
  duck: ["The duck doesn't pay rent. Living the dream.", 'Quack. (The duck has no bank account.)'],
  duckOffended: 'QUACK?!',
  window: ['The fox has no bills. Be more fox.', "The fox is eating out of a bin. Free dinner. Respect."],
  plant: ["The plant cost £3 and it's still alive. Best purchase I've ever made.", 'Still alive. Still £3.'],
};
