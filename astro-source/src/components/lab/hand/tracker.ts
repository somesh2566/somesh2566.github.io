// Hand tracking for "Turn it with your hand". Loaded only after the visitor clicks "Turn on the camera".
// MediaPipe Tasks Vision HandLandmarker runs on this device (wasm + GPU); the wasm files and the model are
// self-hosted under /lab/hand/. No frame ever leaves the browser.
import { FilesetResolver, HandLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision';

const BASE = '/lab/hand';

export type Gesture =
  | { kind: 'none' }
  /** x, y: palm centre, mirrored (as the visitor sees themself), 0..1. spread: thumb-to-index gap / palm size,
   *  about 0.1 pinched to 1.4 wide open. open: at least two of the other fingers are stretched out. */
  | { kind: 'hand'; x: number; y: number; spread: number; open: boolean };

export type Tracker = {
  video: HTMLVideoElement;
  /** Run detection on the newest camera frame (if there is one). Returns null when there is no new frame. */
  detect(now: number): { gesture: Gesture; landmarks: NormalizedLandmark[] | null } | null;
  stop(): void;
};

// MediaPipe's wasm writes its internal info and warning log lines (glog format: "I1216 19:53:00.12 ... file.cc:408] ...")
// to the console. They are not errors on this page, so drop just those lines; anything else, and errors, pass through.
let quiet = false;
function quietMediaPipeLogs() {
  if (quiet) return;
  quiet = true;
  const glog = /^[IW]\d{4} \d\d:\d\d:\d\d\.\d+\s+\d+ [\w.]+:\d+\]/;
  for (const level of ['log', 'info', 'warn'] as const) {
    const orig = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      if (typeof args[0] === 'string' && (glog.test(args[0]) || args[0] === 'Graph successfully started running.')) return;
      orig(...args);
    };
  }
}

let landmarkerP: Promise<HandLandmarker> | null = null;
function loadLandmarker() {
  if (!landmarkerP) {
    quietMediaPipeLogs();
    landmarkerP = (async () => {
      const files = await FilesetResolver.forVisionTasks(`${BASE}/wasm`);
      const make = (delegate: 'GPU' | 'CPU') =>
        HandLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: `${BASE}/hand_landmarker.task`, delegate },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      try {
        return await make('GPU');
      } catch {
        return await make('CPU');
      }
    })();
    landmarkerP.catch(() => (landmarkerP = null));
  }
  return landmarkerP;
}

export class CameraError extends Error {
  constructor(public reason: 'denied' | 'missing' | 'busy' | 'unsupported' | 'model', message: string) {
    super(message);
  }
}

const d2 = (a: NormalizedLandmark, b: NormalizedLandmark) => Math.hypot(a.x - b.x, a.y - b.y);

function classify(lm: NormalizedLandmark[], aspect: number): Gesture {
  // Work in a square space so the gap does not depend on the camera's aspect ratio
  const p = lm.map((l) => ({ x: l.x * aspect, y: l.y, z: l.z }));
  const palm = d2(p[0], p[9]) || 1e-3;
  const cx = [0, 5, 9, 13, 17].reduce((s, i) => s + lm[i].x, 0) / 5;
  const cy = [0, 5, 9, 13, 17].reduce((s, i) => s + lm[i].y, 0) / 5;
  const x = 1 - cx; // mirrored
  const y = cy;
  const spread = d2(p[4], p[8]) / palm;
  // A finger is out when its tip is clearly farther from the wrist than its middle joint
  const out = (tip: number, pip: number) => d2(p[0], p[tip]) > d2(p[0], p[pip]) * 1.12;
  const others = [out(12, 10), out(16, 14), out(20, 18)].filter(Boolean).length;
  return { kind: 'hand', x, y, spread, open: others >= 2 };
}

export async function startTracker(onProgress?: (step: 'model' | 'camera') => void): Promise<Tracker> {
  if (!navigator.mediaDevices?.getUserMedia) throw new CameraError('unsupported', 'This browser has no camera access.');
  onProgress?.('model');
  // Ask for the camera and load the model at the same time
  const streamP = navigator.mediaDevices
    .getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 } }, audio: false })
    .catch((err: DOMException) => {
      if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') throw new CameraError('denied', 'Camera blocked.');
      if (err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError') throw new CameraError('missing', 'No camera found.');
      if (err?.name === 'NotReadableError' || err?.name === 'AbortError') throw new CameraError('busy', 'Camera in use.');
      throw new CameraError('unsupported', String(err));
    });
  const modelP = loadLandmarker().catch((err) => {
    throw new CameraError('model', String(err));
  });
  let stream: MediaStream;
  try {
    stream = await streamP;
  } catch (err) {
    modelP.catch(() => {});
    throw err;
  }
  onProgress?.('camera');
  let landmarker: HandLandmarker;
  try {
    landmarker = await modelP;
  } catch (err) {
    stream.getTracks().forEach((t) => t.stop());
    throw err;
  }

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.srcObject = stream;
  await video.play().catch(() => {});
  if (!video.videoWidth) await new Promise<void>((r) => video.addEventListener('loadeddata', () => r(), { once: true }));

  let lastTime = -1;
  let lastTs = 0;
  let stopped = false;
  return {
    video,
    detect(now: number) {
      if (stopped || video.readyState < 2 || video.currentTime === lastTime) return null;
      lastTime = video.currentTime;
      const ts = Math.max(now, lastTs + 1); // timestamps must increase
      lastTs = ts;
      const res = landmarker.detectForVideo(video, ts);
      const lm = res.landmarks?.[0];
      if (!lm) return { gesture: { kind: 'none' }, landmarks: null };
      return { gesture: classify(lm, video.videoWidth / (video.videoHeight || 1)), landmarks: lm };
    },
    stop() {
      stopped = true;
      stream.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    },
  };
}

export const CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];
