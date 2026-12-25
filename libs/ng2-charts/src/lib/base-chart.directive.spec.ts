import { BaseChartDirective } from './base-chart.directive';
import { ThemeService } from './theme.service';
import { provideCharts, withDefaultRegisterables } from './ng-charts.provider';
import { By } from '@angular/platform-browser';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
} from '@angular/core';
import {
  ArcElement,
  Chart,
  ChartData,
  ChartDataset,
  ChartEvent,
  ChartOptions,
  ChartType,
  Plugin,
} from 'chart.js';

@Component({
  template:
    '<canvas baseChart' +
    ' [type]="type"' +
    ' [data]="data"' +
    ' [datasets]="datasets"' +
    ' [labels]="labels"' +
    ' [legend]="legend"' +
    ' [plugins]="plugins"' +
    ' [options]="options"' +
    ' (chartClick)="click()"' +
    ' (chartHover)="hover()"></canvas>',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [BaseChartDirective],
})
class TestComponent {
  public type: ChartType = 'bar';
  public data?: ChartData;
  public datasets?: ChartDataset[];
  public labels?: string[];
  public legend?: boolean;
  public plugins: Plugin[] = [];
  public options?: ChartOptions;
  public click = jest.fn();
  public hover = jest.fn();
}

describe('BaseChartDirective', () => {
  let fixture: ComponentFixture<TestComponent>;
  let element: TestComponent;
  let directive: BaseChartDirective;

  function renderedChart() {
    if (!directive.chart) {
      throw new Error('Expected the chart to be rendered');
    }
    return directive.chart;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideCharts(withDefaultRegisterables())],
    });

    fixture = TestBed.createComponent(TestComponent);
    element = fixture.componentInstance;
    directive = fixture.debugElement
      .query(By.directive(BaseChartDirective))
      .injector.get(BaseChartDirective);
  });

  it('should create an instance', () => {
    expect(directive).toBeTruthy();

    fixture.detectChanges();

    expect(directive.chart).toBeDefined();
  });

  it('should trigger an update when labels or datasets change', () => {
    fixture.detectChanges();

    element.labels = ['Answers'];

    fixture.detectChanges();

    expect(directive.chart?.data.labels?.length).toBe(1);
    expect(directive.chart?.data.labels).toEqual(element.labels);

    element.datasets = [
      {
        data: [42],
      },
    ];

    fixture.detectChanges();

    expect(directive.chart?.data.datasets?.length).toBe(1);
    expect(directive.chart?.data.datasets).toEqual(element.datasets);
  });

  it('should not merge labels when updating data', () => {
    fixture.detectChanges();

    element.data = {
      labels: ['Answers'],
      datasets: [],
    };

    fixture.detectChanges();

    expect(directive.chart?.data.labels?.length).toBe(1);
    expect(directive.chart?.data.labels).toEqual(element.data.labels);

    element.data = {
      labels: ['Life', 'Universe', 'Everything'],
      datasets: [],
    };

    fixture.detectChanges();

    expect(directive.chart?.data.labels?.length).toBe(3);
    expect(
      directive.chart?.data?.labels && directive.chart?.data?.labels[0],
    ).not.toEqual('Answers');
  });

  it('applies legend, data and plugin changes in one update', () => {
    element.legend = false;
    element.data = { labels: ['A'], datasets: [{ data: [1] }] };
    fixture.detectChanges();
    const chart = renderedChart();
    const update = jest.spyOn(chart, 'update');
    const afterUpdate = jest.fn();

    element.legend = true;
    element.data = { labels: ['B'], datasets: [{ data: [2] }] };
    element.plugins = [{ id: 'new', afterUpdate }];
    fixture.detectChanges();

    expect(directive.chart).toBe(chart);
    expect(update).toHaveBeenCalledTimes(1);
    expect(chart.options.plugins?.legend?.display).toBe(true);
    expect(chart.data.labels).toEqual(['B']);
    expect(chart.data.datasets[0].data).toEqual([2]);
    expect(afterUpdate).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])(
    'isolates shared data on replacement (toggle legend: %s)',
    (toggle) => {
      const shared = { labels: ['A'], datasets: [{ data: [10] }] };
      const sibling = TestBed.createComponent(TestComponent);
      sibling.componentInstance.data = shared;
      sibling.detectChanges();
      const other = sibling.debugElement
        .query(By.directive(BaseChartDirective))
        .injector.get(BaseChartDirective);
      element.legend = true;
      element.data = shared;
      fixture.detectChanges();
      const chart = renderedChart();
      const retained = chart.data;

      element.data = { labels: ['B'], datasets: [{ data: [40] }] };
      if (toggle) element.legend = false;
      fixture.detectChanges();

      expect(directive.chart).toBe(chart);
      expect(chart.data).toBe(retained);
      expect(chart.data.datasets[0].data).toEqual([40]);
      expect(shared.labels).toEqual(['A']);
      expect(other.chart?.data.datasets[0].data).toEqual([10]);
    },
  );

  it('can switch from frozen combined data to split inputs', () => {
    const original = { labels: ['A'], datasets: [{ data: [1] }] };
    element.data = original;
    element.legend = true;
    fixture.detectChanges();
    Object.freeze(original);
    element.data = undefined;
    element.labels = ['B'];
    element.datasets = [{ data: [2] }];
    element.legend = false;
    fixture.detectChanges();
    expect(renderedChart().data.labels).toEqual(['B']);
    expect(original.labels).toEqual(['A']);
  });

  it('follows array replacements on the current data input and preserves other live edits', () => {
    const input = { labels: ['A'], datasets: [{ data: [1] }] };
    element.data = input;
    fixture.detectChanges();
    const chart = renderedChart();
    input.labels = ['B', 'C'];
    input.datasets = [{ data: [2, 3] }];
    directive.update('none');
    expect(chart.data.labels).toEqual(['B', 'C']);
    expect(chart.getDatasetMeta(0).data).toHaveLength(2);

    chart.data.labels = ['local'];
    input.datasets = [{ data: [4] }];
    chart.update();
    expect(chart.data.labels).toEqual(['local']);
    expect(chart.data.datasets).toBe(input.datasets);
    element.options = { animation: false };
    fixture.detectChanges();
    expect(chart.data.labels).toEqual(['local']);

    element.data = { labels: ['next'], datasets: [{ data: [5] }] };
    fixture.detectChanges();
    input.labels = ['obsolete'];
    element.data.datasets = [{ data: [6] }];
    chart.update();
    expect(chart.data.labels).toEqual(['next']);
    expect(chart.data.datasets[0].data).toEqual([6]);
  });

  it('reads chart data exposed through class accessors', () => {
    class Series {
      private readonly points = [{ data: [12] }];
      private readonly categories = ['Revenue'];
      get labels() {
        return this.categories;
      }
      get datasets() {
        return this.points;
      }
      get total() {
        return this.datasets[0].data[0];
      }
    }
    element.data = new Series();
    fixture.detectChanges();
    expect(renderedChart().data).toBeInstanceOf(Series);
    expect(renderedChart().data).toHaveProperty('total', 12);
    expect(renderedChart().data.labels).toEqual(['Revenue']);
    expect(renderedChart().data.datasets[0].data).toEqual([12]);
  });

  it('keeps manual updates to mutable chart data and plugins through a type change', () => {
    element.data = { labels: ['A'], datasets: [{ data: [1] }] };
    fixture.detectChanges();
    const chart = renderedChart();
    const plugin = { id: 'manual', afterUpdate: jest.fn() };
    chart.config.plugins?.push(plugin);
    chart.data.labels = ['B'];
    chart.data.datasets = [{ data: [2] }];
    chart.update();
    expect(element.data.labels).toEqual(['B']);
    plugin.afterUpdate.mockClear();
    element.type = 'line';
    fixture.detectChanges();
    expect(renderedChart().data.labels).toEqual(['B']);
    expect(renderedChart().data.datasets[0].data).toEqual([2]);
    expect(plugin.afterUpdate).toHaveBeenCalledTimes(1);
  });

  it('can bind live chart data back to the input without circular getters', () => {
    const first = { labels: ['A'], datasets: [{ data: [1] }] };
    element.data = first;
    fixture.detectChanges();
    const chart = renderedChart();
    chart.data.labels = ['B'];
    element.data = chart.data;
    fixture.detectChanges();
    first.labels = ['obsolete'];
    chart.update();
    expect(chart.data.labels).toEqual(['B']);
    element.data = { labels: ['C'], datasets: [{ data: [3] }] };
    fixture.detectChanges();
    expect(chart.data.labels).toEqual(['C']);
  });

  it('reapplies bound data after the live chart data object is replaced', () => {
    element.data = { labels: ['A'], datasets: [{ data: [1] }] };
    fixture.detectChanges();
    const chart = renderedChart();
    chart.data = { labels: ['B'], datasets: [{ data: [2] }] };
    chart.update();
    element.data.labels = ['C'];
    element.options = { animation: false };
    fixture.detectChanges();
    expect(chart.data.labels).toEqual(['C']);
    expect(chart.data.datasets[0].data).toEqual([1]);
  });

  it('can exchange live data between two charts without linking their getters', () => {
    const sibling = TestBed.createComponent(TestComponent);
    element.data = { labels: ['A'], datasets: [{ data: [1] }] };
    sibling.componentInstance.data = {
      labels: ['B'],
      datasets: [{ data: [2] }],
    };
    fixture.detectChanges();
    sibling.detectChanges();
    const other = sibling.debugElement
      .query(By.directive(BaseChartDirective))
      .injector.get(BaseChartDirective);
    const chart = renderedChart();
    sibling.componentInstance.data = chart.data;
    element.data = other.chart?.data;
    fixture.detectChanges();
    sibling.detectChanges();
    expect(chart.data.labels).toEqual(['B']);
    expect(other.chart?.data.labels).toEqual(['A']);
  });

  it('retains class private state used by plugins without writing the next data into it', () => {
    class Series {
      #units = 'kWh';
      labels = ['A'];
      datasets = [{ data: [1] }];
      get units() {
        return this.#units;
      }
      value() {
        return this.datasets[0].data[0] + this.#units;
      }
    }
    const model = new Series();
    element.data = model;
    fixture.detectChanges();
    const live = renderedChart().data as Series;
    expect(live.units).toEqual('kWh');
    expect(live.value()).toEqual('1kWh');
    element.data = { labels: ['B'], datasets: [{ data: [2] }] };
    fixture.detectChanges();
    expect(model.value()).toEqual('1kWh');
    expect(renderedChart().data.labels).toEqual(['B']);
  });

  it('keeps symbol metadata and serializes added axis labels', () => {
    const units = Symbol('units');
    const input = { labels: ['A'], datasets: [{ data: [1] }], [units]: 'kWh' };
    element.data = input;
    fixture.detectChanges();
    const live = renderedChart().data;
    expect(Reflect.get(live, units)).toBe('kWh');
    live.xLabels = ['X'];
    expect({ ...live }.xLabels).toEqual(['X']);
  });

  it('updates separate labels and datasets when hiding the legend', () => {
    element.legend = true;
    fixture.detectChanges();
    element.legend = false;
    element.labels = ['B'];
    element.datasets = [{ data: [2] }];
    fixture.detectChanges();

    expect(directive.chart?.options.plugins?.legend?.display).toBe(false);
    expect(directive.chart?.data.labels).toEqual(['B']);
    expect(directive.chart?.data.datasets[0].data).toEqual([2]);
  });

  it('preserves live edits to unchanged inputs when toggling the legend', () => {
    element.legend = true;
    element.labels = ['A'];
    element.datasets = [{ data: [1] }];
    fixture.detectChanges();
    renderedChart().data.labels = ['live'];
    renderedChart().data.datasets = [{ data: [42] }];

    element.legend = false;
    fixture.detectChanges();

    expect(directive.chart?.data.labels).toEqual(['live']);
    expect(directive.chart?.data.datasets[0].data).toEqual([42]);

    element.legend = true;
    element.labels = ['B'];
    fixture.detectChanges();
    expect(directive.chart?.data.labels).toEqual(['B']);
    expect(directive.chart?.data.datasets[0].data).toEqual([42]);

    renderedChart().data.labels = ['live again'];
    element.legend = false;
    element.datasets = [{ data: [2] }];
    fixture.detectChanges();
    expect(directive.chart?.data.labels).toEqual(['live again']);
    expect(directive.chart?.data.datasets[0].data).toEqual([2]);
  });

  it('removes local plugins without mutating previous plugin inputs', () => {
    const first = { id: 'first', afterUpdate: jest.fn() };
    const second = { id: 'second', afterUpdate: jest.fn() };
    const original = [first, second];
    element.plugins = original;
    Object.freeze(original);
    fixture.detectChanges();
    const chart = renderedChart();
    first.afterUpdate.mockClear();
    second.afterUpdate.mockClear();

    element.plugins = [second];
    fixture.detectChanges();
    expect(chart.config.plugins).toEqual([second]);
    expect(first.afterUpdate).not.toHaveBeenCalled();
    expect(second.afterUpdate).toHaveBeenCalledTimes(1);

    element.plugins = [];
    fixture.detectChanges();
    expect(directive.chart).toBe(chart);
    expect(chart.config.plugins).toEqual([]);
    expect(second.afterUpdate).toHaveBeenCalledTimes(1);
    expect(original).toEqual([first, second]);
  });

  it('disposes the original plugins before changing chart type', () => {
    const original = { id: 'original', beforeDestroy: jest.fn() };
    const replacement = { id: 'replacement', beforeDestroy: jest.fn() };
    element.plugins = [original];
    fixture.detectChanges();

    // Global registration invalidates the cached plugin descriptors.
    const globalPlugin = { id: 'globalTestPlugin' };
    Chart.register(globalPlugin);
    try {
      element.type = 'pie';
      element.plugins = [replacement];
      fixture.detectChanges();
      expect(original.beforeDestroy).toHaveBeenCalledTimes(1);
      expect(replacement.beforeDestroy).not.toHaveBeenCalled();
      expect(directive.chart?.config.plugins).toEqual([replacement]);
    } finally {
      Chart.unregister(globalPlugin);
    }
  });

  it('keeps in-place plugin edits visible to manual updates', () => {
    fixture.detectChanges();
    const afterUpdate = jest.fn();
    element.plugins.push({ id: 'added', afterUpdate });
    renderedChart().update('none');
    expect(afterUpdate).toHaveBeenCalledTimes(1);
    directive.update('none');
    expect(afterUpdate).toHaveBeenCalledTimes(2);
    element.plugins.pop();
    renderedChart().update('none');
    expect(afterUpdate).toHaveBeenCalledTimes(2);
  });

  it('preserves plugins added directly to one chart across input replacements', () => {
    const original = [{ id: 'bound' }];
    element.plugins = original;
    fixture.detectChanges();
    const chart = renderedChart();
    const extra = { id: 'extra', afterUpdate: jest.fn() };
    chart.config.plugins?.push(extra);
    directive.update();
    extra.afterUpdate.mockClear();

    element.plugins = [{ id: 'new' }];
    fixture.detectChanges();
    expect(chart.config.plugins?.map((p) => p.id)).toEqual(['new', 'extra']);
    expect(extra.afterUpdate).toHaveBeenCalledTimes(1);
    expect(original).toEqual([{ id: 'bound' }]);
    element.plugins = [{ id: 'extra' }];
    fixture.detectChanges();
    expect(chart.config.plugins).toEqual(element.plugins);
    expect(extra.afterUpdate).toHaveBeenCalledTimes(1);
  });

  it.each([{}, undefined])(
    'clears theme-only scales on reset to %p',
    (reset) => {
      const theme = TestBed.inject(ThemeService);
      element.type = 'doughnut';
      element.data = { labels: ['A'], datasets: [{ data: [1] }] };
      fixture.detectChanges();
      const chart = renderedChart();
      chart.options.maintainAspectRatio = false;

      theme.setColorschemesOptions({
        scales: { x: { ticks: { color: 'red' } }, y: {} },
      });
      expect(Object.keys(chart.scales)).toEqual(
        expect.arrayContaining(['x', 'y']),
      );
      theme.setColorschemesOptions(reset);

      expect(directive.chart).toBe(chart);
      expect(Object.keys(chart.scales)).toEqual([]);
      expect(chart.options.maintainAspectRatio).toBe(false);
    },
  );

  it('remembers applied keys even if the caller mutates the prior theme', () => {
    const theme = TestBed.inject(ThemeService);
    const overrides: ChartOptions = { color: 'red' };
    fixture.detectChanges();
    theme.setColorschemesOptions(overrides);
    expect(directive.chart?.options.color).toBe('red');

    overrides.color = 'green';
    element.legend = true;
    fixture.detectChanges();
    expect(directive.chart?.options.color).toBe('green');
    delete overrides.color;
    theme.setColorschemesOptions({});
    expect(directive.chart?.options.color).not.toBe('green');
  });

  it.each([true, false])(
    'rebuilds implicit axes and tick formatters (delayed data: %s)',
    (delayed) => {
      const theme = TestBed.inject(ThemeService);
      if (delayed) fixture.detectChanges();
      element.data = {
        labels: ['A', 'B', 'C'],
        datasets: [{ data: [1, 5, 35] }],
      };
      fixture.detectChanges();
      const chart = renderedChart();
      theme.setColorschemesOptions({
        indexAxis: 'y',
        scales: {
          x: { ticks: { color: 'red' } },
          y: { ticks: { color: 'red', autoSkip: false } },
        },
      });
      expect(chart.scales['x'].type).toBe('linear');
      expect(chart.scales['y'].type).toBe('category');
      expect(chart.scales['y'].ticks.map((t) => t.label)).toEqual([
        'A',
        'B',
        'C',
      ]);
      expect(chart.getDatasetMeta(0)._parsed[1]).toMatchObject({ x: 5, y: 1 });
      theme.setColorschemesOptions({});
      expect(chart.scales['y'].type).toBe('linear');
      expect(chart.getDatasetMeta(0)._parsed[1]).toMatchObject({ x: 1, y: 5 });
    },
  );

  it('keeps manual axis limits and tick callbacks through theme replacement and reset', () => {
    const theme = TestBed.inject(ThemeService);
    element.data = { labels: ['A'], datasets: [{ data: [1] }] };
    fixture.detectChanges();
    const chart = renderedChart();
    const axis = chart.options.scales?.['y'];
    if (!axis?.ticks) throw new Error('Expected ticks');
    const format = (value: number | string) => 'EUR ' + value;
    axis.max = 90;
    axis.ticks.callback = format;
    chart.update();
    for (const color of ['red', 'blue']) {
      theme.setColorschemesOptions({ scales: { y: { ticks: { color } } } });
      expect(chart.scales['y'].max).toBe(90);
    }
    theme.setColorschemesOptions(undefined);
    expect(chart.scales['y'].max).toBe(90);
    expect(chart.options.scales?.['y']?.ticks?.callback).toBe(format);
  });

  it('clears only the applied theme values and preserves live edits', () => {
    const theme = TestBed.inject(ThemeService);
    element.type = 'pie';
    element.data = { labels: ['A'], datasets: [{ data: [1] }] };
    fixture.detectChanges();
    const chart = renderedChart();
    theme.setColorschemesOptions({
      color: 'red',
      elements: { arc: { borderColor: 'orange' } },
    });
    chart.options.color = 'purple';
    const arc = chart.options.elements?.arc;
    if (!arc) throw new Error('Expected arc options');
    arc.borderWidth = 7;
    directive.update('none');
    theme.setColorschemesOptions({});
    expect(chart.options.elements?.arc?.borderWidth).toBe(7);
    expect(chart.options.elements?.arc?.borderColor).not.toBe('orange');
    expect(chart.options.color).toBe('purple');
  });

  it('drops extra themed title lines when restoring a shorter input array', () => {
    const theme = TestBed.inject(ThemeService);
    element.options = {
      plugins: { title: { display: true, text: ['A', 'B'] } },
    };
    fixture.detectChanges();
    theme.setColorschemesOptions({
      plugins: { title: { text: ['X', 'Y', 'Z'] } },
    });
    theme.setColorschemesOptions({});
    expect(renderedChart().options.plugins?.title?.text).toEqual(['A', 'B']);
  });

  it('retains chart-specific scales and options when replacing a theme', () => {
    const theme = TestBed.inject(ThemeService);
    element.data = { labels: ['A'], datasets: [{ data: [1] }] };
    element.options = { scales: { x: { ticks: { color: 'blue' } } } };
    theme.setColorschemesOptions({
      scales: { x: { ticks: { color: 'red' } }, extra: { axis: 'y' } },
      borderColor: 'red',
    });
    fixture.detectChanges();
    const chart = renderedChart();
    expect(chart.scales['extra']).toBeDefined();
    expect(chart.options.scales?.['x']?.ticks?.color).toBe('blue');

    theme.setColorschemesOptions({ color: 'green' });
    expect(chart.scales['extra']).toBeUndefined();
    expect(chart.options.scales?.['x']?.ticks?.color).toBe('blue');
    expect(chart.scales['y']).toBeDefined();
    expect(chart.options.borderColor).not.toBe('red');
    expect(chart.options.color).toBe('green');
  });

  describe('isDatasetHidden', () => {
    beforeEach(() => {
      element.data = {
        labels: ['A', 'B'],
        datasets: [
          { data: [1, 2] },
          { data: [3, 4], hidden: true },
          { data: [5, 6], hidden: false },
        ],
      };
      fixture.detectChanges();
    });

    it('should return undefined before the chart exists', () => {
      const unrendered = TestBed.createComponent(TestComponent)
        .debugElement.query(By.directive(BaseChartDirective))
        .injector.get(BaseChartDirective);

      expect(unrendered.isDatasetHidden(0)).toBeUndefined();
    });

    it('should return false for a dataset that is visible', () => {
      expect(directive.isDatasetHidden(0)).toBe(false);
      expect(directive.isDatasetHidden(2)).toBe(false);
    });

    it('should return true for a dataset configured with hidden: true', () => {
      expect(directive.isDatasetHidden(1)).toBe(true);
    });

    it('should always return a boolean, never null', () => {
      for (const index of [0, 1, 2]) {
        expect(typeof directive.isDatasetHidden(index)).toBe('boolean');
      }
    });

    it('should follow hideDataset()', () => {
      directive.hideDataset(0, true);
      expect(directive.isDatasetHidden(0)).toBe(true);

      directive.hideDataset(0, false);
      expect(directive.isDatasetHidden(0)).toBe(false);

      directive.hideDataset(1, false);
      expect(directive.isDatasetHidden(1)).toBe(false);
    });

    it('should return undefined for a dataset that does not exist', () => {
      expect(directive.isDatasetHidden(99)).toBeUndefined();
      expect(directive.isDatasetHidden(-1)).toBeUndefined();
    });
  });

  it('allows applications to define their own chart configuration and theme fields', () => {
    class SalesChart extends BaseChartDirective<'bar'> {
      chartConfig = {};
      protected themeKeys: string[] = [];
    }
    expect(SalesChart.prototype).toBeInstanceOf(BaseChartDirective);
  });

  it('keeps the v11 emitter types and accepts existing test doubles', () => {
    const click: EventEmitter<{ event?: ChartEvent; active?: object[] }> =
      directive.chartClick;
    const hover: EventEmitter<{ event: ChartEvent; active: object[] }> =
      directive.chartHover;
    const listener = jest.fn();
    click.subscribe(listener);
    click.emit({ active: [{}] });
    expect(listener).toHaveBeenCalledWith({ active: [{}] });
    expect(hover).toBe(directive.chartHover);
  });

  it('emits Chart.js active elements for native pointer events', async () => {
    element.type = 'doughnut';
    element.options = { responsive: false, animation: false };
    element.data = { labels: ['A', 'B'], datasets: [{ data: [1, 1] }] };
    fixture.detectChanges();
    const chart = renderedChart();
    const point = (
      chart.getDatasetMeta(0).data[1] as ArcElement
    ).getCenterPoint(true);
    const hover = jest.fn();
    const click = jest.fn();
    directive.chartHover.subscribe(hover);
    directive.chartClick.subscribe(click);

    for (const type of ['mousemove', 'click']) {
      chart.canvas.dispatchEvent(
        new MouseEvent(type, {
          clientX: point.x,
          clientY: point.y,
        }),
      );
      await new Promise(requestAnimationFrame);
    }

    const active = [expect.objectContaining({ datasetIndex: 0, index: 1 })];
    expect(hover).toHaveBeenCalledWith({
      event: expect.objectContaining({ type: 'mousemove' }),
      active,
    });
    expect(click).toHaveBeenCalledWith({
      event: expect.objectContaining({ type: 'click' }),
      active,
    });
    expect(element.click).toHaveBeenCalledTimes(1);
    expect(element.hover).toHaveBeenCalled();
  });

  it('preserves custom click callback precedence', async () => {
    const onClick = jest.fn();
    element.type = 'pie';
    element.options = { responsive: false, animation: false, onClick };
    element.data = { labels: ['A'], datasets: [{ data: [1] }] };
    fixture.detectChanges();
    const chart = renderedChart();
    const point = (
      chart.getDatasetMeta(0).data[0] as ArcElement
    ).getCenterPoint(true);
    chart.canvas.dispatchEvent(
      new MouseEvent('click', {
        clientX: point.x,
        clientY: point.y,
      }),
    );
    await new Promise(requestAnimationFrame);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(element.click).not.toHaveBeenCalled();
  });
});
