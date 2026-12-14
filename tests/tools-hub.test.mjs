import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../dashboard.js',import.meta.url),'utf8');
const tools=fs.readFileSync(new URL('../tools.html',import.meta.url),'utf8');

test('Tools hub includes the same planner controls and keeps IDs unique',()=>{
 for(const id of ['airportCode','airportCity','airportName','airportSearch','airportSelect','bookingCalendarCard','bookingCalendarDays','departureRouteCard','departureRouteCanvas'])assert.ok(tools.includes(`id="${id}"`),id);
 const liveMarkup=tools.replace(/<template[\s\S]*?<\/template>/g,'');
 const ids=[...liveMarkup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,new Set(ids).size);
 assert.ok(tools.includes('tools-page.css'));
 assert.match(tools, /dashboard\.js\?v=[\w-]+/);
});
test('route-only pages load schedules without requiring a departure-board element',async()=>{
 const airport={code:'DEN',timezone:'America/Denver'},reads=[];let renders=0;
 const context=vm.createContext({document:{getElementById:id=>id==='departureRouteCanvas'?{}:null},window:{},
   departureScheduleVisible:()=>true,renderDepartureRouteMap(){},departureText(){return{}},
   bookingParts:()=>({year:2026,month:12,day:7}),bookingDate:(date,offset)=>({...date,day:date.day+offset}),
   bookingKey:date=>`2026-12-${String(date.day).padStart(2,'0')}`,
   departureAirportSnapshot:async(a,date)=>{reads.push(date.day);return {airports:{DEN:[]}}},
   renderDepartureBoard:()=>renders++,pollBoardStatuses(){},Date,console});
 vm.runInContext('let departureRequest=0,departureState=null,departureRouteDay=0,departureRouteDestination="";'+source.slice(source.indexOf('async function loadDepartureBoard(airport) {'),source.indexOf('\nsetInterval(() => {',source.indexOf('async function loadDepartureBoard(airport) {'))),context);
 await context.loadDepartureBoard(airport);
 assert.deepEqual(reads.sort(),[7,8,9]);
 assert.ok(renders>=3);
 assert.equal(vm.runInContext('departureState.loading',context),false);
});
test('a remembered manual airport is restored before location detection',async()=>{
 const shown=[],airport={code:'LAX'},context=vm.createContext({loadAirports(){},airportByCode:code=>code==='LAX'?airport:null,
   localStorage:{getItem:()=> 'LAX'},showAirport:a=>shown.push(a.code),approximateLocation:()=>{throw Error('Should not run');}});
 const start=source.indexOf('async function initializeDashboard() {'),end=source.indexOf('/* Dashboard boot',start);
 vm.runInContext('let airportManualSelection=false;'+source.slice(start,end),context);
 await context.initializeDashboard();
 assert.deepEqual(shown,['LAX']);assert.equal(vm.runInContext('airportManualSelection',context),true);
});

test('detected airports are shared without turning them into a pinned manual preference',()=>{
 const saved=new Map(),node={};
 const context=vm.createContext({localStorage:{setItem:(key,value)=>saved.set(key,value)},
  document:{getElementById:()=>node,querySelector:()=>null},possibleConnections:()=>new Set(),
  updateCityPhoto(){},setBookingAirport(){},selectSecurityAirport(){},loadDepartureBoard(){},console});
 const start=source.indexOf('function showAirport('),end=source.indexOf('function airportByCode(',start);
 vm.runInContext('let dashboardSelectedAirport="",airportManualSelection=false;'+source.slice(start,end),context);
 context.showAirport({code:'DEN',city:'Denver',name:'Denver',score:99,routes:52});
 assert.equal(saved.get('howtogowild-current-airport'),'DEN');
 assert.equal(saved.has('howtogowild-airport'),false);
 vm.runInContext('airportManualSelection=true',context);
 context.showAirport({code:'STL',city:'St Louis',name:'STL',score:50,routes:7});
 assert.equal(saved.get('howtogowild-current-airport'),'STL');
 assert.equal(saved.get('howtogowild-airport'),'STL');
});
