const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const io = require('socket.io')(server);
const fs = require('fs');

app.use(express.static(__dirname + '/public'));

app.get('/', (request, response) => {
	response.sendFile('/public/main.html', { root: __dirname });
});

const CONFIG = JSON.parse(fs.readFileSync('config.json', 'utf8'));

// variables globales pour la gestion et le déroulement d'une partie
let game = null;
let gameInterval;

const HEX_TYPES = Object.freeze({  
	TANIERE:"TANIERE",
	WATER:"WATER",
	ROCK:"ROCK",
	GRASS:"GRASS"
});

const CREATURE_TYPES = Object.freeze({
	MALE:"MALE",
	FEMALE:"FEMALE"
});

class Game {
	constructor(nbRound, playerCount, board) {
		this.nbRound = nbRound;
		this.currentRound = 0;
		this.playerCount = playerCount;
		this.players = {};
		this.board = board;
		this.currentPlayer = 0;
		this.started = false;
		this.creatures = {};
		this.lastReprod = null;
	}
	
	reproduction() {
		let nbCrea = Object.keys(this.creatures).length;
		for (let i = 0; i < nbCrea; i++) {
			let c1 = this.creatures[Object.keys(this.creatures)[i]];
			if (!c1.canReproduceNow())
				continue;
			
			for (let j = i+1; j < nbCrea; j++) {
				let c2 = this.creatures[Object.keys(this.creatures)[j]];
				if (!c2.canReproduceNow())
					continue;
				
				if (!c2.canReproduceWith(c1)) // cette fonction est symétrique, inutile de vérifier dans l'autre sens
					continue;
				
				let hex = game.board[c2.taniere];
				let owner = game.players[c2.owner];
				let repro = owner.reproduction;
				for (let k = 0; k < repro; k++) {
					let gender = CREATURE_TYPES.FEMALE;
					if (Math.random() > 0.5)
						gender = CREATURE_TYPES.MALE;
					let enfant = new Creature(gender, c1.owner, c1.taniere);
					game.creatures[enfant.id] = enfant;
					enfant.setHexa(hex);
					c1.nextReproduction+=CONFIG.REPRODUCTION_DELAY;
					c2.nextReproduction+=CONFIG.REPRODUCTION_DELAY;
					this.lastReprod = c1.owner;
				}
			}
		}
	}
}

class BasicStrategy {
	constructor(creature) {
		this.creature = creature;
	}
	
	getNextHex(goal) {
		let creature = game.creatures[this.creature];
		let hex = game.board[creature.hexagone];
		let goalHex = game.board[goal];
		
		let x = hex.x;
		let y = hex.y;
		let gx = goalHex.x;
		let gy = goalHex.y;
		
		if (x > gx) {
			x--;
		} else if (x < gx) {
			x++;
		} else if (y > gy) {
			y--;
		} else if (y < gy) {
			y++;
		}
		
		let id = y * CONFIG.BOARD_SIZE + x;
		return id;
	}
	
	getBestMove() {
		let creature = game.creatures[this.creature];
		let available = creature.getAvailableNeighors();
		let goal = creature.hexagone;
		if (creature.canReproduce()) {
			goal = creature.taniere;
		} else {
			let visibles = creature.visiblesHexa();
			let food = [];
			let water = [];
			for (let hex of visibles) {
				if (game.board[hex].type == HEX_TYPES.GRASS && available.indexOf(hex) >= 0)
					food.push(hex);
				else if (game.board[hex].type == HEX_TYPES.WATER && available.indexOf(hex) >= 0)
					water.push(hex);
			}
			if (water.length > 0 && creature.water < creature.hunger) {
				goal = water[0];
			} else if (food.length > 0) {
				goal = food[0];
			} else {
				if (available.length > 0) {
					let choice = Math.floor(Math.random() * available.length);
					goal = available[choice];
				}
			}
		}
		
		return this.getNextHex(goal);
	}
}

