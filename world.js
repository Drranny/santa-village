// =========================================================
// 1. Three.js 3D 씬, 확장된 맵(44x44), 자유 시점 터치/커서 패닝
// =========================================================
const container = document.getElementById("canvas-container");
const scene = new THREE.Scene();
const fog = new THREE.FogExp2(0x090f24, 0.013);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(14, 12, 20);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.target.set(0, 3.2, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = true;
controls.screenSpacePanning = false;
controls.panSpeed = 0.9;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 3.5;
controls.maxDistance = 55;
// 모바일 한 손가락 회전 + 두 손가락 줌 & 시점 이동(Pan) 지원
controls.touches = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN
};
controls.update();

// 조명
const ambientLight = new THREE.AmbientLight(0xcbd5e1, 0.58);
scene.add(ambientLight);

const sunMoonLight = new THREE.DirectionalLight(0xfffbeb, 1.0);
sunMoonLight.position.set(16, 26, 18);
sunMoonLight.castShadow = true;
sunMoonLight.shadow.mapSize.width = 2048;
sunMoonLight.shadow.mapSize.height = 2048;
sunMoonLight.shadow.camera.near = 2;
sunMoonLight.shadow.camera.far = 75;
const shadowExtent = 24;
sunMoonLight.shadow.camera.left = -shadowExtent;
sunMoonLight.shadow.camera.right = shadowExtent;
sunMoonLight.shadow.camera.top = shadowExtent;
sunMoonLight.shadow.camera.bottom = -shadowExtent;
scene.add(sunMoonLight);

const starLight = new THREE.PointLight(0xfde047, 2.2, 20);
starLight.position.set(0, 7.6, 0);
scene.add(starLight);

// 44 x 44 눈밭 바닥
const MAP_SIZE = 44;
const MAP_HALF = 21;
const groundMesh = new THREE.Mesh(
  new THREE.BoxGeometry(MAP_SIZE, 0.8, MAP_SIZE),
  new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 })
);
groundMesh.position.y = -0.4;
groundMesh.receiveShadow = true;
scene.add(groundMesh);

const gridHelper = new THREE.GridHelper(MAP_SIZE, MAP_SIZE, 0x94a3b8, 0xdbeafe);
gridHelper.position.y = 0.005;
scene.add(gridHelper);

// =========================================================
// 2. 중앙 리얼 3D 크리스마스 트리
// =========================================================
const trunkMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.45, 0.65, 1.6, 24),
  new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
);
trunkMesh.position.y = 0.8;
trunkMesh.castShadow = true;
scene.add(trunkMesh);

const treeMaterial = new THREE.MeshStandardMaterial({
  color: 0x14532d,
  roughness: 0.72,
  flatShading: true
});

const treeLayers = [];
const coneSpecs = [
  { radius: 2.85, height: 2.5, y: 2.15 },
  { radius: 2.38, height: 2.3, y: 3.25 },
  { radius: 1.90, height: 2.1, y: 4.30 },
  { radius: 1.42, height: 1.85, y: 5.25 },
  { radius: 0.92, height: 1.55, y: 6.10 }
];
coneSpecs.forEach(spec => {
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(spec.radius, spec.height, 32),
    treeMaterial
  );
  cone.position.y = spec.y;
  cone.castShadow = true;
  cone.receiveShadow = true;
  scene.add(cone);
  treeLayers.push(cone);
});

const garlandPoints = [];
const garlandBulbs = [];
for (let i = 0; i <= 150; i++) {
  const t = i / 150;
  const y = 1.25 + t * 5.3;
  const r = 2.78 * (1.0 - t * 0.86);
  const angle = t * Math.PI * 10;
  const pt = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
  garlandPoints.push(pt);

  if (i % 4 === 0) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.2
      })
    );
    bulb.position.copy(pt);
    scene.add(bulb);
    garlandBulbs.push(bulb);
  }
}
const garlandWire = new THREE.Mesh(
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPoints), 130, 0.022, 6, false),
  new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.7, roughness: 0.3 })
);
scene.add(garlandWire);

function createStarGeometry(outerR, innerR, depth) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2
  });
  geo.center();
  return geo;
}

const topStar = new THREE.Mesh(
  createStarGeometry(0.58, 0.25, 0.14),
  new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xeab308,
    emissiveIntensity: 0.95,
    metalness: 0.85,
    roughness: 0.15
  })
);
topStar.position.y = 7.25;
scene.add(topStar);
const miniStarGeo = createStarGeometry(0.18, 0.08, 0.06);

const snowCount = 950;
const snowGeo = new THREE.BufferGeometry();
const snowPositions = new Float32Array(snowCount * 3);
for (let i = 0; i < snowCount * 3; i += 3) {
  snowPositions[i] = (Math.random() - 0.5) * MAP_SIZE;
  snowPositions[i + 1] = Math.random() * 22;
  snowPositions[i + 2] = (Math.random() - 0.5) * MAP_SIZE;
}
snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
const snowParticles = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({ color: 0xffffff, size: 0.15, transparent: true, opacity: 0.88 })
);
scene.add(snowParticles);

// =========================================================
// 3. 월드 그룹 & 트리에 매달리는 3D 메시지 태그 팩토리
// =========================================================
const ornamentGroup = new THREE.Group();
const messageTagGroup = new THREE.Group();
const villageGroup = new THREE.Group();
const npcGroup = new THREE.Group();
const photoGroup = new THREE.Group();
scene.add(ornamentGroup, messageTagGroup, villageGroup, npcGroup, photoGroup);

const blockMeshMap = new Map();
const villageColliders = [];
const tagHitboxes = [];
const npcEntities = [];
let uploadedPhotoData = null;

const NPC_LABELS = {
  snowman: "눈사람",
  santa: "산타클로스",
  rudolph: "루돌프",
  villager: "마을 주민"
};

// 캐릭터별 실제 체격 규격 (눈사람은 키 2.25 & 폭이 넓어 2칸 문에 걸림)
const NPC_BODY_SPECS = {
  snowman: { radius: 0.52, height: 2.25, eyeHeight: 1.72 },
  santa: { radius: 0.34, height: 1.92, eyeHeight: 1.52 },
  rudolph: { radius: 0.32, height: 1.72, eyeHeight: 1.28 },
  villager: { radius: 0.28, height: 1.85, eyeHeight: 1.52 }
};

window.worldState = {
  ornaments: [],
  tags: [], // { id, x, y, z, sender, text }
  nextTagId: 1,
  blocks: new Map(),
  npcs: [],
  nextNpcId: 1
};

function createMessageTagTexture(sender, text) {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 200;
  const ctx = canvas.getContext("2d");

  // 크림색 엽서 카드 배경
  ctx.fillStyle = "#fffbeb";
  ctx.fillRect(0, 0, 320, 200);

  // 빨간/금색 테두리
  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 304, 184);

  // 상단 리본 뱃지
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(24, 20, 272, 28);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MERRY CHRISTMAS WISH", 160, 39);

  // 본문 요약 텍스트
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 18px sans-serif";
  const preview = text.length > 26 ? text.slice(0, 26) + "..." : text;
  ctx.fillText(preview, 160, 102);

  // 보낸 사람
  ctx.fillStyle = "#991b1b";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(`From. ${sender || "산타 빌더"}`, 160, 156);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function buildTreeMessageTagMesh(tagData) {
  const root = new THREE.Group();
  root.position.set(tagData.x, tagData.y, tagData.z);

  // 트리 중심에서 바깥쪽을 바라보도록 회전
  const outAngle = Math.atan2(tagData.x, tagData.z);
  root.rotation.y = outAngle;

  // 황금 매듭 고리
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.018, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 })
  );
  ring.position.set(0, 0.16, 0.06);
  root.add(ring);

  // 카드 앞뒷면 텍스처
  const cardTex = createMessageTagTexture(tagData.sender, tagData.text);
  const cardMat = new THREE.MeshStandardMaterial({
    map: cardTex,
    roughness: 0.4,
    metalness: 0.1
  });
  const cardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.03), cardMat);
  cardMesh.position.set(0, -0.05, 0.12);
  cardMesh.castShadow = true;
  root.add(cardMesh);

  // 클릭 열람 및 삭제용 히트박스
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.48, 0.22),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.set(0, -0.05, 0.12);
  hitMesh.userData = { isMessageTag: true, tagData };
  root.add(hitMesh);

  return { root, hitMesh };
}

