import { NgZone, provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { BarChartComponent } from './bar-chart.component';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ChartHostComponent } from '../chart-host/chart-host.component';
import { provideHighlightjs } from '../app.config';

describe('BarChartComponent', () => {
  let component: BarChartComponent;
  let fixture: ComponentFixture<BarChartComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZoneChangeDetection(),
        provideHighlightjs(),
        provideNoopAnimations(),
        provideCharts(withDefaultRegisterables()),
      ],
    })
      .overrideTemplate(ChartHostComponent, '<ng-content />')
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BarChartComponent);
    component = fixture.componentInstance;
    fixture.autoDetectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('updates the view and toggles the series from a legend callback outside Angular', async () => {
    await fixture.whenStable();
    const chart = component.chart?.chart;
    const legend = chart?.legend;
    const item = legend?.legendItems?.[0];
    if (!chart || !legend || !item)
      throw new Error('Expected the first legend item');
    const click = () =>
      TestBed.inject(NgZone).runOutsideAngular(() =>
        legend.options.onClick.call(
          legend,
          { type: 'click', native: null, x: 0, y: 0 },
          item,
          legend,
        ),
      );
    const status = fixture.nativeElement.querySelector('output');
    click();
    await fixture.whenStable();
    expect(chart.isDatasetVisible(0)).toBe(false);
    expect(status.textContent).toBe('Series A is hidden.');
    click();
    await fixture.whenStable();
    expect(chart.isDatasetVisible(0)).toBe(true);
    expect(status.textContent).toBe('Series A is visible.');
  });
});
