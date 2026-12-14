import { comparisons } from './frontier-comparisons-data.mjs';
import { AIRPORT_KEYS, readDashboardAirport, resolveComparison } from './frontier-comparisons-airports.mjs';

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

const supportedAirlines = Object.keys(comparisons);
let manualChoice = false;
function dashboardAirport() {
  try { return readDashboardAirport(window.localStorage); } catch { return ''; }
}
function updateAirportNote(selection) {
  const note = document.getElementById('comparison-airport-note');
  const {reason, airport, entry} = selection;
  note.replaceChildren();
  if (manualChoice || reason === 'explicit') {
    note.textContent = `Showing your selected airline.${airport ? ` Your dashboard airport is ${airport}.` : ''} You can change the comparison anytime.`;
  } else if (reason === 'airport') {
    note.append(document.createTextNode(`${comparisons[selection.airline].name} selected for your dashboard airport, ${airport}: the largest carrier in our airport snapshot. `));
    const source = element('a', `View ${entry.period} source`);
    source.href = entry.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    note.append(source);
  } else if (reason === 'unsupported') {
    const names = {alaska: 'Alaska', hawaiian: 'Hawaiian'};
    note.textContent = `Your dashboard airport is ${airport}. Its leading airline in our snapshot, ${names[entry.airline] || entry.airline}, does not have a comparison yet. Showing American as a starting point; choose any available airline.`;
  } else if (reason === 'unmapped') {
    note.textContent = `Your dashboard airport is ${airport}. We haven’t set a leading-airline default for this airport yet. Showing American as a starting point; choose any available airline.`;
  } else {
    note.append(document.createTextNode('Choose an airline, or '));
    const link = element('a', 'set your airport on the dashboard');
    link.href = 'tools.html#bookingCalendarCard';
    note.append(link, document.createTextNode(' to load a local comparison.'));
  }
}
function initializeSelection() {
  const requested = new URL(location.href).searchParams.get('airline');
  const selection = resolveComparison(requested, dashboardAirport(), supportedAirlines);
  render(selection.airline);
  updateAirportNote(selection);
}
initializeSelection();
picker.addEventListener('change', () => {
  manualChoice = true;
  render(picker.value);
  updateAirportNote(resolveComparison(picker.value, dashboardAirport(), supportedAirlines));
  const url = new URL(location.href);
  url.searchParams.set('airline', picker.value);
  history.replaceState(null, '', url);
});
window.addEventListener('popstate', () => {
  manualChoice = false;
  initializeSelection();
});
window.addEventListener('storage', event => {
  if (!manualChoice && (!event.key || AIRPORT_KEYS.includes(event.key))) initializeSelection();
});
window.addEventListener('pageshow', event => {
  if (event.persisted && !manualChoice) initializeSelection();
});
