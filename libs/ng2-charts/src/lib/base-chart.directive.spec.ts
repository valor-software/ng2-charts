import { BaseChartDirective } from './base-chart.directive';
import { ThemeService } from './theme.service';
import { provideCharts, withDefaultRegisterables } from './ng-charts.provider';
import { By } from '@angular/platform-browser';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  ArcElement,
  Chart,
  ChartData,
  ChartDataset,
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
    directive.update('none');
    expect(afterUpdate).toHaveBeenCalledTimes(1);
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

    delete overrides.color;
    theme.setColorschemesOptions({});
    expect(directive.chart?.options.color).not.toBe('red');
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

  it('emits typed active elements for native pointer events', async () => {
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
    directive.chartHover.subscribe(({ event, active }) =>
      hover(event.type, active[0]?.datasetIndex, active[0]?.index),
    );
    directive.chartClick.subscribe(({ event, active }) =>
      click(event?.type, active?.[0]?.datasetIndex, active?.[0]?.index),
    );

    for (const type of ['mousemove', 'click']) {
      chart.canvas.dispatchEvent(
        new MouseEvent(type, {
          clientX: point.x,
          clientY: point.y,
        }),
      );
      await new Promise(requestAnimationFrame);
    }

    expect(hover).toHaveBeenCalledWith('mousemove', 0, 1);
    expect(click).toHaveBeenCalledWith('click', 0, 1);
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
