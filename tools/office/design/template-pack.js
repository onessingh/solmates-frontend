/* Solmates Design Studio template packs.
   Merges the 132 trending templates + 2,200 compact-pack templates + 100 animated Reels
   (22 categories x 100) into the gallery without modifying the compiled
   app. Pack rows are expanded here into full editable template objects
   with generated SVG thumbnails, so the data file stays ~185 KB. */
(function () {
  var orig = window.fetch;
  if (!orig) return;
  var PALETTES = [
    ["#111827","#F59E0B","#FFFFFF"],["#FFF7ED","#EA580C","#1F2937"],["#0F766E","#FDE68A","#FFFFFF"],["#FDF2F8","#DB2777","#831843"],
    ["#1E3A8A","#93C5FD","#FFFFFF"],["#FEFCE8","#16A34A","#14532D"],["#581C87","#F0ABFC","#FFFFFF"],["#FFFFFF","#111827","#111827"],
    ["#7C2D12","#FDBA74","#FFF7ED"],["#082F49","#38BDF8","#FFFFFF"],["#FCE7F3","#7C3AED","#3B0764"],["#052E16","#4ADE80","#FFFFFF"],
    ["#FFFBEB","#D97706","#78350F"],["#312E81","#FBBF24","#FFFFFF"],["#ECFDF5","#059669","#064E3B"],["#450A0A","#FCA5A5","#FFFFFF"],
    ["#F0F9FF","#0284C7","#0C4A6E"],["#701A75","#FDE68A","#FFFFFF"],["#FAFAF9","#B45309","#292524"],["#022C22","#2DD4BF","#FFFFFF"],
    ["#FFF1F2","#E11D48","#881337"],["#172554","#60A5FA","#FFFFFF"],["#F7FEE7","#65A30D","#365314"],["#3B0764","#C084FC","#FFFFFF"],
    ["#FEF3C7","#B91C1C","#7F1D1D"],["#0C4A6E","#FDE68A","#FFFFFF"],["#FDF4FF","#A21CAF","#701A75"],["#1C1917","#E7E5E4","#FFFFFF"],
    ["#ECFEFF","#0891B2","#164E63"],["#4A044E","#F9A8D4","#FFFFFF"],["#FFEDD5","#9A3412","#431407"],["#14532D","#FDE68A","#FFFFFF"]
  ];
  var FONTS = ["Poppins","Anton","Playfair Display","Space Grotesk","Bebas Neue","Inter","Montserrat","Oswald","Merriweather","Archivo Black","DM Sans","Libre Baskerville"];
  function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
  function slug(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
  function svgUri(svg){return "data:image/svg+xml;base64,"+btoa(unescape(encodeURIComponent(svg)));}
  function shape(kind,w,h,color){
    var body;
    if(kind==="circle")body='<circle cx="'+w/2+'" cy="'+h/2+'" r="'+Math.min(w,h)/2+'" fill="'+color+'"/>';
    else if(kind==="pill")body='<rect width="'+w+'" height="'+h+'" rx="'+h/2+'" fill="'+color+'"/>';
    else if(kind==="ring")body='<circle cx="'+w/2+'" cy="'+h/2+'" r="'+(Math.min(w,h)/2-14)+'" fill="none" stroke="'+color+'" stroke-width="26"/>';
    else if(kind==="blob")body='<path d="M'+w*.5+' 0 C'+w+' '+h*.1+' '+w+' '+h*.7+' '+w*.62+' '+h+' C'+w*.3+' '+h+' 0 '+h*.8+' 0 '+h*.45+' C0 '+h*.15+' '+w*.2+' 0 '+w*.5+' 0 Z" fill="'+color+'"/>';
    else if(kind==="triangle")body='<path d="M0 '+h+' L'+w+' '+h+' L'+w+' 0 Z" fill="'+color+'"/>';
    else if(kind==="arch")body='<path d="M0 '+h+' L0 '+w/2+' A'+w/2+' '+w/2+' 0 0 1 '+w+' '+w/2+' L'+w+' '+h+' Z" fill="'+color+'"/>';
    else if(kind==="dots"){var d="";for(var r=0;r<4;r++)for(var c=0;c<6;c++)d+='<circle cx="'+(30+c*(w-60)/5)+'" cy="'+(30+r*(h-60)/3)+'" r="13" fill="'+color+'"/>';body=d;}
    else if(kind==="stripes"){var s="";for(var i=0;i<7;i++)s+='<rect x="'+(i*w/7)+'" width="'+(w/14)+'" height="'+h+'" fill="'+color+'"/>';body=s;}
    else if(kind==="frame")body='<rect x="16" y="16" width="'+(w-32)+'" height="'+(h-32)+'" rx="30" fill="none" stroke="'+color+'" stroke-width="10"/>';
    else body='<rect width="'+w+'" height="'+h+'" rx="36" fill="'+color+'"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>';
  }
  function img(id,kind,w,h,left,top,opacity,angle){
    return {id:id,type:"StaticImage",left:left,top:top,width:w,height:h,scaleX:1,scaleY:1,opacity:opacity==null?1:opacity,angle:angle||0,flipX:false,flipY:false,skewX:0,skewY:0,originX:"left",originY:"top",metadata:{src:svgUri(shape(kind,Math.round(w),Math.round(h),arguments[8]||"#000000")),cropX:0,cropY:0}};
  }
  function text(id,t,left,top,w,size,fill,font,align,weight,spacing){
    var lines=String(t).split("\n").length;
    return {id:id,type:"StaticText",left:left,top:top,width:w,height:Math.round(size*1.25*lines),scaleX:1,scaleY:1,opacity:1,angle:0,flipX:false,flipY:false,skewX:0,skewY:0,originX:"left",originY:"top",metadata:{text:t,fill:fill,fontFamily:font,fontSize:size,fontWeight:weight||700,fontStyle:"normal",textAlign:align||"left",charSpacing:spacing||0,lineheight:1.16}};
  }
  function expand(pack){
    var out=[];
    for(var n=0;n<pack.items.length;n++){
      var row=pack.items[n],cat=pack.cats[row[0]];
      var catName=cat[0],w=cat[1],h=cat[2],kw=cat[3];
      var name=row[1],title=row[2],sub=row[3],cta=row[4];
      var pal=PALETTES[(n*7+row[0]*3)%PALETTES.length],bg=pal[0],acc=pal[1],fg=pal[2];
      var font=FONTS[(n*5+row[0])%FONTS.length],layout=n%20;
      var u=Math.min(w,h)/1080,id="sol-pack-"+slug(catName)+"-"+(Math.floor(n/1)%100+1)+"-"+slug(name);
      var oid=function(k){return id+"-"+k;};
      var longest=Math.max.apply(null,title.split("\n").map(function(x){return x.length;}));
      var ts=Math.round((longest<=7?132:longest<=10?112:longest<=13?94:80)*u);
      if(catName==="Business Card"||catName==="Logo")ts=Math.round(ts*.82);
      if(catName==="Logo")ts=Math.round(210*u);
      var ss=Math.max(22,Math.round(36*u)),cs=Math.max(20,Math.round(30*u)),es=Math.max(18,Math.round(24*u));
      var objs=[{id:oid("bg"),type:"Background",left:0,top:0,width:w,height:h,scaleX:1,scaleY:1,opacity:1,angle:0,flipX:false,flipY:false,skewX:0,skewY:0,originX:"left",originY:"top",metadata:{fill:bg,width:w,height:h}}];
      var align="left",x=90*u,tw=w-180*u,ty=h*.30;
      if(layout%4===1){align="center";x=70*u;tw=w-140*u;}
      if(layout%4===3){align="right";x=110*u;tw=w-200*u;}
      /* 20 layout archetypes: decorative shape system varies per layout */
      var L=layout;
      if(L===0){objs.push(img(oid("s1"),"circle",420*u,420*u,w-300*u,-140*u,.9,0,acc));objs.push(img(oid("s2"),"ring",260*u,260*u,-90*u,h-210*u,.55,0,acc));}
      else if(L===1){objs.push(img(oid("s1"),"blob",620*u,620*u,w/2-310*u,-260*u,.85,0,acc));objs.push(img(oid("s2"),"circle",300*u,300*u,w-190*u,h-210*u,.5,0,acc));}
      else if(L===2){objs.push(img(oid("s1"),"rect",w,h*.34,0,h*.66,1,0,acc));objs.push(img(oid("s2"),"circle",360*u,360*u,w-260*u,60*u,.35,0,acc));}
      else if(L===3){objs.push(img(oid("s1"),"rect",w*.84,h*.62,w*.08,h*.19,.16,0,acc));objs.push(img(oid("s2"),"ring",300*u,300*u,w-220*u,-110*u,.8,0,acc));}
      else if(L===4){objs.push(img(oid("s1"),"rect",w*.16,h,0,0,1,0,acc));objs.push(img(oid("s2"),"circle",280*u,280*u,w-200*u,h-220*u,.45,0,acc));x=w*.24;tw=w-x-70*u;align="left";}
      else if(L===5){objs.push(img(oid("s1"),"rect",w*.22,14*u,90*u,110*u,1,0,acc));objs.push(img(oid("s2"),"rect",w*.22,14*u,w-90*u-w*.22,h-130*u,1,0,acc));}
      else if(L===6){objs.push(img(oid("s1"),"arch",w*.72,h*.58,w*.14,h*.10,.22,0,acc));objs.push(img(oid("s2"),"dots",360*u,240*u,w-390*u,70*u,.8,0,acc));align="center";x=70*u;tw=w-140*u;}
      else if(L===7){objs.push(img(oid("s1"),"triangle",w*.55,h*.42,w*.45,0,.9,0,acc));objs.push(img(oid("s2"),"circle",240*u,240*u,60*u,h-280*u,.5,0,acc));}
      else if(L===8){objs.push(img(oid("s1"),"stripes",w*.5,180*u,0,0,.85,0,acc));objs.push(img(oid("s2"),"ring",340*u,340*u,w-260*u,h-300*u,.6,0,acc));ty=h*.34;}
      else if(L===9){objs.push(img(oid("s1"),"frame",w,h,0,0,.9,0,acc));align="center";x=90*u;tw=w-180*u;}
      else if(L===10){objs.push(img(oid("s1"),"circle",w*.9,w*.9,w*.05,h-w*.72,.18,0,acc));objs.push(img(oid("s2"),"pill",300*u,54*u,w/2-150*u,86*u,1,0,acc));align="center";x=70*u;tw=w-140*u;ty=h*.24;}
      else if(L===11){objs.push(img(oid("s1"),"rect",w,h*.16,0,0,1,0,acc));objs.push(img(oid("s2"),"rect",w,h*.16,0,h*.84,1,0,acc));ty=h*.32;}
      else if(L===12){objs.push(img(oid("s1"),"blob",520*u,520*u,-180*u,h*.42,.8,0,acc));objs.push(img(oid("s2"),"dots",330*u,220*u,70*u,80*u,.75,0,acc));}
      else if(L===13){objs.push(img(oid("s1"),"rect",w*.62,h*.5,w*.38,0,.92,0,acc));objs.push(img(oid("s2"),"circle",220*u,220*u,70*u,h-290*u,.55,0,acc));}
      else if(L===14){objs.push(img(oid("s1"),"ring",560*u,560*u,w/2-280*u,h*.12,.5,0,acc));align="center";x=70*u;tw=w-140*u;ty=h*.34;}
      else if(L===15){objs.push(img(oid("s1"),"rect",w*1.2,150*u,-w*.1,h*.58,.9,-6,acc));objs.push(img(oid("s2"),"circle",260*u,260*u,w-210*u,70*u,.55,0,acc));ty=h*.22;}
      else if(L===16){objs.push(img(oid("s1"),"arch",w*.5,h*.72,w*.25,h*.14,.16,0,acc));objs.push(img(oid("s2"),"pill",220*u,44*u,90*u,h-170*u,1,0,acc));}
      else if(L===17){objs.push(img(oid("s1"),"dots",420*u,280*u,-40*u,h-330*u,.7,0,acc));objs.push(img(oid("s2"),"triangle",w*.4,h*.3,0,0,.85,180,acc));}
      else if(L===18){objs.push(img(oid("s1"),"rect",w*.84,10*u,w*.08,h*.20,1,0,acc));objs.push(img(oid("s2"),"rect",w*.84,10*u,w*.08,h*.80,1,0,acc));align="center";x=80*u;tw=w-160*u;ty=h*.32;}
      else{objs.push(img(oid("s1"),"circle",380*u,380*u,-150*u,-150*u,.9,0,acc));objs.push(img(oid("s2"),"blob",460*u,460*u,w-330*u,h-360*u,.75,0,acc));}
      var eyeY=Math.max(70*u,ty-120*u);
      objs.push(text(oid("eye"),catName.toUpperCase(),x,eyeY,tw,es,acc,"Inter",align,700,220));
      objs.push(text(oid("title"),title,x,ty,tw,ts,fg,font,align,800));
      var titleLines=title.split("\n").length;
      objs.push(text(oid("sub"),sub,x,ty+ts*1.25*titleLines+34*u,tw,ss,fg,"Inter",align,400));
      var pillW=Math.max(340*u,Math.min(560*u,cta.length*24*u+90*u));
      var pillX=align==="center"?w/2-pillW/2:align==="right"?w-90*u-pillW:x;
      if(L===4)pillX=x;
      objs.push(img(oid("pill"),"pill",pillW,92*u,pillX,h-190*u,1,0,acc));
      objs.push(text(oid("cta"),cta,pillX+16*u,h-190*u+26*u,pillW-32*u,cs,bg==="#FFFFFF"?"#FFFFFF":bg,"Inter","center",800,50));
      var doc={version:"5.3.0",objects:objs,background:{type:"color",value:bg},frame:{width:w,height:h}};
      var lines=title.split("\n");
      var tspans=lines.map(function(l,i){return '<tspan x="50%" dy="'+(i===0?0:1.12)+'em">'+esc(l)+"</tspan>";}).join("");
      var thumb='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="'+Math.round(400*h/w)+'" viewBox="0 0 '+w+" "+h+'"><rect width="'+w+'" height="'+h+'" fill="'+bg+'"/><circle cx="'+w*.88+'" cy="'+h*.08+'" r="'+Math.min(w,h)*.24+'" fill="'+acc+'" opacity="0.9"/><circle cx="'+w*.06+'" cy="'+h*.94+'" r="'+Math.min(w,h)*.16+'" fill="'+acc+'" opacity="0.45"/><text x="50%" y="'+h*.16+'" font-family="Arial" font-size="'+Math.max(20,Math.round(26*u))+'" font-weight="700" letter-spacing="4" fill="'+acc+'" text-anchor="middle">'+esc(catName.toUpperCase())+'</text><text x="50%" y="'+h*.40+'" font-family="Arial Black,Arial" font-size="'+ts+'" font-weight="800" fill="'+fg+'" text-anchor="middle">'+tspans+'</text><text x="50%" y="'+(h*.40+ts*2.6)+'" font-family="Arial" font-size="'+ss+'" fill="'+fg+'" text-anchor="middle">'+esc(sub)+'</text><rect x="'+(w/2-pillW/2)+'" y="'+(h-190*u)+'" width="'+pillW+'" height="'+92*u+'" rx="'+46*u+'" fill="'+acc+'"/><text x="50%" y="'+(h-190*u+58*u)+'" font-family="Arial" font-size="'+cs+'" font-weight="800" fill="'+bg+'" text-anchor="middle">'+esc(cta)+"</text></svg>";
      out.push({id:id,name:name+" — "+catName,category:catName,width:w,height:h,thumbnailUrl:svgUri(thumb),isTemplate:true,isPro:false,keywords:kw+" "+name.toLowerCase(),json:JSON.stringify(doc)});
      if(catName==="Reels Cover"){
        /* Animated twin in the studio's native Reels & Video format:
           timelineStart/timelineDuration + anim presets on each object,
           exactly like the built-in vid-reel templates. Exports to MP4. */
        var inPresets=["rise","pop","slide","zoom","bounce","fly","drop","tumble"];
        var emph=["pulse","bob","breathe","wobble","tada"];
        var total=6,objs2=JSON.parse(JSON.stringify(doc.objects));
        objs2.forEach(function(o,k){
          if(o.type==="Background")return;
          var start=Math.min(0.15*k,1.2);
          o.metadata.id=id+"-anim-"+k;
          o.metadata.timelineStart=start;
          o.metadata.timelineDuration=total-start;
          o.metadata.anim={version:1,
            "in":{preset:inPresets[(n+k)%inPresets.length],duration:0.75,easing:"easeOutCubic",direction:["up","left","right","down"][(n+k)%4]},
            out:{preset:"fade",duration:0.4,easing:"easeIn"}};
          if(o.type==="StaticImage")o.metadata.anim.emphasis={preset:emph[(n+k)%emph.length],duration:2.6,easing:"easeInOut",intensity:0.55};
          if(o.id===oid("title"))o.metadata.anim.text={preset:n%2?"typewriter":"word",duration:1.6,easing:"linear"};
        });
        out.push({id:"sol-reel-"+slug(name),name:name+" Animated Reel",category:"Reels & Video",width:w,height:h,thumbnailUrl:svgUri(thumb),isTemplate:true,isVideoTemplate:true,isPro:false,keywords:kw+" animated video reel motion "+name.toLowerCase(),json:JSON.stringify({version:"4.5.1",objects:objs2})});
      }
    }
    return out;
  }
  window.fetch=function(input,init){
    var url=typeof input==="string"?input:(input&&input.url)||"";
    if(url.indexOf("/data/template.json")===-1)return orig.apply(this,arguments);
    var args=arguments;
    return orig.apply(this,args).then(function(res){
      return res.clone().json().then(function(main){
        return Promise.all([
          orig("/tools/office/design/data/trending-templates.json?v=1").then(function(r){return r.json();}).catch(function(){return {data:[]};}),
          orig("/tools/office/design/data/template-pack-v2.json?v=2").then(function(r){return r.json();}).then(expand).catch(function(){return [];})
        ]).then(function(parts){
          /* Premium first, similar/generated last:
             1) handcrafted trending pack, 2) built-in gallery,
             3) generated compact pack (milte-julte) at the bottom.
             Each tier is round-robined by category so near-duplicate
             designs never sit side by side; category/search views keep
             this order, so premium shows first there too. */
          function diversify(list){
            var byCat={},order=[];
            (list||[]).forEach(function(t){
              var c=(t&&t.category)||"Other";
              if(!byCat[c]){byCat[c]=[];order.push(c);}
              byCat[c].push(t);
            });
            var out=[],more=true;
            while(more){more=false;
              order.forEach(function(c){
                if(byCat[c].length){out.push(byCat[c].shift());more=true;}
              });
            }
            return out;
          }
          var merged={data:diversify(parts[0].data||[])
            .concat(diversify(main.data||[]))
            .concat(diversify(parts[1]))};
          return new Response(JSON.stringify(merged),{status:200,headers:{"Content-Type":"application/json"}});
        });
      }).catch(function(){return res;});
    });
  };
})();
