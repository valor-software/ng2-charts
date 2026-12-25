import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { PieChartComponent } from './pie-chart.component';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideHighlightjs } from '../app.config';

describe('PieChartComponent', () => {
  let component: PieChartComponent;
  let fixture: ComponentFixture<PieChartComponent>;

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
    fixture = TestBed.createComponent(PieChartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('keeps one populated label per slice when changing labels', () => {
    const values = component.pieChartData.datasets[0].data;
    const checkLabels = () => {
      component.changeLabels();
      expect(component.pieChartData.labels).toEqual(
        values.map(() => expect.any(String)),
      );
    };

    checkLabels();
    component.addSlice();
    checkLabels();
    for (let i = 0; i < 4; i++) component.removeSlice();
    checkLabels();
    component.addSlice();
    checkLabels();
  });
});
