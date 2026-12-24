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
  ActiveElement,
  Chart,
  ChartConfiguration,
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
import { merge } from 'es-toolkit';
import {
  NG_CHARTS_CONFIGURATION,
  NgChartsConfiguration,
} from './ng-charts.provider';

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
    active?: ActiveElement[];
  }> = new EventEmitter();
  @Output() public chartHover: EventEmitter<{
    event: ChartEvent;
    active: ActiveElement[];
  }> = new EventEmitter();

  public ctx: CanvasRenderingContext2D | null = null;
  public chart?: Chart<TType, TData, TLabel>;
  private chartConfig?: ChartConfiguration<TType, TData, TLabel>;

  private subs: Subscription[] = [];
  private themeOverrides: ChartConfiguration['options'] = {};
  private themeKeys: string[] = [];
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

      if (!legendChanged || changes['data']) {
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
      if (changes['plugins'] && this.chartConfig) {
        // Chart.js exposes a read-only plugin list. Replace it on the original
        // configuration so neither the previous input nor its owner is mutated.
        this.chartConfig.plugins = this.plugins;
      }
      if (legendChanged && options) {
        this.chart.options = options;
      } else if (options && this.chart.config.options) {
        Object.assign(this.chart.config.options, options);
      }

      this.update();
    }
  }

  public ngOnDestroy(): void {
    if (this.chart) {
      this.chart.destroy();
      this.chart = void 0;
      this.chartConfig = undefined;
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
      this.chartConfig = this.getChartConfiguration();
      this.chart = new Chart(ctx, this.chartConfig);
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

  private themeChanged(options: ChartConfiguration['options']): void {
    const previousKeys = this.themeKeys;
    this.themeKeys = Object.keys(options ?? {});
    this.themeOverrides = options;
    if (this.chart) {
      const current = this.chart.config.options;
      const next = this.getChartOptions();
      if (current && next) {
        // Remove only keys contributed by the old theme. Chart.js rebuilds
        // default scales on update and unrelated live options stay intact.
        for (const key of previousKeys) {
          if (!Object.prototype.hasOwnProperty.call(next, key)) {
            Reflect.deleteProperty(current, key);
          }
        }
        Object.assign(current, next);
      }

      this.update();
    }
  }

  private getChartOptions(): ChartConfiguration<
    TType,
    TData,
    TLabel
  >['options'] {
    return [
      {
        onHover: (event: ChartEvent, active: ActiveElement[]) => {
          if (!this.chartHover.observed && !this.chartHover.observers?.length) {
            return;
          }

          this.zone.run(() => this.chartHover.emit({ event, active }));
        },
        onClick: (event?: ChartEvent, active?: ActiveElement[]) => {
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
    return {
      type: this.type,
      data: this.getChartData(),
      options: this.getChartOptions(),
      plugins: this.plugins,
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
