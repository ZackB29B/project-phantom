# PROJECT PHANTOM

Prototype web-first d'un FPS tactique original.

## Alpha 0.1 — panneau de configuration

Cette première version contient un menu de paramètres accessible dans le navigateur :
- Remappage clavier réel avec capture de touche.
- Refus des doublons et annulation avec Échap.
- Commandes AZERTY par défaut.
- Réglages de sensibilité, audio, qualité graphique et viseur.
- Enregistrement manuel dans le stockage local du navigateur.

> Les réglages sont pour l'instant enregistrés sur cet appareil. Ils ne sont pas synchronisés avec un compte et ne pilotent pas encore un moteur de jeu : le client FPS, les armes, les bots et le multijoueur restent à construire.

## Lancer en local

Prérequis : Node.js 20 ou plus récent.

\`\`\`bash
npm install
npm run dev
\`\`\`

Ouvre l'URL locale affichée par Vite.

## Compiler

\`\`\`bash
npm run build
npm run preview
\`\`\`

## Mise en ligne

Le frontend est une application Vite statique. Configuration Render :
- Build : \`npm install && npm run build\`
- Dossier publié : \`dist\`

Le dépôt GitHub est la source du déploiement.