class Creature {
	static count = 0;
	constructor(gender, owner, taniere) {
		this.id = Creature.count++;
		this.gender = gender;
		this.owner = owner;
		this.taniere = taniere;
		let player = game.players[owner];
		player.creatures.push(this.id);
		this.water = CONFIG.DEFAULT_WATER;
		this.hunger = CONFIG.DEFAULT_HUNGER;
		this.hexagone = null;
		this.nextReproduction = game.currentRound + CONFIG.REPRODUCTION_DELAY;
		this.strategy = new BasicStrategy(this.id);
		this.age = 0;
	}
	
	canReproduce() {
		if (this.age < CONFIG.MIN_AGE_REPRODUCTION)
			return false;
		if (this.water < CONFIG.MIN_WATER_REPRODUCTION)
			return false;
		if (this.hunger < CONFIG.MIN_HUNGER_REPRODUCTION)
			return false;
		if (this.nextReproduction > game.currentRound)
			return false;
		return true;
	}
	
	canReproduceNow() {
		if (!this.canReproduce())
			return false;
		if (this.hexagone != this.taniere)
			return false;
		return true;
	}
	
	canReproduceWith(other) {
		if (!this.canReproduceNow())
			return false;
		if (!other.canReproduceNow())
			return false;
		if (this.owner != other.owner)
			return false;
		if (this.hexagone != other.hexagone)
			return false;
		if (Math.abs(this.age-other.age) > CONFIG.MAX_AGE_DIFFERENCE_REPRODUCTION)
			return false;
		return true;
	}
	
	getAvailableNeighors() {
		let res = [];
		let hexa = game.board[this.hexagone];
		let owner = game.players[this.owner];
		for (let neighborIndex of hexa.neighbors) {
			let next = game.board[neighborIndex];
			
			if (next.owner) {
				let other = game.players[next.owner];
				
				if (other != owner) {
					if (next.type == HEX_TYPES.TANIERE)
						continue;
					
					if (other.force >= owner.force)
						continue;
					
					let canEject = true;
					for (let creature of next.creatures) {
						if (creature.getAvailableNeighors().length == 0) {
							canEject = false;
							break;
						}
					}
					
					if (!canEject)
						continue;
					
				} else {
					if (next.type != HEX_TYPES.TANIERE)
						continue;
				}
			}
			
			res.push(neighborIndex);
		}
		return res;
	}
	
	visiblesHexa() {
		let owner = game.players[this.owner];
		let total = [this.hexagone];
		let current = [this.hexagone];
		for (let i = 1; i <= owner.perception; i++) {
			let next = [];
			for (let hexa of current) {
				let h = game.board[hexa];
				let neighbors = h.neighbors;
				for (let n of neighbors) {
					if (total.indexOf(n) < 0) {
						next.push(n);
					}
				}
			}
			current = next;
			for (let hexa of current)
				total.push(hexa);
		}
		return total;
	}
	
	setHexa(hexa) {
		if (this.hexagone !== null) {
			let h = game.board[this.hexagone];
			let index = h.creatures.indexOf(this);
			h.creatures.splice(index, 1);
			
			if (h.creatures.length == 0 && h.type != HEX_TYPES.TANIERE)
				h.owner = null;
		}
		
		if (hexa) {
			if (hexa.type != HEX_TYPES.TANIERE) {
				for (let creature of hexa.creatures) {
					creature.move();
				}
			}
			
			this.hexagone = hexa.id;
			hexa.owner = this.owner;
			hexa.creatures.push(this);
		}
	}
	
	move() {
		let nextMove = this.strategy.getBestMove();
		let available = this.getAvailableNeighors();

		if (nextMove == this.hexagone) {
			this.water -= CONFIG.IDLE_LOSE_WATER;
			this.hunger -= CONFIG.IDLE_LOSE_HUNGER;
		} else if (available.indexOf(nextMove) < 0) {
			// la position souhaitée n'est pas disponible (peut être déjà occupée par une autre créature
			if (available.length > 0) {
				let choice = Math.floor(Math.random() * available.length);
				this.setHexa(game.board[available[choice]]);
				this.water -= CONFIG.MOVE_LOSE_WATER;
				this.hunger -= CONFIG.MOVE_LOSE_HUNGER;
			} else {
				this.water -= CONFIG.IDLE_LOSE_WATER;
				this.hunger -= CONFIG.IDLE_LOSE_HUNGER;
			}
		} else {
			this.setHexa(game.board[nextMove]);
			this.water -= CONFIG.MOVE_LOSE_WATER;
			this.hunger -= CONFIG.MOVE_LOSE_HUNGER;
		}
	}
	
