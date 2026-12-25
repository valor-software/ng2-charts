import {
  Directive,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  inject,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  Chart,
  ChartConfiguration,
  ChartData,
  ChartEvent,
  ChartType,
  DefaultDataPoint,
  defaults,
  Plugin,
  UpdateMode,
} from 'chart.js';
import { ThemeService } from './theme.service';
import { Subscription } from 'rxjs';
import { distinctUntilChanged } from 'rxjs/operators';
import { isEqual, isPlainObject, merge, mergeWith } from 'es-toolkit';
import {
  NG_CHARTS_CONFIGURATION,
  NgChartsConfiguration,
} from './ng-charts.provider';

// Chart.js options are mutable. Keep sibling options and values edited after
// the theme was applied, even when they share a parent with a themed value.
function removeMatchingValues(current: unknown, previous: unknown): void {
  if (!isPlainObject(current) || !isPlainObject(previous)) return;
  for (const key of Object.keys(previous)) {
    if (!Object.hasOwn(current, key)) continue;
    const value: unknown = current[key];
    const themed: unknown = previous[key];
    if (isPlainObject(value) && isPlainObject(themed)) {
      removeMatchingValues(value, themed);
      if (!Object.keys(value).length) Reflect.deleteProperty(current, key);
    } else if (isEqual(value, themed)) {
      Reflect.deleteProperty(current, key);
    }
  }
}

const dataContainers = new WeakSet<object>();

// A plugin can retain chart.data. Rebind its fields without assigning into
// the old input. Direct edits still reach the current mutable input.
function bindChartData<T extends ChartType, D, L>(
  input: ChartData<T, D, L>,
  current?: ChartData<T, D, L>,
): ChartData<T, D, L> {
  // Preserve class instances, including private fields used by plugin methods.
  // Chart.js assigns both fields on initialization, so read-only models still
  // need the writable container below.
  if (
    !isPlainObject(input) &&
    ['datasets', 'labels'].every((key) => {
      const field =
        Object.getOwnPropertyDescriptor(input, key) ??
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), key);
      return field ? field.writable || field.set : Object.isExtensible(input);
    })
  ) {
    return input;
  }

  // A host can bind chart.data back to itself or swap two live charts.
  // Snapshot the values and leave the source container intact in both cases.
  const fromChart = dataContainers.has(input);
  if (fromChart) input = { ...input };
  const live: ChartData<T, D, L> =
    !fromChart &&
    current &&
    dataContainers.has(current) &&
    Object.isExtensible(current)
      ? current
      : Object.create(Object.getPrototypeOf(input));
  dataContainers.add(live);
  // Include plugin metadata as well as ChartData fields implemented by getters.
  const keys = new Set([
    ...Reflect.ownKeys(live),
    ...Reflect.ownKeys(input),
    'datasets',
    'labels',
    'xLabels',
    'yLabels',
  ]);
  for (const key of keys) {
    let last: unknown = Reflect.get(input, key);
    let value: unknown = key in input ? last : Reflect.get(live, key);
    Object.defineProperty(live, key, {
      configurable: true,
      enumerable:
        Object.getOwnPropertyDescriptor(input, key)?.enumerable ?? true,
      get() {
        const next: unknown = Reflect.get(input, key);
        if (next !== last) {
          last = next;
          value = next;
        }
        return value;
      },
      set(next) {
        // Frozen data and read-only accessors can still be rendered.
        if (next !== Reflect.get(input, key)) Reflect.set(input, key, next);
        value = next;
      },
    });
  }
  return live;
}

// Chart.js reads config.plugins on each update, including direct calls to
// chart.update(). Keep a chart-local list so edits never mutate another chart.
class ChartPlugins<T extends ChartType> {
  private readonly live: Plugin<T>[] = [];
  private previous: Plugin<T>[] = [];

  constructor(public input: Plugin<T>[]) {}

  get list(): Plugin<T>[] {
    const next = this.input ?? [];
    const { previous, live } = this;
    if (
      next.length !== previous.length ||
      next.some((p, i) => p !== previous[i])
    ) {
      const local = live.filter(
        (p) =>
          !previous.includes(p) &&
          !next.some((candidate) => candidate.id === p.id),
      );
      live.splice(0, live.length, ...next, ...local);
      this.previous = [...next];
    }
    return live;
  }
}

