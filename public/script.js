function updateTextures() {
	let defs = d3.select("svg").append("defs");
	defs.append("pattern")
		.attr("id", "water-pattern")
		.attr("width", 1)
		.attr("height", 1)
		.attr("patternContentUnits", "objectBoundingBox")
		.append("image")
		.attr("xlink:href", "img/water.png")
		.attr("width", 1)
		.attr("height", 1)
		.attr("preserveAspectRatio", "none");
	defs.append("pattern")
		.attr("id", "grass-pattern")
		.attr("width", 1)
		.attr("height", 1)
		.attr("patternContentUnits", "objectBoundingBox")
		.append("image")
		.attr("xlink:href", "img/grass.png")
		.attr("width", 1)
		.attr("height", 1)
		.attr("preserveAspectRatio", "none");
	defs.append("pattern")
		.attr("id", "rock-pattern")
		.attr("width", 1)
		.attr("height", 1)
		.attr("patternContentUnits", "objectBoundingBox")
		.append("image")
		.attr("xlink:href", "img/rock.png")
		.attr("width", 1)
		.attr("height", 1)
		.attr("preserveAspectRatio", "none");
	defs.append("pattern")
		.attr("id", "taniere-pattern")
		.attr("width", 1)
		.attr("height", 1)
		.attr("patternContentUnits", "objectBoundingBox")
		.append("image")
		.attr("xlink:href", "img/taniere.png")
		.attr("width", 1)
		.attr("height", 1)
		.attr("preserveAspectRatio", "none");
	defs.append("pattern")
		.attr("id", "other_taniere-pattern")
		.attr("width", 1)
		.attr("height", 1)
		.attr("patternContentUnits", "objectBoundingBox")
		.append("image")
		.attr("xlink:href", "img/other_taniere.png")
		.attr("width", 1)
		.attr("height", 1)
		.attr("preserveAspectRatio", "none");
}

let socket = io();
let CONFIG = {};
let isSigned = false;
let game = null;
let lastMaxRounds = 0;
let lastMaxPlayers = 0;

const HEX_COLORS = Object.freeze({
	TANIERE:"url(#taniere-pattern)",
	OTHER_TANIERE:"url(#other_taniere-pattern)",
	WATER:"url(#water-pattern)",
	ROCK:"url(#rock-pattern)",
	GRASS:"url(#grass-pattern)"
});

function getRandomColor() {
	let letters = '0123456789ABCDEF';
	let color = '#';
	for (let i = 0; i < 6; i++) {
		color += letters[Math.floor(Math.random() * 16)];
	}
	return color;
}
let randomColor = getRandomColor();
let playerColor = randomColor;
$("#hexagonColorPicker").spectrum({
	color: getRandomColor(),
	chooseText: "Sélectionner",
	cancelText: "Annuler",
	change: color => {
		if (!isSigned) {
			$("#hexagonColorPicker").css('background-color', color.toHexString());
			playerColor = color.toHexString();
		} else {
			window.alert("Veuillez quitter la partie avant de changer de couleur.");
		}
	}
});

socket.on("init", data => {
	CONFIG = data;
	isSigned = false;
	game = null;
});

socket.on("updateView", data => {
	let views = [$("#createGameCont"), $("#gameCont"), $("#damierCont"), $("#joinGameBtn"), $("#quitGameBtn"), $("#gameFinished"), $("#joinGameCont"), $("#nbRound")];
	for (let view of views)
		view.css("display", "none");
	$("#hexagon-board").html("");
	
	let view = data.view;
	if (view === "create") {
		let roundSlider = $("#nbRoundSlider");
		roundSlider.attr("min", CONFIG.MIN_ROUND);
		roundSlider.attr("max", CONFIG.MAX_ROUND);
		if (lastMaxRounds > 0)
			roundSlider.val(lastMaxRounds);
		else
			roundSlider.val(CONFIG.MAX_ROUND / 2);
		let roundValue = $("#valueNbRound");
		roundValue.text(roundSlider.val());
		let playerSlider = $("#playerCountSlider");
		playerSlider.attr("min", CONFIG.MIN_PLAYER);
		playerSlider.attr("max", CONFIG.MAX_PLAYER);
		if (lastMaxPlayers > 0)
			playerSlider.val(lastMaxPlayers);
		else
			playerSlider.val(CONFIG.MIN_PLAYER);
		let playerValue = $("#valueNbPlayer");
		playerValue.text(playerSlider.val());
		$("#createGameCont").css("display", "");
	} else if (view === "join") {
		$("#gameCont").css("display", "");
		$("#joinGameCont").css("display", "");
		if (isSigned) {
			$("#quitGameBtn").css("display", "");
		} else {
			$("#joinGameBtn").css("display", "");
		}
	} else if (view == "board") {
		$("#gameCont").css("display", "");
		$("#nbRound").css("display", "");
		updateTextures();
		creerDamier(20, CONFIG.BOARD_SIZE, CONFIG.BOARD_SIZE);
		$("#damierCont").css("display", "");
	}
});

