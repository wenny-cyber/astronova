// ============================================================
// ASTRONOVA - JAVASCRIPT + THREE.JS
// Mengatur model Tata Surya 3D, detail planet, dan kuis.
// ============================================================

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// Data aplikasi yang akan diambil dari server Python/Flask.
let planets = [];
let quizQuestions = [];

// Variabel untuk scene 3D.
let scene, camera, renderer, controls, raycaster, mouse;
let planetMeshes = [];
let selectedPlanetId = "earth";
let animationFrame;

// Elemen-elemen HTML yang sering digunakan.
const planetListElement = document.getElementById("planet-list");
const solarView = document.getElementById("solar-view");

// Warna simbol planet untuk panel profil.
const planetSymbols = {
    mercury: "☿", venus: "♀", earth: "🌍", mars: "♂",
    jupiter: "♃", saturn: "🪐", uranus: "♅", neptune: "♆"
};

// ------------------------------------------------------------
// 1. MENGAMBIL DATA DARI PYTHON
// ------------------------------------------------------------

async function loadData() {
    try {
        const [planetResponse, quizResponse] = await Promise.all([
            fetch("/api/planets"),
            fetch("/api/quiz")
        ]);

        if (!planetResponse.ok || !quizResponse.ok) {
            throw new Error("Server tidak dapat mengirim data.");
        }

        planets = await planetResponse.json();
        quizQuestions = await quizResponse.json();

        renderPlanetButtons();
        showPlanet("earth");
        startQuiz();
        createSolarSystem();
    } catch (error) {
        planetListElement.textContent =
            "Data gagal dimuat. Pastikan Flask sedang berjalan dan internet aktif.";
        document.getElementById("scene-loading").textContent =
            "Model 3D belum dapat dimuat.";
        console.error(error);
    }
}

// ------------------------------------------------------------
// 2. MEMBUAT TOMBOL PILIHAN PLANET
// ------------------------------------------------------------

function renderPlanetButtons() {
    planetListElement.innerHTML = "";

    planets.forEach((planet, index) => {
        const button = document.createElement("button");
        button.className = "planet-choice";
        button.dataset.planetId = planet.id;

        button.innerHTML = `
            <span class="planet-color" style="background:${planet.color}; color:${planet.color}"></span>
            <span>${planet.name}</span>
            <small>${String(index + 1).padStart(2, "0")}</small>
        `;

        button.addEventListener("click", () => {
            showPlanet(planet.id);
            focusPlanet(planet.id);
        });

        planetListElement.appendChild(button);
    });
}

// ------------------------------------------------------------
// 3. MENAMPILKAN INFORMASI PLANET
// ------------------------------------------------------------

function showPlanet(planetId) {
    const planet = planets.find(item => item.id === planetId);
    if (!planet) return;

    selectedPlanetId = planetId;

    document.getElementById("detail-symbol").textContent = planetSymbols[planetId];
    document.getElementById("detail-name").textContent = planet.name;
    document.getElementById("detail-kind").textContent = planet.kind;
    document.getElementById("detail-intro").textContent = planet.intro;
    document.getElementById("detail-diameter").textContent = planet.diameter;
    document.getElementById("detail-distance").textContent = planet.distance;
    document.getElementById("detail-rotation").textContent = planet.rotation;
    document.getElementById("detail-revolution").textContent = planet.revolution;
    document.getElementById("detail-composition").textContent = planet.composition;
    document.getElementById("detail-history").textContent = planet.history;

    const layers = document.getElementById("detail-layers");
    layers.innerHTML = "";
    planet.layers.forEach(layer => {
        const chip = document.createElement("span");
        chip.className = "layer-chip";
        chip.textContent = layer;
        layers.appendChild(chip);
    });

    const facts = document.getElementById("detail-facts");
    facts.innerHTML = "";
    planet.facts.forEach(fact => {
        const item = document.createElement("li");
        item.textContent = fact;
        facts.appendChild(item);
    });

    document.querySelectorAll(".planet-choice").forEach(button => {
        button.classList.toggle("active", button.dataset.planetId === planetId);
    });
}

// ------------------------------------------------------------
// 4. MEMBUAT LINGKUNGAN THREE.JS
// ------------------------------------------------------------

