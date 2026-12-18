const fs=require('fs'),sharp=require('sharp'),fk=require('fontkit');
const read=f=>fs.readFileSync(f,'utf8'),write=(f,t)=>fs.writeFileSync(f,t);
const wrap=(w,h,g,options='')=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" '+options+'>'+g+'</svg>';
const path=(d,attrs='')=>'<path d="'+d+'" '+attrs+'/>';
const group=(t,content)=>'<g transform="'+t+'">'+content+'</g>';
const dot=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
const star=(x,y,s)=>group('translate('+x+' '+y+') scale('+s/50+')',path('M0 -50Q4 -4 46 0Q4 4 0 50Q-4 4 -46 0Q-4 -4 0 -50Z'));
const P=path('M0 100V12Q0 0 12 0H46C92 0 86 72 44 72H31V100ZM31 24V49H36C50 49 53 24 38 24Z','fill-rule="evenodd"');
const O=path('M0 51C0 -14 81 -17 81 49C81 116 0 119 0 51ZM32 52C32 89 49 87 49 48C49 10 32 12 32 52Z','fill-rule="evenodd"');
const Z=path('M0 27H66V40L35 79H66V100H-1V87L30 48H0Z');
const soda=group('translate(24 33) rotate(-4 255 45) skewX(-10)',P+group('translate(77)',O)+group('translate(161)',P)+group('translate(254)',path('M0 100V12Q0 0 12 0H70V27H32V40H63V64H32V100Z'))+path('M333 27H362V100H333Z')+dot(347.5,7,14)+group('translate(366)',Z)+group('translate(437)',Z)+star(223,99,31)+star(244,21,14)+dot(374,-6,5)+dot(362,-18,3.5)+path('M-3 122Q64 100 174 108Q76 114 8 135Z M263 110Q413 97 491 116L483 128Q407 108 263 110Z'));
const pop=wrap(535,190,soda,'fill="#2A1740"');

const cans=['cherry','yuzu','lime','orange','grape','berry'],cols=['#EE7393','#F2CF5B','#9BD06C','#F39A62','#A991DE','#7FC3E3'],names=['CHERRY RIOT','YUZU ZING','LIME RAVE','BLOOD ORANGE BOP','GRAPE STATIC','ICE BERRY'];
const logo=soda;
(async()=>{
for(let i=0;i<6;i++){
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="2200" viewBox="0 0 2400 2200"><rect width="2400" height="2200" fill="'+cols[i]+'"/><g fill="#FFF7EA"><circle cx="1200" cy="1130" r="402"/><circle cx="1515" cy="769" r="39"/><circle cx="930" cy="700" r="70"/><circle cx="1050" cy="648" r="29"/><circle cx="1449" cy="663" r="18"/><circle cx="961" cy="1477" r="66"/><circle cx="842" cy="1530" r="24"/><circle cx="1405" cy="1510" r="24"/></g><g fill="#2A1740" transform="translate(1200 1095) rotate(-90) scale(.81)"><svg x="-900" y="-325" width="1800" height="650" viewBox="0 0 535 190">'+logo+'</svg></g><g fill="#2A1740" font-family="Arial" font-weight="bold" text-anchor="middle"><text x="1200" y="190" font-size="46" letter-spacing="6">FRUIT SODA</text><text x="1200" y="2030" font-size="'+(i===3?54:70)+'" letter-spacing="2">'+names[i]+'</text><text x="1200" y="2110" font-size="36" letter-spacing="5">10% JUICE   /   5g SUGAR</text></g></svg>';
await sharp(Buffer.from(svg)).png().toFile('../'+cans[i]+'.png');
}
})();