function buildVillageBlockObject(type) {
  const group = new THREE.Group();
  const addPart = (geo, matProps, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(matProps));
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  if (type === "window") {
    addPart(new THREE.BoxGeometry(1.0, 1.0, 0.86), { color: 0x78350f, roughness: 0.85 }, 0, 0.5, 0);
    addPart(
      new THREE.BoxGeometry(0.82, 0.82, 0.92),
      { color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 1.15, roughness: 0.2 },
      0, 0.5, 0
    );
    addPart(new THREE.BoxGeometry(0.08, 0.88, 0.96), { color: 0x451a03 }, 0, 0.5, 0);
    addPart(new THREE.BoxGeometry(0.88, 0.08, 0.96), { color: 0x451a03 }, 0, 0.5, 0);
  } else if (type === "giftbox") {
    addPart(new THREE.BoxGeometry(0.92, 0.84, 0.92), { color: 0xdc2626, roughness: 0.35 }, 0, 0.42, 0);
    addPart(new THREE.BoxGeometry(0.98, 0.16, 0.98), { color: 0xb91c1c, roughness: 0.35 }, 0, 0.80, 0);
    addPart(new THREE.BoxGeometry(0.18, 0.89, 1.00), { color: 0xfacc15, metalness: 0.5, roughness: 0.25 }, 0, 0.45, 0);
    addPart(new THREE.BoxGeometry(1.00, 0.89, 0.18), { color: 0xfacc15, metalness: 0.5, roughness: 0.25 }, 0, 0.45, 0);
    addPart(new THREE.TorusGeometry(0.14, 0.04, 8, 16), { color: 0xfacc15, metalness: 0.6 }, -0.12, 0.95, 0, 0, 0, 0.4);
    addPart(new THREE.TorusGeometry(0.14, 0.04, 8, 16), { color: 0xfacc15, metalness: 0.6 }, 0.12, 0.95, 0, 0, 0, -0.4);
  } else if (type === "fireplace") {
    addPart(new THREE.BoxGeometry(1.0, 1.0, 0.95), { color: 0x475569, roughness: 0.9 }, 0, 0.5, 0);
    addPart(new THREE.BoxGeometry(0.64, 0.58, 0.98), { color: 0x0f172a }, 0, 0.36, 0);
    addPart(
      new THREE.ConeGeometry(0.22, 0.42, 8),
      { color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.5 },
      0, 0.32, 0.1
    );
  } else if (type === "lamp") {
    addPart(new THREE.CylinderGeometry(0.16, 0.22, 0.2, 12), { color: 0x1e293b }, 0, 0.1, 0);
    addPart(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 10), { color: 0x1e293b }, 0, 0.42, 0);
    addPart(
      new THREE.BoxGeometry(0.32, 0.34, 0.32),
      { color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.4 },
      0, 0.78, 0
    );
    addPart(new THREE.ConeGeometry(0.28, 0.18, 4), { color: 0x0f172a }, 0, 1.02, 0, 0, Math.PI / 4, 0);
  } else if (type === "bench") {
    addPart(new THREE.BoxGeometry(0.92, 0.1, 0.45), { color: 0x92400e }, 0, 0.35, 0);
    addPart(new THREE.BoxGeometry(0.92, 0.35, 0.08), { color: 0x78350f }, 0, 0.55, -0.18);
    addPart(new THREE.BoxGeometry(0.1, 0.35, 0.4), { color: 0x1e293b }, -0.35, 0.17, 0);
    addPart(new THREE.BoxGeometry(0.1, 0.35, 0.4), { color: 0x1e293b }, 0.35, 0.17, 0);
  } else if (type === "fence") {
    addPart(new THREE.BoxGeometry(0.22, 1.0, 0.22), { color: 0x78350f }, 0, 0.5, 0);
    addPart(new THREE.BoxGeometry(1.0, 0.12, 0.1), { color: 0x92400e }, 0, 0.72, 0);
    addPart(new THREE.BoxGeometry(1.0, 0.12, 0.1), { color: 0x92400e }, 0, 0.36, 0);
  } else if (type === "stone") {
    addPart(new THREE.BoxGeometry(0.98, 0.14, 0.98), { color: 0x64748b, roughness: 0.85 }, 0, 0.07, 0);
  } else {
    const palette = {
      wood: { color: 0x78350f, roughness: 0.85 },
      brick: { color: 0x991b1b, roughness: 0.8 },
      snow: { color: 0xf8fafc, roughness: 0.6 },
      roof: { color: 0x1e3a8a, roughness: 0.7 }
    };
    addPart(new THREE.BoxGeometry(1.0, 1.0, 1.0), palette[type] || palette.wood, 0, 0.5, 0);
  }
  return group;
}

