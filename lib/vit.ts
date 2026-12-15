/**
 * Vit, el personaje de CVit: el logo con ojos, brazos y pies.
 * Cada articulación es un muelle que persigue la pose del gesto activo; por eso tiene peso y enlaza gestos sin cortes.
 * No usa librerías ni depende de React: calcula los trazos y `components/vit.tsx` los dibuja.
 */

export type VitAction = "idle" | "wave" | "point" | "work" | "celebrate" | "walk" | "dazzle"

/** Cómo camina. Lo marca quien lo desplaza, para que los pies no patinen. */
export type VitGait = {
  /** Pasos dados, en ciclos completos. */
  stride: number
}
/** Lo que se adelanta cada pie respecto a la cadera, en unidades del dibujo. */
const FOOTSTEP = 18
/** Lo que avanza en un ciclo de dos pasos. */
export const VIT_STRIDE = FOOTSTEP * 4

export const VIT_PARTS = ["ground", "confettiLight", "confetti", "lines", "arm", "legs", "body", "root", "arrow", "eyes"] as const
export type VitPart = (typeof VIT_PARTS)[number]
export type VitFrame = Record<VitPart, string> & { linesOpacity: number }

export const VIT_VIEWBOX = "-42 -78 256 236"

/** Ángulos en grados (0 = derecha, 90 = abajo). En reposo es exactamente el logo. */
const REST = {
  x: 0, y: 0, lean: 0, squash: 1,
  // La raíz del logo es el brazo derecho: brazo, antebrazo y mano.
  upperAngle: -75.4, upperLength: 95, foreAngle: 0, foreLength: 15, handAngle: 0, handLength: 15,
  // Brazo izquierdo.
  armAngle: 125, elbowAngle: 100, armLength: 17,
  // Punta de los pies: -1 hacia la izquierda (como en el logo), 1 hacia donde camina.
  toes: -1,
  foot1X: 40, foot1Y: 144, foot2X: 66, foot2Y: 144, airborne: 0, kick1: 0, kick2: 0,
  lookX: 0, lookY: 0, open: 1, happy: 0,
  arrow: 0, page: 0,
}
type Joint = keyof typeof REST
type Pose = Record<Joint, number>
type Point = [number, number]

const BODY = [4.2, 0.5], ARM = [3.6, 0.38], HAND = [5, 0.32], FOOT = [7, 0.7], EYE = [7, 0.75], LID = [16, 0.9], POP = [5, 0.4]
/** Al caminar los pies siguen el paso exacto, sin el retraso del muelle. */
const STEPPING = [24, 1]
/** Frecuencia (Hz) y amortiguación de cada muelle: cuanto menor la segunda, más rebota. */
const SPRINGS: Record<Joint, number[]> = {
  x: BODY, y: BODY, lean: BODY, squash: BODY,
  upperAngle: ARM, upperLength: ARM, foreAngle: ARM, foreLength: ARM, handAngle: HAND, handLength: HAND,
  armAngle: ARM, elbowAngle: HAND, armLength: ARM,
  toes: FOOT, foot1X: FOOT, foot1Y: FOOT, foot2X: FOOT, foot2Y: FOOT, airborne: FOOT, kick1: ARM, kick2: ARM,
  lookX: EYE, lookY: EYE, open: LID, happy: EYE,
  arrow: POP, page: BODY,
}
const JOINTS = Object.keys(REST) as Joint[]

const { sin, cos, min, max, abs, PI } = Math
const RAD = PI / 180
const STEP = 1 / 240
const clamp = (value: number, low = 0, high = 1) => min(high, max(low, value))
const mix = (from: number, to: number, k: number) => from + (to - from) * k
const ease = (time: number, from: number, to: number) => {
  const k = clamp((time - from) / (to - from))
  return k * k * (3 - 2 * k)
}
const within = (time: number, from: number, to: number) => time >= from && time < to
const reach = ([x, y]: Point, angle: number, length: number): Point => [x + cos(angle * RAD) * length, y + sin(angle * RAD) * length]
const toPath = (points: Point[]) => "M" + points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")

const DURATION: Record<VitAction, number> = { idle: 9, wave: 3.8, point: 4.2, work: 5.6, celebrate: 5, walk: Infinity, dazzle: 3.6 }
/** Momento más expresivo de cada gesto: es la imagen fija cuando se pide menos movimiento. */
const STILL_AT: Record<VitAction, number> = { idle: 0.02, wave: 1.3, point: 1, work: 3.9, celebrate: 1.62, walk: 0.5, dazzle: 1 }
const LINE_TIME = 0.98
const LINE_Y = [48, 64, 80, 96]

