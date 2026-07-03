# IDE Pseudo-Code — Exécution de pseudo-code dans le navigateur

Cette IDE Web permet d’écrire et d’exécuter du pseudo-code directement dans le navigateur, sans installation.  
Elle repose sur un moteur complet développé en JavaScript : **Lexer → Parser → AST → Interpréteur**.

L’objectif est de fournir un outil simple pour tester des algorithmes, afficher les erreurs et comprendre leur fonctionnement.

---

## 🚀 Fonctionnalités principales

- Écriture et exécution de pseudo-code
- Affichage des résultats dans une console intégrée
- Gestion des variables, conditions, boucles, fonctions et récursion
- Détection d’erreurs de syntaxe
- Interface simple et accessible (HTML / CSS / JS)

---

## 🧠 Comment utiliser l’IDE

### 1. Ouvrir l’IDE
Ouvrez simplement le fichier `index.html` dans votre navigateur (Chrome, Edge, Firefox…).

Aucune installation n’est nécessaire.

### 2. Écrire du pseudo-code
Dans l’éditeur, vous pouvez écrire un programme comme :
Programme test;
VAR x : entier
DEBUT
x ← 5;
Ecrire("valeur :", x);
FIN


### 3. Exécuter le programme
Cliquez sur le bouton **Exécuter**.

Le moteur va :
1. Lire votre texte
2. Le transformer en tokens (Lexer)
3. Construire un AST (Parser)
4. Exécuter chaque nœud (Interpréteur)
5. Afficher le résultat dans la console

### 4. Lire les erreurs
Si votre programme contient une erreur :
- mauvaise syntaxe  
- variable non déclarée  
- parenthèse manquante  
- mot-clé incorrect  

L’IDE affichera un message explicite dans la console.

---

## 📂 Structure du projet

/src
lexer.js          → Tokenisation du pseudo-code
parser.js         → Construction de l’AST
ast.js            → Définition des nœuds
interpreter.js    → Exécution du programme
tokens.js         → Liste des mots-clés et types de tokens

/index.html         → Interface Web
/style.css          → Style de l’IDE
/script.js          → Liaison interface ↔ moteur


---

## 🧪 Programmes de démonstration

Vous trouverez dans le dossier `/examples` une documentation sur le
lexique du pseudo-langage.

---

## ⚠️ Limites actuelles

Certaines fonctionnalités ne sont pas encore implémentées :
- tableaux (1D / 2D)
- structures personnalisées
- import/export de fichiers
- multi-fichiers (un seul fichier de code pour l’instant)
- mode pas-à-pas (debug)

Ces éléments sont prévus au plus vite.

---

## 🙏 Remerciements

Ce projet a été réalisé dans le cadre d’un projet universitaire.  
Je remercie Monsieur WILBAUT Christophe pour la confiance apportée lors de ce projet.