function buildOrganicCharacter(type, id) {
  const root = new THREE.Group();
  root.userData = { npcId: id };

  const headGroup = new THREE.Group();
  root.add(headGroup);

  const addBody = (geo, matProps, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(matProps));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };

  const addHead = (geo, matProps, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(matProps));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    headGroup.add(m);
    return m;
  };

  let leftArm = null, rightArm = null, leftLeg = null, rightLeg = null;
  const bodySpec = NPC_BODY_SPECS[type] || NPC_BODY_SPECS.villager;

  if (type === "snowman") {
    addBody(new THREE.SphereGeometry(0.52, 24, 24), { color: 0xffffff, roughness: 0.75 }, 0, 0.48, 0);
    addBody(new THREE.SphereGeometry(0.38, 24, 24), { color: 0xffffff, roughness: 0.75 }, 0, 1.15, 0);
    addBody(new THREE.SphereGeometry(0.04, 10, 10), { color: 0x0f172a }, 0, 1.25, 0.36);
    addBody(new THREE.SphereGeometry(0.04, 10, 10), { color: 0x0f172a }, 0, 1.05, 0.37);
    addBody(new THREE.TorusGeometry(0.27, 0.065, 12, 24), { color: 0xdc2626 }, 0, 1.44, 0, Math.PI / 2, 0, 0);
    leftArm = addBody(new THREE.CylinderGeometry(0.025, 0.035, 0.65, 8), { color: 0x5c2d16 }, -0.52, 1.25, 0, 0, 0, 0.9);
    rightArm = addBody(new THREE.CylinderGeometry(0.025, 0.035, 0.65, 8), { color: 0x5c2d16 }, 0.52, 1.25, 0, 0, 0, -0.9);

    addHead(new THREE.SphereGeometry(0.28, 24, 24), { color: 0xffffff, roughness: 0.75 }, 0, 1.68, 0);
    addHead(new THREE.SphereGeometry(0.035, 10, 10), { color: 0x0f172a }, -0.09, 1.73, 0.25);
    addHead(new THREE.SphereGeometry(0.035, 10, 10), { color: 0x0f172a }, 0.09, 1.73, 0.25);
    addHead(new THREE.ConeGeometry(0.055, 0.32, 14), { color: 0xf97316 }, 0, 1.66, 0.38, Math.PI / 2, 0, 0);
    addHead(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 20), { color: 0x1e293b }, 0, 1.92, 0);
    addHead(new THREE.CylinderGeometry(0.22, 0.24, 0.30, 20), { color: 0x1e293b }, 0, 2.08, 0);
  } else if (type === "santa") {
    leftLeg = addBody(new THREE.CylinderGeometry(0.10, 0.12, 0.42, 14), { color: 0x1e293b }, -0.15, 0.21, 0);
    rightLeg = addBody(new THREE.CylinderGeometry(0.10, 0.12, 0.42, 14), { color: 0x1e293b }, 0.15, 0.21, 0);
    addBody(new THREE.SphereGeometry(0.38, 24, 24), { color: 0xdc2626, roughness: 0.6 }, 0, 0.78, 0);
    addBody(new THREE.CylinderGeometry(0.37, 0.37, 0.10, 24), { color: 0x0f172a }, 0, 0.68, 0);
    addBody(new THREE.BoxGeometry(0.14, 0.14, 0.05), { color: 0xfacc15, metalness: 0.7 }, 0, 0.68, 0.36);
    leftArm = addBody(new THREE.CylinderGeometry(0.085, 0.085, 0.45, 12), { color: 0xdc2626 }, -0.42, 0.86, 0, 0, 0, 0.42);
    rightArm = addBody(new THREE.CylinderGeometry(0.085, 0.085, 0.45, 12), { color: 0xdc2626 }, 0.42, 0.86, 0, 0, 0, -0.42);

    addHead(new THREE.SphereGeometry(0.24, 22, 22), { color: 0xfed7aa }, 0, 1.34, 0);
    addHead(new THREE.SphereGeometry(0.20, 18, 18), { color: 0xffffff }, 0, 1.20, 0.14);
    addHead(new THREE.SphereGeometry(0.035, 10, 10), { color: 0xf87171 }, 0, 1.33, 0.23);
    addHead(new THREE.TorusGeometry(0.23, 0.05, 12, 24), { color: 0xffffff }, 0, 1.52, 0, Math.PI / 2, 0, 0);
    addHead(new THREE.ConeGeometry(0.23, 0.42, 20), { color: 0xdc2626 }, 0, 1.72, -0.03, -0.18, 0, 0);
    addHead(new THREE.SphereGeometry(0.07, 14, 14), { color: 0xffffff }, 0, 1.92, -0.11);
  } else if (type === "rudolph") {
    leftLeg = addBody(new THREE.CylinderGeometry(0.07, 0.06, 0.46, 12), { color: 0x78350f }, -0.16, 0.23, 0.24);
    rightLeg = addBody(new THREE.CylinderGeometry(0.07, 0.06, 0.46, 12), { color: 0x78350f }, 0.16, 0.23, 0.24);
    addBody(new THREE.CylinderGeometry(0.07, 0.06, 0.46, 12), { color: 0x78350f }, -0.16, 0.23, -0.24);
    addBody(new THREE.CylinderGeometry(0.07, 0.06, 0.46, 12), { color: 0x78350f }, 0.16, 0.23, -0.24);
    addBody(new THREE.SphereGeometry(0.32, 20, 20), { color: 0x92400e }, 0, 0.65, 0);
    addBody(new THREE.CylinderGeometry(0.14, 0.20, 0.38, 16), { color: 0x92400e }, 0, 0.92, 0.24, 0.35, 0, 0);
    addBody(new THREE.SphereGeometry(0.07, 10, 10), { color: 0xfef3c7 }, 0, 0.76, -0.32);

    addHead(new THREE.SphereGeometry(0.22, 20, 20), { color: 0xa16207 }, 0, 1.16, 0.34);
    addHead(
      new THREE.SphereGeometry(0.075, 14, 14),
      { color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.4 },
      0, 1.14, 0.54
    );
    addHead(new THREE.CylinderGeometry(0.022, 0.032, 0.38, 8), { color: 0xfde68a }, -0.11, 1.48, 0.30, 0, 0, 0.25);
    addHead(new THREE.CylinderGeometry(0.022, 0.032, 0.38, 8), { color: 0xfde68a }, 0.11, 1.48, 0.30, 0, 0, -0.25);
  } else {
    leftLeg = addBody(new THREE.CylinderGeometry(0.085, 0.095, 0.48, 14), { color: 0x1e3a8a }, -0.13, 0.24, 0);
    rightLeg = addBody(new THREE.CylinderGeometry(0.085, 0.095, 0.48, 14), { color: 0x1e3a8a }, 0.13, 0.24, 0);
    addBody(new THREE.CylinderGeometry(0.24, 0.30, 0.68, 20), { color: 0x059669 }, 0, 0.82, 0);
    addBody(new THREE.TorusGeometry(0.21, 0.05, 10, 20), { color: 0xf43f5e }, 0, 1.18, 0, Math.PI / 2, 0, 0);
    leftArm = addBody(new THREE.CylinderGeometry(0.065, 0.075, 0.48, 12), { color: 0x059669 }, -0.31, 0.90, 0, 0, 0, 0.22);
    rightArm = addBody(new THREE.CylinderGeometry(0.065, 0.075, 0.48, 12), { color: 0x059669 }, 0.31, 0.90, 0, 0, 0, -0.22);

    addHead(new THREE.SphereGeometry(0.22, 20, 20), { color: 0xfde68a }, 0, 1.42, 0);
    addHead(new THREE.SphereGeometry(0.23, 18, 18), { color: 0x38bdf8 }, 0, 1.50, 0);
    addHead(new THREE.SphereGeometry(0.06, 12, 12), { color: 0xffffff }, 0, 1.75, 0);
  }

  const hitBox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 2.3, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.y = 1.15;
  hitBox.userData = { isNpcHitbox: true, npcId: id };
  root.add(hitBox);

  return {
    root,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hitBox,
    radius: bodySpec.radius,
    bodyHeight: bodySpec.height,
    eyeHeight: bodySpec.eyeHeight
  };
}

// =========================================================
// 4. 체격별 실제 물리 충돌 판정 (눈사람은 2칸 문 출입 불가!)
// =========================================================
function getFloorHeightAt(x, z, currentY) {
  const gx = Math.round(x);
  const gz = Math.round(z);
  let surfaceY = 0;

  for (let gy = 0; gy <= 14; gy++) {
    const bType = window.worldState.blocks.get(`${gx},${gy},${gz}`);
    if (!bType) continue;
    const blockTop = bType === "stone" ? gy + 0.14 : gy + 1.0;
    if (blockTop <= currentY + 0.65 && blockTop > surfaceY) {
      surfaceY = blockTop;
    }
  }
  return surfaceY;
}

