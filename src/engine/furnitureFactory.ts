import * as THREE from 'three';
import { MATERIAL_MAP, MATERIALS } from '../data/catalog';
import type { CatalogItem, MaterialOption } from '../types/studio';
import { getProceduralTexture } from './proceduralTextures';

function createPBRMaterial(
  matOption: MaterialOption,
  repeatX = 1.5,
  repeatY = 1.5,
  maxAnisotropy = 4,
): THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial {
  const texture = getProceduralTexture(matOption, repeatX, repeatY, maxAnisotropy);

  if (matOption.metalness > 0.6) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(matOption.color),
      map: texture,
      roughness: matOption.roughness,
      metalness: matOption.metalness,
      anisotropy: 0.7,
      envMapIntensity: 1.15,
    });
  }

  if (matOption.pattern === 'boucle' || matOption.pattern === 'linen' || matOption.pattern === 'wool_rug') {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(matOption.color),
      map: texture,
      roughness: matOption.roughness,
      metalness: matOption.metalness,
      sheen: 0.45,
      sheenRoughness: 0.75,
      sheenColor: new THREE.Color('#ffffff'),
    });
  }

  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(matOption.color),
    map: texture,
    roughness: matOption.roughness,
    metalness: matOption.metalness,
  });
}

function getMat(id: string): MaterialOption {
  return MATERIAL_MAP.get(id) || MATERIALS.find((m) => m.group === 'furniture')!;
}

