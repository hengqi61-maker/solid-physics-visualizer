import React, { ChangeEvent, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Atom,
  Box,
  Braces,
  ChevronRight,
  FileUp,
  FlaskConical,
  Grid3X3,
  Hexagon,
  Lightbulb,
  Move3D,
  Network,
  Play,
  Sparkles,
  Waves,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './styles.css';

type LatticeKey = 'SC' | 'BCC' | 'FCC' | 'HCP' | 'Diamond' | 'NaCl';
type Mode = '观察' | '交互' | '练习';
type ViewMode = '球棍' | '硬球' | '点阵' | '晶胞';
type LayerKey = 'crystal' | 'primitive' | 'miller' | 'reciprocal' | 'brillouin' | 'diffraction' | 'materials';

type AtomSite = {
  element: string;
  position: [number, number, number];
  color: string;
  radius: number;
};

type LatticeDefinition = {
  key: LatticeKey;
  title: string;
  basis: AtomSite[];
  coordination: string;
  packing: string;
  examples: string;
  basisText: string;
  system: 'cubic' | 'hexagonal';
};

type VectorTriple = [THREE.Vector3, THREE.Vector3, THREE.Vector3];

const lattices: Record<LatticeKey, LatticeDefinition> = {
  SC: {
    key: 'SC',
    title: '简单立方 SC',
    system: 'cubic',
    basis: [{ element: 'A', position: [0, 0, 0], color: '#3b82f6', radius: 0.18 }],
    coordination: '6',
    packing: '0.52',
    examples: 'Po',
    basisText: '常规晶胞与原胞相同；原胞由 a1=a ex, a2=a ey, a3=a ez 张成',
  },
  BCC: {
    key: 'BCC',
    title: '体心立方 BCC',
    system: 'cubic',
    basis: [
      { element: 'A', position: [0, 0, 0], color: '#0f766e', radius: 0.17 },
      { element: 'A', position: [0.5, 0.5, 0.5], color: '#14b8a6', radius: 0.17 },
    ],
    coordination: '8',
    packing: '0.68',
    examples: 'α-Fe, W, Cr',
    basisText: '常规晶胞含角点与体心；可用体对角相关基矢张成体积 a^3/2 的原胞',
  },
  FCC: {
    key: 'FCC',
    title: '面心立方 FCC',
    system: 'cubic',
    basis: [
      { element: 'A', position: [0, 0, 0], color: '#7c3aed', radius: 0.16 },
      { element: 'A', position: [0, 0.5, 0.5], color: '#8b5cf6', radius: 0.16 },
      { element: 'A', position: [0.5, 0, 0.5], color: '#8b5cf6', radius: 0.16 },
      { element: 'A', position: [0.5, 0.5, 0], color: '#8b5cf6', radius: 0.16 },
    ],
    coordination: '12',
    packing: '0.74',
    examples: 'Cu, Al, Ni, Au',
    basisText: '常规晶胞含角点与六个面心；常用 FCC 原胞基矢沿面对角方向',
  },
  HCP: {
    key: 'HCP',
    title: '六方密堆 HCP',
    system: 'hexagonal',
    basis: [
      { element: 'A', position: [0, 0, 0], color: '#dc2626', radius: 0.16 },
      { element: 'A', position: [2 / 3, 1 / 3, 0.5], color: '#f97316', radius: 0.16 },
    ],
    coordination: '12',
    packing: '0.74',
    examples: 'Mg, Ti, Zn',
    basisText: '六方原胞中 a1 与 a2 夹角 120°，a3 沿 c 轴；理想 c/a≈1.633',
  },
  Diamond: {
    key: 'Diamond',
    title: '金刚石结构',
    system: 'cubic',
    basis: [
      { element: 'C', position: [0, 0, 0], color: '#111827', radius: 0.13 },
      { element: 'C', position: [0, 0.5, 0.5], color: '#374151', radius: 0.13 },
      { element: 'C', position: [0.5, 0, 0.5], color: '#374151', radius: 0.13 },
      { element: 'C', position: [0.5, 0.5, 0], color: '#374151', radius: 0.13 },
      { element: 'C', position: [0.25, 0.25, 0.25], color: '#6b7280', radius: 0.13 },
      { element: 'C', position: [0.25, 0.75, 0.75], color: '#6b7280', radius: 0.13 },
      { element: 'C', position: [0.75, 0.25, 0.75], color: '#6b7280', radius: 0.13 },
      { element: 'C', position: [0.75, 0.75, 0.25], color: '#6b7280', radius: 0.13 },
    ],
    coordination: '4',
    packing: '0.34',
    examples: 'C, Si, Ge',
    basisText: 'FCC Bravais 点阵 + 两原子基底 (0,0,0) 与 (1/4,1/4,1/4)',
  },
  NaCl: {
    key: 'NaCl',
    title: '氯化钠结构',
    system: 'cubic',
    basis: [
      { element: 'Cl', position: [0, 0, 0], color: '#22c55e', radius: 0.16 },
      { element: 'Cl', position: [0, 0.5, 0.5], color: '#22c55e', radius: 0.16 },
      { element: 'Cl', position: [0.5, 0, 0.5], color: '#22c55e', radius: 0.16 },
      { element: 'Cl', position: [0.5, 0.5, 0], color: '#22c55e', radius: 0.16 },
      { element: 'Na', position: [0.5, 0, 0], color: '#f59e0b', radius: 0.12 },
      { element: 'Na', position: [0, 0.5, 0], color: '#f59e0b', radius: 0.12 },
      { element: 'Na', position: [0, 0, 0.5], color: '#f59e0b', radius: 0.12 },
      { element: 'Na', position: [0.5, 0.5, 0.5], color: '#f59e0b', radius: 0.12 },
    ],
    coordination: '6:6',
    packing: '离子半径相关',
    examples: 'NaCl, KBr, MgO',
    basisText: '两个互穿 FCC 子晶格；Bravais 点阵可沿用 FCC 原胞基矢',
  },
};

const layers: { key: LayerKey; label: string; icon: React.ReactNode; hint: string }[] = [
  { key: 'crystal', label: '晶体结构', icon: <Atom size={18} />, hint: '清楚看常规晶胞' },
  { key: 'primitive', label: '单胞 / 原胞', icon: <Box size={18} />, hint: '常规晶胞与原胞' },
  { key: 'miller', label: '晶面晶向', icon: <Move3D size={18} />, hint: '(hkl), [uvw], d_hkl' },
  { key: 'reciprocal', label: '正倒空间', icon: <Network size={18} />, hint: 'G_hkl 与倒基矢' },
  { key: 'brillouin', label: '布里渊区', icon: <Hexagon size={18} />, hint: 'Wigner-Seitz 与路径' },
  { key: 'diffraction', label: '衍射物理', icon: <Waves size={18} />, hint: 'Bragg, Laue, Ewald' },
  { key: 'materials', label: '材料扩展', icon: <FileUp size={18} />, hint: 'CIF 与真实结构' },
];

const learningGuide: Record<LayerKey, { title: string; goal: string; observe: string; try: string; think: string }> = {
  crystal: {
    title: '从一个晶胞开始',
    goal: '先看一个常规晶胞内的代表原子位置，再看配位数如何出现。',
    observe: '看清常规晶胞边框和原子位置。',
    try: '切换球棍、硬球、点阵和晶胞视图。',
    think: '为什么 FCC 的最近邻比 BCC 多？',
  },
  primitive: {
    title: '区分常规晶胞和原胞',
    goal: '左侧看 conventional cell 的对称性，右侧看 a1/a2/a3 平移张成的 primitive cell。',
    observe: '看三组基矢形成的平行六面体。',
    try: '切换 SC/BCC/FCC/HCP，比较原胞体积和方向。',
    think: '为什么原胞体积最小，却不一定最方便看对称性？',
  },
  miller: {
    title: '把指数变成几何对象',
    goal: '输入 (hkl) 和 [uvw]，观察晶面法向、晶向箭头和晶面间距如何同步变化。',
    observe: '看蓝色晶面如何截取晶胞。',
    try: '把 (111) 改成 (200)，比较晶面间距。',
    think: '指数越大，为什么 d_hkl 往往越小？',
  },
  reciprocal: {
    title: '把晶面翻译成倒格矢',
    goal: '左侧只保留原胞基矢，右侧只看倒格点、倒基矢和 G_hkl。',
    observe: '看 a1/a2/a3 与 b1/b2/b3 如何对应。',
    try: '切换 SC/BCC/FCC/HCP，比较原胞基矢方向。',
    think: '为什么晶面越密，倒空间矢量越长？',
  },
  brillouin: {
    title: '倒空间里的第一间房',
    goal: '把第一布里渊区理解成倒格点的 Wigner-Seitz 原胞。',
    observe: '看中心多面体和高对称路径。',
    try: '切换 SC、BCC、FCC，比较第一布里渊区形状。',
    think: '为什么能带图只沿高对称路径画？',
  },
  diffraction: {
    title: '让倒格点遇到 Ewald 球',
    goal: '用 Ewald 球把 Bragg 条件、Laue 条件和允许反射联系起来。',
    observe: '看球面、入射波矢和散射矢量。',
    try: '调节波长 λ，观察衍射条件变化。',
    think: '为什么有些倒格点存在却没有衍射斑？',
  },
  materials: {
    title: '从模型走向真实材料',
    goal: '先用内置材料看真实基底，再导入 CIF 做自己的结构。',
    observe: '看 Si、NaCl、Cu 的原子基底差异。',
    try: '选择内置材料或上传 CIF 文件。',
    think: '真实材料的空间群如何限制允许的衍射？',
  },
};

const materialSamples: Record<string, { label: string; lattice: LatticeKey; meta: string; atoms: AtomSite[] }> = {
  Si: {
    label: 'Si 金刚石',
    lattice: 'Diamond',
    meta: '内置示例：Si，空间群 Fd-3m；金刚石结构，两原子基底。',
    atoms: lattices.Diamond.basis.map((site) => ({ ...site, element: 'Si', color: site.position[0] === 0.25 || site.position[0] === 0.75 ? '#64748b' : '#334155' })),
  },
  NaCl: {
    label: 'NaCl 岩盐',
    lattice: 'NaCl',
    meta: '内置示例：NaCl，空间群 Fm-3m；两个互穿 FCC 子晶格。',
    atoms: lattices.NaCl.basis,
  },
  Cu: {
    label: 'Cu 面心立方',
    lattice: 'FCC',
    meta: '内置示例：Cu，空间群 Fm-3m；典型 FCC 金属。',
    atoms: lattices.FCC.basis.map((site) => ({ ...site, element: 'Cu', color: '#b45309' })),
  },
};

function clampIndex(value: number) {
  if (Number.isNaN(value)) return 0;
  return Math.max(-6, Math.min(6, Math.trunc(value)));
}

function dSpacing(lattice: LatticeDefinition, h: number, k: number, l: number, a: number, c: number) {
  if (h === 0 && k === 0 && l === 0) return Infinity;
  const reciprocalVectors = reciprocalVectorsFor(primitiveVectorsFor(lattice, a, c));
  const gVector = vectorCombination(reciprocalVectors, h, k, l);
  return gVector.length() > 0 ? (2 * Math.PI) / gVector.length() : Infinity;
}

function extinction(lattice: LatticeKey, h: number, k: number, l: number) {
  const allEven = h % 2 === 0 && k % 2 === 0 && l % 2 === 0;
  const allOdd = Math.abs(h % 2) === 1 && Math.abs(k % 2) === 1 && Math.abs(l % 2) === 1;
  if (lattice === 'BCC') return (h + k + l) % 2 === 0 ? '允许反射' : '禁戒反射：h+k+l 为奇数';
  if (lattice === 'FCC') return allEven || allOdd ? '允许反射' : '禁戒反射：h,k,l 奇偶混合';
  if (lattice === 'Diamond') {
    if (!(allEven || allOdd)) return '禁戒反射：FCC 奇偶规则不满足';
    if (allEven && (h + k + l) % 4 !== 0) return '弱/禁戒：金刚石基底额外相消';
    return '允许反射';
  }
  if (lattice === 'NaCl') return allEven || allOdd ? '允许，强度取决于 f_Na 与 f_Cl' : 'FCC 子晶格消光';
  return '简单点阵：几何消光较少';
}

function reciprocalPartner(lattice: LatticeKey) {
  if (lattice === 'BCC') return 'FCC';
  if (lattice === 'FCC' || lattice === 'Diamond' || lattice === 'NaCl') return 'BCC';
  return lattice === 'HCP' ? 'HCP' : 'SC';
}

function primitiveVectorsFor(lattice: LatticeDefinition, a: number, c: number): VectorTriple {
  const ex = new THREE.Vector3(1, 0, 0);
  const ey = new THREE.Vector3(0, 1, 0);
  const ez = new THREE.Vector3(0, 0, 1);
  if (lattice.key === 'BCC') {
    return [
      new THREE.Vector3(-a / 2, a / 2, a / 2),
      new THREE.Vector3(a / 2, -a / 2, a / 2),
      new THREE.Vector3(a / 2, a / 2, -a / 2),
    ];
  }
  if (lattice.key === 'FCC' || lattice.key === 'Diamond' || lattice.key === 'NaCl') {
    return [
      ey.clone().add(ez).multiplyScalar(a / 2),
      ez.clone().add(ex).multiplyScalar(a / 2),
      ex.clone().add(ey).multiplyScalar(a / 2),
    ];
  }
  if (lattice.key === 'HCP') {
    return [
      new THREE.Vector3(a, 0, 0),
      new THREE.Vector3(-a / 2, (Math.sqrt(3) * a) / 2, 0),
      new THREE.Vector3(0, 0, c),
    ];
  }
  return [ex.multiplyScalar(a), ey.multiplyScalar(a), ez.multiplyScalar(a)];
}

function reciprocalVectorsFor(vectors: VectorTriple): VectorTriple {
  const [a1, a2, a3] = vectors;
  const volume = a1.dot(a2.clone().cross(a3));
  return [
    a2.clone().cross(a3).multiplyScalar((2 * Math.PI) / volume),
    a3.clone().cross(a1).multiplyScalar((2 * Math.PI) / volume),
    a1.clone().cross(a2).multiplyScalar((2 * Math.PI) / volume),
  ];
}

function primitiveVolume(vectors: VectorTriple) {
  return Math.abs(vectors[0].dot(vectors[1].clone().cross(vectors[2])));
}

function scaleVectorsForDisplay(vectors: VectorTriple, target = 0.82): VectorTriple {
  const maxLength = Math.max(...vectors.map((vector) => vector.length()), 0.001);
  return vectors.map((vector) => vector.clone().multiplyScalar(target / maxLength)) as VectorTriple;
}

function vectorCombination(vectors: VectorTriple, h: number, k: number, l: number) {
  return vectors[0].clone().multiplyScalar(h).add(vectors[1].clone().multiplyScalar(k)).add(vectors[2].clone().multiplyScalar(l));
}

function primitiveTextFor(lattice: LatticeDefinition) {
  if (lattice.key === 'BCC') return 'a1=a/2(-ex+ey+ez), a2=a/2(ex-ey+ez), a3=a/2(ex+ey-ez)';
  if (lattice.key === 'FCC' || lattice.key === 'Diamond' || lattice.key === 'NaCl') return 'a1=a/2(ey+ez), a2=a/2(ez+ex), a3=a/2(ex+ey)';
  if (lattice.key === 'HCP') return 'a1=a ex, a2=a(-ex/2+√3 ey/2), a3=c ez';
  return 'a1=a ex, a2=a ey, a3=a ez';
}

function physicalFeedback(activeLayer: LayerKey, lattice: LatticeDefinition, h: number, k: number, l: number, spacing: number, gLength: number, wavelength: number, a: number) {
  if (activeLayer === 'crystal') {
    return `a=${a.toFixed(2)} 时只显示一个清楚的常规晶胞；这里先看角点、面心、体心或基元位置，不把原胞和倒空间混进来。`;
  }
  if (activeLayer === 'primitive') {
    const hcpNote = lattice.key === 'HCP' ? '；六方晶系严格讨论晶面时常用 Miller-Bravais 四指数，这里先用三指数作入门展示' : '';
    return `常规晶胞更容易看对称性，原胞由 a1/a2/a3 平移张成且体积最小。当前 ${lattice.key}：${primitiveTextFor(lattice)}${hcpNote}。`;
  }
  if (activeLayer === 'miller') {
    return Number.isFinite(spacing)
      ? `当前 (${h}${k}${l}) 使用 d_hkl=2π/|G_hkl| 得到 ${spacing.toFixed(3)}。指数越大，平行晶面通常排得越密。`
      : '当前 (000) 不是有效晶面，请至少输入一个非零 Miller 指数。';
  }
  if (activeLayer === 'reciprocal') {
    return Number.isFinite(spacing)
      ? `左侧是正空间原胞基矢，不再显示硬球原子堆；右侧青色点是倒格点，不是另一种原子。|G_hkl|=${gLength.toFixed(2)}，d=2π/|G|。`
      : '倒格矢需要有效的 (hkl) 才能定义。';
  }
  if (activeLayer === 'brillouin') {
    return `${lattice.key} 的倒格子近似显示为 ${reciprocalPartner(lattice.key)}；高对称路径用于把三维 k 空间压缩成可读的能带路线。`;
  }
  if (activeLayer === 'diffraction') {
    return `这是倒空间视图：λ=${wavelength.toFixed(2)} 时 Ewald 球半径约为 ${(1 / wavelength).toFixed(2)}。调 a 会改变倒格点间距，调 λ 才会改变 Ewald 球半径。`;
  }
  return '内置示例用于先理解真实材料基底；CIF 导入后会用分数坐标替换当前显示的原子位点。';
}

function fractionalToCartesian(site: [number, number, number], lattice: LatticeDefinition, a: number, c: number) {
  const [x, y, z] = site;
  if (lattice.system === 'hexagonal') {
    const a1 = new THREE.Vector3(a, 0, 0);
    const a2 = new THREE.Vector3(-a / 2, (Math.sqrt(3) * a) / 2, 0);
    const a3 = new THREE.Vector3(0, 0, c);
    return a1.multiplyScalar(x).add(a2.multiplyScalar(y)).add(a3.multiplyScalar(z));
  }
  return new THREE.Vector3((x - 0.5) * a, (y - 0.5) * a, (z - 0.5) * a);
}

function makeAtoms(lattice: LatticeDefinition, repeat: number, a: number, c: number, radiusScale: number) {
  const atoms: { position: THREE.Vector3; site: AtomSite }[] = [];
  const offset = (repeat - 1) / 2;
  for (let i = 0; i < repeat; i += 1) {
    for (let j = 0; j < repeat; j += 1) {
      for (let k = 0; k < repeat; k += 1) {
        lattice.basis.forEach((site) => {
          const base = fractionalToCartesian(site.position, lattice, a, c);
          const shift = lattice.system === 'hexagonal'
            ? new THREE.Vector3((i - offset) * a + (j - offset) * -a / 2, (j - offset) * Math.sqrt(3) * a / 2, (k - offset) * c)
            : new THREE.Vector3((i - offset) * a, (j - offset) * a, (k - offset) * a);
          atoms.push({ position: base.add(shift), site: { ...site, radius: site.radius * radiusScale } });
        });
      }
    }
  }
  return atoms;
}

function useThreeScene(
  ref: React.RefObject<HTMLDivElement | null>,
  draw: (scene: THREE.Scene) => void,
  deps: React.DependencyList,
) {
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f8fafc');
    const camera = new THREE.PerspectiveCamera(38, el.clientWidth / Math.max(el.clientHeight, 1), 0.1, 1000);
    camera.position.set(4.8, 4.2, 5.2);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    el.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0, 0);
    scene.add(new THREE.AmbientLight('#ffffff', 1.45));
    const light = new THREE.DirectionalLight('#ffffff', 1.6);
    light.position.set(4, 6, 5);
    scene.add(light);
    draw(scene);
    const axes = new THREE.AxesHelper(1.35);
    scene.add(axes);
    let active = true;
    const animate = () => {
      if (!active) return;
      controls.update();
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };
    animate();
    const resize = () => {
      if (!el.clientWidth || !el.clientHeight) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', resize);
    return () => {
      active = false;
      window.removeEventListener('resize', resize);
      controls.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

function makeTextSprite(text: string, color = '#0f172a', background = 'rgba(255,255,255,0.88)') {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const textWidth = Math.min(460, Math.max(120, text.length * 28));
  const canvasWidth = textWidth + 64;
  canvas.width = canvasWidth;
  canvas.height = 128;
  ctx.fillStyle = background;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 2;
  ctx.roundRect(16, 20, canvasWidth - 32, 78, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = '700 42px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvasWidth / 2, 59);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
  sprite.scale.set(Math.min(1.45, Math.max(0.48, canvasWidth / 360)), 0.34, 1);
  return sprite;
}

function addLabel(scene: THREE.Object3D, text: string, position: THREE.Vector3, color = '#0f172a') {
  const label = makeTextSprite(text, color);
  label.position.copy(position);
  scene.add(label);
}

function addCubicFrame(scene: THREE.Object3D, size: number, center = new THREE.Vector3(), color = '#475569', opacity = 0.52) {
  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(size, size, size)),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
  frame.position.copy(center);
  scene.add(frame);
}

function addBoundaryPoints(scene: THREE.Object3D, size: number, color = '#7c3aed') {
  const mat = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.72, roughness: 0.45 });
  const half = size / 2;
  [-half, half].forEach((x) => {
    [-half, half].forEach((y) => {
      [-half, half].forEach((z) => {
        const point = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), mat);
        point.position.set(x, y, z);
        scene.add(point);
      });
    });
  });
}

