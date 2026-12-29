/* Medição de visitas do portfólio (Google Analytics, sem cookies e sem anúncios).
   Abrir qualquer página com ?eu=1 faz este aparelho deixar de ser contado (?eu=0 volta a contar). */
(function(){
  var ID='G-XNYC9RQFFL';
  try{
    var eu=new URL(location).searchParams.get('eu');
    if(eu==='1')localStorage.setItem('naoContar','1');
    if(eu==='0')localStorage.removeItem('naoContar');
    if(localStorage.getItem('naoContar')==='1')return;
  }catch(e){}

  // Número aleatório que só vale enquanto a aba está aberta (não identifica a pessoa)
  var cid,sid,seq=0,nova=false;
  try{cid=sessionStorage.getItem('v_c');sid=sessionStorage.getItem('v_s')}catch(e){}
  if(!cid||!sid){
    nova=true;sid=String(Math.floor(Date.now()/1000));
    cid=Math.floor(Math.random()*2147483647)+'.'+sid;
    try{sessionStorage.setItem('v_c',cid);sessionStorage.setItem('v_s',sid)}catch(e){}
  }
  var pid=String(Date.now())+Math.floor(Math.random()*1000);

  // Tempo com a página realmente aberta na frente da pessoa
  var acum=0,desde=document.hidden?0:Date.now();
  function tempo(){var t=acum+(desde?Date.now()-desde:0);acum=0;desde=document.hidden?0:Date.now();return t}

  // Envio direto ao Google Analytics: o programa oficial (gtag.js) grava cookies mesmo quando desligado
  var agora={};
  function envia(n){
    var q={v:2,tid:ID,cid:cid,sid:sid,sct:1,seg:1,_p:pid,_s:++seq,_z:'fetch',npa:1,dma_cps:'-',ul:(navigator.language||'').toLowerCase(),
      sr:screen.width+'x'+screen.height,dl:agora.page_location,dt:agora.page_title,en:n,_et:tempo()};
    if(document.referrer)q.dr=document.referrer;
    if(nova&&n==='page_view'){q._fv=1;q._ss=1;nova=false}
    var u='https://www.google-analytics.com/g/collect?'+new URLSearchParams(q);
    try{if(navigator.sendBeacon&&navigator.sendBeacon(u))return}catch(e){}
    try{fetch(u,{method:'POST',mode:'no-cors',keepalive:true})}catch(e){}
  }
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){if(desde){acum+=Date.now()-desde;desde=0}if(acum>1000)envia('user_engagement')}
    else desde=Date.now();
  });

  var PG={videos:'Vídeos',print:'Impressos','social-media':'Redes sociais',presentations:'Apresentações'};
  var part=location.pathname.replace(/\/index\.html$/,'/').split('/')[2]||'';
  var base={page_title:'Portfólio · '+(PG[part]||'Página inicial'),page_location:location.href};
  function pagina(p){if(agora.page_title&&acum+(desde?Date.now()-desde:0)>1000)envia('user_engagement');agora=p;envia('page_view')}
  function nome(t){return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'')}
  function ev(n){envia(nome(n).slice(0,40).replace(/_+$/,''))}
  pagina(base);

  // Projeto aberto conta como página própria: "Projeto · Nome"
  var modal=document.getElementById('modal');
  if(modal){
    var antes=null;
    new MutationObserver(function(){
      var id=null;try{id=modal.hidden?null:cur}catch(e){}
      if(id===antes)return;antes=id;
      if(!id){envia('user_engagement');agora=base;return}
      var it=null;try{it=ITEMS.find(function(x){return x.slug===id})}catch(e){}
      pagina({page_title:'Projeto · '+((it&&it.tp)||id),page_location:location.origin+'/portfolio/projeto/'+id});
    }).observe(modal,{attributes:true,attributeFilter:['hidden']});
  }

  // Partes da página que ficaram no meio da tela por pelo menos 1,5 s (uma vez por visita à página)
  var vistos={},rel=new Map();
  var SEC={results:'resultados',services:'servicos',ads:'anuncios',work:'trabalhos',sites:'sites',process:'processo',testimonials:'depoimentos',about:'sobre',contact:'contato'};
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      clearTimeout(rel.get(e.target));
      var n=e.target.dataset.visita;
      if(e.isIntersecting&&!vistos[n])rel.set(e.target,setTimeout(function(){if(!vistos[n]&&!document.hidden){vistos[n]=1;ev('viu_'+n)}},1500));
    })},{rootMargin:'-45% 0px -45% 0px'});
    Object.keys(SEC).forEach(function(i){var el=document.getElementById(i);if(el){el.dataset.visita=SEC[i];io.observe(el)}});
    var olhar=function(){
      document.querySelectorAll('section.block').forEach(function(el,i){
        if(el.dataset.visita)return;
        var t='';try{t=P.blocks[i].title.pt}catch(e){t=(el.querySelector('h2')||{}).textContent||('bloco_'+i)}
        el.dataset.visita=nome(t);io.observe(el);
      });
    };
    olhar();
    var bl=document.getElementById('blocks');if(bl)new MutationObserver(olhar).observe(bl,{childList:true});
  }

  // Cliques em contato, sites e peças
  document.addEventListener('click',function(e){
    if(!e.target.closest)return;
    if(e.target.closest('.pc,.pc2')){ev('ampliou_peca');return}
    var a=e.target.closest('a[href]');if(!a)return;var h=a.href;
    if(/^mailto:/.test(h))ev('contato_email');
    else if(/wa\.me|whatsapp/.test(h))ev('contato_whatsapp');
    else if(/linkedin\.com/.test(h))ev('contato_linkedin');
    else if(/instagram\.com/.test(h))ev('contato_instagram');
    else if(/\.pdf(\?|$)/.test(h))ev('abriu_pdf_'+h.split('/').pop().replace(/\.pdf.*$/,''));
    else if(a.classList.contains('scard')){var t=a.querySelector('h3');ev('abriu_site_'+(t?t.textContent:h))}
  },true);

  // Vídeo que a pessoa deu play (os do Instagram não dá para medir)
  var tocou={};
  document.addEventListener('play',function(e){
    var v=e.target;if(!v||v.tagName!=='VIDEO')return;
    var n=(v.currentSrc||v.src||'').split('/').pop().replace(/\.\w+(\?.*)?$/,'');
    if(!n||tocou[n])return;tocou[n]=1;ev('video_'+n);
  },true);
})();
