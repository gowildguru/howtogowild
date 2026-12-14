import { comparisons } from './frontier-comparisons-data.mjs';

const picker = document.getElementById('comparison-airline');
const body = document.getElementById('comparison-rows');
const summary = document.getElementById('comparison-summary');
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
};

function render(key) {
  const airline = comparisons[key];
  picker.value = key;
  document.getElementById('comparison-title').textContent = `Frontier vs. ${airline.name}`;
  document.getElementById('other-column').textContent = airline.name;
  document.getElementById('comparison-source').href = airline.source;
  document.getElementById('comparison-card-note').textContent = `Cards in this comparison: Frontier Airlines World Mastercard and ${airline.card}. Listed benefits come from the dated source snapshot, not a live card offer. Check the exact card and current issuer terms.`;
  const tail = document.getElementById('comparison-tail');
  tail.src = `images/airlines/${airline.code}.svg`;
  tail.alt = `${airline.name} plane tail`;
  const fragment = document.createDocumentFragment();
  let count = 0;
  for (const group of airline.groups) {
    const groupRow = document.createElement('tr');
    groupRow.className = 'comparison-group';
    const groupHeading = element('th', group.title);
    groupHeading.colSpan = 4;
    groupHeading.scope = 'colgroup';
    groupRow.append(groupHeading);
    fragment.append(groupRow);
    for (const row of group.rows) {
      const tr = document.createElement('tr');
      tr.dataset.comparisonRow = '';
      const label = element('th', row.label);
      label.scope = 'row';
      const result = document.createElement('td');
      const winnerLabel = {other: airline.name, frontier: 'Frontier', tie: 'Tie', depends: 'Depends'}[row.winner];
      const badge = element('span', winnerLabel, 'result-badge');
      badge.dataset.result = row.winner;
      result.append(badge, element('span', row.reason, 'result-reason'));
      const frontierCell = element('td', row.frontier);
      frontierCell.dataset.airline = 'Frontier';
      const otherCell = element('td', row.other);
      otherCell.dataset.airline = airline.name;
      tr.append(label, frontierCell, otherCell, result);
      fragment.append(tr);
      count++;
    }
  }
  body.replaceChildren(fragment);
  document.querySelector('.comparison-table caption').textContent = `Frontier vs. ${airline.name}: ${count} comparisons with a result and reason for every row.`;
  summary.textContent = `${count} comparisons · Fare benefits, elite status, cards and service, where covered by the source`;
}

const initial = new URL(location.href).searchParams.get('airline');
render(Object.hasOwn(comparisons, initial) ? initial : 'american');
picker.addEventListener('change', () => {
  render(picker.value);
  const url = new URL(location.href);
  url.searchParams.set('airline', picker.value);
  history.replaceState(null, '', url);
});
window.addEventListener('popstate', () => {
  const key = new URL(location.href).searchParams.get('airline');
  render(Object.hasOwn(comparisons, key) ? key : 'american');
});