function addCell(scene: THREE.Object3D, lattice: LatticeDefinition, a: number, c: number, repeat: number, opacity = 0.42) {
  const material = new THREE.LineBasicMaterial({ color: '#475569', transparent: true, opacity });
  const group = new THREE.Group();
  if (lattice.system === 'hexagonal') {
    const a1 = new THREE.Vector3(a * repeat, 0, 0);
    const a2 = new THREE.Vector3((-a * repeat) / 2, (Math.sqrt(3) * a * repeat) / 2, 0);
    const a3 = new THREE.Vector3(0, 0, c * repeat);
    const center = a1.clone().add(a2).add(a3).multiplyScalar(0.5);
    const vertex = (i: number, j: number, k: number) => a1.clone().multiplyScalar(i).add(a2.clone().multiplyScalar(j)).add(a3.clone().multiplyScalar(k)).sub(center);
    const edges = [
      [vertex(0, 0, 0), vertex(1, 0, 0)], [vertex(0, 0, 0), vertex(0, 1, 0)], [vertex(0, 0, 0), vertex(0, 0, 1)],
      [vertex(1, 1, 1), vertex(0, 1, 1)], [vertex(1, 1, 1), vertex(1, 0, 1)], [vertex(1, 1, 1), vertex(1, 1, 0)],
      [vertex(1, 0, 0), vertex(1, 1, 0)], [vertex(1, 0, 0), vertex(1, 0, 1)],
      [vertex(0, 1, 0), vertex(1, 1, 0)], [vertex(0, 1, 0), vertex(0, 1, 1)],
      [vertex(0, 0, 1), vertex(1, 0, 1)], [vertex(0, 0, 1), vertex(0, 1, 1)],
    ];
    edges.forEach(([from, to]) => group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), material)));
  } else {
    addCubicFrame(group, a * repeat, new THREE.Vector3(), '#475569', opacity);
  }
  scene.add(group);
}

