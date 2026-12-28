// Moon Garden: plant in craters, collect the air plants make, catch ice for water.
const canvas = document.querySelector("canvas");
const g = canvas.getContext("2d");
const COLORS = {
	sky: "#0d1020",
	ground: "#c9c6d6",
	shade: "#8f8ca6",
	leaf: "#7fd6a4",
	air: "#a9e4ff",
	ice: "#5fb3ff",
	text: "#f2efe6",
	warn: "#ff8f70",
};
const stars = Array.from({ length: 90 }, () => [
	Math.random(),
	Math.random() * 0.6,
	Math.random() * 1.6 + 0.4,
]);
let w = 0,
	h = 0,
	u = 1,
	state,
	cursor = 0,
	last = performance.now();
const best = () => Number(localStorage.getItem("best") || 0);

function reset() {
	state = {
		air: 60,
		water: 3,
		time: 0,
		over: false,
		ice: [],
		pops: [],
		nextIce: 1.5,
		beds: Array.from({ length: 7 }, (_, i) => ({
			x: (i + 0.5) / 7,
			dy: Math.sin(i * 2.1) * 0.035,
			age: -1,
			ripe: 0,
		})),
	};
}
function resize() {
	const scale = Math.min(devicePixelRatio || 1, 2);
	w = innerWidth;
	h = innerHeight;
	u = Math.min(w / 12, h / 9);
	canvas.width = w * scale;
	canvas.height = h * scale;
	g.setTransform(scale, 0, 0, scale, 0, 0);
}
const bedY = (bed) => h * (0.77 + bed.dy);

function useBed(bed) {
	if (bed.age < 0) {
		if (state.water < 1) {
			return pop(bed.x * w, bedY(bed) - u, "no water", COLORS.warn);
		}
		state.water -= 1;
		bed.age = 0;
		bed.ripe = 0;
	} else if (bed.ripe >= 1) {
		state.air = Math.min(100, state.air + 14);
		bed.ripe = 0;
		pop(bed.x * w, bedY(bed) - u * 2.2, "+air", COLORS.air);
	}
}
function pop(x, y, text, color) {
	state.pops.push({ x, y, text, color, life: 1 });
}

canvas.addEventListener("pointerdown", (event) => {
	if (state.over) {
		return state.over > 0.6 && reset();
	}
	const ice = state.ice.find(
		(c) => Math.hypot(c.x * w - event.clientX, c.y * h - event.clientY) < u * 0.9,
	);
	if (ice) {
		state.ice.splice(state.ice.indexOf(ice), 1);
		state.water += 1;
		return pop(event.clientX, event.clientY, "+water", COLORS.ice);
	}
	const bed = state.beds.reduce((a, b) =>
		Math.abs(a.x * w - event.clientX) < Math.abs(b.x * w - event.clientX) ? a : b,
	);
	if (event.clientY > h * 0.4) {
		useBed(bed);
	}
});
addEventListener("keydown", (event) => {
	if (state.over) {
		return event.code === "Space" && state.over > 0.6 && reset();
	}
	if (event.code === "ArrowLeft") {
		cursor = (cursor + 6) % 7;
	}
	if (event.code === "ArrowRight") {
		cursor = (cursor + 1) % 7;
	}
	if (event.code === "Space") {
		useBed(state.beds[cursor]);
	}
	if (event.code === "ArrowUp" && state.ice.length) {
		state.ice.shift();
		state.water += 1;
	}
});

