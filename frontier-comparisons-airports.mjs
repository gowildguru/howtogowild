/* Reviewed December 14, 2026. These are maintained defaults, not live market shares.
 * OAG: dominant carrier by flights, 2026 Megahubs snapshots (US domestic: July 23).
 * STL: Southwest is the largest carrier in the airport's FY2025 annual report.
 * Keep unsupported carriers so we can explain why an airport has no automatic comparison.
 */
const oag = { source: 'https://www.oag.com/megahubs-2026', period: '2026', metric: 'share of flights' };
const groups = {
  united: ['ORD','DEN','IAH','SFO','IAD','EWR'],
  delta: ['ATL','LAX','DTW','BOS','SLC','LGA','MSP','JFK'],
  american: ['DFW','CLT','PHX','DCA','PHL','MIA'],
  southwest: ['LAS','MDW','BNA','BWI','DAL'],
  alaska: ['SEA'],
  hawaiian: ['HNL']
};
export const airportCompetitors = Object.fromEntries(Object.entries(groups).flatMap(([airline, codes]) => codes.map(code => [code, {airline, ...oag}])));
airportCompetitors.STL = {
  airline: 'southwest',
  source: 'https://www.flystl.com/wp-content/uploads/2026/04/DT-949-SLIA-Annual-Report-2025-ADA-sg11rm2.pdf',
  period: 'FY2025', metric: 'airline market share'
};
airportCompetitors.MIA = {
  airline: 'american',
  source: 'https://www.miami-airport.com/library/pdfdoc/Annual%20Reports/2025%20Annual%20Comprehensive%20Financial%20Report.pdf',
  period: 'FY2025', metric: 'enplaned passengers'
};
airportCompetitors.EWR = {
  airline: 'united',
  source: 'https://www.newyorkairports.net/newark/airlines',
  period: '2025', metric: 'passenger share (Port Authority figures)'
};
export const AIRPORT_KEYS = ['howtogowild-airport', 'howtogowild-current-airport'];
export function normalizeAirport(value) {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return /^[A-Z]{3}$/.test(code) ? code : '';
}
export function readDashboardAirport(storage) {
  // A saved manual choice takes priority over the last automatically detected airport.
  for (const key of AIRPORT_KEYS) {
    try {
      const code = normalizeAirport(storage.getItem(key));
      if (code) return code;
    } catch { /* Storage can be blocked; the comparison remains usable. */ }
  }
  return '';
}
export function resolveComparison(requested, airport, supported) {
  const code = normalizeAirport(airport);
  const entry = Object.hasOwn(airportCompetitors, code) ? airportCompetitors[code] : null;
  if (supported.includes(requested)) return {airline: requested, reason: 'explicit', airport: code, entry};
  if (entry && supported.includes(entry.airline)) return {airline: entry.airline, reason: 'airport', airport: code, entry};
  return {airline: 'american', reason: entry ? 'unsupported' : code ? 'unmapped' : 'no-airport', airport: code, entry};
}
