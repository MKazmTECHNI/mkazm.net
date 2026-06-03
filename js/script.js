// ─── Falling Phrases ───
const phrases = [
  '"The universe is under no obligation to make sense to you" - Neil deGrasse Tyson',
  '"The only true wisdom is in knowing you know nothing" - Socrates',
  '"We are made of star stuff" - Carl Sagan',
  '"In the midst of chaos, there is also opportunity" - Sun Tzu',
  '"Not all who wander are lost" - J.R.R. Tolkien',
  '"The map is not the territory" - Alfred Korzybski',
  '"Time is what prevents everything from happening at once" - John Archibald Wheeler',
  '"We are such stuff as dreams are made on" - Shakespeare',
  '"Science is the poetry of reality" - Richard Dawkins',
  '"The only way out is through" - Robert Frost',
  '"I think, therefore I am... but who is I?" - inspired by Descartes',
  '"If you want to understand the world, learn to tell stories" - unknown',
  '"The human obsession with purpose is a mere distraction from the absurdity of existence" - Nikolai Gogol',
  '"Life is what happens while you\'re busy making other plans" - John Lennon',
  '"Some infinities are bigger than other infinities" - John Green',
  '"Everything that lives is holy" - William Blake',
  '"The mystery of human existence lies in finding something to live for" - Viktor Frankl',
  '"To live is to suffer, to survive is to find meaning in the suffering" - Nietzsche',
  '"知らないことこそ、宝物"',
  '"The world isn\'t perfect. But it\'s there for us" - Haruki Murakami',
  '"A story has no beginning or end" - Haruki Murakami',
  '"存在は物語を必要とする"',
  '"What we call reality is an agreement between people" - Plato',
  '"The only way to deal with meaninglessness is to create meaning" - Albert Camus',
];

const rain = document.getElementById('rain');

function createPhrase() {
  const el = document.createElement('span');
  el.className = 'phrase';
  el.textContent = phrases[Math.floor(Math.random() * phrases.length)];
  el.style.left = Math.random() * 100 + '%';
  el.style.animationDuration = (12 + Math.random() * 18) + 's';
  el.style.animationDelay = '0s';
  el.style.fontSize = (0.6 + Math.random() * 0.3) + 'rem';
  el.style.opacity = 0.15 + Math.random() * 0.25;
  rain.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
}

// Start rain
for (let i = 0; i < 8; i++) {
  setTimeout(createPhrase, i * 1500);
}

setInterval(createPhrase, 4000);

// ─── Accordion ───
document.querySelectorAll('.acc-head').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.parentElement;
    const wasOpen = item.classList.contains('open');
    // close all
    document.querySelectorAll('.acc-item').forEach(i => i.classList.remove('open'));
    if (!wasOpen) item.classList.add('open');
  });
});

// ─── Footer Quotes ───
const footerQuotes = [
  "currently exist, might branch later",
  "life is a directed acyclic graph",
  "i generate more questions than answers",
  "perpetually between chapters",
  "entropy is my co-pilot",
  "making the world more interesting, one side effect at a time",
];

const quoteEl = document.getElementById('footer-quote');
let qIdx = 0;
function nextQuote() {
  quoteEl.textContent = footerQuotes[qIdx];
  qIdx = (qIdx + 1) % footerQuotes.length;
}
nextQuote();
setInterval(nextQuote, 5000);