type Confetti = { x: number; y: number; vx: number; vy: number; angle: number; spin: number; light: boolean; life: number }

export class VitEngine {
  private pose: Pose = { ...REST }
  private velocity = Object.fromEntries(JOINTS.map((joint) => [joint, 0])) as Pose
  private clock = 0
  private time = 0
  private blink = 1.5
  private fringe = 0
  private fringeVelocity = 0
  private flip = 0
  private lift = 0
  private bursts = 0
  private confetti: Confetti[] = []
  private lines = [0, 0, 0, 0]
  private writing = -1
  /** Hacia dónde mira, de -1 a 1 en cada eje; null = al frente. */
  look: Point | null = null
  gait: VitGait = { stride: 0 }

  constructor(
    private action: VitAction,
    /** Repite el gesto; si no, lo hace una vez y se queda en reposo. */
    private loop = false
  ) {}

  play(action: VitAction, loop: boolean) {
    this.loop = loop
    if (action === this.action) return
    this.action = action
    this.restart()
  }

  /** Caminar es el único gesto que no termina solo. */
  get walking() {
    return this.action === "walk"
  }

  private restart() {
    this.time = 0
    this.bursts = 0
    this.lines = [0, 0, 0, 0]
    this.writing = -1
  }

  still() {
    for (let time = 0; time < STILL_AT[this.action]; time += STEP) this.advance(STEP)
    return this.frame()
  }

  tick(seconds: number) {
    const steps = Math.ceil(seconds / STEP)
    for (let i = 0; i < steps; i++) this.advance(seconds / steps)
    return this.frame()
  }