function addPrimitiveCell(scene: THREE.Object3D, vectors: VectorTriple, color = '#7c3aed') {
  const group = new THREE.Group();
  const [a1, a2, a3] = vectors;
  const vertices = [
    new THREE.Vector3(0, 0, 0),
    a1.clone(),
    a2.clone(),
    a3.clone(),
    a1.clone().add(a2),
    a1.clone().add(a3),
    a2.clone().add(a3),
    a1.clone().add(a2).add(a3),
  ];
  const center = vertices[7].clone().multiplyScalar(0.5);
  vertices.forEach((vertex) => vertex.sub(center));
  const faces = [
    [0, 1, 4, 2],
    [0, 1, 5, 3],
    [0, 2, 6, 3],
    [7, 5, 1, 4],
    [7, 6, 2, 4],
    [7, 5, 3, 6],
  ];
  const positions: number[] = [];
  faces.forEach(([aIndex, bIndex, cIndex, dIndex]) => {
    [aIndex, bIndex, cIndex, aIndex, cIndex, dIndex].forEach((index) => {
      positions.push(vertices[index].x, vertices[index].y, vertices[index].z);
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.18, side: THREE.DoubleSide, roughness: 0.72 }),
  );
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }),
  );
  group.add(mesh);
  group.add(edges);
  scene.add(group);
}

