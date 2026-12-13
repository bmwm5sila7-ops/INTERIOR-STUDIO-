import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CATALOG_MAP, MATERIAL_MAP, MATERIALS } from '../data/catalog';
import type {
  CameraMode,
  DesignVariant,
  LightingMood,
  MaterialOption,
  PlacedItem,
  StudioViewMode,
  TransformMode,
} from '../types/studio';
import { buildFurnitureGroup } from './furnitureFactory';
import { getProceduralTexture } from './proceduralTextures';

export interface SceneManagerCallbacks {
  onSelectItem: (instanceId: string | null) => void;
  onTransformCommit: (
    variantId: 'A' | 'B',
    instanceId: string,
    patch: { position: { x: number; y: number; z: number }; rotationY: number; scale: number },
  ) => void;
  onContextLost?: (lost: boolean) => void;
}

interface VariantSceneBundle {
  variantId: 'A' | 'B';
  scene: THREE.Scene;
  roomGroup: THREE.Group;
  itemsGroup: THREE.Group;
  selectionRing: THREE.Mesh;
  gridHelper: THREE.GridHelper;
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  fillLight: THREE.DirectionalLight;
  itemMeshes: Map<string, THREE.Group>;
  lastSignature: string;
}

const BG_COLOR = new THREE.Color('#F2EFE8');

export class StudioSceneManager {
  private container: HTMLElement;
  private callbacks: SceneManagerCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private envTexture: THREE.Texture;

  private perspCamera: THREE.PerspectiveCamera;
  private orthoCamera: THREE.OrthographicCamera;
  private activeCamera: THREE.Camera;
  private orbitControls: OrbitControls;
  private transformControls: TransformControls;

  private bundleA: VariantSceneBundle;
  private bundleB: VariantSceneBundle;
  private activeVariantId: 'A' | 'B' = 'A';
  private viewMode: StudioViewMode = 'single';
  private cameraMode: CameraMode = '3d';
  private transformMode: TransformMode = 'translate';
  private selectedInstanceId: string | null = null;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private isDraggingGizmo = false;

  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private disposed = false;

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: SceneManagerCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = StudioSceneManager.detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(BG_COLOR, 1);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Studio PMREM reflection environment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Cameras
    this.perspCamera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    this.perspCamera.position.set(5.8, 4.4, 6.2);

