import * as THREE from 'three';
import type { BuildingFootprint, PickupKind, UpgradeState } from './rules';

export interface TruckRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  bladePivot: THREE.Group;
  bladeMeshGroup: THREE.Group;
  heatedCoil: THREE.Mesh;
  exhaustGroup: THREE.Group;
  beaconGroup: THREE.Group;
  beaconSpin: THREE.Group;
  wheels: THREE.Mesh[];
  frontWheelPivots: THREE.Group[];
  headlightGlow: THREE.Mesh;
}

export function createCobblestoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep winter slate mortar
  ctx.fillStyle = '#2d3748';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 8;
  const cellW = 512 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cellW + offset + 3;
      const y = r * cellH + 3;
      const w = cellW - 6;
      const h = cellH - 6;

      const shade = 68 + ((r * 13 + c * 29) % 18);
      ctx.fillStyle = `rgb(${shade - 6}, ${shade + 2}, ${shade + 14})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();

      // Subtle frosty rim highlight
      ctx.strokeStyle = 'rgba(205, 224, 248, 0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSnowBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#888888';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 4;
    const v = 110 + Math.floor(Math.random() * 110);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createRadialSoftTexture(
  innerRgba: string,
  outerRgba: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.55, innerRgba);
  grad.addColorStop(1, outerRgba);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSnowplowTruck(shadowTex: THREE.CanvasTexture): TruckRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Materials with crisp roughness/metalness contrast
  const redPaint = new THREE.MeshPhysicalMaterial({
    color: 0xd94436,
    roughness: 0.28,
    metalness: 0.15,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x262f3d,
    roughness: 0.72,
    metalness: 0.55,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c2b3f,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x8f5936,
    roughness: 0.85,
    metalness: 0.0,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdde5ef,
    roughness: 0.18,
    metalness: 0.9,
  });
  const bladeAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.36,
    metalness: 0.35,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1b2028,
    roughness: 0.9,
    metalness: 0.05,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffd578,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffb732,
    emissive: 0xff9800,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    roughness: 0.82,
    metalness: 0.0,
  });

  // Contact shadow disc
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 4.6),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.02, -0.15);
  root.add(contactShadow);

  // Chassis rails
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 2.95), chassisMat);
  chassis.position.set(0, 0.44, 0.05);
  chassis.castShadow = true;
  bodyGroup.add(chassis);

  // Front bumper
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.22, 0.24), chromeMat);
  bumper.position.set(0, 0.45, -1.42);
  bumper.castShadow = true;
  bodyGroup.add(bumper);

  // Engine hood (beveled feel)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.56, 0.96), redPaint);
  hood.position.set(0, 0.82, -0.92);
  hood.castShadow = true;
  hood.receiveShadow = true;
  bodyGroup.add(hood);

  // Chrome radiator grille
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.36, 0.08), chromeMat);
  grille.position.set(0, 0.78, -1.41);
  bodyGroup.add(grille);

  // Warm glowing headlights
  for (const side of [-1, 1]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 14), headlightMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(side * 0.56, 0.82, -1.41);
    bodyGroup.add(lamp);
  }

  // Headlight warm beam pool on snow ahead
  const beamTex = createRadialSoftTexture('rgba(255, 224, 150, 0.36)', 'rgba(255, 224, 150, 0)');
  const headlightGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.8),
    new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  headlightGlow.rotation.x = -Math.PI / 2;
  headlightGlow.position.set(0, 0.04, -3.3);
  root.add(headlightGlow);

  // Cabin
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.95, 1.12), redPaint);
  cab.position.set(0, 1.24, -0.05);
  cab.castShadow = true;
  cab.receiveShadow = true;
  bodyGroup.add(cab);

  // Windshield + side windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.48, 0.1), glassMat);
  windshield.position.set(0, 1.38, -0.6);
  windshield.rotation.x = -0.14;
  bodyGroup.add(windshield);

  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.44, 0.72), glassMat);
  sideWin.position.set(0, 1.38, -0.04);
  bodyGroup.add(sideWin);

  // Cozy cab roof + thin snow dusting + amber warning lightbar
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.12, 1.18), snowCapMat);
  roof.position.set(0, 1.75, -0.05);
  roof.castShadow = true;
  bodyGroup.add(roof);

  const lightBarBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.24), chassisMat);
  lightBarBase.position.set(0, 1.85, -0.12);
  bodyGroup.add(lightBarBase);

  const lightBarGlow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.18), beaconMat);
  lightBarGlow.position.set(0, 1.87, -0.12);
  bodyGroup.add(lightBarGlow);

  // Rear wooden salt/snow bed
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.2, 1.12), chassisMat);
  bedFloor.position.set(0, 0.65, 1.05);
  bedFloor.castShadow = true;
  bodyGroup.add(bedFloor);

  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 1.12), woodMat);
    rail.position.set(side * 0.71, 0.94, 1.05);
    rail.castShadow = true;
    bodyGroup.add(rail);
  }
  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.44, 0.1), woodMat);
  tailgate.position.set(0, 0.94, 1.58);
  tailgate.castShadow = true;
  bodyGroup.add(tailgate);

  // Cozy snow mound inside rear hopper
  const hopperSnow = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), snowCapMat);
  hopperSnow.scale.set(1.1, 0.48, 0.85);
  hopperSnow.position.set(0, 0.88, 1.05);
  bodyGroup.add(hopperSnow);

  // Twin chrome exhaust stacks (visible & scaled with Engine upgrade!)
  const exhaustGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.15, 10), chromeMat);
    pipe.position.set(side * 0.72, 1.32, 0.56);
    pipe.castShadow = true;
    exhaustGroup.add(pipe);
  }
  exhaustGroup.visible = false;
  bodyGroup.add(exhaustGroup);

  // Roof coin beacon / radar dish (visible with Magnet upgrade!)
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 1.96, 0.25);
  const beaconSpin = new THREE.Group();
  const dish = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.18, 12),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    }),
  );
  dish.rotation.x = Math.PI * 0.35;
  beaconSpin.add(dish);
  beaconGroup.add(beaconSpin);
  beaconGroup.visible = false;
  bodyGroup.add(beaconGroup);

  // Articulated Front Snowplow Blade (ExtrudeGeometry curved scoop!)
  const bladePivot = new THREE.Group();
  bladePivot.position.set(0, 0.44, -1.45);
  bodyGroup.add(bladePivot);

  // Hydraulic push arms
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.58), chassisMat);
    arm.position.set(side * 0.46, 0, -0.22);
    bladePivot.add(arm);
  }

  const bladeMeshGroup = new THREE.Group();
  bladeMeshGroup.position.set(0, 0, -0.45);
  bladePivot.add(bladeMeshGroup);

  // Extruded curved snowplow scoop profile
  const scoopShape = new THREE.Shape();
  scoopShape.moveTo(0, -0.28);
  scoopShape.quadraticCurveTo(-0.34, 0.14, -0.14, 0.56);
  scoopShape.lineTo(0.02, 0.56);
  scoopShape.quadraticCurveTo(-0.18, 0.14, 0.14, -0.28);
  scoopShape.closePath();

  const scoopGeo = new THREE.ExtrudeGeometry(scoopShape, {
    depth: 2.8,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 10,
  });
  scoopGeo.center();
  scoopGeo.rotateY(Math.PI / 2);

  const bladeBody = new THREE.Mesh(scoopGeo, bladeAmberMat);
  bladeBody.castShadow = true;
  bladeBody.receiveShadow = true;
  bladeMeshGroup.add(bladeBody);

  // Steel bottom scraper edge
  const scraperEdge = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.12, 0.14), chromeMat);
  scraperEdge.position.set(0, -0.26, -0.1);
  bladeMeshGroup.add(scraperEdge);

  // Heated coil bar (glows orange-gold with Heater upgrade!)
  const heatedCoil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 2.75, 10),
    new THREE.MeshStandardMaterial({
      color: 0xff7b29,
      emissive: 0xff5a00,
      emissiveIntensity: 2.2,
      roughness: 0.25,
    }),
  );
  heatedCoil.rotation.z = Math.PI / 2;
  heatedCoil.position.set(0, -0.22, -0.18);
  heatedCoil.visible = false;
  bladeMeshGroup.add(heatedCoil);

  // 4 Chunky winter wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.3, 12);
  hubGeo.rotateZ(Math.PI / 2);

  const wheels: THREE.Mesh[] = [];
  const frontWheelPivots: THREE.Group[] = [];

  const wheelPositions: Array<{ x: number; z: number; front: boolean }> = [
    { x: -0.82, z: -0.88, front: true },
    { x: 0.82, z: -0.88, front: true },
    { x: -0.82, z: 0.96, front: false },
    { x: 0.82, z: 0.96, front: false },
  ];

  for (const wp of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wp.x, 0.36, wp.z);
    const tire = new THREE.Mesh(wheelGeo, rubberMat);
    tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    tire.add(hub);
    pivot.add(tire);
    bodyGroup.add(pivot);
    wheels.push(tire);
    if (wp.front) {
      frontWheelPivots.push(pivot);
    }
  }

  return {
    root,
    bodyGroup,
    bladePivot,
    bladeMeshGroup,
    heatedCoil,
    exhaustGroup,
    beaconGroup,
    beaconSpin,
    wheels,
    frontWheelPivots,
    headlightGlow,
  };
}

export function applyTruckUpgradesVisual(rig: TruckRig, upgrades: UpgradeState): void {
  const bladeScaleX = 1 + (upgrades.blade - 1) * 0.22;
  rig.bladeMeshGroup.scale.set(bladeScaleX, 1 + (upgrades.blade - 1) * 0.04, 1);
  rig.heatedCoil.visible = upgrades.heater >= 2;
  rig.exhaustGroup.visible = upgrades.engine >= 2;
  rig.exhaustGroup.scale.y = 0.85 + (upgrades.engine - 1) * 0.12;
  rig.beaconGroup.visible = upgrades.magnet >= 2;
}

export function createBuildingGroup(spec: BuildingFootprint): THREE.Group {
  const group = new THREE.Group();
  group.position.set(spec.x, 0, spec.z);
  group.rotation.y = spec.rotationY;

  const w = spec.width;
  const d = spec.depth;
  const wallH = spec.variant === 'lodge' ? 3.2 : 2.55;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x566070,
    roughness: 0.92,
  });
  const wallColor =
    spec.variant === 'bakery' ? 0xe7c697 : spec.variant === 'lodge' ? 0x8b5839 : 0xa36c46;
  const wallMat = new THREE.MeshStandardMaterial({
    color: wallColor,
    roughness: 0.82,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xf1f6ff,
    roughness: 0.78,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x4b2f20,
    roughness: 0.86,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a1,
    emissive: 0xffa73b,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // Stone base
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.5, d + 0.25), stoneMat);
  base.position.y = 0.25;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Main timber walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
  walls.position.y = 0.5 + wallH / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Pitched snow-blanketed roof (ExtrudeGeometry triangle gable)
  const gableShape = new THREE.Shape();
  const overhang = 0.48;
  const halfW = w / 2 + overhang;
  const peakH = spec.variant === 'lodge' ? 2.2 : 1.75;
  gableShape.moveTo(-halfW, 0);
  gableShape.lineTo(0, peakH);
  gableShape.lineTo(halfW, 0);
  gableShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: d + overhang * 2,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  roofGeo.translate(0, 0, -(d + overhang * 2) / 2);

  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 0.5 + wallH - 0.05;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Stone chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 0.75), stoneMat);
  chimney.position.set(w * 0.26, 0.5 + wallH + peakH * 0.55, -d * 0.2);
  chimney.castShadow = true;
  group.add(chimney);

  // Warm glowing windows on front and sides
  for (const sx of [-w * 0.26, w * 0.26]) {
    const winFront = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.14), windowMat);
    winFront.position.set(sx, 0.5 + wallH * 0.55, d / 2 + 0.02);
    group.add(winFront);

    const frameFront = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.98, 0.08), trimMat);
    frameFront.position.set(sx, 0.5 + wallH * 0.55, d / 2);
    group.add(frameFront);
  }

  for (const side of [-1, 1]) {
    const winSide = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 1.0), windowMat);
    winSide.position.set(side * (w / 2 + 0.02), 0.5 + wallH * 0.55, 0);
    group.add(winSide);
  }

  // Cozy front wooden door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 0.14), trimMat);
  door.position.set(0, 0.5 + 0.725, d / 2 + 0.02);
  group.add(door);

  return group;
}

export function createFrostedPine(scale: number, tint: number): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a24, roughness: 0.9 });
  const needleColor = new THREE.Color().setHSL(0.41 + tint * 0.04, 0.45, 0.22 + tint * 0.06);
  const needleMat = new THREE.MeshStandardMaterial({ color: needleColor, roughness: 0.85 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf0f6ff, roughness: 0.8 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.1, 8), trunkMat);
  trunk.position.y = 0.55;
  trunk.castShadow = true;
  group.add(trunk);

  const tiers = [
    { y: 1.45, r: 1.35, h: 1.5 },
    { y: 2.35, r: 1.05, h: 1.35 },
    { y: 3.15, r: 0.72, h: 1.15 },
  ];
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 9), needleMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.76, t.h * 0.52, 9), snowMat);
    snowCap.position.y = t.y + t.h * 0.26;
    group.add(snowCap);
  }

  group.scale.setScalar(scale);
  return group;
}

export function createLamppost(glowTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x222a36,
    roughness: 0.45,
    metalness: 0.7,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff1c9,
    emissive: 0xffb347,
    emissiveIntensity: 2.4,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.45, 10), ironMat);
  base.position.y = 0.225;
  base.castShadow = true;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.1, 10), ironMat);
  pole.position.y = 1.85;
  pole.castShadow = true;
  group.add(pole);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.42, 8), lanternMat);
  lantern.position.y = 3.5;
  group.add(lantern);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 8), ironMat);
  cap.position.y = 3.82;
  group.add(cap);

  // Soft warm pool of light on ground
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 5.2),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.03;
  group.add(pool);

  return group;
}

export function createPickupMesh(kind: PickupKind): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'cocoa') {
    const mugMat = new THREE.MeshStandardMaterial({
      color: 0xd9383a,
      roughness: 0.25,
      metalness: 0.1,
    });
    const creamMat = new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      roughness: 0.6,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffa62b,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.6,
    });

    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.68, 14), mugMat);
    mug.position.y = 0.65;
    mug.castShadow = true;
    group.add(mug);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 14, Math.PI), mugMat);
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.4, 0.65, 0);
    group.add(handle);

    const cream = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), creamMat);
    cream.scale.set(1, 0.65, 1);
    cream.position.y = 1.02;
    group.add(cream);

    const saucerRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 8, 22), ringMat);
    saucerRing.rotation.x = Math.PI / 2;
    saucerRing.position.y = 0.16;
    group.add(saucerRing);
  } else {
    // Golden 5-point beveled star
    const starShape = new THREE.Shape();
    const outerR = 0.56;
    const innerR = 0.25;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(px, py);
      else starShape.lineTo(px, py);
    }
    starShape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
    });
    starGeo.center();

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffcf48,
      emissive: 0xff9f1c,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.8,
    });
    const star = new THREE.Mesh(starGeo, goldMat);
    star.position.y = 0.78;
    star.castShadow = true;
    group.add(star);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.64, 0.04, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xffe082, transparent: true, opacity: 0.75 }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.16;
    group.add(halo);
  }

  return group;
}