function addPlane(scene: THREE.Object3D, h: number, k: number, l: number, a: number, opacity: number, size = 4.8) {
  if (h === 0 && k === 0 && l === 0) return;
  const normal = new THREE.Vector3(h, k, l).normalize();
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size, 20, 20),
    new THREE.MeshStandardMaterial({ color: '#2563eb', side: THREE.DoubleSide, transparent: true, opacity, roughness: 0.65 }),
  );
  plane.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  plane.position.copy(normal.clone().multiplyScalar(a / Math.max(Math.abs(h) + Math.abs(k) + Math.abs(l), 1)));
  scene.add(plane);
}

function addArrow(scene: THREE.Object3D, vector: THREE.Vector3, color = '#e11d48', origin = new THREE.Vector3(-1.8, -1.8, -1.8), maxLength = 3.4) {
  if (vector.length() === 0) return;
  const direction = vector.clone().normalize();
  const arrow = new THREE.ArrowHelper(direction, origin, Math.min(vector.length(), maxLength), color, 0.22, 0.12);
  scene.add(arrow);
}

function addPrimitiveVectors(scene: THREE.Object3D, prefix: 'a' | 'b', origin: THREE.Vector3, vectors: VectorTriple, reciprocal = false) {
  const colors = reciprocal ? ['#0891b2', '#0e7490', '#155e75'] : ['#7c3aed', '#6d28d9', '#5b21b6'];
  vectors.forEach((vector, index) => {
    addArrow(scene, vector, colors[index], origin, vector.length());
    addLabel(scene, `${prefix}${index + 1}`, origin.clone().add(vector).add(new THREE.Vector3(0.08, 0.08, 0.08)), colors[index]);
  });
}

function addAtoms(scene: THREE.Object3D, atoms: { position: THREE.Vector3; site: AtomSite }[], viewMode: ViewMode, a = 1) {
  if (viewMode === '晶胞') return;
  atoms.forEach(({ position, site }) => {
    const radius = viewMode === '硬球' ? site.radius * 1.9 : viewMode === '点阵' ? 0.045 : site.radius;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 32, 20),
      new THREE.MeshStandardMaterial({ color: site.color, roughness: 0.42, metalness: 0.05 }),
    );
    sphere.position.copy(position);
    scene.add(sphere);
  });
  if (atoms[0]) {
    const marker = new THREE.Mesh(
      new THREE.TorusGeometry(0.28 * a, 0.01, 12, 64),
      new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.86 }),
    );
    marker.position.copy(atoms[0].position);
    marker.rotation.x = Math.PI / 2;
    scene.add(marker);
  }
  if (viewMode === '球棍') {
    for (let i = 0; i < atoms.length; i += 1) {
      for (let j = i + 1; j < atoms.length; j += 1) {
        const dist = atoms[i].position.distanceTo(atoms[j].position);
        if (dist > 0.15 * a && dist < 0.92 * a) {
          const mid = atoms[i].position.clone().lerp(atoms[j].position, 0.5);
          const dir = atoms[j].position.clone().sub(atoms[i].position);
          const cyl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.018, 0.018, dir.length(), 12),
            new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.8 }),
          );
          cyl.position.copy(mid);
          cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
          scene.add(cyl);
        }
      }
    }
  }
}