	updateState() {
		let hexa = game.board[this.hexagone];
		switch (hexa.type)
		{
			case HEX_TYPES.WATER:
				this.water += CONFIG.WATER_HEX_ADD;
				break;
			case HEX_TYPES.GRASS:
				this.hunger += CONFIG.GRASS_HEX_ADD;
				break;
		}
		
		this.age++;
		this.hunger = Math.min(this.hunger, CONFIG.MAX_HUNGER);
		this.water = Math.min(this.water, CONFIG.MAX_WATER);
	}
	
	check() {
		if (this.water <= 0 || this.hunger <= 0) {
			return true;
		}
		
		let naturalDeathStep = Math.floor(this.age/CONFIG.DEATH_PCT_STEP)-1;
		if (naturalDeathStep >= CONFIG.DEATH_PCT.length)
			naturalDeathStep = CONFIG.DEATH_PCT.length-1;
		let naturalDeathPct = CONFIG.DEATH_PCT[naturalDeathStep];
		if (Math.random() <= naturalDeathPct) {
			return true;
		}
		
		return false;
	}
}

class Hexagone {
	constructor(type, x, y) {
		this.id = y * CONFIG.BOARD_SIZE + x;
		this.type = type;
		this.owner = null;
		this.x = x;
		this.y = y;
		this.creatures = [];
		this.neighbors = [];
	}
}

class Player {
	constructor(id, name, force, reproduction, perception, color) {
		this.id = id
		this.name = name;
		this.force = force;
		this.reproduction = reproduction;
		this.perception = perception;
		this.color = color;
		this.creatures = [];
	}
}

// fonction permettant de récupérer la liste des voisins d'un hexagone
function getNeighbors(hexa) {
	let neighborsArray = [[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1]]
	let neighbors = []
	for (let neighborsPos of neighborsArray) {
		let nextX = hexa.x + neighborsPos[0];
		let nextY = hexa.y + neighborsPos[1];
		if (nextX < 0 || nextX >= CONFIG.BOARD_SIZE || nextY < 0 || nextY >= CONFIG.BOARD_SIZE)
			continue;
		
		let index = nextY * CONFIG.BOARD_SIZE + nextX;
		neighbors.push(index);
	}
	
	return neighbors
};

server.listen(8888, () => {
	console.log('Le serveur écoute sur le port 8888');
});

function getCurrentState() {
	if (game === null)
		return "create";
	else if (!game.started)
		return "join";
	else
		return "board";
}

