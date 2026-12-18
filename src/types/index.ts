/** Core domain types for IlmHub Circuits. */

export interface Point {
  x: number;
  y: number;
}

export type Rotation = 0 | 90 | 180 | 270;

/** Electrical role of a pin. Used for tooltips and basic design checks. */
export type PinKind =
  | 'power_out' // supplies voltage (Arduino 5V, battery +)
  | 'power_in' // needs supply (module VCC)
  | 'ground'
  | 'digital' // MCU digital I/O
  | 'analog' // MCU analog input / sensor analog output
  | 'input' // logic input of a module (TRIG, DIN, CLK, IN)
  | 'output' // logic output of a module (ECHO, OUT, DO)
  | 'bidir' // bidirectional data (SDA, DIO, DATA)
  | 'passive' // two-terminal parts, contacts, coils
  | 'control' // RESET, AREF, IOREF, jumpers
  | 'nc'
  | 'connector'; // multi-contact connector (USB)

/**
 * How a pin mates physically.
 * - plug: male lead / male header pin — fits into a socket at the same position.
 * - socket: breadboard hole / female header — accepts a plug at the same position.
 * - none: screw terminal, solder pad or connector that only accepts wires.
 */
export type PinMate = 'plug' | 'socket' | 'none';

export interface PinDef {
  id: string;
  /** Exact technical label (never translated). */
  label: string;
  /** Local coordinates in the unrotated component frame (1 unit = 0.254 mm). */
  x: number;
  y: number;
  kind: PinKind;
  mate: PinMate;
  /** Supply voltage provided (power_out) */
  voltage?: number;
  /** Maximum allowed supply / logic voltage on this pin */
  vmax?: number;
  /** Technical function tags such as PWM, SDA, MOSI. */
  tags?: string[];
  /** Pins that should normally be connected for the part to work. */
  required?: boolean;
}

export type PropValue = string | number | boolean;

export interface PropOption {
  value: string;
  /** i18n key or literal label */
  label: string;
}

export interface PropDef {
  key: string;
  /** i18n key */
  label: string;
  type: 'select' | 'number' | 'text' | 'boolean';
  options?: PropOption[];
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
  unit?: string;
  default: PropValue;
  /** set automatically by the editor (e.g. resistor lead length); not shown in property panels */
  hidden?: boolean;
}

export type Category =
  | 'basic'
  | 'boards'
  | 'displays'
  | 'sensors'
  | 'input'
  | 'actuators'
  | 'power'
  | 'wiring';

export interface ComponentDef {
  type: string;
  /** i18n key prefix: comp.<i18n>.name / comp.<i18n>.desc */
  i18n: string;
  category: Category;
  w: number;
  h: number;
  pins: PinDef[] | ((props: Record<string, PropValue>) => PinDef[]);
  props?: PropDef[];
  /** Explicitly identified hardware variant (shown in UI). */
  variant: string;
  /** Pins that are internally connected (static or depending on props). */
  internalNets?: string[][] | ((props: Record<string, PropValue>) => string[][]);
  /** Returns SVG markup (string) in local coordinates. */
  render: (props: Record<string, PropValue>) => string;
  /** Source used to establish the pinout. */
  source: string;
  /** false when the physical pin ORDER could not be verified from a datasheet. */
  pinOrderVerified: boolean;
  /** Parts with no electrical pins (remote, RFID card). */
  accessory?: boolean;
  /** Is this the breadboard */
  isBreadboard?: boolean;
  /** Has LED-like behaviour (needs series resistor) */
  ledLike?: boolean;
  /** Resistive part (counts as current limiting) */
  resistive?: boolean;
  /**
   * Bendable leads: plug `pin` sits at local x = props[key] on the line through the other plug (local +x axis),
   * so the editor can lengthen/shorten the leads to reach holes (e.g. a resistor from a row into a power rail).
   */
  stretch?: { pin: string; key: string; min: number; max: number; natural: number };
}

export interface ComponentInstance {
  id: string;
  type: string;
  x: number;
  y: number;
  rot: Rotation;
  name: string;
  props: Record<string, PropValue>;
}

export interface PinRef {
  c: string; // component instance id
  p: string; // pin id
}

export type WireColor =
  | 'red'
  | 'black'
  | 'green'
  | 'yellow'
  | 'blue'
  | 'white'
  | 'orange'
  | 'purple'
  | 'brown'
  | 'gray'
  | 'turquoise'
  | 'pink';

export type WireKind = 'wire' | 'mm' | 'mf' | 'ff';
export type WireRoute = 'straight' | 'orthogonal';

export interface Wire {
  id: string;
  from: PinRef;
  to: PinRef;
  /** Intermediate bend points in world coordinates. */
  points: Point[];
  color: WireColor;
  kind: WireKind;
  route: WireRoute;
}

export interface Note {
  id: string;
  x: number;
  y: number;
  w: number;
  text: string;
}

export interface CircuitData {
  components: ComponentInstance[];
  wires: Wire[];
  notes: Note[];
}

export interface Project extends CircuitData {
  schema: 'ilmhub-circuits';
  version: number;
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  /** Template id this project was created from (optional) */
  template?: string;
  thumbnail?: string;
}

export type SelectionItem =
  | { kind: 'comp'; id: string }
  | { kind: 'wire'; id: string }
  | { kind: 'note'; id: string };

export interface ViewState {
  x: number; // screen offset px
  y: number;
  zoom: number;
}

export interface WorldPin {
  key: string; // `${compId}:${pinId}`
  comp: string;
  pin: PinDef;
  x: number;
  y: number;
}
