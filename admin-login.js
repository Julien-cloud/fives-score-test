'use strict';
// Connexion dans le navigateur choisi, sans transférer la session du lecteur email.
$('#settingsBtn').addEventListener('click',()=>{
  if(!cloud||!db)return;
  const panel=$('#accountPanel');
  const connected=!!user;
  if(connected&&!isAdminEmail(user.email))return;
  panel.insertAdjacentHTML('beforeend',`${connected?'<details class="admin-password-drawer"><summary>Définir ou changer mon mot de passe</summary>':''}<form id="adminPasswordForm" class="admin-password-form">
    ${connected?'':'<h3>Connexion avec mot de passe</h3>'}
    <p class="muted">${connected?'Définis un mot de passe pour te connecter directement dans Safari ou un autre navigateur.':'Première connexion ? Utilise le lien email, puis définis ton mot de passe depuis les paramètres de la session connectée.'}</p>
    <label>E-mail<input id="adminPasswordEmail" type="email" autocomplete="username" required ${connected?'readonly':''} value="${esc(connected?user.email:'')}"></label>
    <label>Mot de passe<input id="adminPasswordValue" type="password" autocomplete="${connected?'new-password':'current-password'}" ${connected?'minlength="12"':''} required></label>
    ${connected?'<label>Confirmer le mot de passe<input id="adminPasswordConfirm" type="password" autocomplete="new-password" minlength="12" required></label><p class="muted">Au moins 12 caractères. Tu peux conserver le mot de passe dans le gestionnaire de mots de passe de ton navigateur.</p>':''}
    <button class="primary wide" type="submit">${connected?'Enregistrer mon mot de passe':'Me connecter dans ce navigateur'}</button>
    <p id="adminPasswordStatus" role="status" aria-live="polite"></p>
    <p class="muted">Sur Safari, utilise un onglet normal. La connexion est conservée dans ce navigateur, jusqu’à déconnexion, expiration de la session ou suppression des données du site.</p>
  </form>${connected?'</details>':''}`);
  const form=$('#adminPasswordForm'),status=$('#adminPasswordStatus');
  let busy=false;
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(busy)return;
    const email=$('#adminPasswordEmail').value.trim().toLowerCase(),input=$('#adminPasswordValue'),confirm=$('#adminPasswordConfirm');
    status.textContent='';
    if(!isAdminEmail(email)){status.textContent='Cette adresse n’est pas autorisée.';return;}
    if(!input.value){status.textContent='Entre ton mot de passe.';return;}
    if(connected&&(input.value.length<12||input.value!==confirm.value)){status.textContent='Entre au moins 12 caractères et une confirmation identique.';return;}
    if(connected&&(!user||user.email.toLowerCase()!==email)){status.textContent='Reconnecte-toi avec ton lien email avant de définir le mot de passe.';return;}
    const button=form.querySelector('button');busy=true;button.disabled=true;
    try{
      const result=connected?await db.auth.updateUser({password:input.value}):await db.auth.signInWithPassword({email,password:input.value});
      if(result.error){status.textContent=connected?'Impossible de modifier le mot de passe. Réessaie après une connexion avec un nouveau lien email.':'Connexion impossible. Vérifie ton adresse et ton mot de passe. Tu peux aussi utiliser un nouveau lien email.';return;}
      if(connected){status.textContent='Mot de passe enregistré. Tu peux maintenant te connecter directement dans Safari avec ton adresse et ce mot de passe.';}
      else if(result.data?.session?.user&&isAdminEmail(result.data.session.user.email)){
        user=result.data.session.user;updateLeagueControls();render();closeDialog($('#settingsDialog'));toast('Connecté en tant qu’administrateur dans ce navigateur.');
      }else{status.textContent='La connexion n’a pas abouti. Réessaie avec un nouveau lien email.';}
    }catch{status.textContent='Connexion indisponible. Vérifie ta connexion internet et réessaie.';}
    finally{input.value='';if(confirm)confirm.value='';busy=false;button.disabled=false;}
  });
});