function canOccupyPosition(x, z, footY, charRadius = 0.30, charHeight = 1.85) {
  if (Math.abs(x) > MAP_HALF || Math.abs(z) > MAP_HALF) return false;
  if (Math.hypot(x, z) < 1.15 + charRadius) return false;

  const minGx = Math.round(x - charRadius);
  const maxGx = Math.round(x + charRadius);
  const minGz = Math.round(z - charRadius);
  const maxGz = Math.round(z + charRadius);

  for (let gx = minGx; gx <= maxGx; gx++) {
    for (let gz = minGz; gz <= maxGz; gz++) {
      // 실제 가로/세로 AABB 겹침 체크 (눈사람은 폭이 넓어 1칸 문틀 양옆 벽에 걸림)
      if (Math.abs(x - gx) >= 0.5 + charRadius || Math.abs(z - gz) >= 0.5 + charRadius) continue;

      for (let gy = 0; gy <= 14; gy++) {
        const bType = window.worldState.blocks.get(`${gx},${gy},${gz}`);
        if (!bType) continue;

        const blockBottom = gy;
        const blockTop = bType === "stone" ? gy + 0.14 : gy + 1.0;

        // 밟고 올라설 수 있는 낮은 돌길/계단은 통과 허용
        if (blockTop <= footY + 0.65) continue;

        // 캐릭터의 실제 정수리 높이(footY + charHeight)보다 지붕/문틀이 높을 때만 통과!
        // 눈사람(키 2.25)은 2칸 높이 문(y=2 지붕)에 머리가 부딪혀 출입 불가
        if (blockBottom >= footY + charHeight) continue;

        return false;
      }
    }
  }
  return true;
}

