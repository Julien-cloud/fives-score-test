const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let data={players:[],matches:[]},db,cloud=false,user,goalsReady=true,assistsReady=true,videoReady=true,futReady=true,settingsReady=true,predictionReady=true,kickoffReady=true,shirtsReady=true,reservationReady=true,addressReady=true,compositionModeReady=true,externalReady=true,appSettings={mystery_mode:false,composer_for_visitors:false},matchDraft={A:[],B:[],externals:{}},editingMatchId=null,composeSheet=[],composeManual={A:[],B:[]},composeMode='fair',playerLayout='cards',rankingSort='points',language='fr',leagues=[],activeLeagueId=null,allPlayers=[],liveMatchId=null,liveStartedAt=null,liveClockInterval=null,liveFouls={A:0,B:0},pendingLiveGoal=null,pendingLiveAssist=null,privatePlayerIndices=new Map(),externalPlayers=new Map(),composerExternalKeys=new Set();
const cfg=()=>window.FIVES_SUPABASE_CONFIG,admins=()=>window.FIVES_ADMIN_EMAILS||[],isAdminEmail=e=>admins().includes((e||'').toLowerCase());
const esc=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const translations={fr:{heroTitle:'Les stats du terrain.',heroSubtitle:'Chaque match compte. Qui soulèvera les trophées ?',ranking:'Classement',matches:'Matchs',players:'Joueurs',compose:'Composer',trophyRace:'Course aux trophées',generalRanking:'Classement général',sortBy:'Trier par',player:'Joueur',goals:'Buts',assistsShort:'Passes dé.',goalDifference:'Différence de buts',settings:'PARAMÈTRES',preferences:'Préférences',darkMode:'Mode sombre',darkModeHint:'Adapter l’interface pour un affichage nocturne.',language:'Langue',languageHint:'Choisir la langue de l’interface.',mysteryMode:'Mode mystère',mysteryHint:'Masquer les résultats numériques aux visiteurs.',administration:'ADMINISTRATION',pointsLeader:'Leader aux points',winLeader:'Meilleur taux de victoire',topScorer:'Meilleur buteur',singleMatchScorer:'Record de buts sur un match',topAssister:'Meilleur passeur',singleMatchAssister:'Record de passes sur un match',seasonMvp:'MVP de la saison',attendance:'Plus assidu',viewTop:'Voir le top 3 →',noMatch:'Aucun match',noGoal:'Aucun but',noAssist:'Aucune passe',mystery:'Mystère',injured:'Blessé',assists:'passes décisives',history:'HISTORIQUE',theMatches:'Les matchs',add:'+ Ajouter',squad:"L’EFFECTIF",thePlayers:'Les joueurs',addPlayer:'+ Joueur',playerCards:'Fiches joueurs',profileAnalysis:'Analyse des profils',distribution:'RÉPARTITION',squadProfiles:"Profils de l’effectif",filter:'Filtrer',nextMatch:'PROCHAIN MATCH',composeTeams:'Composer les équipes',mobileHint:'Astuce mobile : touche un joueur pour le déplacer.',compositionStyle:'STYLE DE COMPOSITION',bench:'Banc',matchSheet:'Feuille de match',fairMode:'Impartial ⚖️',fairHint:'Équilibre optimisé',boldMode:'Audacieux 🌶️',boldHint:'Deux associations pimentées',randomMode:'Aléatoire 🎲',randomHint:'100 % hasard',manualMode:'Mode Manuel ✋',manualHint:'Compose les deux équipes',generateTeams:'Générer les équipes',newItem:'NOUVEL ÉLÉMENT',newPlayer:'Ajouter un joueur',firstName:'Prénom',lastNameOptional:'Nom (facultatif)',avatarUrl:'Photo de profil (URL)',profile:'Profil',addToSquad:"Ajouter à l’effectif",newMatch:'NOUVEAU MATCH',saveResult:'Enregistrer le résultat',stepTeams:'1 · Équipes',stepResult:'2 · Résultat',availablePlayers:'Joueurs disponibles',dragHint:'Glisse les joueurs ou touche-les pour les déplacer.',continueScore:'Continuer vers le score',motm:'Homme du match (facultatif)',back:'Retour',saveMatch:'Enregistrer le match'},en:{heroTitle:'Stats from the pitch.',heroSubtitle:'Every match matters. Who will lift the trophies?',ranking:'Standings',matches:'Matches',players:'Players',compose:'Compose',trophyRace:'Trophy race',generalRanking:'Overall standings',sortBy:'Sort by',player:'Player',goals:'Goals',assistsShort:'Assists',goalDifference:'Goal difference',settings:'SETTINGS',preferences:'Preferences',darkMode:'Dark mode',darkModeHint:'Use a darker interface for night viewing.',language:'Language',languageHint:'Choose the interface language.',mysteryMode:'Mystery mode',mysteryHint:'Hide numerical player results from visitors.',administration:'ADMINISTRATION',pointsLeader:'Points leader',winLeader:'Best win rate',topScorer:'Top scorer',singleMatchScorer:'Goals in one match record',topAssister:'Top assister',singleMatchAssister:'Assists in one match record',seasonMvp:'Season MVP',attendance:'Most appearances',viewTop:'View top 3 →',noMatch:'No match',noGoal:'No goal',noAssist:'No assist',mystery:'Mystery',injured:'Injured',assists:'assists',history:'HISTORY',theMatches:'Matches',add:'+ Add',squad:'THE SQUAD',thePlayers:'Players',addPlayer:'+ Player',playerCards:'Player cards',profileAnalysis:'Profile analysis',distribution:'DISTRIBUTION',squadProfiles:'Squad profiles',filter:'Filter',nextMatch:'NEXT MATCH',composeTeams:'Compose teams',mobileHint:'Mobile tip: tap a player to move them.',compositionStyle:'COMPOSITION STYLE',bench:'Bench',matchSheet:'Match sheet',fairMode:'Fair ⚖️',fairHint:'Optimised balance',boldMode:'Bold 🌶️',boldHint:'Two spicy pairings',randomMode:'Random 🎲',randomHint:'100% random',manualMode:'Manual Mode ✋',manualHint:'Build both teams',generateTeams:'Generate teams',newItem:'NEW ITEM',newPlayer:'Add a player',firstName:'First name',lastNameOptional:'Last name (optional)',avatarUrl:'Profile picture (URL)',profile:'Profile',addToSquad:'Add to squad',newMatch:'NEW MATCH',saveResult:'Save the result',stepTeams:'1 · Teams',stepResult:'2 · Result',availablePlayers:'Available players',dragHint:'Drag or tap players to move them.',continueScore:'Continue to score',motm:'Player of the match',back:'Back',saveMatch:'Save match'}};
const tr=key=>({singleMatchScorer:'Record de buts dans un même match',singleMatchAssister:'Record de passes décisives dans un même match'}[key]||translations.fr[key]||key);
Object.assign(translations.fr,{fairHint:'Données, profils et fiabilité équilibrés',boldHint:'Équilibre avec deux duos pimentés',randomHint:'Répartition aléatoire à effectif égal'});
const L=fr=>fr;
function applyLanguage(){document.documentElement.lang='fr';$$('[data-i18n]').forEach(e=>e.textContent=tr(e.dataset.i18n));let profileLabels={all:'Tous les profils',attaque:'Attaquants',defense:'Défenseurs',milieu:'Milieux',gardien:'Gardiens',polyvalent:'Polyvalents'};$$('#profileFilter option').forEach(o=>o.textContent=profileLabels[o.value]);let rankingLabels={points:'Points',rate:'% victoire',goals:'Buts',assists:'Passes dé.',diff:tr('goalDifference')};$$('#rankingSort option').forEach(o=>o.textContent=rankingLabels[o.value]);let playerPositions={polyvalent:'Polyvalent',attaque:'Attaque',milieu:'Milieu',defense:'Défense',gardien:'Gardien'};$$('#playerPosition option').forEach(o=>o.textContent=playerPositions[o.value]);document.title='FIVES LEAGUE'}
const validAvatarUrl=value=>{if(!value)return true;try{return['http:','https:'].includes(new URL(value).protocol)}catch(_){return false}};
const avatarBucket='player-avatars';
let pendingPlayerId=null,pendingAvatarPath=null,pendingPlayerSaved=false;
function validAvatarFile(file){if(!file?.type?.startsWith('image/')){toast('Choisis un fichier image.');return false}if(file.size>5*1024*1024){toast('La photo ne doit pas dépasser 5 Mo.');return false}return true}
async function optimizeAvatar(file){let bitmap=await createImageBitmap(file),size=Math.min(bitmap.width,bitmap.height),sx=(bitmap.width-size)/2,sy=(bitmap.height-size)/2,canvas=document.createElement('canvas');canvas.width=canvas.height=512;canvas.getContext('2d').drawImage(bitmap,sx,sy,size,size,0,0,512,512);bitmap.close?.();let quality=.82,blob;do{blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));quality-=.08}while(blob?.size>200*1024&&quality>=.42);if(!blob)throw new Error('La conversion de la photo a échoué.');return new File([blob],'avatar.webp',{type:'image/webp'})}
function showAvatarPreview(zone,file){let img=zone.querySelector('.avatar-upload-preview'),content=zone.querySelector('div');if(zone.dataset.preview)URL.revokeObjectURL(zone.dataset.preview);zone.dataset.preview=URL.createObjectURL(file);img.src=zone.dataset.preview;img.hidden=false;content.querySelector('b').textContent=file.name;content.querySelector('small').textContent='Photo prête à être utilisée';zone.classList.add('has-file')}
function resetAvatarDrop(zone){if(!zone)return;let img=zone.querySelector('.avatar-upload-preview'),content=zone.querySelector('div'),input=zone.querySelector('input');if(zone.dataset.preview)URL.revokeObjectURL(zone.dataset.preview);delete zone.dataset.preview;img.removeAttribute('src');img.hidden=true;input.value='';content.querySelector('b').textContent='Glisse une photo ici';content.querySelector('small').textContent='ou clique pour la sélectionner · JPG, PNG, WEBP · 5 Mo max.';zone.classList.remove('has-file','uploading')}
function storagePathFromUrl(url){if(!url?.includes(`/storage/v1/object/public/${avatarBucket}/`))return null;try{return decodeURIComponent(new URL(url).pathname.split(`/storage/v1/object/public/${avatarBucket}/`)[1]||'')}catch(_){return null}}
async function uploadAvatar(file,zone,target){if(!cloud||!user)return toast('Connecte-toi en administrateur pour envoyer une photo.');if(!validAvatarFile(file))return;showAvatarPreview(zone,file);zone.classList.add('uploading');let path=zone.dataset.objectPath||`avatars/${crypto.randomUUID()}.webp`,previousPath=storagePathFromUrl(target.value);try{let optimized=await optimizeAvatar(file),r=await db.storage.from(avatarBucket).upload(path,optimized,{cacheControl:'3600',contentType:'image/webp',upsert:true});if(r.error)throw r.error;target.value=`${db.storage.from(avatarBucket).getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;if(previousPath&&previousPath!==path)await db.storage.from(avatarBucket).remove([previousPath]);if(zone.id==='newAvatarDrop')pendingAvatarPath=path;zone.querySelector('small').textContent=`Photo optimisée · ${Math.max(1,Math.round(optimized.size/1024))} Ko`;toast('Photo compressée et envoyée avec succès.')}catch(e){toast(`Envoi impossible : ${e.message}`)}finally{zone.classList.remove('uploading')}}
function bindAvatarDrop(zone,input,target){if(!zone||!input||!target)return;let choose=file=>uploadAvatar(file,zone,target);zone.onclick=e=>{if(e.target!==input)input.click()};zone.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.click()}};input.onchange=()=>input.files[0]&&choose(input.files[0]);zone.ondragover=e=>{e.preventDefault();zone.classList.add('dragging')};zone.ondragleave=()=>zone.classList.remove('dragging');zone.ondrop=e=>{e.preventDefault();zone.classList.remove('dragging');let file=e.dataTransfer.files[0];if(file)choose(file)}}
async function optimizeFutCard(file){let bitmap=await createImageBitmap(file),scale=Math.min(1,700/bitmap.width,900/bitmap.height),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();let quality=.84,blob;do{blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));quality-=.07}while(blob?.size>200*1024&&quality>=.42);if(!blob)throw new Error('La conversion de la carte FUT a échoué.');return new File([blob],'fut-card.webp',{type:'image/webp'})}
async function uploadFutCard(file,zone,target){if(!cloud||!user)return toast('Connecte-toi en administrateur pour envoyer une carte FUT.');if(!futReady)return toast('Exécute d’abord la migration Carte FUT dans Supabase.');if(!validAvatarFile(file))return;showAvatarPreview(zone,file);zone.classList.add('uploading');let path=zone.dataset.objectPath;try{let optimized=await optimizeFutCard(file),r=await db.storage.from(avatarBucket).upload(path,optimized,{cacheControl:'3600',contentType:'image/webp',upsert:true});if(r.error)throw r.error;let url=`${db.storage.from(avatarBucket).getPublicUrl(path).data.publicUrl}?v=${Date.now()}`,saved=await db.from('players').update({fut_card_url:url}).eq('id',zone.dataset.playerId);if(saved.error)throw saved.error;target.value=url;zone.querySelector('small').textContent=`Carte enregistrée · ${Math.max(1,Math.round(optimized.size/1024))} Ko`;toast('Carte FUT compressée et enregistrée.')}catch(e){toast(`Envoi impossible : ${e.message}`)}finally{zone.classList.remove('uploading')}}
function bindFutCardDrop(zone,input,target){if(!zone||!input||!target)return;let choose=file=>uploadFutCard(file,zone,target);zone.onclick=e=>{if(e.target!==input)input.click()};zone.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.click()}};input.onchange=()=>input.files[0]&&choose(input.files[0]);zone.ondragover=e=>{e.preventDefault();zone.classList.add('dragging')};zone.ondragleave=()=>zone.classList.remove('dragging');zone.ondrop=e=>{e.preventDefault();zone.classList.remove('dragging');let file=e.dataTransfer.files[0];if(file)choose(file)}}
const player=n=>externalPlayers.get(n)||data.players.find(p=>p.name===n),isExternal=n=>externalPlayers.has(n),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const playerLabel=p=>[p?.name,p?.last_name].filter(Boolean).join(' ')||'—',labelForName=name=>playerLabel(player(name)||{name});
function youtubeId(value){if(!value)return'';try{let u=new URL(value),host=u.hostname.replace(/^www\./,'');if(host==='youtu.be')return u.pathname.split('/')[1]||'';if(host==='youtube.com'||host==='m.youtube.com'||host==='music.youtube.com'){if(u.pathname==='/watch')return u.searchParams.get('v')||'';let parts=u.pathname.split('/').filter(Boolean);if(['embed','shorts','live'].includes(parts[0]))return parts[1]||''}}catch(_){}return''}
const validYoutubeUrl=value=>!value||/^[\w-]{11}$/.test(youtubeId(value));
const validReservationUrl=value=>{if(!value)return true;try{let url=new URL(value);return value.length<=2048&&url.protocol==='https:'&&!url.username&&!url.password}catch{return false}};
const reservationLink=value=>value&&validReservationUrl(value)?`<a class="reservation-link" href="${esc(value)}" target="_blank" rel="noopener noreferrer">🔗 Lien de Paiement</a>`:'';
const shuffle=a=>{a=[...a];for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const positionMeta={attaque:{label:'Attaquant',color:'#df4b45'},defense:{label:'Défenseur',color:'#397dd4'},milieu:{label:'Milieu',color:'#8b5fc7'},gardien:{label:'Gardien',color:'#e6a328'},polyvalent:{label:'Polyvalent',color:'#ed7a35'}};
const positionLabel=key=>language==='fr'?positionMeta[key||'polyvalent'].label:({attaque:'Attacker',defense:'Defender',milieu:'Midfielder',gardien:'Goalkeeper',polyvalent:'All-rounder'}[key||'polyvalent']);
const infoTexts={points:['Attribution des points','Une victoire rapporte 3 points, un match nul rapporte 1 point et une défaite 0 point. Le classement général est trié par points par défaut, puis départagé par taux de victoire, buts marqués et nombre de matchs.'],matches:['Participations','Nombre total de matchs dans lesquels le joueur figure sur la feuille de match.'],rate:['Taux de victoire','Nombre de victoires divisé par le nombre de participations, multiplié par 100.'],goals:['Buts marqués','Somme des buts attribués à ce joueur dans l’historique de ses matchs.'],assists:['Passes décisives','Somme des passes décisives attribuées à ce joueur dans l’historique de ses matchs.'],topScorerMatches:['Meilleur buteur du match','Nombre de matchs lors desquels le joueur a terminé avec le plus de buts. En cas d’égalité, chaque meilleur buteur est comptabilisé. Aucun titre n’est attribué si personne n’a marqué.'],topAssisterMatches:['Meilleur passeur du match','Nombre de matchs lors desquels le joueur a terminé avec le plus de passes décisives. En cas d’égalité, chaque meilleur passeur est comptabilisé. Aucun titre n’est attribué si aucune passe décisive n’a été enregistrée.'],ppg:['Points par match','Total des points du joueur divisé par son nombre de participations.'],mvp:['MVP','Nombre de fois où le joueur a été désigné homme du match.'],diff:['Différence de buts','Total des buts marqués par ses équipes moins le total des buts encaissés pendant ses participations.'],chance:['Chance de gagner avec ce profil','Estimation fondée sur le taux de victoire, les points par match, la différence de buts et le volume de matchs. Elle devient plus fiable avec davantage de données.'],reliability:['Fiabilité des statistiques','Rouge : moins de 3 matchs, les résultats restent à confirmer. Jaune : de 3 à 6 matchs, la tendance se dessine. Vert : 7 matchs ou plus, la statistique est considérée comme fiable.']};
Object.assign(infoTexts,{contributions:['Contributions décisives','Somme des buts et des passes décisives du joueur.'],contributionsPerMatch:['Contributions par match','Total des buts et passes décisives divisé par le nombre de matchs joués.'],maxContributions:['Record de contributions','Plus grand nombre de buts et passes décisives cumulés par le joueur lors d’un seul match.'],topOffensiveMatches:['Meilleur joueur offensif','Nombre de matchs terminés avec le meilleur cumul de buts et passes décisives. Les ex æquo sont tous comptabilisés si au moins une contribution a été enregistrée.'],unbeaten:['Matchs sans défaite','Nombre de victoires et de matchs nuls disputés par le joueur.'],longestWinStreak:['Meilleure série de victoires','Plus grand nombre de victoires consécutives du joueur. Un match nul ou une défaite interrompt la série.']});
Object.assign(infoTexts,{weightedGoalsPerMatch:['Buts par match pondérés','Moyenne de buts par match ajustée avec quatre matchs de référence fondés sur la moyenne de la ligue. Cette pondération limite les écarts liés à un faible nombre de participations.'],weightedAssistsPerMatch:['Passes par match pondérées','Moyenne de passes décisives par match ajustée avec quatre matchs de référence fondés sur la moyenne de la ligue. Cette pondération limite les écarts liés à un faible nombre de participations.']});
function toast(message) {
  const notification = $('#toast');
  const dialogs = [...document.querySelectorAll('dialog[open]')];
  const dialog = document.activeElement?.closest('dialog[open]') || dialogs.at(-1);
  (dialog || document.body).append(notification);
  notification.textContent = message;
  notification.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => notification.classList.remove('show'), 5000);
}
function admin(msg=true){let ok=cloud?isAdminEmail(user?.email):true;if(!ok&&msg)toast('Cette action est réservée aux administrateurs.');return ok}
function canAccessComposer(){return admin(false)||appSettings.composer_for_visitors===true}
function updateComposerAccess(){let tab=$('.tab[data-page="composer"]');if(tab)tab.hidden=!canAccessComposer();if(cloud&&!appSettings.composerAccessLoaded){appSettings.composerAccessLoaded=true;db.from('app_settings').select('composer_for_visitors').eq('id','global').maybeSingle().then(({data:settings,error})=>{if(error)return console.warn('Réglage Composer indisponible :',error.message);appSettings={...appSettings,...settings};updateComposerAccess()})}}
const indiceOwnerEmail='juliencannoux@yahoo.com';
const canManageIndice=()=>!cloud||(user?.email||'').toLowerCase()===indiceOwnerEmail;
async function loadPrivatePlayerIndices(){privatePlayerIndices=new Map();if(!cloud||!canManageIndice())return;let query=await db.from('player_private_indices').select('player_id,indice');if(query.error){console.warn('Indices privés indisponibles :',query.error.message);return}privatePlayerIndices=new Map((query.data||[]).map(row=>[row.player_id,row.indice]))}
const playerIndice=(id)=>privatePlayerIndices.get(id)??3;
function simplifyIndiceOptions(root=document){root.querySelectorAll?.('#playerIndice,#detailPlayerIndice').forEach(select=>[...select.options].forEach(option=>{if(option.textContent!==option.value)option.textContent=option.value}))}
function syncIndiceFieldAccess(root=document){root.querySelectorAll?.('#playerIndice,#detailPlayerIndice').forEach(select=>{let field=select.closest('label');if(field)field.hidden=!canManageIndice()})}
simplifyIndiceOptions();syncIndiceFieldAccess();new MutationObserver(()=>{simplifyIndiceOptions();syncIndiceFieldAccess()}).observe(document.body,{childList:true,subtree:true});
const mystery=()=>appSettings.mystery_mode&&!admin(false),shown=(value,suffix='')=>mystery()?`••${suffix}`:`${value}${suffix}`;
function stats(){let list=data.players.map(p=>{let s={...p,m:0,w:0,d:0,l:0,motm:0,goals:0,assists:0,maxGoals:0,maxAssists:0,maxContributions:0,topScorerMatches:0,topAssisterMatches:0,topOffensiveMatches:0,longestWinStreak:0,currentWinStreak:0,gf:0,ga:0,recent:[]};[...data.matches].filter(x=>x.result!=='P').sort((a,b)=>a.date.localeCompare(b.date)).forEach(x=>{let t=x.a.includes(p.name)?'A':x.b.includes(p.name)?'B':null;if(!t)return;s.m++;let w=x.result===t,n=x.result==='N',g=+x.goals?.[p.name]||0,a=+x.assists?.[p.name]||0,participants=[...x.a,...x.b],bestGoals=Math.max(0,...participants.map(name=>+x.goals?.[name]||0)),bestAssists=Math.max(0,...participants.map(name=>+x.assists?.[name]||0)),bestOffensive=Math.max(0,...participants.map(name=>(+x.goals?.[name]||0)+(+x.assists?.[name]||0)));w?s.w++:n?s.d++:s.l++;s.currentWinStreak=w?s.currentWinStreak+1:0;s.longestWinStreak=Math.max(s.longestWinStreak,s.currentWinStreak);s.goals+=g;s.assists+=a;s.maxGoals=Math.max(s.maxGoals,g);s.maxAssists=Math.max(s.maxAssists,a);s.maxContributions=Math.max(s.maxContributions,g+a);if(bestGoals>0&&g===bestGoals)s.topScorerMatches++;if(bestAssists>0&&a===bestAssists)s.topAssisterMatches++;if(bestOffensive>0&&g+a===bestOffensive)s.topOffensiveMatches++;s.gf+=t==='A'?+x.scoreA||0:+x.scoreB||0;s.ga+=t==='A'?+x.scoreB||0:+x.scoreA||0;if(x.motm===p.name)s.motm++;s.recent.push(w?'V':n?'N':'D')});s.points=s.w*3+s.d;s.rate=s.m?Math.round(s.w/s.m*100):0;s.drawRate=s.m?Math.round(s.d/s.m*100):0;s.lossRate=s.m?Math.round(s.l/s.m*100):0;s.ppg=s.m?(s.points/s.m).toFixed(2):'0.00';s.contributions=s.goals+s.assists;s.contributionsPerMatch=s.m?(s.contributions/s.m).toFixed(2):'0.00';s.unbeaten=s.w+s.d;s.unbeatenRate=s.m?Math.round(s.unbeaten/s.m*100):0;s.diff=s.gf-s.ga;s.recent=s.recent.slice(-5).reverse();delete s.currentWinStreak;return s});let totalMatches=list.reduce((sum,p)=>sum+p.m,0),leagueRate=totalMatches?list.reduce((sum,p)=>sum+p.w,0)/totalMatches:.5,leagueGoalsRate=totalMatches?list.reduce((sum,p)=>sum+p.goals,0)/totalMatches:0,leagueAssistsRate=totalMatches?list.reduce((sum,p)=>sum+p.assists,0)/totalMatches:0,leaguePointsRate=totalMatches?list.reduce((sum,p)=>sum+p.points,0)/totalMatches:1.5,leagueDiffRate=totalMatches?list.reduce((sum,p)=>sum+p.diff,0)/totalMatches:0,leagueMotmRate=totalMatches?list.reduce((sum,p)=>sum+p.motm,0)/totalMatches:0,priorMatches=4;list.forEach(p=>{p.weightedRate=p.m?Math.round((p.w+priorMatches*leagueRate)/(p.m+priorMatches)*1000)/10:0;p.weightedGoalsPerMatch=p.m?((p.goals+priorMatches*leagueGoalsRate)/(p.m+priorMatches)).toFixed(2):'0.00';p.weightedAssistsPerMatch=p.m?((p.assists+priorMatches*leagueAssistsRate)/(p.m+priorMatches)).toFixed(2):'0.00';p.weightedContributionsPerMatch=p.m?(+p.weightedGoalsPerMatch + +p.weightedAssistsPerMatch).toFixed(2):'0.00';p.weightedPpg=p.m?((p.points+priorMatches*leaguePointsRate)/(p.m+priorMatches)).toFixed(2):'0.00';p.weightedDiffPerMatch=p.m?((p.diff+priorMatches*leagueDiffRate)/(p.m+priorMatches)).toFixed(2):'0.00';p.weightedMotmRate=p.m?((p.motm+priorMatches*leagueMotmRate)/(p.m+priorMatches)*100).toFixed(1):'0.0'});return list}

function predictionPlayerStats(players, matches) {
  const values = new Map(players.map(player => [player.name, {upsetWins:0, winningTeammates:new Set(), allTeammates:new Set(), surpriseScore:0, hatTricks:0}]));
  for (const match of matches) {
    if (!['A','B','N'].includes(match.result)) continue;
    for (const name of new Set([...match.a, ...match.b])) {
      const value = values.get(name);
      if (value && Number(match.goals?.[name]) >= 3) value.hatTricks++;
    }
    for (const team of [match.a, match.b]) {
      for (const name of new Set(team)) {
        const value = values.get(name);
        if (!value) continue;
        for (const teammate of team) {
          if (teammate !== name && !isExternal(teammate)) value.allTeammates.add(teammate);
        }
      }
    }
    if (match.result === 'A' || match.result === 'B') {
      const winners = match.result === 'A' ? match.a : match.b;
      for (const name of new Set(winners)) {
        const value = values.get(name);
        if (!value) continue;
        for (const teammate of winners) {
          if (teammate !== name && !isExternal(teammate)) value.winningTeammates.add(teammate);
        }
      }
    }
    const chance = storedPrediction(match);
    if (chance === null || chance === 50) continue;
    const favorite = chance > 50 ? 'A' : 'B';
    for (const side of ['A','B']) {
      const team = side === 'A' ? match.a : match.b;
      for (const name of new Set(team)) {
        const value = values.get(name);
        if (!value) continue;
        if (side !== favorite && match.result === side) {
          value.upsetWins++;
          value.surpriseScore = Math.max(value.surpriseScore, side === 'A' ? 100 - chance : chance);
        }
      }
    }
  }
  return players.map(player => {
    const value = values.get(player.name);
    const {winningTeammates, allTeammates, ...counts} = value;
    return {...player, ...counts, winningTeammateCount:winningTeammates.size, teammateCount:allTeammates.size, chameleonRate:allTeammates.size ? Math.round(1000 * winningTeammates.size / allTeammates.size) / 10 : 0};
  });
}
function teammateAssociations(name){let pairs=new Map;data.matches.filter(x=>x.result!=='P').forEach(x=>{let side=x.a.includes(name)?'A':x.b.includes(name)?'B':null;if(!side)return;let team=side==='A'?x.a:x.b,w=x.result===side;team.filter(n=>n!==name).forEach(n=>{let r=pairs.get(n)||{games:0,wins:0};r.games++;if(w)r.wins++;pairs.set(n,r)})});const associations = [...pairs].map(([teammate, record]) => ({
  teammate, ...record, rate: Math.round(record.wins / record.games * 100)
}));
const [best, ...otherAssociations] = associations.sort((a, b) => b.rate - a.rate || b.games - a.games);
const [worst] = otherAssociations.sort((a, b) => a.rate - b.rate || b.games - a.games);
return {best, worst};
}
function compositionReliability(playerStats){return clamp((playerStats?.m||0)/10,0,1)}
function indiceRating(indice){return 50+(clamp(Number(indice)||3,1,5)-3)*14}
function compositionRatings(names){
  let all=stats(),lookup=new Map(all.map(item=>[item.name,item])),participants=all.filter(item=>item.m>0),average=(field,fallback=0)=>participants.length?participants.reduce((sum,item)=>sum+(+item[field]||0),0)/participants.length:fallback;
  let league={goals:average('weightedGoalsPerMatch'),assists:average('weightedAssistsPerMatch'),diff:average('weightedDiffPerMatch'),motm:average('weightedMotmRate')};
  return Object.fromEntries(names.map(name=>{
    let s=lookup.get(name),reliability=compositionReliability(s),baseline=indiceRating(playerIndice(s?.id||player(name)?.id));
    if(!s?.m)return [name,clamp(baseline-(s?.injured?6:0),20,86)];
    let win=+s.weightedRate||50,points=clamp((+s.weightedPpg||1.5)/3*100,0,100),attack=clamp(50+((+s.weightedGoalsPerMatch-league.goals)*18)+((+s.weightedAssistsPerMatch-league.assists)*14),20,88),goalDifference=clamp(50+((+s.weightedDiffPerMatch-league.diff)*15),20,82),mvp=clamp(50+((+s.weightedMotmRate-league.motm)*.38),35,78),form=s.recent.length?s.recent.reduce((sum,result)=>sum+(result==='V'?100:result==='N'?50:0),0)/s.recent.length:50;
    let observed=win*.30+points*.24+attack*.18+goalDifference*.13+form*.10+mvp*.05;
    let statWeight=.20+.65*reliability,score=baseline*(1-statWeight)+observed*statWeight;
    return [name,clamp(score-(s.injured?6:0),20,86)];
  }))
}
function strength(name){return compositionRatings([name])[name]??50}
const pos=p=>p==='attaque'?1.2:p==='milieu'?0.35:p==='defense'?-1:p==='gardien'?-1.35:0,power=t=>t.reduce((z,n)=>z+strength(n),0);
function probability(A,B){let a=power(A)/Math.max(A.length,1),b=power(B)/Math.max(B.length,1);return clamp(Math.round(100/(1+Math.exp(-(a-b)/14))),8,92)}
function avatar(p,c='avatar'){return p?.avatar_url?`<div class="${c}"><img src="${esc(p.avatar_url)}" alt="Photo de ${esc(playerLabel(p))}"></div>`:`<div class="${c}">${esc(p?.name?.[0]||p?.last_name?.[0]||'?')}</div>`}
function sortedPlayers(list,metric=rankingSort){let comparators={surpriseScore:(a,b)=>b.surpriseScore-a.surpriseScore,hatTricks:(a,b)=>b.hatTricks-a.hatTricks,upsetWins:(a,b)=>b.upsetWins-a.upsetWins,chameleonRate:(a,b)=>b.chameleonRate-a.chameleonRate,points:(a,b)=>b.points-a.points||b.rate-a.rate||b.goals-a.goals||b.assists-a.assists||b.m-a.m,rate:(a,b)=>(b.m>0)-(a.m>0)||b.rate-a.rate||b.m-a.m||b.goals-a.goals,weightedRate:(a,b)=>b.weightedRate-a.weightedRate||b.m-a.m||b.rate-a.rate,goals:(a,b)=>b.goals-a.goals||b.rate-a.rate||b.points-a.points,assists:(a,b)=>b.assists-a.assists||b.rate-a.rate||b.points-a.points,diff:(a,b)=>b.diff-a.diff||b.points-a.points,maxGoals:(a,b)=>b.maxGoals-a.maxGoals||b.goals-a.goals,maxAssists:(a,b)=>b.maxAssists-a.maxAssists||b.assists-a.assists,maxContributions:(a,b)=>b.maxContributions-a.maxContributions||b.contributions-a.contributions,topScorerMatches:(a,b)=>b.topScorerMatches-a.topScorerMatches||b.goals-a.goals||b.m-a.m,topAssisterMatches:(a,b)=>b.topAssisterMatches-a.topAssisterMatches||b.assists-a.assists||b.m-a.m,contributions:(a,b)=>b.contributions-a.contributions||b.goals-a.goals||b.assists-a.assists,contributionsPerMatch:(a,b)=>+b.contributionsPerMatch-+a.contributionsPerMatch||b.contributions-a.contributions||b.m-a.m,topOffensiveMatches:(a,b)=>b.topOffensiveMatches-a.topOffensiveMatches||b.contributions-a.contributions||b.m-a.m,unbeaten:(a,b)=>b.unbeaten-a.unbeaten||b.unbeatenRate-a.unbeatenRate||b.m-a.m,longestWinStreak:(a,b)=>b.longestWinStreak-a.longestWinStreak||b.w-a.w||b.rate-a.rate,mvp:(a,b)=>b.motm-a.motm||b.m-a.m,attendance:(a,b)=>b.m-a.m||b.points-a.points};return[...list].sort((a,b)=>comparators[metric](a,b)||a.name.localeCompare(b.name))}
function storedPrediction(match){if(match.predictionA==null||match.predictionA==='')return null;let value=Number(match.predictionA);return Number.isFinite(value)?clamp(Math.round(value),0,100):null}
function predictionVerdict(match,chance){if(chance==null)return'Pronostic initial non enregistré';let predicted=chance===50?'N':chance>50?'A':'B';if(predicted==='N')return match.result==='N'?'✅ Équilibre confirmé':'➖ Match annoncé équilibré';return predicted===match.result?'✅ Pronostic confirmé':'❌ Pronostic déjoué'}
function predictionCard(match,upcoming=false){let chance=storedPrediction(match);if(chance==null&&upcoming)chance=probability(match.a,match.b);if(chance==null)return`<div class="match-prediction-history" style="${predictionColorStyle(match)}"><div class="prediction-title"><span>PRONOSTIC INITIAL</span><span>NON ENREGISTRÉ</span></div></div>`;return`<div class="match-prediction-history" style="${predictionColorStyle(match)}"><div class="prediction-title"><span>PRONOSTIC INITIAL</span>${upcoming?'':`<span class="prediction-verdict">${predictionVerdict(match,chance)}</span>`}</div><div class="prediction-split"><span>Team A <b>${shown(chance,'%')}</b></span><span>Team B <b>${shown(100-chance,'%')}</b></span></div><i class="prediction-bar" style="--team-a:${chance}%"></i></div>`}
function matchVenue(address) {
  if (!address) return '';
  const destination = encodeURIComponent(address);
  return `<section class="match-venue" aria-label="Lieu du match">
    <strong>📍 Lieu du match</strong>
    <details class="match-venue-picker">
      <summary>${esc(address)}</summary>
      <div class="match-venue-actions">
        <a class="secondary compact" href="https://www.google.com/maps/dir/?api=1&amp;destination=${destination}" target="_blank" rel="noopener noreferrer">Google Maps</a>
        <a class="secondary compact" href="https://waze.com/ul?q=${destination}&amp;navigate=yes" target="_blank" rel="noopener noreferrer">Waze</a>
        <a class="secondary compact" href="https://maps.apple.com/directions?destination=${destination}" target="_blank" rel="noopener noreferrer">Plans d’Apple</a>
        <button class="secondary compact" type="button" data-citymapper-address>Citymapper</button>
        <button class="secondary compact" type="button" data-copy-match-address>Copier l’adresse</button>
      </div>
    </details>
  </section>`;
}

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-citymapper-address]');
  if (!button) return;
  const address = button.closest('.match-venue-picker').querySelector('summary').textContent;
  button.disabled = true;
  button.textContent = 'Recherche de l’adresse…';
  try {
    const query = new URLSearchParams({ q: address, limit: '1' });
    const response = await fetch(`https://data.geopf.fr/geocodage/search?${query}`, {
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error('Géocodage indisponible');
    const result = await response.json();
    const [longitude, latitude] = result.features?.[0]?.geometry?.coordinates ?? [];
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new Error('Adresse introuvable');
    }
    const destination = new URLSearchParams({ endcoord: `${latitude},${longitude}`, endaddress: address });
    window.location.assign(`https://citymapper.com/directions?${destination}`);
    button.textContent = 'Citymapper';
  } catch {
    button.textContent = 'Citymapper · Réessayer';
  } finally {
    button.disabled = false;
  }
});

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-copy-match-address]');
  if (!button) return;
  const address = button.closest('.match-venue-picker').querySelector('summary');
  try {
    await navigator.clipboard.writeText(address.textContent);
    toast('Adresse copiée.');
  } catch {
    toast('Sélectionne le texte de l’adresse pour la copier.');
  }
});
function isUnplayedMatch(match) {
  return match.result === 'P' && match.date < today();
}
function renderMatchCard(x){let upcoming=x.result==='P',chance=storedPrediction(x)??probability(x.a,x.b),scorers=Object.entries(x.goals||{}).filter(([,g])=>+g>0).sort((a,b)=>b[1]-a[1]),scorerText=scorers.map(([n,g])=>`${esc(labelForName(n))} (${shown(g)})`).join(', ')||'Aucun buteur renseigné',videoId=youtubeId(x.youtubeUrl),video=videoId?`<button class="match-video-card watch-match-btn" type="button" aria-label="Regarder la vidéo du match"><img src="https://i.ytimg.com/vi/${videoId}/hqdefault.jpg" alt="" loading="lazy"><span><b>▶ Revoir le match</b><small>Vidéo YouTube</small></span></button>`:'',kickoff=x.kickoffTime?`<strong class="kickoff-time">Coup d’envoi · ${esc(x.kickoffTime.replace(':','h'))}</strong>`:'';if(upcoming)return`<article class="match upcoming-match" data-match-id="${x.id}"><span class="match-date">${isUnplayedMatch(x) ? '<b class="unplayed-badge">Non joué</b>' : '<b>À VENIR</b>'}${new Date(x.date+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}${kickoff}</span><div class="match-teams upcoming-teams"><div><b>Team A</b>${shirtBadge(x.shirtA)}<span>${x.a.map(n=>esc(labelForName(n))).join(', ')}</span></div><div><b>Team B</b>${shirtBadge(x.shirtB)}<span>${x.b.map(n=>esc(labelForName(n))).join(', ')}</span></div></div><div class="match-odds" style="${predictionColorStyle(x)}"><small>PRONOSTIC SUR LE PAPIER</small><div><span>Team A <b>${chance} %</b></span><span>Team B <b>${100-chance} %</b></span></div><i style="--team-a:${chance}%"></i>${reservationLink(x.reservationUrl)}</div>${admin(false)?'<button class="secondary compact edit-match-btn" type="button">✏️ Modifier / saisir le score</button>':''}${matchVenue(x.address)}</article>`;return`<article class="match match-expandable" data-match-id="${x.id}"><span class="match-date completed-date"><b class="completed-badge">TERMINÉ</b>${new Date(x.date+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}</span><div class="match-teams"><div class="score-line">${+x.scoreA||0} — ${+x.scoreB||0}</div><div class="completed-team completed-team-a"><b>Team A</b> <span>${shirtBadge(x.shirtA)} ${x.a.map(n=>esc(labelForName(n))).join(', ')}</span></div><div class="completed-team completed-team-b"><b>Team B</b> <span>${shirtBadge(x.shirtB)} ${x.b.map(n=>esc(labelForName(n))).join(', ')}</span></div></div><div class="match-outcome"><span class="result-badge result-${x.result.toLowerCase()}">${x.result==='N'?'Égalité':`Victoire Team ${x.result}`}</span>${x.motm?` <small>⭐ ${esc(labelForName(x.motm))}</small>`:''}</div><div class="match-details"><div><p><b>⚽ Buteurs :</b> ${scorerText}</p>${predictionCard(x)}${video}</div>${admin(false)?'<div class="match-admin-actions"><button class="secondary compact share-match-btn" type="button">📤 Partager le résumé</button><button class="secondary compact edit-match-btn" type="button">✏️ Modifier le match</button><button class="danger compact delete-match-btn" type="button">🗑️ Supprimer le match</button></div>':''}</div></article>`}
function render(){updateComposerAccess();applyLanguage();let st=stats(),rank=sortedPlayers(st),points=sortedPlayers(st,'points').find(x=>x.m),win=sortedPlayers(st.filter(x=>x.m),'weightedRate')[0],mvp=sortedPlayers(st.filter(x=>x.motm),'mvp')[0],scorer=sortedPlayers(st.filter(x=>x.goals),'goals')[0],matchScorer=sortedPlayers(st.filter(x=>x.maxGoals),'maxGoals')[0],topScorer=sortedPlayers(st.filter(x=>x.topScorerMatches),'topScorerMatches')[0],assister=sortedPlayers(st.filter(x=>x.assists),'assists')[0],matchAssister=sortedPlayers(st.filter(x=>x.maxAssists),'maxAssists')[0],topAssister=sortedPlayers(st.filter(x=>x.topAssisterMatches),'topAssisterMatches')[0],contributor=sortedPlayers(st.filter(x=>x.contributions),'contributions')[0],contributorRate=sortedPlayers(st.filter(x=>x.m&&+x.contributionsPerMatch),'contributionsPerMatch')[0],matchContributor=sortedPlayers(st.filter(x=>x.maxContributions),'maxContributions')[0],topOffensive=sortedPlayers(st.filter(x=>x.topOffensiveMatches),'topOffensiveMatches')[0],unbeaten=sortedPlayers(st.filter(x=>x.m),'unbeaten')[0],winStreak=sortedPlayers(st.filter(x=>x.longestWinStreak),'longestWinStreak')[0],attendance=sortedPlayers(st.filter(x=>x.m),'attendance')[0];
const surpriseLeader=sortedPlayers(st.filter(p=>p.surpriseScore>0),'surpriseScore')[0],hatTrickLeader=sortedPlayers(st.filter(p=>p.hatTricks>0),'hatTricks')[0];const upsetLeader=sortedPlayers(st.filter(p=>p.upsetWins>0),'upsetWins')[0],chameleonLeader=sortedPlayers(st.filter(p=>p.teammateCount>=5),'chameleonRate')[0];let trophyColors=[['#e7f3eb','#176b45'],['#e5f1ff','#2672c9'],['#fff0e5','#d46316'],['#f3e9ff','#8250bd'],['#fff5d6','#aa7800'],['#e5f8f5','#087f6d'],['#ffe9ed','#c43852'],['#eef0ff','#555ac8'],['#f8e9f5','#a33d88'],['#e8f7dc','#53892c'],['#fff1cf','#b86c00'],['#e8ecf7','#49658f'],['#fbe8de','#bd5830'],['#e2f5f0','#187d70'],['#f0e7fb','#7550a8'],['#e6f0f9','#316b9d'],['#e5f6ef','#1a795b'],['#fff0dd','#995b19'],['#e8eaff','#5549a5'],['#fbe6ee','#a73569']];let trophies=[['🏆',tr('pointsLeader'),points,points?shown(points.points,' pts'):tr('noMatch'),'points'],['⚡','Taux de victoire pondéré',win,win?shown(win.weightedRate,'%'):tr('noMatch'),'weightedRate'],['⚽',tr('topScorer'),scorer,scorer?shown(scorer.goals):tr('noGoal'),'goals'],['🥅',tr('singleMatchScorer'),matchScorer,matchScorer?shown(matchScorer.maxGoals):tr('noGoal'),'maxGoals'],['👑','Fois meilleur buteur',topScorer,topScorer?shown(topScorer.topScorerMatches):tr('noGoal'),'topScorerMatches'],['🎯',tr('topAssister'),assister,assister?shown(assister.assists):tr('noAssist'),'assists'],['🧠',tr('singleMatchAssister'),matchAssister,matchAssister?shown(matchAssister.maxAssists):tr('noAssist'),'maxAssists'],['✨','Fois meilleur passeur',topAssister,topAssister?shown(topAssister.topAssisterMatches):tr('noAssist'),'topAssisterMatches'],['🤝','Contributions décisives',contributor,contributor?shown(contributor.contributions):tr('noMatch'),'contributions'],['📈','Contributions par match',contributorRate,contributorRate?shown(contributorRate.contributionsPerMatch):tr('noMatch'),'contributionsPerMatch'],['💥','Record de contributions sur un match',matchContributor,matchContributor?shown(matchContributor.maxContributions):tr('noMatch'),'maxContributions'],['👑','Fois meilleur joueur offensif',topOffensive,topOffensive?shown(topOffensive.topOffensiveMatches):tr('noMatch'),'topOffensiveMatches'],['🛡️','Matchs sans défaite',unbeaten,unbeaten?shown(unbeaten.unbeaten):tr('noMatch'),'unbeaten'],['🔥','Meilleure série de victoires',winStreak,winStreak?shown(winStreak.longestWinStreak):tr('noMatch'),'longestWinStreak'],['⭐',tr('seasonMvp'),mvp,mvp?shown(mvp.motm):tr('noMatch'),'mvp'],['🎽',tr('attendance'),attendance,attendance?shown(attendance.m):tr('noMatch'),'attendance'],['🔮','Le déjoueur de pronostics',upsetLeader,upsetLeader?shown(upsetLeader.upsetWins,' victoires'):'Aucune surprise','upsetWins'],['🦎','Le caméléon',chameleonLeader,chameleonLeader?shown(chameleonLeader.chameleonRate,'%'):'5 coéquipiers différents requis','chameleonRate'],['🎲','La plus grosse surprise',surpriseLeader,surpriseLeader?shown(100-surpriseLeader.surpriseScore,'% de chances au départ'):'Aucun exploit enregistré','surpriseScore'],['🎩','Collectionneur de triplés',hatTrickLeader,hatTrickLeader?shown(hatTrickLeader.hatTricks,' matchs à 3 buts ou plus'):'Aucun triplé','hatTricks']];let recordCounts={},recordValue=(p,key)=>key==='mvp'?p.motm:key==='attendance'?p.m:+p[key];trophies.forEach(([, ,leader,,key])=>{if(!leader)return;let topValue=recordValue(leader,key);st.filter(p=>p.m&&(key!=='chameleonRate'||p.teammateCount>=5)&&recordValue(p,key)===topValue).forEach(p=>recordCounts[p.name]=(recordCounts[p.name]||0)+1)});let recordHolder=[...rank].sort((a,b)=>(recordCounts[b.name]||0)-(recordCounts[a.name]||0))[0],recordCount=recordCounts[recordHolder?.name]||0;
$('#heroStats').innerHTML=`<div class="hero-stat"><strong>${data.matches.filter(x=>x.result!=='P').length}</strong><span>matchs joués</span></div><div class="hero-stat"><strong>${data.players.length}</strong><span>joueurs inscrits</span></div><div class="hero-stat record-holder-stat">${recordHolder?avatar(recordHolder,'hero-record-avatar'):''}<div><strong>${esc(playerLabel(recordHolder))}</strong><span>a le plus de records : ${shown(recordCount)}/${trophies.length} cartes</span></div></div>`;$('#trophyGrid').innerHTML=trophies.map(([i,t,p,v,key],index)=>`<button class="trophy" type="button" data-ranking="${key}" style="--trophy-bg:${trophyColors[index][0]};--trophy-accent:${trophyColors[index][1]}"><span class="trophy-icon">${i}</span><p class="eyebrow">${t}</p><div class="trophy-leader">${p?avatar(p,'trophy-avatar'):''}<h3>${esc(playerLabel(p))}${p?.injured?' <span class="injury-badge" title="'+tr('injured')+'">🏥</span>':''}</h3></div><p>${v}</p><span class="trophy-action">${tr('viewTop')}</span></button>`).join('');
const differenceHeader=$('.ranking-card th.goal-difference');
if(rankingSort==='diff')differenceHeader.setAttribute('aria-sort','descending');
else differenceHeader.removeAttribute('aria-sort');
$('#rankingSort').dataset.metric=rankingSort;$('#rankingBody').innerHTML=rank.map((p,i)=>`<tr><td>${i+1}</td><td class="namecell">${esc(playerLabel(p))}${p.injured?' <span class="injury-badge" title="'+tr('injured')+'">🏥</span>':''}${p.motm?' ⭐':''}</td><td>${shown(p.m)}</td><td>${shown(p.w)}</td><td>${shown(p.d)}</td><td>${shown(p.l)}</td><td><b class="${rankingSort==='points'?'ranking-value ranking-points':''}">${shown(p.points)}</b></td><td><b class="${rankingSort==='goals'?'ranking-value ranking-goals':''}">${shown(p.goals)}</b></td><td><b class="${rankingSort==='assists'?'ranking-value ranking-assists':''}">${shown(p.assists)}</b></td><td><b class="${rankingSort==='rate'?'ranking-value ranking-rate':''}">${shown(p.rate,'%')}</b></td><td><b class="${rankingSort==='diff'?'ranking-value ranking-diff':''}">${shown(p.diff>0?`+${p.diff}`:p.diff)}</b></td><td>${confidenceBadge(p)}</td></tr>`).join('')||'<tr><td colspan="12">Aucun joueur.</td></tr>';
$('#matchList').innerHTML=[...data.matches].sort((a,b)=>b.date.localeCompare(a.date)).map(renderMatchCard).join('')||'<p class="muted">Aucun match pour le moment.</p>';
$('#playerGrid').classList.toggle('list-layout',playerLayout==='list');$('#playerGrid').innerHTML=[...st].sort((a,b)=>playerLabel(a).localeCompare(playerLabel(b))).map(p=>`<button class="player ${p.injured?'player-injured':''}" data-player="${esc(p.name)}">${avatar(p)}<h3>${esc(playerLabel(p))}${p.injured?' 🏥':''}</h3><span class="player-position" style="--position-color:${positionMeta[p.position||'polyvalent'].color}">${positionLabel(p.position)}</span><p>${shown(p.m)} MJ · ${shown(p.rate,'%')} V · ${shown(p.goals)} ⚽ · ${shown(p.assists)} 🎯 · ${shown(p.motm)} MVP</p>${confidenceBadge(p)}<span class="profile-link">Voir la fiche →</span></button>`).join('')||'<p class="muted">Aucun joueur.</p>';
renderPlayerAnalytics(st);renderBestFive(st);renderPlayerComparison();$('#connectionStatus').textContent=cloud?(admin(false)?'Admin connecté':'Stats partagées'):'Mode démo';attachLiveButtons();drawComposer()}
function attachLiveButtons(){if(!admin(false))return;$$('.upcoming-match').forEach(card=>{if(card.querySelector('.match-mode-btn'))return;let b=document.createElement('button');b.type='button';b.className='primary compact match-mode-btn';b.textContent='⚽ Mode match';card.append(b)})}
function metric(value,label,key,accent=''){return`<div class="metric ${accent}"><button class="info-button metric-info" type="button" data-info-key="${key}" aria-label="Comment est calculée la statistique ${esc(label)} ?">i</button><b>${value}</b><span>${label}</span></div>`}
function bestFiveForm(p){let weights=[5,4,3,2,1],total=0,maximum=0;p.recent.forEach((result,index)=>{let weight=weights[index]||1;total+=(result==='V'?1:result==='N'?.4:0)*weight;maximum+=weight});return maximum?total/maximum:0}
function bestFiveScore(p,role,maxima){let perMatch=key=>p.m?(+p[key]||0)/p.m:0,norm=(value,key)=>value/Math.max(maxima[key],.01),form=bestFiveForm(p),goals=norm(+p.goals,'goals'),goalsRate=norm(perMatch('goals'),'goalsRate'),assistsRate=norm(perMatch('assists'),'assistsRate'),contributions=norm(+p.contributions,'contributions'),contributionsRate=norm(perMatch('contributions'),'contributionsRate'),wins=norm(+p.w,'wins'),motm=norm(+p.motm,'motm'),collective=.38*(p.rate/100)+.32*Math.min(+p.ppg/3,1)+.18*(p.unbeatenRate/100)+.12*clamp((perMatch('diff')+5)/10,0,1),overall=.22*form+.14*wins+.12*(p.rate/100)+.12*goals+.1*goalsRate+.1*contributions+.08*contributionsRate+.06*Math.min(+p.ppg/3,1)+.04*motm+.02*clamp((perMatch('diff')+5)/10,0,1),speciality=role==='attack'?.48*goalsRate+.24*contributionsRate+.16*form+.12*goals:role==='midfield'?.34*assistsRate+.26*contributionsRate+.22*form+.18*collective:role==='defense'?.5*collective+.28*form+.12*assistsRate+.1*contributionsRate:.62*collective+.28*form+.1*motm,experience=.72+.28*Math.min(p.m/6,1);return(.78*overall+.22*speciality)*experience}
function renderBestFive(st,reference=st){let pitch=$('#bestFivePitch');if(!pitch)return;let available=st.filter(p=>p.m>0),perMatch=(p,key)=>p.m?(+p[key]||0)/p.m:0,maxima={goals:Math.max(0,...available.map(p=>+p.goals||0)),goalsRate:Math.max(0,...available.map(p=>perMatch(p,'goals'))),assistsRate:Math.max(0,...available.map(p=>perMatch(p,'assists'))),contributions:Math.max(0,...available.map(p=>+p.contributions||0)),contributionsRate:Math.max(0,...available.map(p=>perMatch(p,'contributions'))),wins:Math.max(0,...available.map(p=>+p.w||0)),motm:Math.max(0,...available.map(p=>+p.motm||0))},fits={goalkeeper:{gardien:1,defense:0,polyvalent:0,milieu:0,attaque:0},defense:{defense:1,milieu:.96,polyvalent:.96,attaque:.72,gardien:.45},midfield:{milieu:1,polyvalent:1,defense:.94,attaque:.86,gardien:.42},attack:{attaque:1,polyvalent:.98,milieu:.92,defense:.68,gardien:.35}},slots=[{slot:'goalkeeper',label:'Gardien',role:'goalkeeper'},{slot:'defender',label:'Défenseur / milieu',role:'defense'},{slot:'midfielder',label:'Milieu / polyvalent',role:'midfield'},{slot:'left-forward',label:'Attaquant gauche',role:'attack'},{slot:'right-forward',label:'Attaquant droit / pointe',role:'attack'}],slotCandidates=slots.map(({role})=>{let pool=role==='goalkeeper'&&available.some(p=>(p.position||'polyvalent')==='gardien')?available.filter(p=>(p.position||'polyvalent')==='gardien'):available;return[...pool].sort((a,b)=>(bestFiveScore(b,role,maxima)+.045*fits[role][b.position||'polyvalent'])-(bestFiveScore(a,role,maxima)+.045*fits[role][a.position||'polyvalent'])||b.m-a.m).slice(0,10)}),best=null;function search(index,used,team,total){if(index===slots.length){if(!best||total>best.total)best={team:[...team],total};return}slotCandidates[index].forEach(p=>{if(used.has(p.name))return;let role=slots[index].role,score=bestFiveScore(p,role,maxima)+.045*fits[role][p.position||'polyvalent'];used.add(p.name);team.push(p);search(index+1,used,team,total+score);team.pop();used.delete(p.name)})}if(available.length>=5)search(0,new Set,[],0);let team=best?.team||[],chosen=team.map((player,index)=>({...slots[index],player})),chanceEl=$('#bestFiveWinChance');if(chanceEl){if(team.length===5){let teamAverage=team.reduce((total,p)=>total+strength(p.name),0)/team.length,squadAverage=reference.filter(p=>p.m>0).reduce((total,p)=>total+strength(p.name),0)/reference.filter(p=>p.m>0).length,chance=clamp(Math.round(100/(1+Math.exp(-(teamAverage-squadAverage)/14))),8,92);chanceEl.textContent=`${shown(chance,'%')} de chance de gagner`}else chanceEl.textContent='Équipe incomplète'}if(!chosen.length)slots.slice(0,available.length).forEach((slot,index)=>chosen.push({...slot,player:available[index]}));let markings='<i class="pitch-box top"></i><i class="pitch-box bottom"></i>';pitch.innerHTML=markings+(chosen.length?chosen.map(({player:p,slot,label})=>`<button class="best-five-player slot-${slot}" type="button" data-player="${esc(p.name)}" style="--position-color:${positionMeta[p.position||'polyvalent'].color}" aria-label="Voir la fiche de ${esc(playerLabel(p))}, ${label}"><span class="lineup-avatar">${p.avatar_url?`<img src="${esc(p.avatar_url)}" alt="" loading="lazy">`:esc(p.name?.[0]||'?')}</span><b>${esc(playerLabel(p))}${p.injured?' 🏥':''}</b><small>${label}</small></button>`).join(''):'<p class="best-five-empty">Le cinq type apparaîtra dès que des joueurs auront disputé au moins 5 matchs.</p>')}
let selectedBestFiveTeam='A',homeBestFiveMarkup='',homeBestFiveChance='';
const renderBestFiveBase=renderBestFive;
renderBestFive=function(st){
  let pitch=$('#bestFivePitch'),chance=$('#bestFiveWinChance');if(!pitch)return;
  const eligible = st.filter(p => p.m >= 5);
  renderBestFiveBase(eligible, st);
  homeBestFiveMarkup=pitch.innerHTML;homeBestFiveChance=chance?.textContent||'';
  let teamA=new Set([...pitch.querySelectorAll('[data-player]')].map(element=>element.dataset.player));
  let remaining=eligible.filter(p=>!teamA.has(p.name));
  if(selectedBestFiveTeam==='B'){
    renderBestFiveBase(remaining,st);
    if(!remaining.length)pitch.innerHTML='<i class="pitch-box top"></i><i class="pitch-box bottom"></i><p class="best-five-empty">Aucun autre joueur éligible pour constituer l’équipe B.</p>';
  }
  $('#bestFiveTitle').textContent=selectedBestFiveTeam==='A'?'Équipe type A':'Équipe type B';
  $('#bestFiveTeamNote').textContent=selectedBestFiveTeam==='B'?(remaining.length<5?`Équipe incomplète : ${remaining.length} joueur${remaining.length>1?'s':''} disponible${remaining.length>1?'s':''} après l’équipe A. Il faut au moins 10 joueurs éligibles pour deux équipes complètes.`:'Sélection calculée parmi les joueurs éligibles, sans les joueurs de l’équipe A.'):(eligible.length<5?'Équipe incomplète : il faut cinq joueurs éligibles.':'La meilleure sélection de la saison selon les critères et les rôles affichés.');
  $$('[data-best-five-team]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.bestFiveTeam===selectedBestFiveTeam)));
};
$$('[data-best-five-team]').forEach(button=>button.addEventListener('click',()=>{selectedBestFiveTeam=button.dataset.bestFiveTeam;renderBestFive(stats())}));
function renderPlayerAnalytics(st=stats()){if(!$('#profileDonut'))return;let selected=$('#profileFilter').value,keys=['attaque','milieu','defense','gardien','polyvalent'],counts=Object.fromEntries(keys.map(k=>[k,st.filter(p=>(p.position||'polyvalent')===k).length])),total=Math.max(st.length,1),cursor=0,stops=keys.map(k=>{let start=cursor,end=cursor+counts[k]/total*360;cursor=end;return`${positionMeta[k].color} ${start}deg ${end}deg`});$('#profileDonut').style.background=st.length?`conic-gradient(${stops.join(',')})`:'#e7e9e4';$('#profileDonut').innerHTML=`<span><b>${mystery()?'••':selected==='all'?st.length:counts[selected]}</b><small>${selected==='all'?'joueurs':positionLabel(selected)+(counts[selected]>1?'s':'')}</small></span>`;$('#profileLegend').innerHTML=keys.map(k=>`<button type="button" data-profile-filter="${k}" class="${selected===k?'active':''}"><i style="background:${positionMeta[k].color}"></i><span>${positionLabel(k)}${counts[k]>1?'s':''}</span><b>${mystery()?'••':counts[k]}</b></button>`).join('');let max=Math.max(...Object.values(counts),1);$('#profileBars').innerHTML=keys.map(k=>`<div class="profile-bar"><span>${positionLabel(k)}</span><div><i style="width:${mystery()?50:counts[k]/max*100}%;background:${positionMeta[k].color}"></i></div><b>${mystery()?'••':counts[k]}</b></div>`).join('');let filtered=selected==='all'?st:st.filter(p=>(p.position||'polyvalent')===selected);$('#profileFilteredPlayers').innerHTML=filtered.map(p=>`<button type="button" class="profile-dot-card" data-player="${esc(p.name)}"><i style="background:${positionMeta[p.position||'polyvalent'].color}"></i>${avatar(p,'mini-avatar')}<span><b>${esc(playerLabel(p))}</b><small>${positionLabel(p.position)} · ${shown(p.rate,'%')} V · ${shown(p.goals)} ⚽ · ${shown(p.assists)} 🎯</small></span></button>`).join('')||'<p class="muted">Aucun joueur dans ce profil.</p>'}
function comparisonForm(p){return p.recent.length?p.recent.reduce((sum,r)=>sum+(r==='V'?3:r==='N'?1:0),0)/(p.recent.length*3)*100:0}
function comparisonScore(p,all){let max=key=>Math.max(1,...all.map(x=>Math.max(0,+x[key]||0))),norm=(value,key)=>clamp(Math.max(0,+value||0)/max(key)*100,0,100),diff=clamp(50+(+p.weightedDiffPerMatch||0)*10,0,100),individual=.22*norm(p.weightedGoalsPerMatch,'weightedGoalsPerMatch')+.18*norm(p.weightedAssistsPerMatch,'weightedAssistsPerMatch')+.13*norm(p.weightedContributionsPerMatch,'weightedContributionsPerMatch')+.07*norm(p.weightedMotmRate,'weightedMotmRate'),collective=.15*(+p.weightedRate||0)+.1*(+p.weightedPpg||0)/3*100+.05*diff,raw=individual+collective+.1*comparisonForm(p),confidence=.72+.28*Math.min(p.m/8,1);return Math.round(clamp(50+(raw-50)*confidence,0,100)*10)/10}
function renderPlayerComparison(){let root=$('#playerComparison'),aSelect=$('#comparePlayerA'),bSelect=$('#comparePlayerB');if(!root||!aSelect||!bSelect)return;let all=stats().filter(p=>p.m>0).sort((a,b)=>playerLabel(a).localeCompare(playerLabel(b))),oldA=aSelect.value,oldB=bSelect.value,options=all.map(p=>`<option value="${esc(p.name)}">${esc(playerLabel(p))} · ${p.m} MJ</option>`).join('');aSelect.innerHTML=options;bSelect.innerHTML=options;if(oldA&&all.some(p=>p.name===oldA))aSelect.value=oldA;if(oldB&&all.some(p=>p.name===oldB))bSelect.value=oldB;if(!aSelect.value)aSelect.value=all[0]?.name||'';if(!bSelect.value||bSelect.value===aSelect.value)bSelect.value=all.find(p=>p.name!==aSelect.value)?.name||'';let a=all.find(p=>p.name===aSelect.value),b=all.find(p=>p.name===bSelect.value);if(!a||!b){root.innerHTML='<p class="muted">Il faut au moins deux joueurs ayant disputé un match pour lancer une comparaison.</p>';return}let scoreA=comparisonScore(a,all),scoreB=comparisonScore(b,all),winner=Math.abs(scoreA-scoreB)<1?null:scoreA>scoreB?a:b,metrics=[['Taux de victoire pondéré',+a.weightedRate,+b.weightedRate,v=>`${v.toFixed(1)} %`],['Points / match pondérés',+a.weightedPpg,+b.weightedPpg,v=>v.toFixed(2)],['Buts / match pondérés',+a.weightedGoalsPerMatch,+b.weightedGoalsPerMatch,v=>v.toFixed(2)],['Passes / match pondérées',+a.weightedAssistsPerMatch,+b.weightedAssistsPerMatch,v=>v.toFixed(2)],['Contributions / match',+a.weightedContributionsPerMatch,+b.weightedContributionsPerMatch,v=>v.toFixed(2)],['MVP / match pondérés',+a.weightedMotmRate,+b.weightedMotmRate,v=>`${v.toFixed(1)} %`],['Différence de buts / match',+a.weightedDiffPerMatch,+b.weightedDiffPerMatch,v=>`${v>0?'+':''}${v.toFixed(2)}`],['Forme récente',comparisonForm(a),comparisonForm(b),v=>`${Math.round(v)} / 100`],['Expérience',a.m,b.m,v=>`${v} MJ`]];let face=(p,color)=>`<div class="compare-player" style="--compare-color:${color}">${p.avatar_url?`<span class="compare-avatar"><img src="${esc(p.avatar_url)}" alt=""></span>`:`<span class="compare-avatar">${esc(p.name[0])}</span>`}<div><h4>${esc(playerLabel(p))}</h4><small>${positionLabel(p.position)} · ${p.m} matchs</small></div></div>`;root.innerHTML=`<div class="compare-scoreboard">${face(a,'#e2534b')}<div class="compare-total"><b>${shown(scoreA)} — ${shown(scoreB)}</b><span>indice global / 100</span></div>${face(b,'#367bd3')}</div><p class="compare-verdict">${winner?`${esc(playerLabel(winner))} prend l'avantage sur l'ensemble des critères.`:'Duel très équilibré.'}<small>La fiabilité augmente avec le nombre de participations.</small></p><div class="compare-bars">${metrics.map(([label,av,bv,format])=>{let offset=Math.min(av,bv)<0?-Math.min(av,bv)+.01:0,safeA=av+offset,safeB=bv+offset,sum=safeA+safeB,wa=sum?safeA/sum*100:50,wb=100-wa;return`<div class="compare-metric"><div class="compare-metric-head"><b>${shown(format(av))}</b><span>${label}</span><b>${shown(format(bv))}</b></div><div class="compare-track"><i class="side-a ${av<bv?'loser':''}" style="width:${mystery()?50:wa}%"></i><i class="side-b ${bv<av?'loser':''}" style="width:${mystery()?50:wb}%"></i></div></div>`}).join('')}</div><p class="compare-method">L'indice global donne la priorité aux performances individuelles : buts, passes décisives, contributions et distinctions MVP représentent 60 % du score. Les résultats collectifs pèsent 30 % et la forme récente 10 %. Toutes les moyennes restent pondérées avec quatre matchs de référence au niveau de la ligue afin de comparer justement les petits et grands nombres de participations.</p>`}
async function init(){if(!cfg())return render();db=supabase.createClient(cfg().url,cfg().key);cloud=true;user=(await db.auth.getSession()).data.session?.user;db.auth.onAuthStateChange((_e,s)=>{user=s?.user;privatePlayerIndices=new Map();updateLeagueControls();render();if(canManageIndice())loadPrivatePlayerIndices().then(()=>render())});try{await loadLeagues();await loadPrivatePlayerIndices();render();try{db.channel('atonprime-settings').on('postgres_changes',{event:'UPDATE',schema:'public',table:'app_settings',filter:'id=eq.global'},payload=>{appSettings={...appSettings,...payload.new};render()}).subscribe()}catch(error){console.warn('Actualisation en temps réel indisponible',error)}}catch(e){console.error(e);toast('Impossible de charger les données Supabase.');render()}}
const renderPlayerComparisonWithClearLabels=renderPlayerComparison;
renderPlayerComparison=function(){
  renderPlayerComparisonWithClearLabels();
  $$('.compare-metric-head span').forEach(label=>{
    if(label.textContent==='Contributions / match')label.textContent='Contributions / match pondérées';
    if(label.textContent==='Différence de buts / match')label.textContent='Différence de buts / match pondérée';
  });
};
function activeLeague(){return leagues.find(l=>l.id===activeLeagueId)}function updateLeagueContext(){let league=activeLeague(),label=league?`${league.name} · Saison ${league.season}`:'FIVES LEAGUE · SAISON 2026-2027';$('#leagueContext').textContent=label}function updateLeagueControls(){let enabled=cloud&&leagues.length>0,isAdmin=admin(false);$('#leagueSelect').disabled=!enabled;$('#leagueDrawerToggle').hidden=!isAdmin;$('#newLeagueBtn').hidden=!isAdmin;$('#manageLeagueBtn').hidden=!isAdmin;$('#deleteLeagueBtn').hidden=!isAdmin||!activeLeagueId;if(!isAdmin)closeLeagueDrawer()}function seasonOptions(){let year=new Date().getFullYear(),options=[];for(let start=year+10;start>=year-10;start--)options.push(`${start}-${start+1}`);return options}function prepareLeagueSeason(){let current=`${new Date().getFullYear()}-${new Date().getFullYear()+1}`;$('#leagueSeason').innerHTML=seasonOptions().map(season=>`<option value="${season}" ${season===current?'selected':''}>${season}${season===current?' · saison actuelle':''}</option>`).join('')}function openLeagueDrawer(){if(!admin())return;$('#leagueDrawer').classList.add('open');$('#leagueDrawer').setAttribute('aria-hidden','false');$('#leagueDrawerBackdrop').hidden=false;$('#leagueDrawerToggle').setAttribute('aria-expanded','true')}function closeLeagueDrawer(){$('#leagueDrawer').classList.remove('open');$('#leagueDrawer').setAttribute('aria-hidden','true');$('#leagueDrawerBackdrop').hidden=true;$('#leagueDrawerToggle').setAttribute('aria-expanded','false')}
async function loadLeagues(){let r=await db.from('leagues').select('id,name,season').order('created_at');if(r.error)throw r.error;leagues=r.data||[];let stored=localStorage.getItem('fives-active-league');activeLeagueId=leagues.some(l=>l.id===stored)?stored:leagues[0]?.id||null;let select=$('#leagueSelect');select.innerHTML=leagues.map(l=>`<option value="${l.id}">${esc(l.name)} · ${esc(l.season)}</option>`).join('')||'<option>Aucune ligue</option>';select.value=activeLeagueId||'';updateLeagueContext();updateLeagueControls();if(activeLeagueId)await cloudLoad();else{data={players:[],matches:[]};render()}}
async function cloudLoad(){if(!activeLeagueId)return;let optional=['prediction_a','kickoff_time','shirt_a','shirt_b','reservation_url','address'],matchQuery;for(let attempt=0,maxAttempts=optional.length+1;attempt<maxAttempts;attempt++){let columns=['id','date','result','score_a','score_b','youtube_url',...optional,'motm:players!matches_motm_id_fkey(name)'].join(',');matchQuery=await db.from('matches').select(columns).eq('league_id',activeLeagueId).order('date',{ascending:false});if(!matchQuery.error)break;let message=matchQuery.error.message||'',previous=optional.length;optional=optional.filter(field=>!new RegExp(field,'i').test(message));if(optional.length===previous)break}predictionReady=optional.includes('prediction_a')&&!matchQuery.error;kickoffReady=optional.includes('kickoff_time')&&!matchQuery.error;shirtsReady=optional.includes('shirt_a')&&optional.includes('shirt_b')&&!matchQuery.error;reservationReady=optional.includes('reservation_url')&&!matchQuery.error;addressReady=optional.includes('address')&&!matchQuery.error;let [members,x,s,all]=await Promise.all([db.from('league_members').select('player:players(id,name,last_name,position,avatar_url,fut_card_url,active,injured)').eq('league_id',activeLeagueId),db.from('participations').select('match_id,player_id,team,goals,assists,player:players(id,name)'),db.from('app_settings').select('mystery_mode').eq('id','global').maybeSingle(),db.from('players').select('id,name,last_name,position,active').eq('active',true).order('name')]),m=matchQuery;if(members.error||m.error||x.error)throw members.error||m.error||x.error;allPlayers=(all.data||[]);settingsReady=!s.error;if(s.data)appSettings={...appSettings,...s.data};data.players=(members.data||[]).map(v=>v.player).filter(p=>p?.active);let currentIds=new Set(m.data.map(v=>v.id)),rows=x.data.filter(q=>currentIds.has(q.match_id));data.matches=m.data.map(v=>{let participationRows=rows.filter(q=>q.match_id===v.id);return{id:v.id,date:v.date,kickoffTime:v.kickoff_time?String(v.kickoff_time).slice(0,5):'',shirtA:v.shirt_a||'',shirtB:v.shirt_b||'',reservationUrl:v.reservation_url||'',address:v.address||'',result:v.result,scoreA:v.score_a,scoreB:v.score_b,predictionA:v.prediction_a,youtubeUrl:v.youtube_url||'',motm:v.motm?.name||'',a:participationRows.filter(q=>q.team==='A').map(q=>q.player.name),b:participationRows.filter(q=>q.team==='B').map(q=>q.player.name),playerIds:Object.fromEntries(participationRows.map(q=>[q.player.name,q.player_id])),goals:Object.fromEntries(participationRows.map(q=>[q.player.name,+q.goals||0])),assists:Object.fromEntries(participationRows.map(q=>[q.player.name,+q.assists||0]))}});composeSheet=composeSheet.filter(n=>player(n));composeManual.A=composeManual.A.filter(n=>player(n));composeManual.B=composeManual.B.filter(n=>player(n));render()}
$('#leagueSelect').onchange=async e=>{activeLeagueId=e.target.value;localStorage.setItem('fives-active-league',activeLeagueId);updateLeagueContext();await cloudLoad()};
$('#leagueDrawerToggle').onclick=openLeagueDrawer;$('#closeLeagueDrawer').onclick=closeLeagueDrawer;$('#leagueDrawerBackdrop').onclick=closeLeagueDrawer;
$('#newLeagueBtn').onclick=()=>{if(admin()){prepareLeagueSeason();$('#leagueDialog').showModal()}};
$('#saveLeagueBtn').onclick=async()=>{let name=$('#leagueName').value.trim(),season=$('#leagueSeason').value;if(!name)return toast('Ajoute un nom de ligue.');if(!season)return toast('Choisis une saison.');let r=await db.from('leagues').insert({name,season}).select().single();if(r.error)return toast(r.error.message);localStorage.setItem('fives-active-league',r.data.id);activeLeagueId=r.data.id;$('#leagueDialog form').reset();closeDialog($('#leagueDialog'));await loadLeagues();closeLeagueDrawer();toast('Nouvelle ligue créée.')};
$('#deleteLeagueBtn').onclick=async()=>{if(!admin())return;let league=activeLeague();if(!league)return;let matchCount=data.matches.length,message=`Supprimer définitivement « ${league.name} · ${league.season} » ?\n\nCette action supprimera aussi ${matchCount} match${matchCount>1?'s':''}, les participations et l'effectif associés. Les joueurs restent dans la base et pourront être ajoutés à une autre ligue.\n\nCette action est irréversible.`;if(!confirm(message))return;let r=await db.from('leagues').delete().eq('id',league.id);if(r.error)return toast(r.error.message);localStorage.removeItem('fives-active-league');activeLeagueId=null;await loadLeagues();closeLeagueDrawer();toast('Ligue supprimée définitivement.')};
$('#manageLeagueBtn').onclick=async()=>{if(!admin())return;let [members,players]=await Promise.all([db.from('league_members').select('player_id').eq('league_id',activeLeagueId),db.from('players').select('id,name,last_name,position,active').eq('active',true).order('name')]);if(members.error||players.error)return toast((members.error||players.error).message);allPlayers=players.data||[];let selected=new Set(members.data.map(v=>v.player_id));$('#leagueMembersTitle').textContent=`Effectif · ${leagues.find(l=>l.id===activeLeagueId)?.name||''}`;$('#leagueMembersList').innerHTML=allPlayers.map((p,index)=>`<label class="league-member ${index%2?'league-member-alt':''}"><span>${esc(playerLabel(p))}</span><small>· ${esc(positionLabel(p.position))}</small><input type="checkbox" value="${p.id}" ${selected.has(p.id)?'checked':''} aria-label="Inclure ${esc(playerLabel(p))} dans la ligue"></label>`).join('')||'<p class="muted">Aucun joueur actif.</p>';$('#leagueMembersDialog').showModal()};
$('#saveLeagueMembersBtn').onclick=async()=>{let selected=[...$('#leagueMembersList').querySelectorAll('input:checked')].map(i=>i.value),r=await db.from('league_members').select('player_id').eq('league_id',activeLeagueId);if(r.error)return toast(r.error.message);let current=r.data.map(v=>v.player_id),remove=current.filter(id=>!selected.includes(id)),add=selected.filter(id=>!current.includes(id));if(remove.length){let q=await db.from('league_members').delete().eq('league_id',activeLeagueId).in('player_id',remove);if(q.error)return toast(q.error.message)}if(add.length){let q=await db.from('league_members').insert(add.map(player_id=>({league_id:activeLeagueId,player_id})));if(q.error)return toast(q.error.message)}closeDialog($('#leagueMembersDialog'));await cloudLoad();toast('Effectif mis à jour.')};
const navigationStateKey='fives-navigation-state';
function savedNavigation(){try{return JSON.parse(sessionStorage.getItem(navigationStateKey))||{}}catch{return{}}}
function saveNavigation(patch={}){try{sessionStorage.setItem(navigationStateKey,JSON.stringify({...savedNavigation(),...patch}))}catch{}}
function activatePage(page,save=true){if(!document.getElementById(page))page='accueil';if(page==='composer'&&!canAccessComposer()){page='accueil';if(save)toast('L’onglet Composer est réservé aux administrateurs.')}$$('.tab').forEach(tab=>tab.classList.toggle('active',tab.dataset.page===page));$$('.page').forEach(section=>section.classList.toggle('active',section.id===page));if(page==='composer')drawComposer();if(save)saveNavigation({page})}
function activatePlayerView(view,save=true){if(!['cards','analytics','best-five','compare'].includes(view))view='cards';$$('.subtab').forEach(tab=>tab.classList.toggle('active',tab.dataset.playerView===view));$('#playerCardsView').classList.toggle('active',view==='cards');$('#playerAnalyticsView').classList.toggle('active',view==='analytics');$('#bestFiveView').classList.toggle('active',view==='best-five');$('#playerCompareView').classList.toggle('active',view==='compare');$('#playerViewToggle').hidden=view!=='cards';if(view==='analytics')renderPlayerAnalytics();if(view==='best-five')renderBestFive(stats());if(view==='compare')renderPlayerComparison();if(save)saveNavigation({playerView:view})}
function restoreNavigation(){let saved=savedNavigation();activatePage(saved.page||'accueil',false);activatePlayerView(saved.playerView||'cards',false)}
function restoreScrollPosition(){let y=+savedNavigation().scrollY||0,restore=()=>scrollTo({top:y,left:0,behavior:'instant'});requestAnimationFrame(()=>requestAnimationFrame(restore));setTimeout(restore,250)}
function closeDialog(d){d.close();if(d.id==='videoDialog')$('#matchVideoFrame').src='';if(d.id==='matchDialog')resetMatch();if(d.id==='matchModeDialog'&&liveClockInterval){clearInterval(liveClockInterval);liveClockInterval=null}if(d.id==='playerDialog'){if(cloud&&pendingAvatarPath&&!pendingPlayerSaved)db.storage.from(avatarBucket).remove([pendingAvatarPath]);pendingPlayerId=null;pendingAvatarPath=null;pendingPlayerSaved=false;$('#playerDialog form').reset();resetAvatarDrop($('#newAvatarDrop'))}}
$$('.close').forEach(b=>b.onclick=()=>closeDialog(b.closest('dialog')));$$('dialog').forEach(d=>d.onclick=e=>{if(e.target===d)closeDialog(d)});
$$('.tab').forEach(b=>b.onclick=()=>activatePage(b.dataset.page));
bindAvatarDrop($('#newAvatarDrop'),$('#newAvatarFile'),$('#playerAvatarUrl'));
$('#addPlayerBtn').onclick=()=>{if(admin()){pendingPlayerId=crypto.randomUUID();pendingAvatarPath=null;pendingPlayerSaved=false;$('#playerDialog form').reset();resetAvatarDrop($('#newAvatarDrop'));syncIndiceFieldAccess($('#playerDialog'));$('#newAvatarDrop').dataset.objectPath=`players/${pendingPlayerId}/avatar.webp`;$('#playerDialog').showModal()}};
$('#savePlayerBtn').onclick=async()=>{let name=$('#playerName').value.trim(),last_name=$('#playerLastName').value.trim(),avatar_url=$('#playerAvatarUrl').value.trim()||null,position=$('#playerPosition').value,canEditIndice=canManageIndice(),indice=canEditIndice?+$('#playerIndice').value:3;if(!name)return toast('Ajoute au moins un prénom.');if(canEditIndice&&(!Number.isInteger(indice)||indice<1||indice>5))return toast('Choisis un indice entre 1 et 5.');if(!validAvatarUrl(avatar_url))return toast('L’URL de la photo doit commencer par http:// ou https://.');if(data.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))return toast('Ce prénom existe déjà.');let id=pendingPlayerId||crypto.randomUUID();if(cloud){let r=await db.from('players').insert({id,name,last_name:last_name||null,avatar_url,position});if(r.error)return toast(r.error.message);let membership=await db.from('league_members').insert({league_id:activeLeagueId,player_id:id});if(membership.error){await db.from('players').delete().eq('id',id);return toast(membership.error.message)}if(canEditIndice){let privateIndex=await db.from('player_private_indices').upsert({player_id:id,indice,updated_at:new Date().toISOString()});if(privateIndex.error){await db.from('players').delete().eq('id',id);return toast(privateIndex.error.message)}privatePlayerIndices.set(id,indice)}pendingPlayerSaved=true;await cloudLoad()}else{data.players.push({id,name,last_name,position,avatar_url,active:true});if(canEditIndice)privatePlayerIndices.set(id,indice);pendingPlayerSaved=true;render()}closeDialog($('#playerDialog'));toast(`${name} a rejoint l’effectif.`)};
function chip(name,context,zone){let b=document.createElement('button');b.type='button';b.className='drag-player';b.draggable=true;b.dataset.name=name;b.innerHTML=`${avatar(player(name),'mini-avatar')}<span>${esc(labelForName(name))}</span>`;b.ondragstart=e=>{e.dataTransfer.setData('text/plain',JSON.stringify({name,context}));e.dataTransfer.effectAllowed='move'};b.onclick=()=>{if(context==='match')moveMatch(name,zone==='pool'?(matchDraft.A.length<=matchDraft.B.length?'A':'B'):'pool');else if(context==='composeManual')moveManual(name,zone==='bench'?'A':zone==='A'?'B':'bench');else moveCompose(name,zone==='bench'?'sheet':'bench')};return b}
function bindZones(sel,context,mover){$$(sel).forEach(z=>{z.ondragover=e=>{e.preventDefault();z.classList.add('over')};z.ondragleave=()=>z.classList.remove('over');z.ondrop=e=>{e.preventDefault();z.classList.remove('over');try{let p=JSON.parse(e.dataTransfer.getData('text/plain')),target=z.dataset[context==='match'?'matchZone':'composeZone'];if(p.context===context&&p.externalTemplate){if(target!=='pool'&&target!=='bench')addExternalTemplate(context,target);return}if(p.context===context)mover(p.name,target)}catch(_){}}})}
const shirtOptions=[['blanc','Blanc','#ffffff'],['noir','Noir','#20272c'],['bleu','Bleu','#2676cb'],['rouge','Rouge','#e44949'],['vert','Vert','#229455'],['jaune','Jaune','#f4c735'],['orange','Orange','#f18b36'],['rose','Rose','#e77ab4'],['violet','Violet','#8659bc'],['gris','Gris','#9ba2aa'],['clair','Clair','#f6f3db'],['fonce','Foncé','#343c47']];
function setShirtChoices(a,b){for(let [team,value] of [['A',a],['B',b]]){$(`#shirt${team}`).value=shirtOptions.some(option=>option[0]===value)?value:'';let current=$(`#shirt${team}`).value;$(`#shirtChoices${team}`).innerHTML=[['','Non défini',''],...shirtOptions].map(([key,label,color])=>`<button type="button" class="shirt-choice" data-shirt-value="${key}" aria-pressed="${current===key}">${color?`<span class="shirt-swatch" style="background:${color}"></span>`:''}${label}</button>`).join('');$(`#shirtChoices${team}`).onclick=event=>{let choice=event.target.closest('[data-shirt-value]');if(!choice)return;setShirtChoices(team==='A'?choice.dataset.shirtValue:$('#shirtA').value,team==='B'?choice.dataset.shirtValue:$('#shirtB').value)}}}