  private target(): Pose {
    const to: Pose = { ...REST }
    const t = this.time
    this.flip = 0
    this.lift = 0
    this.writing = -1

    const breath = sin(this.clock * 2.6)
    to.squash += breath * 0.012
    to.armAngle += breath * 3
    to.handAngle += breath * 2
    if (this.look && (this.action === "idle" || this.action === "wave")) {
      to.lookX = this.look[0] * 6
      to.lookY = this.look[1] * 6
      to.lean = this.look[0] * 2
    }

    if (this.action === "idle") {
      if (within(t, 3.2, 4.1)) to.foot2Y -= 5 * abs(sin((t - 3.2) * PI * 3.3))
      if (within(t, 6, 7.4)) Object.assign(to, { lean: -4, x: -3, armAngle: 165, elbowAngle: 250, lookX: 4, lookY: -5 })
    } else if (this.action === "wave") {
      if (t < 0.28) Object.assign(to, { y: 12, squash: 0.86, upperAngle: -62, foreAngle: 30, handAngle: 50, armAngle: 95, lookY: 3 })
      else if (t < 0.5) Object.assign(to, { y: -20, squash: 1.14, airborne: 1, kick1: 15, kick2: -15, upperAngle: -84, foreAngle: -80, handAngle: -80, armAngle: 190, elbowAngle: 200, happy: 1 })
      else if (t < 2.7) {
        const swing = sin((t - 0.5) * PI * 3.8)
        Object.assign(to, {
          happy: 1, x: -2, y: abs(swing) * 2.5, lean: -5 + swing * 2.5,
          upperAngle: -80 + swing * 4, foreAngle: -62 + swing * 26, handAngle: -62 + swing * 58, foreLength: 19, handLength: 19,
          armAngle: 150 - swing * 10, elbowAngle: 215 - swing * 18,
        })
      } else if (t < 3) Object.assign(to, { y: 4, squash: 0.96, lookX: 2 })
    } else if (this.action === "point") {
      if (t < 0.35) Object.assign(to, { lean: -9, x: -9, y: 5, squash: 0.95, upperAngle: -86, upperLength: 84, foreAngle: -100, handAngle: -135, armAngle: 60, elbowAngle: 20, lookX: -3 })
      else if (t < 3.3) {
        const jab = within(t, 1.15, 1.35) || within(t, 1.6, 1.8) ? 1 : 0
        const asking = within(t, 2, 2.8)
        Object.assign(to, {
          x: 9 + jab * 7, y: 4, lean: 5 + jab * 3, foot2X: 84,
          upperAngle: -64, upperLength: 60, foreAngle: -7, handAngle: -5, foreLength: 23 + jab * 6, handLength: 23 + jab * 6, arrow: 1 + jab * 0.18,
          armAngle: 150, elbowAngle: 45, armLength: 19, lookX: asking ? -2 : 7, lookY: asking ? 0 : 2, happy: asking ? 1 : 0,
        })
      } else if (t < 3.6) to.lean = -3
    } else if (this.action === "work") {
      if (t < LINE_TIME * 4) {
        const line = min(3, Math.floor(t / LINE_TIME))
        const k = t / LINE_TIME - line
        const across = ease(k, 0.12, 0.86)
        const scribbling = within(k, 0.12, 0.86)
        Object.assign(to, {
          foreAngle: 0, foreLength: mix(128, line === 3 ? 152 : 170, across) - 112,
          handAngle: 90, handLength: LINE_Y[line] - 24 + (scribbling ? sin(t * 46) * 4 : -9),
          lookX: mix(3, 8, across), lookY: mix(0, 7, line / 3), open: 0.8,
          lean: mix(1, 4, across), y: 2 + abs(sin(t * PI * 2.04)) * 2, foot1Y: REST.foot1Y - max(0, sin(t * PI * 4.1)) * 5,
          armAngle: line === 2 ? 200 : 150, elbowAngle: line === 2 ? 262 : 200 + sin(t * 9) * 14,
        })
        if (k >= 0.12) this.writing = line
      } else if (t < 4.35) Object.assign(to, { lean: -7, x: -5, y: 7, foreAngle: 20, foreLength: 30, handAngle: 60, happy: 1 })
      else if (t < 4.9) Object.assign(to, { lean: 8, upperAngle: -60, foreAngle: -25, handAngle: -40, foreLength: 26, handLength: 22, page: 1, happy: 1, armAngle: 180 })
      else this.lines = [0, 0, 0, 0]
    } else if (this.action === "walk") {
      const { stride } = this.gait
      const swing = sin(stride * 2 * PI)
      const foot = (offset: number) => {
        const phase = (((stride + offset) % 1) + 1) % 1
        // Medio ciclo apoyado, yendo hacia atrás; el otro medio en el aire, adelantándose.
        const planted = phase < 0.5
        const x = planted ? mix(FOOTSTEP, -FOOTSTEP, phase * 2) : mix(-FOOTSTEP, FOOTSTEP, ease(phase, 0.5, 1))
        return { x: 53 + x, y: 144 - (planted ? 0 : sin((phase - 0.5) * 2 * PI) * 10) }
      }
      const one = foot(0)
      const two = foot(0.5)
      Object.assign(to, {
        toes: 1, foot1X: one.x, foot1Y: one.y, foot2X: two.x, foot2Y: two.y,
        y: 2 + abs(swing) * 3, lean: 3, lookX: 5, lookY: 1,
        upperAngle: -74 + swing * 4, foreAngle: 4 + swing * 16, handAngle: 12 + swing * 22,
        armAngle: 95 - swing * 26, elbowAngle: 70 - swing * 30,
      })
    } else if (this.action === "dazzle") {
      // Lo ilumina el foco: da un respingo, se tapa con el brazo, se asoma y saluda.
      to.toes = 1
      const [x, y] = this.look ?? [0, 0]
      if (t < 0.24) Object.assign(to, { y: -9, squash: 1.12, lean: -8, open: 1.35, armAngle: 200, elbowAngle: 230, upperAngle: -66, foreAngle: -40, handAngle: -40 })
      else if (t < 1.6) {
        const shiver = sin(t * 34) * 0.8
        Object.assign(to, { x: -4 + shiver, y: 5, squash: 0.94, lean: -8, open: 0.14, armAngle: 282, elbowAngle: 362, armLength: 30, upperAngle: -68, foreAngle: 30, handAngle: 60 })
      } else if (t < 2.2) Object.assign(to, { lean: -3, open: 0.6, armAngle: 265, elbowAngle: 340, armLength: 27, lookX: x * 6, lookY: y * 6 })
      else {
        const swing = sin((t - 2.2) * PI * 3.8)
        Object.assign(to, {
          happy: 1, y: abs(swing) * 2.5, lean: -4 + swing * 2.5,
          upperAngle: -80 + swing * 4, foreAngle: -62 + swing * 26, handAngle: -62 + swing * 58, foreLength: 19, handLength: 19,
        })
      }
    } else {
      if (t < 0.34) Object.assign(to, { y: 17, squash: 0.78, upperAngle: -50, foreAngle: 60, handAngle: 80, armAngle: 80, elbowAngle: 70, open: 0.6 })
      else if (t < 1.06) Object.assign(to, { airborne: 1, squash: 1.1, happy: 1, kick1: 45, kick2: -35, upperAngle: -84, foreAngle: -70, handAngle: -70, armAngle: 215, elbowAngle: 235, armLength: 20 })
      else if (t < 1.26) Object.assign(to, { y: 15, squash: 0.78, happy: 1, upperAngle: -58, foreAngle: 20, armAngle: 170, elbowAngle: 160, foot1X: 32, foot2X: 76 })
      else if (t < 4.3) {
        const beat = sin((t - 1.26) * 2.1 * PI)
        const right = beat > 0
        Object.assign(to, {
          happy: 1, x: beat * 8, lean: beat * 9, y: mix(8, -6, abs(beat)), squash: mix(0.92, 1.05, abs(beat)),
          upperAngle: -78 + beat * 7, foreAngle: right ? -75 : 15, handAngle: right ? -95 : 45, foreLength: 19, handLength: 19,
          armAngle: right ? 120 : 212, elbowAngle: right ? 95 : 245, armLength: 20,
          foot1Y: REST.foot1Y - max(0, -beat) * 13, foot2Y: REST.foot2Y - max(0, beat) * 13,
        })
      }
      this.flip = 360 * ease(t, 0.4, 1.02)
      this.lift = within(t, 0.34, 1.06) ? 62 * sin((PI * (t - 0.34)) / 0.72) : 0
      if (this.bursts === 0 && t > 0.62) this.burst(54, -10, 34)
      if (this.bursts === 1 && t > 2.3) this.burst(130, -20, 14)
      if (this.bursts === 2 && t > 3.2) this.burst(-6, -10, 14)
    }
    return to
  }

