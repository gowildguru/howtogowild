import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { comparisons } from '../frontier-comparisons-data.mjs';
const root = new URL('../', import.meta.url);

test('every sourced airline has complete, explainable rows and an existing dashboard tail', () => {
  assert.deepEqual(Object.keys(comparisons), ['allegiant','american','breeze','delta','southwest','united']);
  let total=0;
  for (const [key,airline] of Object.entries(comparisons)) {
    assert.equal(airline.source, `https://www.f9compared.com/frontier-vs-${key}`);
    assert.ok(existsSync(new URL(`images/airlines/${airline.code}.svg`, root)));
    const labels=new Set();
    for (const group of airline.groups) {
      assert.ok(group.rows.length);
      for (const row of group.rows) {
        for (const field of ['label','frontier','other','reason','winner']) assert.ok(row[field]?.trim(), `${key}: missing ${field}`);
        assert.ok(['other','frontier','tie','depends'].includes(row.winner));
        assert.ok(!labels.has(`${group.title}:${row.label}`));
        labels.add(`${group.title}:${row.label}`); total++;
      }
    }
  }
  assert.equal(total,89);
});

test('incomplete and subjective claims never receive a categorical win', () => {
  for (const airline of Object.values(comparisons)) for (const group of airline.groups) for (const row of group.rows) {
    if (/location|Trustpilot|Rideshare|Companion airfare/.test(row.label)) assert.equal(row.winner,'depends');
  }
  const american = comparisons.american.groups.flatMap(g=>g.rows).find(r=>r.label==='Involuntary denied boarding rate');
  assert.equal(american.winner,'depends');
});

test('statistics retain their periods and basic United carry-on is not universally free', () => {
  for (const key of ['allegiant','delta','southwest','united']) {
    assert.ok(comparisons[key].groups.find(g=>g.title==='Service & performance').rows.some(r=>r.label.includes('Jan–Jun 2026')));
  }
  assert.ok(!comparisons.united.groups.find(g=>g.title==='Fare benefits').rows.some(r=>r.label==='Carry-on bag'));
});

test('source update and future rules are distinguished, and the selector has a non-JS fallback', () => {
  const html=readFileSync(new URL('frontier-comparisons.html',root),'utf8');
  assert.ok(html.includes('September 1, 2026'));
  assert.ok(html.includes('January 1, 2027'));
  assert.ok(html.includes('for="comparison-airline"'));
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('<noscript>'));
});

const { airportCompetitors, readDashboardAirport, resolveComparison, normalizeAirport } = await import('../frontier-comparisons-airports.mjs');
const supported = Object.keys(comparisons);
test('airport defaults match STL, DEN, IAH and MIA and normalize saved codes', () => {
  for (const [airport, airline] of Object.entries({STL:'southwest',DEN:'united',IAH:'united',MIA:'american'})) {
    assert.equal(resolveComparison(null,airport,supported).airline,airline);
    assert.equal(resolveComparison(null,airport.toLowerCase(),supported).reason,'airport');
  }
  assert.equal(normalizeAirport(' den '),'DEN');
  assert.equal(normalizeAirport({code:'DEN'}),'');
  assert.equal(normalizeAirport('not-an-airport'),'');
});
test('manual dashboard choices beat detected airports, and detection remains available', () => {
  const storage = values => ({getItem:key=>values[key] ?? null});
  assert.equal(readDashboardAirport(storage({'howtogowild-airport':'STL','howtogowild-current-airport':'DEN'})),'STL');
  assert.equal(readDashboardAirport(storage({'howtogowild-current-airport':'IAH'})),'IAH');
  assert.equal(readDashboardAirport(storage({'howtogowild-airport':'invalid','howtogowild-current-airport':'MIA'})),'MIA');
  assert.equal(readDashboardAirport({getItem(){throw Error('blocked')}}),'');
});
test('shared links and dropdown selections override airport defaults; unknown data stays honest', () => {
  assert.equal(resolveComparison('breeze','DEN',supported).airline,'breeze');
  assert.equal(resolveComparison('breeze','DEN',supported).reason,'explicit');
  assert.equal(resolveComparison('bad-link','DEN',supported).airline,'united');
  assert.equal(resolveComparison(null,'SEA',supported).reason,'unsupported');
  assert.equal(resolveComparison(null,'ZZZ',supported).reason,'unmapped');
  assert.equal(resolveComparison(null,'',supported).reason,'no-airport');
  assert.equal(resolveComparison('__proto__','__proto__',supported).reason,'no-airport');
  for (const entry of Object.values(airportCompetitors)) {
    assert.ok(entry.source.startsWith('https://'));
    assert.ok(entry.period);
    assert.ok(entry.metric);
  }
});