$("#hexagonColorPicker").css('background-color', randomColor);

function initGame() {
	socket.emit('initGame', {
		"playerCount": $("#playerCountSlider").val(),
		"nbRound": $("#nbRoundSlider").val()
	});
}

socket.on('validGame',validGame=> {
	if (!validGame)
		window.alert('Vous avez fait une erreur lors du saisie des paramètres de la partie ... ')
});

function getHexColor(hex)
{
	if (hex.type == "TANIERE" && hex.owner == socket.id)
		return HEX_COLORS["TANIERE"];
	else if (hex.type == "TANIERE" && hex.owner != socket.id)
		return HEX_COLORS["OTHER_TANIERE"]; 
	else
		return HEX_COLORS[hex.type];
}

function addCreatureToHex(hexId, creatureColor) {
	let hex = d3.select('#h' + hexId);
	let bbox = hex.node().getBBox();
	let centerX = bbox.x + bbox.width / 2;
	let centerY = bbox.y + bbox.height / 2;

	let creatureGroup = d3.select(hex.node().parentNode).append('g')
						  .attr('class', 'creature creature' + hexId);
	
	// Corps de la créature
	creatureGroup.append('circle')
		.attr('cx', centerX)
		.attr('cy', centerY)
		.attr('r', 10) 
		.style('fill', creatureColor);
	
	// Yeux
	creatureGroup.append('circle')
		.attr('cx', centerX - 5)
		.attr('cy', centerY - 5)
		.attr('r', 3) 
		.style('fill', 'white');
	creatureGroup.append('circle')
		.attr('cx', centerX + 5)
		.attr('cy', centerY - 5)
		.attr('r', 3) 
		.style('fill', 'white');
	
	// Pupilles
	creatureGroup.append('circle')
		.attr('cx', centerX - 5)
		.attr('cy', centerY - 5)
		.attr('r', 1) 
		.style('fill', 'black');
	creatureGroup.append('circle')
		.attr('cx', centerX + 5)
		.attr('cy', centerY - 5)
		.attr('r', 1) 
		.style('fill', 'black');
	
	// Bouche
	creatureGroup.append('path')
		.attr('d', `M${centerX - 5},${centerY + 7} Q${centerX},${centerY + 9} ${centerX + 5},${centerY + 7}`)
		.style('fill', 'none')
		.style('stroke', 'black')
		.style('stroke-width', '1'); 
}


socket.on("updateGame", data => {
	data = JSON.parse(data);

	if (data === null)
		return;
	
	game = data;

	let playersNames = "";
	let players = Object.keys(game.players);
	
	for (let i=0; i < players.length; i++) {
		let player = game.players[players[i]];
		playersNames += "<p style='font-size:25px; line-height:25px;'>";
		if (game.started && i == game.currentPlayer)
			playersNames += "\> ";
		playersNames += "<span style='color:" + player.color + "'>" + player.name + "</span> ";
		playersNames += " (" + player.creatures.length +")<br>";
		
		playersNames += "<span style='font-size:12px;'>Force : " + player.force + " • Reproduction : " + player.reproduction + " • Perception : " + player.perception + "</span></p>"
	}

	$("#playerList").html(playersNames);
	$("#onlineCount").text("(" + players.length + "/" + game.playerCount + ")");

	let board = game.board;
	for (let i in board){
		$("#h"+i).css("fill", getHexColor(board[i]));
	}

	d3.selectAll('.creature').remove();
	
	for (let hex of board) {
		if (hex.type != "TANIERE") {
			if (hex.creatures.length > 0) {
				let creatureColor = game.players[hex.creatures[0].owner].color;
				addCreatureToHex(hex.id, creatureColor);
			}
		}
	}
	
	$("#nbRound").html(`Tour ${game.currentRound}/${game.nbRound}`);
});

socket.on('startGame',(data)=> {
	data = JSON.parse(data);
})