  private burst(x: number, y: number, count: number) {
    this.bursts++
    for (let i = 0; i < count; i++) {
      const angle = -PI / 2 + (Math.random() - 0.5) * 2.5
      const speed = 90 + Math.random() * 170
      this.confetti.push({
        x, y, vx: cos(angle) * speed, vy: sin(angle) * speed,
        angle: Math.random() * 6, spin: (Math.random() - 0.5) * 16, light: i % 3 !== 0, life: 1.5 + Math.random() * 0.6,
      })
    }
  }

  private advance(dt: number) {
    this.clock += dt
    this.time += dt
    if (this.time >= DURATION[this.action]) {
      if (!this.loop) this.action = "idle"
      this.restart()
    }

    const to = this.target()
    this.blink -= dt
    if (this.blink < 0.11) to.open = 0.05
    if (this.blink < 0) this.blink = 1.6 + Math.random() * 3

    const { pose, velocity } = this
    const before = velocity.y + velocity.lean * 0.8
    for (const joint of JOINTS) {
      const stepping = this.action === "walk" && SPRINGS[joint] === FOOT && joint !== "toes"
      const [frequency, damping] = stepping ? STEPPING : SPRINGS[joint]
      const w = 2 * PI * frequency
      velocity[joint] += (w * w * (to[joint] - pose[joint]) - 2 * damping * w * velocity[joint]) * dt
      pose[joint] += velocity[joint] * dt
    }

    // La barra de arriba de la C va suelta, como un flequillo: se queda atrás cuando el cuerpo se mueve.
    const pull = clamp((velocity.y + velocity.lean * 0.8 - before) / dt, -6000, 6000)
    this.fringeVelocity += (-this.fringe * 900 - this.fringeVelocity * 14 - pull * 0.22) * dt
    this.fringe = clamp(this.fringe + this.fringeVelocity * dt, -14, 14)

    for (const piece of this.confetti) {
      piece.vy += 300 * dt
      piece.vx *= 1 - 1.3 * dt
      piece.vy *= 1 - 0.9 * dt
      piece.x += piece.vx * dt
      piece.y += piece.vy * dt
      piece.angle += piece.spin * dt
      piece.life -= dt
    }
    if (this.confetti.length > 0) this.confetti = this.confetti.filter((piece) => piece.life > 0 && piece.y < 150)
    if (this.writing >= 0) this.lines[this.writing] = max(this.lines[this.writing], 112 + pose.foreLength)
  }