    const frustum = 9.5;
    const aspect = width / height;
    this.orthoCamera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      50,
    );
    this.orthoCamera.position.set(0, 14, 0);
    this.orthoCamera.up.set(0, 0, -1);
    this.orthoCamera.lookAt(0, 0, 0);

    this.activeCamera = this.perspCamera;

    // OrbitControls
    this.orbitControls = new OrbitControls(this.perspCamera, this.renderer.domElement);
    this.orbitControls.enableDamping = !this.isSoftwareGl;
    this.orbitControls.dampingFactor = 0.06;
    this.orbitControls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.orbitControls.minDistance = 2.4;
    this.orbitControls.maxDistance = 16;
    this.orbitControls.target.set(0, 0.75, -0.2);
    this.orbitControls.addEventListener('change', () => this.requestRender());

    // TransformControls
    this.transformControls = new TransformControls(this.perspCamera, this.renderer.domElement);
    this.transformControls.setSize(0.75);
    this.transformControls.addEventListener('dragging-changed', (ev) => {
      const dragging = Boolean(ev.value);
      this.isDraggingGizmo = dragging;
      this.orbitControls.enabled = !dragging;
      if (!dragging) {
        this.commitActiveObjectTransform();
      }
      this.requestRender();
    });

    this.transformControls.addEventListener('objectChange', () => {
      const obj = this.transformControls.object;
      if (!obj) return;
      const catalogId = obj.userData.catalogId as string | undefined;
      const catalog = catalogId ? CATALOG_MAP.get(catalogId) : undefined;
      const bundle = this.getActiveBundle();

      // Constrain floor items to floor plane and keep inside room bounds
      if (catalog?.mountType !== 'wall' && catalog?.mountType !== 'ceiling') {
        obj.position.y = catalog?.defaultElevation ?? 0;
      } else {
        obj.position.y = THREE.MathUtils.clamp(obj.position.y, 0.2, 2.8);
      }

      // Uniform scale clamping when scaling
      if (this.transformMode === 'scale') {
        const avgScale = THREE.MathUtils.clamp(
          (obj.scale.x + obj.scale.y + obj.scale.z) / 3,
          0.6,
          1.6,
        );
        obj.scale.setScalar(avgScale);
      }

      // Keep selection ring synced
      bundle.selectionRing.position.set(obj.position.x, 0.018, obj.position.z);
      this.requestRender();
    });

    this.transformControls.addEventListener('change', () => this.requestRender());

    // Create two independent scenes for Variant A and Variant B
    this.bundleA = this.createBundle('A');
    this.bundleB = this.createBundle('B');
    this.bundleA.scene.add(this.transformControls.getHelper());
    this.configureTransformAxes(null);

    // Events
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.bundleA.scene, this.perspCamera);
    }

    this.requestRender();
  }

  private static detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private createBundle(variantId: 'A' | 'B'): VariantSceneBundle {
    const scene = new THREE.Scene();
    scene.background = BG_COLOR.clone();
    scene.fog = new THREE.Fog(BG_COLOR, 14, 34);
    scene.environment = this.envTexture;

    const hemiLight = new THREE.HemisphereLight('#F3F7FF', '#D6CBB8', 0.72);
    hemiLight.position.set(0, 8, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3E0', 1.45);
    keyLight.position.set(6, 8.5, 5.5);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#DCE7F5', 0.45);
    fillLight.position.set(-6, 5, -4);
    scene.add(fillLight);

    const roomGroup = new THREE.Group();
    const itemsGroup = new THREE.Group();
    scene.add(roomGroup);
    scene.add(itemsGroup);

    // Subtle selection indicator ring
    const ringGeo = new THREE.RingGeometry(0.45, 0.51, 40);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#2D4A3E',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const selectionRing = new THREE.Mesh(ringGeo, ringMat);
    selectionRing.visible = false;
    selectionRing.position.y = 0.018;
    scene.add(selectionRing);

    const gridHelper = new THREE.GridHelper(12, 24, '#C2BCB0', '#DFDAD0');
    gridHelper.position.y = 0.008;
    gridHelper.visible = false;
    scene.add(gridHelper);

    return {
      variantId,
      scene,
      roomGroup,
      itemsGroup,
      selectionRing,
      gridHelper,
      keyLight,
      hemiLight,
      fillLight,
      itemMeshes: new Map(),
      lastSignature: '',
    };
  }

  private getActiveBundle(): VariantSceneBundle {
    return this.activeVariantId === 'A' ? this.bundleA : this.bundleB;
  }

  public syncVariant(variant: DesignVariant): void {
    const bundle = variant.id === 'A' ? this.bundleA : this.bundleB;
    const roomSig = `${variant.roomDimensions.width}_${variant.roomDimensions.depth}_${variant.roomDimensions.height}_${variant.wallMaterialId}_${variant.floorMaterialId}`;
    if (bundle.lastSignature !== roomSig) {
      this.rebuildRoom(bundle, variant);
      bundle.lastSignature = roomSig;
    }

    this.applyLightingMood(bundle, variant.lightingMood);
    this.syncItems(bundle, variant.items);
    this.refreshSelectionAttachment();
    this.requestRender();
  }

  private rebuildRoom(bundle: VariantSceneBundle, variant: DesignVariant): void {
    // Clear existing room meshes cleanly
    while (bundle.roomGroup.children.length > 0) {
      const child = bundle.roomGroup.children.pop()!;
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry?.dispose();
          const mat = (obj as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
    }

    const { width, depth, height } = variant.roomDimensions;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const floorMatOpt: MaterialOption =
      MATERIAL_MAP.get(variant.floorMaterialId) ||
      MATERIALS.find((m) => m.group === 'floor')!;
    const wallMatOpt: MaterialOption =
      MATERIAL_MAP.get(variant.wallMaterialId) ||
      MATERIALS.find((m) => m.group === 'wall')!;

    const floorTex = getProceduralTexture(
      floorMatOpt,
      Math.max(2, Math.round(width / 1.4)),
      Math.max(2, Math.round(depth / 1.4)),
      maxAniso,
    );
    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(floorMatOpt.color),
      map: floorTex,
      roughness: floorMatOpt.roughness,
      metalness: floorMatOpt.metalness,
    });

    const wallTex = getProceduralTexture(wallMatOpt, 2, 1.5, maxAniso);
    const wallMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(wallMatOpt.color),
      map: wallTex,
      roughness: wallMatOpt.roughness,
      metalness: wallMatOpt.metalness,
    });

    const trimMat = new THREE.MeshStandardMaterial({
      color: '#EAE6DD',
      roughness: 0.72,
    });

    const slabMat = new THREE.MeshStandardMaterial({
      color: '#D8D3C8',
      roughness: 0.85,
    });

    // Architectural base slab under floor
    const slab = new THREE.Mesh(new THREE.BoxGeometry(width + 0.36, 0.14, depth + 0.36), slabMat);
    slab.position.set(0, -0.075, 0);
    slab.receiveShadow = true;
    bundle.roomGroup.add(slab);

    // Floor surface
    const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.02, depth), floorMat);
    floor.position.set(0, -0.01, 0);
    floor.receiveShadow = true;
    floor.userData.isFloor = true;
    bundle.roomGroup.add(floor);

    const wallThick = 0.14;

    // Back wall (-Z)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(width + wallThick, height, wallThick), wallMat);
    backWall.position.set(-wallThick / 2, height / 2, -depth / 2 - wallThick / 2);
    backWall.receiveShadow = true;
    backWall.castShadow = true;
    bundle.roomGroup.add(backWall);

    // Left wall (-X) with architectural window opening
    const winW = Math.min(2.2, depth * 0.48);
    const winH = Math.min(1.9, height * 0.62);
    const winBottom = 0.55;
    const winTop = winBottom + winH;
    const sideSegD = (depth - winW) / 2;

    // Left wall front & back piers
    [-depth / 2 + sideSegD / 2, depth / 2 - sideSegD / 2].forEach((zPos) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(wallThick, height, sideSegD), wallMat);
      pier.position.set(-width / 2 - wallThick / 2, height / 2, zPos);
      pier.receiveShadow = true;
      pier.castShadow = true;
      bundle.roomGroup.add(pier);
    });

    // Under window apron
    const apron = new THREE.Mesh(new THREE.BoxGeometry(wallThick, winBottom, winW), wallMat);
    apron.position.set(-width / 2 - wallThick / 2, winBottom / 2, 0);
    apron.receiveShadow = true;
    bundle.roomGroup.add(apron);

    // Above window header
    const headerH = height - winTop;
    if (headerH > 0.05) {
      const header = new THREE.Mesh(new THREE.BoxGeometry(wallThick, headerH, winW), wallMat);
      header.position.set(-width / 2 - wallThick / 2, winTop + headerH / 2, 0);
      header.receiveShadow = true;
      bundle.roomGroup.add(header);
    }

    // Steel window frame + mullions + glass pane
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#252523',
      roughness: 0.42,
      metalness: 0.65,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#EDF4F8',
      roughness: 0.08,
      metalness: 0,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });

    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.015, winH, winW), glassMat);
    glass.position.set(-width / 2 - wallThick / 2, winBottom + winH / 2, 0);
    bundle.roomGroup.add(glass);

    // Vertical mullions
    [-winW / 2, 0, winW / 2].forEach((zOff) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, winH, 0.035), frameMat);
      bar.position.set(-width / 2 - wallThick / 2, winBottom + winH / 2, zOff);
      bundle.roomGroup.add(bar);
    });

    // Horizontal mullions
    [winBottom, winBottom + winH * 0.5, winTop].forEach((yPos) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, winW), frameMat);
      bar.position.set(-width / 2 - wallThick / 2, yPos, 0);
      bundle.roomGroup.add(bar);
    });

    // Baseboard moldings
    const backBase = new THREE.Mesh(new THREE.BoxGeometry(width, 0.09, 0.025), trimMat);
    backBase.position.set(0, 0.045, -depth / 2 + 0.012);
    bundle.roomGroup.add(backBase);

    const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.09, depth), trimMat);
    leftBase.position.set(-width / 2 + 0.012, 0.045, 0);
    bundle.roomGroup.add(leftBase);
  }

  private applyLightingMood(bundle: VariantSceneBundle, mood: LightingMood): void {
    if (mood === 'morning') {
      bundle.keyLight.color.set('#FFF2DD');
      bundle.keyLight.intensity = 1.5;
      bundle.keyLight.position.set(6, 7.5, 5.5);
      bundle.hemiLight.color.set('#F5F8FF');
      bundle.hemiLight.groundColor.set('#D6CBB8');
      bundle.hemiLight.intensity = 0.78;
      bundle.fillLight.intensity = 0.45;
    } else if (mood === 'daylight') {
      bundle.keyLight.color.set('#FFFFFF');
      bundle.keyLight.intensity = 1.65;
      bundle.keyLight.position.set(4, 10, 4);
      bundle.hemiLight.color.set('#FFFFFF');
      bundle.hemiLight.groundColor.set('#DDD6CA');
      bundle.hemiLight.intensity = 0.9;
      bundle.fillLight.intensity = 0.55;
    } else {
      // evening
      bundle.keyLight.color.set('#FFD4A3');
      bundle.keyLight.intensity = 0.75;
      bundle.keyLight.position.set(-5, 6, 4);
      bundle.hemiLight.color.set('#9DB0CA');
      bundle.hemiLight.groundColor.set('#5C4B3B');
      bundle.hemiLight.intensity = 0.42;
      bundle.fillLight.intensity = 0.28;
    }
  }

  private syncItems(bundle: VariantSceneBundle, items: PlacedItem[]): void {
    const incomingIds = new Set(items.map((i) => i.instanceId));

    // Remove deleted items
    bundle.itemMeshes.forEach((group, id) => {
      if (!incomingIds.has(id)) {
        if (this.transformControls.object === group) {
          this.transformControls.detach();
        }
        bundle.itemsGroup.remove(group);
        this.disposeObject(group);
        bundle.itemMeshes.delete(id);
      }
    });

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Add or update items
    for (const item of items) {
      const catalog = CATALOG_MAP.get(item.catalogId);
      if (!catalog) continue;

      const lightOn = item.lightEnabled !== false;
      const sig = `${item.catalogId}_${item.materialId}_${lightOn ? '1' : '0'}`;
      let meshGroup = bundle.itemMeshes.get(item.instanceId);

      if (!meshGroup || meshGroup.userData.buildSignature !== sig) {
        if (meshGroup) {
          if (this.transformControls.object === meshGroup) {
            this.transformControls.detach();
          }
          bundle.itemsGroup.remove(meshGroup);
          this.disposeObject(meshGroup);
        }
        meshGroup = buildFurnitureGroup(catalog, item.materialId, lightOn, maxAniso);
        meshGroup.userData.instanceId = item.instanceId;
        meshGroup.userData.catalogId = item.catalogId;
        meshGroup.userData.buildSignature = sig;
        bundle.itemsGroup.add(meshGroup);
        bundle.itemMeshes.set(item.instanceId, meshGroup);
      }

      // Skip overwriting active dragged object transform
      if (!this.isDraggingGizmo || this.transformControls.object !== meshGroup) {
        meshGroup.position.set(item.position.x, item.position.y, item.position.z);
        meshGroup.rotation.set(0, item.rotationY, 0);
        meshGroup.scale.setScalar(item.scale);
      }
    }
  }

  private disposeObject(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        (child as THREE.Mesh).geometry?.dispose();
        const mat = (child as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      }
    });
  }

  public setActiveVariant(variantId: 'A' | 'B'): void {
    if (this.activeVariantId === variantId) return;
    this.activeVariantId = variantId;
    this.transformControls.detach();
    const activeBundle = this.getActiveBundle();
    activeBundle.scene.add(this.transformControls.getHelper());
    this.selectedInstanceId = null;
    this.bundleA.selectionRing.visible = false;
    this.bundleB.selectionRing.visible = false;
    this.requestRender();
  }

  public setViewMode(mode: StudioViewMode): void {
    this.viewMode = mode;
    this.handleResize();
    this.requestRender();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    if (mode === 'top') {
      this.activeCamera = this.orthoCamera;
      this.orbitControls.object = this.orthoCamera;
      this.orbitControls.enableRotate = false;
      this.orbitControls.target.set(0, 0, 0);
      this.orthoCamera.position.set(0, 14, 0);
      this.orthoCamera.zoom = 1;
      this.orthoCamera.updateProjectionMatrix();
      this.bundleA.gridHelper.visible = true;
      this.bundleB.gridHelper.visible = true;
    } else {
      this.activeCamera = this.perspCamera;
      this.orbitControls.object = this.perspCamera;
      this.orbitControls.enableRotate = true;
      this.orbitControls.target.set(0, 0.75, -0.2);
      this.perspCamera.position.set(5.8, 4.4, 6.2);
      this.bundleA.gridHelper.visible = false;
      this.bundleB.gridHelper.visible = false;
    }

    this.transformControls.camera = this.activeCamera;
    this.orbitControls.update();
    this.requestRender();
  }

  public resetCamera(): void {
    this.setCameraMode(this.cameraMode);
  }

  public setTransformMode(mode: TransformMode): void {
    this.transformMode = mode;
    this.transformControls.setMode(mode);
    const obj = this.transformControls.object || null;
    this.configureTransformAxes(obj);
    this.requestRender();
  }

  public setSelectedItem(instanceId: string | null): void {
    this.selectedInstanceId = instanceId;
    this.refreshSelectionAttachment();
    this.requestRender();
  }

  private refreshSelectionAttachment(): void {
    const bundle = this.getActiveBundle();
    this.bundleA.selectionRing.visible = false;
    this.bundleB.selectionRing.visible = false;

    if (!this.selectedInstanceId) {
      this.transformControls.detach();
      return;
    }

    const obj = bundle.itemMeshes.get(this.selectedInstanceId);
    if (!obj) {
      this.transformControls.detach();
      return;
    }

    this.transformControls.attach(obj);
    this.configureTransformAxes(obj);

    const catalog = CATALOG_MAP.get(obj.userData.catalogId);
    const radius = catalog
      ? Math.max(catalog.dimensions.width, catalog.dimensions.depth) * 0.58 * obj.scale.x
      : 0.7;
    bundle.selectionRing.scale.setScalar(Math.max(0.6, radius * 2));
    bundle.selectionRing.position.set(obj.position.x, 0.018, obj.position.z);
    bundle.selectionRing.visible = true;
  }

  private configureTransformAxes(obj: THREE.Object3D | null): void {
    if (this.transformMode === 'translate') {
      const catalog = obj ? CATALOG_MAP.get(obj.userData.catalogId) : undefined;
      const allowY = catalog?.mountType === 'wall' || catalog?.mountType === 'ceiling';
      this.transformControls.showX = true;
      this.transformControls.showY = Boolean(allowY);
      this.transformControls.showZ = true;
    } else if (this.transformMode === 'rotate') {
      this.transformControls.showX = false;
      this.transformControls.showY = true;
      this.transformControls.showZ = false;
    } else {
      this.transformControls.showX = true;
      this.transformControls.showY = true;
      this.transformControls.showZ = true;
    }
  }

  private commitActiveObjectTransform(): void {
    const obj = this.transformControls.object;
    if (!obj) return;
    const instanceId = obj.userData.instanceId as string | undefined;
    if (!instanceId) return;

    this.callbacks.onTransformCommit(this.activeVariantId, instanceId, {
      position: {
        x: Number(obj.position.x.toFixed(2)),
        y: Number(obj.position.y.toFixed(2)),
        z: Number(obj.position.z.toFixed(2)),
      },
      rotationY: Number(obj.rotation.y.toFixed(3)),
      scale: Number(obj.scale.x.toFixed(2)),
    });
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.isDraggingGizmo) return;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6) return; // Was an orbit drag, not a click

    const rect = this.renderer.domElement.getBoundingClientRect();
    let localX = e.clientX - rect.left;
    let viewportWidth = rect.width;

    // In compare mode, detect which half was clicked
    if (this.viewMode === 'compare') {
      const half = rect.width / 2;
      if (localX > half) {
        if (this.activeVariantId !== 'B') return; // Click only active variant or let user switch via UI
        localX -= half;
      } else if (this.activeVariantId !== 'A') {
        return;
      }
      viewportWidth = half;
    }

    this.pointer.x = (localX / viewportWidth) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.activeCamera);
    const bundle = this.getActiveBundle();
    const roots = Array.from(bundle.itemMeshes.values());
    const hits = this.raycaster.intersectObjects(roots, true);

    if (hits.length > 0) {
      let curr: THREE.Object3D | null = hits[0].object;
      while (curr && !curr.userData.instanceId) {
        curr = curr.parent;
      }
      if (curr?.userData.instanceId) {
        const id = curr.userData.instanceId as string;
        this.setSelectedItem(id);
        this.callbacks.onSelectItem(id);
        return;
      }
    }

    this.setSelectedItem(null);
    this.callbacks.onSelectItem(null);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLost?.(false);
    this.requestRender();
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 280);
    const height = Math.max(this.container.clientHeight, 260);

    this.renderer.setSize(width, height);
    const viewW = this.viewMode === 'compare' ? width / 2 : width;
    const aspect = viewW / height;

    this.perspCamera.aspect = aspect;
    this.perspCamera.updateProjectionMatrix();

    const frustum = 9.5;
    this.orthoCamera.left = (-frustum * aspect) / 2;
    this.orthoCamera.right = (frustum * aspect) / 2;
    this.orthoCamera.top = frustum / 2;
    this.orthoCamera.bottom = -frustum / 2;
    this.orthoCamera.updateProjectionMatrix();

    this.requestRender();
  }

  private renderScene(): void {
    const width = Math.max(this.container.clientWidth, 280);
    const height = Math.max(this.container.clientHeight, 260);
    const gizmo = this.transformControls.getHelper();

    if (this.viewMode === 'compare') {
      const halfW = Math.floor(width / 2);
      this.renderer.setScissorTest(true);

      // Left viewport: Variant A
      gizmo.visible = this.activeVariantId === 'A' && Boolean(this.transformControls.object);
      this.renderer.setViewport(0, 0, halfW, height);
      this.renderer.setScissor(0, 0, halfW, height);
      this.renderer.render(this.bundleA.scene, this.activeCamera);

      // Right viewport: Variant B
      gizmo.visible = this.activeVariantId === 'B' && Boolean(this.transformControls.object);
      this.renderer.setViewport(halfW, 0, width - halfW, height);
      this.renderer.setScissor(halfW, 0, width - halfW, height);
      this.renderer.render(this.bundleB.scene, this.activeCamera);

      this.renderer.setScissorTest(false);
    } else {
      gizmo.visible = Boolean(this.transformControls.object);
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, width, height);
      const bundle = this.getActiveBundle();
      this.renderer.render(bundle.scene, this.activeCamera);
    }
  }

  public requestRender(): void {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;
      this.orbitControls.update();
      this.renderScene();
      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty) this.requestRender();
      };
      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  private afterDraw(cb: () => void): void {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        this.frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } catch {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  public exportPNG(): string {
    // Temporarily hide gizmo & selection ring for clean architectural render
    const gizmo = this.transformControls.getHelper();
    const prevGizmoVis = gizmo.visible;
    const prevRingA = this.bundleA.selectionRing.visible;
    const prevRingB = this.bundleB.selectionRing.visible;

    gizmo.visible = false;
    this.bundleA.selectionRing.visible = false;
    this.bundleB.selectionRing.visible = false;

    this.orbitControls.update();
    // Direct render bypassing helper visibility override inside renderScene
    const width = Math.max(this.container.clientWidth, 280);
    const height = Math.max(this.container.clientHeight, 260);
    if (this.viewMode === 'compare') {
      const halfW = Math.floor(width / 2);
      this.renderer.setScissorTest(true);
      this.renderer.setViewport(0, 0, halfW, height);
      this.renderer.setScissor(0, 0, halfW, height);
      this.renderer.render(this.bundleA.scene, this.activeCamera);
      this.renderer.setViewport(halfW, 0, width - halfW, height);
      this.renderer.setScissor(halfW, 0, width - halfW, height);
      this.renderer.render(this.bundleB.scene, this.activeCamera);
      this.renderer.setScissorTest(false);
    } else {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, width, height);
      this.renderer.render(this.getActiveBundle().scene, this.activeCamera);
    }

    const dataUrl = this.renderer.domElement.toDataURL('image/png');

    gizmo.visible = prevGizmoVis;
    this.bundleA.selectionRing.visible = prevRingA;
    this.bundleB.selectionRing.visible = prevRingB;
    this.requestRender();

    return dataUrl;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.transformControls.dispose();
    this.orbitControls.dispose();
    this.envTexture.dispose();

    [this.bundleA, this.bundleB].forEach((b) => {
      this.disposeObject(b.scene);
    });

    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
