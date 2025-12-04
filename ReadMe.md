# Jeu de la vie (version hex)

## Comment lancer le serveur :

- Placez vous à la racine du projet avec un terminal et exécutez la commande suivante : `npm install`
- Et ensuite, faites la commande : `node server.js`
- Suite à cette commande, ouvrez un navigateur et allez sur l'url suivant : http://localhost:8888/

## Fonctionnalités du site

- Lorsque vous arrivez sur la page, vous serez confrontés directement au paramètrage d'une partie que vous souhaitez lancer.
- Sur cette page vous réglerez le nombre de tours de la partie, ainsi que le nombre de joueurs maximum pouvant la rejoindre.
- Suite au paramétrage de la partie, vous arriverez enfin au paramètrage de vos propres caractéristiques (Force, Reproduction, Perception) et vous pourrez aussi personnaliser la couleur de votre pseudo
  - et donc la couleur de vos créatures qui correspondront à cette même couleur.
- Une fois vos paramétrages faits, vous pouvez vous inscrire via le bouton `Entrer dans la partie`, si le nombre de joueurs max est de 1, ca lancera la partie directement sans possibilité de rechanger vos paramètres.
- Si le nombre de joueurs max est supérieur à 1, vous pourrez vous déinscrire de la partie via le bouton `Quitter la partie`, vous aurez d'ailleurs besoin de vous désincrire pour effectuer quelconque modifications
  - que ca soit sur le pseudo, la couleur ou les caractéristiques.
- Une fois que tout le monde est inscrit, la partie commence !

## Fonctionalités du jeu

- À l'arrivée dans la partie, le damier d'hexagone apparaît et vous pourrez y remarquer plusieurs designs différents pour les tanières des joueurs (votre tanière sera brune et celle des autres joueurs rouge)

  - les hexagones étant de type eau, prairie et roche.

- Au premier tour, les deux créatures sortent de manière aléatoire dans les voisins de la tanière, puis tour a tour les créatures de chacuns des joueurs bougent.
- Une créature se comportera selon le `goal` qui lui est assigné c'est à dire que si la créature à faim, elle se dirigera vers de l'herbe, si elle à soif vers de l'eau , si elle peut se reproduire vers la tanière ..
- Lorsque le `goal` d'une créature est de se reproduire (c'est à dire qu'elle à au moins l'âge minimum, le nombre de tours requis, la faim et l'eau minimum), celle-ci emprunte le chemin le plus court pour y retourner.
- Lorsqu'elle à soif, elle va vers la case WATER la plus proche qu'elle voit grâce à sa perception, si il n'y en a pas , elle cherche à la place une case GRASS pour se nourrir.
- Lorsqu'elle à faim, elle va vers la case GRASS la plus proche qu'elle voit grâce à sa perception, si il n'y en a pas , elle se déplace aléatoirement dans ses voisins annexes
- Lors d'un mouvement d'une créature, si la case destinataire contient une créature ennemie, et que le propriétaire de celle-ci à moins de force que nous, nous repoussons la créature ennemie aléatoirement parmi ses cases voisines
- La stratégie des créatures à été fait avec le Pattern Strategy , ce qui rend l'implémentation de nouvelles stratégies simple.
- La perception est basé sur l'algorithme BFS , c'est une sorte de parcours en largeur qui récupère les cases voisines des cases voisines jusqu'à une certaine profondeur correspondant à la caractéristique Perception du propriétaire de la créature
- Pour rendre le jeu un peu plus aléatoire et pour éviter d'avoir une population trop importante, un principe de mort aléatoire , dépendant de l'âge de la créature à été instauré.
- Les critères de victoire sont : Gagner en ayant le nombre de créatures le plus élevé de la partie a la fin de la partie, ou être le seul à avoir des créatures encore vivantes.
- A la fin d'une partie , il apparaîtra sur l'écran un bouton `Nouvelle partie`, ainsi que le vainqueur de la partie actuelle et la raison pour la quelle il a gagné.

## Paramètres du config.json

- Vous pourrez trouver à la racine du dossier un fichier 'config.json' qui contient tous les paramétrages du jeu, de ce fait tout est modifiable très facilement et sans problèmes

- `MAX_POINT_PER_STAT`: 5 Vérification des stats max qu'un joueur peut avoir pour éviter de tricher
- `MIN_POINT_PER_STAT`: 1 -
- `MAX_SUM_STATS`: 9 -
- `MIN_ROUND`: 1 Rounds minimum
- `MAX_ROUND`: 200 Rounds maximum
- `MIN_PLAYER`: 1 Nombre de joueurs minimum dans une partie (un joueur pourra jouer seul)
- `MAX_PLAYER`: 4 Nombre de joueurs maximum dans une partie (la partie se lancera seule une fois que tout le monde aura rejoin et choisis ses caractéristiques)
- `BOARD_SIZE`: 13 Taille du plateau
- `WATER_PERCENT`: 30 Pourcentage d'eau sur le plateau
- `GRASS_PERCENT`: 45 Pourcentage de prairie sur le plateau
- `ROCK_PERCENT`: 25 Pourcentage de rocher sur le plateau
- `MAX_HUNGER`: 10 Niveau de faim d'une créature au tout début de la partie
- `MAX_WATER`: 10 Niveau d'eau d'une créature au tout début de la partie
- `DEFAULT_HUNGER`: 5 Niveau de faim d'une créature qui vient de naître
- `DEFAULT_WATER`: 5 Niveau d'eau d'une créature qui vient de naître
- `IDLE_LOSE_WATER`: 0.5 Perte d'eau quand une créature attend dans la tanière pour se reproduire
- `IDLE_LOSE_HUNGER`: 0.25 Perte de faim quand une créature attend dans la tanière pour se reproduire
- `MOVE_LOSE_WATER`: 1.0 Perte d'eau quand une créature bouge sur le plateau
- `MOVE_LOSE_HUNGER`: 0.5 Perte de faim quand une créature bouge sur le plateau
- `WATER_HEX_ADD`: 3 Hydratation d'une créature quand elle se déplace sur une case de type EAU
- `GRASS_HEX_ADD`: 2 Rassasiement d'une créature quand elle se déplace sur une case de type GRASS
- `MIN_WATER_REPRODUCTION`: 6 Niveau d'eau minimum requis pour qu'une créature aille se reproduire
- `MIN_HUNGER_REPRODUCTION`: 6 Niveau de faim minimum requis pour qu'une créature aille se reproduire
- `REPRODUCTION_DELAY`: 5 Nombre de tour entre la reproduction d'une même créature
- `SIMUL_FREQ`: 5 Nombre de tour par secondes
- `MIN_AGE_REPRODUCTION`: 5 Age minimum d'une créature pour qu'elle aille se reproduire
- `MAX_AGE_DIFFERENCE_REPRODUCTION`: 10 Différence d'âge maximum d'une créature pour qu'elle aille se reproduire avec une autre
- `DEATH_PCT`: [0, 0.05, 0.1, 0.2, 0.3] Chance de mourir par tour en fonction de l'age
- `DEATH_PCT_STEP`: 10 // Différence d'âge d'une tranche à l'autre

## Hors-sujet

- Vous trouverez à la racine du dossier une vidéo qui montre que le jeu marche correctement et qu'il n'y a aucune erreur dans la console. (les consoles logs étaient retirés seulement pour la vidéo)

## Auteurs

- OZBEK Cengizhan L2 INFO Groupe A
- DURAND Elliot L2 INFO Groupe A
