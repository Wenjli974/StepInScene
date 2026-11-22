import * as THREE from 'three';

/** 答对时蹦出来、结尾时从天上撒下来的彩色纸片 */

const CAPACITY = 260;
const GRAVITY = 5.5;
const COLORS = ['#f2766b', '#ffd45e', '#8fd6b4', '#9fd4f2', '#d7a6e8', '#ffffff'].map(
  (color) => new THREE.Color(color),
);

interface Piece {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
  angle: THREE.Euler;
  life: number;
}

export class Confetti {
  readonly mesh: THREE.InstancedMesh;
  private pieces: Array<Piece | null> = new Array(CAPACITY).fill(null);
  private next = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly turn = new THREE.Quaternion();
  private readonly size = new THREE.Vector3(1, 1, 1);
  private readonly gone = new THREE.Matrix4().makeScale(0, 0, 0);

  constructor() {
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.13, 0.2),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
      CAPACITY,
    );
    this.mesh.frustumCulled = false;
    for (let index = 0; index < CAPACITY; index++) {
      this.mesh.setMatrixAt(index, this.gone);
      this.mesh.setColorAt(index, COLORS[index % COLORS.length]);
    }
  }

  /** 从一个点向四周蹦出去 */
  burst(centre: THREE.Vector3, count = 26): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.2;
      this.spawn(
        centre.clone(),
        new THREE.Vector3(Math.cos(angle) * speed, 3 + Math.random() * 3, Math.sin(angle) * speed),
        1.6,
      );
    }
  }

  /** 在一个点的上空撒下来 */
  rain(centre: THREE.Vector3, count = 200): void {
    for (let i = 0; i < count; i++) {
      this.spawn(
        new THREE.Vector3(
          centre.x + (Math.random() - 0.5) * 12,
          centre.y + 5 + Math.random() * 7,
          centre.z + (Math.random() - 0.5) * 7,
        ),
        new THREE.Vector3((Math.random() - 0.5) * 1.5, -Math.random() * 1.5, (Math.random() - 0.5) * 1.5),
        6,
      );
    }
  }

  private spawn(position: THREE.Vector3, velocity: THREE.Vector3, life: number): void {
    this.pieces[this.next] = {
      position,
      velocity,
      spin: new THREE.Vector3(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4),
      angle: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      life,
    };
    this.next = (this.next + 1) % CAPACITY;
  }

  update(dt: number): void {
    let changed = false;
    this.pieces.forEach((piece, index) => {
      if (!piece) return;
      changed = true;
      piece.life -= dt;
      if (piece.life <= 0 || piece.position.y < 0) {
        this.pieces[index] = null;
        this.mesh.setMatrixAt(index, this.gone);
        return;
      }
      // 纸片很轻：下落有个上限，像飘下来
      piece.velocity.y = Math.max(piece.velocity.y - GRAVITY * dt, -2.2);
      piece.velocity.x *= 1 - dt * 0.8;
      piece.velocity.z *= 1 - dt * 0.8;
      piece.position.addScaledVector(piece.velocity, dt);
      piece.angle.x += piece.spin.x * dt;
      piece.angle.y += piece.spin.y * dt;
      piece.angle.z += piece.spin.z * dt;
      this.matrix.compose(piece.position, this.turn.setFromEuler(piece.angle), this.size);
      this.mesh.setMatrixAt(index, this.matrix);
    });
    if (changed) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