  private frame(): VitFrame {
    const { pose, lift } = this
    const lean = pose.lean * RAD
    const flip = this.flip * RAD
    const tall = pose.squash
    const wide = 1 / Math.sqrt(tall)

    // Del cuerpo al lienzo: se aplasta y se inclina desde la cadera, y en la voltereta gira sobre su centro.
    const place = ([px, py]: Point): Point => {
      const a = (px - 54) * wide
      const b = (py - 116) * tall
      let x = 54 + a * cos(lean) - b * sin(lean)
      let y = 116 + a * sin(lean) + b * cos(lean)
      if (flip) {
        const dx = x - 58
        const dy = y - 76
        x = 58 + dx * cos(flip) - dy * sin(flip)
        y = 76 + dx * sin(flip) + dy * cos(flip)
      }
      return [x + pose.x, y + pose.y - lift]
    }
    const draw = (points: Point[]) => toPath(points.map(place))

    const elbow = reach([88, 116], pose.upperAngle, pose.upperLength)
    const wrist = reach(elbow, pose.foreAngle, max(4, pose.foreLength))
    const hand = reach(wrist, pose.handAngle, max(4, pose.handLength))
    const arrow = max(0, pose.arrow) * 20
    const leftElbow = reach([24, 76], pose.armAngle, pose.armLength)

    // Los pies se quedan apoyados aunque el cuerpo baje: la rodilla se dobla. En el aire siguen al cuerpo.
    const air = clamp(pose.airborne)
    const leg = (hipX: number, footX: number, footY: number, kick: number) => {
      const hip = place([hipX, 114])
      const hanging = place(reach([hipX, 114], 90 + kick, 26))
      const foot: Point = [mix(footX, hanging[0], air), mix(footY, hanging[1], air)]
      const dx = foot[0] - hip[0]
      const dy = foot[1] - hip[1]
      const distance = max(0.01, Math.hypot(dx, dy))
      const bend = distance < 30 ? Math.sqrt(900 - distance * distance) / 2 : 0
      const knee: Point = [(hip[0] + foot[0]) / 2 - (dy / distance) * bend, (hip[1] + foot[1]) / 2 + (dx / distance) * bend]
      const tilt = air * (pose.lean + this.flip + kick) + (clamp((144 - footY) / 14) * (1 - air) * 0.5) / RAD
      return toPath([hip, knee, foot, reach(foot, tilt, 13 * pose.toes)])
    }

    const happy = clamp(pose.happy)
    const open = max(0.06, pose.open) * 8
    const eye = (x: number) => {
      const shape: Point[] = [[mix(0, -7, happy), mix(-open, 5, happy)], [0, mix(0, -5, happy)], [mix(0, 7, happy), mix(open, 5, happy)]]
      return draw(shape.map(([dx, dy]): Point => [x + dx + pose.lookX, 52 + dy + pose.lookY]))
    }

    const away = clamp(pose.page, 0, 1.3) * 70
    const ground = max(10, 44 - (lift + max(0, -pose.y)) * 0.5)
    const pieces = (light: boolean) =>
      this.confetti
        .filter((piece) => piece.light === light)
        .map((piece) => {
          const half = 4.5 * clamp(piece.life * 2.5)
          const dx = cos(piece.angle) * half
          const dy = sin(piece.angle) * half
          return toPath([[piece.x - dx, piece.y - dy], [piece.x + dx, piece.y + dy]])
        })
        .join("")

    return {
      ground: toPath([[50 + pose.x - ground, 151], [60 + pose.x + ground, 151]]),
      confettiLight: pieces(true),
      confetti: pieces(false),
      lines: this.lines.map((x, i) => (x > 127 ? toPath([[124 + away, 57 + i * 16 - away / 2], [x + 3 + away, 57 + i * 16 - away / 2]]) : "")).join(""),
      linesOpacity: clamp(1 - pose.page * 1.05),
      arm: draw([[24, 76], leftElbow, reach(leftElbow, pose.elbowAngle, pose.armLength)]),
      legs: leg(40, pose.foot1X, pose.foot1Y, pose.kick1) + leg(66, pose.foot2X, pose.foot2Y, pose.kick2),
      body: draw([[78, 24 + this.fringe], [52, 24 + this.fringe / 4], [24, 24], [24, 116], [88, 116]]),
      root: draw([[68, 70], [88, 116], elbow, wrist, hand]),
      arrow: arrow > 1.5 ? draw([reach(hand, pose.handAngle + 135, arrow), reach(hand, pose.handAngle, 4), reach(hand, pose.handAngle - 135, arrow)]) : "",
      eyes: eye(41) + eye(62),
    }
  }
}