function addReciprocalLattice(scene: THREE.Object3D, vectors: VectorTriple, extent: number, color = '#0891b2') {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.42 });
  for (let x = -extent; x <= extent; x += 1) {
    for (let y = -extent; y <= extent; y += 1) {
      for (let z = -extent; z <= extent; z += 1) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.032, 18, 12), mat);
        p.position.copy(vectorCombination(vectors, x, y, z));
        scene.add(p);
      }
    }
  }
}

function addStructureRoleLabels(scene: THREE.Object3D, lattice: LatticeDefinition, a: number, c: number) {
  addLabel(scene, '角点', new THREE.Vector3(-0.58 * a, -0.58 * a, -0.58 * (lattice.system === 'hexagonal' ? c : a)), '#5b21b6');
  if (lattice.key === 'BCC') {
    addLabel(scene, '体心', new THREE.Vector3(0.18 * a, 0.14 * a, 0.18 * a), '#0f766e');
  }
  if (lattice.key === 'FCC' || lattice.key === 'Diamond' || lattice.key === 'NaCl') {
    addLabel(scene, '面心', new THREE.Vector3(0.05 * a, 0.58 * a, 0.05 * a), '#6d28d9');
  }
  if (lattice.key === 'Diamond') {
    addLabel(scene, '两原子基元', new THREE.Vector3(0.26 * a, 0.26 * a, 0.26 * a), '#374151');
  }
  if (lattice.key === 'NaCl') {
    addLabel(scene, 'Na/Cl 基元', new THREE.Vector3(0.18 * a, 0.2 * a, 0.58 * a), '#b45309');
  }
  if (lattice.key === 'HCP') {
    addLabel(scene, '六方基元', new THREE.Vector3(0.24 * a, 0.32 * a, 0.3 * c), '#dc2626');
  }
}

function addRealSpaceView(
  scene: THREE.Object3D,
  lattice: LatticeDefinition,
  atoms: { position: THREE.Vector3; site: AtomSite }[],
  viewMode: ViewMode,
  a: number,
  c: number,
  repeat: number,
  h: number,
  k: number,
  l: number,
  planeOpacity: number,
  offset = new THREE.Vector3(),
  scaleFactor = 0.82,
  options: { showAtoms?: boolean; showPlane?: boolean } = {},
) {
  const showAtoms = options.showAtoms ?? true;
  const showPlane = options.showPlane ?? true;
  const group = new THREE.Group();
  group.position.copy(offset);
  group.scale.setScalar(scaleFactor);
  addCell(group, lattice, a, c, 1, viewMode === '硬球' ? 0.16 : 0.26);
  if (showAtoms) addAtoms(group, atoms, viewMode, a);
  const primitiveVectors = primitiveVectorsFor(lattice, a, c);
  const primitiveOrigin = primitiveVectors[0].clone().add(primitiveVectors[1]).add(primitiveVectors[2]).multiplyScalar(-0.5);
  addPrimitiveCell(group, primitiveVectors, '#7c3aed');
  addPrimitiveVectors(group, 'a', primitiveOrigin, primitiveVectors, false);
  addLabel(group, 'primitive cell', primitiveOrigin.clone().add(new THREE.Vector3(0.45, 0.2, 0.35)), '#5b21b6');
  if (showPlane) addPlane(group, h, k, l, a, planeOpacity, Math.max(2.6, a * repeat * 1.55));
  scene.add(group);
}

function addPrimitiveComparisonView(scene: THREE.Object3D, lattice: LatticeDefinition, atoms: { position: THREE.Vector3; site: AtomSite }[], viewMode: ViewMode, a: number, c: number) {
  const narrow = window.innerWidth < 760;
  const conventional = new THREE.Group();
  const primitive = new THREE.Group();
  conventional.position.copy(narrow ? new THREE.Vector3(0, 1.05, 0) : new THREE.Vector3(-1.45, 0, 0));
  primitive.position.copy(narrow ? new THREE.Vector3(0, -1.1, 0) : new THREE.Vector3(1.45, 0, 0));
  conventional.scale.setScalar(narrow ? 0.72 : 0.82);
  primitive.scale.setScalar(narrow ? 0.82 : 0.92);

  addCell(conventional, lattice, a, c, 1, viewMode === '硬球' ? 0.14 : 0.36);
  addAtoms(conventional, atoms, viewMode, a);
  addLabel(conventional, 'conventional cell', new THREE.Vector3(0, 1.05, 0), '#334155');
  addStructureRoleLabels(conventional, lattice, a, c);

  const primitiveVectors = primitiveVectorsFor(lattice, a, c);
  const primitiveOrigin = primitiveVectors[0].clone().add(primitiveVectors[1]).add(primitiveVectors[2]).multiplyScalar(-0.5);
  addPrimitiveCell(primitive, primitiveVectors, '#7c3aed');
  addPrimitiveVectors(primitive, 'a', primitiveOrigin, primitiveVectors, false);
  addLabel(primitive, 'primitive cell', new THREE.Vector3(0, 1.05, 0), '#5b21b6');
  addLabel(primitive, 'a1/a2/a3 平移张成', new THREE.Vector3(0, -1.08, 0), '#5b21b6');

  scene.add(conventional);
  scene.add(primitive);
}

function addReciprocalSpaceView(scene: THREE.Object3D, lattice: LatticeDefinition, h: number, k: number, l: number, a: number, c: number, offset = new THREE.Vector3(), scaleFactor = 0.88) {
  const group = new THREE.Group();
  group.position.copy(offset);
  group.scale.setScalar(scaleFactor);
  const reciprocalVectors = reciprocalVectorsFor(primitiveVectorsFor(lattice, a, c));
  const displayVectors = scaleVectorsForDisplay(reciprocalVectors, 0.48);
  addReciprocalLattice(group, displayVectors, 2, '#0891b2');
  const origin = displayVectors[0].clone().add(displayVectors[1]).add(displayVectors[2]).multiplyScalar(-0.55);
  addPrimitiveVectors(group, 'b', origin, displayVectors, true);
  const gVector = vectorCombination(displayVectors, h, k, l);
  if (gVector.length() > 0) {
    addArrow(group, gVector, '#dc2626', new THREE.Vector3(0, 0, 0), 1.35);
    addLabel(group, 'G_hkl', gVector.clone().multiplyScalar(0.72).add(new THREE.Vector3(0.14, 0.12, 0.08)), '#dc2626');
  }
  scene.add(group);
}

