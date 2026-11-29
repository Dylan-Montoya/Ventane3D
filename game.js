const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 2, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Controles Primera Persona
const controls = new PointerLockControls(camera, document.body);
const blocker = document.getElementById('blocker');

blocker.addEventListener('click', () => controls.lock());
controls.addEventListener('lock', () => blocker.style.display = 'none');
controls.addEventListener('unlock', () => blocker.style.display = 'flex');

// Movimiento WASD
const keys = { w: false, a: false, s: false, d: false };
document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (keys.hasOwnProperty(k)) keys[k] = true;
});
document.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (keys.hasOwnProperty(k)) keys[k] = false;
});

// Luces base
const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
dirLight.position.set(10, 20, 10);
scene.add(dirLight);

// Variables del juego
let dejaVuCount = 0;
let isWeirdcore = false;
let worldObjects = [];
let flowerPeople = [];
let tallMonsters = [];
let portalMesh = null;

const dreamMessages = [
  "¿RECUERDAS ESTE LUGAR?",
  "TODO SE SIENTE FAMILIAR...",
  "NO DESPIERTES TODAVÍA",
  "ESTÁS SOÑANDO DESPIERTO",
  "DÉJÀ VU DETECTADO"
];

const weirdMessages = [
  "ELLOS TE ESTÁN MIRANDO",
  "NO TE QUEDES QUIETO",
  "ESTE RECUERDO ESTÁ CORRUPTO",
  "CORRE HACIA LA LUZ",
  "¿POR QUÉ VOLVISTE?"
];

function triggerFlash(color = '#ffffff') {
  const flash = document.getElementById('flash');
  flash.style.background = color;
  flash.style.opacity = '0.9';
  setTimeout(() => { flash.style.opacity = '0'; }, 150);
}

function showLiminalMessage(text) {
  const el = document.getElementById('liminal-text');
  el.innerText = text;
  el.style.opacity = '1';
  setTimeout(() => { el.style.opacity = '0'; }, 3500);
}

// Limpiar nivel anterior
function clearWorld() {
  worldObjects.forEach(obj => scene.remove(obj));
  worldObjects = [];
  flowerPeople = [];
  tallMonsters = [];
  if (portalMesh) scene.remove(portalMesh);
}

// Crear Persona con Cabeza de Flor y Un Ojo (Dreamcore)
function createFlowerPerson(x, z) {
  const group = new THREE.Group();

  const bodyGeo = new THREE.CylinderGeometry(0.35, 0.45, 1.8, 12);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.9;
  group.add(body);

  const headGroup = new THREE.Group();
  headGroup.position.y = 2.3;

  const centerGeo = new THREE.SphereGeometry(0.45, 16, 16);
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xfde047 });
  const center = new THREE.Mesh(centerGeo, centerMat);
  headGroup.add(center);

  const petalGeo = new THREE.SphereGeometry(0.28, 12, 12);
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xf472b6 });
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.position.set(Math.cos(angle) * 0.55, Math.sin(angle) * 0.55, 0);
    petal.scale.set(1, 1, 0.4);
    headGroup.add(petal);
  }

  const eyeWhite = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  eyeWhite.position.z = 0.32;
  headGroup.add(eyeWhite);

  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x000000 })
  );
  pupil.position.z = 0.52;
  headGroup.add(pupil);

  group.add(headGroup);
  group.position.set(x, 0, z);
  group.userData = { head: headGroup, offset: Math.random() * 10 };

  scene.add(group);
  worldObjects.push(group);
  flowerPeople.push(group);
}

// Crear Monstruo Alto y Flaco (Weirdcore)
function createTallMonster(x, z) {
  const group = new THREE.Group();
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x050505 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.8, 8), darkMat);
  torso.position.y = 3.2;
  group.add(torso);

  const legGeo = new THREE.CylinderGeometry(0.07, 0.05, 2.2, 8);
  const legL = new THREE.Mesh(legGeo, darkMat);
  legL.position.set(-0.15, 1.1, 0);
  const legR = new THREE.Mesh(legGeo, darkMat);
  legR.position.set(0.15, 1.1, 0);
  group.add(legL, legR);

  const armGeo = new THREE.CylinderGeometry(0.06, 0.04, 3.4, 8);
  const armL = new THREE.Mesh(armGeo, darkMat);
  armL.position.set(-0.28, 3.0, 0);
  armL.rotation.z = 0.08;
  const armR = new THREE.Mesh(armGeo, darkMat);
  armR.position.set(0.28, 3.0, 0);
  armR.rotation.z = -0.08;
  group.add(armL, armR);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), darkMat);
  head.scale.set(0.8, 1.4, 0.8);
  head.position.y = 5.3;
  group.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
  eyeL.position.set(-0.09, 5.35, 0.22);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
  eyeR.position.set(0.09, 5.35, 0.22);
  group.add(eyeL, eyeR);

  group.position.set(x, 0, z);
  scene.add(group);
  worldObjects.push(group);
  tallMonsters.push(group);
}