function createSolarSystem() {
    const width = solarView.clientWidth;
    const height = solarView.clientHeight;

    // Scene adalah tempat semua objek 3D diletakkan.
    scene = new THREE.Scene();
    scene.background = new THREE.Color("#080e1e");

    // Kamera perspektif memberi kesan kedalaman.
    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(0, 19, 31);

    // Renderer menggambar scene ke elemen HTML.
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    solarView.appendChild(renderer.domElement);

    // OrbitControls memungkinkan pengguna memutar dan zoom.
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 65;
    controls.target.set(0, 0, 0);

    // Cahaya lembut agar sisi planet tetap terlihat.
    const ambientLight = new THREE.AmbientLight(0x8796c8, 1.5);
    scene.add(ambientLight);

    // Cahaya dari Matahari.
    const sunLight = new THREE.PointLight(0xffd69a, 180, 100);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    // Bintang-bintang sebagai titik kecil di latar.
    createStars();

    // Matahari sebagai bola bercahaya.
    const sunGeometry = new THREE.SphereGeometry(1.8, 48, 48);
    const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffb94d });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    scene.add(sun);

    // Cahaya bulat di sekitar Matahari.
    const glow = new THREE.Mesh(
        new THREE.SphereGeometry(2.15, 32, 32),
        new THREE.MeshBasicMaterial({
            color: 0xff9f43,
            transparent: true,
            opacity: 0.13
        })
    );
    scene.add(glow);

    // Buat planet dan lintasan orbitnya.
    planets.forEach(planet => {
        createOrbit(planet.orbit);
        createPlanetMesh(planet);
    });

    // Raycaster mendeteksi planet yang diklik.
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    renderer.domElement.addEventListener("click", onPlanetClick);

    document.getElementById("scene-loading").style.display = "none";
    document.getElementById("reset-view").addEventListener("click", resetCamera);

    window.addEventListener("resize", resizeScene);
    animate();
}

// ------------------------------------------------------------
// 5. MEMBUAT BINTANG
// ------------------------------------------------------------

function createStars() {
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = [];

    for (let i = 0; i < 1100; i++) {
        starPositions.push(
            (Math.random() - 0.5) * 100,
            (Math.random() - 0.5) * 70,
            (Math.random() - 0.5) * 100
        );
    }

    starGeometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(starPositions, 3)
    );

    const starMaterial = new THREE.PointsMaterial({
        color: 0xcbd8ff,
        size: 0.12,
        transparent: true,
        opacity: 0.8
    });

    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);
}

// ------------------------------------------------------------
// 6. MEMBUAT GARIS ORBIT
// ------------------------------------------------------------

function createOrbit(radius) {
    const points = [];

    for (let i = 0; i <= 160; i++) {
        const angle = (i / 160) * Math.PI * 2;
        points.push(new THREE.Vector3(
            Math.cos(angle) * radius,
            0,
            Math.sin(angle) * radius
        ));
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
        color: 0x64749b,
        transparent: true,
        opacity: 0.35
    });

    const orbitLine = new THREE.Line(geometry, material);
    scene.add(orbitLine);
}

// ------------------------------------------------------------
// 7. MEMBUAT BOLA PLANET
// ------------------------------------------------------------

function createPlanetMesh(planet) {
    const geometry = new THREE.SphereGeometry(planet.size, 40, 40);

    // Warna permukaan berbeda untuk setiap planet.
    const material = new THREE.MeshStandardMaterial({
        color: planet.color,
        roughness: 0.82,
        metalness: 0.03
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(planet.orbit, 0, 0);
    mesh.userData.planetId = planet.id;

    // Saturnus diberi cincin sederhana.
    if (planet.id === "saturn") {
        const ringGeometry = new THREE.RingGeometry(1.35, 2.05, 64);
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: 0xd9c49b,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.75
        });

        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = -Math.PI / 2.35;
        mesh.add(ring);
    }

    scene.add(mesh);
    planetMeshes.push(mesh);
}

// ------------------------------------------------------------
// 8. KLIK PLANET DI DALAM MODEL 3D
// ------------------------------------------------------------

function onPlanetClick(event) {
    const bounds = renderer.domElement.getBoundingClientRect();

    mouse.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    mouse.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(planetMeshes);

    if (hits.length > 0) {
        const planetId = hits[0].object.userData.planetId;
        showPlanet(planetId);
    }
}

// ------------------------------------------------------------
// 9. FOKUS KAMERA KE PLANET PILIHAN
// ------------------------------------------------------------

function focusPlanet(planetId) {
    const planet = planets.find(item => item.id === planetId);
    if (!planet || !camera || !controls) return;

    const target = new THREE.Vector3(planet.orbit, 0, 0);
    controls.target.copy(target);
    camera.position.set(planet.orbit + 4, 5, 8);
    controls.update();
}