// =========================================================
// 5. 키보드 + 하단 가상 방향키(D-Pad) + 마우스 시선 회전
// =========================================================
const keyState = {};
window.addEventListener("keydown", e => {
  if (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
  keyState[e.code] = true;

  if (e.code === "KeyV") {
    const order = ["free", "tps", "fps"];
    const next = order[(order.indexOf(window.worldApp.cameraMode) + 1) % order.length];
    window.worldApp.setCameraMode(next);
  } else if (e.code === "Escape") {
    window.worldApp.setCameraMode("free");
  }
});
window.addEventListener("keyup", e => {
  keyState[e.code] = false;
});

// 하단 가상 방향키 터치/마우스 홀드 이벤트 연결
document.querySelectorAll(".ctrl-pad-btn").forEach(btn => {
  const code = btn.dataset.key;
  const press = e => {
    e.preventDefault();
    e.stopPropagation();
    keyState[code] = true;
    btn.classList.add("pressed");
  };
  const release = e => {
    e.preventDefault();
    e.stopPropagation();
    keyState[code] = false;
    btn.classList.remove("pressed");
  };
  btn.addEventListener("pointerdown", press);
  btn.addEventListener("pointerup", release);
  btn.addEventListener("pointerleave", release);
  btn.addEventListener("pointercancel", release);
});

// 1인칭/3인칭 시점일 때 화면 드래그로 고개 회전
let isDraggingLook = false;
let lastLookX = 0, lastLookY = 0;
renderer.domElement.addEventListener("pointerdown", e => {
  if (window.worldApp.cameraMode !== "free" && e.button === 0) {
    isDraggingLook = true;
    lastLookX = e.clientX;
    lastLookY = e.clientY;
  }
});
window.addEventListener("pointermove", e => {
  if (!isDraggingLook || window.worldApp.cameraMode === "free") return;
  const dx = e.clientX - lastLookX;
  const dy = e.clientY - lastLookY;
  lastLookX = e.clientX;
  lastLookY = e.clientY;

  const npc = npcEntities.find(n => n.id === window.worldApp.controlledNpcId);
  if (npc) {
    npc.yaw -= dx * 0.0065;
    npc.pitch = Math.max(-0.55, Math.min(0.65, npc.pitch - dy * 0.005));
  }
});
window.addEventListener("pointerup", () => {
  isDraggingLook = false;
});

// =========================================================
// 6. 월드 조작 API (`window.worldApp`)
// =========================================================
window.worldApp = {
  activeTab: "ornament",
  selectedOrnShape: "sphere",
  selectedOrnColor: "#ef4444",
  treeColor: "#14532d",
  selectedMessageAction: "hang", // "hang" | "erase_tag"
  selectedBlock: "wood",
  selectedNpc: "snowman",
  isNight: true,
  cameraMode: "free",
  controlledNpcId: null,

  syncNpcDropdown() {
    const select = document.getElementById("npc-select");
    const prev = this.controlledNpcId;
    select.innerHTML = `<option value="">소환된 캐릭터 선택...</option>`;
    npcEntities.forEach((npc, idx) => {
      const opt = document.createElement("option");
      opt.value = String(npc.id);
      opt.textContent = `${idx + 1}. ${NPC_LABELS[npc.type] || npc.type}`;
      select.appendChild(opt);
    });
    if (prev && npcEntities.some(n => n.id === prev)) {
      select.value = String(prev);
    } else if (npcEntities.length > 0) {
      this.controlledNpcId = npcEntities[0].id;
      select.value = String(this.controlledNpcId);
    } else {
      this.controlledNpcId = null;
    }
    this.updateCameraHud();
  },

  setCameraMode(mode, targetNpcId = null) {
    if (targetNpcId !== null) {
      this.controlledNpcId = Number(targetNpcId);
    }
    if (mode !== "free" && !this.controlledNpcId && npcEntities.length > 0) {
      this.controlledNpcId = npcEntities[0].id;
    }
    if (mode !== "free" && !this.controlledNpcId) {
      document.getElementById("status").textContent = "먼저 캐릭터를 1명 이상 소환해주세요!";
      return;
    }

    this.cameraMode = mode;
    controls.enabled = mode === "free";

    document.querySelectorAll(".cam-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.cam === mode);
    });

    npcEntities.forEach(n => {
      n.headGroup.visible = !(mode === "fps" && n.id === this.controlledNpcId);
    });

    this.syncNpcDropdown();
  },

  updateCameraHud() {
    const hud = document.getElementById("walk-hud");
    const touchPad = document.getElementById("touch-controls");

    if (this.cameraMode === "free") {
      hud.style.display = "none";
      touchPad.style.display = "none";
      return;
    }
    const npc = npcEntities.find(n => n.id === this.controlledNpcId);
    if (!npc) {
      hud.style.display = "none";
      touchPad.style.display = "none";
      return;
    }
    const modeName = this.cameraMode === "fps" ? "1인칭" : "3인칭";
    document.getElementById("hud-char-name").textContent = `${NPC_LABELS[npc.type]} (${modeName})`;
    hud.style.display = "flex";
    touchPad.style.display = "flex";
  },

  toggleTheme() {
    this.isNight = !this.isNight;
    document.body.className = this.isNight ? "night-mode" : "day-mode";
    const btn = document.getElementById("btn-theme-toggle");

    if (this.isNight) {
      btn.textContent = "밤 모드";
      fog.color.setHex(0x090f24);
      ambientLight.color.setHex(0xcbd5e1);
      ambientLight.intensity = 0.58;
      sunMoonLight.color.setHex(0xfffbeb);
      sunMoonLight.intensity = 1.0;
      starLight.intensity = 2.2;
      groundMesh.material.color.setHex(0xf1f5f9);
    } else {
      btn.textContent = "낮 모드";
      fog.color.setHex(0xbae6fd);
      ambientLight.color.setHex(0xffffff);
      ambientLight.intensity = 0.95;
      sunMoonLight.color.setHex(0xffffff);
      sunMoonLight.intensity = 1.35;
      starLight.intensity = 0.6;
      groundMesh.material.color.setHex(0xffffff);
    }
  },

  addOrnament(x, y, z, color, shape = "sphere") {
    x = Math.round(x * 1000) / 1000;
    y = Math.round(y * 1000) / 1000;
    z = Math.round(z * 1000) / 1000;
    window.worldState.ornaments.push({ x, y, z, c: color, s: shape });

    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.35,
      metalness: 0.6,
      roughness: 0.2
    });
    let mesh;
    if (shape === "star") mesh = new THREE.Mesh(miniStarGeo, mat);
    else if (shape === "gift") mesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), mat);
    else if (shape === "bell") mesh = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.30, 14), mat);
    else if (shape === "candy") mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 12), mat);
    else if (shape === "cube") mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), mat);
    else mesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), mat);

    mesh.position.set(x, y, z);
    ornamentGroup.add(mesh);
  },

  clearOrnaments() {
    window.worldState.ornaments.length = 0;
    while (ornamentGroup.children.length > 0) ornamentGroup.remove(ornamentGroup.children[0]);
  },

  autoFillOrnaments() {
    this.clearOrnaments();
    const palette = ["#ef4444", "#facc15", "#38bdf8", "#f472b6", "#ffffff"];
    const shapes = ["sphere", "star", "gift", "bell", "candy"];
    const count = 44;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const y = 1.3 + t * 5.2;
      const radius = 2.75 * (1.0 - t * 0.85);
      const angle = i * 2.39996;
      this.addOrnament(
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius,
        palette[i % palette.length],
        shapes[i % shapes.length]
      );
    }
  },

  // 트리에 3D 메시지 태그 매달기
  addTreeMessageTag(x, y, z, sender, text) {
    const cleanText = String(text).trim().slice(0, 160);
    if (!cleanText) {
      document.getElementById("status").textContent = "메시지 내용을 먼저 입력해주세요!";
      return;
    }
    const cleanSender = String(sender).trim().slice(0, 16) || "산타 빌더";
    const id = window.worldState.nextTagId++;
    const tagData = {
      id,
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      z: Math.round(z * 100) / 100,
      sender: cleanSender,
      text: cleanText
    };
    window.worldState.tags.push(tagData);

    const { root, hitMesh } = buildTreeMessageTagMesh(tagData);
    root.userData = { tagId: id };
    messageTagGroup.add(root);
    tagHitboxes.push(hitMesh);
    document.getElementById("status").textContent = "메시지 태그가 트리에 매달렸습니다! 클릭해서 읽을 수 있어요.";
  },

  removeTreeMessageTag(tagId) {
    window.worldState.tags = window.worldState.tags.filter(t => t.id !== tagId);
    const targetRoot = messageTagGroup.children.find(c => c.userData.tagId === tagId);
    if (targetRoot) messageTagGroup.remove(targetRoot);
    const hbIdx = tagHitboxes.findIndex(h => h.userData.tagData.id === tagId);
    if (hbIdx > -1) tagHitboxes.splice(hbIdx, 1);
  },

  clearTreeMessageTags() {
    window.worldState.tags.length = 0;
    while (messageTagGroup.children.length > 0) messageTagGroup.remove(messageTagGroup.children[0]);
    tagHitboxes.length = 0;
  },

  openTagReader(tagData) {
    document.getElementById("reader-body").textContent = tagData.text;
    document.getElementById("reader-sender").textContent = `From. ${tagData.sender}`;
    document.getElementById("tag-reader-modal").style.display = "flex";
  },

  setTreeColor(hex) {
    this.treeColor = hex;
    treeMaterial.color.set(hex);
  },

  placeBlock(gx, gy, gz, type) {
    gx = Math.round(gx);
    gy = Math.round(gy);
    gz = Math.round(gz);
    if (Math.abs(gx) > MAP_HALF || Math.abs(gz) > MAP_HALF || gy < 0 || gy > 16) return;
    if (Math.abs(gx) <= 2 && Math.abs(gz) <= 2 && gy <= 6) return;

    const key = `${gx},${gy},${gz}`;
    if (blockMeshMap.has(key)) return;

    window.worldState.blocks.set(key, type);
    const blockObj = buildVillageBlockObject(type);
    blockObj.position.set(gx, gy, gz);

    const collider = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.0, 1.0),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    collider.position.set(gx, gy + 0.5, gz);
    collider.userData = { gx, gy, gz, isVillageBlock: true };

    villageGroup.add(blockObj);
    scene.add(collider);
    villageColliders.push(collider);
    blockMeshMap.set(key, { blockObj, collider });
  },

  removeBlock(gx, gy, gz) {
    const key = `${gx},${gy},${gz}`;
    const entry = blockMeshMap.get(key);
    if (entry) {
      window.worldState.blocks.delete(key);
      villageGroup.remove(entry.blockObj);
      scene.remove(entry.collider);
      const idx = villageColliders.indexOf(entry.collider);
      if (idx > -1) villageColliders.splice(idx, 1);
      blockMeshMap.delete(key);
    }
  },

  clearBlocks() {
    window.worldState.blocks.clear();
    blockMeshMap.forEach(entry => {
      villageGroup.remove(entry.blockObj);
      scene.remove(entry.collider);
    });
    villageColliders.length = 0;
    blockMeshMap.clear();
  },

  buildSampleVillage() {
    this.clearBlocks();
    // 1칸 폭, 2칸 높이의 아담한 출입문을 가진 산타 오두막
    // -> 아담한 산타/마을 주민은 통과 가능, 덩치 큰 눈사람은 문에 걸려서 출입 불가!
    for (let x = 7; x <= 13; x++) {
      for (let z = -7; z <= -1; z++) {
        for (let y = 0; y <= 2; y++) {
          const isEdge = x === 7 || x === 13 || z === -7 || z === -1;
          if (!isEdge) continue;
          if (x === 10 && z === -1 && (y === 0 || y === 1)) continue; // 1칸 문 개방

          let btype = "wood";
          if (y === 1 && (x === 8 || x === 12) && z === -1) btype = "window";
          else if (x === 10 && z === -7 && y === 0) btype = "fireplace";
          this.placeBlock(x, y, z, btype);
        }
      }
    }
    for (let x = 8; x <= 12; x++) {
      for (let z = -6; z <= -2; z++) {
        this.placeBlock(x, 0, z, "stone");
      }
    }
    this.placeBlock(8, 0, -5, "bench");

    for (let x = 6; x <= 14; x++) {
      for (let z = -8; z <= 0; z++) this.placeBlock(x, 3, z, "roof");
    }
    for (let x = 7; x <= 13; x++) {
      for (let z = -7; z <= -1; z++) this.placeBlock(x, 4, z, "snow");
    }

    for (let z = -1; z <= 6; z++) this.placeBlock(10, 0, z, "stone");
    for (let x = 3; x <= 10; x++) this.placeBlock(x, 0, 6, "stone");
    this.placeBlock(8, 0, 1, "lamp");
    this.placeBlock(12, 0, 1, "bench");

    this.placeBlock(-6, 0, 4, "giftbox");
    this.placeBlock(-7, 0, 4, "giftbox");
    this.placeBlock(-6, 0, 5, "giftbox");
    this.placeBlock(-6, 1, 4, "giftbox");
    this.placeBlock(-8, 0, 3, "lamp");
  },

  spawnNpc(x, z, type) {
    if (window.worldState.npcs.length >= 40) return;
    const id = window.worldState.nextNpcId++;
    x = Math.round(x * 100) / 100;
    z = Math.round(z * 100) / 100;
    window.worldState.npcs.push({ id, x, z, t: type });

    const charParts = buildOrganicCharacter(type, id);
    charParts.root.position.set(x, 0, z);
    npcGroup.add(charParts.root);
    npcEntities.push({
      id,
      ...charParts,
      type,
      yaw: Math.random() * Math.PI * 2,
      pitch: 0,
      footY: 0,
      speed: 0.015 + Math.random() * 0.01,
      timer: Math.random() * 100
    });
    this.syncNpcDropdown();
  },

  removeSingleNpc(id) {
    window.worldState.npcs = window.worldState.npcs.filter(n => n.id !== id);
    const idx = npcEntities.findIndex(n => n.id === id);
    if (idx > -1) {
      npcGroup.remove(npcEntities[idx].root);
      npcEntities.splice(idx, 1);
    }
    if (this.controlledNpcId === id) {
      this.setCameraMode("free");
    }
    this.syncNpcDropdown();
  },

  clearNpcs() {
    window.worldState.npcs.length = 0;
    while (npcGroup.children.length > 0) npcGroup.remove(npcGroup.children[0]);
    npcEntities.length = 0;
    this.setCameraMode("free");
    this.syncNpcDropdown();
  },

  placePhotoFrame(x, z) {
    if (!uploadedPhotoData) {
      document.getElementById("photo-preview-status").textContent = "먼저 위 박스에서 사진 파일을 선택해 주세요!";
      return;
    }
    const { texture, aspect } = uploadedPhotoData;
    const frameH = 1.8;
    const frameW = Math.min(Math.max(frameH * aspect, 1.2), 3.0);

    const frameGroup = new THREE.Group();
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(frameW + 0.24, frameH + 0.24, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    border.position.y = frameH / 2 + 0.35;
    border.castShadow = true;
    frameGroup.add(border);

    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.18, 0.45, 12),
      new THREE.MeshStandardMaterial({ color: 0x451a03 })
    );
    stand.position.y = 0.22;
    frameGroup.add(stand);

    const photoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(frameW, frameH),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
    );
    photoPlane.position.set(0, frameH / 2 + 0.35, 0.09);
    frameGroup.add(photoPlane);

    frameGroup.position.set(x, 0, z);
    frameGroup.lookAt(camera.position.x, 0, camera.position.z);
    photoGroup.add(frameGroup);
    document.getElementById("status").textContent = "3D 사진 액자가 마을에 설치되었습니다!";
  }
};