// Generar Nivel
function buildLevel() {
  clearWorld();
  camera.position.set(0, 2, 0);

  isWeirdcore = (dejaVuCount % 2 === 1);
  const titleEl = document.getElementById('dimension-title');
  document.getElementById('dejavu-counter').innerText = `Nivel de Déjà Vu: ${dejaVuCount}`;

  if (!isWeirdcore) {
    titleEl.innerText = "DIMENSIÓN: DREAMCORE 🌸";
    titleEl.style.color = "#f9a8d4";
    scene.background = new THREE.Color(0xc4b5fd);
    scene.fog = new THREE.FogExp2(0xc4b5fd, 0.025);

    const grid = new THREE.GridHelper(120, 60, 0xf472b6, 0xffffff);
    scene.add(grid);
    worldObjects.push(grid);

    for (let i = 0; i < 20; i++) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, Math.random() * 8 + 3, 1.5),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xfde047 : 0x67e8f9 })
      );
      pillar.position.set((Math.random() - 0.5) * 70, 3, (Math.random() - 0.5) * 70);
      scene.add(pillar);
      worldObjects.push(pillar);
    }

    for (let i = 0; i < 7 + dejaVuCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 10 + Math.random() * 28;
      createFlowerPerson(Math.cos(angle) * dist, Math.sin(angle) * dist);
    }

    showLiminalMessage(dreamMessages[dejaVuCount % dreamMessages.length]);
  } else {
    titleEl.innerText = "DIMENSIÓN: WEIRDCORE 👁️";
    titleEl.style.color = "#f43f5e";
    scene.background = new THREE.Color(0x140308);
    scene.fog = new THREE.FogExp2(0x140308, 0.045);

    const grid = new THREE.GridHelper(120, 60, 0xe11d48, 0x270812);
    scene.add(grid);
    worldObjects.push(grid);

    for (let i = 0; i < 12; i++) {
      const skyEye = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xe11d48 })
      );
      pupil.position.z = 1.0;
      skyEye.add(pupil);
      skyEye.position.set((Math.random() - 0.5) * 60, 8 + Math.random() * 8, (Math.random() - 0.5) * 60);
      skyEye.lookAt(0, 2, 0);
      scene.add(skyEye);
      worldObjects.push(skyEye);
    }

    for (let i = 0; i < 4 + Math.floor(dejaVuCount / 2); i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 16 + Math.random() * 25;
      createTallMonster(Math.cos(angle) * dist, Math.sin(angle) * dist);
    }

    showLiminalMessage(weirdMessages[dejaVuCount % weirdMessages.length]);
  }

  // Portal de Déjà Vu
  const pAngle = Math.random() * Math.PI * 2;
  const pDist = 25 + Math.random() * 12;
  portalMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.6, 0.25, 16, 40),
    new THREE.MeshBasicMaterial({ color: isWeirdcore ? 0x38bdf8 : 0xf43f5e })
  );
  portalMesh.position.set(Math.cos(pAngle) * pDist, 2.2, Math.sin(pAngle) * pDist);
  scene.add(portalMesh);
}

buildLevel();

// Bucle principal
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const time = clock.getElapsedTime();

  if (controls.isLocked) {
    const speed = 9 * delta;
    if (keys.w) controls.moveForward(speed);
    if (keys.s) controls.moveForward(-speed);
    if (keys.a) controls.moveRight(-speed);
    if (keys.d) controls.moveRight(speed);
  }

  flowerPeople.forEach(fp => {
    fp.userData.head.lookAt(camera.position);
    fp.position.y = Math.sin(time * 2 + fp.userData.offset) * 0.15;
  });

  tallMonsters.forEach(monster => {
    monster.lookAt(camera.position.x, 0, camera.position.z);
    const dir = new THREE.Vector3().subVectors(camera.position, monster.position);
    dir.y = 0;
    const dist = dir.length();

    if (dist > 1.6) {
      dir.normalize();
      const monsterSpeed = (2.4 + dejaVuCount * 0.25) * delta;
      monster.position.addScaledVector(dir, monsterSpeed);
    } else {
      triggerFlash('#e11d48');
      dejaVuCount++;
      buildLevel();
    }
  });

  if (portalMesh) {
    portalMesh.rotation.z += 2 * delta;
    portalMesh.lookAt(camera.position);
    if (camera.position.distanceTo(portalMesh.position) < 2.3) {
      triggerFlash('#ffffff');
      dejaVuCount++;
      buildLevel();
    }
  }

  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