function addDiffractionView(scene: THREE.Object3D, lattice: LatticeDefinition, h: number, k: number, l: number, a: number, c: number, wavelength: number) {
  const displayVectors = scaleVectorsForDisplay(reciprocalVectorsFor(primitiveVectorsFor(lattice, a, c)), 0.42);
  addReciprocalLattice(scene, displayVectors, 3, '#4f46e5');
  const radius = 1 / wavelength;
  const ewald = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 64, 32),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.18, wireframe: true }),
  );
  ewald.position.set(radius * 0.45, 0, 0);
  scene.add(ewald);
  addArrow(scene, new THREE.Vector3(radius * 1.1, 0, 0), '#0f172a', new THREE.Vector3(-radius * 0.85, 0, 0), 2.4);
  const scatter = vectorCombination(displayVectors, h, k, l);
  if (scatter.length() > 0) {
    addArrow(scene, scatter, '#dc2626', new THREE.Vector3(0, 0, 0), 1.8);
  }
  addLabel(scene, 'reciprocal diffraction space', new THREE.Vector3(0, 1.78, 0), '#0e7490');
  addLabel(scene, 'Ewald: radius = 1 / λ', new THREE.Vector3(0.6, -1.72, 0), '#0369a1');
}

function ScenePanel({
  lattice,
  viewMode,
  repeat,
  a,
  c,
  radiusScale,
  activeLayer,
  h,
  k,
  l,
  u,
  v,
  w,
  planeOpacity,
  wavelength,
  cifAtoms,
}: {
  lattice: LatticeDefinition;
  viewMode: ViewMode;
  repeat: number;
  a: number;
  c: number;
  radiusScale: number;
  activeLayer: LayerKey;
  h: number;
  k: number;
  l: number;
  u: number;
  v: number;
  w: number;
  planeOpacity: number;
  wavelength: number;
  cifAtoms: AtomSite[];
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    setReady(false);
    const timer = window.setTimeout(() => setReady(true), 550);
    return () => window.clearTimeout(timer);
  }, [lattice.key, viewMode, repeat, activeLayer, cifAtoms.length]);
	  useThreeScene(ref, (scene) => {
	    const activeBasis = activeLayer === 'materials' && cifAtoms.length > 0 ? cifAtoms : lattice.basis;
	    const activeLattice = { ...lattice, basis: activeBasis };
	    const atoms = makeAtoms(activeLattice, repeat, a, c, radiusScale);
	    const singleCellAtoms = makeAtoms(activeLattice, 1, a, c, radiusScale);

	    if (activeLayer === 'primitive') {
	      addPrimitiveComparisonView(scene, activeLattice, singleCellAtoms, viewMode, a, c);
	      return;
	    }

	    if (activeLayer === 'reciprocal') {
	      const narrow = window.innerWidth < 760;
	      const realOffset = narrow ? new THREE.Vector3(0, 0.95, 0) : new THREE.Vector3(-1.55, 0, 0);
	      const reciprocalOffset = narrow ? new THREE.Vector3(0, -1.25, 0) : new THREE.Vector3(1.55, 0, 0);
	      addRealSpaceView(scene, activeLattice, singleCellAtoms, '晶胞', a, c, 1, h, k, l, planeOpacity, realOffset, narrow ? 0.74 : 0.88, { showAtoms: false, showPlane: false });
	      addReciprocalSpaceView(scene, activeLattice, h, k, l, a, c, reciprocalOffset, narrow ? 0.58 : 0.76);
	      addLabel(scene, 'real space', realOffset.clone().add(new THREE.Vector3(0, 1.45, 0)), '#5b21b6');
	      addLabel(scene, 'reciprocal space', reciprocalOffset.clone().add(new THREE.Vector3(0, 1.45, 0)), '#0e7490');
	      return;
	    }

	    if (activeLayer === 'diffraction') {
	      addDiffractionView(scene, activeLattice, h, k, l, a, c, wavelength);
	      return;
	    }

	    addCell(scene, activeLattice, a, c, repeat, viewMode === '硬球' ? 0.2 : 0.42);
	    addAtoms(scene, atoms, viewMode, a);
	    if (activeLayer === 'crystal' && repeat === 1) {
	      addStructureRoleLabels(scene, activeLattice, a, c);
	    }

	    if (activeLayer === 'miller') {
	      addPlane(scene, h, k, l, a, planeOpacity, Math.max(2.8, a * repeat * 1.55));
	      addArrow(scene, new THREE.Vector3(u, v, w).multiplyScalar(0.85 * a), '#e11d48', new THREE.Vector3(-a * repeat * 0.9, -a * repeat * 0.9, -a * repeat * 0.9));
	    }
	    if (activeLayer === 'brillouin') {
	      const geom = lattice.key === 'BCC' ? new THREE.OctahedronGeometry(1.15) : lattice.key === 'FCC' ? new THREE.DodecahedronGeometry(1.15) : new THREE.BoxGeometry(1.8, 1.8, 1.8);
	      const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ color: '#f59e0b', transparent: true, opacity: 0.28, roughness: 0.35 }));
	      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom), new THREE.LineBasicMaterial({ color: '#92400e' }));
	      scene.add(mesh);
	      scene.add(edges);
	      addArrow(scene, new THREE.Vector3(1.6, 0, 0), '#7c2d12', new THREE.Vector3(0, 0, 0));
	      addArrow(scene, new THREE.Vector3(0, 1.6, 0), '#7c2d12', new THREE.Vector3(0, 0, 0));
	      addLabel(scene, 'first Brillouin zone (reciprocal space)', new THREE.Vector3(0, 1.8, 0), '#92400e');
	    }
	  }, [lattice.key, viewMode, repeat, a, c, radiusScale, activeLayer, h, k, l, u, v, w, planeOpacity, wavelength, cifAtoms.length]);
  return (
    <div ref={ref} className="scene">
      {!ready && <div className="scene-loading">加载 3D 晶格...</div>}
    </div>
  );
}

function parseCif(text: string): { atoms: AtomSite[]; meta: string } {
  const a = /_cell_length_a\s+([\d.]+)/.exec(text)?.[1];
  const b = /_cell_length_b\s+([\d.]+)/.exec(text)?.[1];
  const c = /_cell_length_c\s+([\d.]+)/.exec(text)?.[1];
  const group = /_space_group_name_H-M_alt\s+(.+)/.exec(text)?.[1] ?? /_symmetry_space_group_name_H-M\s+(.+)/.exec(text)?.[1];
  const atoms: AtomSite[] = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((line) => {
    const parts = line.trim().split(/\s+/);
    if (parts.length >= 5 && /^[A-Z][a-z]?\d*/.test(parts[0])) {
      const nums = parts.slice(-3).map((p) => Number.parseFloat(p.replace(/[()]/g, '')));
      if (nums.every((n) => Number.isFinite(n))) {
        const element = parts[1]?.replace(/\d/g, '') || parts[0].replace(/\d/g, '');
        atoms.push({
          element,
          position: [nums[0] % 1, nums[1] % 1, nums[2] % 1],
          color: element === 'Na' ? '#f59e0b' : element === 'Cl' ? '#22c55e' : '#6366f1',
          radius: 0.14,
        });
      }
    }
  });
  return {
    atoms: atoms.slice(0, 80),
    meta: `a=${a ?? '?'} b=${b ?? '?'} c=${c ?? '?'}；空间群 ${group?.replace(/'/g, '') ?? '未识别'}`,
  };
}

