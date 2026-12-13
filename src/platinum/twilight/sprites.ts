type Brush = CanvasRenderingContext2D;

export interface Sprite {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  frames: number;
  /** Pairs of elapsed milliseconds and pose index. Repeated poses are holds. */
  timeline: [number, number][];
  paint: (ctx: Brush, image: HTMLImageElement, phase: number) => void;
}

// Resting joint positions in the painting and the angle each segment sweeps.
// Rotating the links in sequence keeps the tail attached and its length constant.
const tail = [
  [257, 819, 0],
  [256.5, 829, -0.02],
  [258, 836, -0.07],
  [262, 842, -0.04],
  [269, 847, 0.1],
  [277, 849, 0.35],
  [285, 847, 0.78],
  [290, 842, 1.2],
  [290, 837, 1.51],
  [286, 833, 1.73],
  [283, 833, 1.94],
  [281, 836, 2.3],
];

function paintTail(ctx: Brush, _image: HTMLImageElement, phase: number) {
  // The little stone behind the curl, with a mortar joint and a sunlit lip.
  ctx.fillStyle = '#463c8c';
  ctx.fill(new Path2D('M251 828H263V829H298V850H292V855H286V857H264L251 844Z'));
  ctx.fillStyle = '#3f3884';
  ctx.fillRect(259, 829, 28, 4);
  ctx.fillStyle = '#493e90';
  ctx.fillRect(284, 844, 14, 9);
  ctx.fillRect(267, 836, 8, 4);
  ctx.fillStyle = '#292a6b';
  ctx.fillRect(251, 836, 6, 13);
  ctx.fillStyle = '#353079';
  ctx.fillRect(257, 833, 2, 14);
  ctx.fillStyle = '#6352a3';
  ctx.fillRect(276, 829, 11, 1);

  let [x, y] = tail[0];
  const joints = [[x, y]];
  for (let i = 1; i < tail.length; i++) {
    const [px, py, turn] = tail[i];
    const dx = px - tail[i - 1][0];
    const dy = py - tail[i - 1][1];
    // Let the curl follow the heavier base a fraction of a beat later.
    const progress =
      phase + (0.5 - i / tail.length) * 0.18 * Math.sin(phase * Math.PI);
    const angle = (turn * (1 - Math.cos(progress * Math.PI))) / 2;
    x += dx * Math.cos(angle) - dy * Math.sin(angle);
    y += dx * Math.sin(angle) + dy * Math.cos(angle);
    joints.push([x, y]);
  }

  ctx.lineCap = 'round';
  function stroke(
    color: string,
    width: number,
    dx: number,
    dy: number,
    start = 0,
  ) {
    ctx.strokeStyle = color;
    for (let i = start + 1; i < joints.length; i++) {
      const [ax, ay] = joints[i - 1];
      const [bx, by] = joints[i];
      ctx.lineWidth = width - i * 0.26;
      ctx.beginPath();
      const [cx, cy] = joints[i + 1] ?? joints[i];
      ctx.moveTo((ax + bx) / 2 + dx, (ay + by) / 2 + dy);
      ctx.quadraticCurveTo(
        bx + dx,
        by + dy,
        (cx + bx) / 2 + dx,
        (cy + by) / 2 + dy,
      );
      ctx.stroke();
    }
  }
  stroke('#16144949', 12, -1, 2);
  stroke('#0c1249', 11.5, 0, 0);
  stroke('#865477', 9, 1.5, 0, 6);
  stroke('#1a2061', 8.5, 0, 0);
  stroke('#121958', 6, -0.8, -0.5, 6);
  ctx.fillStyle = '#192064';
  ctx.fillRect(253, 817, 8, 8);
}

// Each seed head begins where its stalk disappears into the dark foreground.
// The stem stays rooted. The lighter grains at the tip travel further in a gust.
type Reed = [x: number, y: number, length: number, rise: number, light: number];