function update(dt) {
	if (state.over) {
		state.over += dt;
		return;
	}
	state.time += dt;
	state.air -= dt * (2.2 + state.time / 40);
	for (const bed of state.beds) {
		if (bed.age < 0) {
			continue;
		}
		bed.age += dt;
		if (bed.age > 3) {
			bed.ripe = Math.min(1, bed.ripe + dt / 4);
		}
	}
	if ((state.nextIce -= dt) < 0) {
		state.ice.push({ x: 0.08 + Math.random() * 0.84, y: -0.05, v: 0.07 + Math.random() * 0.06 });
		state.nextIce = 2.2 + Math.random() * 2;
	}
	for (const c of state.ice) {
		c.y += c.v * dt;
	}
	state.ice = state.ice.filter((c) => c.y < 0.7);
	for (const p of state.pops) {
		p.life -= dt;
		p.y -= dt * u;
	}
	state.pops = state.pops.filter((p) => p.life > 0);
	if (state.air <= 0) {
		state.over = 0.01;
		localStorage.setItem("best", Math.max(best(), Math.floor(state.time)));
	}
}
function circle(x, y, r, color) {
	g.fillStyle = color;
	g.beginPath();
	g.arc(x, y, r, 0, 7);
	g.fill();
}
function label(text, x, y, size, color, align = "center") {
	g.font = `600 ${size}px "Avenir Next", system-ui, sans-serif`;
	g.textAlign = align;
	g.fillStyle = color;
	g.fillText(text, x, y);
}
function drawPlant(bed) {
	const x = bed.x * w,
		y = bedY(bed),
		grown = Math.min(1, bed.age / 3),
		tall = u * 1.9 * grown;
	g.strokeStyle = COLORS.leaf;
	g.lineWidth = u * 0.12;
	g.lineCap = "round";
	const sway = Math.sin(state.time * 1.4 + bed.x * 9) * u * 0.12;
	g.beginPath();
	g.moveTo(x, y);
	g.quadraticCurveTo(x, y - tall / 2, x + sway, y - tall);
	g.stroke();
	for (const [at, side] of [
		[0.45, -1],
		[0.65, 1],
	]) {
		g.fillStyle = COLORS.leaf;
		g.beginPath();
		g.ellipse(
			x + sway * at + side * u * 0.3 * grown,
			y - tall * at,
			u * 0.32 * grown,
			u * 0.13 * grown,
			side * -0.5,
			0,
			7,
		);
		g.fill();
	}
	circle(x + sway, y - tall, u * 0.2 * grown, "#ffd27a");
	if (bed.ripe > 0) {
		g.globalAlpha = 0.35 + bed.ripe * 0.6;
		circle(x + sway, y - tall - u * 0.55, u * 0.42 * bed.ripe, COLORS.air);
		g.globalAlpha = 1;
	}
}
function draw() {
	g.fillStyle = COLORS.sky;
	g.fillRect(0, 0, w, h);
	for (const [x, y, r] of stars) {
		circle(x * w, y * h, r, "#ffffff99");
	}
	circle(w * 0.82, h * 0.2, u * 1.1, "#3f74c9");
	circle(w * 0.8, h * 0.18, u * 0.5, "#6fb07a");
	g.fillStyle = COLORS.ground;
	g.beginPath();
	g.moveTo(0, h);
	for (let i = 0; i <= 40; i++) {
		g.lineTo((i / 40) * w, h * (0.74 + Math.sin(i * 0.52) * 0.02));
	}
	g.lineTo(w, h);
	g.fill();
	state.beds.forEach((bed, i) => {
		g.fillStyle = COLORS.shade;
		g.beginPath();
		g.ellipse(bed.x * w, bedY(bed), Math.min(u * 0.75, w / 16), u * 0.24, 0, 0, 7);
		g.fill();
		if (i === cursor && !matchMedia("(pointer: coarse)").matches) {
			g.strokeStyle = COLORS.text;
			g.lineWidth = 2;
			g.stroke();
		}
		if (bed.age >= 0) {
			drawPlant(bed);
		}
	});
	for (const c of state.ice) {
		circle(c.x * w, c.y * h, u * 0.34, COLORS.ice);
		circle(c.x * w - u * 0.1, c.y * h - u * 0.1, u * 0.1, "#ffffffcc");
	}
	for (const p of state.pops) {
		g.globalAlpha = p.life;
		label(p.text, p.x, p.y, u * 0.42, p.color);
		g.globalAlpha = 1;
	}
	const bar = Math.min(w * 0.4, u * 5),
		pad = u * 0.5;
	g.fillStyle = "#ffffff22";
	g.fillRect(pad, pad, bar, u * 0.34);
	g.fillStyle = state.air < 25 ? COLORS.warn : COLORS.air;
	g.fillRect(pad, pad, (bar * Math.max(0, state.air)) / 100, u * 0.34);
	label("Air", pad, pad + u * 0.85, u * 0.4, COLORS.text, "left");
	label(`Water ${state.water}`, pad + bar, pad + u * 0.85, u * 0.4, COLORS.ice, "right");
	if (state.time < 5 && !state.over) {
		label("Tap a crater to plant. Catch falling ice.", w / 2, h * 0.93, u * 0.45, "#3a3850");
	}
	if (state.over) {
		g.fillStyle = "#0d1020cc";
		g.fillRect(0, 0, w, h);
		label(
			`You kept breathing for ${Math.floor(state.time)} seconds`,
			w / 2,
			h * 0.45,
			Math.min(u * 0.7, w / 18),
			COLORS.text,
		);
		label(
			`Best ${best()}. Tap to try again.`,
			w / 2,
			h * 0.55,
			Math.min(u * 0.45, w / 26),
			COLORS.leaf,
		);
	}
}
function loop(now) {
	if (!document.hidden) {
		update(Math.min(0.05, (now - last) / 1000));
		draw();
	}
	last = now;
	requestAnimationFrame(loop);
}
addEventListener("resize", resize);
reset();
resize();
requestAnimationFrame(loop);