function App() {
  const [activeLayer, setActiveLayer] = useState<LayerKey>('crystal');
  const [latticeKey, setLatticeKey] = useState<LatticeKey>('FCC');
  const [mode, setMode] = useState<Mode>('观察');
  const [viewMode, setViewMode] = useState<ViewMode>('球棍');
  const [repeat, setRepeat] = useState(1);
  const [a, setA] = useState(1);
  const [c, setC] = useState(1.63);
  const [radiusScale, setRadiusScale] = useState(1);
  const [h, setH] = useState(1);
  const [k, setK] = useState(1);
  const [l, setL] = useState(1);
  const [u, setU] = useState(1);
  const [v, setV] = useState(0);
  const [w, setW] = useState(0);
  const [planeOpacity, setPlaneOpacity] = useState(0.34);
  const [wavelength, setWavelength] = useState(0.85);
  const [cifAtoms, setCifAtoms] = useState<AtomSite[]>([]);
  const [cifMeta, setCifMeta] = useState('尚未导入 CIF');
  const [exerciseGuess, setExerciseGuess] = useState('');
  const [exerciseChecked, setExerciseChecked] = useState(false);
  const [briefCollapsedByLayer, setBriefCollapsedByLayer] = useState<Partial<Record<LayerKey, boolean>>>({});
  const lattice = lattices[latticeKey];
  const spacing = dSpacing(lattice, h, k, l, a, c);
  const primitiveVectors = primitiveVectorsFor(lattice, a, c);
  const reciprocalVectors = reciprocalVectorsFor(primitiveVectors);
  const gLength = vectorCombination(reciprocalVectors, h, k, l).length();
  const primitiveVolumeValue = primitiveVolume(primitiveVectors);
  const highSymmetryPath = lattice.system === 'hexagonal' ? 'Γ-M-K-Γ-A-L-H-A' : 'Γ-X-M-Γ-R-X';
  const exerciseAnswer = useMemo(() => `当前练习答案：( ${h} ${k} ${l} )，方向 [ ${u} ${v} ${w} ]`, [h, k, l, u, v, w]);
  const guide = learningGuide[activeLayer];
  const feedback = physicalFeedback(activeLayer, lattice, h, k, l, spacing, gLength, wavelength, a);
  const exerciseNormalized = exerciseGuess.replace(/\s/g, '');
  const exerciseTarget = `(${h}${k}${l})`;
  const exerciseResult = exerciseNormalized === exerciseTarget ? '判断正确：现在把它和 d_hkl 的数值联系起来。' : `还不完全对。提示：当前晶面的截距对应 ${exerciseTarget}。`;
  const briefCollapsed = briefCollapsedByLayer[activeLayer] ?? false;
  const millerControls: [string, number, React.Dispatch<React.SetStateAction<number>>][] = [['h', h, setH], ['k', k, setK], ['l', l, setL]];
  const directionControls: [string, number, React.Dispatch<React.SetStateAction<number>>][] = [['u', u, setU], ['v', v, setV], ['w', w, setW]];

  const onCif = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const parsed = parseCif(await file.text());
    setCifAtoms(parsed.atoms);
    setCifMeta(`${file.name}：${parsed.meta}；读取 ${parsed.atoms.length} 个原子位点`);
    setActiveLayer('materials');
  };

  const loadSample = (sampleKey: keyof typeof materialSamples) => {
    const sample = materialSamples[sampleKey];
    setLatticeKey(sample.lattice);
    setCifAtoms(sample.atoms);
    setCifMeta(sample.meta);
    setActiveLayer('materials');
  };

  const toggleSceneBrief = () => {
    setBriefCollapsedByLayer((current) => ({ ...current, [activeLayer]: !(current[activeLayer] ?? false) }));
  };

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <Grid3X3 size={24} />
          <div>
            <h1>固体物理可视化</h1>
            <p>结构、倒空间与衍射</p>
          </div>
        </div>
        <nav>
          {layers.map((layer) => (
            <button key={layer.key} className={activeLayer === layer.key ? 'nav-item active' : 'nav-item'} onClick={() => setActiveLayer(layer.key)}>
              <span>{layer.icon}</span>
              <span>
                <strong>{layer.label}</strong>
                <small>{layer.hint}</small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div className="segmented">
            {(['观察', '交互', '练习'] as Mode[]).map((item) => (
              <button key={item} className={mode === item ? 'selected' : ''} onClick={() => setMode(item)}>{item}</button>
            ))}
          </div>
          <select value={latticeKey} onChange={(e) => setLatticeKey(e.target.value as LatticeKey)}>
            {Object.keys(lattices).map((key) => <option key={key} value={key}>{lattices[key as LatticeKey].title}</option>)}
          </select>
          <div className="view-modes">
            {(['球棍', '硬球', '点阵', '晶胞'] as ViewMode[]).map((item) => (
              <button key={item} className={viewMode === item ? 'icon selected' : 'icon'} onClick={() => setViewMode(item)} title={item}>
                {item === '晶胞' ? <Box size={17} /> : item === '点阵' ? <Sparkles size={17} /> : <Atom size={17} />}
              </button>
            ))}
          </div>
        </header>

        <section className={activeLayer === 'reciprocal' ? 'visual split' : 'visual'}>
          <ScenePanel
            lattice={lattice}
            viewMode={viewMode}
            repeat={repeat}
            a={a}
            c={c}
            radiusScale={radiusScale}
            activeLayer={activeLayer}
            h={h}
            k={k}
            l={l}
            u={u}
            v={v}
            w={w}
            planeOpacity={planeOpacity}
            wavelength={wavelength}
            cifAtoms={cifAtoms}
          />
          <div className={briefCollapsed ? 'scene-brief collapsed' : 'scene-brief'}>
            {briefCollapsed ? (
              <button className="brief-toggle" onClick={toggleSceneBrief}>学习提示 / 展开</button>
            ) : (
              <>
                <div className="brief-head">
                  <span>{mode}</span>
                  <button onClick={toggleSceneBrief}>收起</button>
                </div>
                <h2>{guide.title}</h2>
                <p>{guide.goal}</p>
                <div className="scene-stats">
                  <strong>{lattice.key}</strong>
                  <em>配位 {lattice.coordination}</em>
                  <em>d={Number.isFinite(spacing) ? spacing.toFixed(2) : '∞'}</em>
                </div>
              </>
            )}
          </div>
          {activeLayer === 'reciprocal' && (
            <div className="space-legend">
              <span className="real">real space：a1/a2/a3 张成原胞</span>
              <span className="reciprocal">reciprocal lattice points：b1/b2/b3 与 G_hkl</span>
            </div>
          )}
          {activeLayer === 'primitive' && (
            <div className="space-legend">
              <span className="real">conventional cell：看对称性</span>
              <span className="reciprocal">primitive cell：最小平移单元</span>
            </div>
          )}
          {activeLayer === 'diffraction' && (
            <div className="space-legend diffraction-legend">
              <span className="reciprocal">reciprocal diffraction space</span>
              <span className="real">Ewald sphere 半径只随 λ 改变</span>
            </div>
          )}
          {activeLayer === 'reciprocal' && (
            <div className="reciprocal-notes">
              <h2>正空间 ↔ 倒空间</h2>
              <p>左侧只显示正空间原胞基矢。右侧青色点是 reciprocal lattice points，由 b1/b2/b3 平移生成；当前 {lattice.key} 的倒格子类型为 {reciprocalPartner(lattice.key)}。</p>
              <strong>|G_hkl| = {gLength.toFixed(2)}</strong>
            </div>
          )}
        </section>
      </section>

      <aside className="inspector">
        <section className="panel learning">
          <h3><Lightbulb size={16} /> 学习任务</h3>
          <ol>
            <li><strong>看一看</strong>{guide.observe}</li>
            <li><strong>动一动</strong>{guide.try}</li>
            <li><strong>想一想</strong>{guide.think}</li>
          </ol>
        </section>

        <section className="panel pathway">
          <h3>章节关系</h3>
          <div><span>常规晶胞</span><ChevronRight size={14} /><span>原胞</span><ChevronRight size={14} /><span>倒格矢</span><ChevronRight size={14} /><span>衍射斑点</span></div>
        </section>

        <section className="panel">
          <h2>{layers.find((item) => item.key === activeLayer)?.label}</h2>
          <p className="muted">{lattice.title}；配位数 {lattice.coordination}；填充率 {lattice.packing}</p>
          <p>{lattice.basisText}</p>
          <p className="muted">典型材料：{lattice.examples}</p>
          <div className="basis-card">
            <strong>{activeLayer === 'crystal' ? 'Bravais 点阵与基元' : '原胞基矢'}</strong>
            <span>{primitiveTextFor(lattice)}</span>
            <em>V primitive = {primitiveVolumeValue.toFixed(3)}</em>
            {(lattice.key === 'Diamond' || lattice.key === 'NaCl') && <em>{lattice.key} 是 FCC Bravais 点阵 + 多原子基元。</em>}
          </div>
          <div className="feedback">{feedback}</div>
        </section>

        <section className="panel controls">
          <h3>参数</h3>
          <label>晶格常数 a <input type="range" min="0.7" max="1.6" step="0.05" value={a} onChange={(e) => setA(Number(e.target.value))} /><span>{a.toFixed(2)}</span></label>
          <label>c/a 高度 <input type="range" min="1" max="2.1" step="0.03" value={c} onChange={(e) => setC(Number(e.target.value))} /><span>{c.toFixed(2)}</span></label>
          <details className="advanced-controls">
            <summary>扩展观察</summary>
            <label>重复胞 <input type="range" min="1" max="4" step="1" value={repeat} onChange={(e) => setRepeat(Number(e.target.value))} /><span>{repeat}</span></label>
            <label>原子半径 <input type="range" min="0.6" max="1.8" step="0.05" value={radiusScale} onChange={(e) => setRadiusScale(Number(e.target.value))} /><span>{radiusScale.toFixed(2)}</span></label>
          </details>
        </section>

        {(activeLayer === 'miller' || activeLayer === 'reciprocal' || activeLayer === 'diffraction') && (
          <section className="panel controls">
            <h3>Miller 与方向</h3>
            <div className="triplet">
              {millerControls.map(([name, value, setter]) => (
                <label key={name as string}>{name}<input value={value as number} type="number" onChange={(e) => (setter as (n: number) => void)(clampIndex(Number(e.target.value)))} /></label>
              ))}
            </div>
            <div className="triplet">
              {directionControls.map(([name, value, setter]) => (
                <label key={name as string}>{name}<input value={value as number} type="number" onChange={(e) => (setter as (n: number) => void)(clampIndex(Number(e.target.value)))} /></label>
              ))}
            </div>
            <label>晶面透明度 <input type="range" min="0.08" max="0.78" step="0.02" value={planeOpacity} onChange={(e) => setPlaneOpacity(Number(e.target.value))} /><span>{planeOpacity.toFixed(2)}</span></label>
            <div className="formula">
              d<sub>hkl</sub> = 2π / |G<sub>hkl</sub>| = {Number.isFinite(spacing) ? spacing.toFixed(3) : '∞'}，|G| = {gLength.toFixed(2)}
            </div>
            {lattice.key === 'HCP' && <p className="muted">六方晶系教材中常用 Miller-Bravais 四指数；这里先用三指数帮助入门。</p>}
          </section>
        )}

        {activeLayer === 'brillouin' && (
          <section className="panel">
            <h3>第一布里渊区</h3>
            <p>以倒格点为中心作 Wigner-Seitz 原胞。当前路径：<strong>{highSymmetryPath}</strong></p>
            <div className="path-line"><span>Γ</span><span>X</span><span>M</span><span>R</span></div>
            <p className="muted">SC 用立方体近似，BCC 用截角/多面体近似，FCC 用十二面体近似，适合第一版教学演示。</p>
          </section>
        )}

        {activeLayer === 'diffraction' && (
          <section className="panel controls">
            <h3>衍射</h3>
            <label>波长 λ <input type="range" min="0.45" max="1.5" step="0.05" value={wavelength} onChange={(e) => setWavelength(Number(e.target.value))} /><span>{wavelength.toFixed(2)}</span></label>
            <p className="formula">2d sinθ = nλ；Laue 条件 Δk = G</p>
            <p>{extinction(lattice.key, h, k, l)}</p>
            <div className="spots">
              {Array.from({ length: 49 }).map((_, index) => <i key={index} style={{ opacity: index % 3 === 0 ? 1 : 0.22 }} />)}
            </div>
          </section>
        )}

        {activeLayer === 'materials' && (
          <section className="panel controls">
            <h3><FlaskConical size={16} /> 真实材料</h3>
            <div className="sample-grid">
              {(Object.keys(materialSamples) as (keyof typeof materialSamples)[]).map((sampleKey) => (
                <button key={sampleKey} onClick={() => loadSample(sampleKey)}>{materialSamples[sampleKey].label}</button>
              ))}
            </div>
            <label className="file-label"><FileUp size={16} /> 选择 CIF 文件<input type="file" accept=".cif,.txt" onChange={onCif} /></label>
            <p>{cifMeta}</p>
            <p className="muted">导入后使用分数坐标显示原子位点，并沿用当前超胞、倒格点和衍射演示参数。</p>
          </section>
        )}

        {mode === '练习' && (
          <section className="panel exercise">
            <h3><Braces size={16} /> 小练习</h3>
            <p>先从蓝色晶面判断 Miller 指数，再提交你的答案。</p>
            <input className="guess-input" placeholder="例如 (110)" value={exerciseGuess} onChange={(event) => { setExerciseGuess(event.target.value); setExerciseChecked(false); }} />
            <div className="exercise-actions">
              <button onClick={() => { setH(1); setK(1); setL(0); setU(1); setV(1); setW(1); setExerciseGuess(''); setExerciseChecked(false); }}><Play size={16} /> 生成示例</button>
              <button onClick={() => setExerciseChecked(true)}>检查</button>
            </div>
            {exerciseChecked && <p className="result">{exerciseResult}</p>}
            <p className="muted">{exerciseAnswer}</p>
          </section>
        )}
      </aside>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