function paintReeds(ctx: Brush, reeds: Reed[], phase: number) {
  for (const [x, y, length, rise, light] of reeds) {
    const wind = -Math.cos(phase * Math.PI + 0.22 * Math.sin(x));
    const bend = wind * (length / 11);
    const stem = (t: number) => [
      x + length * t + bend * t * t,
      y - rise * t * (2 - t) + bend * t * t * 0.85 + 2 * t ** 7,
    ];
    // Short square dabs, in the same three sunset tones as the wildflowers.
    function stroke(
      at: (t: number) => number[],
      weight: number,
      color: string,
    ) {
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const [px, py] = at(i / 24);
        ctx.rect(Math.round(px), Math.round(py), 2, weight);
      }
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.globalAlpha = light;
    stroke((t) => stem(t * 0.77 - 0.07), 3, '#39275d');
    stroke((t) => stem(t * 0.69), 2, '#c48291');
    function grain(
      start: number,
      span: number,
      arch: number,
      lift: number,
      weight: number,
      color: string,
    ) {
      const [sx, sy] = stem(start);
      const tuft = (t: number) => [
        sx + t * (length * span + 0.45 * bend),
        sy - arch * 4 * t * (1 - t) + (bend * 0.4 - lift) * t,
      ];
      stroke(tuft, weight + 1, '#875080');
      stroke(tuft, weight, color);
      stroke((t) => tuft(0.14 + t * 0.45), 1, '#ffc694');
    }
    if (rise > 20) grain(0.01, 0.32, 2.3, rise * 0.21, 2, '#bd83a2');
    grain(0.19, 0.42, 3.8, rise * 0.08, 2, '#cd8da0');
    grain(0.41, 0.36, 2.7, -1.7, 2, '#e3989e');
    grain(0.62, 0.36, 2.5, -1, 3, '#f6a282');
    ctx.globalAlpha = 1;
  }
}

// Only the small silhouettes vacated by the moving tips need a background.
// Continue the horizontal bands of water from clear areas on the same scanline.
function sea(
  ctx: Brush,
  image: HTMLImageElement,
  path: string,
  x: number,
  y: number,
  width: number,
  height: number,
  sample: number,
) {
  ctx.save();
  ctx.clip(new Path2D(path));
  ctx.drawImage(image, sample, y, 35, height, x, y, width, height);
  ctx.restore();
}

function paintNear(ctx: Brush, image: HTMLImageElement, phase: number) {
  sea(
    ctx,
    image,
    'M414 831Q432 788 462 793V805L442 827Z M445 839Q469 797 506 806V822L485 836Z M531 849Q552 805 592 817V832L566 848Z',
    412,
    788,
    183,
    65,
    591,
  );
  paintReeds(
    ctx,
    [
      [420, 827, 36, 30, 0.83],
      [450, 836, 49, 26, 0.98],
      [537, 846, 48, 26, 1],
    ],
    phase,
  );
}

function paintFar(ctx: Brush, image: HTMLImageElement, phase: number) {
  sea(
    ctx,
    image,
    'M628 890Q657 856 689 870V881L658 894Z M719 898Q740 862 771 865V877L741 897Z M757 904Q788 873 820 892V904L762 908Z',
    625,
    857,
    200,
    53,
    995,
  );
  paintReeds(
    ctx,
    [
      [633, 887, 49, 17, 0.74],
      [725, 896, 40, 27, 0.41],
      [763, 903, 50, 15, 0.47],
    ],
    phase,
  );
}

function paintLeft(ctx: Brush, _image: HTMLImageElement, phase: number) {
  const shade = ctx.createLinearGradient(0, 684, 0, 744);
  shade.addColorStop(0, '#36358a');
  shade.addColorStop(0.67, '#3b3b96');
  shade.addColorStop(1, '#4443a5');
  ctx.fillStyle = shade;
  ctx.fill(
    new Path2D(
      'M5 722Q22 681 51 684V693L30 718Z M33 729Q55 690 86 701V712L60 727Z M87 740Q111 709 140 721V731L116 742Z',
    ),
  );
  paintReeds(
    ctx,
    [
      [11, 720, 35, 32, 0.48],
      [38, 727, 43, 25, 1],
      [93, 739, 42, 17, 0.59],
    ],
    phase,
  );
}

export const sprites: Sprite[] = [
  {
    name: 'tail',
    x: 244,
    y: 810,
    width: 74,
    height: 64,
    frames: 17,
    timeline: [
      [0, 0],
      [1250, 0],
      [2090, 16],
      [2250, 16],
      [3480, 0],
      [3780, 4],
      [4210, 0],
      [8380, 0],
      [9020, 9],
      [9910, 0],
      [13700, 0],
    ],
    paint: paintTail,
  },
  {
    name: 'grass-left',
    x: 0,
    y: 676,
    width: 152,
    height: 77,
    frames: 13,
    timeline: [
      [0, 6],
      [1500, 12],
      [3540, 1],
      [4980, 8],
      [6760, 0],
      [8100, 6],
    ],
    paint: paintLeft,
  },
  {
    name: 'grass-near',
    x: 403,
    y: 783,
    width: 200,
    height: 78,
    frames: 15,
    timeline: [
      [0, 4],
      [1800, 14],
      [3450, 3],
      [4600, 7],
      [6000, 0],
      [6980, 4],
    ],
    paint: paintNear,
  },
  {
    name: 'grass-far',
    x: 623,
    y: 857,
    width: 207,
    height: 60,
    frames: 15,
    timeline: [
      [0, 2],
      [2100, 14],
      [3830, 0],
      [5730, 9],
      [7370, 2],
    ],
    paint: paintFar,
  },
];