io.on('connection', (socket) => {
	socket.emit("init", CONFIG);
	socket.emit("updateView", {view: getCurrentState()});
	socket.emit('updateGame', JSON.stringify(game));

	socket.on('initGame', data => {
		let validGame = true;
		if (game !== null) {
			return;
		}

		let nbRound = parseInt(data.nbRound);
		let playerCount = parseInt(data.playerCount);
		if (nbRound > CONFIG.MAX_ROUND || nbRound < CONFIG.MIN_ROUND) {
			validGame = false;
		}

		if (playerCount > CONFIG.MAX_PLAYER || playerCount < CONFIG.MIN_PLAYER) {
			validGame = false;
		}

		// ajouter des vérifications nb joueur / nb tour
		if (validGame) {
			let hexList = [];
			let tanierePos = [];
			// création des hexagones
			for (let y = 0 ; y < CONFIG.BOARD_SIZE; y++) {
				for (let x = 0 ; x < CONFIG.BOARD_SIZE ;x++) {
					hexList.push(new Hexagone(HEX_TYPES.ROCK,x,y));
				}
			}
			
			// detection centre des bords du terrain puis ajout taniere
			let centerx = Math.floor(CONFIG.BOARD_SIZE / 2);
			let centery = Math.floor(CONFIG.BOARD_SIZE / 2);
			for (let i = -1; i <= 1; i++) {
				for (let j = -1; j <= 1; j++) {
					if (i != 0 && j != 0)
						continue;
					if (i == 0 && j == 0)
						continue;
				
					let x = (i+1) * centerx;
					let y = (j+1) * centery;
				
					let index = y * CONFIG.BOARD_SIZE + x;
					tanierePos.push(index);
				
				}
			}
			
			for (let i = 0; i < playerCount; i++) {
				hexList[tanierePos[i]].type = HEX_TYPES.TANIERE;
			}

			// creation hexagone type water
			let freeArray = [];
			for (let i = 0; i < hexList.length; i++) {
				if (hexList[i].type ==  HEX_TYPES.ROCK) {
					freeArray.push(i);
				}
			}
			
			let waterArray = [];
			let waterCount = Math.floor(freeArray.length * (CONFIG.WATER_PERCENT/100.0));
			for (let i = 0; i < waterCount; i++) {
				let index = Math.floor(Math.random() * freeArray.length);
				waterArray.push(freeArray[index]);
				freeArray.splice(index, 1);
			}
			
			for (let index of waterArray) {
				hexList[index].type = HEX_TYPES.WATER;
			}
			
			// creation hexagone type grass
			for (let i = 0; i < hexList.length; i++) {
				if (hexList[i].type ==  HEX_TYPES.ROCK) {
					freeArray.push(i);
				}
			}
			
			let grassArray = [];
			let grassCount = Math.floor(freeArray.length * (CONFIG.GRASS_PERCENT/100.0));
			for (let i = 0; i < grassCount; i++)
			{
				let index = Math.floor(Math.random() * freeArray.length);
				grassArray.push(freeArray[index]);
				freeArray.splice(index, 1);
			}
			for (let index of grassArray) {
				hexList[index].type = HEX_TYPES.GRASS;
			}

			game = new Game(nbRound, playerCount, hexList);
			// ajouts de chaque voisins de chaque hexa dans l'attribut dédié à ca
			for (let hexa of game.board){
				hexa.neighbors = getNeighbors(hexa);
			}

			io.emit("updateView", {view: getCurrentState()});
			io.emit('updateGame', JSON.stringify(game));
			
		}
		else
			socket.emit('validGame',validGame);
	});

	socket.on('joinGame', data => {
		if (game === null) {
			return;
		}

		if (Object.keys(game.players).length >= game.playerCount) {
			return;
		}

		let valid = true;
		let name = data.playerName;
		let force = parseInt(data.force);
		let reproduction = parseInt(data.reproduction);
		let perception = parseInt(data.perception);
		let sumPts = force+reproduction+perception;
		let playerColor = data.playerColor;
		let message = null;
		if (sumPts > CONFIG.MAX_SUM_STATS) {
			valid = false;
			message = "Vous ne pouvez pas attribuer plus de " + CONFIG.MAX_SUM_STATS + " points.";
		}
		if (force > CONFIG.MAX_POINT_PER_STAT || force < CONFIG.MIN_POINT_PER_STAT || reproduction > CONFIG.MAX_POINT_PER_STAT || reproduction < CONFIG.MIN_POINT_PER_STAT || perception < CONFIG.MIN_POINT_PER_STAT || perception > CONFIG.MAX_POINT_PER_STAT) {
			valid = false;
			message = "Vous ne pouvez pas attribuer plus de " + CONFIG.MAX_POINT_PER_STAT + " points sur une seule caractéristique.";
		}
		
		for (let player of Object.values(game.players)) {
			if (player.force == force && player.reproduction == reproduction && player.perception == perception) {
				valid = false;
				message = "Un joueur possède déjà cette configuration de caractéristiques.";
				break;
			}
		}
		
		socket.emit('validStats', {valid, message});

		if (valid) {
			player = new Player(socket.id, name, force, reproduction, perception, playerColor);
			game.players[socket.id] = player;
			for (let hex of game.board) {
				if (hex.type == HEX_TYPES.TANIERE && hex.owner == null) {
					hex.owner = socket.id;
					let c1 = new Creature(CREATURE_TYPES.MALE, hex.owner, hex.id);
					game.creatures[c1.id] = c1;
					c1.setHexa(hex);
					let c2 = new Creature(CREATURE_TYPES.FEMALE, hex.owner, hex.id);
					game.creatures[c2.id] = c2;
					c2.setHexa(hex);
					break;
				}
			}

			if (Object.keys(game.players).length == game.playerCount) {
				game.started = true;
				io.emit('startGame',JSON.stringify(game));
				gameInterval = setInterval(Simulation, 1000.0/CONFIG.SIMUL_FREQ);
			}
			
			io.emit("updateView", {view: getCurrentState()});
			io.emit('updateGame', JSON.stringify(game));
		}
	});
	
	socket.on("newGame", () => {
		if (game && game.started)
			return;
		
		game = null;
		io.emit("newGame");
		io.emit("updateView", {view: getCurrentState()});
	});

	socket.on('leaveGame', () => {
		if (game !== null) {
			if (socket.id in game.players)
				delete game.players[socket.id];
		}

		io.emit("updateView", {view: getCurrentState()});
		io.emit('updateGame', JSON.stringify(game));
	});

	socket.on('disconnect', () => {
		if (game !== null) {
			if (socket.id in game.players)
				delete game.players[socket.id];
		}

		io.emit('updateGame', JSON.stringify(game));
	});
});

