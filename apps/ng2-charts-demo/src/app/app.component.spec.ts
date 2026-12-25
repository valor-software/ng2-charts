import { TestBed, waitForAsync } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { provideMarkdown } from 'ngx-markdown';
import { RouterTestingModule } from '@angular/router/testing';
import {
  provideCharts,
  ThemeService,
  withDefaultRegisterables,
} from 'ng2-charts';

import DataLabelsPlugin from 'chartjs-plugin-datalabels';

describe('AppComponent', () => {
  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [AppComponent, RouterTestingModule],
      providers: [
        provideMarkdown(),
        provideCharts(withDefaultRegisterables(DataLabelsPlugin)),
      ],
    }).compileComponents();
  }));

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.debugElement.componentInstance;
    expect(app).toBeTruthy();
  });

  it('changes the shared palette without creating axes on pie and doughnut charts', () => {
    const app = TestBed.createComponent(AppComponent).componentInstance;
    const theme = TestBed.inject(ThemeService);
    app.isDarkTheme = true;
    app.themeChanged();
    const dark = theme.getColorschemesOptions();
    expect(document.body.classList.contains('dark-theme')).toBe(true);
    app.isDarkTheme = false;
    app.themeChanged();
    expect(dark?.color).toBe('white');
    expect(dark?.borderColor).toBeUndefined();
    expect(dark?.scales).toBeUndefined();
    expect(document.body.classList.contains('dark-theme')).toBe(false);
    expect(theme.getColorschemesOptions()).toBeUndefined();
  });
});