// =========================================================
// 7. 초기 월드 & 인터랙티브 모바일 패널/회전 대응 이벤트
// =========================================================
window.worldApp.autoFillOrnaments();
window.worldApp.buildSampleVillage();
window.worldApp.spawnNpc(-5.5, 6.0, "snowman");
window.worldApp.spawnNpc(10.0, 4.5, "santa");
window.worldApp.spawnNpc(6.8, 5.2, "rudolph");
window.worldApp.spawnNpc(-4.0, -5.5, "villager");
window.worldApp.addTreeMessageTag(0, 3.3, 2.15, "산타클로스", "메리 크리스마스! 트리에 걸린 메시지 카드를 터치해 읽어보세요.");

document.getElementById("status").textContent = "산타 마을 준비 완료!";

const uiPanel = document.getElementById("ui-panel");
const panelToggleBtn = document.getElementById("btn-toggle-panel");
const toggleLabel = document.getElementById("toggle-label");
const activeToolBadge = document.getElementById("active-tool-badge");
const sheetDragHandle = document.getElementById("sheet-drag-handle");

function setPanelCollapsed(collapsed) {
  uiPanel.classList.toggle("collapsed", collapsed);
  panelToggleBtn.classList.toggle("is-collapsed", collapsed);
  panelToggleBtn.setAttribute("aria-expanded", String(!collapsed));
  toggleLabel.textContent = collapsed ? "메뉴 열기" : "메뉴 접기";
}

panelToggleBtn.onclick = () => {
  setPanelCollapsed(!uiPanel.classList.contains("collapsed"));
};

// 모바일 세로 모드 바텀 시트 스와이프(드래그) & 탭 인터랙션
let sheetStartY = 0;
let sheetStartTime = 0;
sheetDragHandle.addEventListener("pointerdown", e => {
  e.stopPropagation();
  sheetStartY = e.clientY;
  sheetStartTime = Date.now();
});
sheetDragHandle.addEventListener("pointerup", e => {
  e.stopPropagation();
  const dy = e.clientY - sheetStartY;
  const elapsed = Date.now() - sheetStartTime;
  if (Math.abs(dy) < 10 && elapsed < 300) {
    // 가볍게 탭하면 토글
    setPanelCollapsed(!uiPanel.classList.contains("collapsed"));
  } else if (dy > 28) {
    // 아래로 스와이프하면 접기
    setPanelCollapsed(true);
  } else if (dy < -28) {
    // 위로 스와이프하면 펼치기
    setPanelCollapsed(false);
  }
});

// 현재 선택된 도구 상태 뱃지 실시간 업데이트
const TAB_NAMES = {
  ornament: "장식",
  message: "메시지",
  village: "마을",
  npc: "캐릭터",
  photo: "액자"
};
const ITEM_NAMES = {
  sphere: "방울 구슬", star: "별 장식", gift: "작은 선물", bell: "황금 종", candy: "캔디 케인", cube: "반짝 큐브",
  wood: "통나무", brick: "붉은 벽돌", snow: "눈 블록", roof: "지붕", window: "창문",
  fireplace: "벽난로", lamp: "가로등", giftbox: "대형 선물", stone: "돌길", fence: "울타리", bench: "벤치", erase: "철거",
  snowman: "눈사람", santa: "산타", rudolph: "루돌프", villager: "주민", possess: "시점 빙의", erase_one: "개별 지우기",
  hang: "트리에 달기", erase_tag: "태그 떼기"
};

function updateActiveBadge() {
  const tab = window.worldApp.activeTab;
  const tabLabel = TAB_NAMES[tab] || tab;
  let subLabel = "";
  if (tab === "ornament") subLabel = ITEM_NAMES[window.worldApp.selectedOrnShape];
  else if (tab === "message") subLabel = ITEM_NAMES[window.worldApp.selectedMessageAction];
  else if (tab === "village") subLabel = ITEM_NAMES[window.worldApp.selectedBlock];
  else if (tab === "npc") subLabel = ITEM_NAMES[window.worldApp.selectedNpc];
  else if (tab === "photo") subLabel = "사진 배치";

  activeToolBadge.textContent = subLabel ? `${tabLabel} · ${subLabel}` : tabLabel;
}

document.getElementById("btn-exit-walk").onclick = () => window.worldApp.setCameraMode("free");
document.getElementById("btn-close-reader").onclick = () => {
  document.getElementById("tag-reader-modal").style.display = "none";
};

document.querySelectorAll(".cam-btn").forEach(btn => {
  btn.onclick = () => {
    window.worldApp.setCameraMode(btn.dataset.cam);
    // 1인칭/3인칭 산책 시작 시 모바일에서는 시야 확보를 위해 메뉴 자동 접기
    if (btn.dataset.cam !== "free" && window.innerWidth <= 900) {
      setPanelCollapsed(true);
    }
  };
});

document.getElementById("npc-select").onchange = e => {
  const val = e.target.value;
  if (!val) {
    window.worldApp.setCameraMode("free");
    return;
  }
  const nextMode = window.worldApp.cameraMode === "free" ? "tps" : window.worldApp.cameraMode;
  window.worldApp.setCameraMode(nextMode, Number(val));
  if (window.innerWidth <= 900) {
    setPanelCollapsed(true);
  }
};

document.getElementById("btn-theme-toggle").onclick = () => window.worldApp.toggleTheme();

const modeHints = {
  ornament: "<b>[장식 모드]</b> 트리를 터치해 오너먼트를 달거나, 걸린 메시지 카드를 터치해 읽어보세요.",
  message: "<b>[메시지 모드]</b> 메시지를 적은 뒤 <b>중앙 트리를 터치</b>하면 그 자리에 카드가 매달립니다.",
  village: "<b>[마을 모드]</b> 바닥이나 블록 위를 터치해 건물·창문·벽난로·돌길을 쌓으세요.",
  npc: "<b>[캐릭터 모드]</b> 눈밭을 터치해 소환하거나, <b>시점 빙의</b>로 캐릭터를 선택해 걸어보세요.",
  photo: "<b>[액자 모드]</b> 사진을 고른 뒤 눈밭 원하는 곳을 터치하면 3D 액자가 세워집니다."
};

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
    btn.classList.add("active");
    const tab = btn.dataset.tab;
    document.getElementById(`tab-${tab}`).classList.add("active");
    window.worldApp.activeTab = tab;
    document.getElementById("mode-hint").innerHTML = modeHints[tab];
    updateActiveBadge();
  };
});

