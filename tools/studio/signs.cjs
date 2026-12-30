// Makes app/src/main/assets/studio/signs.js, the signs of the pieces on the lock screen. Usage: npm pack @material-symbols/svg-400 @phosphor-icons/core pixelarticons svgpath, unpack each into <folder>/x-<name>, then: node tools/studio/signs.cjs <folder> <out>
const fs=require('fs'),path=require('path'),[root,out]=process.argv.slice(2),find=n=>path.join(root,fs.readdirSync(root).find(d=>d.startsWith('x-'+n)),'package');
const svgpath=require(find('svgpath')),M=find('material-symbols'),P=find('phosphor'),X=find('pixelarticons');
// name: [Material Symbols Rounded, Phosphor, Pixelarticons]
const L={mic:['mic','microphone','mic'],wave:['graphic_eq','waveform','audio-waveform'],rec:['radio_button_checked','record',''],
 alarm:['alarm','alarm','alarm-clock'],bell:['notifications','bell','bell'],clock:['schedule','clock','clock'],
 watch:['watch','watch','watch'],buds:['headphones','headphones','headphone'],battery:['battery_full_alt','battery-high','battery-full'],page:['calendar_today','calendar-blank','calendar'],
 torch:['flashlight_on','flashlight',''],bulb:['lightbulb','lightbulb','lightbulb'],zap:['bolt','lightning','zap'],
 wallet:['account_balance_wallet','wallet','wallet'],card:['credit_card','credit-card','credit-card'],pin:['location_on','map-pin','map-pin'],nav:['explore','compass','compass'],car:['directions_car','car','car'],chat:['chat_bubble','chat-circle','message'],
 phone:['call','phone','phone'],camera:['photo_camera','camera','camera'],music:['music_note','music-note','music'],play:['play_circle','play-circle','play'],heart:['favorite','heart','heart'],star:['star','star','star'],
 home:['home','house','home'],work:['work','briefcase','briefcase'],cart:['shopping_cart','shopping-cart','shopping-cart'],key:['key','key','key'],
 sun:['sunny','sun','sun'],moon:['bedtime','moon','moon'],partly:['partly_cloudy_day','cloud-sun','cloud-sun'],night:['partly_cloudy_night','cloud-moon','cloud-moon'],cloud:['cloud','cloud','cloud'],rain:['rainy','cloud-rain',''],storm:['thunderstorm','cloud-lightning',''],snow:['weather_snowy','cloud-snow',''],fog:['foggy','cloud-fog','']};
// what the pixel family has not, drawn on its grid
const OWN={torch:'M6 2h12v2H6zM6 4h2v3H6zM16 4h2v3h-2zM8 6h8v2H8zM8 8h2v12H8zM14 8h2v12h-2zM10 20h4v2h-4zM11 11h2v3h-2z',rec:'M8 3h8v2H8zM6 5h2v2H6zM16 5h2v2h-2zM4 7h2v2H4zM18 7h2v2h-2zM3 9h2v6H3zM19 9h2v6h-2zM4 15h2v2H4zM18 15h2v2h-2zM6 17h2v2H6zM16 17h2v2h-2zM8 19h8v2H8zM10 9h4v6h-4zM9 10h6v4H9z'};
const tidy=(d,z,dy=0)=>svgpath(d).translate(0,dy).scale(z).round(2).toString();
const read=(f,z,dy)=>{if(!fs.existsSync(f)){console.log('missing',f);return null}const s=fs.readFileSync(f,'utf8');if(/<(rect|circle|line|poly|ellipse)/.test(s))console.log('shape in',f);const a=[],b=[];for(const [,t] of s.matchAll(/<path ([^>]*)>/g)){const d=t.match(/\bd="([^"]+)"/)[1];(/opacity="/.test(t)?b:a).push(tidy(d,z,dy))}return b.length?[a.join(''),b.join('')]:a.join('')};
const fam={r:{},f:{},l:{},d:{},x:{}};
for(const [k,[m,p,x]] of Object.entries(L)){fam.r[k]=read(`${M}/rounded/${m}-fill.svg`,1/40,960);fam.f[k]=read(`${P}/assets/fill/${p}-fill.svg`,24/256);fam.l[k]=read(`${P}/assets/regular/${p}.svg`,24/256);fam.d[k]=read(`${P}/assets/duotone/${p}-duotone.svg`,24/256);fam.x[k]=OWN[k]||(x?read(`${X}/svg/${x}.svg`,1):null)}
// a calendar with room for the number of the day: its head is full, the rest is empty
fam.f.page=fam.l.page+'M4 5v4h16V5z';
const high=read(`${X}/svg/cloud.svg`,1,-4);Object.assign(fam.x,{rain:high+'M7 18h2v3H7zM15 18h2v3h-2zM11 19h2v3h-2z',storm:high+'M12 17h2v2h-2zM10 19h4v2h-4zM10 21h2v2h-2z',snow:high+'M7 18h2v2H7zM15 18h2v2h-2zM11 18h2v2h-2zM9 21h2v2H9zM13 21h2v2h-2z',fog:high+'M5 18h14v2H5zM8 21h8v2H8z'});
fs.writeFileSync(out,`// Material Symbols (Apache-2.0), Phosphor (MIT), Pixelarticons (MIT): the signs of the pieces on the lock screen, five families that match. All in 24×24; two paths: the second one is a tint under the first. Made by tools/studio/signs.cjs\nconst SIGNS=${JSON.stringify(fam)};\n`);
