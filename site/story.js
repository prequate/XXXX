/* After the Last Human Click: every word, number and scene drawing. engine.js reads window.STORY.
   Every number traces to the paper text, FINAL.md or a runs/ file; the source line sits under each scene. */
(function(){
var sN=-1,LOG=function(v){return Math.log(v)/Math.LN10;};
function T(x,y,s,st,a){return '<text x="'+x+'" y="'+y+'"'+(a?' text-anchor="'+a+'"':'')+(st?' style="'+st+'"':'')+'>'+s+'</text>';}
var MONO='font-family:IBM Plex Mono,monospace;';

window.STORY={
 minutes:12,
 qrLabel:'Scan and follow along',
 rail:['The reader who never clicks','The bill','Who wrote the sign','Things I found','Your turn','The vote'],
 marquee:{items:['GPTBot','ClaudeBot','PerplexityBot','OAI-SearchBot','Google-Extended','CCBot','Bytespider','Meta-ExternalAgent','Claude-User','ChatGPT-User','Applebot-Extended','Amazonbot'],flipTo:'no click'},

 ask:{
  ratio:{q:'In June 2026, what share of requests for web pages on Cloudflare\'s network came from machines?',o:['About 17%','About 37%','About 57%'],ok:2,A:'57.3%',a:'Most page requests now come from machines, and many of them are AI bots.',h:'Search Engine Land (2026), reporting Cloudflare\'s data; paper §1.'},
  templates:{q:'Of the robots.txt files that mention AI bots, what share did platform templates write?',o:['About 22%','About 42%','About 62%'],ok:2,A:'62%',a:'In November 2026. Squarespace\'s template alone is 32%, and it blocks none of the AI bots it lists.',h:'Paper §4: robots.txt files of 185,850 sites in Common Crawl, October and November 2026.'}
 },

 pollTopic:'ed-2ecc7f85d8',
 polls:{who:{q:'Who wrote your site\'s robots.txt?',o:['Me','My platform','No idea']}},

 setup:function(ED){
  var Y=ED.Y,Y2=ED.Y2,INK=ED.INK,$=ED.$;

  /* 1. receipt: a till slip that prints line by line */
  var R=[['Bot fetches','2,400,000','',.04],['by training bots','1,700,000','sub',.17],['Data sent','77 GB','',.36],['Free allowance','used by readers','sub',.46],['Total this month','US$11.83','tot',.56],['Repeats of unchanged pages','half','',.69],['Fix: bots check first','saves US$4.66','fix',.80],['on 80% of repeats','about 39% less','sub',.88]];
  var s='<rect x="10" y="0" width="420" height="18" rx="9" fill="'+INK+'"/><g id="rcpPaper"><rect id="rcpBg" x="30" y="9" width="380" height="120" fill="#fff" rx="4"/>';
  s+=T(220,46,'BOT BILL · ONE MONTH',MONO+'font-size:14px;letter-spacing:.12em','middle')+T(220,68,'Swahili news site · Nairobi · hosted in Cape Town','font-size:12.5px;fill:#6B6A60','middle')+'<line x1="50" y1="84" x2="390" y2="84" stroke="#171602" stroke-dasharray="3 4" opacity=".4"/>';
  R.forEach(function(r,i){var y=112+i*46,big=r[2]==='tot',fix=r[2]==='fix',sub=r[2]==='sub';
   s+='<g class="rl" data-t="'+r[3]+'" opacity="0">'+(fix?'<rect x="40" y="'+(y-26)+'" width="360" height="38" rx="8" fill="'+Y+'"/>':'')+(big?'<line x1="50" y1="'+(y-28)+'" x2="390" y2="'+(y-28)+'" stroke="#171602"/>':'')+
    T(sub?66:52,y,r[0],(big?'font-weight:600;':'')+'font-size:'+(sub?13:15)+'px'+(sub?';fill:#6B6A60':''))+T(388,y,r[1],MONO+'font-size:'+(big?20:15)+'px;'+(big||fix?'font-weight:500':''),'end')+'</g>';});
  s+='</g>';
  $('#receiptArt').innerHTML=ED.svg(440,520,s,'A bot bill printing line by line: 2.4 million fetches, 77 GB, US$11.83, and a fix that saves US$4.66');

  /* 2. ratio: pages per visitor, log scale */
  var X0=130,BW=440,MX=LOG(50000),rows=[['Perplexity',111,4049],['OpenAI',null,782],['Anthropic',47778,484],['Google',null,3.8]];
  s='';[1,10,100,1000,10000].forEach(function(v){var x=X0+BW*LOG(v)/MX;s+='<line x1="'+x+'" y1="20" x2="'+x+'" y2="262" stroke="#171602" opacity=".12"/>'+T(x,282,ED.fmt(v),'font-size:12px;fill:#6B6A60','middle');});
  s+=T(X0,302,'pages fetched per visitor sent back (log scale)','font-size:12px;fill:#6B6A60');
  rows.forEach(function(r,i){var y=34+i*58;s+=T(X0-14,y+21,r[0]+(i===1?'*':''),'font-size:16px','end')+'<rect x="'+X0+'" y="'+y+'" height="30" rx="6" width="'+BW+'" fill="#171602" opacity=".06"/><rect class="rb" x="'+X0+'" y="'+y+'" height="30" rx="6" width="0" fill="'+(i===3?'#B9B6A8':i===0?Y2:INK)+'"/>'+T(X0+8,y+21,'','font-size:14px;font-weight:500','start').replace('<text','<text class="rv"');});
  s+=T(X0,248,'* overstated: ChatGPT links stopped telling sites where visitors came from','font-size:11.5px;fill:#6B6A60');
  s+='<text id="rMonth" x="570" y="14" text-anchor="end" style="'+MONO+'font-size:12px;fill:#6B6A60">OCTOBER 2026</text>';
  s+='<g id="rBand" opacity=".25">'+T(20,346,'Requests for web pages on Cloudflare\'s network, June 2026','font-size:13px;fill:#6B6A60')+'<rect x="20" y="358" width="550" height="34" rx="8" fill="#171602" opacity=".08"/><rect id="rBandF" x="20" y="358" width="0" height="34" rx="8" fill="'+INK+'"/><text id="rBandT" x="30" y="381" style="font-size:15px;fill:'+Y+';font-weight:500"></text>'+T(565,381,'the rest','font-size:13px;fill:#6B6A60','end')+'</g>';
  $('#ratioArt').innerHTML=ED.svg(600,400,s,'Pages fetched per visitor sent back: Perplexity 4,049, OpenAI 782, Anthropic 484, Google 3.8');
  ED._ratio={X0:X0,BW:BW,MX:MX,rows:rows};

  /* 3. cache: a shop with a front shelf and a back room */
  s='<rect x="150" y="20" width="260" height="300" rx="18" fill="#fff"/>'+T(280,46,'Copy stored in Kenya','font-size:14px;font-weight:500','middle');
  for(var k=0;k<6;k++){var cx=172+(k%3)*76,cy=62+Math.floor(k/3)*52;s+='<rect class="fp" x="'+cx+'" y="'+cy+'" width="62" height="40" rx="6" fill="'+Y+'"/>';}
  s+='<line x1="166" y1="178" x2="394" y2="178" stroke="#171602" stroke-dasharray="4 4" opacity=".35"/>'+T(280,198,'back room: pages few people open','font-size:12.5px;fill:#6B6A60','middle');
  for(k=0;k<24;k++){s+='<rect class="bp" x="'+(170+(k%8)*28)+'" y="'+(208+Math.floor(k/8)*34)+'" width="20" height="26" rx="4" fill="#171602" opacity=".14"/>';}
  for(k=0;k<6;k++){var ry=56+k*40;s+='<circle cx="40" cy="'+ry+'" r="10" fill="'+INK+'"/><path class="rd" d="M54 '+ry+' C 100 '+ry+', 120 '+(80+(k%2)*50)+', 168 '+(82+(k%2)*52)+'" fill="none" stroke="'+Y2+'" stroke-width="2.5" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>';}
  s+=T(40,32,'readers','font-size:12.5px;fill:#6B6A60','middle');
  s+='<g id="cBot" opacity="0"><rect x="478" y="230" width="104" height="70" rx="12" fill="'+INK+'"/>'+T(530,260,'AI bot','font-size:14px;fill:'+Y+';font-weight:500','middle')+T(530,282,'data centre abroad','font-size:11px;fill:#cfceb9','middle')+'</g>';
  s+='<path id="cArm" d="M478 262 C 440 262, 430 240, 396 236" fill="none" stroke="'+INK+'" stroke-width="4" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>';
  s+='<g id="cM0">'+T(20,362,'Kenya\'s 1,000 most visited sites served in-country','font-size:13px;fill:#6B6A60')+'<rect x="20" y="372" width="560" height="30" rx="8" fill="#171602" opacity=".08"/><rect id="cM0f" x="20" y="372" width="0" height="30" rx="8" fill="'+Y2+'"/>'+T(30,393,'60%','font-size:15px;font-weight:600')+'</g>';
  s+='<g id="cM1" opacity="0">'+T(20,354,'Requests the cache couldn\'t answer, lab test','font-size:13px;fill:#6B6A60')+'<rect x="20" y="362" width="270" height="26" rx="7" fill="#171602" opacity=".08"/><rect id="cM1f" x="20" y="362" width="0" height="26" rx="7" fill="'+INK+'"/><text id="cM1t" x="296" y="381" style="font-size:14px;font-weight:600"></text>'+
   T(20,412,'Wikimedia: bots\' share of pageviews / of costliest requests','font-size:13px;fill:#6B6A60')+'<rect x="20" y="420" width="'+(240*.35)+'" height="12" rx="4" fill="'+INK+'"/>'+T(20+240*.35+8,431,'35%','font-size:13px')+'<rect id="cW" x="330" y="420" width="'+(240*.65)+'" height="12" rx="4" fill="'+Y2+'"/>'+T(330+240*.65+8,431,'at least 65%','font-size:13px')+'</g>';
  $('#cacheArt').innerHTML=ED.svg(600,440,s,'A local copy serves readers; an AI bot from abroad reaches into the back room of rarely read pages');

  /* 4. gauge: pages per visitor, log scale, with the break-even line */
  var cx2=330,cy2=290,RR=220,GM=LOG(20000);
  function ang(v){return Math.PI*(1-LOG(Math.max(1,v))/GM);}
  function arc(v0,v1,r){var a0=ang(v0),a1=ang(v1);return 'M'+(cx2+r*Math.cos(a0)).toFixed(1)+' '+(cy2-r*Math.sin(a0)).toFixed(1)+' A '+r+' '+r+' 0 0 1 '+(cx2+r*Math.cos(a1)).toFixed(1)+' '+(cy2-r*Math.sin(a1)).toFixed(1);}
  s='<g id="gArcs"><path d="'+arc(1,20000,RR)+'" fill="none" stroke="#DCDAD4" stroke-width="40" stroke-linecap="round"/><path id="gZone" d="'+arc(600,20000,RR)+'" fill="none" stroke="'+INK+'" stroke-width="40" opacity="0"/><path id="gBand" d="'+arc(3000,12000,RR+36)+'" fill="none" stroke="'+Y2+'" stroke-width="10" stroke-linecap="round" opacity="0"/>';
  [1,10,100,1000,10000].forEach(function(v){var a=ang(v);s+=T((cx2+(RR-44)*Math.cos(a)).toFixed(1),(cy2-(RR-44)*Math.sin(a)+5).toFixed(1),ED.fmt(v),'font-size:12px;fill:#6B6A60','middle');});
  s+='<g id="gZt" opacity="0"><rect x="0" y="0" width="16" height="12" rx="3" fill="'+INK+'"/>'+T(24,11,'a search bot costs more than it earns','font-size:13px')+'</g>';
  s+='<g id="gBt" opacity="0"><rect x="0" y="22" width="16" height="6" rx="3" fill="'+Y2+'"/>'+T(24,30,'break-even with fixes: 3,000 to 12,000','font-size:13px;fill:#6B6A60')+'</g>';
  s+=T(cx2-RR,cy2+38,'1 page per visitor','font-size:13px;fill:#6B6A60','middle')+T(cx2+RR,cy2+38,'20,000','font-size:13px;fill:#6B6A60','middle')+'</g>';
  s+='<g id="gNdl" transform="translate('+cx2+','+cy2+') rotate(-90)"><path d="M-9 0 L0 -'+(RR-34)+' L9 0 Z" fill="'+INK+'"/><circle r="20" fill="'+INK+'"/><circle r="7" fill="'+Y+'"/></g>';
  s+='<text id="gV" x="'+cx2+'" y="'+(cy2+100)+'" text-anchor="middle" style="font-family:Source Serif 4,Georgia,serif;font-weight:300;font-size:64px">US$0.00</text><text id="gN" x="'+cx2+'" y="'+(cy2+134)+'" text-anchor="middle" style="font-size:16px;fill:#6B6A60"></text>';
  $('#gaugeArt').innerHTML=ED.svg(660,440,s,'A dial of pages read per visitor sent back, with the break-even near 600');
  ED._g={cx:cx2,cy:cy2,GM:GM};

  /* 5. sign: three views of who writes the rules */
  s='<g id="sA" class="sg">'+T(20,40,'Files that mention AI bots, November 2026','font-size:14px;fill:#6B6A60')+'<path d="M20 92 V80 H'+(20+560*.62)+' V92" fill="none" stroke="#171602"/>'+T(20+280*.62,70,'platform templates: 62%','font-size:15px;font-weight:500','middle')+
   '<rect x="20" y="100" width="560" height="64" rx="10" fill="#171602" opacity=".07"/><rect class="sgA" data-w=".62" x="20" y="100" width="0" height="64" rx="10" fill="'+INK+'"/><rect class="sgA" data-w=".32" x="20" y="100" width="0" height="64" rx="10" fill="'+Y+'"/>'+
   T(32,138,'Squarespace 32%','font-size:15px;font-weight:600')+T(570,138,'the rest','font-size:14px;fill:#6B6A60','end')+
   T(20,214,'Squarespace\'s template lists more than 20 AI bots','font-size:16px')+T(20,240,'and blocks none of them.','font-size:16px')+'</g>';
  s+='<g id="sB" class="sg" opacity="0">'+T(20,40,'Template share of AI-training blocks, October to November 2026','font-size:14px;fill:#6B6A60');
  [['All sites',39,56],['Global South domains',6,64]].forEach(function(r,i){var y=80+i*110;s+=T(20,y,r[0],'font-size:16px;font-weight:500')+'<rect x="20" y="'+(y+14)+'" width="560" height="44" rx="10" fill="#171602" opacity=".07"/><rect class="sgB" data-a="'+r[1]+'" data-b="'+r[2]+'" x="20" y="'+(y+14)+'" width="0" height="44" rx="10" fill="'+(i?Y2:INK)+'"/>'+T(580,y,r[1]+'% → '+r[2]+'%',MONO+'font-size:15px','end');});
  s+='</g><g id="sC" class="sg" opacity="0">'+T(20,40,'1,237 sites that started blocking AI training','font-size:14px;fill:#6B6A60');
  for(k=0;k<1237;k++){var col=k%50,row=Math.floor(k/50);s+='<circle class="sd" cx="'+(26+col*11.2).toFixed(1)+'" cy="'+(62+row*11)+'" r="3.8" fill="'+(k<1090?'#6B6A60':k<1124?'#C9C5B2':Y2)+'" opacity="0"/>';}
  s+='<circle cx="26" cy="356" r="6" fill="#6B6A60"/>'+T(38,361,'1,090 set by a CDN or plugin','font-size:13px')+'<circle cx="236" cy="356" r="6" fill="#C9C5B2"/>'+T(248,361,'34 other templates','font-size:13px')+'<circle cx="398" cy="356" r="6" fill="'+Y2+'"/>'+T(410,361,'113 written by the owner','font-size:13px;font-weight:600')+'</g>';
  $('#signArt').innerHTML=ED.svg(600,380,s,'Platform templates write 62% of AI-bot rules; their share of training blocks rose from 39% to 56%; of 1,237 new blocks, 113 were written by owners');

  /* 6. twins: two files that turn out to be one */
  var L=['# BEGIN Cloudflare Managed content','User-agent: *','Content-Signal: search=yes,','  ai-train=no,use=reference','Allow: /','','# Training crawlers','User-agent: Amazonbot','Disallow: /','User-agent: Bytespider','Disallow: /','User-agent: CCBot','Disallow: /','User-agent: ClaudeBot','Disallow: /','User-agent: GPTBot','Disallow: /','  ... more bots, each Disallow: /','# END Cloudflare Managed Content'];
  function panel(id,host,dark){var p='<g id="'+id+'"><rect width="250" height="330" rx="14" fill="'+(dark?INK:'#fff')+'" opacity="'+(dark?.92:1)+'"/>'+T(16,26,host,'font-size:14px;font-weight:600;fill:'+(dark?Y:INK));
   L.forEach(function(l,i){p+=T(16,52+i*14.6,l.replace(/</g,'&lt;'),MONO+'font-size:10.5px;fill:'+(dark?'#F4F3EE':INK)+';white-space:pre');});return p+'</g>';}
  s=panel('tA','intgovforum.org',false)+panel('tB','kenyans.co.ke',true);
  s+='<g id="tStamp" opacity="0"><rect x="190" y="150" width="220" height="44" rx="22" fill="'+Y+'" transform="rotate(-6 300 172)"/><text x="300" y="178" text-anchor="middle" transform="rotate(-6 300 172)" style="font-size:16px;font-weight:600">identical over HTTP/2</text></g>';
  s+='<g id="tBar" opacity="0">'+T(20,370,'6,440 hosts that block AI training, November sample','font-size:13px;fill:#6B6A60')+'<rect x="20" y="380" width="560" height="34" rx="8" fill="#171602" opacity=".08"/><rect id="tBarF" x="20" y="380" width="0" height="34" rx="8" fill="'+Y2+'"/>'+T(30,402,'1,834 carry this one file: 28.5%','font-size:14px;font-weight:600')+'</g>';
  $('#twinsArt').innerHTML=ED.svg(600,420,s,'The robots.txt files of intgovforum.org and kenyans.co.ke slide together and match line for line');

  /* 7. found: first-person cards */
  var F=[
   ['ChatGPT\'s site blocks two retired names.','chatgpt.com blocks anthropic-ai and Claude-Web, which Anthropic says are no longer in use, and not ClaudeBot, the one in use. Its Perplexity-User line has a lookalike hyphen (U+2011), so it matches no real bot.','SOLID','runs/1b-bonus-safari/raw/chatgpt.com.txt'],
   ['The labs lock their chat apps against each other.','claude.ai blocks GPTBot. chatgpt.com blocks PerplexityBot. Yet openai.com, anthropic.com and perplexity.ai block no AI bot at all.','SOLID','runs/1b-bonus-safari'],
   ['The IGF\'s site shows two different signs.','Which one depends on how a bot asks. Over HTTP/2, intgovforum.org serves Cloudflare\'s managed file. Over HTTP/1.1 it adds Drupal\'s default rules: 4,703 bytes. Both say no to AI training; a bot can\'t tell which one the owner meant.','one fetch each','runs/8-twin-recheck'],
   ['Nine publishers block ClaudeBot but let GPTBot in.','All nine in my list have announced content deals with OpenAI. AP has a deal and still blocks GPTBot, so a deal is not a guarantee.','SOLID','runs/1-robots-census/v2'],
   ['Compression works. "Has it changed?" mostly doesn\'t.','Every homepage I tested compressed: 86% fewer bytes. Only 4 of 16 answered a repeat request with 304, and 6 of 9 Southern homepages give a bot no way to ask.','SOLID','runs/2-polite-bot'],
   ['Taifa Leo uses the sample\'s most common file.','The Swahili daily\'s robots.txt is the most common one in the November sample: 22,949 hosts carry it. It makes no AI choice at all.','SOLID','runs/1c-template-twins'],
   ['A "no" is often only a sign.','Two of five sites that forbid GPTBot served a same-size homepage to a request that only called itself GPTBot. One answered with 59 bytes of 403. This tests the name, not OpenAI\'s real crawler.','SHAKY','runs/4-name-tag'],
   ['My famous-site list got the gap <em>backwards</em>.','In my 40 hand-picked sites, 9 of 18 Southern and 15 of 17 Northern files block AI training by name. In the paper\'s full sample it flips: 4.8% South, 2.9% North.','SHAKY (my 40)','runs/6-red-team/sample-bias']];
  $('#foundTrack').innerHTML=F.map(function(c,i){return '<div class="card fcard'+(i===F.length-1?' dkc':'')+'"><div class="L'+(i===F.length-1?' y':'')+'">'+(i+1)+'</div><h3 style="font-size:25px;max-width:none">'+c[0]+'</h3><p style="font-size:15.5px'+(i===F.length-1?';color:#cfceb9':'')+'">'+c[1]+'</p><div class="fmeta"><span class="vchip'+(/SHAKY/.test(c[2])?' shaky':'')+'">'+c[2]+'</span><span class="src" style="margin:0">'+c[3]+'</span></div></div>';}).join('');

  /* 8. agent mirror */
  var A=[['Claude-User','Claude Code\'s web fetch tool','read it'],['ExaSearchBot/1.0','signed with Web Bot Auth','read it'],['Chrome/158 ... Safari/537.36','Claude in Chrome: looks like a person','not tested']];
  s='<g id="aA"><rect x="430" y="50" width="140" height="270" rx="10" fill="'+INK+'"/><circle cx="550" cy="190" r="6" fill="'+Y+'"/><rect x="440" y="80" width="120" height="74" rx="8" fill="'+Y+'"/>'+T(500,104,'KEEP OUT','font-size:14px;font-weight:600;letter-spacing:.08em','middle')+T(500,124,'httpbin.org/deny',MONO+'font-size:10.5px','middle')+T(500,142,'Disallow for every bot','font-size:10.5px','middle');
  A.forEach(function(a,i){var y=60+i*100;s+='<g class="aT" opacity="0"><rect x="10" y="'+y+'" width="300" height="76" rx="12" fill="#fff"/><rect x="10" y="'+y+'" width="8" height="76" rx="4" fill="'+(i<2?Y2:'#B9B6A8')+'"/>'+T(30,y+30,a[0],MONO+'font-size:14px;font-weight:500')+T(30,y+54,a[1],'font-size:12.5px;fill:#6B6A60')+T(300,y+54,a[2],'font-size:12.5px;font-weight:600','end')+'</g>';
   if(i<2)s+='<path class="aP" d="M312 '+(y+38)+' C 380 '+(y+38)+', 390 200, 430 '+(200+i*30)+'" fill="none" stroke="'+Y2+'" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" marker-end="url(#aH)"/>';});
  s='<defs><marker id="aH" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="'+Y2+'"/></marker></defs>'+s+'</g>';
  s+='<g id="aB" opacity="0"><text id="aN" x="150" y="190" text-anchor="middle" style="font-family:Source Serif 4,Georgia,serif;font-weight:300;font-size:150px">0</text>'+T(150,236,'pages opened by agents','font-size:16px','middle')+
   '<text x="450" y="190" text-anchor="middle" style="font-family:Source Serif 4,Georgia,serif;font-weight:300;font-size:150px;fill:'+Y2+'">0</text>'+T(450,236,'human visits sent back','font-size:16px','middle')+T(300,300,'47 web searches · 12 sites read · from one machine in India','font-size:14px;fill:#6B6A60','middle')+'</g>';
  $('#agentArt').innerHTML=ED.svg(600,380,s,'Three AI agents and the name tag each one showed; two of them read a page marked keep out');

  /* 9. owners: bars, then the library card and the photocopier */
  s='<g id="oA">'+T(20,30,'Owners who write their own file and mention AI bots: share blocking training','font-size:13px;fill:#6B6A60');
  [['Global South',37,28,Y2],['Rich countries',48,45,INK]].forEach(function(r,i){var x=110+i*230,base=320;s+='<rect x="'+(x-8)+'" y="'+(base-r[1]*5)+'" width="136" height="'+(r[1]*5)+'" rx="8" fill="none" stroke="#171602" stroke-dasharray="4 4" opacity=".35"/>'+T(x+60,base-r[1]*5-8,'Oct '+r[1]+'%','font-size:12.5px;fill:#6B6A60','middle')+
   '<rect class="oBar" data-v="'+r[2]+'" x="'+x+'" y="'+base+'" width="120" height="0" rx="8" fill="'+r[3]+'"/><text class="oVal" x="'+(x+60)+'" y="'+(base-12)+'" text-anchor="middle" style="font-family:Source Serif 4,Georgia,serif;font-size:34px;'+(i?'fill:#F4F3EE':'')+'"></text>'+T(x+60,base+28,r[0]+', Nov','font-size:15px;font-weight:500','middle');});
  s+=T(20,375,'South Asian owners: 3 of 29 blocked training. Small samples.','font-size:13px;fill:#6B6A60')+'</g>';
  s+='<g id="oB" opacity="0"><g class="oI"><rect x="40" y="40" width="220" height="150" rx="14" fill="#fff"/><rect x="60" y="62" width="70" height="8" rx="4" fill="#DCDAD4"/><rect x="60" y="80" width="120" height="8" rx="4" fill="#DCDAD4"/><rect x="60" y="98" width="100" height="8" rx="4" fill="#DCDAD4"/><circle cx="220" cy="150" r="26" fill="'+Y+'"/><path d="M208 150 l9 9 16 -18" stroke="#171602" stroke-width="5" fill="none" stroke-linecap="round"/>'+T(150,222,'Search bot: let in','font-size:16px;font-weight:500','middle')+T(150,244,'the library card','font-size:13px;fill:#6B6A60','middle')+'</g>';
  s+='<g class="oI"><rect x="340" y="70" width="220" height="120" rx="14" fill="'+INK+'"/><rect x="360" y="44" width="180" height="34" rx="6" fill="#DCDAD4"/><rect x="370" y="120" width="120" height="10" rx="5" fill="#38371f"/><circle cx="520" cy="150" r="26" fill="#F4F3EE"/><path d="M508 138 l24 24 M532 138 l-24 24" stroke="#171602" stroke-width="5" stroke-linecap="round"/>'+T(450,222,'Training bot: kept out','font-size:16px;font-weight:500','middle')+T(450,244,'the photocopier','font-size:13px;fill:#6B6A60','middle')+'</g>';
  s+='<g class="oI">'+T(40,296,'OpenAI: 130 of 1,733 owners','font-size:15px')+T(40,322,'Anthropic: 66 of 910 owners','font-size:15px')+'</g><g id="oZ" opacity="0"><rect x="340" y="276" width="220" height="60" rx="30" fill="'+Y+'"/>'+T(450,313,'the reverse: none','font-size:17px;font-weight:600','middle')+'</g></g>';
  $('#ownersArt').innerHTML=ED.svg(600,390,s,'Owner training-block rates: 28% Global South against 45% rich countries; owners admit search bots and refuse training bots, never the reverse');

  /* 10. compact: four cards */
  var C=[['Count','A free tool on the site\'s own logs.','Monthly totals for each bot operator: requests, data sent, visitors sent back and bandwidth cost. It keeps no addresses or page lists.','<rect x="110" y="20" width="130" height="120" rx="10" fill="#fff" stroke="#171602" stroke-width="2"/><rect x="130" y="96" width="16" height="30" fill="#171602"/><rect x="156" y="70" width="16" height="56" fill="#171602"/><rect x="182" y="50" width="16" height="76" fill="#F5BA20"/><rect x="208" y="84" width="16" height="42" fill="#171602"/>'],
   ['Cut','One checklist of fixes that already exist.','Sitemaps and IndexNow, compression, and caching headers that let bots skip pages that haven\'t changed.','<rect x="90" y="40" width="80" height="96" rx="8" fill="#fff" stroke="#171602" stroke-width="2"/><rect x="190" y="70" width="70" height="66" rx="8" fill="#FFCE38" stroke="#171602" stroke-width="2"/><path d="M174 88 l12 0 m-6 -6 l6 6 -6 6" stroke="#171602" stroke-width="2" fill="none"/><text x="225" y="110" text-anchor="middle" style="font-family:IBM Plex Mono;font-size:16px">304</text>'],
   ['Commit','AI companies pledge. Websites check.','Fetch efficiently, crawl in agreed windows, identify the bot. On the model of MANRS: 13 operators in 2014, more than 1,300 participants now.','<circle cx="175" cy="78" r="58" fill="#FFCE38" stroke="#171602" stroke-width="2"/><circle cx="175" cy="78" r="44" fill="none" stroke="#171602" stroke-width="2" stroke-dasharray="4 5"/><path d="M152 80 l16 16 32 -34" stroke="#171602" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
   ['Disclose','Platforms show their defaults.','Publish AI defaults and how many sites in each country use them. Keep training and search separate, show the choice at setup in the local language, and give notice before a change.','<rect x="100" y="24" width="150" height="112" rx="10" fill="#38371f"/><rect x="118" y="46" width="70" height="10" rx="5" fill="#FFCE38"/><rect x="118" y="70" width="114" height="8" rx="4" fill="#A9A890"/><rect x="118" y="88" width="96" height="8" rx="4" fill="#A9A890"/><rect x="118" y="106" width="104" height="8" rx="4" fill="#A9A890"/>']];
  $('#compactTrack').innerHTML=C.map(function(c,i){return '<div class="card'+(i===3?' dkc':'')+' ast"><div class="L'+(i===3?' y':'')+'">'+c[0]+'</div><svg viewBox="0 0 350 156" aria-hidden="true">'+c[3]+'</svg><h3 style="font-size:24px;max-width:none">'+c[1]+'</h3><p style="font-size:15.5px'+(i===3?';color:#cfceb9':'')+'">'+c[2]+'</p></div>';}).join('');
 },

 scenes:{
  nairobi:function(p){var ED=window.ED,k=0;ED.$$('#receiptArt .rl').forEach(function(g,i){var o=ED.clamp((p-+g.dataset.t)/.05,0,1);k+=o;g.setAttribute('opacity',o.toFixed(3));g.setAttribute('transform','translate(0,'+((1-o)*-14).toFixed(1)+')');});
   ED.$('#rcpBg').setAttribute('height',(96+k*46).toFixed(1));},

  ratio:function(p,step,loc){var ED=window.ED,G=ED._ratio,bars=ED.$$('#ratioArt .rb'),vals=ED.$$('#ratioArt .rv');
   var k0=step===0?ED.ease(loc*1.6):1,swing=step===2,t=1;
   if(swing)t=loc<.2?1-ED.ease(loc/.2):ED.ease((loc-.2)/.6);
   G.rows.forEach(function(r,i){var v=r[2],lbl=ED.fmt(r[2],r[2]<10?1:0),op=1;
    if(swing){if(r[1]){v=Math.pow(10,ED.lerp(LOG(r[1]),LOG(r[2]),t));lbl=t<.5?ED.fmt(r[1])+' in January':ED.fmt(r[2])+' in October';}else op=.3;}
    var w=G.BW*LOG(Math.max(1,v))/G.MX*k0;bars[i].setAttribute('width',Math.max(0,w).toFixed(1));bars[i].setAttribute('opacity',op);
    var inside=w>300;vals[i].setAttribute('x',(G.X0+(inside?w-10:w+8)).toFixed(1));vals[i].setAttribute('text-anchor',inside?'end':'start');vals[i].style.fill=inside?(i===0?'#171602':ED.Y):'';vals[i].textContent=k0>.6?lbl:'';vals[i].setAttribute('opacity',op);});
   ED.$('#rMonth').textContent=swing&&t<.5?'JANUARY 2026':'OCTOBER 2026';
   var b=step===1?ED.ease(loc*1.6):step>1?1:0;ED.$('#rBand').setAttribute('opacity',(.25+.75*Math.min(1,step)).toFixed(2));ED.$('#rBandF').setAttribute('width',(550*.573*b).toFixed(1));ED.$('#rBandT').textContent=b>.3?'57.3% machines':'';},

  cache:function(p,step,loc){var ED=window.ED,a=step===0?ED.ease(loc*1.5):1;
   ED.$$('#cacheArt .rd').forEach(function(r,i){r.setAttribute('stroke-dashoffset',(1-ED.clamp(a*1.4-i*.08,0,1)).toFixed(3));});
   ED.$('#cM0f').setAttribute('width',(560*.6*a).toFixed(1));
   var b=step===1?ED.ease(loc*1.5):0;ED.$('#cBot').setAttribute('opacity',step===1?1:0);ED.$('#cArm').setAttribute('stroke-dashoffset',(1-b).toFixed(3));
   ED.$$('#cacheArt .bp').forEach(function(r,i){var on=b*26>i+2;r.setAttribute('fill',on?ED.Y2:'#171602');r.setAttribute('opacity',on?1:.14);});
   ED.$('#cM0').setAttribute('opacity',step===0?1:0);ED.$('#cM1').setAttribute('opacity',step===1?1:0);
   var m=ED.lerp(17.3,32.2,ED.clamp(b*1.3,0,1));ED.$('#cM1f').setAttribute('width',(270*m/100*2).toFixed(1));ED.$('#cM1t').setAttribute('x',(20+270*m/100*2+8).toFixed(1));ED.$('#cM1t').textContent=b<.05?'17.3%':b*1.3>=1?'17.3% → 32.2%':'';},

  bill:function(p,step,loc){var ED=window.ED,G=ED._g,v=1,val,note;
   if(step===0){val='US$'+(4.93*ED.ease(loc*1.6)).toFixed(2);note='per million fetches of a 32 kB page';}
   else if(step===1){v=Math.pow(10,LOG(600)*ED.ease(loc*1.6));val='about 600';note='pages per visitor: the break-even';}
   else{v=600;val='US$'+ED.fmt(Math.round(607000*ED.ease(loc*1.5)/1000)*1000);note='a year, for 1 Gbps of steady bot traffic';}
   ED.$('#gNdl').setAttribute('transform','translate('+G.cx+','+G.cy+') rotate('+(-90+180*LOG(v)/G.GM).toFixed(2)+')');
   ED.$('#gV').textContent=val;ED.$('#gN').textContent=note;
   var z=step===0?0:step===1?ED.clamp(loc*3-.6,0,1):1,bd=step===1?ED.clamp(loc*3-1.6,0,1):step>1?1:0;
   ED.$('#gZone').setAttribute('opacity',(z*.9).toFixed(2));ED.$('#gZt').setAttribute('opacity',z.toFixed(2));ED.$('#gBand').setAttribute('opacity',bd.toFixed(2));ED.$('#gBt').setAttribute('opacity',bd.toFixed(2));
   ED.$('#gArcs').setAttribute('opacity',step===2?.45:1);},

  sign:function(p,step,loc){var ED=window.ED;
   ['#sA','#sB','#sC'].forEach(function(id,i){ED.$(id).setAttribute('opacity',i===step?1:0);});
   var a=step===0?ED.ease(loc*1.6):1;ED.$$('#signArt .sgA').forEach(function(r){r.setAttribute('width',(560*+r.dataset.w*a).toFixed(1));});
   var b=step===1?ED.ease(loc*1.5):step>1?1:0;ED.$$('#signArt .sgB').forEach(function(r){r.setAttribute('width',(560*ED.lerp(+r.dataset.a,+r.dataset.b,b)/100).toFixed(1));});
   var n=step===2?Math.round(1237*ED.ease(loc*1.6)):0,ds=ED.$$('#signArt .sd');if(n!==sN){sN=n;ds.forEach(function(d,i){d.setAttribute('opacity',i<n?1:0);});}},

  twins:function(p,step,loc){var ED=window.ED,t=step===0?ED.eio(ED.clamp(loc*1.4,0,1)):1;
   ED.$('#tA').setAttribute('transform','translate('+ED.lerp(20,175,t).toFixed(1)+',10)');ED.$('#tB').setAttribute('transform','translate('+ED.lerp(330,175,t).toFixed(1)+',10)');
   ED.$('#tStamp').setAttribute('opacity',ED.clamp((t-.92)*14,0,1).toFixed(2));
   var b=step===1?ED.ease(loc*1.6):0;ED.$('#tBar').setAttribute('opacity',step===1?1:0);ED.$('#tBarF').setAttribute('width',(560*.285*b).toFixed(1));},

  found:function(p){var ED=window.ED,t=ED.$('#foundTrack'),max=Math.max(0,t.scrollWidth-t.clientWidth);t.style.transform='translateX('+(-max*ED.eio(ED.clamp(p*1.15-.05,0,1))).toFixed(1)+'px)';
   ED.$$('.card',t).forEach(function(c,i){var d=ED.clamp(p*8-i*.7,0,1);c.style.transform='translateY('+((1-ED.ease(d))*40).toFixed(1)+'px) rotate('+((1-ED.ease(d))*(i%2?2:-2)).toFixed(2)+'deg)';});},

  agent:function(p,step,loc){var ED=window.ED,a=step===0?loc:1;
   ED.$('#aA').setAttribute('opacity',step===0?1:0);ED.$('#aB').setAttribute('opacity',step===1?1:0);
   ED.$$('#agentArt .aT').forEach(function(g,i){var o=ED.clamp(a*4-i*.8,0,1);g.setAttribute('opacity',o.toFixed(2));g.setAttribute('transform','translate('+((1-ED.ease(o))*-30).toFixed(1)+',0)');});
   ED.$$('#agentArt .aP').forEach(function(pth,i){pth.setAttribute('stroke-dashoffset',(1-ED.clamp(a*4-i*.8-.9,0,1)).toFixed(3));});
   ED.$('#aN').textContent=step===1?Math.round(30*ED.ease(loc*1.6)):'0';},

  owners:function(p,step,loc){var ED=window.ED,a=step===0?ED.ease(loc*1.6):1;
   ED.$('#oA').setAttribute('opacity',step===0?1:0);ED.$('#oB').setAttribute('opacity',step===1?1:0);
   var vals=ED.$$('#ownersArt .oVal');ED.$$('#ownersArt .oBar').forEach(function(r,i){var h=+r.dataset.v*5*a;r.setAttribute('height',h.toFixed(1));r.setAttribute('y',(320-h).toFixed(1));vals[i].setAttribute('y',(320-h+40).toFixed(1));vals[i].textContent=a>.7?r.dataset.v+'%':'';});
   var b=step===1?loc:0;ED.$$('#ownersArt .oI').forEach(function(g,i){var o=ED.clamp(b*4-i*.7,0,1);g.setAttribute('opacity',o.toFixed(2));g.setAttribute('transform','translate(0,'+((1-ED.ease(o))*24).toFixed(1)+')');});
   ED.$('#oZ').setAttribute('opacity',ED.clamp(b*4-2.6,0,1).toFixed(2));},

  compact:function(p){var ED=window.ED,t=ED.$('#compactTrack'),max=Math.max(0,t.scrollWidth-t.clientWidth);t.style.transform='translateX('+(-max*ED.eio(ED.clamp(p*1.15-.05,0,1))).toFixed(1)+'px)';
   ED.$$('.card',t).forEach(function(c,i){var d=ED.clamp(p*4-i*.6,0,1);c.style.transform='translateY('+((1-ED.ease(d))*40).toFixed(1)+'px) rotate('+((1-ED.ease(d))*(i%2?2:-2)).toFixed(2)+'deg)';});}
 }
};
})();