function Simulation() {
	if (game === null) {
		return;
	}
	
	let playerId = Object.keys(game.players)[game.currentPlayer];
	let player = game.players[playerId];
	
	let creatures = [];
	for (let creature of player.creatures)
		creatures.push(game.creatures[creature]);
	
	for (let creature of creatures) {
		creature.move();
	}
	
	game.reproduction();
	
	let dead = [];
	for (let i in game.creatures) {
		let creature = game.creatures[i];
		creature.updateState();
		if (creature.check()) {
			dead.push([creature.id, creature.owner]);
		}
	}
	
	for (let crea of dead) {
		let creature = crea[0];
		game.creatures[creature].setHexa(null);
		let ownerid = crea[1];
		delete game.creatures[creature];
		let owner = game.players[ownerid];
		let index = owner.creatures.indexOf(creature);
		owner.creatures.splice(index, 1);
	}

	let nbOwner = 0;
	for (let player of Object.values(game.players))
		if (player.creatures.length > 0)
			nbOwner++;

	if (game.currentRound >= game.nbRound || Object.keys(game.creatures).length <= 1 || (nbOwner == 1 && game.playerCount > 1)) {
		game.started = false;
		io.emit('updateGame', JSON.stringify(game));
		
		let winner = null;
		let type = -1;
		if (Object.keys(game.creatures).length == 1) {
			winner = game.creatures[Object.keys(game.creatures)[0]].owner;
			type = 0;
		} else if (Object.keys(game.creatures).length > 1) {
			type = 1;
			for (let player of Object.values(game.players)) {
				if (!winner || winner.creatures.length < player.creatures.length)
					winner = player;
			}
			winner = winner.id;
		} else if (game.lastReprod) {
			type = 2;
			winner = game.lastReprod;
		}
		
		io.emit("gameFinished", {winner, type});
		clearInterval(gameInterval);
	} else {
		game.currentRound++;
		let crea = 0;
		while (crea == 0) {
			// on passe au joueur suivant, et si le joueur suivant n'a plus de créature on passe encore au suivant
			game.currentPlayer++;
			game.currentPlayer %= Object.keys(game.players).length;
			let nextId = Object.keys(game.players)[game.currentPlayer];
			let nextPlayer = game.players[nextId];
			crea = nextPlayer.creatures.length;
		}
		io.emit('updateGame', JSON.stringify(game));
	}
	
	
	if (!game.started)
		game = null;
}