function bindSelector(id, cb) {
  const box = document.getElementById(id);
  box.querySelectorAll(".item-btn").forEach(btn => {
    btn.onclick = () => {
      box.querySelectorAll(".item-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      cb(btn.dataset.val);
      updateActiveBadge();
    };
  });
}
bindSelector("ornament-shapes", val => (window.worldApp.selectedOrnShape = val));
bindSelector("block-types", val => (window.worldApp.selectedBlock = val));
bindSelector("npc-types", val => (window.worldApp.selectedNpc = val));

const hangBtn = document.getElementById("btn-msg-hang-mode");
const eraseTagBtn = document.getElementById("btn-msg-erase-mode");
hangBtn.onclick = () => {
  window.worldApp.selectedMessageAction = "hang";
  hangBtn.classList.add("active");
  eraseTagBtn.classList.remove("active");
  updateActiveBadge();
};
eraseTagBtn.onclick = () => {
  window.worldApp.selectedMessageAction = "erase_tag";
  eraseTagBtn.classList.add("active");
  hangBtn.classList.remove("active");
  updateActiveBadge();
};

document.getElementById("btn-clear-npcs").onclick = () => {
  window.worldApp.clearNpcs();
  document.getElementById("status").textContent = "모든 캐릭터를 비웠습니다.";
};

const ornColors = ["#ef4444", "#facc15", "#38bdf8", "#f472b6", "#a855f7", "#ffffff", "#22c55e"];
const treeColors = ["#14532d", "#065f46", "#1e3a8a", "#581c87", "#e2e8f0"];

ornColors.forEach((hex, i) => {
  const b = document.createElement("button");
  b.className = "color-btn" + (i === 0 ? " active" : "");
  b.style.background = hex;
  b.onclick = () => {
    document.querySelectorAll("#ornament-colors .color-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    window.worldApp.selectedOrnColor = hex;
  };
  document.getElementById("ornament-colors").appendChild(b);
});

treeColors.forEach((hex, i) => {
  const b = document.createElement("button");
  b.className = "color-btn" + (i === 0 ? " active" : "");
  b.style.background = hex;
  b.onclick = () => {
    document.querySelectorAll("#tree-colors .color-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    window.worldApp.setTreeColor(hex);
  };
  document.getElementById("tree-colors").appendChild(b);
});

document.getElementById("photo-input").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      const texture = new THREE.Texture(img);
      texture.needsUpdate = true;
      uploadedPhotoData = { texture, aspect: img.width / Math.max(img.height, 1) };
      document.getElementById("photo-thumb").src = ev.target.result;
      document.getElementById("photo-file-name").textContent = file.name;
      document.getElementById("photo-preview-box").style.display = "flex";
      document.getElementById("photo-preview-status").textContent =
        "사진 준비 완료! 눈밭 원하는 곳을 터치하면 액자가 세워집니다.";
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

document.getElementById("btn-preset-village").onclick = () => {
  window.worldApp.buildSampleVillage();
  document.getElementById("status").textContent = "산타 오두막과 돌길이 건설되었습니다!";
};

document.getElementById("btn-auto-orn").onclick = () => {
  window.worldApp.autoFillOrnaments();
  document.getElementById("status").textContent = "트리에 오너먼트를 가득 채웠습니다!";
};

// 화면 회전 및 리사이즈 대응
function handleViewportResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener("resize", handleViewportResize);
window.addEventListener("orientationchange", () => {
  setTimeout(handleViewportResize, 120);
});

// =========================================================
// 8. 3D 캔버스 클릭 판정 (트리에 걸린 메시지 태그 열람 포함)
// =========================================================
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let downX = 0, downY = 0;

renderer.domElement.addEventListener("pointerdown", e => {
  downX = e.clientX;
  downY = e.clientY;
});

renderer.domElement.addEventListener("pointerup", e => {
  if (e.button !== 0) return;
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;

  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);

  const tab = window.worldApp.activeTab;

  // 1) 트리에 매달린 메시지 태그를 직접 클릭했는지 우선 판정
  const tagHits = raycaster.intersectObjects(tagHitboxes);
  if (tagHits.length > 0) {
    const clickedTag = tagHits[0].object.userData.tagData;
    if (tab === "message" && window.worldApp.selectedMessageAction === "erase_tag") {
      window.worldApp.removeTreeMessageTag(clickedTag.id);
      document.getElementById("status").textContent = "메시지 태그를 떼어냈습니다.";
    } else {
      window.worldApp.openTagReader(clickedTag);
    }
    return;
  }

  // 2) 각 모드별 3D 배치 처리
  if (tab === "ornament") {
    const hits = raycaster.intersectObjects(treeLayers);
    if (hits.length > 0) {
      const p = hits[0].point;
      window.worldApp.addOrnament(p.x, p.y, p.z, window.worldApp.selectedOrnColor, window.worldApp.selectedOrnShape);
    }
  } else if (tab === "message") {
    if (window.worldApp.selectedMessageAction === "hang") {
      const hits = raycaster.intersectObjects(treeLayers);
      if (hits.length > 0) {
        const p = hits[0].point;
        const sender = document.getElementById("input-sender").value;
        const text = document.getElementById("input-message").value;
        window.worldApp.addTreeMessageTag(p.x, p.y, p.z, sender, text);
      }
    }
  } else if (tab === "village") {
    const targets = [groundMesh, ...villageColliders];
    const hits = raycaster.intersectObjects(targets);
    if (hits.length > 0) {
      const hit = hits[0];
      const bType = window.worldApp.selectedBlock;
      if (bType === "erase") {
        if (hit.object.userData && hit.object.userData.isVillageBlock) {
          const { gx, gy, gz } = hit.object.userData;
          window.worldApp.removeBlock(gx, gy, gz);
        }
      } else {
        const pos = hit.point.clone().addScaledVector(hit.face.normal, 0.5);
        window.worldApp.placeBlock(Math.round(pos.x), Math.max(0, Math.floor(pos.y)), Math.round(pos.z), bType);
      }
    }
  } else if (tab === "npc") {
    const npcMode = window.worldApp.selectedNpc;
    if (npcMode === "erase_one") {
      const hitboxes = npcEntities.map(n => n.hitBox);
      const hits = raycaster.intersectObjects(hitboxes);
      if (hits.length > 0) {
        window.worldApp.removeSingleNpc(hits[0].object.userData.npcId);
        document.getElementById("status").textContent = "선택한 캐릭터를 지웠습니다.";
      }
    } else if (npcMode === "possess") {
      const hitboxes = npcEntities.map(n => n.hitBox);
      const hits = raycaster.intersectObjects(hitboxes);
      if (hits.length > 0) {
        const targetId = hits[0].object.userData.npcId;
        const nextMode = window.worldApp.cameraMode === "free" ? "tps" : window.worldApp.cameraMode;
        window.worldApp.setCameraMode(nextMode, targetId);
      }
    } else {
      const hits = raycaster.intersectObject(groundMesh);
      if (hits.length > 0) {
        const p = hits[0].point;
        window.worldApp.spawnNpc(p.x, p.z, npcMode);
      }
    }
  } else if (tab === "photo") {
    const hits = raycaster.intersectObject(groundMesh);
    if (hits.length > 0) {
      const p = hits[0].point;
      window.worldApp.placePhotoFrame(p.x, p.z);
    }
  }
});

// =========================================================
// 9. 백그라운드 Pyodide 초기화 (URL 공유 링크 압축·복원)
// =========================================================
let pyodide;
async function initPyodideBackground() {
  try {
    pyodide = await loadPyodide();
    const pyCode = await (await fetch("./app.py")).text();
    await pyodide.runPythonAsync(pyCode);

    const statusMsg = pyodide.runPython("restore_if_url_has_data()");
    document.getElementById("status").textContent = statusMsg;

    const shareBtn = document.getElementById("btn-share");
    shareBtn.disabled = false;
    shareBtn.onclick = async () => {
      const url = pyodide.runPython("encode_world_url()");
      try {
        await navigator.clipboard.writeText(url);
        document.getElementById("status").textContent = "공유 링크가 클립보드에 복사되었습니다!";
      } catch {
        window.prompt("아래 공유 링크를 복사해서 공유하세요:", url);
      }
    };
  } catch (err) {
    document.getElementById("status").textContent = "산타 마을 준비 완료!";
  }
}
initPyodideBackground();

// =========================================================
// 10. 60fps 애니메이션 및 1인칭/3인칭 보행 이동 루프
// =========================================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();

  topStar.rotation.y = elapsed * 1.1;

  ornamentGroup.children.forEach((m, idx) => {
    m.material.emissiveIntensity = 0.3 + 0.4 * Math.sin(elapsed * 3.5 + idx);
  });

  // 트리에 매달린 메시지 태그 살랑살랑 흔들리는 효과
  messageTagGroup.children.forEach((tagRoot, idx) => {
    tagRoot.rotation.z = Math.sin(elapsed * 2.2 + idx) * 0.06;
  });

  garlandBulbs.forEach((bulb, idx) => {
    bulb.material.emissiveIntensity = window.worldApp.isNight
      ? 0.7 + 0.8 * Math.sin(elapsed * 4.5 + idx * 0.7)
      : 0.25;
  });

  const activeMode = window.worldApp.cameraMode;
  const activeNpcId = window.worldApp.controlledNpcId;

  npcEntities.forEach(npc => {
    const isPlayerControlled = activeMode !== "free" && npc.id === activeNpcId;
    let isMoving = false;

    if (isPlayerControlled) {
      const turnSpeed = 0.042;
      if (keyState["KeyQ"]) npc.yaw += turnSpeed;
      if (keyState["KeyE"]) npc.yaw -= turnSpeed;

      let forward = 0;
      let strafe = 0;
      if (keyState["KeyW"] || keyState["ArrowUp"]) forward += 1;
      if (keyState["KeyS"] || keyState["ArrowDown"]) forward -= 1;
      if (keyState["KeyA"] || keyState["ArrowLeft"]) strafe -= 1;
      if (keyState["KeyD"] || keyState["ArrowRight"]) strafe += 1;

      if (forward !== 0 || strafe !== 0) {
        isMoving = true;
        const moveSpeed = 0.085;
        const sinY = Math.sin(npc.yaw);
        const cosY = Math.cos(npc.yaw);

        const vx = (sinY * forward - cosY * strafe) * moveSpeed;
        const vz = (cosY * forward + sinY * strafe) * moveSpeed;

        // 캐릭터 고유 반지름(npc.radius)과 신장(npc.bodyHeight)으로 충돌 판정
        const nextX = npc.root.position.x + vx;
        if (canOccupyPosition(nextX, npc.root.position.z, npc.footY, npc.radius, npc.bodyHeight)) {
          npc.root.position.x = nextX;
        }
        const nextZ = npc.root.position.z + vz;
        if (canOccupyPosition(npc.root.position.x, nextZ, npc.footY, npc.radius, npc.bodyHeight)) {
          npc.root.position.z = nextZ;
        }
      }

      const targetFloor = getFloorHeightAt(npc.root.position.x, npc.root.position.z, npc.footY);
      npc.footY += (targetFloor - npc.footY) * 0.25;
      npc.root.rotation.y = npc.yaw;

      if (isMoving) {
        npc.timer += 0.14;
        npc.root.position.y = npc.footY + Math.abs(Math.sin(npc.timer)) * 0.06;
      } else {
        npc.root.position.y = npc.footY;
      }

      const headWorldX = npc.root.position.x;
      const headWorldY = npc.root.position.y + npc.eyeHeight;
      const headWorldZ = npc.root.position.z;

      const lookDirX = Math.sin(npc.yaw) * Math.cos(npc.pitch);
      const lookDirY = Math.sin(npc.pitch);
      const lookDirZ = Math.cos(npc.yaw) * Math.cos(npc.pitch);

      if (activeMode === "fps") {
        camera.position.set(
          headWorldX + Math.sin(npc.yaw) * 0.18,
          headWorldY,
          headWorldZ + Math.cos(npc.yaw) * 0.18
        );
        camera.lookAt(
          headWorldX + lookDirX * 10,
          headWorldY + lookDirY * 10,
          headWorldZ + lookDirZ * 10
        );
      } else if (activeMode === "tps") {
        const camDist = 4.2;
        const desiredCamX = headWorldX - Math.sin(npc.yaw) * camDist;
        const desiredCamY = Math.max(0.8, headWorldY + 1.35 - npc.pitch * 2.0);
        const desiredCamZ = headWorldZ - Math.cos(npc.yaw) * camDist;

        camera.position.lerp(new THREE.Vector3(desiredCamX, desiredCamY, desiredCamZ), 0.18);
        camera.lookAt(
          headWorldX + lookDirX * 6,
          headWorldY + 0.15 + lookDirY * 4,
          headWorldZ + lookDirZ * 6
        );
      }
    } else {
      isMoving = true;
      npc.timer += 0.08;
      if (Math.random() < 0.012) {
        npc.yaw += (Math.random() - 0.5) * 1.6;
      }
      const nx = npc.root.position.x + Math.sin(npc.yaw) * npc.speed;
      const nz = npc.root.position.z + Math.cos(npc.yaw) * npc.speed;

      if (canOccupyPosition(nx, nz, npc.footY, npc.radius, npc.bodyHeight)) {
        npc.root.position.x = nx;
        npc.root.position.z = nz;
        const targetFloor = getFloorHeightAt(nx, nz, npc.footY);
        npc.footY += (targetFloor - npc.footY) * 0.25;
      } else {
        npc.yaw += Math.PI * 0.72;
      }

      npc.root.rotation.y = npc.yaw;
      npc.root.position.y = npc.footY + Math.abs(Math.sin(npc.timer)) * 0.07;
    }

    const swing = isMoving ? Math.sin(npc.timer) * 0.45 : 0;
    if (npc.leftArm) npc.leftArm.rotation.x = swing;
    if (npc.rightArm) npc.rightArm.rotation.x = -swing;
    if (npc.leftLeg) npc.leftLeg.rotation.x = -swing * 0.7;
    if (npc.rightLeg) npc.rightLeg.rotation.x = swing * 0.7;
  });

  const pos = snowGeo.attributes.position.array;
  for (let i = 1; i < pos.length; i += 3) {
    pos[i] -= 0.03;
    if (pos[i] < 0) pos[i] = 22;
  }
  snowGeo.attributes.position.needsUpdate = true;

  if (activeMode === "free") {
    controls.update();
  }
  renderer.render(scene, camera);
}
animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});