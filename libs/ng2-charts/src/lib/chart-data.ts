import type { ChartData, ChartType } from 'chart.js';
import { isPlainObject } from 'es-toolkit';

const dataContainers = new WeakMap<object, object>();
const modelFields = new WeakMap<object, Set<PropertyKey>>();
const dataFields = ['datasets', 'labels', 'xLabels', 'yLabels'] as const;
const isDataField = (key: PropertyKey) =>
  dataFields.some((field) => field === key);

// Metadata belongs to the input, but a plugin can also define private state
// on the chart's data object. Only install accessors for supplied keys.
function bindMetadata(live: object, input: object, replace = false): void {
  for (const key of Reflect.ownKeys(input)) {
    if (isDataField(key) || (!replace && Object.hasOwn(live, key))) continue;
    const local = Object.getOwnPropertyDescriptor(live, key);
    if (local && !local.configurable) continue;
    Object.defineProperty(live, key, {
      configurable: true,
      enumerable: Object.getOwnPropertyDescriptor(input, key)?.enumerable,
      get: () => Reflect.get(input, key),
      set: (value) => Reflect.set(input, key, value),
    });
  }
}

// Changing to or from a writable class requires a different live object.
// Carry plugin properties across without copying the model's own fields.
function carryChartState(
  current: object,
  target: object,
  input = target,
): void {
  const source = dataContainers.get(current);
  const fields = modelFields.get(current);
  if (current === target || !Object.isExtensible(target)) return;
  for (const key of Reflect.ownKeys(current)) {
    if (key in input || key in target) continue;
    if (isDataField(key)) {
      const labels = Reflect.get(current, key);
      if (Array.isArray(labels)) Reflect.set(target, key, labels.slice());
    } else if (!fields?.has(key) && !(source && Object.hasOwn(source, key))) {
      const property = Object.getOwnPropertyDescriptor(current, key);
      if (property) Object.defineProperty(target, key, property);
    }
  }
}

// A plugin can retain chart.data. Rebind its fields without assigning into
// the old input. Direct edits still reach the current mutable input.
export function bindChartData<T extends ChartType, D, L>(
  input: ChartData<T, D, L>,
  current?: ChartData<T, D, L>,
): ChartData<T, D, L> {
  const fromChart = dataContainers.has(input);
  // Preserve class instances, including private fields used by plugin methods.
  // Chart.js assigns both fields on initialization, so read-only models still
  // need the writable container below.
  if (
    !fromChart &&
    !isPlainObject(input) &&
    ['datasets', 'labels'].every((key) => {
      const field =
        Object.getOwnPropertyDescriptor(input, key) ??
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), key);
      return field ? field.writable || field.set : Object.isExtensible(input);
    })
  ) {
    if (!modelFields.has(input)) {
      modelFields.set(input, new Set(Reflect.ownKeys(input)));
    }
    if (current) carryChartState(current, input);
    return input;
  }

  // When a host binds chart.data to itself, detach the old input while
  // keeping the same live object. Swapping two charts needs new containers.
  const self = input === current && fromChart;
  if (self) {
    const { datasets, labels, xLabels, yLabels } = input;
    input = { datasets, labels, xLabels, yLabels };
  }
  const live: ChartData<T, D, L> =
    (!fromChart || self) &&
    current &&
    dataContainers.has(current) &&
    Object.isExtensible(current)
      ? current
      : Object.create(Object.getPrototypeOf(input));
  if (current && modelFields.has(current))
    carryChartState(current, live, input);

  // Preserve omitted values as in v11 without reading getters or retaining
  // a reference to a superseded input.
  const previous = dataContainers.get(live);
  if (previous) {
    for (const key of Reflect.ownKeys(previous)) {
      if (isDataField(key) || Object.hasOwn(input, key)) continue;
      const local = Object.getOwnPropertyDescriptor(live, key);
      const old = Object.getOwnPropertyDescriptor(previous, key);
      if (local?.configurable && local.get && old) {
        Object.defineProperty(live, key, { ...old, configurable: true });
      }
    }
  }
  dataContainers.set(live, input);
  bindMetadata(live, input, true);
  for (const key of dataFields) bindField(live, input, key);
  return live;
}

function bindField<T extends ChartType, D, L>(
  live: ChartData<T, D, L>,
  input: ChartData<T, D, L>,
  key: (typeof dataFields)[number],
): void {
  const field = Object.getOwnPropertyDescriptor(live, key);
  if (field && !field.configurable) return;
  let last = input[key];
  // Chart.js can append inferred categories. Never append to a previous
  // input's labels when a replacement omits its labels.
  let value = key in input ? last : live[key]?.slice();
  Object.defineProperty(live, key, {
    configurable: true,
    enumerable: Object.getOwnPropertyDescriptor(input, key)?.enumerable ?? true,
    get() {
      const next = input[key];
      if (next !== last) {
        last = next;
        value = next;
      }
      return value;
    },
    set(next) {
      // Frozen data and read-only accessors can still be rendered.
      if (next !== input[key]) Reflect.set(input, key, next);
      value = next;
    },
  });
}

export function isBoundChartData(data: object): boolean {
  return dataContainers.has(data);
}

// Chart.js reads its configuration on direct chart.update() calls as well.
// Reconnect deleted field accessors so later input edits remain visible.
export function readChartData<T extends ChartType, D, L>(
  live: ChartData<T, D, L>,
): ChartData<T, D, L> {
  const input = dataContainers.get(live) as ChartData<T, D, L> | undefined;
  if (!input || !Object.isExtensible(live)) return live;
  for (const key of dataFields) {
    if (!Object.hasOwn(live, key) && Reflect.deleteProperty(input, key)) {
      bindField(live, input, key);
    }
  }
  bindMetadata(live, input);
  return live;
}
