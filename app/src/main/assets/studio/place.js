// The rest of the world, for the watches that show another city's hour or its sunrise and sunset, and the stopwatch of the chronographs.
// A place is {n: name, z: time zone, a: latitude, o: longitude}
const CITIES=[['תל אביב','Asia/Jerusalem',32.08,34.78],['ירושלים','Asia/Jerusalem',31.78,35.22],['חיפה','Asia/Jerusalem',32.79,34.99],['באר שבע','Asia/Jerusalem',31.25,34.79],['אילת','Asia/Jerusalem',29.56,34.95],
 ['לונדון','Europe/London',51.51,-.13],['פריז','Europe/Paris',48.86,2.35],['ברלין','Europe/Berlin',52.52,13.4],['ז׳נבה','Europe/Zurich',46.2,6.14],['רומא','Europe/Rome',41.9,12.5],['מדריד','Europe/Madrid',40.42,-3.7],['ברצלונה','Europe/Madrid',41.39,2.17],['ליסבון','Europe/Lisbon',38.72,-9.14],['אמסטרדם','Europe/Amsterdam',52.37,4.9],['וינה','Europe/Vienna',48.21,16.37],['פראג','Europe/Prague',50.08,14.44],['בודפשט','Europe/Budapest',47.5,19.04],['ורשה','Europe/Warsaw',52.23,21.01],['אתונה','Europe/Athens',37.98,23.73],['בוקרשט','Europe/Bucharest',44.43,26.1],['קייב','Europe/Kyiv',50.45,30.52],['סטוקהולם','Europe/Stockholm',59.33,18.07],['רייקיאוויק','Atlantic/Reykjavik',64.15,-21.94],['איסטנבול','Europe/Istanbul',41.01,28.98],['מוסקבה','Europe/Moscow',55.76,37.62],['טביליסי','Asia/Tbilisi',41.72,44.79],
 ['ניו יורק','America/New_York',40.71,-74.01],['מיאמי','America/New_York',25.76,-80.19],['טורונטו','America/Toronto',43.65,-79.38],['שיקגו','America/Chicago',41.88,-87.63],['דנוור','America/Denver',39.74,-104.99],['לוס אנג׳לס','America/Los_Angeles',34.05,-118.24],['לאס וגאס','America/Los_Angeles',36.17,-115.14],['הונולולו','Pacific/Honolulu',21.31,-157.86],['מקסיקו סיטי','America/Mexico_City',19.43,-99.13],['סאו פאולו','America/Sao_Paulo',-23.55,-46.63],['בואנוס איירס','America/Argentina/Buenos_Aires',-34.6,-58.38],
 ['דובאי','Asia/Dubai',25.2,55.27],['אבו דאבי','Asia/Dubai',24.45,54.38],['קהיר','Africa/Cairo',30.04,31.24],['קזבלנקה','Africa/Casablanca',33.57,-7.59],['קייפטאון','Africa/Johannesburg',-33.92,18.42],['ניירובי','Africa/Nairobi',-1.29,36.82],['מומבאי','Asia/Kolkata',19.08,72.88],['דלהי','Asia/Kolkata',28.61,77.21],['קטמנדו','Asia/Kathmandu',27.72,85.32],['בנגקוק','Asia/Bangkok',13.76,100.5],['סינגפור','Asia/Singapore',1.35,103.82],['הונג קונג','Asia/Hong_Kong',22.32,114.17],['שנגחאי','Asia/Shanghai',31.23,121.47],['סיאול','Asia/Seoul',37.57,126.98],['טוקיו','Asia/Tokyo',35.68,139.69],['סידני','Australia/Sydney',-33.87,151.21],['אוקלנד','Pacific/Auckland',-36.85,174.76]].map(([n,z,a,o])=>({n,z,a,o}));
const PLACE=(()=>{
const FM={},fmt=z=>FM[z]||(FM[z]=new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}));
const ask=(z,t)=>{const p={};for(const x of fmt(z).formatToParts(t))p[x.type]=+x.value;return Math.round((Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(t/6e4)*6e4)/6e4)};
const KEEP={};
// minutes a zone is ahead of Greenwich
const off=(z,t=Date.now())=>{const k=z+(t/9e5|0);return KEEP[k]??(KEEP[k]=ask(z,t))};
// when a zone changes its clock in the coming years: [[minute since 1970, minutes ahead from then on]...], the first one is how it is now
const jumps=(z,years=8)=>{const now=Date.now(),D=864e5,o=[[0,ask(z,now)]];for(let t=now;t<now+years*365.25*D;t+=7*D){const a=ask(z,t),b=ask(z,t+7*D);if(a===b)continue;let lo=t,hi=t+7*D;while(hi-lo>6e4){const m=(lo+hi)/2;ask(z,m)===a?lo=m:hi=m}o.push([Math.round(hi/6e4),b])}return o};
const here=()=>Intl.DateTimeFormat().resolvedOptions().timeZone;
// where a new watch begins: a known city that keeps the phone's own time
const home=()=>{const z=here(),n=Date.now();return CITIES.find(c=>c.z===z)||CITIES.find(c=>off(c.z)===-new Date(n).getTimezoneOffset())||CITIES[0]};
// sunrise and sunset in hours of a clock tz minutes ahead of Greenwich. d is the sine of its height above the equator. The watch works out the very same thing by itself (SUN in wff.js)
const doy=(m,d)=>Math.round((Date.UTC(2027,m-1,d)-Date.UTC(2027,0,0))/864e5);
const sun=(p,n,tz)=>{const B=.0172142*(n-81),d=-.39779*Math.cos(.0172028*(n+9.5)+.0334*Math.sin(.0172028*(n-2.5))),E=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B),f=p.a*RAD,c=Math.max(-1,Math.min(1,(-.01454-Math.sin(f)*d)/(Math.cos(f)*Math.sqrt(1-d*d)))),h=Math.acos(c)*12/Math.PI,noon=12-p.o/15-E/60+tz/60;return {rise:noon-h,set:noon+h,noon,half:h}};
const today=p=>sun(p,doy(TODAY.m,TODAY.d),-new Date().getTimezoneOffset());
const hm=h=>{const m=((Math.round(h*60)%1440)+1440)%1440;return (m/60|0)+':'+String(m%60).padStart(2,'0')};
return {off,jumps,home,sun,doy,today,hm}})();

// The stopwatch as the phone shows it. On the watch the watch app keeps it (Chrono.kt).
const CHR={run:false,t0:0,sum:0,ms(){return this.sum+(this.run?performance.now()-this.t0:0)},
 go(){if(this.run){this.sum=this.ms();this.run=false}else{this.t0=performance.now();this.run=true}},zero(){this.sum=0;this.t0=performance.now();if(!this.run)this.sum=0}};
// where its two pushers are on the screen: beside two and four o'clock. [what, x, y, radius]
const PUSH=[['go',143,-83,50],['zero',143,83,50]];