@Directive({
  // eslint-disable-next-line @angular-eslint/directive-selector
  selector: 'canvas[baseChart]',
  exportAs: 'base-chart',
  standalone: true,
})
export class BaseChartDirective<
  TType extends ChartType = ChartType,
  TData = DefaultDataPoint<TType>,
  TLabel = unknown,
>
  implements OnDestroy, OnChanges
{
  @Input() public type: ChartConfiguration<TType, TData, TLabel>['type'] =
    'bar' as TType;
  @Input() public legend?: boolean;
  @Input() public data?: ChartConfiguration<TType, TData, TLabel>['data'];
  @Input() public options: ChartConfiguration<TType, TData, TLabel>['options'];
  @Input() public plugins: Plugin<TType>[] = [];

  @Input() public labels?: ChartConfiguration<
    TType,
    TData,
    TLabel
  >['data']['labels'];
  @Input() public datasets?: ChartConfiguration<
    TType,
    TData,
    TLabel
  >['data']['datasets'];

  @Output() public chartClick: EventEmitter<{
    event?: ChartEvent;
    active?: object[];
  }> = new EventEmitter();
  @Output() public chartHover: EventEmitter<{
    event: ChartEvent;
    active: object[];
  }> = new EventEmitter();

  public ctx: CanvasRenderingContext2D | null = null;
  public chart?: Chart<TType, TData, TLabel>;
  #chartPlugins?: ChartPlugins<TType>;

  private subs: Subscription[] = [];
  private themeOverrides: ChartConfiguration['options'] = {};
  #appliedTheme: ChartConfiguration['options'];
  #scaleDefaults: Record<string, unknown> = {};
  private element = inject(ElementRef);
  private zone = inject(NgZone);
  private themeService = inject(ThemeService);
  private config = inject(NG_CHARTS_CONFIGURATION, { optional: true }) as
    NgChartsConfiguration | undefined;
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);

  public constructor() {
    if (this.config?.registerables) {
      Chart.register(...this.config.registerables);
    }

    if (this.config?.defaults) {
      defaults.set(this.config.defaults);
    }

    // Only get canvas context in browser environment
    if (this.isBrowser) {
      this.ctx = this.element.nativeElement.getContext('2d');
    }

    this.subs.push(
      this.themeService.colorschemesOptions
        .pipe(distinctUntilChanged())
        .subscribe((r) => this.themeChanged(r)),
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.isBrowser) {
      return; // Skip chart operations in SSR
    }

    const requireRender = ['type'];
    const propertyNames = Object.getOwnPropertyNames(changes);

    if (
      propertyNames.some((key) => requireRender.includes(key)) ||
      propertyNames.every((key) => changes[key].isFirstChange())
    ) {
      this.render();
    } else if (this.chart) {
      const data = this.getChartData();
      const options = this.getChartOptions();
      const legendChanged = !!changes['legend'];

      if (changes['data']) {
        const bound = bindChartData(data, this.chart.data);
        if (bound !== this.chart.data) this.chart.data = bound;
      } else if (!legendChanged) {
        Object.assign(this.chart.config.data, data);
      } else if (!this.data) {
        // Preserve live edits to any split input untouched by a legend toggle.
        if (changes['labels']) {
          this.chart.data.labels = data.labels;
        }
        if (changes['datasets']) {
          this.chart.data.datasets = data.datasets;
        }
      }
      if (this.#chartPlugins) this.#chartPlugins.input = this.plugins;
      if (legendChanged && options) {
        this.chart.options = options;
      } else if (options && this.chart.config.options) {
        Object.assign(this.chart.config.options, options);
      }

      this.update();
      if (legendChanged || options?.scales) {
        this.#scaleDefaults = {};
      }
      this.#rememberScales();
    }
  }

  public ngOnDestroy(): void {
    if (this.chart) {
      this.chart.destroy();
      this.chart = void 0;
      this.#chartPlugins = undefined;
      this.#scaleDefaults = {};
    }
    this.subs.forEach((s) => s.unsubscribe());
  }

  public render(): Chart<TType, TData, TLabel> | undefined {
    if (!this.isBrowser || !this.ctx) {
      return undefined;
    }

    if (this.chart) {
      this.chart.destroy();
    }

    const ctx = this.ctx;
    return this.zone.runOutsideAngular(() => {
      this.chart = new Chart(ctx, this.getChartConfiguration());
      this.#scaleDefaults = {};
      this.#rememberScales();
      return this.chart;
    });
  }

  public update(mode?: UpdateMode): void {
    if (this.chart && this.isBrowser) {
      this.zone.runOutsideAngular(() => this.chart?.update(mode));
    }
  }

  public hideDataset(index: number, hidden: boolean): void {
    if (this.chart && this.isBrowser) {
      this.chart.getDatasetMeta(index).hidden = hidden;
      this.update();
    }
  }

  public isDatasetHidden(index: number): boolean | undefined {
    if (!this.chart?.data.datasets[index]) {
      return undefined;
    }
    return !this.chart.isDatasetVisible(index);
  }

  public toBase64Image(): string | undefined {
    return this.chart?.toBase64Image();
  }

  #rememberScales(): void {
    // A chart displayed before its data arrives may acquire axes later.
    for (const [id, scale] of Object.entries(
      this.chart?.config.options?.scales ?? {},
    )) {
      if (!Object.hasOwn(this.#scaleDefaults, id)) {
        this.#scaleDefaults[id] = merge({}, scale ?? {});
      }
    }
  }

  private themeChanged(options: ChartConfiguration['options']): void {
    const previous = this.#appliedTheme;
    this.themeOverrides = options;
    if (this.chart) {
      const current = this.chart.config.options;
      const next = this.getChartOptions();
      let edits: object | undefined;
      if (current && next) {
        // Chart.js expands scales with type-specific defaults. Carry forward
        // only manual edits so it can infer new axes and tick formatters.
        if (
          previous?.scales ||
          next.scales ||
          previous?.indexAxis !== options?.indexAxis
        ) {
          edits = merge({}, current.scales ?? {});
          removeMatchingValues(edits, this.#scaleDefaults);
          current.scales = {};
          merge(current.scales, edits);
        }
        removeMatchingValues(current, previous);
        // The options already contain the resolved input and theme arrays.
        // Merging them by index again can leave stale labels or colors.
        mergeWith(current, next, (_, value) =>
          Array.isArray(value) ? value : undefined,
        );
      }

      this.update();
      if (edits) {
        this.#scaleDefaults = {};
        this.#rememberScales();
        removeMatchingValues(this.#scaleDefaults, edits);
      }
    }
  }

  private getChartOptions(): ChartConfiguration<
    TType,
    TData,
    TLabel
  >['options'] {
    this.#appliedTheme = merge({}, this.themeOverrides ?? {});
    return [
      {
        onHover: (event: ChartEvent, active: object[]) => {
          if (!this.chartHover.observed && !this.chartHover.observers?.length) {
            return;
          }

          this.zone.run(() => this.chartHover.emit({ event, active }));
        },
        onClick: (event?: ChartEvent, active?: object[]) => {
          if (!this.chartClick.observed && !this.chartClick.observers?.length) {
            return;
          }

          this.zone.run(() => this.chartClick.emit({ event, active }));
        },
      },
      this.themeOverrides ?? {},
      this.options ?? {},
      {
        plugins: {
          legend: {
            display: this.legend,
          },
        },
      },
    ].reduce(merge, {}) as ChartConfiguration<TType, TData, TLabel>['options'];
  }

  private getChartConfiguration(): ChartConfiguration<TType, TData, TLabel> {
    const plugins =
      this.#chartPlugins && this.#chartPlugins.input === this.plugins
        ? this.#chartPlugins
        : new ChartPlugins(this.plugins);
    this.#chartPlugins = plugins;
    return {
      type: this.type,
      data: this.data ? bindChartData(this.data) : this.getChartData(),
      options: this.getChartOptions(),
      get plugins() {
        return plugins.list;
      },
    };
  }

  private getChartData(): ChartConfiguration<TType, TData, TLabel>['data'] {
    return this.data
      ? this.data
      : {
          labels: this.labels || [],
          datasets: this.datasets || [],
        };
  }
}
