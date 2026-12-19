export default function reviewSummary({ rating, count }) {
  const last = count % 10;
  const teens = count % 100 >= 11 && count % 100 <= 14;
  let noun = 'відгуків';
  if (!teens && last === 1) noun = 'відгук';
  else if (!teens && last >= 2 && last <= 4) noun = 'відгуки';
  return `${rating.toLocaleString('uk-UA')} / 5 · ${count} ${noun}`;
}