socket.on("gameFinished", (data) => {
	$("#gameFinished").css("display", "");
	if (data.winner) {
		let player = game.players[data.winner];
		let text = "Le joueur <span style='color:" + player.color+ "'>" + player.name + "</span> remporte la partie par <b>";
		if (data.type == 0) {
			text += "dernière créature vivante.";
		} else if (data.type == 1) {
			text += "nombre de créatures en vie.";
		} else if (data.type == 2) {
			text += "dernière reproduction.";
		}
		text += "</b>";
		$("#winner").html(text);
	}
	isSigned = false;
	game = null;
});

function newGame() {
	socket.emit("newGame");
}

function joinGame() {
	let name = $("#name").val();
	let force = $("#stat1").val();
	let reproduction = $("#stat2").val();
	let perception = $("#stat3").val();

	if (name.trim() == "") {
		window.alert("Veuillez rentrer un nom valide (sans espaces)");
	} else {
		socket.emit('joinGame', {
			"playerName": name,
			"force": force,
			"reproduction": reproduction,
			"perception": perception,
			"playerColor": playerColor
		});
	}
}

socket.on('validStats',data => {
	if (data.valid) {
		isSigned = true;
	} else {
		window.alert("Erreur lors de l'inscription : " + data.message);
	}
});

function leaveGame() {
	socket.emit('leaveGame');
	isSigned = false;
}

let totalPoint = 6;

function addPoint(stat) {
	if (!isSigned) {
		let current_stat = document.getElementById(stat);
		let current_stat_value = parseInt(current_stat.value);

		if (current_stat_value >= 1 && current_stat_value < 5 && totalPoint != 0) {
			current_stat_value++;
			document.getElementById(stat).setAttribute("value", current_stat_value);
			totalPoint--;
			actualiserPoints();
		}
	} else {
		window.alert("Veuillez quitter la partie avant de modifier vos caractéristiques.");
	}
}

function removePoint(stat) {
	if (!isSigned) {
		let current_stat = document.getElementById(stat);
		let current_stat_value = parseInt(current_stat.value);

		if (current_stat_value != 1) {
			current_stat_value--;
			document.getElementById(stat).setAttribute('value', current_stat_value);
			totalPoint++;
			actualiserPoints();
		}
	} else {
		window.alert("Veuillez quitter la partie avant de modifier vos caractéristiques.");
	}
}

function actualiserPoints() {
	let nbPtsElement = document.getElementById("nbPts");
	nbPtsElement.textContent = "Points restants: " + totalPoint;
}

function creerHexagone(rayon) {
	let points = new Array();
	for (let i = 0; i < 6; ++i) {
		let angle = i * Math.PI / 3;
		let x = rayon * Math.sin(angle);
		let y = rayon * -Math.cos(angle);
		points.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
	}
	return points;
}

function creerDamier(rayon, nbLigne, nbColonne) {
	let hexa = creerHexagone(rayon);
	let espaceX = Math.sin(Math.PI / 3) * rayon;
	let espaceY = 3 / 4 * rayon;

	for (let c = 0; c < nbColonne; c++) {
		for (let l = 0; l < nbLigne; l++) {
			let d = "";
			let x, y;
			for (let point in hexa) {
				x = espaceX + hexa[point][0] + (c * espaceX * 2) + (l * espaceX);
				y = rayon + hexa[point][1] + (l * espaceY * 2);

				if (point == 0) {
					d += "M" + x + "," + y + " L";
				} else {
					d += x + "," + y + " ";
				}
			}
			d += "Z";
			let index = (l * nbLigne + c);
			d3.select("svg")
				.append("path")
				.attr("d", d)
				.attr("stroke", "black")
				.attr("id", "h" + index)
				.attr("class", "hexagone");
				
			$("#h"+index).on("mouseover", function() {
				if (game == null)
					return;
				$(this).css("stroke", "yellow");
				$(this).css("stroke-width", 3);
				let index = this.id.substring(1);
				for (let neighbor of game.board[index].neighbors)
				{
                    $("#h"+neighbor).css("stroke", "red");
					$("#h"+neighbor).css("stroke-width", 2);
				}
				
			});
			
			$("#h"+index).on("mouseout", function() {
				if (game == null)
					return;
				let index = this.id.substring(1);
				$(this).css("fill",getHexColor(game.board[index]));
				$(this).css("stroke", "black");
				for (let neighbor of game.board[index].neighbors)
				{
                    $("#h"+neighbor).css("stroke", "black");
					$("#h"+neighbor).css("stroke-width", 1);
				}
			});
		}
	}
}

$("#nbRoundSlider").on("input", function() {
	lastMaxRounds = parseInt(this.value);
	$("#valueNbRound").text(this.value);
});
$("#playerCountSlider").on("input", function() {
	lastMaxPlayers = parseInt(this.value);
	$("#valueNbPlayer").text(this.value);
});