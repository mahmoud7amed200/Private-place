import * as THREE from 'three';

/**
 * Builds stylized, warm 3D couple avatars (Danah & companion) inspired by
 * the cute museum characters in the reference videos — with smooth walking,
 * waving, dancing, sitting on benches, kneeling on one knee, and celebrating.
 */
export function createAvatar({ variant = 'danah' } = {}) {
  const isDanah = variant === 'danah';
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({
    color: isDanah ? 0xf0c9ab : 0xe5b899,
    roughness: 0.72,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isDanah ? 0x3b261d : 0x221b1a,
    roughness: 0.85,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: isDanah ? 0x9c3d54 : 0x2f4356,
    roughness: 0.68,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: isDanah ? 0xe7dfd5 : 0x2d2d34,
    roughness: 0.8,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: isDanah ? 0xf7f2eb : 0x1c1b1e,
    roughness: 0.65,
  });

  // Soft floor contact shadow blob
  const shadowGeo = new THREE.CircleGeometry(0.42, 24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.012;
  root.add(contactShadow);

  // Legs (pivoted at hip height 0.78)
  const makeLeg = (xOffset) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.78, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.24, 6, 12), bottomMat);
    upper.position.y = -0.18;
    upper.castShadow = true;
    pivot.add(upper);

    const shinPivot = new THREE.Group();
    shinPivot.position.set(0, -0.34, 0);
    pivot.add(shinPivot);

    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.25, 6, 12), bottomMat);
    lower.position.y = -0.17;
    lower.castShadow = true;
    shinPivot.add(lower);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.24), shoeMat);
    shoe.position.set(0, -0.38, 0.045);
    shoe.castShadow = true;
    shinPivot.add(shoe);

    body.add(pivot);
    return { pivot, shinPivot };
  };

  const legL = makeLeg(-0.115);
  const legR = makeLeg(0.115);

  // Torso
  const torso = new THREE.Mesh(
    isDanah
      ? new THREE.CylinderGeometry(0.17, 0.21, 0.56, 16)
      : new THREE.CylinderGeometry(0.21, 0.175, 0.58, 16),
    topMat
  );
  torso.position.y = 1.07;
  torso.castShadow = true;
  body.add(torso);

  // Subtle belt / waist accent
  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(isDanah ? 0.185 : 0.176, 0.022, 8, 24),
    new THREE.MeshStandardMaterial({ color: isDanah ? 0xd9b57a : 0x1e1a18, roughness: 0.45, metalness: 0.35 })
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.84;
  body.add(belt);

  // Neck & Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.14, 12), skinMat);
  neck.position.y = 1.38;
  body.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.56, 0);
  body.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.195, 24, 20), skinMat);
  head.scale.set(0.96, 1.03, 0.96);
  head.castShadow = true;
  headPivot.add(head);

  // Cute subtle eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x261a16 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), eyeMat);
  eyeL.position.set(-0.065, 0.02, 0.172);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.065;
  headPivot.add(eyeL, eyeR);

  // Subtle rosy cheeks for Danah
  if (isDanah) {
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xe38a9e, transparent: true, opacity: 0.45 });
    const blushL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), blushMat);
    blushL.scale.set(1.2, 0.7, 0.3);
    blushL.position.set(-0.105, -0.025, 0.16);
    const blushR = blushL.clone();
    blushR.position.x = 0.105;
    headPivot.add(blushL, blushR);
  }

  // Hair styling
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.position.y = 0.025;
  hairCap.rotation.x = -0.16;
  headPivot.add(hairCap);

  if (isDanah) {
    // Flowing long hair back + side locks
    const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.34, 8, 16), hairMat);
    backHair.scale.set(1.06, 1.0, 0.56);
    backHair.position.set(0, -0.14, -0.1);
    headPivot.add(backHair);

    const sideL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 10), hairMat);
    sideL.position.set(-0.15, -0.09, 0.03);
    const sideR = sideL.clone();
    sideR.position.x = 0.15;
    headPivot.add(sideL, sideR);
  } else {
    // Styled short textured top hair
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.14), hairMat);
    fringe.position.set(0, 0.15, 0.11);
    fringe.rotation.x = 0.25;
    headPivot.add(fringe);
  }

  // Arms (pivoted at shoulder height 1.29)
  const makeArm = (xOffset) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 1.29, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.18, 6, 12), topMat);
    sleeve.position.y = -0.13;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.18, 6, 12), skinMat);
    forearm.position.y = -0.34;
    forearm.castShadow = true;
    pivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), skinMat);
    hand.position.y = -0.46;
    pivot.add(hand);

    body.add(pivot);
    return pivot;
  };

  const armL = makeArm(isDanah ? -0.24 : -0.27);
  const armR = makeArm(isDanah ? 0.24 : 0.27);

  // Small subtle ring box held during kneeling pose (partner only)
  const ringBox = new THREE.Group();
  const boxBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.08, 0.11),
    new THREE.MeshStandardMaterial({ color: 0x7c1f35, roughness: 0.4 })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.008, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf4d38c, metalness: 0.85, roughness: 0.2 })
  );
  ring.position.y = 0.055;
  ring.rotation.x = Math.PI / 2;
  ringBox.add(boxBase, ring);
  ringBox.position.set(0, -0.46, 0.06);
  ringBox.visible = false;
  armR.add(ringBox);

  const state = {
    mode: 'idle', // idle | walk | wave | dance | sit | kneel | celebrate
    walkPhase: 0,
    modeTimer: 0,
  };

  function resetPose(dt) {
    const k = Math.min(1, dt * 10);
    body.position.y = THREE.MathUtils.lerp(body.position.y, 0, k);
    body.rotation.y = THREE.MathUtils.lerp(body.rotation.y, 0, k);
    headPivot.rotation.x = THREE.MathUtils.lerp(headPivot.rotation.x, 0, k);
    headPivot.rotation.z = THREE.MathUtils.lerp(headPivot.rotation.z, 0, k);
    legL.pivot.rotation.x = THREE.MathUtils.lerp(legL.pivot.rotation.x, 0, k);
    legR.pivot.rotation.x = THREE.MathUtils.lerp(legR.pivot.rotation.x, 0, k);
    legL.shinPivot.rotation.x = THREE.MathUtils.lerp(legL.shinPivot.rotation.x, 0, k);
    legR.shinPivot.rotation.x = THREE.MathUtils.lerp(legR.shinPivot.rotation.x, 0, k);
    armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, 0, k);
    armL.rotation.z = THREE.MathUtils.lerp(armL.rotation.z, 0.08, k);
    armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, 0, k);
    armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, -0.08, k);
    ringBox.visible = false;
  }

  function update(dt, elapsed, speed = 0) {
    if (state.modeTimer > 0) {
      state.modeTimer -= dt;
      if (state.modeTimer <= 0 && (state.mode === 'wave' || state.mode === 'dance' || state.mode === 'celebrate')) {
        state.mode = 'idle';
      }
    }

    if (state.mode === 'sit') {
      const k = Math.min(1, dt * 10);
      body.position.y = THREE.MathUtils.lerp(body.position.y, -0.34, k);
      body.rotation.y = THREE.MathUtils.lerp(body.rotation.y, 0, k);
      legL.pivot.rotation.x = THREE.MathUtils.lerp(legL.pivot.rotation.x, -1.45, k);
      legR.pivot.rotation.x = THREE.MathUtils.lerp(legR.pivot.rotation.x, -1.45, k);
      legL.shinPivot.rotation.x = THREE.MathUtils.lerp(legL.shinPivot.rotation.x, 1.45, k);
      legR.shinPivot.rotation.x = THREE.MathUtils.lerp(legR.shinPivot.rotation.x, 1.45, k);
      armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, -0.35, k);
      armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -0.35, k);
      armL.rotation.z = THREE.MathUtils.lerp(armL.rotation.z, 0.14, k);
      armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, -0.14, k);
      headPivot.rotation.z = Math.sin(elapsed * 1.1 + (isDanah ? 0 : 1.4)) * 0.04;
      ringBox.visible = false;
      return;
    }

    if (state.mode === 'kneel') {
      const k = Math.min(1, dt * 9);
      body.position.y = THREE.MathUtils.lerp(body.position.y, -0.31, k);
      body.rotation.y = THREE.MathUtils.lerp(body.rotation.y, 0, k);
      // Left foot planted forward, right knee down
      legL.pivot.rotation.x = THREE.MathUtils.lerp(legL.pivot.rotation.x, -1.25, k);
      legL.shinPivot.rotation.x = THREE.MathUtils.lerp(legL.shinPivot.rotation.x, 1.25, k);
      legR.pivot.rotation.x = THREE.MathUtils.lerp(legR.pivot.rotation.x, 0.15, k);
      legR.shinPivot.rotation.x = THREE.MathUtils.lerp(legR.shinPivot.rotation.x, 1.55, k);
      armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -1.25, k);
      armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, -0.05, k);
      armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, -0.2, k);
      headPivot.rotation.x = THREE.MathUtils.lerp(headPivot.rotation.x, -0.14, k);
      ringBox.visible = !isDanah;
      return;
    }

    if (state.mode === 'wave') {
      resetPose(dt);
      armR.rotation.z = -2.45 + Math.sin(elapsed * 11) * 0.35;
      armR.rotation.x = -0.2;
      headPivot.rotation.z = Math.sin(elapsed * 3.5) * 0.06;
      return;
    }

    if (state.mode === 'dance') {
      const bounce = Math.abs(Math.sin(elapsed * 7.5)) * 0.12;
      body.position.y = bounce;
      body.rotation.y = Math.sin(elapsed * 3.7) * 0.45;
      armL.rotation.z = 1.9 + Math.sin(elapsed * 7.5) * 0.55;
      armR.rotation.z = -1.9 - Math.sin(elapsed * 7.5) * 0.55;
      armL.rotation.x = -0.4;
      armR.rotation.x = -0.4;
      legL.pivot.rotation.x = Math.sin(elapsed * 7.5) * 0.32;
      legR.pivot.rotation.x = -Math.sin(elapsed * 7.5) * 0.32;
      headPivot.rotation.z = Math.sin(elapsed * 3.7) * 0.12;
      ringBox.visible = false;
      return;
    }

    if (state.mode === 'celebrate') {
      const hop = Math.abs(Math.sin(elapsed * 8.5)) * 0.24;
      body.position.y = hop;
      body.rotation.y = elapsed * 2.4;
      armL.rotation.z = 2.6;
      armR.rotation.z = -2.6;
      legL.pivot.rotation.x = -0.15;
      legR.pivot.rotation.x = 0.15;
      ringBox.visible = false;
      return;
    }

    // Walk / Idle
    if (speed > 0.08) {
      state.walkPhase += dt * Math.min(13, 6.5 + speed * 2.4);
      const s = Math.sin(state.walkPhase);
      body.position.y = Math.abs(s) * 0.05;
      body.rotation.y = THREE.MathUtils.lerp(body.rotation.y, 0, Math.min(1, dt * 10));
      legL.pivot.rotation.x = s * 0.55;
      legR.pivot.rotation.x = -s * 0.55;
      legL.shinPivot.rotation.x = Math.max(0, -s) * 0.4;
      legR.shinPivot.rotation.x = Math.max(0, s) * 0.4;
      armL.rotation.x = -s * 0.45;
      armR.rotation.x = s * 0.45;
      armL.rotation.z = 0.08;
      armR.rotation.z = -0.08;
      headPivot.rotation.x = 0;
      headPivot.rotation.z = Math.sin(state.walkPhase * 0.5) * 0.03;
      ringBox.visible = false;
    } else {
      resetPose(dt);
      // Gentle breathing idle
      torso.scale.y = 1 + Math.sin(elapsed * 2 + (isDanah ? 0 : 1.1)) * 0.012;
      headPivot.rotation.y = Math.sin(elapsed * 0.8 + (isDanah ? 0 : 2)) * 0.08;
    }
  }

  return {
    root,
    state,
    update,
    setMode(mode, duration = 0) {
      state.mode = mode;
      state.modeTimer = duration;
    },
    getLabelAnchor(worldOut = new THREE.Vector3()) {
      worldOut.copy(root.position);
      worldOut.y += state.mode === 'sit' || state.mode === 'kneel' ? 1.62 : 2.04;
      return worldOut;
    },
  };
}