function enableShadows(group: THREE.Object3D) {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

/**
 * Creates a composite 3-12 part procedural 3D furniture/decor group
 * with bottom-center pivot at (0, 0, 0).
 */
export function buildFurnitureGroup(
  item: CatalogItem,
  materialId: string,
  lightEnabled = true,
  maxAnisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  const primaryOpt = getMat(materialId);
  const primaryMat = createPBRMaterial(primaryOpt, 1.8, 1.8, maxAnisotropy);

  const oakMat = createPBRMaterial(getMat('mat_oak_natural'), 1.5, 1.5, maxAnisotropy);
  const walnutMat = createPBRMaterial(getMat('mat_walnut_smoked'), 1.5, 1.5, maxAnisotropy);
  const brassMat = createPBRMaterial(getMat('mat_brushed_brass'), 1, 1, maxAnisotropy);
  const steelMat = createPBRMaterial(getMat('mat_matte_steel'), 1, 1, maxAnisotropy);
  const travertineMat = createPBRMaterial(getMat('mat_travertine_stone'), 1.5, 1.5, maxAnisotropy);
  const linenMat = createPBRMaterial(getMat('mat_linen_oat'), 2, 2, maxAnisotropy);
  const creamMat = createPBRMaterial(getMat('mat_boucle_cream'), 2, 2, maxAnisotropy);

  const legWoodMat = materialId === 'mat_walnut_smoked' ? walnutMat : oakMat;

  switch (item.modelType) {
    case 'sofa_boucle': {
      // Base frame + 4 legs + plinth + 3 seat cushions + backrest + 2 armrests + 2 accent pillows (12 parts)
      const legGeo = new THREE.CylinderGeometry(0.028, 0.02, 0.14, 12);
      const legPositions = [
        [-1.08, 0.07, -0.38],
        [1.08, 0.07, -0.38],
        [-1.08, 0.07, 0.38],
        [1.08, 0.07, 0.38],
      ];
      legPositions.forEach(([x, y, z]) => {
        const leg = new THREE.Mesh(legGeo, walnutMat);
        leg.position.set(x, y, z);
        group.add(leg);
      });

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.12, 0.94), primaryMat);
      plinth.position.set(0, 0.2, 0);
      group.add(plinth);

      // 3 Seat cushions
      for (let i = -1; i <= 1; i++) {
        const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.78), primaryMat);
        cushion.position.set(i * 0.7, 0.34, 0.04);
        group.add(cushion);
      }

      // Backrest
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.48, 0.22), primaryMat);
      backrest.position.set(0, 0.52, -0.36);
      group.add(backrest);

      // Armrests
      [-1.07, 1.07].forEach((x) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.94), primaryMat);
        arm.position.set(x, 0.45, 0);
        group.add(arm);
      });

      // Accent throw pillows
      [-0.78, 0.78].forEach((x, idx) => {
        const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.11), idx === 0 ? linenMat : walnutMat);
        pillow.position.set(x, 0.52, -0.18);
        pillow.rotation.set(-0.22, idx === 0 ? 0.25 : -0.25, 0);
        group.add(pillow);
      });
      break;
    }

    case 'lounge_chair': {
      // 4 angled legs + curved seat + backrest shell + seat cushion + armrests
      const legGeo = new THREE.CylinderGeometry(0.025, 0.018, 0.24, 12);
      [
        [-0.32, 0.12, -0.3],
        [0.32, 0.12, -0.3],
        [-0.32, 0.12, 0.3],
        [0.32, 0.12, 0.3],
      ].forEach(([x, y, z]) => {
        const leg = new THREE.Mesh(legGeo, legWoodMat);
        leg.position.set(x, y, z);
        group.add(leg);
      });

      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.76), primaryMat);
      seatBase.position.set(0, 0.31, 0);
      group.add(seatBase);

      const backCurve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 0.44, 24, 1, false, Math.PI * 0.68, Math.PI * 0.64),
        primaryMat,
      );
      backCurve.position.set(0, 0.54, 0.04);
      group.add(backCurve);

      // Fill solid back thickness
      const backBlock = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.18), primaryMat);
      backBlock.position.set(0, 0.52, -0.28);
      group.add(backBlock);

      [-0.34, 0.34].forEach((x) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.66), primaryMat);
        arm.position.set(x, 0.44, -0.02);
        group.add(arm);
      });
      break;
    }

    case 'dining_chair': {
      const legGeo = new THREE.CylinderGeometry(0.018, 0.014, 0.45, 10);
      [
        [-0.21, 0.225, -0.2],
        [0.21, 0.225, -0.2],
        [-0.21, 0.225, 0.2],
        [0.21, 0.225, 0.2],
      ].forEach(([x, y, z]) => {
        const leg = new THREE.Mesh(legGeo, primaryMat);
        leg.position.set(x, y, z);
        group.add(leg);
      });

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.44), primaryMat);
      seat.position.set(0, 0.46, 0);
      group.add(seat);

      const seatPad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.4), linenMat);
      seatPad.position.set(0, 0.495, 0.01);
      group.add(seatPad);

      [-0.2, 0.2].forEach((x) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 10), primaryMat);
        post.position.set(x, 0.64, -0.2);
        post.rotation.x = -0.08;
        group.add(post);
      });

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.035), primaryMat);
      rail.position.set(0, 0.76, -0.21);
      group.add(rail);
      break;
    }

    case 'coffee_table_travertine': {
      // Sculpted architectural pedestal + wide beveled slab + decor book & ceramic bowl
      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.42), primaryMat);
      pedestal.position.set(0, 0.12, 0);
      group.add(pedestal);

      const topPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.85), primaryMat);
      topPlinth.position.set(0, 0.31, 0);
      group.add(topPlinth);

      // Decorative coffee table book
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.22), linenMat);
      book.position.set(-0.24, 0.365, 0.08);
      book.rotation.y = 0.15;
      group.add(book);

      // Ceramic bowl
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.06, 0.06, 18),
        new THREE.MeshStandardMaterial({ color: '#D4CFC5', roughness: 0.75 }),
      );
      bowl.position.set(0.22, 0.38, -0.06);
      group.add(bowl);
      break;
    }

    case 'dining_table_oak': {
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.055, 0.95), primaryMat);
      top.position.set(0, 0.722, 0);
      group.add(top);

      const apron = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.06, 0.76), primaryMat);
      apron.position.set(0, 0.67, 0);
      group.add(apron);

      const legGeo = new THREE.CylinderGeometry(0.036, 0.025, 0.7, 12);
      [
        [-0.84, 0.35, -0.36],
        [0.84, 0.35, -0.36],
        [-0.84, 0.35, 0.36],
        [0.84, 0.35, 0.36],
      ].forEach(([x, y, z]) => {
        const leg = new THREE.Mesh(legGeo, primaryMat);
        leg.position.set(x, y, z);
        group.add(leg);
      });

      const centerpiece = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.05, 16), travertineMat);
      centerpiece.position.set(0, 0.775, 0);
      group.add(centerpiece);
      break;
    }

    case 'platform_bed': {
      // Base platform, headboard, mattress, folded duvet, 4 pillows
      const platform = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.24, 2.15), primaryMat);
      platform.position.set(0, 0.14, 0);
      group.add(platform);

      const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.98, 1.05, 0.14), primaryMat);
      headboard.position.set(0, 0.525, -1.03);
      group.add(headboard);

      const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 2.0), creamMat);
      mattress.position.set(0, 0.36, 0.04);
      group.add(mattress);

      const duvet = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.08, 1.38), primaryMat);
      duvet.position.set(0, 0.45, 0.36);
      group.add(duvet);

      // 4 layered pillows
      [-0.45, 0.45].forEach((x) => {
        const backP = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.16), creamMat);
        backP.position.set(x, 0.56, -0.8);
        backP.rotation.x = 0.25;
        group.add(backP);

        const frontP = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.14), linenMat);
        frontP.position.set(x, 0.53, -0.64);
        frontP.rotation.x = 0.35;
        group.add(frontP);
      });
      break;
    }

    case 'nightstand_walnut': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.45), primaryMat);
      body.position.set(0, 0.33, 0);
      group.add(body);

      [0.43, 0.24].forEach((y) => {
        const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.025), primaryMat);
        drawer.position.set(0, y, 0.225);
        group.add(drawer);

        const pull = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 0.02), brassMat);
        pull.position.set(0, y, 0.245);
        group.add(pull);
      });

      const legGeo = new THREE.CylinderGeometry(0.018, 0.014, 0.12, 10);
      [
        [-0.23, 0.06, -0.18],
        [0.23, 0.06, -0.18],
        [-0.23, 0.06, 0.18],
        [0.23, 0.06, 0.18],
      ].forEach(([x, y, z]) => {
        const leg = new THREE.Mesh(legGeo, primaryMat);
        leg.position.set(x, y, z);
        group.add(leg);
      });
      break;
    }

    case 'wardrobe_oak': {
      const carcass = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.18, 0.62), primaryMat);
      carcass.position.set(0, 1.15, 0);
      group.add(carcass);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.06, 0.58), walnutMat);
      plinth.position.set(0, 0.03, 0);
      group.add(plinth);

      [-0.59, 0, 0.59].forEach((x) => {
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.57, 2.1, 0.025), primaryMat);
        door.position.set(x, 1.15, 0.315);
        group.add(door);

        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.36, 0.024), brassMat);
        handle.position.set(x + 0.22, 1.1, 0.335);
        group.add(handle);
      });
      break;
    }

    case 'kitchen_island': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.85, 0.94), oakMat);
      base.position.set(0, 0.425, 0);
      group.add(base);

      const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 1.0), primaryMat);
      counterTop.position.set(0, 0.885, 0);
      group.add(counterTop);

      // Waterfall side slabs
      [-1.075, 1.075].forEach((x) => {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.88, 1.0), primaryMat);
        slab.position.set(x, 0.44, 0);
        group.add(slab);
      });

      // Sink recess + brass faucet
      const sink = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.42), steelMat);
      sink.position.set(-0.3, 0.92, -0.05);
      group.add(sink);

      const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.28, 10), brassMat);
      faucetStem.position.set(-0.3, 1.06, -0.28);
      group.add(faucetStem);

      const faucetSpout = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.16), brassMat);
      faucetSpout.position.set(-0.3, 1.19, -0.21);
      group.add(faucetSpout);
      break;
    }

    case 'kitchen_cabinet': {
      // Lower cabinets, countertop, backsplash, upper cabinets, tall side pantry
      const lower = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.86, 0.62), primaryMat);
      lower.position.set(-0.4, 0.43, 0);
      group.add(lower);

      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.045, 0.65), travertineMat);
      counter.position.set(-0.4, 0.88, 0.01);
      group.add(counter);

      const backsplash = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.62, 0.03), creamMat);
      backsplash.position.set(-0.4, 1.21, -0.29);
      group.add(backsplash);

      const upper = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.78, 0.36), primaryMat);
      upper.position.set(-0.4, 1.9, -0.13);
      group.add(upper);

      const tallPantry = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.28, 0.64), oakMat);
      tallPantry.position.set(1.11, 1.14, 0);
      group.add(tallPantry);

      // Hardware pulls
      [-1.1, -0.4, 0.3].forEach((x) => {
        const pull = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.02), steelMat);
        pull.position.set(x, 0.72, 0.32);
        group.add(pull);
      });
      break;
    }

    case 'bar_stool': {
      const legGeo = new THREE.CylinderGeometry(0.014, 0.012, 0.66, 10);
      [
        [-0.18, 0.33, -0.18],
        [0.18, 0.33, -0.18],
        [-0.18, 0.33, 0.18],
        [0.18, 0.33, 0.18],
      ].forEach(([x, y, z]) => {
        const leg = new THREE.Mesh(legGeo, steelMat);
        leg.position.set(x, y, z);
        group.add(leg);
      });

      const footrest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.36), steelMat);
      footrest.position.set(0, 0.24, 0);
      group.add(footrest);

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.4), primaryMat);
      seat.position.set(0, 0.68, 0);
      group.add(seat);

      const back = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.045), primaryMat);
      back.position.set(0, 0.82, -0.18);
      group.add(back);
      break;
    }

    case 'office_desk': {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.045, 0.8), primaryMat);
      top.position.set(0, 0.728, 0);
      group.add(top);

      const drawerUnit = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.68), primaryMat);
      drawerUnit.position.set(0.56, 0.42, 0);
      group.add(drawerUnit);

      // Steel/Wood legs on left and under drawer
      [
        [-0.76, 0.355, -0.32],
        [-0.76, 0.355, 0.32],
      ].forEach(([x, y, z]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.71, 0.045), steelMat);
        leg.position.set(x, y, z);
        group.add(leg);
      });

      // Laptop + leather desk pad detail
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.008, 0.34), walnutMat);
      pad.position.set(-0.1, 0.755, 0.08);
      group.add(pad);

      const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.22), steelMat);
      laptopBase.position.set(-0.1, 0.765, 0.06);
      group.add(laptopBase);

      const laptopScreen = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.21, 0.01), steelMat);
      laptopScreen.position.set(-0.1, 0.865, -0.05);
      laptopScreen.rotation.x = -0.18;
      group.add(laptopScreen);
      break;
    }

    case 'office_chair': {
      // 5-star swivel base + cylinder + ribbed seat + backrest + chrome arms
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.34, 12), steelMat);
      stem.position.set(0, 0.24, 0);
      group.add(stem);

      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.3), steelMat);
        arm.position.set(Math.sin(angle) * 0.15, 0.06, Math.cos(angle) * 0.15);
        arm.rotation.y = angle;
        group.add(arm);
      }

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.5), primaryMat);
      seat.position.set(0, 0.45, 0);
      group.add(seat);

      const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.5, 0.08), primaryMat);
      back.position.set(0, 0.72, -0.22);
      back.rotation.x = -0.1;
      group.add(back);

      [-0.28, 0.28].forEach((x) => {
        const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.36), steelMat);
        armrest.position.set(x, 0.58, -0.02);
        group.add(armrest);
      });
      break;
    }

    case 'bookshelf_oak': {
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.1, 0.025), primaryMat);
      back.position.set(0, 1.075, -0.175);
      group.add(back);

      [-0.73, 0.73].forEach((x) => {
        const side = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.15, 0.38), primaryMat);
        side.position.set(x, 1.075, 0);
        group.add(side);
      });

      [0.06, 0.52, 0.98, 1.44, 1.9, 2.13].forEach((y) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.03, 0.37), primaryMat);
        shelf.position.set(0, y, 0);
        group.add(shelf);
      });

      // Decorative book stacks
      const bookColors = ['#D4CFC5', '#526356', '#8B6F56', '#2E2D2A'];
      [0.54, 1.0, 1.46].forEach((shelfY, idx) => {
        for (let b = 0; b < 4; b++) {
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(0.04, 0.24 + (b % 2) * 0.04, 0.22),
            new THREE.MeshStandardMaterial({ color: bookColors[(b + idx) % bookColors.length], roughness: 0.75 }),
          );
          book.position.set(-0.45 + idx * 0.25 + b * 0.048, shelfY + 0.14, 0.02);
          group.add(book);
        }
      });
      break;
    }

    case 'pendant_lamp': {
      // Ceiling rose, braided cord, brass frame, glowing alabaster dome + PointLight
      const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), primaryMat);
      rose.position.set(0, 0.635, 0);
      group.add(rose);

      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.4, 8), steelMat);
      cord.position.set(0, 0.43, 0);
      group.add(cord);

      const shadeMat = new THREE.MeshStandardMaterial({
        color: '#F5EFE4',
        emissive: new THREE.Color('#FFD9A0'),
        emissiveIntensity: lightEnabled ? 0.75 : 0.05,
        roughness: 0.45,
      });
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.25, 0.28, 24), shadeMat);
      shade.position.set(0, 0.14, 0);
      shade.userData.isEmissiveShade = true;
      group.add(shade);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.012, 8, 28), primaryMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.02, 0);
      group.add(ring);

      if (lightEnabled) {
        const pt = new THREE.PointLight('#FFE2B3', 2.2, 6.5, 1.8);
        pt.position.set(0, -0.05, 0);
        pt.userData.isFixtureLight = true;
        group.add(pt);
      }
      break;
    }

    case 'floor_lamp': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.04, 20), travertineMat);
      base.position.set(0, 0.02, 0);
      group.add(base);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 1.35, 12), primaryMat);
      stem.position.set(0, 0.7, 0);
      group.add(stem);

      const shadeMat = new THREE.MeshStandardMaterial({
        color: '#F6F1E7',
        emissive: new THREE.Color('#FFD59E'),
        emissiveIntensity: lightEnabled ? 0.7 : 0.04,
        roughness: 0.7,
        side: THREE.DoubleSide,
      });
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 0.28, 24, 1, true), shadeMat);
      shade.position.set(0, 1.44, 0);
      shade.userData.isEmissiveShade = true;
      group.add(shade);

      if (lightEnabled) {
        const pt = new THREE.PointLight('#FFDFB0', 1.8, 5.5, 1.8);
        pt.position.set(0, 1.38, 0);
        pt.userData.isFixtureLight = true;
        group.add(pt);
      }
      break;
    }

    case 'desk_lamp': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.025, 16), primaryMat);
      base.position.set(0, 0.0125, 0);
      group.add(base);

      const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.32, 10), primaryMat);
      arm1.position.set(0, 0.17, -0.02);
      arm1.rotation.x = -0.15;
      group.add(arm1);

      const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 10), primaryMat);
      arm2.position.set(0, 0.36, 0.03);
      arm2.rotation.x = 0.7;
      group.add(arm2);

      const head = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.11, 16), primaryMat);
      head.position.set(0, 0.38, 0.12);
      head.rotation.x = 0.5;
      group.add(head);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 12, 12),
        new THREE.MeshStandardMaterial({
          color: '#FFF4DE',
          emissive: new THREE.Color('#FFD494'),
          emissiveIntensity: lightEnabled ? 1.2 : 0.05,
        }),
      );
      bulb.position.set(0, 0.35, 0.14);
      bulb.userData.isEmissiveShade = true;
      group.add(bulb);

      if (lightEnabled) {
        const pt = new THREE.PointLight('#FFE3B8', 1.3, 3.2, 2);
        pt.position.set(0, 0.32, 0.14);
        pt.userData.isFixtureLight = true;
        group.add(pt);
      }
      break;
    }

    case 'wall_sconce': {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16), primaryMat);
      plate.rotation.x = Math.PI / 2;
      plate.position.set(0, 0.16, 0.01);
      group.add(plate);

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 10), primaryMat);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(0, 0.16, 0.18);
      group.add(arm);

      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.08, 18), primaryMat);
      shade.position.set(0, 0.14, 0.34);
      group.add(shade);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 12, 12),
        new THREE.MeshStandardMaterial({
          color: '#FFF3DA',
          emissive: new THREE.Color('#FFCF8B'),
          emissiveIntensity: lightEnabled ? 1.2 : 0.05,
        }),
      );
      bulb.position.set(0, 0.09, 0.34);
      bulb.userData.isEmissiveShade = true;
      group.add(bulb);

      if (lightEnabled) {
        const pt = new THREE.PointLight('#FFDFA8', 1.1, 3.8, 2);
        pt.position.set(0, 0.06, 0.34);
        pt.userData.isFixtureLight = true;
        group.add(pt);
      }
      break;
    }

    case 'olive_plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.42, 20), primaryMat);
      pot.position.set(0, 0.21, 0);
      group.add(pot);

      const soil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16),
        new THREE.MeshStandardMaterial({ color: '#4A3B31', roughness: 0.95 }),
      );
      soil.position.set(0, 0.41, 0);
      group.add(soil);

      const trunkMat = new THREE.MeshStandardMaterial({ color: '#6E5A47', roughness: 0.9 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.95, 10), trunkMat);
      trunk.position.set(0, 0.85, 0);
      group.add(trunk);

      const leafMat = new THREE.MeshStandardMaterial({ color: '#5F7159', roughness: 0.82 });
      const leafClusters = [
        [0, 1.48, 0, 0.26],
        [-0.18, 1.32, 0.12, 0.2],
        [0.19, 1.36, -0.1, 0.21],
        [0.08, 1.24, 0.18, 0.17],
        [-0.12, 1.56, -0.12, 0.18],
      ];
      leafClusters.forEach(([x, y, z, r]) => {
        const foliage = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
        foliage.position.set(x, y, z);
        group.add(foliage);
      });
      break;
    }

    case 'wool_rug': {
      const rug = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.022, 2.0), primaryMat);
      rug.position.set(0, 0.011, 0);
      group.add(rug);

      const border = new THREE.Mesh(
        new THREE.BoxGeometry(2.84, 0.012, 2.04),
        new THREE.MeshStandardMaterial({ color: primaryOpt.secondaryColor || '#C7BDAB', roughness: 0.95 }),
      );
      border.position.set(0, 0.006, 0);
      group.add(border);
      break;
    }

    case 'wall_art': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.05), primaryMat);
      frame.position.set(0, 0, 0);
      group.add(frame);

      const canvasBase = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 1.3, 0.02),
        new THREE.MeshStandardMaterial({ color: '#EFEAE0', roughness: 0.9 }),
      );
      canvasBase.position.set(0, 0, 0.02);
      group.add(canvasBase);

      const relief1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.58, 0.025),
        new THREE.MeshStandardMaterial({ color: '#D7CFC1', roughness: 0.88 }),
      );
      relief1.position.set(-0.18, 0.14, 0.032);
      group.add(relief1);

      const relief2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 0.025, 24),
        new THREE.MeshStandardMaterial({ color: '#2F302D', roughness: 0.78 }),
      );
      relief2.rotation.x = Math.PI / 2;
      relief2.position.set(0.22, -0.22, 0.032);
      group.add(relief2);
      break;
    }

    case 'ceramic_plinth': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.44), primaryMat);
      plinth.position.set(0, 0.28, 0);
      group.add(plinth);

      // Lathe sculpted ceramic vase
      const points = [
        new THREE.Vector2(0.05, 0),
        new THREE.Vector2(0.11, 0.08),
        new THREE.Vector2(0.12, 0.18),
        new THREE.Vector2(0.06, 0.28),
        new THREE.Vector2(0.07, 0.32),
      ];
      const vaseGeo = new THREE.LatheGeometry(points, 20);
      const vase = new THREE.Mesh(
        vaseGeo,
        new THREE.MeshStandardMaterial({ color: '#DDD5C7', roughness: 0.68 }),
      );
      vase.position.set(0, 0.56, 0);
      group.add(vase);
      break;
    }
  }

  enableShadows(group);
  return group;
}