function predictionColors(match = {}) {
  const color = (shirt, fallback) => shirtOptions.find(option => option[0] === shirt)?.[2] || fallback;
  return {A:color(match.shirtA, '#e2534b'), B:color(match.shirtB, '#367bd3')};
}
function predictionColorStyle(match) {
  const colors = predictionColors(match);
  return `--prediction-a:${colors.A};--prediction-b:${colors.B}`;
}
function shirtBadge(value){let option=shirtOptions.find(item=>item[0]===value);return option?`<small class="shirt-badge"><i style="background:${option[2]}"></i> Maillot ${option[1].toLowerCase()}</small>`:''}
function resetMatch(){data.players=data.players.filter(p=>!p._historical);editingMatchId=null;setShirtChoices('','');matchDraft={A:[],B:[]};$('#matchDate').value='';$('#matchKickoffTime').value='';$('#matchReservationUrl').value='';$('#matchAddress').value='';$('#scoreA').value=$('#scoreB').value=0;$('#matchYoutubeUrl').value='';$('#motm').innerHTML='<option value="">— Sélectionner —</option>';$('#matchDialog [data-i18n="newMatch"]').textContent='NOUVEAU MATCH';$('#matchDialog [data-i18n="saveResult"]').textContent='Enregistrer le résultat';$('#saveMatchBtn').textContent='Enregistrer le match';matchStep(1);drawMatch()}
function moveMatch(n,to){matchDraft.A=matchDraft.A.filter(x=>x!==n);matchDraft.B=matchDraft.B.filter(x=>x!==n);if(to==='A'||to==='B')matchDraft[to].push(n);drawMatch()}
function drawMatch(){let z={A:$('#matchTeamA'),B:$('#matchTeamB'),pool:$('#matchPool')};Object.values(z).forEach(e=>e.innerHTML='');matchDraft.A.forEach(n=>z.A.append(chip(n,'match','A')));matchDraft.B.forEach(n=>z.B.append(chip(n,'match','B')));let pool=data.players.map(p=>p.name).filter(n=>!matchDraft.A.includes(n)&&!matchDraft.B.includes(n));pool.forEach(n=>z.pool.append(chip(n,'match','pool')));$('#availableCount').textContent=pool.length;$('#motm').innerHTML=`<option value="">— ${L('Sélectionner','Select')} —</option>`+[...matchDraft.A,...matchDraft.B].map(n=>`<option value="${esc(n)}">${esc(labelForName(n))}</option>`).join('')}
function matchStep(n){$$('.match-step').forEach(s=>s.classList.toggle('active',s.id===(n===1?'matchStepTeams':'matchStepResult')));$$('[data-step-indicator]').forEach(s=>s.classList.toggle('active',+s.dataset.stepIndicator===n))}
const today=()=>{let now=new Date();return`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`},isFutureMatch=()=>{let date=$('#matchDate').value,time=$('#matchKickoffTime').value;if(date>today())return true;if(date<today()||!time)return false;return new Date(`${date}T${time}:00`).getTime()>Date.now()};
function updateMatchAction(){let future=isFutureMatch(),edited=data.matches.find(x=>x.id===editingMatchId),upcoming=edited?.result==='P';$('#reservationField').hidden=!(future||upcoming);$('#addressField').hidden=!(future||upcoming);$('#saveUpcomingBtn').hidden=!upcoming;$('#continueMatchBtn').textContent=future&&!upcoming?'Enregistrer en tant que Match à venir':'Continuer vers le résultat';$('#matchDialog [data-step-indicator="2"]').textContent=future&&!upcoming?'2 · À venir':'2 · Résultat'}
function resultPreview(){let a=+$('#scoreA').value,b=+$('#scoreB').value;$('#resultPreview').textContent=a===b?L('Égalité','Draw'):a>b?L('Victoire Team A','Team A wins'):L('Victoire Team B','Team B wins')}
$('#addMatchBtn').onclick=()=>{if(!admin())return;resetMatch();$('#matchDate').value=today();drawMatch();updateMatchAction();$('#matchDialog').showModal()};
function editMatch(match){if(!admin())return;Object.entries(match.playerIds||{}).forEach(([name,id])=>{if(!player(name))data.players.push({id,name,active:false,_historical:true})});editingMatchId=match.id;setShirtChoices(match.shirtA||'',match.shirtB||'');matchDraft={A:[...match.a],B:[...match.b]};$('#matchDate').value=match.date;$('#matchKickoffTime').value=match.kickoffTime||'';$('#matchReservationUrl').value=match.reservationUrl||'';$('#matchAddress').value=match.address||'';$('#scoreA').value=+match.scoreA||0;$('#scoreB').value=+match.scoreB||0;$('#matchYoutubeUrl').value=match.youtubeUrl||'';drawMatch();$('#motm').value=match.motm||'';$('#matchDialog [data-i18n="newMatch"]').textContent='MODIFICATION';$('#matchDialog [data-i18n="saveResult"]').textContent='Modifier le match';$('#saveMatchBtn').textContent='Enregistrer les modifications';matchStep(1);updateMatchAction();$('#matchDialog').showModal()}
function validMatchSetup(){if(!matchDraft.A.length||!matchDraft.B.length){toast('Place au moins un joueur dans chaque équipe.');return false}if(Math.abs(matchDraft.A.length-matchDraft.B.length)>1){toast('Les équipes doivent avoir presque le même nombre de joueurs.');return false}if(!$('#matchDate').value){toast('Choisis la date du match.');return false}return true}
$('#matchDate').onchange=$('#matchKickoffTime').onchange=updateMatchAction;
$('#saveUpcomingBtn').onclick=()=>{if(validMatchSetup(true))saveMatch(true)};
$('#continueMatchBtn').onclick = () => {
  const edited = data.matches.find(match => match.id === editingMatchId);
  const emptyTeams = !matchDraft.A.length && !matchDraft.B.length && !matchDraft.sheet?.length;
  if ((isFutureMatch() && edited?.result !== 'P') || (emptyTeams && (!edited || edited.result === 'P'))) {
    return saveMatch(true);
  }
  if (!validMatchSetup()) return;
  matchStep(2);
  resultPreview();
};
$('#backMatchBtn').onclick=()=>matchStep(1);$('#scoreA').oninput=$('#scoreB').oninput=resultPreview;
$('#saveMatchBtn').onclick=()=>saveMatch(false);
async function saveMatch(upcoming=false){
  let scoreA=upcoming?0:+$('#scoreA').value,scoreB=upcoming?0:+$('#scoreB').value,motm=upcoming?'':$('#motm').value,youtubeUrl=upcoming?'':$('#matchYoutubeUrl').value.trim(),kickoffTime=$('#matchKickoffTime').value,reservationUrl=$('#matchReservationUrl').value.trim(),compositionMode=$('#matchCompositionMode').value;
  const address = $('#matchAddress').value.trim();
  if (upcoming && address.length > 200) return toast('Limite l’adresse à 200 caractères.');
  if (cloud && upcoming && address && !addressReady) return toast('Le champ adresse doit d’abord être activé dans Supabase.');
  if(!upcoming&&(!Number.isInteger(scoreA)||!Number.isInteger(scoreB)||scoreA<0||scoreB<0))return toast('Entre deux scores valides.');

  if(!validYoutubeUrl(youtubeUrl))return toast('Entre une URL YouTube valide.');
  if(upcoming&&!validReservationUrl(reservationUrl))return toast('Entre un lien de réservation valide commençant par https://.');
  if(cloud&&upcoming&&reservationUrl&&!reservationReady)return toast('La fonctionnalité de réservation doit d’abord être activée dans Supabase.');
  if(cloud&&youtubeUrl&&!videoReady)return toast('Exécute d’abord la migration YouTube dans Supabase.');
  if(cloud&&compositionMode&&!compositionModeReady)return toast('La migration du mode de composition doit d’abord être activée dans Supabase.');
  if(cloud&&!predictionReady)return toast('Exécute la migration des pronostics dans Supabase.');
  if(cloud&&kickoffTime&&!kickoffReady)return toast('Exécute d’abord la migration de l’heure du coup d’envoi dans Supabase.');
  if(cloud&&!shirtsReady&&($('#shirtA').value||$('#shirtB').value))return toast('La configuration des maillots doit d’abord être activée dans Supabase.');
  let result=upcoming?'P':scoreA===scoreB?'N':scoreA>scoreB?'A':'B',date=$('#matchDate').value,edited=data.matches.find(x=>x.id===editingMatchId),initialPrediction=edited?.result==='P'||!edited?probability(matchDraft.A,matchDraft.B):storedPrediction(edited),matchValues={date,result,motm_id:null,score_a:scoreA,score_b:scoreB,league_id:activeLeagueId};
  if(predictionReady)matchValues.prediction_a=matchDraft.A.length && matchDraft.B.length ? initialPrediction : null;
  if(compositionModeReady)matchValues.composition_mode=compositionMode||null;
  if(kickoffReady)matchValues.kickoff_time=kickoffTime||null;
  if(shirtsReady){matchValues.shirt_a=$('#shirtA').value||null;matchValues.shirt_b=$('#shirtB').value||null}
  if(reservationReady&&upcoming)matchValues.reservation_url=reservationUrl||null;
  if (addressReady && upcoming) matchValues.address = address || null;
  if(videoReady)matchValues.youtube_url=youtubeUrl||null;
  if(cloud){
    let ids=Object.fromEntries(data.players.map(p=>[p.name,p.id]));matchValues.motm_id=upcoming?null:(ids[motm]||null);
    if(edited){
      let update=await db.from('matches').update(matchValues).eq('id',edited.id);if(update.error)return toast(update.error.message);
      let selected=[...matchDraft.A,...matchDraft.B],removed=[...edited.a,...edited.b].filter(n=>!selected.includes(n)).map(n=>ids[n]).filter(Boolean);
      if(removed.length){let del=await db.from('participations').delete().eq('match_id',edited.id).in('player_id',removed);if(del.error)return toast(del.error.message)}
      let rows=[...matchDraft.A.map(n=>({match_id:edited.id,player_id:ids[n],team:'A',goals:+edited.goals?.[n]||0,assists:+edited.assists?.[n]||0})),...matchDraft.B.map(n=>({match_id:edited.id,player_id:ids[n],team:'B',goals:+edited.goals?.[n]||0,assists:+edited.assists?.[n]||0}))],q=await db.from('participations').upsert(rows,{onConflict:'match_id,player_id'});if(q.error)return toast(q.error.message)
    }else{
      let ins=await db.from('matches').insert(matchValues).select().single();if(ins.error)return toast(ins.error.message);
      let rows=[...matchDraft.A.map(n=>({match_id:ins.data.id,player_id:ids[n],team:'A'})),...matchDraft.B.map(n=>({match_id:ins.data.id,player_id:ids[n],team:'B'}))],q=await db.from('participations').insert(rows);
      if(q.error){await db.from('matches').delete().eq('id',ins.data.id);return toast(`Match annulé : ${q.error.message}`)}
    }
    await cloudLoad()
  }else if(edited){
    Object.assign(edited,{date,kickoffTime,reservationUrl:upcoming?reservationUrl:edited.reservationUrl,address:upcoming?address:edited.address,shirtA:$('#shirtA').value,shirtB:$('#shirtB').value,result,motm,scoreA,scoreB,predictionA:initialPrediction,compositionMode,youtubeUrl,a:[...matchDraft.A],b:[...matchDraft.B]});for(let field of ['goals','assists'])Object.keys(edited[field]||{}).forEach(n=>{if(!edited.a.includes(n)&&!edited.b.includes(n))delete edited[field][n]});render()
  }else{
    data.matches.push({id:crypto.randomUUID(),date,kickoffTime,reservationUrl:upcoming?reservationUrl:'',address:upcoming?address:'',shirtA:$('#shirtA').value,shirtB:$('#shirtB').value,result,motm,scoreA,scoreB,predictionA:initialPrediction,compositionMode,youtubeUrl,a:[...matchDraft.A],b:[...matchDraft.B],goals:{},assists:{}});render()
  }
  let wasEdit=!!edited;closeDialog($('#matchDialog'));toast(upcoming?(wasEdit?'Match à venir modifié !':'Match à venir enregistré !'):(wasEdit?'Match terminé !':'Match enregistré !'))
}
function openMatchVideo(match){let id=youtubeId(match.youtubeUrl);if(!id)return toast('Cette vidéo YouTube est indisponible.');$('#videoDialogTitle').textContent=`Match du ${new Date(match.date+'T12:00').toLocaleDateString('fr-FR')}`;$('#matchVideoFrame').src=`https://www.youtube-nocookie.com/embed/${id}?rel=0`;$('#openYoutubeLink').href=`https://www.youtube.com/watch?v=${id}`;$('#videoDialog').showModal()}
function liveMatch(){return data.matches.find(m=>m.id===liveMatchId)}
function liveClock(){if(!liveStartedAt)return;let seconds=Math.max(0,Math.floor((Date.now()-new Date(liveStartedAt))/1000));$('#matchClock').textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`}
function ensureLiveControls(){let dialog=$('#matchModeDialog'),shell=dialog.querySelector('.match-mode-shell');if($('#liveFullscreenBtn'))return;dialog.querySelector('.match-mode-header').insertAdjacentHTML('beforeend','<button id="liveFullscreenBtn" class="live-fullscreen" type="button" aria-label="Passer en plein écran">⛶</button>');$('#liveMatchHint').insertAdjacentHTML('afterend','<div id="livePenalty" class="live-penalty" hidden></div>');let fouls=$$('.live-foul');fouls[0].dataset.liveFoul='A';fouls[1].dataset.liveFoul='B';$('#goalAssistDialog .modal-actions').insertAdjacentHTML('beforeend','<button id="skipAssistBtn" class="secondary" type="button">Passer</button>');document.head.insertAdjacentHTML('beforeend','<style id="live-controls-style">.live-fullscreen{position:absolute;right:54px;top:14px;width:32px;height:32px;border:1px solid #ffffff38;border-radius:8px;background:#ffffff14;color:#fff;font-size:19px;line-height:1}.live-penalty{margin:-4px 26px 14px;padding:10px;border:1px solid #ffe07a;border-radius:10px;background:#4d3d0dcc;color:#ffe498;text-align:center;font-weight:800;letter-spacing:.7px}.match-mode-shell:fullscreen{width:100vw;height:100vh;border-radius:0;overflow:auto}.match-mode-shell:fullscreen .live-team-grid{padding-bottom:24px}@media(max-width:650px){.live-fullscreen{right:52px;top:12px}}</style>');$('#liveFullscreenBtn').onclick=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();screen.orientation?.unlock?.()}else{await (shell.requestFullscreen?.()||shell.webkitRequestFullscreen?.());await screen.orientation?.lock?.('landscape')}}catch(_){toast('Le plein écran est indisponible sur cet appareil.')}};document.addEventListener('fullscreenchange',()=>{$('#liveFullscreenBtn').textContent=document.fullscreenElement?'×':'⛶'})}
function liveFoulKey(){return`fives-live-fouls-${liveMatchId}`}
function drawLiveMatch(){let match=liveMatch(),started=!!liveStartedAt;if(!match)return;$('#liveMatchTitle').textContent=`Match du ${new Date(match.date+'T12:00').toLocaleDateString('fr-FR')}`;$('#liveScoreA').textContent=match.scoreA||0;$('#liveScoreB').textContent=match.scoreB||0;$('#liveMatchState').textContent=started?'EN DIRECT':'PRÊT';$('#liveMatchState').classList.toggle('is-live',started);$('#launchMatchBtn').hidden=started;$('#finishMatchBtn').disabled=!started;let list=(side,names)=>names.map(n=>`<button class="live-player" type="button" data-live-goal="${esc(n)}" data-live-team="${side}" ${started?'':'disabled'}>${avatar(player(n),'mini-avatar')}<span><b>${esc(labelForName(n))}</b><small>${match.goals?.[n]||0} but(s) · ${match.assists?.[n]||0} passe(s)</small></span><i>+ But</i></button>`).join('');$('#liveTeamA').innerHTML=list('A',match.a);$('#liveTeamB').innerHTML=list('B',match.b);$$('.live-special-goal').forEach(b=>b.disabled=!started);$$('[data-live-foul]').forEach(b=>{let team=b.dataset.liveFoul;b.disabled=!started;b.querySelector('b').textContent=liveFouls[team]||0});liveClock()}
async function openMatchMode(match){if(!admin(false))return;ensureLiveControls();liveMatchId=match.id;liveFouls=JSON.parse(localStorage.getItem(liveFoulKey())||'{"A":0,"B":0}');$('#livePenalty').hidden=true;let r=cloud?await db.from('matches').select('live_started_at').eq('id',match.id).single():{data:null};liveStartedAt=r.data?.live_started_at||null;drawLiveMatch();$('#matchModeDialog').showModal();if(liveStartedAt)liveClockInterval=setInterval(liveClock,1000)}
function openGoalAssist(team,name){let match=liveMatch(),mates=(team==='A'?match.a:match.b).filter(n=>n!==name);pendingLiveGoal={team,name};pendingLiveAssist=null;$('#goalAssistTitle').textContent=`But de ${labelForName(name)}`;$('#assistChoices').innerHTML=`<button class="assist-choice selected" data-assist="" type="button">Aucune passe décisive</button>${mates.map(n=>`<button class="assist-choice team-${team.toLowerCase()}" data-assist="${esc(n)}" type="button">${esc(labelForName(n))}</button>`).join('')}`;$('#goalAssistDialog').showModal()}
async function liveGoal(team,name,assister=null){let match=liveMatch(),a=(+match.scoreA||0)+(team==='A'?1:0),b=(+match.scoreB||0)+(team==='B'?1:0);match.goals??={};match.assists??={};if(cloud){let score=await db.from('matches').update({score_a:a,score_b:b}).eq('id',match.id);if(score.error)return toast(score.error.message);if(name){let id=match.playerIds[name],goal=(+match.goals[name]||0)+1,q=await db.from('participations').update({goals:goal}).eq('match_id',match.id).eq('player_id',id);if(q.error)return toast(q.error.message)}if(assister){let id=match.playerIds[assister],assist=(+match.assists[assister]||0)+1,q=await db.from('participations').update({assists:assist}).eq('match_id',match.id).eq('player_id',id);if(q.error)return toast(q.error.message)}}match.scoreA=a;match.scoreB=b;if(name)match.goals[name]=(+match.goals[name]||0)+1;if(assister)match.assists[assister]=(+match.assists[assister]||0)+1;drawLiveMatch();render();toast(name?`But de ${labelForName(name)}${assister?` · passe de ${labelForName(assister)}`:''} !`:`But spécial Team ${team}.`)}
$('#launchMatchBtn').onclick=async()=>{let match=liveMatch();liveStartedAt=new Date().toISOString();if(cloud){let r=await db.from('matches').update({live_started_at:liveStartedAt}).eq('id',match.id);if(r.error)return toast(r.error.message)}drawLiveMatch();liveClockInterval=setInterval(liveClock,1000)};
$('#finishMatchBtn').onclick=async()=>{let match=liveMatch();if(!confirm('Terminer ce match ?'))return;let result=+match.scoreA===+match.scoreB?'N':+match.scoreA>+match.scoreB?'A':'B';if(cloud){let r=await db.from('matches').update({result,live_started_at:null}).eq('id',match.id);if(r.error)return toast(r.error.message);await cloudLoad()}else{match.result=result;render()}localStorage.removeItem(liveFoulKey());closeDialog($('#matchModeDialog'));toast('Match terminé, statistiques mises à jour.')};
$('#matchModeDialog').onclick=e=>{let goal=e.target.closest('[data-live-goal]'),special=e.target.closest('[data-live-special]'),foul=e.target.closest('[data-live-foul]');if(goal)return openGoalAssist(goal.dataset.liveTeam,goal.dataset.liveGoal);if(special)return liveGoal(special.dataset.liveSpecial);if(foul){let team=foul.dataset.liveFoul,opponent=team==='A'?'B':'A';liveFouls[team]=(liveFouls[team]||0)+1;if(liveFouls[team]>=3){liveFouls[team]=0;$('#livePenalty').textContent=`⚡ PÉNALTY MLS POUR TEAM ${opponent}`;$('#livePenalty').hidden=false;toast(`3 fautes : pénalty MLS pour Team ${opponent} !`)}localStorage.setItem(liveFoulKey(),JSON.stringify(liveFouls));drawLiveMatch()}};
$('#assistChoices').onclick=e=>{let choice=e.target.closest('[data-assist]');if(!choice)return;pendingLiveAssist=choice.dataset.assist||null;$$('#assistChoices .assist-choice').forEach(b=>b.classList.toggle('selected',b===choice))};
$('#confirmGoalBtn').onclick=async()=>{if(!pendingLiveGoal)return;let {team,name}=pendingLiveGoal,assist=pendingLiveAssist;closeDialog($('#goalAssistDialog'));pendingLiveGoal=null;await liveGoal(team,name,assist)};
document.addEventListener('click',async e=>{if(!e.target.closest('#skipAssistBtn')||!pendingLiveGoal)return;let {team,name}=pendingLiveGoal;closeDialog($('#goalAssistDialog'));pendingLiveGoal=null;await liveGoal(team,name)});
function roundRect(ctx,x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill()}
function canvasText(ctx,text,x,y,size,color='#152331',weight=600,align='left'){ctx.font=`${weight} ${size}px Arial, sans-serif`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(text,x,y)}
function drawShareTeam(ctx, match, names, side, x, y, w) {
  const color = side === 'A' ? '#e2534b' : '#367bd3';
  const light = side === 'A' ? '#fff1ef' : '#edf4ff';
  const guests = Object.entries(match.externalPlayers || {});
  const participants = [...new Set([...names, ...guests.filter(([, guest]) => guest.team === side).map(([key]) => key)])];
  roundRect(ctx, x, y, w, 610, 28, light);
  canvasText(ctx, `TEAM ${side}`, x + 34, y + 45, 24, color, 900);
  canvasText(ctx, String(side === 'A' ? match.scoreA : match.scoreB), x + w - 35, y + 46, 42, color, 900, 'right');
  const rowHeight = Math.min(92, 500 / Math.max(participants.length, 1));
  participants.forEach((name, index) => {
    const guest = match.externalPlayers?.[name];
    const participant = guest || player(name) || {name};
    const rowY = y + 100 + index * rowHeight;
    const goals = +(match.goals?.[name] ?? guest?.goals) || 0;
    const assists = +(match.assists?.[name] ?? guest?.assists) || 0;
    canvasText(ctx, playerLabel(participant), x + 34, rowY - 8, 22, '#152331', 800);
    canvasText(ctx, guest || participant.external ? 'Joueur externe' : positionLabel(participant.position), x + 34, rowY + 18, 15, '#6c7885', 600);
    canvasText(ctx, `${goals} ⚽ · ${assists} 🎯`, x + w - 30, rowY, 18, color, 800, 'right');
  });
}
async function createMatchShareImage(match){await document.fonts?.ready;let canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;let ctx=canvas.getContext('2d'),gradient=ctx.createLinearGradient(0,0,1080,1350);gradient.addColorStop(0,'#0b5137');gradient.addColorStop(1,'#087453');ctx.fillStyle=gradient;ctx.fillRect(0,0,1080,1350);canvasText(ctx,'FIVES LEAGUE',60,65,23,'#c5f15a',900);canvasText(ctx,new Date(match.date+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}).toUpperCase(),1020,65,18,'#d7e4dc',700,'right');canvasText(ctx,'RÉSUMÉ DU MATCH',540,135,18,'#b8d3c5',800,'center');canvasText(ctx,`${match.scoreA}  —  ${match.scoreB}`,540,205,72,'#fff',900,'center');canvasText(ctx,match.result==='N'?'MATCH NUL':`VICTOIRE TEAM ${match.result}`,540,267,22,match.result==='A'?'#ffaaa4':match.result==='B'?'#a8ccfa':'#e1ebe5',900,'center');drawShareTeam(ctx,match,match.a,'A',50,320,475);drawShareTeam(ctx,match,match.b,'B',555,320,475);let chance=storedPrediction(match),colors=predictionColors(match);roundRect(ctx,50,960,980,128,24,'#063d2a');canvasText(ctx,'PRONOSTIC INITIAL',82,994,16,'#b8d3c5',900);if(chance==null)canvasText(ctx,'Non enregistré',998,994,17,'#fff',700,'right');else{canvasText(ctx,`Team A ${chance} %`,82,1043,20,'#ffaaa4',800);canvasText(ctx,`Team B ${100-chance} %`,998,1043,20,'#a8ccfa',800,'right');roundRect(ctx,82,1064,916,10,5,'#315f4e');roundRect(ctx,82,1064,916*chance/100,10,5,colors.A);roundRect(ctx,82+916*chance/100,1064,916*(100-chance)/100,10,5,colors.B)}roundRect(ctx,50,1112,980,120,24,'#fff');canvasText(ctx,'⭐ HOMME DU MATCH',82,1146,16,'#718078',900);canvasText(ctx,labelForName(match.motm)||'—',82,1190,27,'#15251f',900);canvasText(ctx,'Buts et passes décisives issus de la feuille de match',540,1295,15,'#d7e4dc',600,'center');return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("L'image n'a pas pu être générée.")),'image/png'))}
async function shareMatchImage(match){if(!admin())return;toast("Création de l'image…");try{let blob=await createMatchShareImage(match),file=new File([blob],`fives-${match.date}-team-a-${match.scoreA}-${match.scoreB}-team-b.png`,{type:'image/png'});if(navigator.canShare?.({files:[file]})){await navigator.share({title:'Résultat du Five',text:`Team A ${match.scoreA} - ${match.scoreB} Team B`,files:[file]});toast('Résumé partagé !')}else{let url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Image téléchargée : tu peux l'envoyer sur WhatsApp.")}}catch(error){if(error.name!=='AbortError')toast(error.message||'Partage impossible.')}}
async function openProfile(name){let p=player(name),s=stats().find(x=>x.name===name),{best,worst}=teammateAssociations(name),chance=clamp(Math.round(35+strength(name)*.3),35,65),history=[...data.matches].filter(x=>x.result!=='P'&&(x.a.includes(name)||x.b.includes(name))).sort((a,b)=>b.date.localeCompare(a.date));
const form = history.slice(0, 10).map(match => {
  const side = match.a.includes(name) ? 'A' : 'B';
  const result = match.result === 'N' ? 'N' : match.result === side ? 'V' : 'D';
  return `<span class="form-dot ${result.toLowerCase()}">${result}</span>`;
}).join('') || '<span class="muted">Pas encore de match</span>';
const association = mate => mate
  ? `<b>${esc(labelForName(mate.teammate))}</b> · ${shown(mate.rate,'%')} sur ${shown(mate.games)} match${mate.games > 1 ? 's' : ''}`
  : 'Pas assez de données';
let historyHtml=history.map(x=>{let side=x.a.includes(name)?'A':'B',won=x.result===side,label=x.result==='N'?'Égalité':won?'Victoire':'Défaite',mates=(side==='A'?x.a:x.b).filter(n=>n!==name),opponents=side==='A'?x.b:x.a,g=+x.goals?.[name]||0,a=+x.assists?.[name]||0;return`<article class="history-match" data-goal-match="${x.id}"><div class="history-date">${new Date(x.date+'T12:00').toLocaleDateString(language==='fr'?'fr-FR':'en-GB',{day:'numeric',month:'short',year:'numeric'})}<span class="history-result ${label.toLowerCase().replace('é','e')}">${label}</span></div><div class="history-score"><b>${+x.scoreA||0} — ${+x.scoreB||0}</b><span>Team ${side}</span></div><div class="history-teams"><small>Avec</small> ${esc(mates.map(labelForName).join(', ')||'—')}<br><small>Contre</small> ${esc(opponents.map(labelForName).join(', ')||'—')}</div><div class="history-contributions"><div class="history-goals"><b>${shown(g)}</b><span>but${g>1?'s':''}</span></div><div class="history-assists"><b>${shown(a)}</b><span>passe${a>1?'s':''} dé.</span></div></div></article>`}).join('')||'<p class="muted">Aucun match joué pour le moment.</p>';
$('#playerDetailBody').innerHTML=`<div class="profile-head">${avatar(p,'profile-avatar')}<div><p class="eyebrow">FICHE JOUEUR</p><div class="profile-name-row"><h2>${esc(playerLabel(p))}${p.injured?' <span class="injury-badge" title="'+tr('injured')+'">🏥</span>':''}</h2>${admin(false)?'<button class="edit-profile-btn" id="editProfileBtn" type="button" aria-label="Modifier la fiche du joueur">✏️</button>':''}</div><p class="position-tag">${positionLabel(p.position)}</p></div></div><div class="profile-stats">${metric(shown(s.m),'participations','matches')}${metric(shown(s.rate,'%'),'taux de victoire','rate')}${metric(shown(s.goals),'buts marqués','goals')}${metric(shown(s.weightedGoalsPerMatch),'buts / match pondérés','weightedGoalsPerMatch')}${metric(shown(s.topScorerMatches),'fois meilleur buteur','topScorerMatches')}${metric(shown(s.assists),'passes décisives','assists')}${metric(shown(s.weightedAssistsPerMatch),'passes dé. / match pondérées','weightedAssistsPerMatch')}${metric(shown(s.topAssisterMatches),'fois meilleur passeur','topAssisterMatches')}${metric(shown(s.ppg),'points / match','ppg')}${metric(shown(s.motm),'MVP','mvp')}${metric(mystery()?'••':`${s.diff>0?'+':''}${s.diff}`,'diff. de buts','diff')}${metric(shown(chance,'%'),'de chance de gagner avec ce profil dans ton équipe','chance','accent')}</div><div class="insights"><div class="form-insight"><small>FORME · 10 DERNIERS MATCHS</small><p class="form-row">${form}</p></div><div><small>MEILLEURE ASSOCIATION</small><p>${association(best)}</p></div><div><small>PIRE ASSOCIATION</small><p>${association(worst)}</p></div></div><section class="player-history"><div class="history-heading"><div><p class="eyebrow">HISTORIQUE</p><h3>Matchs joués</h3></div><span>${shown(history.length)} match${history.length>1?'s':''}</span></div>${(!goalsReady||!assistsReady)&&admin(false)?'<p class="migration-warning">Exécute la migration ATON°PRIME dans Supabase pour activer les buts et passes.</p>':''}${historyHtml}</section><p class="model-note">Les probabilités combinent taux de victoire, points, buts, passes décisives, différence de buts et volume de matchs.</p>${admin(false)?`<div class="profile-form" id="profileEditForm" hidden><div class="edit-form-title"><h3>Modifier le joueur</h3><button class="secondary compact" id="cancelProfileEditBtn" type="button">Annuler</button></div><div class="edit-name-grid"><label>Prénom<input id="editPlayerName" maxlength="24" value="${esc(p.name)}"></label><label>Nom (facultatif)<input id="editPlayerLastName" maxlength="32" value="${esc(p.last_name||'')}"></label></div><label>Photo de profil (URL)<input id="avatarUrl" type="url" value="${esc(p.avatar_url||'')}" placeholder="https://…"></label><label>Profil<select id="detailPosition"><option value="attaque">Attaque</option><option value="milieu">Milieu</option><option value="defense">Défense</option><option value="gardien">Gardien</option><option value="polyvalent">Polyvalent</option></select></label><label>Indice <small>réservé aux administrateurs</small><select id="detailPlayerIndice"><option value="1">1 · Débutant</option><option value="2">2 · En progression</option><option value="3">3 · Intermédiaire</option><option value="4">4 · Confirmé</option><option value="5">5 · Excellent</option></select></label><label class="injured-control"><input id="editPlayerInjured" type="checkbox" ${p.injured?'checked':''}> 🏥 Joueur blessé</label><div class="modal-actions"><button class="danger" id="deletePlayerBtn" type="button">Supprimer le joueur</button><button class="primary" id="saveProfileBtn" type="button">Enregistrer les modifications</button></div></div>`:''}`;$('#playerDetail').showModal();
let profileAvatar=$('#playerDetailBody .profile-avatar');if(profileAvatar.querySelector('img')){profileAvatar.tabIndex=0;profileAvatar.setAttribute('role','button');profileAvatar.setAttribute('aria-label',`Voir la photo de ${playerLabel(p)} en grand`)}let positionTag=$('#playerDetailBody .position-tag'),profileStats=$('#playerDetailBody .profile-stats');positionTag.style.setProperty('--position-color',positionMeta[p.position||'polyvalent'].color);profileStats.insertAdjacentHTML('beforeend',`${metric(shown(s.contributions),'contributions décisives','contributions')}${metric(shown(s.contributionsPerMatch),'contributions / match','contributionsPerMatch')}${metric(shown(s.maxContributions),'record de contributions sur un match','maxContributions')}${metric(shown(s.topOffensiveMatches),'fois meilleur joueur offensif','topOffensiveMatches')}${metric(shown(s.unbeaten),'matchs sans défaite','unbeaten')}${metric(shown(s.longestWinStreak),'meilleure série de victoires','longestWinStreak')}`);profileStats.id='profileStatsPanel';profileStats.insertAdjacentHTML('beforebegin','<button class="profile-stats-toggle" id="profileStatsToggle" type="button" aria-expanded="true" aria-controls="profileStatsPanel"><span>Masquer les statistiques</span><b aria-hidden="true">⌃</b></button>');let setProfileStats=collapsed=>{profileStats.hidden=collapsed;let button=$('#profileStatsToggle');button.setAttribute('aria-expanded',String(!collapsed));button.querySelector('span').textContent=collapsed?'Afficher les statistiques':'Masquer les statistiques';button.querySelector('b').textContent=collapsed?'⌄':'⌃';localStorage.setItem('fives-profile-stats-collapsed',String(collapsed))};setProfileStats(localStorage.getItem('fives-profile-stats-collapsed')==='true');$('#profileStatsToggle').onclick=()=>setProfileStats($('#profileStatsToggle').getAttribute('aria-expanded')==='true');
if(p.fut_card_url)$('#playerDetailBody .player-history').insertAdjacentHTML('beforebegin',`<section class="fut-card-section"><p class="eyebrow">CARTE FUT</p><img src="${esc(p.fut_card_url)}" alt="Carte FUT de ${esc(playerLabel(p))}" loading="lazy"></section>`);
if(admin(false)){let avatarLabel=$('#avatarUrl')?.closest('label');avatarLabel?.insertAdjacentHTML('afterend','<div class="avatar-upload compact-upload" id="editAvatarDrop" tabindex="0" role="button" aria-label="Déposer ou choisir une nouvelle photo"><input id="editAvatarFile" type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden><img class="avatar-upload-preview" alt="Aperçu de la photo" hidden><div><span>📷</span><b>Glisse une nouvelle photo ici</b><small>ou clique pour la sélectionner · 5 Mo max.</small></div></div>');bindAvatarDrop($('#editAvatarDrop'),$('#editAvatarFile'),$('#avatarUrl'));if(p.avatar_url){let zone=$('#editAvatarDrop'),img=zone.querySelector('.avatar-upload-preview');img.src=p.avatar_url;img.hidden=false;zone.classList.add('has-file');zone.querySelector('b').textContent='Photo actuelle';zone.querySelector('small').textContent='Dépose une nouvelle image pour la remplacer'}let positionLabel=$('#detailPosition')?.closest('label');positionLabel?.insertAdjacentHTML('beforebegin',`<div class="fut-card-editor"><p class="eyebrow">CARTE FUT</p><input id="futCardUrl" type="hidden" value="${esc(p.fut_card_url||'')}"><div class="avatar-upload fut-card-upload" id="futCardDrop" tabindex="0" role="button" aria-label="Déposer ou choisir une carte FUT"><input id="futCardFile" type="file" accept="image/jpeg,image/png,image/webp" hidden><img class="avatar-upload-preview" alt="Aperçu de la carte FUT" hidden><div><span>🃏</span><b>Glisse la carte FUT ici</b><small>ou clique pour la sélectionner · enregistrée automatiquement</small></div></div></div>`);let zone=$('#futCardDrop');zone.dataset.objectPath=`players/${p.id}/fut-card.webp`;zone.dataset.playerId=p.id;bindFutCardDrop(zone,$('#futCardFile'),$('#futCardUrl'));if(p.fut_card_url){let img=zone.querySelector('.avatar-upload-preview');img.src=p.fut_card_url;img.hidden=false;zone.classList.add('has-file');zone.querySelector('b').textContent='Carte FUT actuelle';zone.querySelector('small').textContent='Dépose une nouvelle image pour la remplacer'}}
if(admin(false)&&p.fut_card_url){$('#futCardDrop').insertAdjacentHTML('afterend','<button class="danger fut-card-delete" id="deleteFutCardBtn" type="button">🗑️ Supprimer la carte FUT</button>');$('#deleteFutCardBtn').onclick=async()=>{if(!confirm(`Supprimer la carte FUT de ${playerLabel(p)} ?`))return;let path=storagePathFromUrl(p.fut_card_url);if(cloud){let saved=await db.from('players').update({fut_card_url:null}).eq('id',p.id);if(saved.error)return toast(saved.error.message);if(path){let removed=await db.storage.from(avatarBucket).remove([path]);if(removed.error)console.warn('Carte détachée mais fichier non supprimé :',removed.error)}closeDialog($('#playerDetail'));await cloudLoad()}else{p.fut_card_url=null;closeDialog($('#playerDetail'));render()}await openProfile(name);toast('Carte FUT supprimée.')}}
if(admin(false)&&$('#editAvatarDrop'))$('#editAvatarDrop').dataset.objectPath=`players/${p.id}/avatar.webp`;
if(admin(false)&&p.avatar_url){$('#editAvatarDrop').insertAdjacentHTML('afterend','<button class="danger fut-card-delete" id="deleteAvatarBtn" type="button">🗑️ Supprimer la photo de profil</button>');$('#deleteAvatarBtn').onclick=async()=>{if(!confirm(`Supprimer la photo de profil de ${playerLabel(p)} ?`))return;let path=storagePathFromUrl(p.avatar_url);if(cloud){let saved=await db.from('players').update({avatar_url:null}).eq('id',p.id);if(saved.error)return toast(saved.error.message);if(path){let removed=await db.storage.from(avatarBucket).remove([path]);if(removed.error)console.warn('Photo détachée mais fichier non supprimé :',removed.error)}closeDialog($('#playerDetail'));await cloudLoad()}else{p.avatar_url=null;closeDialog($('#playerDetail'));render()}await openProfile(name);toast('Photo de profil supprimée.')}}

if(!admin(false))return;
let canEditIndice=canManageIndice();
$('#detailPosition').value=p.position||'polyvalent';
if(canEditIndice)$('#detailPlayerIndice').value=String(playerIndice(p.id));
else $('#detailPlayerIndice').closest('label').hidden=true;
$('#editProfileBtn').onclick=()=>{$('#profileEditForm').hidden=false;$('#editProfileBtn').hidden=true;$('#editPlayerName').focus()};
$('#cancelProfileEditBtn').onclick=()=>{$('#profileEditForm').hidden=true;$('#editProfileBtn').hidden=false};
$('#saveProfileBtn').onclick=async()=>{
  let newName=$('#editPlayerName').value.trim(),indice=canEditIndice?+$('#detailPlayerIndice').value:3,u={name:newName,last_name:$('#editPlayerLastName').value.trim()||null,position:$('#detailPosition').value,avatar_url:$('#avatarUrl').value.trim()||null,injured:$('#editPlayerInjured').checked};
  if(!newName)return toast('Le prénom ne peut pas être vide.');
  if(canEditIndice&&(!Number.isInteger(indice)||indice<1||indice>5))return toast('Choisis un indice entre 1 et 5.');
  if(!validAvatarUrl(u.avatar_url))return toast('L’URL de la photo doit commencer par http:// ou https://.');
  if(data.players.some(x=>x.id!==p.id&&x.name.toLowerCase()===newName.toLowerCase()))return toast('Ce prénom est déjà utilisé.');
  if(cloud){
    if(canEditIndice){let privateUpdate=await db.from('player_private_indices').upsert({player_id:p.id,indice,updated_at:new Date().toISOString()});if(privateUpdate.error)return toast(privateUpdate.error.message);privatePlayerIndices.set(p.id,indice)}
    let r=await db.from('players').update(u).eq('id',p.id);if(r.error)return toast(r.error.message);await cloudLoad()
  }else{
    let oldName=p.name;data.matches.forEach(x=>{x.a=x.a.map(n=>n===oldName?newName:n);x.b=x.b.map(n=>n===oldName?newName:n);if(x.motm===oldName)x.motm=newName;for(let field of ['goals','assists'])if(x[field]&&Object.hasOwn(x[field],oldName)){x[field][newName]=x[field][oldName];delete x[field][oldName]}});Object.assign(p,u);if(canEditIndice)privatePlayerIndices.set(p.id,indice)
  }
  closeDialog($('#playerDetail'));render();toast('Fiche mise à jour.')
};
$('#deletePlayerBtn').onclick=async()=>{if(!confirm(`Retirer ${name} de l’effectif ? Son historique sera conservé.`))return;if(cloud){let r=await db.from('players').update({active:false}).eq('id',p.id);if(r.error)return toast(r.error.message);await cloudLoad()}else data.players=data.players.filter(x=>x.id!==p.id);closeDialog($('#playerDetail'));render();toast(`${name} a été retiré de l’effectif.`)}}
$('#playerGrid').onclick=e=>{let c=e.target.closest('[data-player]');if(c)openProfile(c.dataset.player)};
$('#playerViewToggle').onclick=e=>{let b=e.target.closest('[data-layout]');if(!b)return;playerLayout=b.dataset.layout;$$('#playerViewToggle [data-layout]').forEach(x=>x.classList.toggle('active',x===b));render()};
$('#rankingSort').onchange=e=>{rankingSort=e.target.value;render()};
function performancePodium(players, metric) {
  const matchMetrics = {
    maxGoals: goals => goals,
    maxAssists: (_goals, assists) => assists,
    maxContributions: (goals, assists) => goals + assists
  };
  const valueForMatch = matchMetrics[metric];
  if (!valueForMatch && metric !== 'longestWinStreak' && metric !== 'surpriseScore') return null;

  const matches = data.matches.filter(match => match.result !== 'P')
    .sort((a, b) => a.date.localeCompare(b.date));
  const entries = [];
  for (const player of players) {
    let streak = null;
    for (const match of matches) {
      const side = match.a.includes(player.name) ? 'A' : match.b.includes(player.name) ? 'B' : null;
      if (!side) continue;
      if (metric === 'surpriseScore') {
        const chance = storedPrediction(match);
        if (chance !== null && match.result === side) {
          const winnerChance = side === 'A' ? chance : 100 - chance;
          if (winnerChance < 50) entries.push({...player, surpriseScore:100-winnerChance, performanceDate:match.date});
        }
      } else if (valueForMatch) {
        const value = valueForMatch(+match.goals?.[player.name] || 0, +match.assists?.[player.name] || 0);
        if (value > 0) entries.push({...player, [metric]: value, performanceDate: match.date});
      } else if (match.result !== side) {
        streak = null;
      } else {
        if (!streak) {
          streak = {...player, [metric]: 0, performanceStart: match.date};
          entries.push(streak);
        }
        streak[metric]++;
        streak.performanceDate = match.date;
      }
    }
  }
  entries.sort((a, b) => b[metric] - a[metric]
    || b.performanceDate.localeCompare(a.performanceDate)
    || a.name.localeCompare(b.name));

  const grouped = new Map();
  for (const entry of entries) {
    const key = JSON.stringify([entry.name, entry[metric]]);
    if (!grouped.has(key)) grouped.set(key, {...entry, periods: []});
    grouped.get(key).periods.push({start: entry.performanceStart, end: entry.performanceDate});
  }
  return [...grouped.values()];
}

function performancePeriod(entry) {
  if (!entry.periods?.length) return '';
  const format = date => new Date(date + 'T12:00').toLocaleDateString('fr-FR');
  const periods = entry.periods.map(({start, end}) =>
    start && start !== end ? 'Du ' + format(start) + ' au ' + format(end) : format(end));
  return ' · ' + periods.join(' | ');
}
$('#trophyGrid').onclick=e=>{let card=e.target.closest('[data-ranking]');if(!card)return;let key=card.dataset.ranking,st=stats().filter(p=>(key!=='surpriseScore'||p.surpriseScore>0)&&(key!=='hatTricks'||p.hatTricks>0)&&(key!=='upsetWins'||p.upsetWins>0)&&(key!=='chameleonRate'||p.teammateCount>=5)&&p.m&&(!['goals','maxGoals','topScorerMatches'].includes(key)||p[key]>0)&&(!['assists','maxAssists','topAssisterMatches'].includes(key)||p[key]>0)&&(!['contributions','contributionsPerMatch','maxContributions','topOffensiveMatches'].includes(key)||+p[key]>0)&&(key!=='longestWinStreak'||p.longestWinStreak>0)&&(key!=='mvp'||p.motm>0)),titles={surpriseScore:'La plus grosse surprise',hatTricks:'Collectionneur de triplés',upsetWins:'Le déjoueur de pronostics',chameleonRate:'Le caméléon',points:'Classement aux points',rate:'Meilleurs taux de victoire',weightedRate:'Meilleurs taux de victoire pondérés',goals:'Meilleurs buteurs',maxGoals:'Record de buts sur un match',topScorerMatches:'Plus souvent meilleur buteur',assists:'Meilleurs passeurs',maxAssists:'Record de passes sur un match',topAssisterMatches:'Plus souvent meilleur passeur',contributions:'Meilleures contributions décisives',contributionsPerMatch:'Meilleures contributions par match',maxContributions:'Record de contributions sur un match',topOffensiveMatches:'Plus souvent meilleur joueur offensif',unbeaten:'Plus grand nombre de matchs sans défaite',longestWinStreak:'Meilleures séries de victoires',mvp:'Classement MVP',attendance:'Joueurs les plus assidus'},values={surpriseScore:p=>shown(100-p.surpriseScore,'% de chances au départ'),hatTricks:p=>shown(p.hatTricks,' matchs avec au moins 3 buts'),upsetWins:p=>shown(p.upsetWins,' victoires en outsider'),chameleonRate:p=>shown(p.chameleonRate,'%')+' · '+shown(p.winningTeammateCount)+' / '+shown(p.teammateCount)+' coéquipiers avec une victoire',points:p=>shown(p.points,' pts'),rate:p=>shown(p.rate,'%'),weightedRate:p=>`${shown(p.weightedRate,'% pondéré')} · ${shown(p.w)} V / ${shown(p.m)} MJ`,goals:p=>shown(p.goals,' ⚽'),maxGoals:p=>shown(p.maxGoals,' ⚽'),topScorerMatches:p=>shown(p.topScorerMatches,' fois'),assists:p=>shown(p.assists,' 🎯'),maxAssists:p=>shown(p.maxAssists,' 🎯'),topAssisterMatches:p=>shown(p.topAssisterMatches,' fois'),contributions:p=>shown(p.contributions,' contributions'),contributionsPerMatch:p=>shown(p.contributionsPerMatch,' / match'),maxContributions:p=>shown(p.maxContributions,' contributions'),topOffensiveMatches:p=>shown(p.topOffensiveMatches,' fois'),unbeaten:p=>shown(p.unbeaten,' matchs'),longestWinStreak:p=>shown(p.longestWinStreak,' victoires'),mvp:p=>shown(p.motm,' MVP'),attendance:p=>shown(p.m,' MJ')},ranked=performancePodium(st,key)??sortedPlayers(st,key);
  const score = player => key === 'mvp' ? player.motm : key === 'attendance' ? player.m : +player[key];
  $('#rankingDialogTitle').textContent=titles[key];
  $('#rankingPodium').innerHTML=renderRankedCards(ranked, score, player => values[key](player) + performancePeriod(player), 3);
  $('#rankingDialog').showModal()};
$('#trophyGrid').addEventListener('click',e=>{let card=e.target.closest('[data-ranking]');if(!card)return;let key=card.dataset.ranking,explanations={surpriseScore:'Victoires obtenues avec la plus faible probabilité initiale enregistrée, inférieure à 50 %. Chaque joueur de l’équipe gagnante partage la performance. Les dates sont regroupées pour les performances identiques du même joueur.',hatTricks:'Nombre de matchs terminés avec au moins trois buts personnels. Un match à six buts compte comme un seul match avec triplé.',upsetWins:'Nombre de victoires lorsque l’équipe du joueur avait moins de 50 % de chances de gagner au pronostic initial enregistré. Les matchs sans pronostic et les pronostics à 50/50 sont exclus.',chameleonRate:'Pourcentage de coéquipiers différents avec lesquels le joueur a gagné au moins une fois, parmi tous ses coéquipiers de la saison. Minimum de 5 coéquipiers différents. Chaque coéquipier compte une seule fois et les joueurs externes sont exclus.',points:'Classement calculé avec 3 points par victoire, 1 point par match nul et 0 point par défaite.',rate:'Classement selon le pourcentage de matchs remportés par chaque joueur.',weightedRate:'Classement fondé sur le taux de victoire ajusté avec quatre matchs de référence au taux moyen de la ligue. Cette pondération limite l’avantage des joueurs ayant très peu participé.',goals:'Classement selon le nombre total de buts marqués sur l’ensemble des matchs.',maxGoals:'Les meilleurs totaux de buts sur un match. Les dates sont regroupées quand un joueur réalise plusieurs fois la même performance.',topScorerMatches:'Classement selon le nombre de matchs terminés avec le meilleur total de buts. Les ex æquo sont tous comptabilisés, à condition qu’au moins un but ait été marqué.',assists:'Classement selon le nombre total de passes décisives réalisées.',maxAssists:'Les meilleurs totaux de passes décisives sur un match. Les dates sont regroupées quand un joueur réalise plusieurs fois la même performance.',topAssisterMatches:'Classement selon le nombre de matchs terminés avec le meilleur total de passes décisives. Les ex æquo sont tous comptabilisés, à condition qu’au moins une passe ait été enregistrée.',contributions:'Somme des buts et des passes décisives sur tous les matchs.',contributionsPerMatch:'Nombre moyen de buts et passes décisives par match joué.',maxContributions:'Les meilleurs totaux de buts et de passes décisives sur un match. Les dates sont regroupées quand un joueur réalise plusieurs fois la même performance.',topOffensiveMatches:'Nombre de matchs terminés avec le meilleur total de buts et passes décisives cumulés. Tous les ex æquo sont comptabilisés si au moins une contribution a été enregistrée.',unbeaten:'Nombre total de victoires et de matchs nuls disputés par le joueur.',longestWinStreak:'Les meilleures séries de victoires consécutives. Les périodes sont regroupées quand un joueur réalise plusieurs séries de même longueur. Un nul ou une défaite interrompt la série.',mvp:'Classement selon le nombre de distinctions Homme du match obtenues.',attendance:'Classement selon le nombre total de participations aux matchs.'};if(key==='maxGoals')$('#rankingDialogTitle').textContent='Record de buts dans un même match';if(key==='maxAssists')$('#rankingDialogTitle').textContent='Record de passes décisives dans un même match';$('#rankingDialogExplanation').textContent=explanations[key]||''});
$('#homeLeaders').onclick=e=>{let card=e.target.closest('[data-ranking]');if(!card)return;$('#trophyGrid').querySelector(`[data-ranking="${card.dataset.ranking}"]`)?.click()};
['#homeRecordHolder','#rankingRecordHolder'].forEach(selector=>$(selector).onclick=e=>{if(e.target.closest('.record-summary-card,.ranking-record-summary'))openRecordCardsRanking()});
$('#homeBestFivePitch').onclick=e=>{let card=e.target.closest('[data-player]');if(card)openProfile(card.dataset.player)};
const setTrophyPanel=collapsed=>{let panel=$('#trophyPanel'),button=$('#trophyToggle');panel.hidden=collapsed;button.setAttribute('aria-expanded',String(!collapsed));button.querySelector('span').textContent=collapsed?'Afficher les cartes':'Masquer les cartes';button.querySelector('b').textContent=collapsed?'⌄':'⌃';localStorage.setItem('fives-trophies-collapsed',String(collapsed))};setTrophyPanel(localStorage.getItem('fives-trophies-collapsed')==='true');$('#trophyToggle').onclick=()=>setTrophyPanel($('#trophyToggle').getAttribute('aria-expanded')==='true');
document.addEventListener('click',e=>{let info=e.target.closest('[data-info-key]');if(!info)return;e.stopPropagation();let content=infoTexts[info.dataset.infoKey];if(!content)return;$('#infoDialogTitle').textContent=content[0];$('#infoDialogText').textContent=content[1];$('#infoDialog').showModal()});
$$('.subtab').forEach(b=>b.onclick=()=>activatePlayerView(b.dataset.playerView));
$('#comparePlayerA').onchange=()=>{if($('#comparePlayerA').value===$('#comparePlayerB').value){let other=[...$('#comparePlayerB').options].find(o=>o.value!==$('#comparePlayerA').value);if(other)$('#comparePlayerB').value=other.value}renderPlayerComparison()};
$('#comparePlayerB').onchange=()=>{if($('#comparePlayerA').value===$('#comparePlayerB').value){let other=[...$('#comparePlayerA').options].find(o=>o.value!==$('#comparePlayerB').value);if(other)$('#comparePlayerA').value=other.value}renderPlayerComparison()};
$('#profileFilter').onchange=()=>renderPlayerAnalytics();$('#profileLegend').onclick=e=>{let b=e.target.closest('[data-profile-filter]');if(!b)return;$('#profileFilter').value=b.dataset.profileFilter;renderPlayerAnalytics()};$('#profileFilteredPlayers').onclick=e=>{let c=e.target.closest('[data-player]');if(c)openProfile(c.dataset.player)};$('#bestFivePitch').onclick=e=>{let c=e.target.closest('[data-player]');if(c)openProfile(c.dataset.player)};
function openAvatarPreview(image){let dialog=$('#avatarPreviewDialog'),preview=$('#avatarPreviewImage');preview.src=image.currentSrc||image.src;preview.alt=image.alt;$('#avatarPreviewCaption').textContent=image.alt.replace(/^Photo de /,'');dialog.showModal()}
$('#playerDetailBody').addEventListener('click',e=>{let image=e.target.closest('.profile-head .profile-avatar img');if(image)openAvatarPreview(image)});$('#playerDetailBody').addEventListener('keydown',e=>{if(!['Enter',' '].includes(e.key))return;let avatar=e.target.closest('.profile-head .profile-avatar');if(!avatar?.querySelector('img'))return;e.preventDefault();openAvatarPreview(avatar.querySelector('img'))});
function moveCompose(n,to){composeSheet=composeSheet.filter(x=>x!==n);if(to==='sheet')composeSheet.push(n);drawComposer()}
function moveManual(n,to){composeManual.A=composeManual.A.filter(x=>x!==n);composeManual.B=composeManual.B.filter(x=>x!==n);if(to==='A'||to==='B')composeManual[to].push(n);drawComposer()}
function teammateHistory(matches) {
  const history = new Map();
  for (const match of matches) {
    if (!['A', 'B', 'N'].includes(match.result)) continue;
    for (const team of [match.a, match.b]) {
      const names = [...new Set(team)].sort();
      names.forEach((first, index) => {
        for (const second of names.slice(index + 1)) {
          const key = JSON.stringify([first, second]);
          const previous = history.get(key);
          history.set(key, {
            count: (previous?.count ?? 0) + 1,
            date: !previous || match.date > previous.date ? match.date : previous.date
          });
        }
      });
    }
  }
  return history;
}

function renderTeammateHistory() {
  const filter = $('#teammateHistoryPlayer');
  const selected = filter.value;
  const manual = composeMode === 'manual';
  const roster = new Map(data.players.map(player => [player.name, player]));
  const names = [...roster.keys()]
    .sort((a, b) => labelForName(a).localeCompare(labelForName(b), 'fr'));
  filter.innerHTML = names.map(name => `<option value="${esc(name)}">${esc(labelForName(name))}</option>`).join('');
  filter.value = names.includes(selected) ? selected : names[0] || '';
  filter.disabled = names.length < 2;
  const focus = filter.value;
  $('#teammateHistoryAvatar').innerHTML = focus ? avatar(roster.get(focus), 'teammate-history-avatar') : '';
  const status = $('#teammateHistoryStatus');
  const rows = $('#teammateHistoryRows');
  rows.hidden = names.length < 2;
  if (names.length < 2) {
    rows.innerHTML = '';
    status.textContent = 'L’historique sera disponible dès que la ligue comptera deux joueurs.';
    return;
  }

  const history = teammateHistory(data.matches);
  const position = $('#teammateHistoryPosition').value;
  const neverTogether = $('#teammateHistoryNever').checked;
  const hideInjured = $('#teammateHistoryHideInjured').checked;
  const dayNumber = date => Date.parse(date + 'T00:00:00Z') / 86400000;
  const currentDay = dayNumber(today());
  const teammates = names.filter(name => name !== focus).map(name => ({
    name, ...history.get(JSON.stringify([focus, name].sort()))
  }));
  teammates.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const maxDays = teammates.reduce((max, {date}) => date ? Math.max(max, currentDay - dayNumber(date)) : max, 1);
  const range = $('#teammateHistoryDays');
  range.max = Math.max(30, maxDays, Number(range.value));
  range.disabled = neverTogether;
  const minimumDays = Number(range.value);
  const rangeText = minimumDays ? `${minimumDays} jour${minimumDays > 1 ? 's' : ''} ou plus` : 'Tous les délais';
  $('#teammateHistoryDaysValue').textContent = rangeText;
  range.setAttribute('aria-valuetext', rangeText);
  const visible = teammates.filter(({name, date}) => {
    const teammate = roster.get(name);
    if (hideInjured && teammate.injured) return false;
    if (position && (teammate.position || 'polyvalent') !== position) return false;
    if (neverTogether) return !date;
    if (minimumDays) return Boolean(date && currentDay - dayNumber(date) >= minimumDays);
    return true;
  });
  rows.hidden = !visible.length;
  status.textContent = visible.length ? '' : 'Aucun coéquipier ne correspond aux filtres.';
  rows.innerHTML = visible.map(({name, date, count}) => {
    const teammate = roster.get(name);
    const role = positionMeta[teammate.position || 'polyvalent']?.label || positionMeta.polyvalent.label;
    const days = date ? Math.max(0, currentDay - dayNumber(date)) : null;
    const lastPlayed = date ? new Date(date + 'T12:00:00').toLocaleDateString('fr-FR') : '—';
    const waiting = days === null ? 'Jamais ensemble' : days === 0 ? 'Aujourd’hui' : `Il y a ${days} jour${days > 1 ? 's' : ''}`;
    const sameTeam = manual && [composeManual.A, composeManual.B].some(team => team.includes(focus) && team.includes(name));
    return `<li class="teammate-chart-item">
      <div class="teammate-chart-heading"><strong>${esc(labelForName(name))}</strong><span>${waiting}</span></div>
      ${days === null ? '' : `<div class="teammate-chart-track" aria-hidden="true"><span style="width:${100 * days / maxDays}%"></span></div>`}
      <small>${role}${teammate.injured ? ' · Blessé' : ''} · ${date ? `Dernier match le ${lastPlayed} · ` : ''}${count ?? 0} match${count > 1 ? 's' : ''} ensemble</small>
      ${sameTeam ? '<small>Dans la même équipe pour ce match</small>' : ''}
    </li>`;
  }).join('');
}
$('.teammate-history-filters').onchange = renderTeammateHistory;
$('#teammateHistoryPlayer').onchange = renderTeammateHistory;
$('#teammateHistoryDays').oninput = renderTeammateHistory;

function drawComposer(){if(!$('#composeBench'))return;renderTeammateHistory();let manual=composeMode==='manual';$('#autoSelectionBoard').hidden=manual;$('#autoSelectionBoard').style.display=manual?'none':'';$('#manualSelectionBoard').hidden=!manual;$('#manualSelectionBoard').style.display=manual?'':'none';$('#generateTeamsBtn').textContent=manual?(language==='fr'?'Calculer le pronostic':'Calculate prediction'):tr('generateTeams');$('#composerInstructions').textContent=manual?(language==='fr'?'Glisse les joueurs du banc vers Team A ou Team B, puis calcule le pronostic de ta composition.':'Drag players from the bench to Team A or Team B, then calculate the prediction.'):(language==='fr'?'Place les participants sur la feuille de match, choisis un style, puis laisse le système former les équipes.':'Place participants on the match sheet, choose a style, then let the system build the teams.');if(manual){let bench=data.players.map(p=>p.name).filter(n=>!composeManual.A.includes(n)&&!composeManual.B.includes(n));$('#composeManualBench').innerHTML=$('#composeManualA').innerHTML=$('#composeManualB').innerHTML='';bench.forEach(n=>$('#composeManualBench').append(chip(n,'composeManual','bench')));composeManual.A.forEach(n=>$('#composeManualA').append(chip(n,'composeManual','A')));composeManual.B.forEach(n=>$('#composeManualB').append(chip(n,'composeManual','B')));$('#manualBenchCount').textContent=bench.length;$('#manualTeamACount').textContent=composeManual.A.length;$('#manualTeamBCount').textContent=composeManual.B.length;return}let bench=data.players.map(p=>p.name).filter(n=>!composeSheet.includes(n));$('#composeBench').innerHTML=$('#composeSheet').innerHTML='';bench.forEach(n=>$('#composeBench').append(chip(n,'compose','bench')));composeSheet.forEach(n=>$('#composeSheet').append(chip(n,'compose','sheet')));$('#benchCount').textContent=bench.length;$('#sheetCount').textContent=composeSheet.length}
function profileCounts(team){let keys=['attaque','milieu','defense','gardien','polyvalent'],counts=Object.fromEntries(keys.map(key=>[key,0]));team.forEach(name=>counts[player(name)?.position||'polyvalent']++);return counts}
function teamProfile(team){let counts=profileCounts(team);return {attack:counts.attaque+counts.milieu*.55+counts.polyvalent*.35,defense:counts.defense+counts.gardien*1.25+counts.milieu*.25+counts.polyvalent*.35,goalkeepers:counts.gardien}}
function profilePenalty(A,B){let a=teamProfile(A),b=teamProfile(B),players=A.length+B.length,penalty=Math.abs(a.attack-b.attack)*7+Math.abs(a.defense-b.defense)*8;if(players>=6)penalty+=Math.abs(a.goalkeepers-b.goalkeepers)*13;return penalty}
function experiencePenalty(A,B){let lookup=new Map(stats().map(item=>[item.name,item])),experience=team=>team.reduce((sum,name)=>sum+(lookup.get(name)?.m||0),0),reliability=team=>team.reduce((sum,name)=>sum+compositionReliability(lookup.get(name)),0);return Math.abs(experience(A)-experience(B))*.32+Math.abs(reliability(A)-reliability(B))*4}
function balance(A,B,ratings){let teamPower=team=>team.reduce((sum,name)=>sum+(ratings?.[name]??strength(name)),0),average=team=>teamPower(team)/Math.max(team.length,1),countGap=Math.abs(A.length-B.length),powerGap=Math.abs(average(A)-average(B));return powerGap*8+profilePenalty(A,B)+experiencePenalty(A,B)+countGap*60}
function candidateTeams(names,limit=120000){let totalA=Math.ceil(names.length/2),first=names[0],rest=names.slice(1),candidates=[];function visit(index,A){if(candidates.length>=limit)return;if(A.length>totalA)return;let needed=totalA-A.length;if(rest.length-index<needed)return;if(index===rest.length){if(A.length===totalA){let set=new Set(A);candidates.push({A:[...A],B:names.filter(name=>!set.has(name))})}return}A.push(rest[index]);visit(index+1,A);A.pop();visit(index+1,A)}visit(0,[first]);return candidates}
function fair(names){let ratings=compositionRatings(names),best;candidateTeams(names).forEach(candidate=>{candidate.score=balance(candidate.A,candidate.B,ratings);if(!best||candidate.score<best.score)best=candidate});return best||random(names)}
function humanSpice(candidate,ratings){let ranked=[...candidate.A,...candidate.B].sort((a,b)=>ratings[b]-ratings[a]),teamFor=name=>candidate.A.includes(name)?'A':'B',topPair=ranked.length>3&&teamFor(ranked[0])===teamFor(ranked[1])?1:0,bottomPair=ranked.length>3&&teamFor(ranked.at(-1))===teamFor(ranked.at(-2))?1:0;return topPair*12+bottomPair*10}
function human(names){if(names.length<4)return random(names);let ratings=compositionRatings(names),candidates=candidateTeams(names),fairCandidate=fair(names),ceiling=fairCandidate.score+Math.max(12,fairCandidate.score*.35),flavoured=candidates.map(candidate=>({...candidate,score:balance(candidate.A,candidate.B,ratings)})).filter(candidate=>candidate.score<=ceiling);return flavoured.sort((a,b)=>humanSpice(b,ratings)-humanSpice(a,ratings)||a.score-b.score)[0]||fairCandidate}
function rotationTeams(names) {
  const history = teammateHistory(data.matches);
  const ratings = compositionRatings(names);
  const pairs = [];
  names.forEach((first, index) => {
    for (const second of names.slice(index + 1)) {
      const previous = history.get(JSON.stringify([first, second].sort()));
      pairs.push({first, second, date:previous?.date || null});
    }
  });
  const neverTogether = pairs.filter(pair => !pair.date);
  const oldest = pairs.filter(pair => pair.date).sort((a, b) => a.date.localeCompare(b.date))[0];
  const together = (candidate, pair) => [candidate.A, candidate.B]
    .some(team => team.includes(pair.first) && team.includes(pair.second));
  const candidates = candidateTeams(names);
  // Maximiser d'abord les associations inédites, avant toute autre considération.
  const scored = candidates.map(candidate => ({
    candidate,
    newPairs: neverTogether.filter(pair => together(candidate, pair)).length
  }));
  const maximumNewPairs = scored.reduce((maximum, item) => Math.max(maximum, item.newPairs), 0);
  let eligible = scored.filter(item => item.newPairs === maximumNewPairs).map(item => item.candidate);
  // Réunir ensuite le binôme le plus ancien tout en préservant cette priorité.
  if (oldest) {
    const withOldest = eligible.filter(candidate => together(candidate, oldest));
    if (withOldest.length) eligible = withOldest;
  }
  let best;
  for (const candidate of eligible) {
    const score = balance(candidate.A, candidate.B, ratings);
    if (!best || score < best.score) best = {...candidate, score};
  }
  return best || random(names);
}

function random(names){let m=shuffle(names),k=Math.ceil(m.length/2);return{A:m.slice(0,k),B:m.slice(k)}}
function compositionLabel(t){let ratings=compositionRatings([...t.A,...t.B]),score=balance(t.A,t.B,ratings);if(score<12)return 'Équilibre excellent';if(score<25)return 'Équilibre solide';return 'Équilibre plus ouvert'}
function showTeams(t){let ratings=compositionRatings([...t.A,...t.B]),p=probability(t.A,t.B),team=(label,a)=>`<article class="generated-team"><p class="eyebrow">${label}</p>${a.map(n=>`<div class="generated-player">${avatar(player(n),'mini-avatar')}<span class="generated-player-name">${esc(labelForName(n))}${player(n)?.injured?' 🏥':''}<em class="composer-position" style="--position-color:${positionMeta[player(n)?.position||'polyvalent'].color}">${positionLabel(player(n)?.position)}</em></span><small>${shown(Math.round(ratings[n]))}</small></div>`).join('')}</article>`;$('#builderResult').innerHTML=`<div class="generated-grid">${team('TEAM A',t.A)}${team('TEAM B',t.B)}<div class="odds" style="${predictionColorStyle(t)}"><div class="odds-head"><span>Team A · ${shown(p,'%')}</span><b>${compositionLabel(t)}</b><span>Team B · ${shown(100-p,'%')}</span></div><div class="odds-bar"><i style="width:${mystery()?50:p}%"></i></div><small>Calcul pondéré par la fiabilité des données, la forme, les résultats, les contributions, l’expérience et les profils de jeu.</small></div></div>`}
$$('#composer .mode[data-mode]').forEach(b=>b.onclick=()=>{composeMode=b.dataset.mode;$$('#composer .mode[data-mode]').forEach(x=>x.classList.toggle('active',x===b));$('#builderResult').innerHTML='';drawComposer()});$('#generateTeamsBtn').onclick=()=>{if(composeMode==='manual'){if(!composeManual.A.length||!composeManual.B.length)return toast('Place au moins un joueur dans chaque équipe.');return showTeams({A:[...composeManual.A],B:[...composeManual.B]})}if(composeSheet.length<2)return toast('Ajoute au moins deux joueurs à la feuille de match.');showTeams(composeMode==='fair'?fair(composeSheet):composeMode==='human'?human(composeSheet):composeMode==='rotation'?rotationTeams(composeSheet):random(composeSheet))};
$('#resetComposerBtn').onclick=()=>{composeSheet=[];composeManual={A:[],B:[]};$('#builderResult').innerHTML='';drawComposer();toast('Tous les joueurs sont revenus sur le banc.')};
$('#settingsBtn').onclick=()=>{let p=$('#accountPanel');p.innerHTML=cloud?(user?`<p class="muted">Connecté : <b>${esc(user.email)}</b>${admin(false)?' — administrateur':' — lecture seule'}</p><button class="primary wide" id="logoutBtn" type="button">Se déconnecter</button>`:'<label>E-mail administrateur<input id="emailInput" type="email" placeholder="prenom@email.com"></label><button class="primary wide" id="loginBtn" type="button">Recevoir mon lien administrateur</button>'):'<p class="muted">Mode de démonstration local.</p>';$('#themeToggle').checked=document.documentElement.dataset.theme==='dark';$('#mysterySetting').hidden=!admin(false);$('#mysteryToggle').checked=appSettings.mystery_mode;applyLanguage();$('#settingsDialog').showModal();$('#themeToggle').onchange=e=>{let theme=e.target.checked?'dark':'light';document.documentElement.dataset.theme=theme;localStorage.setItem('atonprime-theme',theme)};$('#mysteryToggle').onchange=async e=>{let value=e.target.checked;if(cloud){if(!settingsReady){e.target.checked=!value;return toast('Exécute d’abord la migration ATON°PRIME.')}let r=await db.from('app_settings').update({mystery_mode:value,updated_at:new Date().toISOString()}).eq('id','global');if(r.error){e.target.checked=!value;return toast(r.error.message)}}appSettings.mystery_mode=value;render();toast(value?'Mode mystère activé.':'Mode mystère désactivé.')};$('#loginBtn')?.addEventListener('click',async()=>{let email=$('#emailInput').value.trim().toLowerCase();if(!isAdminEmail(email))return toast('Cette adresse n’est pas autorisée.');let r=await db.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:window.location.origin+'/'}});if(r.error)return toast(r.error.message);toast('Lien administrateur envoyé.')});$('#logoutBtn')?.addEventListener('click',async()=>{await db.auth.signOut();closeDialog($('#settingsDialog'))})};
bindZones('[data-match-zone]','match',moveMatch);bindZones('#autoSelectionBoard [data-compose-zone]','compose',moveCompose);bindZones('#manualSelectionBoard [data-compose-zone]','composeManual',moveManual);if('scrollRestoration'in history)history.scrollRestoration='manual';restoreNavigation();addEventListener('pagehide',()=>saveNavigation({scrollY:scrollY}));if(cfg())init().finally(restoreScrollPosition);else{render();restoreScrollPosition()}

/* Mode Match v2 — interactions et présentation de test. */
function ensureLiveControls(){
  let dialog=$('#matchModeDialog'),shell=dialog.querySelector('.match-mode-shell');
  if($('#liveFullscreenBtn'))return;
  dialog.querySelector('.match-mode-header').insertAdjacentHTML('beforeend','<button id="liveFullscreenBtn" class="live-fullscreen" type="button" aria-label="Passer en plein écran">⛶</button>');
  dialog.insertAdjacentHTML('beforeend','<div id="livePenalty" hidden></div>');
  let fouls=$$('.live-foul');fouls[0].dataset.liveFoul='A';fouls[1].dataset.liveFoul='B';
  $('#confirmGoalBtn').hidden=true;
  $('#goalAssistDialog .modal-actions').insertAdjacentHTML('beforeend','<button id="skipAssistBtn" class="secondary wide" type="button">Passer</button>');
  document.body.insertAdjacentHTML('beforeend','<dialog id="livePenaltyDialog" class="goal-assist-dialog"><div class="modal goal-assist-modal live-alert-modal"><p class="eyebrow">TROIS CARTONS JAUNES</p><h2 id="livePenaltyTitle">PÉNALTY MLS</h2><p class="muted">Le compteur de cartons jaunes sera remis à zéro.</p><button id="penaltyConfirmBtn" class="primary wide" type="button">OK</button></div></dialog><dialog id="liveFinishDialog" class="goal-assist-dialog"><div class="modal goal-assist-modal live-alert-modal"><p class="eyebrow">FIN DU MATCH</p><h2>Terminer le match ?</h2><p class="muted">Le score et les statistiques enregistrés seront validés.</p><div class="modal-actions"><button id="cancelFinishBtn" class="secondary" type="button">Annuler</button><button id="confirmFinishBtn" class="danger" type="button">Terminer le match</button></div></div></dialog>');
  document.head.insertAdjacentHTML('beforeend','<style id="live-controls-v2">.live-fullscreen{position:absolute;right:58px;top:15px;width:32px;height:32px;border:1px solid #ffffff38;border-radius:8px;background:#ffffff14;color:#fff;font-size:19px;line-height:1}.match-mode-header{grid-template-columns:1fr auto 1fr;grid-template-rows:auto auto}.match-mode-header .eyebrow{grid-column:1;grid-row:1/3}.match-mode-header h2{grid-column:2;grid-row:1}.live-state{grid-column:2;grid-row:2;justify-self:center;margin-top:5px}.live-team-panel.team-a{background:linear-gradient(135deg,#1d6dba99,#17478188);border-color:#8ec5ff99;box-shadow:inset 3px 0 #a9d1ff}.live-team-panel.team-b{background:linear-gradient(225deg,#a23e4399,#70293688);border-color:#ff9d9399;box-shadow:inset -3px 0 #ffb4ad}.live-foul{background:#f5c842;color:#172214;border-color:#ffe58a}.live-foul b{color:#172214}.live-foul:disabled{opacity:.45}.match-mode-shell:fullscreen{width:100vw;height:100vh;border-radius:0;overflow:auto}.match-mode-shell:fullscreen .live-team-grid{padding-bottom:24px}@media(max-width:650px){.live-fullscreen{right:52px;top:12px}}</style>');
  $('#liveFullscreenBtn').onclick=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();screen.orientation?.unlock?.()}else{await (shell.requestFullscreen?.()||shell.webkitRequestFullscreen?.());await screen.orientation?.lock?.('landscape')}}catch(_){toast('Le plein écran est indisponible sur cet appareil.')}};
  document.addEventListener('fullscreenchange',()=>{$('#liveFullscreenBtn').textContent=document.fullscreenElement?'×':'⛶'});
  $('#penaltyConfirmBtn').onclick=()=>{let team=$('#livePenaltyDialog').dataset.team;liveFouls[team]=0;localStorage.setItem(liveFoulKey(),JSON.stringify(liveFouls));$('#livePenaltyDialog').close();drawLiveMatch()};
  $('#cancelFinishBtn').onclick=()=>$('#liveFinishDialog').close();
  $('#confirmFinishBtn').onclick=finishLiveMatch;
}
function openGoalAssist(team,name){
  let match=liveMatch(),mates=(team==='A'?match.a:match.b).filter(n=>n!==name);
  pendingLiveGoal={team,name};
  $('#goalAssistTitle').textContent=`But de ${labelForName(name)}`;
  $('#assistChoices').innerHTML=mates.map(n=>`<button class="assist-choice team-${team.toLowerCase()}" data-assist="${esc(n)}" type="button">${esc(labelForName(n))}</button>`).join('')||'<p class="muted">Aucun coéquipier disponible.</p>';
  $('#goalAssistDialog').showModal();
}
async function finishLiveMatch(){
  let match=liveMatch(),result=+match.scoreA===+match.scoreB?'N':+match.scoreA>+match.scoreB?'A':'B';
  if(cloud){let r=await db.from('matches').update({result,live_started_at:null}).eq('id',match.id);if(r.error)return toast(r.error.message);await cloudLoad()}else{match.result=result;render()}
  localStorage.removeItem(liveFoulKey());$('#liveFinishDialog').close();closeDialog($('#matchModeDialog'));toast('Match terminé, statistiques mises à jour.')
}
$('#finishMatchBtn').onclick=()=>$('#liveFinishDialog').showModal();
$('#matchModeDialog').onclick=e=>{
  let goal=e.target.closest('[data-live-goal]'),special=e.target.closest('[data-live-special]'),foul=e.target.closest('[data-live-foul]');
  if(goal)return openGoalAssist(goal.dataset.liveTeam,goal.dataset.liveGoal);
  if(special)return liveGoal(special.dataset.liveSpecial);
  if(foul){let team=foul.dataset.liveFoul,opponent=team==='A'?'B':'A';if(liveFouls[team]>=3)return;liveFouls[team]=(liveFouls[team]||0)+1;localStorage.setItem(liveFoulKey(),JSON.stringify(liveFouls));if(liveFouls[team]===3){$('#livePenaltyTitle').textContent=`PÉNALTY MLS POUR TEAM ${opponent}`;$('#livePenaltyDialog').dataset.team=team;$('#livePenaltyDialog').showModal()}drawLiveMatch()}
};
$('#assistChoices').onclick=async e=>{let choice=e.target.closest('[data-assist]');if(!choice||!pendingLiveGoal)return;let {team,name}=pendingLiveGoal;closeDialog($('#goalAssistDialog'));pendingLiveGoal=null;await liveGoal(team,name,choice.dataset.assist)};

/* Mode Match v3 — couleurs des fenêtres d'action. */
document.head.insertAdjacentHTML('beforeend','<style id="live-controls-v3">#livePenaltyDialog .live-alert-modal{background:#f5c842;color:#fff;border-color:#ffe58a}#livePenaltyDialog .eyebrow,#livePenaltyDialog h2,#livePenaltyDialog .muted{color:#fff}#livePenaltyDialog #penaltyConfirmBtn{background:#fff;color:#765900;border-color:#fff}#liveFinishDialog .live-alert-modal{background:#c83f4c;color:#fff;border-color:#f18c99}#liveFinishDialog .eyebrow,#liveFinishDialog h2,#liveFinishDialog .muted{color:#fff}#liveFinishDialog #cancelFinishBtn{border-color:#ffffff9e;background:transparent;color:#fff}#liveFinishDialog #confirmFinishBtn{background:#fff;color:#aa2937;border-color:#fff}#goalAssistDialog .goal-assist-modal{background:#fff;color:#193d31;border-color:#e1ebe6}#goalAssistDialog .goal-assist-modal .eyebrow,#goalAssistDialog .goal-assist-modal h2{color:#193d31}#goalAssistDialog .assist-choice{color:#fff;border:0;text-align:center;box-shadow:0 8px 18px #15281e26}#goalAssistDialog .assist-choice.team-a{background:linear-gradient(135deg,#2778d2,#174f9a)}#goalAssistDialog .assist-choice.team-b{background:linear-gradient(135deg,#d6535e,#9e2734)}#goalAssistDialog .assist-choice:hover{filter:brightness(1.1);transform:translateY(-1px);color:#fff}</style>');
/* Mode Match v4 — édition avant coup d'envoi et affichage plein écran. */
let liveTeamDraft={A:[],B:[]};
function updateLiveModeControls(){
  let edit=$('#editLiveTeamsBtn');
  if(edit)edit.hidden=!!liveStartedAt;
}
function drawLiveTeamEditor(){
  let render=(side,names)=>names.map(name=>`<button class="live-team-draft-player team-${side.toLowerCase()}" data-live-team-move="${esc(name)}" data-live-team-side="${side}" type="button">${esc(labelForName(name))}<small>→ Team ${side==='A'?'B':'A'}</small></button>`).join('')||'<p class="muted">Aucun joueur</p>';
  $('#liveDraftTeamA').innerHTML=render('A',liveTeamDraft.A);
  $('#liveDraftTeamB').innerHTML=render('B',liveTeamDraft.B);
}
function ensureLiveTeamEditor(){
  if($('#editLiveTeamsBtn'))return;
  $('#launchMatchBtn').insertAdjacentHTML('afterend','<button id="editLiveTeamsBtn" class="secondary live-edit-teams" type="button">⇄ Modifier les équipes</button>');
  document.body.insertAdjacentHTML('beforeend','<dialog id="liveTeamsDialog" class="goal-assist-dialog"><div class="modal goal-assist-modal live-team-editor"><button class="close" type="button" aria-label="Fermer">×</button><p class="eyebrow">AVANT LE COUP D’ENVOI</p><h2>Modifier les équipes</h2><p class="muted">Touche un joueur pour le déplacer dans l’autre équipe.</p><div class="live-draft-grid"><section><h3>TEAM A</h3><div id="liveDraftTeamA" class="live-draft-list"></div></section><section><h3>TEAM B</h3><div id="liveDraftTeamB" class="live-draft-list"></div></section></div><div class="modal-actions"><button id="cancelLiveTeamsBtn" class="secondary" type="button">Annuler</button><button id="saveLiveTeamsBtn" class="primary" type="button">Valider les équipes</button></div></div></dialog>');
  $('#editLiveTeamsBtn').onclick=()=>{let match=liveMatch();if(!match||liveStartedAt)return;liveTeamDraft={A:[...match.a],B:[...match.b]};drawLiveTeamEditor();$('#liveTeamsDialog').showModal()};
  $('#liveTeamsDialog').onclick=e=>{let player=e.target.closest('[data-live-team-move]');if(!player)return;let name=player.dataset.liveTeamMove,from=player.dataset.liveTeamSide,to=from==='A'?'B':'A';liveTeamDraft[from]=liveTeamDraft[from].filter(n=>n!==name);liveTeamDraft[to].push(name);drawLiveTeamEditor()};
  $('#liveTeamsDialog .close').onclick=()=>$('#liveTeamsDialog').close();
  $('#cancelLiveTeamsBtn').onclick=()=>$('#liveTeamsDialog').close();
  $('#saveLiveTeamsBtn').onclick=async()=>{let match=liveMatch();if(!match)return;if(!liveTeamDraft.A.length||!liveTeamDraft.B.length)return toast('Chaque équipe doit avoir au moins un joueur.');if(Math.abs(liveTeamDraft.A.length-liveTeamDraft.B.length)>1)return toast('Les équipes doivent avoir presque le même nombre de joueurs.');if(cloud){let ids=match.playerIds||{},aIds=liveTeamDraft.A.map(n=>ids[n]).filter(Boolean),bIds=liveTeamDraft.B.map(n=>ids[n]).filter(Boolean),a=await db.from('participations').update({team:'A'}).eq('match_id',match.id).in('player_id',aIds),b=await db.from('participations').update({team:'B'}).eq('match_id',match.id).in('player_id',bIds);if(a.error||b.error)return toast((a.error||b.error).message);await cloudLoad()}else{match.a=[...liveTeamDraft.A];match.b=[...liveTeamDraft.B];render()}$('#liveTeamsDialog').close();drawLiveMatch();updateLiveModeControls()};
  $('#launchMatchBtn').addEventListener('click',()=>setTimeout(updateLiveModeControls,0));
}
const openMatchModeBase=openMatchMode;
openMatchMode=async function(match){await openMatchModeBase(match);ensureLiveTeamEditor();updateLiveModeControls()};
async function liveGoal(team,name,assister=null){
  let match=liveMatch(),a=(+match.scoreA||0)+(team==='A'?1:0),b=(+match.scoreB||0)+(team==='B'?1:0);match.goals??={};match.assists??={};
  if(cloud){let score=await db.from('matches').update({score_a:a,score_b:b}).eq('id',match.id);if(score.error)return toast(score.error.message);if(name){let id=match.playerIds[name],goal=(+match.goals[name]||0)+1,q=await db.from('participations').update({goals:goal}).eq('match_id',match.id).eq('player_id',id);if(q.error)return toast(q.error.message)}if(assister){let id=match.playerIds[assister],assist=(+match.assists[assister]||0)+1,q=await db.from('participations').update({assists:assist}).eq('match_id',match.id).eq('player_id',id);if(q.error)return toast(q.error.message)}}
  match.scoreA=a;match.scoreB=b;if(name)match.goals[name]=(+match.goals[name]||0)+1;if(assister)match.assists[assister]=(+match.assists[assister]||0)+1;drawLiveMatch();render();
}
async function finishLiveMatch(){
  let match=liveMatch(),result=+match.scoreA===+match.scoreB?'N':+match.scoreA>+match.scoreB?'A':'B';
  if(cloud){let r=await db.from('matches').update({result,live_started_at:null}).eq('id',match.id);if(r.error)return toast(r.error.message);await cloudLoad()}else{match.result=result;render()}
  localStorage.removeItem(liveFoulKey());$('#liveFinishDialog').close();closeDialog($('#matchModeDialog'));
}
function setFullscreenLabel(){let button=$('#liveFullscreenBtn'),active=!!document.fullscreenElement;if(!button)return;button.textContent=active?'× Quitter le plein écran':'⛶ Basculer en plein écran';button.setAttribute('aria-label',active?'Quitter le plein écran':'Basculer en plein écran')}
const ensureLiveControlsBase=ensureLiveControls;
ensureLiveControls=function(){ensureLiveControlsBase();let button=$('#liveFullscreenBtn');button.onclick=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();screen.orientation?.unlock?.()}else{await (document.querySelector('.match-mode-shell').requestFullscreen?.()||document.querySelector('.match-mode-shell').webkitRequestFullscreen?.());await screen.orientation?.lock?.('landscape')}}catch(_){toast('Le plein écran est indisponible sur cet appareil.')}};if(!button.dataset.fullscreenLabelBound){document.addEventListener('fullscreenchange',setFullscreenLabel);button.dataset.fullscreenLabelBound='true'}setFullscreenLabel()};
document.head.insertAdjacentHTML('beforeend','<style id="live-controls-v4">.live-score-side{flex-direction:column;gap:8px}.live-score-side span{order:-1}.live-edit-teams{display:block;margin:8px auto 0;padding:7px 10px;font-size:10px}.live-team-editor{max-width:min(680px,calc(100vw - 28px))}.live-draft-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:17px 0}.live-draft-grid section{padding:12px;border:1px solid #dde7e1;border-radius:12px}.live-draft-grid section:first-child{background:#edf5ff;border-color:#aed0fa}.live-draft-grid section:last-child{background:#fff0f1;border-color:#f0b5bc}.live-draft-grid h3{margin:0 0 9px;font:800 13px Outfit,sans-serif;letter-spacing:1px}.live-draft-list{display:grid;gap:7px}.live-team-draft-player{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px;border:0;border-radius:9px;color:#fff;font-weight:800;text-align:left}.live-team-draft-player small{font-size:10px;font-weight:700;opacity:.84}.live-team-draft-player.team-a{background:#236fc4}.live-team-draft-player.team-b{background:#c94c58}.live-fullscreen{right:56px;width:auto;min-width:32px;padding:0 9px;font-size:11px;white-space:nowrap}.match-mode-shell:fullscreen{display:flex;min-height:100vh;height:100vh;flex-direction:column}.match-mode-shell:fullscreen .match-mode-header{flex:0 0 auto}.match-mode-shell:fullscreen .live-scoreboard{flex:0 0 auto}.match-mode-shell:fullscreen .live-match-hint{display:none}.match-mode-shell:fullscreen .live-team-grid{display:grid;flex:1;min-height:0;padding-bottom:14px}.match-mode-shell:fullscreen .live-team-panel{display:flex;min-height:0;flex-direction:column}.match-mode-shell:fullscreen .live-players{flex:1;grid-auto-rows:minmax(0,1fr)}.match-mode-shell:fullscreen .live-player{min-height:0}.match-mode-shell:fullscreen .live-match-footer{flex:0 0 auto}@media(max-width:650px){.live-fullscreen{right:51px;font-size:9px;padding:0 6px}.live-draft-grid{grid-template-columns:1fr}}</style>');
/* Mode Match v5 — chrono fiable, finition visuelle et homme du match. */
function liveClock(){
  if(!liveStartedAt){$('#matchClock').textContent='00:00';return}
  let seconds=Math.max(0,Math.floor((Date.now()-new Date(liveStartedAt))/1000));
  $('#matchClock').textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
}
$('#launchMatchBtn').onclick=async()=>{
  let match=liveMatch();if(!match||liveStartedAt)return;
  let startedAt=new Date().toISOString();
  if(cloud){let r=await db.from('matches').update({live_started_at:startedAt}).eq('id',match.id);if(r.error)return toast(r.error.message)}
  liveStartedAt=startedAt;clearInterval(liveClockInterval);liveClockInterval=setInterval(liveClock,1000);updateLiveModeControls();drawLiveMatch();
};
function openLiveMotm(matchId){
  let match=data.matches.find(m=>m.id===matchId);if(!match)return;
  let render=(side,names)=>names.map(name=>`<button class="assist-choice team-${side.toLowerCase()}" data-live-motm="${esc(name)}" type="button">${esc(labelForName(name))}</button>`).join('');
  $('#liveMotmChoices').innerHTML=`${render('A',match.a)}${render('B',match.b)}`;
  $('#liveMotmDialog').dataset.matchId=matchId;
  $('#liveMotmDialog').showModal();
}
$('#liveMotmDialog .goal-assist-modal').classList.add('live-motm-modal');$('#liveMotmChoices').onclick=async e=>{
  let choice=e.target.closest('[data-live-motm]');if(!choice)return;
  let match=data.matches.find(m=>m.id===$('#liveMotmDialog').dataset.matchId),name=choice.dataset.liveMotm;if(!match)return;
  if(cloud){let r=await db.from('matches').update({motm_id:match.playerIds[name]}).eq('id',match.id);if(r.error)return toast(r.error.message);await cloudLoad()}else{match.motm=name;render()}
  $('#liveMotmDialog').close();
};
$('#skipLiveMotmBtn').onclick=()=>$('#liveMotmDialog').close();
async function finishLiveMatch(){
  let match=liveMatch(),matchId=match?.id;if(!match)return;let result=+match.scoreA===+match.scoreB?'N':+match.scoreA>+match.scoreB?'A':'B';
  if(cloud){let r=await db.from('matches').update({result,live_started_at:null}).eq('id',match.id);if(r.error)return toast(r.error.message);await cloudLoad()}else{match.result=result;render()}
  localStorage.removeItem(liveFoulKey());$('#liveFinishDialog').close();closeDialog($('#matchModeDialog'));openLiveMotm(matchId);
}
document.head.insertAdjacentHTML('beforeend','<style id="live-controls-v5">.match-mode-shell{background:#0c533b;box-shadow:0 24px 64px #001b11a8}.match-mode-header{grid-template-columns:minmax(0,1fr) minmax(220px,auto) minmax(0,1fr);grid-template-rows:auto auto;align-items:center;padding:18px 184px 14px 26px}.match-mode-header .eyebrow{align-self:center}.match-mode-header h2{justify-self:center;align-self:end;white-space:nowrap}.live-state{align-self:start;justify-self:center;margin-top:6px}.live-scoreboard{grid-template-columns:1fr minmax(210px,1fr) 1fr;background:#083d2c;border-color:#ffffff2b}.live-score-side{gap:7px}.match-clock{min-width:0}.live-team-panel.team-a{background:#1d6faf;border-color:#91c9f8;box-shadow:none}.live-team-panel.team-b{background:#a83e4b;border-color:#ffabb3;box-shadow:none}.live-player{background:#ffffff14}.live-player:not(:disabled):hover{background:#ffffff24}.live-special-goal{background:#ffffff13}.live-fullscreen{top:12px;right:56px;display:inline-flex;align-items:center;height:32px;border-radius:999px;border-color:#ffffff40;background:#ffffff13;font:800 10px/1 Outfit,sans-serif;letter-spacing:.3px;color:#fff}.live-finish{min-width:220px;padding:15px 28px;border-radius:11px;font:900 13px/1 Outfit,sans-serif;letter-spacing:.8px}.live-finish:disabled{opacity:.38}.match-mode-shell:fullscreen .match-mode-header{padding-right:184px}.match-mode-shell:fullscreen .live-team-grid{gap:16px}.match-mode-shell:fullscreen .live-team-panel{border-radius:14px}.match-mode-shell:fullscreen .live-player{min-height:54px}.live-motm-modal{background:#fff;color:#183d30}.live-motm-modal .eyebrow,.live-motm-modal h2{color:#183d30}.live-motm-modal .muted{color:#60756b}.live-motm-modal .assist-choice{color:#fff;border:0;text-align:center}.live-motm-modal .assist-choice.team-a{background:#236fc4}.live-motm-modal .assist-choice.team-b{background:#c94c58}@media(max-width:760px){.match-mode-header{padding:17px 150px 13px 18px;grid-template-columns:1fr minmax(160px,auto) 1fr}.match-mode-header .eyebrow{font-size:9px}.match-mode-header h2{font-size:15px}.live-scoreboard{grid-template-columns:1fr minmax(150px,.92fr) 1fr}.live-finish{min-width:170px;padding:13px 16px;font-size:11px}}@media(max-width:560px){.match-mode-header{padding-right:112px;grid-template-columns:1fr auto}.match-mode-header .eyebrow{display:none}.match-mode-header h2{grid-column:1;grid-row:1;font-size:13px}.live-state{grid-column:1;grid-row:2}.live-fullscreen{right:51px;max-width:44px;overflow:hidden;padding:0 9px;white-space:nowrap}.live-scoreboard{grid-template-columns:1fr .9fr 1fr}.live-finish{min-width:132px}.match-mode-shell:fullscreen .live-fullscreen{max-width:none}}</style>');
/* Mode Match v6 — alignement et confort plein écran. */
function setFullscreenLabel(){
  let button=$('#liveFullscreenBtn'),active=!!document.fullscreenElement;if(!button)return;
  button.textContent=active?'×':'⛶';
  button.setAttribute('aria-label',active?'Quitter le plein écran':'Basculer en plein écran');
  button.title=active?'Quitter le plein écran':'Basculer en plein écran';
}
document.head.insertAdjacentHTML('beforeend','<style id="live-controls-v6">.match-mode-header,.match-mode-shell:fullscreen .match-mode-header{padding:18px 26px 14px}.match-mode-header{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)}.match-mode-header h2{width:max-content;max-width:calc(100vw - 180px);text-align:center}.live-state{width:max-content}.live-fullscreen{right:58px;width:34px;min-width:34px;height:34px;padding:0;border-radius:9px;justify-content:center;font:900 19px/1 Arial,sans-serif;letter-spacing:0}.live-edit-teams[hidden]{display:none!important}.live-team-editor{background:#fff;color:#193d31;border-color:#dce8e1}.live-team-editor .eyebrow,.live-team-editor h2{color:#193d31}.live-team-editor .muted{color:#61766b}.live-team-editor .live-draft-grid h3{color:#193d31}.match-mode-shell:fullscreen .live-score-side span{font-size:21px;letter-spacing:1.8px}.match-mode-shell:fullscreen .live-score-side b{font-size:96px}.match-mode-shell:fullscreen .match-clock small{font-size:13px;letter-spacing:2px}.match-mode-shell:fullscreen .match-clock strong{font-size:58px}.match-mode-shell:fullscreen .live-launch{padding:12px 17px;font-size:12px}.match-mode-shell:fullscreen .live-team-heading span{font-size:21px}.match-mode-shell:fullscreen .live-team-heading small{font-size:12px}.match-mode-shell:fullscreen .live-player{gap:14px;padding:16px}.match-mode-shell:fullscreen .live-player .mini-avatar{width:45px;height:45px}.match-mode-shell:fullscreen .live-player b{font-size:18px}.match-mode-shell:fullscreen .live-player small{font-size:12px}.match-mode-shell:fullscreen .live-player i{padding:7px 9px;font-size:11px}.match-mode-shell:fullscreen .live-special-goal{min-height:54px;font-size:16px}.match-mode-shell:fullscreen .live-foul{padding:14px 17px;font-size:15px}.match-mode-shell:fullscreen .live-finish{min-width:250px;padding:18px 32px;font-size:15px}@media(max-width:560px){.match-mode-header,.match-mode-shell:fullscreen .match-mode-header{padding:17px 72px 13px 18px}.live-fullscreen{right:52px;width:32px;min-width:32px;height:32px}.match-mode-header h2{max-width:calc(100vw - 115px)}.match-mode-shell:fullscreen .live-player{padding:10px}.match-mode-shell:fullscreen .live-player b{font-size:14px}.match-mode-shell:fullscreen .live-player small{font-size:10px}}</style>');
/* Confirmation de suppression intégrée à l’interface Fives League. */
let pendingDeleteMatchId=null;
function ensureDeleteMatchDialog(){
  if($('#deleteMatchDialog'))return;
  document.body.insertAdjacentHTML('beforeend','<dialog id="deleteMatchDialog" class="delete-match-dialog"><div class="modal delete-match-modal"><button class="close" type="button" aria-label="Annuler">×</button><p class="eyebrow">ACTION IRRÉVERSIBLE</p><h2>Supprimer ce match ?</h2><p id="deleteMatchSummary" class="muted"></p><p class="delete-match-warning">Les buts, passes et participations liés à ce match seront également supprimés.</p><div class="modal-actions"><button id="cancelDeleteMatchBtn" class="secondary" type="button">Annuler</button><button id="confirmDeleteMatchBtn" class="danger" type="button">Supprimer définitivement</button></div></div></dialog>');
  let dialog=$('#deleteMatchDialog'),close=()=>{pendingDeleteMatchId=null;dialog.close()};
  dialog.querySelector('.close').onclick=close;$('#cancelDeleteMatchBtn').onclick=close;dialog.onclick=e=>{if(e.target===dialog)close()};
  $('#confirmDeleteMatchBtn').onclick=async()=>{let match=data.matches.find(m=>m.id===pendingDeleteMatchId);if(!match)return close();let id=match.id;if(cloud){let r=await db.from('matches').delete().eq('id',id);if(r.error)return toast(r.error.message);await cloudLoad()}else{data.matches=data.matches.filter(m=>m.id!==id);render()}close();toast('Match supprimé.')};
}
function requestDeleteMatch(match){
  if(!admin()||!match)return;ensureDeleteMatchDialog();pendingDeleteMatchId=match.id;
  let label=new Date(match.date+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
  $('#deleteMatchSummary').innerHTML=`Le match du <b>${esc(label)}</b> — score <b>${shown(match.scoreA)} — ${shown(match.scoreB)}</b> — va être supprimé.`;
  $('#deleteMatchDialog').showModal();
}
$('#matchList').onclick=e=>{let card=e.target.closest('[data-match-id]');if(!card)return;if(e.target.closest('.reservation-link')){e.stopPropagation();return}let match=data.matches.find(x=>x.id===card.dataset.matchId);if(e.target.closest('.watch-match-btn')){e.stopPropagation();return openMatchVideo(match)}if(e.target.closest('.match-mode-btn')){e.stopPropagation();return openMatchMode(match)}if(e.target.closest('.share-match-btn')){e.stopPropagation();return shareMatchImage(match)}if(e.target.closest('.edit-match-btn')){e.stopPropagation();return editMatch(match)}if(e.target.closest('.delete-match-btn')){e.stopPropagation();return requestDeleteMatch(match)}card.classList.toggle('expanded')};
/* Mode Match v7 — annulation contrôlée des derniers événements. */
let liveGoalHistory=[];
let liveFoulHistory=[];
let liveActionInFlight=false;
function liveGoalHistoryKey(){return `fives-live-goals-${liveMatchId}`}
function liveFoulHistoryKey(){return `fives-live-foul-history-${liveMatchId}`}
function restoreLiveHistory(){
  try{liveGoalHistory=JSON.parse(localStorage.getItem(liveGoalHistoryKey())||'[]')}catch(_){liveGoalHistory=[]}
  try{liveFoulHistory=JSON.parse(localStorage.getItem(liveFoulHistoryKey())||'[]')}catch(_){liveFoulHistory=[]}
}
function persistLiveHistory(){
  localStorage.setItem(liveGoalHistoryKey(),JSON.stringify(liveGoalHistory));
  localStorage.setItem(liveFoulHistoryKey(),JSON.stringify(liveFoulHistory));
}
function ensureLiveUndoControls(){
  if($('#liveUndoToolbar'))return;
  $('#liveMatchHint').insertAdjacentHTML('afterend','<div class="live-match-tools"><span id="liveSyncStatus" class="live-sync-status" role="status" aria-live="polite">Prêt à enregistrer</span><div id="liveUndoToolbar" class="live-undo-toolbar" aria-label="Corrections du match"><button id="undoLiveGoalBtn" class="live-undo" type="button">↶ Annuler le dernier but</button><button id="undoLiveFoulBtn" class="live-undo" type="button">↶ Annuler la dernière faute</button></div></div>');
  $('#undoLiveGoalBtn').onclick=undoLastLiveGoal;
  $('#undoLiveFoulBtn').onclick=undoLastLiveFoul;
}
function refreshLiveUndoControls(){
  let goal=$('#undoLiveGoalBtn'),foul=$('#undoLiveFoulBtn'),started=!!liveStartedAt;
  if(goal)goal.disabled=!started||!liveGoalHistory.length;
  if(foul)foul.disabled=!started||!liveFoulHistory.length;
}
const drawLiveMatchV7=drawLiveMatch;
drawLiveMatch=function(){drawLiveMatchV7();refreshLiveUndoControls()};
const openMatchModeV7=openMatchMode;
openMatchMode=async function(match){
  await openMatchModeV7(match);
  restoreLiveHistory();
  ensureLiveUndoControls();
  refreshLiveUndoControls();
};
function setLiveSyncState(state='ready'){
  let status=$('#liveSyncStatus');if(!status)return;
  let labels={ready:'Prêt à enregistrer',saving:'Enregistrement…',saved:'Sauvegardé',error:'À vérifier'};
  status.textContent=labels[state]||labels.ready;status.dataset.state=state;
}
async function liveGoal(team,name,assister=null){
  if(liveActionInFlight)return;
  let match=liveMatch();if(!match)return;
  let nextA=(+match.scoreA||0)+(team==='A'?1:0),nextB=(+match.scoreB||0)+(team==='B'?1:0),saved=false;
  liveActionInFlight=true;setLiveSyncState('saving');match.goals??={};match.assists??={};
  try{
    if(cloud){
      let score=await db.from('matches').update({score_a:nextA,score_b:nextB}).eq('id',match.id);if(score.error)throw score.error;
      if(name){let playerId=match.playerIds[name],goals=(+match.goals[name]||0)+1,savedGoal=await db.from('participations').update({goals}).eq('match_id',match.id).eq('player_id',playerId);if(savedGoal.error)throw savedGoal.error}
      if(assister){let playerId=match.playerIds[assister],assists=(+match.assists[assister]||0)+1,savedAssist=await db.from('participations').update({assists}).eq('match_id',match.id).eq('player_id',playerId);if(savedAssist.error)throw savedAssist.error}
    }
    match.scoreA=nextA;match.scoreB=nextB;if(name)match.goals[name]=(+match.goals[name]||0)+1;if(assister)match.assists[assister]=(+match.assists[assister]||0)+1;
    liveGoalHistory.push({team,name:name||null,assister:assister||null,at:Date.now()});persistLiveHistory();saved=true;drawLiveMatch();render();
  }catch(error){console.error(error);toast(error.message||'Le but n’a pas pu être enregistré.');setLiveSyncState('error')}
  finally{liveActionInFlight=false;if(saved){setLiveSyncState('saved');setTimeout(()=>setLiveSyncState('ready'),1800)}}
}
async function undoLastLiveGoal(){
  let event=liveGoalHistory.at(-1),match=liveMatch();
  if(!event||!match)return toast('Aucun but à annuler dans ce match.');
  let nextA=Math.max(0,(+match.scoreA||0)-(event.team==='A'?1:0)),nextB=Math.max(0,(+match.scoreB||0)-(event.team==='B'?1:0));
  if(cloud){
    let score=await db.from('matches').update({score_a:nextA,score_b:nextB}).eq('id',match.id);
    if(score.error)return toast(score.error.message);
    if(event.name){
      let playerId=match.playerIds[event.name],goals=Math.max(0,(+match.goals?.[event.name]||0)-1);
      let saved=await db.from('participations').update({goals}).eq('match_id',match.id).eq('player_id',playerId);
      if(saved.error)return toast(saved.error.message);
    }
    if(event.assister){
      let playerId=match.playerIds[event.assister],assists=Math.max(0,(+match.assists?.[event.assister]||0)-1);
      let saved=await db.from('participations').update({assists}).eq('match_id',match.id).eq('player_id',playerId);
      if(saved.error)return toast(saved.error.message);
    }
  }
  match.scoreA=nextA;match.scoreB=nextB;
  if(event.name)match.goals[event.name]=Math.max(0,(+match.goals[event.name]||0)-1);
  if(event.assister)match.assists[event.assister]=Math.max(0,(+match.assists[event.assister]||0)-1);
  liveGoalHistory.pop();
  persistLiveHistory();
  drawLiveMatch();render();
}
function addLiveFoul(team){
  let opponent=team==='A'?'B':'A';
  if((liveFouls[team]||0)>=3)return;
  liveFouls[team]=(liveFouls[team]||0)+1;
  liveFoulHistory.push({team,at:Date.now()});
  localStorage.setItem(liveFoulKey(),JSON.stringify(liveFouls));
  persistLiveHistory();
  if(liveFouls[team]===3){
    $('#livePenaltyTitle').textContent=`PÉNALTY MLS POUR TEAM ${opponent}`;
    $('#livePenaltyDialog').dataset.team=team;
    $('#livePenaltyDialog').showModal();
  }
  drawLiveMatch();
}
function undoLastLiveFoul(){
  let event=liveFoulHistory.at(-1);
  if(!event)return toast('Aucune faute à annuler dans ce match.');
  liveFouls[event.team]=Math.max(0,(liveFouls[event.team]||0)-1);
  liveFoulHistory.pop();
  localStorage.setItem(liveFoulKey(),JSON.stringify(liveFouls));
  persistLiveHistory();
  drawLiveMatch();
}
$('#matchModeDialog').addEventListener('click',e=>{
  let foul=e.target.closest('[data-live-foul]');
  if(!foul)return;
  e.preventDefault();e.stopImmediatePropagation();
  addLiveFoul(foul.dataset.liveFoul);
},true);
function bindPenaltyConfirmV7(){
  let button=$('#penaltyConfirmBtn');
  if(!button||button.dataset.undoBound==='true')return;
  button.dataset.undoBound='true';
  button.onclick=()=>{
    let dialog=$('#livePenaltyDialog'),team=dialog?.dataset.team;
    if(!team)return;
    liveFouls[team]=0;
    liveFoulHistory=liveFoulHistory.filter(event=>event.team!==team);
    localStorage.setItem(liveFoulKey(),JSON.stringify(liveFouls));
    persistLiveHistory();
    dialog.close();
    drawLiveMatch();
  };
}
const ensureLiveControlsV7=ensureLiveControls;
ensureLiveControls=function(){ensureLiveControlsV7();bindPenaltyConfirmV7()};
document.head.insertAdjacentHTML('beforeend','<style id="live-controls-v7">.live-undo-toolbar{display:flex;justify-content:center;gap:9px;margin:-3px 26px 14px}.live-undo{padding:8px 11px;border:1px solid #ffffff45;border-radius:9px;background:#ffffff10;color:#f4fff8;font:800 11px/1 Outfit,sans-serif}.live-undo:not(:disabled):hover{background:#ffffff20}.live-undo:disabled{opacity:.42;cursor:not-allowed}@media(max-width:560px){.live-undo-toolbar{margin:0 12px 12px;gap:6px}.live-undo{padding:8px;font-size:9px}}</style>');const finishLiveMatchV7=finishLiveMatch;
finishLiveMatch=async function(){
  let matchId=liveMatchId;
  await finishLiveMatchV7();
  let match=data.matches.find(item=>item.id===matchId);
  if(match&&match.result&&match.result!=='P'){
    localStorage.removeItem(`fives-live-goals-${matchId}`);
    localStorage.removeItem(`fives-live-foul-history-${matchId}`);
    liveGoalHistory=[];
    liveFoulHistory=[];
  }
};
/* Palmarès et historique v8 — leaders par match et classement des cartes. */
function matchStatLeaders(match){
  let players=[...new Set([...(match.a||[]),...(match.b||[])])];
  let build=(field,icon,label)=>{
    let best=Math.max(0,...players.map(name=>+match[field]?.[name]||0));
    if(!best)return `<span>${icon} ${label} <b>—</b></span>`;
    let leaders=players.filter(name=>(+match[field]?.[name]||0)===best).map(labelForName);
    return `<span>${icon} ${label} <b>${esc(leaders.join(', '))}</b><small>${shown(best,field==='goals'?' but':' passe dé.')}</small></span>`;
  };
  return `<div class="match-stat-leaders">${build('goals','⚽','Meilleur buteur')}${build('assists','🎯','Meilleur passeur')}</div>`;
}
const renderMatchCardV8=renderMatchCard;
renderMatchCard=function(match){
  let card=renderMatchCardV8(match);
  return match.result==='P'?card:card.replace('<div class="match-details"><div>','<div class="match-details"><div>'+matchStatLeaders(match));
};
function recordCardsTable(){
  let st=stats(),rules=[
    ['points',p=>p.m],['weightedRate',p=>p.m],['goals',p=>p.goals>0],['maxGoals',p=>p.maxGoals>0],['topScorerMatches',p=>p.topScorerMatches>0],
    ['assists',p=>p.assists>0],['maxAssists',p=>p.maxAssists>0],['topAssisterMatches',p=>p.topAssisterMatches>0],['contributions',p=>p.contributions>0],['contributionsPerMatch',p=>p.m&&+p.contributionsPerMatch>0],
    ['maxContributions',p=>p.maxContributions>0],['topOffensiveMatches',p=>p.topOffensiveMatches>0],['unbeaten',p=>p.m],['longestWinStreak',p=>p.longestWinStreak>0],['mvp',p=>p.motm>0],['attendance',p=>p.m],['surpriseScore',p=>p.surpriseScore>0],['hatTricks',p=>p.hatTricks>0],['upsetWins',p=>p.upsetWins>0],['chameleonRate',p=>p.teammateCount>=5]
  ],counts=Object.fromEntries(st.map(player=>[player.name,0]));
  rules.forEach(([metric,eligible])=>{
    let candidates=st.filter(eligible),leader=sortedPlayers(candidates,metric)[0];
    if(!leader)return;
    let value=metric==='mvp'?leader.motm:metric==='attendance'?leader.m:+leader[metric];
    candidates.filter(player=>(metric==='mvp'?player.motm:metric==='attendance'?player.m:+player[metric])===value).forEach(player=>counts[player.name]++);
  });
  return [...st].filter(player=>counts[player.name]>0).sort((a,b)=>counts[b.name]-counts[a.name]||a.name.localeCompare(b.name)).map(player=>({...player,recordCards:counts[player.name]}));
}
function renderRankedCards(ranking, score, describe, maxRank = Infinity) {
  const groups = [];
  ranking.forEach(player => {
    const value = score(player);
    const previous = groups.at(-1);
    if (previous?.count === value) previous.players.push(player);
    else groups.push({rank: groups.length + 1, count: value, players: [player]});
  });

  return groups.filter(group => group.rank <= maxRank).map(({rank, players}) => {
    const medal = ['🥇', '🥈', '🥉'][rank - 1];
    const cards = players.map(player => `<article class="podium-row${medal ? ' rank-' + rank : ''}"><span class="medal">${medal || rank + '.'}</span>${avatar(player,'mini-avatar')}<div><b>${esc(playerLabel(player))}${player.injured?' 🏥':''}</b><small>${describe(player)}</small></div></article>`).join('');
    if (!medal || players.length === 1) return cards;
    const place = rank === 1 ? '1re place ex æquo' : rank + 'e place ex æquo';
    return `<div role="group" aria-label="${place}"><p class="record-tie-label">${place}</p><div class="record-tie-cards">${cards}</div></div>`;
  }).join('') || '<p class="muted">Pas encore assez de données.</p>';
}
function openRecordCardsRanking(){
  const ranking = recordCardsTable();
  $('#rankingDialogTitle').textContent='Classement des records';
  $('#rankingDialogExplanation').textContent='Une carte de record est attribuée à chaque joueur en tête d’une des 20 catégories. À nombre égal de cartes, les joueurs partagent la même place.';
  $('#rankingPodium').innerHTML = renderRankedCards(ranking, player => player.recordCards,
    player => shown(player.recordCards, player.recordCards > 1 ? ' cartes de record' : ' carte de record'));
  $('#rankingDialog').showModal();
}
function decorateRecordCardsLeader(){
  let leader=$('#heroStats .record-holder-stat');
  if(!leader)return;
  leader.classList.add('record-cards-trigger');
  leader.tabIndex=0;
  leader.setAttribute('role','button');
  leader.setAttribute('aria-label','Voir le classement des joueurs ayant le plus de cartes de record');
  leader.title='Voir le classement des records';
}
const renderV8=render;
render=function(){renderV8();decorateRecordCardsLeader()};
$('#heroStats').addEventListener('click',event=>{if(event.target.closest('.record-cards-trigger'))openRecordCardsRanking()});
$('#heroStats').addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&event.target.closest('.record-cards-trigger')){event.preventDefault();openRecordCardsRanking()}});
/* Playlist Spotify — interface publique, appels sécurisés vers les fonctions Vercel. */
let spotifySearchResults=[],spotifyRefreshTimer=null,spotifyPlaylistLoading=false,spotifyAddedTrackIds=new Set();
function spotifyScope(){let league=activeLeague?.();return {leagueId:activeLeagueId||'',season:league?.season||'',leagueName:league?.name||'Ligue'}}
async function spotifyFetch(path,options={}){
  let headers={...(options.headers||{})};
  if(options.body&&!headers['Content-Type'])headers['Content-Type']='application/json';
  if(cloud&&db){let session=(await db.auth.getSession()).data.session;if(session)headers.Authorization=`Bearer ${session.access_token}`}
  return fetch(path,{...options,headers});
}
function spotifyArtwork(track){return track.artworkUrl||track.artwork_url||''}
function spotifyTrackCard(track,action=''){
  let image=spotifyArtwork(track),name=track.name||track.track_name||'Titre inconnu',artist=track.artist||track.artist_name||'Artiste inconnu',album=track.album||track.album_name||'';
  return `<article class="spotify-track">${image?`<img src="${esc(image)}" alt="">`:'<span class="spotify-artwork" aria-hidden="true">♫</span>'}<div><b>${esc(name)}</b><small>${esc([artist,album].filter(Boolean).join(' · '))}</small></div>${action}</article>`;
}
function playlistMessage(message,type=''){let target=$('#spotifySearchFeedback');if(target){target.className=`playlist-note ${type}`;target.textContent=message||''}}
function renderSpotifySearchResults(){let target=$('#spotifySearchResults');if(!target)return;target.innerHTML=spotifySearchResults.map(track=>{let added=spotifyAddedTrackIds.has(track.id),label=added?'Ajouté':'+ Ajouter';return spotifyTrackCard(track,`<button class="spotify-add" type="button" data-spotify-add="${esc(track.id)}"${added?' disabled':''}>${label}</button>`)}).join('')}
function renderSpotifyTracks(tracks=[]){let target=$('#spotifyPlaylistTracks'),count=$('#spotifyTrackCount');if(!target||!count)return;count.textContent=`${tracks.length} titre${tracks.length>1?'s':''}`;target.innerHTML=tracks.length?tracks.map(track=>spotifyTrackCard(track)).join(''):'<p class="playlist-empty">La playlist est prête : propose le premier titre.</p>'}
async function loadSpotifyPlaylist(force=false){
  let scope=spotifyScope(),status=$('#spotifyStatusText'),connect=$('#spotifyConnectBtn'),refresh=$('#spotifyRefreshBtn');
  if(!status||!scope.leagueId||!scope.season){if(status)status.textContent='Choisis une ligue et une saison pour utiliser la playlist.';return}
  if(spotifyPlaylistLoading)return;
  spotifyPlaylistLoading=true;
  if(refresh){refresh.disabled=true;refresh.textContent='Actualisation…'}
  status.textContent=force?'Synchronisation avec Spotify…':'Chargement de la playlist…';
  try{
    let cacheBust=force?`&refresh=${Date.now()}`:'',response=await spotifyFetch(`/api/spotify/playlist?leagueId=${encodeURIComponent(scope.leagueId)}&season=${encodeURIComponent(scope.season)}${cacheBust}`,{cache:'no-store'}),payload=await response.json();
    if(!response.ok)throw new Error(payload.error||'Impossible de charger la playlist.');
    let link=$('#openSpotifyPlaylist');renderSpotifyTracks(payload.tracks||[]);
    if(payload.playlist){status.textContent=`Playlist connectée · ${payload.playlist.name}`;link.href=payload.playlist.url;link.hidden=false}else{status.textContent='Aucune playlist encore créée pour cette ligue et cette saison.';link.hidden=true}
    connect.hidden=!(admin(false)&&!payload.connected);
  }catch(error){status.textContent='Playlist momentanément indisponible.';renderSpotifyTracks([]);connect.hidden=!admin(false);console.warn(error)}
  finally{spotifyPlaylistLoading=false;if(refresh){refresh.disabled=false;refresh.textContent='↻ Actualiser'}}
}
async function searchSpotifyTracks(query){
  playlistMessage('Recherche sur Spotify…');$('#spotifySearchResults').innerHTML='';
  try{
    let response=await spotifyFetch(`/api/spotify/search?q=${encodeURIComponent(query)}`),payload=await response.json();
    if(!response.ok)throw new Error(payload.error||'La recherche a échoué.');
    spotifySearchResults=payload.tracks||[];
    playlistMessage(spotifySearchResults.length?`${spotifySearchResults.length} résultat${spotifySearchResults.length>1?'s':''} trouvé${spotifySearchResults.length>1?'s':''}.`:'Aucun résultat trouvé.');
        renderSpotifySearchResults();
  }catch(error){playlistMessage(error.message||'Recherche indisponible.','playlist-error')}
}
async function addSpotifyTrack(id){
  let track=spotifySearchResults.find(item=>item.id===id),scope=spotifyScope();if(!track)return;
  playlistMessage('Ajout du titre à la playlist…');
  try{
    let response=await spotifyFetch('/api/spotify/playlist',{method:'POST',body:JSON.stringify({...scope,track})}),payload=await response.json();
    if(!response.ok)throw new Error(payload.error||'Impossible d’ajouter ce titre.');
    playlistMessage(`« ${track.name} » a été ajouté à la playlist.`, 'playlist-success');
    spotifyAddedTrackIds.add(track.id);renderSpotifySearchResults();await loadSpotifyPlaylist();
  }catch(error){playlistMessage(error.message||'Ajout indisponible.','playlist-error')}
}
async function connectSpotify(){
  try{
    let response=await spotifyFetch('/api/spotify/connect',{method:'POST',body:'{}'}),payload=await response.json();
    if(!response.ok)throw new Error(payload.error||'Connexion Spotify indisponible.');
    window.location.assign(payload.url);
  }catch(error){toast(error.message||'Connexion Spotify indisponible.')}
}
document.addEventListener('DOMContentLoaded',()=>{
  $('#spotifySearchForm')?.addEventListener('submit',event=>{event.preventDefault();let query=$('#spotifySearchInput').value.trim();if(query.length<2)return playlistMessage('Entre au moins deux caractères.','playlist-error');searchSpotifyTracks(query)});
  $('#spotifySearchResults')?.addEventListener('click',event=>{let button=event.target.closest('[data-spotify-add]');if(button)addSpotifyTrack(button.dataset.spotifyAdd)});
  $('#spotifyConnectBtn')?.addEventListener('click',connectSpotify);
  $('#spotifyRefreshBtn')?.addEventListener('click',()=>loadSpotifyPlaylist(true));
  $$('.tab[data-page="playlist"]').forEach(button=>button.addEventListener('click',()=>{
  setTimeout(loadSpotifyPlaylist,0);
  clearInterval(spotifyRefreshTimer);
  spotifyRefreshTimer=setInterval(()=>{if($('#playlist')?.classList.contains('active'))loadSpotifyPlaylist()},30000);
}));
  if(new URLSearchParams(location.search).get('spotify')==='connected'){history.replaceState({},'',location.pathname+location.hash);toast('Spotify est maintenant connecté.');setTimeout(loadSpotifyPlaylist,250)}
});
const cloudLoadPlaylist=cloudLoad;
cloudLoad=async function(){await cloudLoadPlaylist();if($('#playlist')?.classList.contains('active'))loadSpotifyPlaylist()};
/* Accueil et fiabilité statistique — indicateurs lisibles malgré de petits échantillons. */
function statisticReliability(player){
  let games=player?.m||0;
  if(!games)return {key:'none',label:'Aucune donnée',note:'Aucun match enregistré'};
  if(games<3)return {key:'limited',label:'À confirmer',note:`${games} match${games>1?'s':''} : données limitées`};
  if(games<7)return {key:'medium',label:'À suivre',note:`${games} matchs : tendance à suivre`};
  return {key:'solid',label:'Fiable',note:`${games} matchs : statistique fiable`};
}
function confidenceBadge(player){let confidence=statisticReliability(player);return `<span class="stat-confidence ${confidence.key}" title="${esc(confidence.note)}">${esc(confidence.label)}</span>`}
const statisticsWithConfidence=stats;
stats=function(){let list=statisticsWithConfidence();list.forEach(player=>player.statConfidence=statisticReliability(player));return list};
function renderHomeDashboard(st=stats()){
  let pulse=$('#homeSeasonPulse'),leaders=$('#homeLeaders'),upcomingCard=$('#homeUpcomingMatch'),homeRecord=$('#homeRecordHolder'),rankingRecord=$('#rankingRecordHolder'),homePitch=$('#homeBestFivePitch'),homeChance=$('#homeBestFiveWinChance');if(!pulse||!leaders)return;
  let completed=data.matches.filter(match=>match.result!=='P'),upcoming=data.matches.filter(match=>match.result==='P'&&!isUnplayedMatch(match)).sort((a,b)=>`${a.date}${a.kickoffTime||''}`.localeCompare(`${b.date}${b.kickoffTime||''}`))[0],formatDate=value=>new Date(value+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).replace(/^./, firstLetter => firstLetter.toLocaleUpperCase('fr-FR'));
  let upcomingTime=upcoming?.kickoffTime?`Coup d’envoi à <b>${esc(upcoming.kickoffTime.replace(':','h'))}</b>`:'Horaire à confirmer';
  if(upcomingCard){
    let team=(side,names,shirt)=>`<section class="home-upcoming-team home-upcoming-team-${side.toLowerCase()}" style="--shirt-color:${predictionColors({shirtA:shirt,shirtB:shirt})[side]};border-left-color:var(--shirt-color)"><h4>Team ${side}</h4>${shirtBadge(shirt)||'<small class="home-shirt-undefined">Maillot à définir</small>'}<p class="home-team-players">${names.length?names.map(name=>esc(labelForName(name))).join(', '):'Joueurs à confirmer'}</p></section>`;
    upcomingCard.innerHTML=upcoming?`<div class="home-card-heading"><span class="home-card-icon" aria-hidden="true">⏳</span><section><p class="eyebrow">MATCH À VENIR</p><h3>${esc(formatDate(upcoming.date))}</h3><p>${upcomingTime}</p></section></div><section class="home-upcoming-teams" aria-label="Équipes et joueurs convoqués">${team('A',upcoming.a,upcoming.shirtA)}${team('B',upcoming.b,upcoming.shirtB)}</section>${matchVenue(upcoming.address)}${reservationLink(upcoming.reservationUrl)}`:`<div class="home-card-heading"><span class="home-card-icon" aria-hidden="true">📅</span><section><p class="eyebrow">MATCH À VENIR</p><h3>Aucun match programmé</h3><p>La prochaine feuille de match apparaîtra ici.</p></section></div>`;
  }
  let totalGoals=completed.reduce((sum,match)=>sum+(+match.scoreA||0)+(+match.scoreB||0),0),totalSpent=completed.length*10*16.5,activePlayers=st.filter(player=>player.m>0),averagePlayerSpent=activePlayers.length?activePlayers.reduce((sum,player)=>sum+player.m*16.5,0)/activePlayers.length:0,draws=completed.filter(match=>(+match.scoreA||0)===(+match.scoreB||0)).length,mostGoals=completed.reduce((max,match)=>Math.max(max,(+match.scoreA||0)+(+match.scoreB||0)),0),averageGoals=completed.length?totalGoals/completed.length:0,averageGap=completed.length?completed.reduce((sum,match)=>sum+Math.abs((+match.scoreA||0)-(+match.scoreB||0)),0)/completed.length:0,money=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(totalSpent),averageMoney=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(averagePlayerSpent);
  let biggestUpset = null;
  let predictedMatchCount = 0;
  let confirmedPredictions = 0;
  const shirtLosses = new Map();
  const chronological = [...completed].sort((a, b) =>
    a.date.localeCompare(b.date) || (a.kickoffTime || '').localeCompare(b.kickoffTime || '')
  );
  for (const match of chronological) {
    if (match.result === 'N') continue;
    if (match.result !== 'A' && match.result !== 'B') continue;

    const teamAWon = match.result === 'A';
    const prediction = storedPrediction(match);
    if (prediction !== null) {
      if (prediction !== 50) {
        predictedMatchCount++;
        if ((prediction > 50 ? 'A' : 'B') === match.result) confirmedPredictions++;
      }
      const winnerChance = teamAWon ? prediction : 100 - prediction;
      if (winnerChance < 50 && (biggestUpset === null || winnerChance < biggestUpset)) {
        biggestUpset = winnerChance;
      }
    }
    const shirt = teamAWon ? match.shirtB : match.shirtA;
    if (shirt) shirtLosses.set(shirt, (shirtLosses.get(shirt) ?? 0) + 1);
  }
  const maxShirtLosses = Math.max(0, ...shirtOptions.map(([key]) => shirtLosses.get(key) ?? 0));
  const losingShirts = maxShirtLosses
    ? shirtOptions.filter(([key]) => shirtLosses.get(key) === maxShirtLosses)
    : [];
  const shirtLabels = losingShirts.map(([, label]) => label).join(', ');
  const shirtLabel = losingShirts.length > 1 ? 'Ex æquo' : shirtLabels || '—';
  pulse.innerHTML=`<div><b>${money}</b><small>dépensés dans les fives</small></div><div><b>${shown(completed.length)}</b><small>match${completed.length>1?'s':''} joué${completed.length>1?'s':''}</small></div><div><b>${shown(data.players.length)}</b><small>joueur${data.players.length>1?'s':''} inscrit${data.players.length>1?'s':''}</small></div><div><b>${shown(totalGoals)}</b><small>buts enregistrés</small></div><div><b>${completed.length?averageGoals.toFixed(1).replace('.',','):'—'}</b><small>buts par match</small></div><div><b>${activePlayers.length?averageMoney:'—'}</b><small>budget moyen par joueur</small></div><div><b>${shown(draws)}</b><small>match${draws>1?'s':''} nul${draws>1?'s':''}</small></div><div><b>${completed.length?averageGap.toFixed(1).replace('.',','):'—'}</b><small>écart moyen au score</small></div><div><b>${shown(mostGoals)}</b><small>record de buts en un match</small></div><div><b>${biggestUpset === null ? '—' : shown(biggestUpset) + ' %'}</b><small>Plus grosse surprise</small></div><div><b>${predictedMatchCount ? shown(Math.round(confirmedPredictions/predictedMatchCount*100)) + ' %' : '—'}</b><small>pronostics confirmés</small></div><div title="${esc(shirtLabels)}"><b class="home-pulse-shirt">${esc(shirtLabel)}</b><small>${maxShirtLosses ? `${shown(maxShirtLosses)} défaite${maxShirtLosses > 1 ? 's' : ''}${losingShirts.length > 1 ? ` · ${esc(shirtLabels)}` : ''}` : 'Maillot le plus battu'}</small></div>`;
  leaders.setAttribute('aria-label','Cartes des trophées de la saison. Fais défiler verticalement pour les consulter.');
  leaders.innerHTML=$('#trophyGrid')?.innerHTML||'<p class="muted">Les cartes de trophées apparaîtront après le premier match.</p>';
  let record=recordCardsTable()[0],recordMarkup=record?`<button type="button" class="record-summary-card"><span>🏅</span>${avatar(record,'trophy-avatar')}<div><small>LE PLUS DE RECORDS</small><b>${esc(playerLabel(record))}</b><em>${shown(record.recordCards)} carte${record.recordCards>1?'s':''} de record</em></div><i>Voir le classement →</i></button>`:'<p class="muted">Le détenteur de records apparaîtra après les premiers matchs.</p>';
  if(homeRecord)homeRecord.innerHTML=recordMarkup;
  if(rankingRecord)rankingRecord.innerHTML=record?`<button type="button" class="ranking-record-summary"><span>🏅</span>${avatar(record,'trophy-avatar')}<div><small>DÉTENTEUR DE RECORDS</small><b>${esc(playerLabel(record))}</b><em>${shown(record.recordCards)} carte${record.recordCards>1?'s':''} de record</em></div></button>`:'';
  if(homePitch)homePitch.innerHTML=homeBestFiveMarkup;
  if(homeChance)homeChance.textContent=homeBestFiveChance;
}
const renderWithHomeDashboard=render;
render=function(){renderWithHomeDashboard();renderHomeDashboard(stats())};
/* Historique : la vidéo devient un aperçu large dans l'espace de droite. */
const renderMatchCardWithVideoPreview=renderMatchCard;
renderMatchCard=function(match){
  let card=renderMatchCardWithVideoPreview(match);
  if(match.result==='P'||!youtubeId(match.youtubeUrl))return card;
  let template=document.createElement('template');
  template.innerHTML=card;
  let video=template.content.querySelector('.match-video-card'),details=template.content.querySelector('.match-details');
  if(!video||!details)return card;
  video.remove();
  let preview=document.createElement('aside');
  preview.className='match-video-feature';
  preview.setAttribute('aria-label','Vidéo du match');
  preview.append(video);
  details.append(preview);
  return template.innerHTML;
};
document.addEventListener('click',event=>{let button=event.target.closest('[data-home-page]');if(button)activatePage(button.dataset.homePage)});
/* Les matchs à venir peuvent aussi être annulés par un administrateur. */
const renderMatchCardWithUpcomingDelete=renderMatchCard;
renderMatchCard=function(match){
  let card=renderMatchCardWithUpcomingDelete(match);
  if(match.result!=='P'||!admin(false))return card;
  let template=document.createElement('template');
  template.innerHTML=card;
  let edit=template.content.querySelector('.edit-match-btn');
  if(!edit)return card;
  let actions=document.createElement('div'),remove=document.createElement('button');
  actions.className='upcoming-edit-actions';
  remove.type='button';
  remove.className='danger compact delete-match-btn';
  remove.textContent='🗑️ Supprimer le match';
  edit.replaceWith(actions);
  actions.append(edit,remove);
  return template.innerHTML;
};
/* Une composition ne peut être générée qu'avec deux effectifs identiques. */
$('#generateTeamsBtn').onclick=()=>{
  if(composeMode==='manual'){
    if(!composeManual.A.length||!composeManual.B.length)return toast('Place au moins un joueur dans chaque équipe.');
    if(composeManual.A.length!==composeManual.B.length)return toast('Le nombre de joueurs doit être égal dans les deux équipes.');
    return showTeams({A:[...composeManual.A],B:[...composeManual.B]});
  }
  if(composeSheet.length<2)return toast('Ajoute au moins deux joueurs à la feuille de match.');
  if(composeSheet.length%2)return toast('Le nombre de joueurs doit être égal dans les deux équipes. Ajoute ou retire un joueur de la feuille de match.');
  showTeams(composeMode==='fair'?fair(composeSheet):composeMode==='human'?human(composeSheet):composeMode==='rotation'?rotationTeams(composeSheet):random(composeSheet));
};
/* Tableau tactique des matchs à venir. */
let strategyDraft=null;
function strategyPlayerId(match,name){return match.playerIds?.[name]||player(name)?.id||name}
function strategyTeamNames(match,team){return team==='A'?match.a:match.b}
function emptyStrategyPositions(){return {}}
function strategyNameForId(match,id){return [...match.a,...match.b].find(name=>String(strategyPlayerId(match,name))===String(id))||''}
function ensureStrategyDialog(){
  if($('#strategyDialog'))return;
  document.body.insertAdjacentHTML('beforeend',`<dialog id="strategyDialog" class="strategy-dialog"><div class="strategy-modal"><button class="close" type="button" aria-label="Fermer">×</button><p class="eyebrow">TABLEAU TACTIQUE</p><h2 id="strategyTitle">Préparer la stratégie</h2><p class="strategy-intro" id="strategyIntro">Choisis le joueur concerné, puis crée ou consulte les plans de son équipe.</p><section id="strategyAuthorStep" class="strategy-author-step"><label>Qui se connecte ?<select id="strategyAuthorSelect"></select></label><button id="strategyAuthorContinueBtn" type="button" class="primary">Continuer</button></section><section id="strategyChoiceStep" class="strategy-choice-step" hidden><p class="eyebrow" id="strategyChoiceTeam">TEAM A</p><h3>Que veux-tu faire ?</h3><div class="strategy-choice-actions"><button id="strategyCreateChoice" type="button" class="strategy-choice primary"><b>⚽ Élaborer une stratégie</b><span>Place les joueurs de ton équipe sur un terrain vierge.</span></button><button id="strategyBrowseChoice" type="button" class="strategy-choice secondary"><b>👀 Voir les stratégies existantes</b><span>Consulte uniquement les propositions de ton équipe.</span></button></div><button id="strategyChangeAuthorBtn" type="button" class="link-button">← Changer de joueur</button></section><section id="strategyEditor" hidden><button id="strategyBackToChoiceBtn" type="button" class="link-button">← Retour aux choix</button><div id="strategyCreatePanel"><div class="strategy-workspace"><aside class="strategy-roster"><p class="eyebrow" id="strategyTeamLabel">TEAM A</p><h3>Les joueurs de l’équipe</h3><p>Sur ordinateur, glisse un joueur directement sur le terrain. Sur mobile, touche son nom pour l’ajouter.</p><div id="strategyRosterList" class="strategy-roster-list"></div></aside><div class="strategy-pitch-wrap"><div class="strategy-pitch-head"><h3>Le terrain</h3><small>Terrain vierge · place les joueurs librement</small></div><div id="strategyPitch" class="strategy-pitch"></div></div></div><div class="strategy-note"><label>Nom de la proposition<input id="strategyProposalTitle" maxlength="80" placeholder="Ex. Plan A · pressing haut"></label><label>Explication pour l’équipe (facultatif)<textarea id="strategyProposalNote" maxlength="600" placeholder="Consignes, coups de pied arrêtés, rôle de chacun…"></textarea></label></div><div class="strategy-actions"><button id="strategyResetBtn" class="secondary" type="button">Vider le terrain</button><button id="strategySaveBtn" class="primary" type="button">Partager avec mon équipe</button></div></div><section class="strategy-proposals"><p class="eyebrow">PROPOSITIONS DE L’ÉQUIPE</p><h3 id="strategyProposalsTitle">Plans disponibles</h3><div id="strategyProposalList" class="strategy-proposal-list"></div></section></section></div></dialog>`);
  let dialog=$('#strategyDialog');
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.onclick=event=>{if(event.target===dialog)dialog.close()};
  $('#strategyAuthorContinueBtn').onclick=()=>{let name=$('#strategyAuthorSelect').value,match=strategyDraft?.match;if(!match||!name)return;let team=match.a.includes(name)?'A':'B';strategyDraft={...strategyDraft,author:name,team,positions:emptyStrategyPositions()};showStrategyChoice()};
  $('#strategyCreateChoice').onclick=()=>openStrategyMode('create');
  $('#strategyBrowseChoice').onclick=()=>openStrategyMode('browse');
  $('#strategyChangeAuthorBtn').onclick=()=>{$('#strategyChoiceStep').hidden=true;$('#strategyAuthorStep').hidden=false};
  $('#strategyBackToChoiceBtn').onclick=()=>showStrategyChoice();
  $('#strategyResetBtn').onclick=()=>{if(!strategyDraft)return;strategyDraft.positions=emptyStrategyPositions();renderStrategyBoard()};
  $('#strategySaveBtn').onclick=saveMatchStrategy;
}
function showStrategyChoice(){let draft=strategyDraft;if(!draft)return;$('#strategyAuthorStep').hidden=true;$('#strategyEditor').hidden=true;$('#strategyChoiceStep').hidden=false;$('#strategyChoiceTeam').textContent=`TEAM ${draft.team} · ${labelForName(draft.author)}`;renderStrategyProposals()}
function openStrategyMode(mode){let draft=strategyDraft;if(!draft)return;draft.mode=mode;let creating=mode==='create';$('#strategyChoiceStep').hidden=true;$('#strategyEditor').hidden=false;$('#strategyCreatePanel').hidden=!creating;$('#strategyTeamLabel').textContent=`TEAM ${draft.team}`;$('#strategyProposalsTitle').textContent=creating?'Plans déjà proposés':'Stratégies existantes';if(creating){draft.positions=emptyStrategyPositions();$('#strategyProposalTitle').value=`Plan de ${labelForName(draft.author)}`;$('#strategyProposalNote').value='';renderStrategyBoard()}renderStrategyProposals()}
function renderStrategyBoard(){
  let draft=strategyDraft,match=draft?.match,field=$('#strategyPitch'),roster=$('#strategyRosterList');if(!draft||!match||!field||!roster)return;
  let names=strategyTeamNames(match,draft.team),placed=id=>Boolean(draft.positions[id]);
  roster.innerHTML=names.map(name=>{let p=player(name),id=strategyPlayerId(match,name);return `<button type="button" draggable="true" class="strategy-roster-player${placed(id)?' is-placed':''}" data-roster-player-id="${esc(id)}">${avatar(p,'mini-avatar')}<span><b>${esc(labelForName(name))}</b><small>${esc(positionLabel(p?.position))}${placed(id)?' · sur le terrain':''}</small></span><em>↗</em></button>`}).join('');
  field.innerHTML='<i class="strategy-circle"></i><i class="strategy-goal-area strategy-goal-top"></i><i class="strategy-goal-area strategy-goal-bottom"></i><i class="strategy-goal-net strategy-goal-net-top"></i><i class="strategy-goal-net strategy-goal-net-bottom"></i>'+names.filter(name=>placed(strategyPlayerId(match,name))).map(name=>{let id=strategyPlayerId(match,name),point=draft.positions[id];return `<button type="button" draggable="true" class="strategy-token team-${draft.team.toLowerCase()}" data-strategy-player-id="${esc(id)}" style="left:${point.x}%;top:${point.y}%" aria-label="Déplacer ${esc(labelForName(name))}"><span>${esc(labelForName(name))}</span></button>`}).join('');
  let setPoint=(id,clientX,clientY)=>{let rect=field.getBoundingClientRect(),x=clamp((clientX-rect.left)/rect.width*100,6,94),y=clamp((clientY-rect.top)/rect.height*100,7,93);draft.positions[id]={x:Math.round(x),y:Math.round(y)};renderStrategyBoard()};
  let draggedId='';
  field.ondragover=event=>event.preventDefault();
  field.ondrop=event=>{event.preventDefault();let id=event.dataTransfer?.getData('text/strategy-player')||draggedId;if(id)setPoint(id,event.clientX,event.clientY);draggedId=''};
  field.querySelectorAll('[data-strategy-player-id]').forEach(token=>{token.ondragstart=event=>{draggedId=token.dataset.strategyPlayerId;event.dataTransfer?.setData('text/strategy-player',draggedId)};token.onpointerdown=event=>{if(event.pointerType==='mouse')return;let id=token.dataset.strategyPlayerId,move=pointer=>{let rect=field.getBoundingClientRect(),x=clamp((pointer.clientX-rect.left)/rect.width*100,6,94),y=clamp((pointer.clientY-rect.top)/rect.height*100,7,93);draft.positions[id]={x:Math.round(x),y:Math.round(y)};token.style.left=`${x}%`;token.style.top=`${y}%`},stop=pointer=>{try{token.releasePointerCapture(pointer.pointerId)}catch(_){};renderStrategyBoard()};token.setPointerCapture(event.pointerId);move(event);token.onpointermove=move;token.onpointerup=stop;token.onpointercancel=stop}});
  roster.querySelectorAll('[data-roster-player-id]').forEach(button=>{button.ondragstart=event=>{draggedId=button.dataset.rosterPlayerId;event.dataTransfer?.setData('text/strategy-player',draggedId)};button.onclick=()=>{let next=Object.keys(draft.positions).length,slot=[[50,84],[22,68],[78,68],[50,57],[22,38],[78,38],[50,22]][next]||[50,50],id=button.dataset.rosterPlayerId;draft.positions[id]={x:slot[0],y:slot[1]};renderStrategyBoard()}});
}
function strategyMini(strategy,team){let formation=strategy.formation||{};return `<div class="strategy-mini-pitch">${Object.entries(formation).map(([id,point])=>`<i class="strategy-mini-dot team-${team.toLowerCase()}" style="left:${clamp(+point.x||50,0,100)}%;top:${clamp(+point.y||50,0,100)}%"></i>`).join('')}</div>`}
function renderStrategyProposals(){let root=$('#strategyProposalList'),heading=$('#strategyProposalsTitle'),draft=strategyDraft;if(!root||!draft)return;let list=(draft.strategies||[]).filter(item=>item.team===draft.team);heading.textContent=`${draft.mode==='browse'?'Stratégies existantes':'Plans disponibles'} · Team ${draft.team}`;root.innerHTML=list.length?list.map(item=>`<article class="strategy-proposal">${strategyMini(item,draft.team)}<div><b>${esc(item.title||'Proposition tactique')}</b><small>par ${esc(item.strategist?.name?playerLabel(item.strategist):strategyNameForId(draft.match,item.strategist_id)||'un joueur')}</small>${item.note?`<p>${esc(item.note)}</p>`:''}</div></article>`).join(''):'<p class="strategy-empty">Aucune proposition pour le moment. Créez le premier plan de jeu.</p>'}
async function loadMatchStrategies(match){
  if(!cloud)return match.strategies||[];
  let query=await db.from('match_strategies').select('id,team,title,note,formation,created_at,strategist_id,strategist:players!match_strategies_strategist_id_fkey(name,last_name)').eq('match_id',match.id).order('created_at',{ascending:false});
  if(query.error)throw query.error;
  match.strategies=query.data||[];return match.strategies;
}
async function openMatchStrategy(match){
  ensureStrategyDialog();
  let dialog=$('#strategyDialog');strategyDraft={match,strategies:[]};
  $('#strategyTitle').textContent=`Stratégie · match du ${new Date(match.date+'T12:00').toLocaleDateString('fr-FR')}`;
  $('#strategyIntro').textContent='Choisis le joueur qui propose le plan : seules les stratégies de son équipe seront affichées.';
  $('#strategyAuthorStep').hidden=false;$('#strategyEditor').hidden=true;
  $('#strategyAuthorSelect').innerHTML=[...match.a,...match.b].map(name=>`<option value="${esc(name)}">${esc(labelForName(name))} · Team ${match.a.includes(name)?'A':'B'}</option>`).join('');
  try{strategyDraft.strategies=await loadMatchStrategies(match)}catch(error){console.warn(error);toast('Les stratégies ne sont pas encore disponibles. Réessaie dans un instant.');return}
  dialog.showModal();
}
async function saveMatchStrategy(){
  let draft=strategyDraft,match=draft?.match;if(!draft?.author||!match)return;
  let title=$('#strategyProposalTitle').value.trim()||`Plan de ${labelForName(draft.author)}`,note=$('#strategyProposalNote').value.trim(),strategistId=strategyPlayerId(match,draft.author),record={match_id:match.id,strategist_id:strategistId,team:draft.team,title,formation:draft.positions,note};
  $('#strategySaveBtn').disabled=true;
  try{
    if(cloud){let response=await fetch('/api/match-strategy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record)}),payload=await response.json();if(!response.ok)throw new Error(payload.error||'Impossible de partager cette stratégie.');let saved={...payload.strategy,strategist:player(draft.author)};draft.strategies.unshift(saved);match.strategies=draft.strategies}else{let saved={...record,id:crypto.randomUUID(),created_at:new Date().toISOString(),strategist:player(draft.author)};match.strategies??=[];match.strategies.unshift(saved);draft.strategies=match.strategies}
    $('#strategyProposalTitle').value=`Plan de ${labelForName(draft.author)}`;$('#strategyProposalNote').value='';draft.positions=emptyStrategyPositions();renderStrategyBoard();renderStrategyProposals();toast('Stratégie partagée avec la Team '+draft.team+'.');
  }catch(error){toast(error.message||'Impossible de partager cette stratégie.')}finally{$('#strategySaveBtn').disabled=false}
}
// Les stratégies restent disponibles dans l'environnement de test, mais ne sont
// volontairement pas exposées dans l'interface de production.
$('#settingsBtn').addEventListener('click',()=>{let setting=$('#composerAccessSetting'),toggle=$('#composerAccessToggle');setting.hidden=!admin(false);toggle.checked=appSettings.composer_for_visitors===true;toggle.onchange=async event=>{let value=event.target.checked;if(cloud){let result=await db.from('app_settings').update({composer_for_visitors:value,updated_at:new Date().toISOString()}).eq('id','global');if(result.error){event.target.checked=!value;return toast(result.error.message)}}appSettings.composer_for_visitors=value;updateComposerAccess();toast(value?'Composer ouvert aux visiteurs.':'Composer réservé aux administrateurs.')}});
const compositionModeMeta={fair:['⚖️','Impartial'],human:['🌶️','Audacieux'],rotation:['🔄','Rotation'],random:['🎲','Aléatoire'],manual:['✋','Manuel']};
const compositionModeLabel=mode=>compositionModeMeta[mode]?.[1]||'Non renseigné';
const compositionModeBadge=mode=>mode&&compositionModeMeta[mode]?`<span class="composition-mode-badge">${compositionModeMeta[mode][0]} Composition ${compositionModeMeta[mode][1]}</span>`:'';
let latestGeneratedComposition=null;

const cloudLoadWithCompositionModes=cloudLoad;
cloudLoad=async function(){await cloudLoadWithCompositionModes();if(!cloud||!activeLeagueId)return;let query=await db.from('matches').select('id,composition_mode').eq('league_id',activeLeagueId);if(query.error){compositionModeReady=false;return}compositionModeReady=true;let modes=new Map((query.data||[]).map(row=>[row.id,row.composition_mode||'']));data.matches.forEach(match=>match.compositionMode=modes.get(match.id)||'');render()};

const resetMatchWithCompositionMode=resetMatch;
resetMatch=function(){resetMatchWithCompositionMode();$('#matchCompositionMode').value=''};
const editMatchWithCompositionMode=editMatch;
editMatch=function(match){editMatchWithCompositionMode(match);$('#matchCompositionMode').value=match.compositionMode||''};

const renderMatchCardWithCompositionMode=renderMatchCard;
renderMatchCard=function(match){let card=renderMatchCardWithCompositionMode(match),badge=compositionModeBadge(match.compositionMode);if(!badge)return card;let template=document.createElement('template');template.innerHTML=card;let bar=template.content.querySelector('.prediction-bar, .match-odds > i'),target=template.content.querySelector('.match-prediction-history, .match-odds');if(bar)bar.insertAdjacentHTML('afterend',badge);else target?.insertAdjacentHTML('beforeend',badge);return template.innerHTML};

const showTeamsWithCompositionMode=showTeams;
showTeams=function(teams){latestGeneratedComposition={mode:composeMode,A:[...teams.A],B:[...teams.B]};showTeamsWithCompositionMode(teams);if(admin(false))$('#builderResult').insertAdjacentHTML('beforeend','<button class="secondary create-composed-match" type="button">📅 Créer le match à venir</button>')};
$('#builderResult').addEventListener('click',event=>{if(!event.target.closest('.create-composed-match')||!latestGeneratedComposition||!admin())return;resetMatch();matchDraft={A:[...latestGeneratedComposition.A],B:[...latestGeneratedComposition.B]};$('#matchCompositionMode').value=latestGeneratedComposition.mode;$('#matchDate').value=today();drawMatch();updateMatchAction();$('#matchDialog').showModal()});

render();

/* Joueurs externes — invités ponctuels, jamais ajoutés à l'effectif/statistiques. */
const externalKey=()=>`external:${crypto.randomUUID()}`;
const externalStub=(name,key=externalKey(),id=null)=>({id:null,externalId:id,key,name:name.trim(),position:'polyvalent',active:false,external:true});
function externalTemplateChip(context){let b=document.createElement('button');b.type='button';b.className='drag-player external-player external-template';b.draggable=true;b.innerHTML='<span>👤 Joueur externe</span>';b.ondragstart=e=>{e.dataTransfer.setData('text/plain',JSON.stringify({context,externalTemplate:true}));e.dataTransfer.effectAllowed='copy'};b.onclick=()=>addExternalTemplate(context,context==='match'?(matchDraft.A.length<=matchDraft.B.length?'A':'B'):context==='composeManual'?'A':'sheet');return b}
function addExternalTemplate(context,target){let key=externalKey(),number=context==='match'?Object.keys(matchDraft.externals||{}).length+1:composerExternalKeys.size+1,name=`Joueur externe ${number}`;externalPlayers.set(key,externalStub(name,key));if(context==='match'){matchDraft.externals??={};matchDraft.externals[key]=externalPlayers.get(key);moveMatch(key,target)}else{composerExternalKeys.add(key);if(context==='composeManual')moveManual(key,target);else moveCompose(key,target)}}
function externalRows(matchId,team,names,draft=matchDraft){return names.filter(isExternal).map(name=>({id:draft.externals?.[name]?.externalId||externalPlayers.get(name)?.externalId||undefined,match_id:matchId,name:labelForName(name),team,goals:+(draft.externals?.[name]?.goals??0)||0,assists:+(draft.externals?.[name]?.assists??0)||0})).map(row=>{if(!row.id)delete row.id;return row})}
function matchExternalMap(match){return Object.fromEntries(Object.entries(match?.externalPlayers||{}).map(([key,value])=>[key,{...value,goals:+match.goals?.[key]||0,assists:+match.assists?.[key]||0}]))}

const resetMatchWithExternals=resetMatch;
resetMatch=function(){resetMatchWithExternals();matchDraft.externals={};let input=$('#matchExternalName');if(input)input.value=''};
const editMatchWithExternals=editMatch;
editMatch=function(match){editMatchWithExternals(match);matchDraft.externals=matchExternalMap(match);drawMatch()};
const drawMatchWithExternals=drawMatch;
drawMatch=function(){drawMatchWithExternals();matchDraft.externals??={};let pool=$('#matchPool'),externalNames=Object.keys(matchDraft.externals).filter(name=>!matchDraft.A.includes(name)&&!matchDraft.B.includes(name));externalNames.forEach(name=>pool.append(chip(name,'match','pool')));pool.append(externalTemplateChip('match'));$('#availableCount').textContent=Math.max(0,pool.children.length-1);$('#motm').innerHTML=`<option value="">— ${L('Sélectionner','Select')} —</option>`+[...matchDraft.A,...matchDraft.B].filter(name=>!isExternal(name)).map(name=>`<option value="${esc(name)}">${esc(labelForName(name))}</option>`).join('')};

const drawComposerWithExternals=drawComposer;
drawComposer=function(){drawComposerWithExternals();if(!$('#composeBench'))return;if(composeMode==='manual'){let bench=$('#composeManualBench');bench.append(externalTemplateChip('composeManual'));$('#manualBenchCount').textContent=Math.max(0,bench.children.length-1);$('#manualTeamACount').textContent=composeManual.A.length;$('#manualTeamBCount').textContent=composeManual.B.length;return}let bench=$('#composeBench');bench.append(externalTemplateChip('compose'));$('#benchCount').textContent=Math.max(0,bench.children.length-1);$('#sheetCount').textContent=composeSheet.length};

const cloudLoadWithExternalParticipants=cloudLoad;
cloudLoad=async function(){
  await cloudLoadWithExternalParticipants();
  if(!cloud||!activeLeagueId)return;
  let ids=data.matches.map(match=>match.id);externalPlayers=new Map();
  if(!ids.length){render();return}
  let query=await db.from('external_participations').select('id,match_id,name,team,goals,assists').in('match_id',ids);
  if(query.error){externalReady=false;console.warn('Joueurs externes indisponibles :',query.error.message);render();return}
  externalReady=true;
  data.matches.forEach(match=>match.externalPlayers={});
  (query.data||[]).forEach(row=>{let match=data.matches.find(item=>item.id===row.match_id);if(!match)return;let key=`external:${row.id}`,guest=externalStub(row.name,key,row.id);externalPlayers.set(key,guest);match.externalPlayers[key]={...guest,team:row.team,goals:+row.goals||0,assists:+row.assists||0};(row.team==='A'?match.a:match.b).push(key);match.goals[key]=+row.goals||0;match.assists[key]=+row.assists||0});
  render();
};

const saveMatchWithoutExternal=saveMatch;
saveMatch=async function(upcoming=false){
  let scoreA=upcoming?0:+$('#scoreA').value,scoreB=upcoming?0:+$('#scoreB').value,motm=upcoming?'':$('#motm').value,youtubeUrl=upcoming?'':$('#matchYoutubeUrl').value.trim(),kickoffTime=$('#matchKickoffTime').value,reservationUrl=$('#matchReservationUrl').value.trim(),compositionMode=$('#matchCompositionMode').value,address=$('#matchAddress').value.trim();
  if(upcoming&&address.length>200)return toast('Limite l’adresse à 200 caractères.');
  if(cloud&&upcoming&&address&&!addressReady)return toast('Le champ adresse doit d’abord être activé dans Supabase.');
  if(!upcoming&&(!Number.isInteger(scoreA)||!Number.isInteger(scoreB)||scoreA<0||scoreB<0))return toast('Entre deux scores valides.');

  if(!validYoutubeUrl(youtubeUrl))return toast('Entre une URL YouTube valide.');
  if(upcoming&&!validReservationUrl(reservationUrl))return toast('Entre un lien de réservation valide commençant par https://.');
  if(cloud&&upcoming&&reservationUrl&&!reservationReady)return toast('La fonctionnalité de réservation doit d’abord être activée dans Supabase.');
  if(cloud&&youtubeUrl&&!videoReady)return toast('Exécute d’abord la migration YouTube dans Supabase.');
  if(cloud&&compositionMode&&!compositionModeReady)return toast('La migration du mode de composition doit d’abord être activée dans Supabase.');
  if(cloud&&!predictionReady)return toast('Exécute la migration des pronostics dans Supabase.');
  if(cloud&&kickoffTime&&!kickoffReady)return toast('Exécute d’abord la migration de l’heure du coup d’envoi dans Supabase.');
  if(cloud&&!shirtsReady&&($('#shirtA').value||$('#shirtB').value))return toast('La configuration des maillots doit d’abord être activée dans Supabase.');
  if(cloud&&[...matchDraft.A,...matchDraft.B].some(isExternal)&&!externalReady)return toast('La table des joueurs externes doit d’abord être activée dans Supabase.');
  let result=upcoming?'P':scoreA===scoreB?'N':scoreA>scoreB?'A':'B',date=$('#matchDate').value,edited=data.matches.find(x=>x.id===editingMatchId),initialPrediction=edited?.result==='P'||!edited?probability(matchDraft.A,matchDraft.B):storedPrediction(edited),matchValues={date,result,motm_id:null,score_a:scoreA,score_b:scoreB,league_id:activeLeagueId};
  if(predictionReady)matchValues.prediction_a=matchDraft.A.length && matchDraft.B.length ? initialPrediction : null;if(compositionModeReady)matchValues.composition_mode=compositionMode||null;if(kickoffReady)matchValues.kickoff_time=kickoffTime||null;if(shirtsReady){matchValues.shirt_a=$('#shirtA').value||null;matchValues.shirt_b=$('#shirtB').value||null}if(reservationReady&&upcoming)matchValues.reservation_url=reservationUrl||null;if(addressReady&&upcoming)matchValues.address=address||null;if(videoReady)matchValues.youtube_url=youtubeUrl||null;
  const contributions = {goals:{}, assists:{}};
  for (const team of ['A', 'B']) {
    for (const name of matchDraft[team]) {
      for (const field of ['goals', 'assists']) {
        const raw = matchDraft[field]?.[name] ?? edited?.[field]?.[name] ?? 0;
        const value = Number(raw);
        if (raw === '' || !Number.isSafeInteger(value) || value < 0) return toast('Entre des buts et passes décisives entiers et positifs ou nuls.');
        contributions[field][name] = value;
      }
    }
    const goals = matchDraft[team].reduce((sum, name) => sum + contributions.goals[name], 0);
    if (!upcoming && goals > (team === 'A' ? scoreA : scoreB)) return toast('Le total des buteurs dépasse le score de la Team ' + team + '.');
  }
  for (const [name, guest] of Object.entries(matchDraft.externals || {})) {
    guest.goals = contributions.goals[name] ?? guest.goals ?? 0;
    guest.assists = contributions.assists[name] ?? guest.assists ?? 0;
  }
  let realA=matchDraft.A.filter(name=>!isExternal(name)),realB=matchDraft.B.filter(name=>!isExternal(name));
  if(cloud){
    let ids=Object.fromEntries(data.players.map(p=>[p.name,p.id]));matchValues.motm_id=upcoming?null:(ids[motm]||null);let matchId;
    if(edited){matchId=edited.id;let update=await db.from('matches').update(matchValues).eq('id',matchId);if(update.error)return toast(update.error.message);let selected=[...realA,...realB],removed=[...edited.a,...edited.b].filter(name=>!isExternal(name)&&!selected.includes(name)).map(name=>ids[name]).filter(Boolean);if(removed.length){let del=await db.from('participations').delete().eq('match_id',matchId).in('player_id',removed);if(del.error)return toast(del.error.message)}let rows=[...realA.map(name=>({match_id:matchId,player_id:ids[name],team:'A',goals:contributions.goals[name],assists:contributions.assists[name]})),...realB.map(name=>({match_id:matchId,player_id:ids[name],team:'B',goals:contributions.goals[name],assists:contributions.assists[name]}))];if(rows.length){let q=await db.from('participations').upsert(rows,{onConflict:'match_id,player_id'});if(q.error)return toast(q.error.message)}}
    else {let ins=await db.from('matches').insert(matchValues).select().single();if(ins.error)return toast(ins.error.message);matchId=ins.data.id;let rows=[...realA.map(name=>({match_id:matchId,player_id:ids[name],team:'A',goals:contributions.goals[name],assists:contributions.assists[name]})),...realB.map(name=>({match_id:matchId,player_id:ids[name],team:'B',goals:contributions.goals[name],assists:contributions.assists[name]}))];if(rows.length){let q=await db.from('participations').insert(rows);if(q.error){await db.from('matches').delete().eq('id',matchId);return toast(`Match annulé : ${q.error.message}`)}}}
    let guests=[...externalRows(matchId,'A',matchDraft.A),...externalRows(matchId,'B',matchDraft.B)];if(guests.length){let q=await db.from('external_participations').upsert(guests,{onConflict:'id',defaultToNull:false});if(q.error)return toast(q.error.message)}const keptGuests=new Set(guests.map(guest=>guest.id).filter(Boolean));const removedGuests=Object.values(edited?.externalPlayers||{}).map(guest=>guest.externalId).filter(id=>id&&!keptGuests.has(id));if(removedGuests.length){let removed=await db.from('external_participations').delete().eq('match_id',matchId).in('id',removedGuests);if(removed.error)return toast(removed.error.message)}await cloudLoad();
  }else if(edited){Object.assign(edited,{date,kickoffTime,reservationUrl:upcoming?reservationUrl:edited.reservationUrl,address:upcoming?address:edited.address,shirtA:$('#shirtA').value,shirtB:$('#shirtB').value,result,motm,scoreA,scoreB,predictionA:initialPrediction,compositionMode,youtubeUrl,goals:contributions.goals,assists:contributions.assists,a:[...matchDraft.A],b:[...matchDraft.B],externalPlayers:matchExternalMap({externalPlayers:matchDraft.externals,goals:contributions.goals,assists:contributions.assists})});for(let field of ['goals','assists'])Object.keys(edited[field]||{}).forEach(name=>{if(!edited.a.includes(name)&&!edited.b.includes(name))delete edited[field][name]});render()}
  else {let id=crypto.randomUUID();data.matches.push({id,date,kickoffTime,reservationUrl:upcoming?reservationUrl:'',address:upcoming?address:'',shirtA:$('#shirtA').value,shirtB:$('#shirtB').value,result,motm,scoreA,scoreB,predictionA:initialPrediction,compositionMode,youtubeUrl,a:[...matchDraft.A],b:[...matchDraft.B],goals:contributions.goals,assists:contributions.assists,externalPlayers:matchExternalMap({externalPlayers:matchDraft.externals,goals:contributions.goals,assists:contributions.assists})});render()}
  let wasEdit=!!edited;closeDialog($('#matchDialog'));toast(upcoming?(wasEdit?'Match à venir modifié !':'Match à venir enregistré !'):(wasEdit?'Match terminé !':'Match enregistré !'));
};

const showTeamsWithExternalParticipants=showTeams;
showTeams=function(teams){showTeamsWithExternalParticipants(teams);if(latestGeneratedComposition)latestGeneratedComposition.externals=Object.fromEntries([...teams.A,...teams.B].filter(name=>composerExternalKeys.has(name)).map(name=>[name,externalPlayers.get(name)]))};
$('#builderResult').addEventListener('click',event=>{if(!event.target.closest('.create-composed-match')||!latestGeneratedComposition||!admin())return;event.preventDefault();event.stopImmediatePropagation();resetMatch();matchDraft={A:[...latestGeneratedComposition.A],B:[...latestGeneratedComposition.B],externals:latestGeneratedComposition.externals||{}};$('#matchCompositionMode').value=latestGeneratedComposition.mode;$('#matchDate').value=today();drawMatch();updateMatchAction();$('#matchDialog').showModal()},true);

const liveGoalWithExternalParticipants=liveGoal;
liveGoal=async function(team,name,assister=null){
  if(!cloud||(!isExternal(name)&&!isExternal(assister)))return liveGoalWithExternalParticipants(team,name,assister);
  if(liveActionInFlight)return;let match=liveMatch();if(!match)return;let nextA=(+match.scoreA||0)+(team==='A'?1:0),nextB=(+match.scoreB||0)+(team==='B'?1:0),saved=false;liveActionInFlight=true;setLiveSyncState('saving');match.goals??={};match.assists??={};
  try{let score=await db.from('matches').update({score_a:nextA,score_b:nextB}).eq('id',match.id);if(score.error)throw score.error;for(let [person,field] of [[name,'goals'],[assister,'assists']])if(person){let next=(+match[field]?.[person]||0)+1;if(isExternal(person)){let id=match.externalPlayers?.[person]?.externalId;let q=await db.from('external_participations').update({[field]:next}).eq('id',id);if(q.error)throw q.error}else{let q=await db.from('participations').update({[field]:next}).eq('match_id',match.id).eq('player_id',match.playerIds[person]);if(q.error)throw q.error}}match.scoreA=nextA;match.scoreB=nextB;if(name)match.goals[name]=(+match.goals[name]||0)+1;if(assister)match.assists[assister]=(+match.assists[assister]||0)+1;liveGoalHistory.push({team,name:name||null,assister:assister||null,at:Date.now()});persistLiveHistory();saved=true;drawLiveMatch();render()}catch(error){console.error(error);toast(error.message||'Le but n’a pas pu être enregistré.');setLiveSyncState('error')}finally{liveActionInFlight=false;if(saved){setLiveSyncState('saved');setTimeout(()=>setLiveSyncState('ready'),1800)}}
};

const undoLastLiveGoalWithExternalParticipants=undoLastLiveGoal;
undoLastLiveGoal=async function(){
  let event=liveGoalHistory.at(-1),match=liveMatch();
  if(!cloud||(!isExternal(event?.name)&&!isExternal(event?.assister)))return undoLastLiveGoalWithExternalParticipants();
  if(!event||!match)return toast('Aucun but à annuler dans ce match.');
  let nextA=Math.max(0,(+match.scoreA||0)-(event.team==='A'?1:0)),nextB=Math.max(0,(+match.scoreB||0)-(event.team==='B'?1:0));
  try{let score=await db.from('matches').update({score_a:nextA,score_b:nextB}).eq('id',match.id);if(score.error)throw score.error;for(let [person,field] of [[event.name,'goals'],[event.assister,'assists']])if(person){let next=Math.max(0,(+match[field]?.[person]||0)-1);if(isExternal(person)){let q=await db.from('external_participations').update({[field]:next}).eq('id',match.externalPlayers?.[person]?.externalId);if(q.error)throw q.error}else{let q=await db.from('participations').update({[field]:next}).eq('match_id',match.id).eq('player_id',match.playerIds[person]);if(q.error)throw q.error}}match.scoreA=nextA;match.scoreB=nextB;if(event.name)match.goals[event.name]=Math.max(0,(+match.goals[event.name]||0)-1);if(event.assister)match.assists[event.assister]=Math.max(0,(+match.assists[event.assister]||0)-1);liveGoalHistory.pop();persistLiveHistory();drawLiveMatch();render()}catch(error){toast(error.message||'Impossible d’annuler ce but.')}
};

const openMatchStrategyWithoutExternalAuthors=openMatchStrategy;
openMatchStrategy=async function(match){
  if(![...match.a,...match.b].some(isExternal))return openMatchStrategyWithoutExternalAuthors(match);
  ensureStrategyDialog();let dialog=$('#strategyDialog');strategyDraft={match,strategies:[]};$('#strategyTitle').textContent=`Stratégie · match du ${new Date(match.date+'T12:00').toLocaleDateString('fr-FR')}`;$('#strategyIntro').textContent='Choisis le joueur qui propose le plan : seules les stratégies de son équipe seront affichées.';$('#strategyAuthorStep').hidden=false;$('#strategyEditor').hidden=true;$('#strategyAuthorSelect').innerHTML=[...match.a,...match.b].filter(name=>!isExternal(name)).map(name=>`<option value="${esc(name)}">${esc(labelForName(name))} · Team ${match.a.includes(name)?'A':'B'}</option>`).join('');try{strategyDraft.strategies=await loadMatchStrategies(match)}catch(error){console.warn(error);toast('Les stratégies ne sont pas encore disponibles. Réessaie dans un instant.');return}dialog.showModal();
};

function drawMatchContributions() {
  const match = data.matches.find(item => item.id === editingMatchId);
  matchDraft.goals ??= {...match?.goals};
  matchDraft.assists ??= {...match?.assists};
  $('#matchContributions').innerHTML = ['A', 'B'].map(team => `<section><h3>Team ${team}</h3>
    ${matchDraft[team].map(name => `<div class="match-contribution-row">
      <strong>${esc(labelForName(name))}${isExternal(name) ? '<small>Joueur externe</small>' : ''}</strong>
      ${['goals','assists'].map(field => `<label>${field === 'goals' ? 'Buts' : 'Passes dé.'}<input type="number" min="0" step="1" inputmode="numeric" data-contribution-player="${esc(name)}" data-contribution-field="${field}" value="${matchDraft[field][name] ?? 0}"></label>`).join('')}
    </div>`).join('')}
  </section>`).join('');
}
$('#matchContributions').oninput = event => {
  const {contributionPlayer:name, contributionField:field} = event.target.dataset;
  if (name && field) matchDraft[field][name] = event.target.value;
};
const drawMatchBeforeContributions = drawMatch;
drawMatch = function() { drawMatchBeforeContributions(); drawMatchContributions(); };

const saveMatchWithContributions = saveMatch;
let savingMatchContributions = false;
saveMatch = async function(upcoming = false) {
  if (!admin() || savingMatchContributions || !validMatchSetup(upcoming)) return;
  savingMatchContributions = true;
  $('#saveMatchBtn').disabled = $('#saveUpcomingBtn').disabled = true;
  try {
    await saveMatchWithContributions(upcoming);
  } catch (error) {
    console.error(error);
    toast('Enregistrement incomplet. Vérifie la connexion et réessaie.');
  } finally {
    savingMatchContributions = false;
    $('#saveMatchBtn').disabled = $('#saveUpcomingBtn').disabled = false;
  }
};

function automaticMatchComposition() {
  return ['fair', 'human', 'rotation', 'random'].includes($('#matchCompositionMode').value);
}
const drawMatchBeforeSuggestions = drawMatch;
drawMatch = function() {
  matchDraft.sheet ??= [...new Set([...matchDraft.A, ...matchDraft.B])];
  drawMatchBeforeSuggestions();
  const automatic = automaticMatchComposition();
  $('#matchAutoComposition').hidden = false;
  $('#suggestMatchTeams').hidden = !automatic;
  document.querySelectorAll('[data-match-mode]').forEach(button => {
    const active = button.dataset.matchMode === ($('#matchCompositionMode').value || 'manual');
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const sheet = $('#matchCompositionSheet');
  sheet.innerHTML = '';
  const assignedToTeam = new Set([...matchDraft.A, ...matchDraft.B]);
  const sheetPlayers = matchDraft.sheet.filter(name => automatic || !assignedToTeam.has(name));
  sheetPlayers.forEach(name => sheet.append(chip(name, 'match', 'sheet')));
  $('#matchSheetCount').textContent = sheetPlayers.length;
  {
    $('#matchPool').querySelectorAll('[data-name]').forEach(element => {
      if (matchDraft.sheet.includes(element.dataset.name)) element.remove();
    });
    $('#availableCount').textContent = $('#matchPool').querySelectorAll('[data-name]').length;
  }
  const prediction = $('#matchCompositionPrediction');
  prediction.hidden = !matchDraft.A.length || !matchDraft.B.length;
  if (!prediction.hidden) {
    const chance = probability(matchDraft.A, matchDraft.B);
    prediction.setAttribute('style', predictionColorStyle({shirtA:$('#shirtA').value, shirtB:$('#shirtB').value}));
    prediction.innerHTML = `<div class="odds-head"><span>Team A · ${shown(chance, '%')}</span><span>Team B · ${shown(100 - chance, '%')}</span></div><div class="odds-bar"><i style="width:${mystery() ? 50 : chance}%"></i></div>`;
  }
  $('#matchCompositionSuggestion').textContent = automatic && matchDraft.A.length && matchDraft.B.length
    ? 'Proposition prête · tu peux la régénérer avant de l’enregistrer.' : '';
};
const moveMatchBeforeSuggestions = moveMatch;
moveMatch = function(name, destination) {
  if (!automaticMatchComposition()) {
    if (destination === 'sheet') {
      matchDraft.A = matchDraft.A.filter(item => item !== name);
      matchDraft.B = matchDraft.B.filter(item => item !== name);
      matchDraft.sheet ??= [...new Set([...matchDraft.A, ...matchDraft.B])];
      if (!matchDraft.sheet.includes(name)) matchDraft.sheet.push(name);
      drawMatch();
      return;
    }
    const wasAssigned = matchDraft.A.includes(name) || matchDraft.B.includes(name);
    if (destination === 'pool' && wasAssigned) {
      matchDraft.A = matchDraft.A.filter(item => item !== name);
      matchDraft.B = matchDraft.B.filter(item => item !== name);
      if (!matchDraft.sheet.includes(name)) matchDraft.sheet.push(name);
    } else {
      moveMatchBeforeSuggestions(name, destination);
      matchDraft.sheet = [...new Set([...(matchDraft.sheet || []).filter(item => item !== name), ...matchDraft.A, ...matchDraft.B])];
    }
    drawMatch();
    return;
  }
  matchDraft.sheet ??= [...new Set([...matchDraft.A, ...matchDraft.B])];
  matchDraft.sheet = matchDraft.sheet.filter(item => item !== name);
  if (destination !== 'pool') matchDraft.sheet.push(name);
  matchDraft.A = [];
  matchDraft.B = [];
  drawMatch();
};
const chipBeforeMatchSuggestions = chip;
chip = function(name, context, zone) {
  const button = chipBeforeMatchSuggestions(name, context, zone);
  if (context === 'match') {
    button.onclick = () => {
      if (zone === 'pool') return moveMatch(name, 'sheet');
      if (zone === 'sheet' && !automaticMatchComposition()) return moveMatch(name, matchDraft.A.length <= matchDraft.B.length ? 'A' : 'B');
      moveMatch(name, 'pool');
    };
  }
  return button;
};
$('#matchCompositionMode').onchange = () => {
  matchDraft.sheet ??= [...new Set([...matchDraft.A, ...matchDraft.B])];
  if (!automaticMatchComposition()) {
    matchDraft.sheet = [...new Set([...matchDraft.sheet, ...matchDraft.A, ...matchDraft.B])];
    matchDraft.A = [];
    matchDraft.B = [];
  } else {
    matchDraft.sheet = [...new Set([...matchDraft.sheet, ...matchDraft.A, ...matchDraft.B])];
    matchDraft.A = [];
    matchDraft.B = [];
  }
  drawMatch();
};
$('#suggestMatchTeams').onclick = () => {
  const names = matchDraft.sheet || [];
  if (names.length < 2 || names.length % 2) return toast('Choisis un nombre pair de participants, avec au moins deux joueurs.');
  const generate = {fair, human, rotation:rotationTeams, random}[$('#matchCompositionMode').value];
  if (!generate) return;
  const teams = generate(names);
  matchDraft.A = [...teams.A];
  matchDraft.B = [...teams.B];
  drawMatch();
};
const resetMatchBeforeSuggestions = resetMatch;
resetMatch = function() {
  resetMatchBeforeSuggestions();
  $('#matchCompositionMode').value = 'fair';
  matchDraft.sheet = [];
  drawMatch();
  updateMatchAction();
};
const updateMatchActionBeforeSuggestions = updateMatchAction;
updateMatchAction = function() {
  updateMatchActionBeforeSuggestions();
  if (!editingMatchId) {
    $('#saveUpcomingBtn').hidden = false;
    $('#saveUpcomingBtn').textContent = 'Enregistrer le match à venir';
    if (!matchDraft.A.length && !matchDraft.B.length && !matchDraft.sheet?.length) {
      $('#continueMatchBtn').textContent = 'Enregistrer le match à venir';
    }
  }
};
const validMatchSetupBeforeSuggestions = validMatchSetup;
validMatchSetup = function(upcoming = false) {
  if (upcoming && !matchDraft.A.length && !matchDraft.B.length && !matchDraft.sheet?.length) {
    if (!$('#matchDate').value) {
      toast('Choisis la date du match.');
      return false;
    }
    return true;
  }
  const assigned = new Set([...matchDraft.A, ...matchDraft.B]);
  if ((matchDraft.sheet || []).some(name => !assigned.has(name))) {
    toast('Répartis tous les joueurs de la feuille de match dans les deux équipes.');
    return false;
  }
  if (automaticMatchComposition() && (!matchDraft.A.length || !matchDraft.B.length)) {
    toast('Propose les équipes à partir de la feuille de match avant d’enregistrer.');
    return false;
  }
  return validMatchSetupBeforeSuggestions();
};
bindZones('#matchCompositionSheet', 'match', moveMatch);

bindZones('#matchDialog [data-match-zone]', 'match', moveMatch);

document.querySelectorAll('[data-match-mode]').forEach(button => {
  button.onclick = () => {
    $('#matchCompositionMode').value = button.dataset.matchMode;
    $('#matchCompositionMode').onchange();
  };
});
$('#shirtPicker').addEventListener('click', event => {
  if (event.target.closest('[data-shirt-value]')) drawMatch();
});

const renderMatchCardBeforeShirtColors = renderMatchCard;
renderMatchCard = function(match) {
  const template = document.createElement('template');
  template.innerHTML = renderMatchCardBeforeShirtColors(match);
  const colors = predictionColors(match);
  const teams = template.content.querySelectorAll('.upcoming-teams > div, .completed-team');
  teams.forEach((team, index) => {
    team.dataset.shirtTeam = index === 0 ? 'A' : 'B';
    team.style.setProperty('--shirt-color', index === 0 ? colors.A : colors.B);
  });
  const winner = template.content.querySelector('.result-badge');
  if (winner && (match.result === 'A' || match.result === 'B')) {
    winner.dataset.shirtWinner = match.result;
    winner.style.setProperty('--winner-color', colors[match.result]);
  }
  const prediction = template.content.querySelector('.match-odds, .match-prediction-history');
  if (prediction) {
    prediction.style.setProperty('--prediction-a', colors.A);
    prediction.style.setProperty('--prediction-b', colors.B);
  }
  return template.innerHTML;
};

document.querySelectorAll('.brand[href="#accueil"], .footer-brand[href="#accueil"]').forEach(logo => {
  logo.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    activatePage('accueil');
    window.scrollTo({top:0, behavior:'smooth'});
  });
});

/* Équipes type — composition et placements personnalisables par les administrateurs. */
let bestFiveConfigurations={},bestFiveConfigurationsReady=false,bestFiveEditorState=null;
const bestFiveDefaultPoints=[[50,85],[50,67],[50,48],[28,25],[72,25]];
const bestFivePlayerById=id=>data.players.find(player=>String(player.id)===String(id));
function bestFivePoint(id,index,positions={}){let point=positions[id]||bestFiveDefaultPoints[index]||[50,50];return{x:clamp(+point.x||50,6,94),y:clamp(+point.y||50,7,93)}}
function bestFivePitchMarkup(players,positions={}){let markings='<i class="pitch-box top"></i><i class="pitch-box bottom"></i>';return markings+players.map((player,index)=>{let point=bestFivePoint(player.id,index,positions);return `<button class="best-five-player best-five-manual-player" type="button" data-player="${esc(player.name)}" data-best-five-id="${esc(player.id)}" style="--position-color:${positionMeta[player.position||'polyvalent'].color};left:${point.x}%;top:${point.y}%" aria-label="Voir la fiche de ${esc(playerLabel(player))}"><span class="lineup-avatar">${player.avatar_url?`<img src="${esc(player.avatar_url)}" alt="" loading="lazy">`:esc(player.name?.[0]||'?')}</span><b>${esc(playerLabel(player))}${player.injured?' 🏥':''}</b></button>`}).join('')}
function bestFiveChance(players,reference){if(players.length!==5)return'Équipe incomplète';let average=players.reduce((total,player)=>total+strength(player.name),0)/players.length,league=reference.filter(player=>player.m>0),leagueAverage=league.length?league.reduce((total,player)=>total+strength(player.name),0)/league.length:average;return`${shown(clamp(Math.round(100/(1+Math.exp(-(average-leagueAverage)/14))),8,92),'%')} de chance de gagner`}
async function loadBestFiveConfigurations(){if(!cloud||!activeLeagueId)return;let query=await db.from('best_five_configurations').select('team,player_ids,positions').eq('league_id',activeLeagueId);if(query.error){bestFiveConfigurationsReady=false;console.warn('Équipes type personnalisées indisponibles :',query.error.message);return}bestFiveConfigurationsReady=true;bestFiveConfigurations=Object.fromEntries((query.data||[]).map(row=>[row.team,{playerIds:row.player_ids||[],positions:row.positions||{}}]));}
function customBestFive(team){let config=bestFiveConfigurations[team];if(!config)return null;let players=config.playerIds.map(bestFivePlayerById).filter(Boolean);return players.length?{players,positions:config.positions||{}}:null}
const renderBestFiveBeforeCustomisation=renderBestFive;
renderBestFive=function(st){
  renderBestFiveBeforeCustomisation(st);
  let custom=customBestFive(selectedBestFiveTeam),pitch=$('#bestFivePitch'),chance=$('#bestFiveWinChance');
  if(custom&&pitch){pitch.innerHTML=bestFivePitchMarkup(custom.players,custom.positions);if(chance)chance.textContent=bestFiveChance(custom.players,st);$('#bestFiveTeamNote').textContent=`Composition personnalisée par les administrateurs · ${custom.players.length}/5 joueurs.`}
  if(selectedBestFiveTeam==='A'&&custom){homeBestFiveMarkup=pitch.innerHTML;homeBestFiveChance=chance?.textContent||''}
  let section=$('#bestFiveView .best-five-section');if(section){let trigger=$('#bestFiveEditBtn');if(admin(false)){if(!trigger){trigger=document.createElement('button');trigger.id='bestFiveEditBtn';trigger.type='button';trigger.className='secondary compact best-five-editor-trigger';section.querySelector('#bestFiveTeamNote')?.insertAdjacentElement('afterend',trigger)}trigger.textContent=`✏️ Modifier l’équipe ${selectedBestFiveTeam}`;trigger.onclick=()=>openBestFiveEditor(selectedBestFiveTeam,st)}else trigger?.remove()}
};
function ensureBestFiveEditor(){
  if($('#bestFiveEditorDialog'))return;
  document.body.insertAdjacentHTML('beforeend',`<dialog id="bestFiveEditorDialog"><div class="modal best-five-editor-modal"><button class="close" type="button" aria-label="Fermer">×</button><p class="eyebrow">ÉQUIPE TYPE</p><h2 id="bestFiveEditorTitle">Modifier la composition</h2><p class="muted">Choisis exactement cinq joueurs puis glisse-les sur le terrain. Les positions sont enregistrées pour toute la ligue.</p><div class="best-five-editor-layout"><aside class="best-five-editor-roster"><h3>Joueurs disponibles</h3><p>Un clic ajoute ou retire un joueur. Les cinq joueurs choisis apparaissent sur le terrain.</p><div id="bestFiveEditorList" class="best-five-editor-list"></div></aside><div><div id="bestFiveEditorPitch" class="five-pitch best-five-editor-pitch"></div><p class="best-five-editor-hint"><b id="bestFiveEditorCount">0</b> / 5 joueurs sélectionnés · glisse un joueur pour modifier son placement.</p></div></div><div class="modal-actions"><button id="bestFiveEditorCancel" class="secondary" type="button">Annuler</button><button id="bestFiveEditorSave" class="primary" type="button">Valider l’équipe</button></div></div></dialog>`);
  let dialog=$('#bestFiveEditorDialog');dialog.querySelector('.close').onclick=()=>dialog.close();dialog.onclick=event=>{if(event.target===dialog)dialog.close()};$('#bestFiveEditorCancel').onclick=()=>dialog.close();$('#bestFiveEditorSave').onclick=saveBestFiveConfiguration;
}
function renderBestFiveEditor(){
  let state=bestFiveEditorState;if(!state)return;let locked=new Set(state.team==='B'?(bestFiveConfigurations.A?.playerIds||[]):[]),eligible=stats().filter(player=>player.m>=5&&!locked.has(player.id));
  $('#bestFiveEditorList').innerHTML=eligible.map(player=>{let selected=state.playerIds.includes(player.id);return `<button class="best-five-editor-player" type="button" data-best-five-editor-player="${esc(player.id)}" aria-pressed="${selected}">${avatar(player,'mini-avatar')}<span>${esc(playerLabel(player))}</span><em>${selected?'Retirer':'Ajouter'}</em></button>`}).join('')||'<p class="muted">Aucun joueur éligible.</p>';
  $('#bestFiveEditorCount').textContent=state.playerIds.length;let players=state.playerIds.map(bestFivePlayerById).filter(Boolean),pitch=$('#bestFiveEditorPitch');pitch.innerHTML=bestFivePitchMarkup(players,state.positions);let dragged='';
  pitch.ondragover=event=>event.preventDefault();pitch.ondrop=event=>{event.preventDefault();placeBestFiveEditorPlayer(event.dataTransfer?.getData('text/best-five-player')||dragged,event.clientX,event.clientY);dragged=''};
  pitch.querySelectorAll('.best-five-manual-player').forEach(token=>{let id=bestFivePlayerById(data.players.find(player=>player.name===token.dataset.player)?.id||'')?.id||data.players.find(player=>player.name===token.dataset.player)?.id;token.draggable=true;token.ondragstart=event=>{dragged=id;event.dataTransfer.setData('text/best-five-player',id)};token.onpointerdown=event=>{if(event.pointerType==='mouse')return;token.setPointerCapture(event.pointerId);let move=pointer=>placeBestFiveEditorPlayer(id,pointer.clientX,pointer.clientY,false),stop=()=>{try{token.releasePointerCapture(event.pointerId)}catch(_){ }renderBestFiveEditor()};token.onpointermove=move;token.onpointerup=stop;token.onpointercancel=stop}});
  $$('#bestFiveEditorList [data-best-five-editor-player]').forEach(button=>button.onclick=()=>{let id=button.dataset.bestFiveEditorPlayer;if(state.playerIds.includes(id)){state.playerIds=state.playerIds.filter(value=>value!==id);delete state.positions[id]}else if(state.playerIds.length<5){state.playerIds.push(id);let point=bestFiveDefaultPoints[state.playerIds.length-1];state.positions[id]={x:point[0],y:point[1]}}else return toast('Une équipe type contient cinq joueurs.');renderBestFiveEditor()});
}
function placeBestFiveEditorPlayer(id,clientX,clientY,redraw=true){let state=bestFiveEditorState,pitch=$('#bestFiveEditorPitch');if(!state||!id||!pitch)return;let rect=pitch.getBoundingClientRect();state.positions[id]={x:Math.round(clamp((clientX-rect.left)/rect.width*100,6,94)),y:Math.round(clamp((clientY-rect.top)/rect.height*100,7,93))};if(redraw)renderBestFiveEditor()}
function openBestFiveEditor(team,st){if(!admin())return;if(!bestFiveConfigurationsReady&&cloud)return toast('La configuration des équipes type n’est pas encore disponible.');ensureBestFiveEditor();let custom=customBestFive(team),autoPlayers=[];if(!custom){let pitch=$('#bestFivePitch');autoPlayers=[...pitch.querySelectorAll('[data-player]')].map(node=>player(node.dataset.player)).filter(Boolean)}bestFiveEditorState={team,playerIds:(custom?.players||autoPlayers).map(player=>String(player.id)),positions:{...(custom?.positions||{})}};bestFiveEditorState.playerIds.forEach((id,index)=>bestFiveEditorState.positions[id]??={x:bestFiveDefaultPoints[index][0],y:bestFiveDefaultPoints[index][1]});$('#bestFiveEditorTitle').textContent=`Modifier l’équipe type ${team}`;renderBestFiveEditor();$('#bestFiveEditorDialog').showModal()}
async function saveBestFiveConfiguration(){let state=bestFiveEditorState;if(!state||state.playerIds.length!==5)return toast('Sélectionne exactement cinq joueurs.');let record={league_id:activeLeagueId,team:state.team,player_ids:state.playerIds,positions:state.positions,updated_at:new Date().toISOString()};$('#bestFiveEditorSave').disabled=true;try{if(cloud){let saved=await db.from('best_five_configurations').upsert(record,{onConflict:'league_id,team'});if(saved.error)throw saved.error}bestFiveConfigurations[state.team]={playerIds:[...state.playerIds],positions:{...state.positions}};$('#bestFiveEditorDialog').close();render();toast(`Équipe type ${state.team} enregistrée.`)}catch(error){toast(error.message||'Impossible d’enregistrer l’équipe type.')}finally{$('#bestFiveEditorSave').disabled=false}}
const cloudLoadBeforeBestFiveConfigurations=cloudLoad;
cloudLoad=async function(){await cloudLoadBeforeBestFiveConfigurations();await loadBestFiveConfigurations();render()};

/* Les cinq joueurs sont toujours calculés automatiquement : seul leur placement est modifiable. */
const renderBestFiveForPositionOnly=renderBestFive;
renderBestFive=function(st){
  let pitch=$('#bestFivePitch'),chance=$('#bestFiveWinChance');if(!pitch)return;
  let eligible=st.filter(player=>player.m>=5);
  renderBestFiveBase(eligible,st);
  let teamAPlayers=[...pitch.querySelectorAll('[data-player]')].map(node=>player(node.dataset.player)).filter(Boolean),teamAMarkup=pitch.innerHTML,teamAChance=chance?.textContent||'';
  let configA=bestFiveConfigurations.A;if(configA&&teamAPlayers.length){teamAMarkup=bestFivePitchMarkup(teamAPlayers,configA.positions||{});teamAChance=bestFiveChance(teamAPlayers,st)}
  let teamAIds=new Set(teamAPlayers.map(player=>player.id)),remaining=eligible.filter(player=>!teamAIds.has(player.id)),displayPlayers=teamAPlayers,config=configA;
  if(selectedBestFiveTeam==='B'){renderBestFiveBase(remaining,st);displayPlayers=[...pitch.querySelectorAll('[data-player]')].map(node=>player(node.dataset.player)).filter(Boolean);config=bestFiveConfigurations.B;if(config&&displayPlayers.length){pitch.innerHTML=bestFivePitchMarkup(displayPlayers,config.positions||{});if(chance)chance.textContent=bestFiveChance(displayPlayers,st)}}else if(configA&&teamAPlayers.length){pitch.innerHTML=teamAMarkup;if(chance)chance.textContent=teamAChance}
  homeBestFiveMarkup=teamAMarkup;homeBestFiveChance=teamAChance;
  $('#bestFiveTitle').textContent=selectedBestFiveTeam==='A'?'Équipe type A':'Équipe type B';
  $('#bestFiveTeamNote').textContent=selectedBestFiveTeam==='B'?(remaining.length<5?`Équipe incomplète : ${remaining.length} joueur${remaining.length>1?'s':''} disponible${remaining.length>1?'s':''} après l’équipe A. Il faut au moins 10 joueurs éligibles pour deux équipes complètes.`:'Les cinq meilleurs joueurs restants sont sélectionnés automatiquement.'):('Les cinq meilleurs joueurs sont sélectionnés automatiquement. Les administrateurs peuvent uniquement modifier leur placement.');
  $$('[data-best-five-team]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.bestFiveTeam===selectedBestFiveTeam)));
  let section=$('#bestFiveView .best-five-section'),trigger=$('#bestFiveEditBtn');if(section&&admin(false)){if(!trigger){trigger=document.createElement('button');trigger.id='bestFiveEditBtn';trigger.type='button';trigger.className='secondary compact best-five-editor-trigger';section.querySelector('#bestFiveTeamNote')?.insertAdjacentElement('afterend',trigger)}trigger.textContent=`✏️ Replacer les joueurs · équipe ${selectedBestFiveTeam}`;trigger.onclick=()=>openBestFivePositionEditor(selectedBestFiveTeam,displayPlayers)}else trigger?.remove();
};
function renderBestFivePositionEditor(){
  let state=bestFiveEditorState;if(!state)return;let players=state.playerIds.map(bestFivePlayerById).filter(Boolean),pitch=$('#bestFiveEditorPitch');
  $('#bestFiveEditorCount').textContent=players.length;pitch.innerHTML=bestFivePitchMarkup(players,state.positions);let dragged='';
  pitch.ondragover=event=>event.preventDefault();pitch.ondrop=event=>{event.preventDefault();placeBestFiveEditorPlayer(event.dataTransfer?.getData('text/best-five-player')||dragged,event.clientX,event.clientY);dragged=''};
  pitch.querySelectorAll('.best-five-manual-player').forEach(token=>{let found=player(token.dataset.player),id=found?.id;if(!id)return;token.draggable=true;token.ondragstart=event=>{dragged=id;event.dataTransfer.setData('text/best-five-player',id)};token.onpointerdown=event=>{if(event.pointerType==='mouse')return;token.setPointerCapture(event.pointerId);let move=pointer=>placeBestFiveEditorPlayer(id,pointer.clientX,pointer.clientY,false),stop=()=>{try{token.releasePointerCapture(event.pointerId)}catch(_){ }renderBestFivePositionEditor()};token.onpointermove=move;token.onpointerup=stop;token.onpointercancel=stop}});
}
function openBestFivePositionEditor(team,players){if(!admin())return;if(!bestFiveConfigurationsReady&&cloud)return toast('La configuration des équipes type n’est pas encore disponible.');ensureBestFiveEditor();let dialog=$('#bestFiveEditorDialog'),layout=dialog.querySelector('.best-five-editor-layout'),roster=dialog.querySelector('.best-five-editor-roster');layout.classList.add('position-only');roster.hidden=true;dialog.querySelector('.muted').textContent='Les cinq meilleurs joueurs sont sélectionnés automatiquement. Glisse-les sur le terrain pour enregistrer leur placement.';dialog.querySelector('.best-five-editor-hint').innerHTML='<b>5</b> joueurs sélectionnés automatiquement · glisse un joueur pour modifier son placement.';let positions={...(bestFiveConfigurations[team]?.positions||{})};bestFiveEditorState={team,playerIds:players.map(player=>String(player.id)),positions};bestFiveEditorState.playerIds.forEach((id,index)=>bestFiveEditorState.positions[id]??={x:bestFiveDefaultPoints[index][0],y:bestFiveDefaultPoints[index][1]});$('#bestFiveEditorTitle').textContent=`Replacer les joueurs · équipe ${team}`;renderBestFivePositionEditor();dialog.showModal()}
saveBestFiveConfiguration=async function(){let state=bestFiveEditorState;if(!state||state.playerIds.length!==5)return toast('La sélection automatique doit contenir cinq joueurs.');let record={league_id:activeLeagueId,team:state.team,player_ids:state.playerIds,positions:state.positions,updated_at:new Date().toISOString()};$('#bestFiveEditorSave').disabled=true;try{if(cloud){let saved=await db.from('best_five_configurations').upsert(record,{onConflict:'league_id,team'});if(saved.error)throw saved.error}bestFiveConfigurations[state.team]={playerIds:[...state.playerIds],positions:{...state.positions}};$('#bestFiveEditorDialog').close();render();toast(`Placement de l’équipe type ${state.team} enregistré.`)}catch(error){toast(error.message||'Impossible d’enregistrer le placement.')}finally{$('#bestFiveEditorSave').disabled=false}};

const openBestFivePositionEditorSafely=openBestFivePositionEditor;
openBestFivePositionEditor=function(team,players){
  try{bestFiveConfigurationsReady=true;openBestFivePositionEditorSafely(team,players)}catch(error){console.error('Ouverture de l’éditeur équipe type',error);toast(`Éditeur : ${error.message||'erreur inconnue'}`)}};
const renderBestFiveWithReliableEditor=renderBestFive;
renderBestFive=function(st){
  renderBestFiveWithReliableEditor(st);
  let trigger=$('#bestFiveEditBtn');
  if(trigger)trigger.onclick=event=>{event.preventDefault();let players=[...$('#bestFivePitch').querySelectorAll('[data-player]')].map(node=>player(node.dataset.player)).filter(Boolean);openBestFivePositionEditor(selectedBestFiveTeam,players)};
};

/* Éditeur de placement : fenêtre présente dès le chargement pour éviter toute
   dépendance à une injection dynamique de HTML au moment du clic. */
function closeBestFivePositionEditor(){
  const dialog=$('#bestFiveEditorDialog');
  if(dialog?.open)dialog.close();
}
function bindBestFivePositionEditor(){
  const dialog=$('#bestFiveEditorDialog');
  if(!dialog||dialog.dataset.bound==='true')return;
  dialog.dataset.bound='true';
  $('#bestFiveEditorClose').onclick=closeBestFivePositionEditor;
  $('#bestFiveEditorCancel').onclick=closeBestFivePositionEditor;
  dialog.addEventListener('click',event=>{if(event.target===dialog)closeBestFivePositionEditor()});
  $('#bestFiveEditorSave').onclick=()=>saveBestFiveConfiguration();
}
openBestFivePositionEditor=function(team,players){
  if(!admin())return;
  const dialog=$('#bestFiveEditorDialog');
  if(!dialog)return toast('L’éditeur est indisponible. Actualise la page puis réessaie.');
  bindBestFivePositionEditor();
  const selected=(players||[]).filter(Boolean);
  if(selected.length!==5)return toast('L’équipe type doit contenir cinq joueurs avant de modifier leur placement.');
  const positions={...(bestFiveConfigurations[team]?.positions||{})};
  bestFiveEditorState={team,playerIds:selected.map(item=>String(item.id)),positions};
  bestFiveEditorState.playerIds.forEach((id,index)=>{
    if(!bestFiveEditorState.positions[id]){
      const point=bestFiveDefaultPoints[index]||[50,50];
      bestFiveEditorState.positions[id]={x:point[0],y:point[1]};
    }
  });
  $('#bestFiveEditorTitle').textContent=`Replacer les joueurs · équipe ${team}`;
  $('#bestFiveEditorDescription').textContent='Les cinq meilleurs joueurs sont sélectionnés automatiquement. Glisse-les sur le terrain pour enregistrer leur placement.';
  renderBestFivePositionEditor();
  if(!dialog.open)dialog.showModal();
};

/* Le placement se fait directement sur le terrain de l'équipe type. */
let bestFivePlacementMode=false;
function bestFiveVisiblePlayers(){
  const pitch=$('#bestFivePitch');
  if(!pitch)return [];
  return [...pitch.querySelectorAll('[data-best-five-id], [data-player]')]
    .map(token=>token.dataset.bestFiveId?bestFivePlayerById(token.dataset.bestFiveId):player(token.dataset.player))
    .filter(Boolean);
}
function bestFivePlacementActions(){
  const section=$('#bestFiveView .best-five-section');
  if(!section)return null;
  let actions=$('#bestFivePlacementActions');
  if(!actions){
    actions=document.createElement('div');
    actions.id='bestFivePlacementActions';
    actions.className='best-five-placement-actions';
    section.querySelector('#bestFiveEditBtn')?.insertAdjacentElement('afterend',actions);
  }
  return actions;
}
function renderBestFiveInlinePlacement(){
  const pitch=$('#bestFivePitch'),state=bestFiveEditorState;
  if(!pitch||!state)return;
  const players=state.playerIds.map(bestFivePlayerById).filter(Boolean);
  pitch.innerHTML=bestFivePitchMarkup(players,state.positions);
  pitch.classList.add('best-five-placement-active');
  let draggedId='';
  pitch.ondragover=event=>event.preventDefault();
  pitch.ondrop=event=>{
    event.preventDefault();
    const id=event.dataTransfer?.getData('text/best-five-player')||draggedId;
    placeBestFiveInlinePlayer(id,event.clientX,event.clientY);
    draggedId='';
  };
  pitch.querySelectorAll('[data-best-five-id]').forEach(token=>{
    const id=token.dataset.bestFiveId;
    token.draggable=true;
    token.ondragstart=event=>{draggedId=id;event.dataTransfer?.setData('text/best-five-player',id)};
    token.onclick=event=>event.preventDefault();
    token.onpointerdown=event=>{
      event.preventDefault();
      token.setPointerCapture?.(event.pointerId);
      const move=pointer=>placeBestFiveInlinePlayer(id,pointer.clientX,pointer.clientY,false);
      const stop=()=>{
        token.removeEventListener('pointermove',move);
        token.removeEventListener('pointerup',stop);
        token.removeEventListener('pointercancel',stop);
        renderBestFiveInlinePlacement();
      };
      token.addEventListener('pointermove',move);
      token.addEventListener('pointerup',stop);
      token.addEventListener('pointercancel',stop);
    };
  });
}
function placeBestFiveInlinePlayer(id,clientX,clientY,redraw=true){
  const pitch=$('#bestFivePitch'),state=bestFiveEditorState;
  if(!pitch||!state||!id)return;
  const rect=pitch.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  state.positions[id]={
    x:Math.round(clamp((clientX-rect.left)/rect.width*100,6,94)),
    y:Math.round(clamp((clientY-rect.top)/rect.height*100,7,93))
  };
  if(redraw)renderBestFiveInlinePlacement();
  else{
    const token=pitch.querySelector(`[data-best-five-id="${CSS.escape(String(id))}"]`);
    if(token){token.style.left=`${state.positions[id].x}%`;token.style.top=`${state.positions[id].y}%`;}
  }
}
function cancelBestFiveInlinePlacement(){
  bestFivePlacementMode=false;
  bestFiveEditorState=null;
  render();
}
async function saveBestFiveInlinePlacement(){
  const state=bestFiveEditorState;
  if(!state||state.playerIds.length!==5)return toast('L’équipe type doit contenir cinq joueurs.');
  const save=$('#bestFivePlacementSave');
  if(save)save.disabled=true;
  try{
    const record={league_id:activeLeagueId,team:state.team,player_ids:state.playerIds,positions:state.positions,updated_at:new Date().toISOString()};
    if(cloud){const result=await db.from('best_five_configurations').upsert(record,{onConflict:'league_id,team'});if(result.error)throw result.error;}
    bestFiveConfigurations[state.team]={playerIds:[...state.playerIds],positions:{...state.positions}};
    bestFivePlacementMode=false;
    bestFiveEditorState=null;
    render();
    toast(`Placement de l’équipe type ${state.team} enregistré.`);
  }catch(error){toast(error.message||'Impossible d’enregistrer le placement.');}
  finally{if(save)save.disabled=false;}
}
function startBestFiveInlinePlacement(){
  if(!admin())return;
  const players=bestFiveVisiblePlayers();
  if(players.length!==5)return toast('L’équipe type doit contenir cinq joueurs avant de modifier leur placement.');
  const team=selectedBestFiveTeam;
  const positions={...(bestFiveConfigurations[team]?.positions||{})};
  bestFiveEditorState={team,playerIds:players.map(item=>String(item.id)),positions};
  bestFiveEditorState.playerIds.forEach((id,index)=>{
    if(!bestFiveEditorState.positions[id]){const point=bestFiveDefaultPoints[index]||[50,50];bestFiveEditorState.positions[id]={x:point[0],y:point[1]};}
  });
  bestFivePlacementMode=true;
  renderBestFiveInlinePlacement();
  const actions=bestFivePlacementActions();
  if(actions){
    actions.hidden=false;
    actions.innerHTML='<span>Glisse les joueurs directement sur le terrain, puis valide.</span><div><button id="bestFivePlacementCancel" class="secondary compact" type="button">Annuler</button><button id="bestFivePlacementSave" class="primary compact" type="button">Valider le placement</button></div>';
    $('#bestFivePlacementCancel').onclick=cancelBestFiveInlinePlacement;
    $('#bestFivePlacementSave').onclick=saveBestFiveInlinePlacement;
  }
  const trigger=$('#bestFiveEditBtn');
  if(trigger){trigger.disabled=true;trigger.hidden=true;}
}
const renderBestFiveWithInlinePlacement=renderBestFive;
renderBestFive=function(st){
  renderBestFiveWithInlinePlacement(st);
  const trigger=$('#bestFiveEditBtn'),actions=bestFivePlacementActions();
  if(trigger){
    trigger.hidden=bestFivePlacementMode;
    trigger.disabled=bestFivePlacementMode;
    trigger.onclick=event=>{event.preventDefault();startBestFiveInlinePlacement();};
  }
  if(actions&&!bestFivePlacementMode){actions.hidden=true;actions.innerHTML='';}
  if(bestFivePlacementMode)renderBestFiveInlinePlacement();
};

const renderMatchCardBeforeUnassignedTeams = renderMatchCard;
renderMatchCard = function(match) {
  const card = renderMatchCardBeforeUnassignedTeams(match);
  if (match.result !== 'P' || (match.a.length && match.b.length)) return card;
  const template = document.createElement('template');
  template.innerHTML = card;
  const odds = template.content.querySelector('.match-odds');
  if (odds) {
    const payment = odds.querySelector('.reservation-link');
    if (payment) odds.after(payment);
    odds.textContent = 'Équipes à définir · pronostic disponible après composition';
  }
  return template.innerHTML;
};

const statsBeforePredictionCards = stats;
stats = function() { return predictionPlayerStats(statsBeforePredictionCards(), data.matches); };
