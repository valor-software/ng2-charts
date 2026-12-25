import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { Chart } from 'chart.js';
import { BubbleChartComponent } from './bubble-chart.component';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideHighlightjs } from '../app.config';

describe('BubbleChartComponent', () => {
  let component: BubbleChartComponent;
  let fixture: ComponentFixture<BubbleChartComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHighlightjs(),
        provideNoopAnimations(),
        provideCharts(withDefaultRegisterables()),
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BubbleChartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('draws a new set of bubbles when Update is clicked', () => {
    const chart = Chart.getChart(fixture.nativeElement.querySelector('canvas'));
    expect(chart?.getDatasetMeta(0).data).toHaveLength(4);

    fixture.nativeElement.querySelector('button').click();
    fixture.detectChanges();

    const points = component.bubbleChartData.datasets[0].data;
    expect(points.length).toBeGreaterThanOrEqual(5);
    expect(points.length).toBeLessThanOrEqual(9);
    for (const { x, y, r } of points) {
      expect(x).toBeGreaterThanOrEqual(2);
      expect(x).toBeLessThanOrEqual(28);
      expect(y).toBeGreaterThanOrEqual(5);
      expect(y).toBeLessThanOrEqual(25);
      expect(r).toBeGreaterThanOrEqual(5);
      expect(r).toBeLessThanOrEqual(34);
    }
    expect(chart?.getDatasetMeta(0).data).toHaveLength(points.length);
  });
});