// Kembalikan kamera ke tampilan awal.
function resetCamera() {
    camera.position.set(0, 19, 31);
    controls.target.set(0, 0, 0);
    controls.update();
}

// ------------------------------------------------------------
// 10. ANIMASI MODEL 3D
// ------------------------------------------------------------

function animate() {
    animationFrame = requestAnimationFrame(animate);

    // Planet berputar pelan pada porosnya.
    planetMeshes.forEach(mesh => {
        mesh.rotation.y += 0.003;
    });

    controls.update();
    renderer.render(scene, camera);
}

// Sesuaikan ukuran model saat jendela browser berubah.
function resizeScene() {
    if (!camera || !renderer) return;

    const width = solarView.clientWidth;
    const height = solarView.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

// ------------------------------------------------------------
// 11. SISTEM KUIS
// ------------------------------------------------------------

let questionIndex = 0;
let score = 0;
let hasAnswered = false;

function startQuiz() {
    questionIndex = 0;
    score = 0;
    showQuestion();
}

function showQuestion() {
    const question = quizQuestions[questionIndex];
    if (!question) return;

    hasAnswered = false;

    document.getElementById("quiz-count").textContent =
        `PERTANYAAN ${questionIndex + 1} / ${quizQuestions.length}`;

    const progress = (questionIndex / quizQuestions.length) * 100;
    document.getElementById("quiz-progress").style.width = `${progress}%`;
    document.getElementById("quiz-progress-label").textContent =
        `${Math.round(progress)}% selesai`;

    document.getElementById("quiz-question").textContent = question.question;
    document.getElementById("quiz-feedback").textContent = "";
    document.getElementById("quiz-score").textContent = `Skor: ${score}`;
    document.getElementById("quiz-next").disabled = true;
    document.getElementById("quiz-next").textContent =
        questionIndex === quizQuestions.length - 1 ? "Lihat hasil →" : "Berikutnya →";

    const optionsContainer = document.getElementById("quiz-options");
    optionsContainer.innerHTML = "";

    question.options.forEach((option, index) => {
        const button = document.createElement("button");
        button.className = "quiz-option";
        button.textContent = `${String.fromCharCode(65 + index)}. ${option}`;
        button.addEventListener("click", () => chooseAnswer(index));
        optionsContainer.appendChild(button);
    });
}

function chooseAnswer(selectedIndex) {
    if (hasAnswered) return;
    hasAnswered = true;

    const question = quizQuestions[questionIndex];
    const buttons = document.querySelectorAll(".quiz-option");
    const isCorrect = selectedIndex === question.answer;

    buttons.forEach((button, index) => {
        button.disabled = true;
        if (index === question.answer) button.classList.add("correct");
    });

    if (isCorrect) {
        score++;
        document.getElementById("quiz-feedback").textContent =
            `Benar! ${question.explanation}`;
    } else {
        buttons[selectedIndex].classList.add("wrong");
        document.getElementById("quiz-feedback").textContent =
            `Belum tepat. ${question.explanation}`;
    }

    document.getElementById("quiz-score").textContent = `Skor: ${score}`;
    document.getElementById("quiz-next").disabled = false;
}

document.getElementById("quiz-next").addEventListener("click", () => {
    // Jika semua soal sudah selesai, tombol akan mengulang kuis.
    if (questionIndex >= quizQuestions.length) {
        startQuiz();
        return;
    }

    if (!hasAnswered) return;

    questionIndex++;

    if (questionIndex < quizQuestions.length) {
        showQuestion();
    } else {
        showQuizResult();
    }
});

function showQuizResult() {
    document.getElementById("quiz-count").textContent = "MISI SELESAI";
    document.getElementById("quiz-progress").style.width = "100%";
    document.getElementById("quiz-progress-label").textContent = "100% selesai";
    document.getElementById("quiz-question").textContent =
        `Kamu mendapatkan ${score} dari ${quizQuestions.length} jawaban benar!`;
    document.getElementById("quiz-options").innerHTML = "";
    document.getElementById("quiz-feedback").textContent =
        score === quizQuestions.length
            ? "Luar biasa! Pengetahuan astronomimu hebat."
            : "Bagus sudah mencoba. Pelajari materi dan coba lagi, ya!";
    document.getElementById("quiz-score").textContent =
        `Nilai: ${Math.round((score / quizQuestions.length) * 100)}`;
    document.getElementById("quiz-next").textContent = "Ulangi kuis ↻";
    document.getElementById("quiz-next").disabled = false;

    // Saat tombol diklik lagi, event listener di atas akan mengulang kuis.
}

// Mulai mengambil data ketika file JavaScript dijalankan.
loadData();
