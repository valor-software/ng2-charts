import { provideRouter, Route } from '@angular/router';
import { LanguageFn } from 'highlight.js';
import { HIGHLIGHT_OPTIONS } from 'ngx-highlightjs';
import { provideMarkdown } from 'ngx-markdown';
import {
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { ApplicationConfig, Provider } from '@angular/core';
import type { Chart } from 'chart.js';

import AnnotationPlugin from 'chartjs-plugin-annotation';
import DataLabelsPlugin from 'chartjs-plugin-datalabels';
import {
  CandlestickController,
  CandlestickElement,
  OhlcController,
  OhlcElement,
} from 'chartjs-chart-financial';
import { LineChartComponent } from './line-chart/line-chart.component';
import { BarChartComponent } from './bar-chart/bar-chart.component';
import { DoughnutChartComponent } from './doughnut-chart/doughnut-chart.component';
import { RadarChartComponent } from './radar-chart/radar-chart.component';
import { PieChartComponent } from './pie-chart/pie-chart.component';
import { PolarAreaChartComponent } from './polar-area-chart/polar-area-chart.component';
import { BubbleChartComponent } from './bubble-chart/bubble-chart.component';
import { ScatterChartComponent } from './scatter-chart/scatter-chart.component';
import { DynamicChartComponent } from './dynamic-chart/dynamic-chart.component';
import { FinancialChartComponent } from './financial-chart/financial-chart.component';
import { LandingComponent } from './landing/landing.component';
import {
  provideClientHydration,
  withNoIncrementalHydration,
} from '@angular/platform-browser';

const routes: Route[] = [
  {
    path: 'line',
    component: LineChartComponent,
  },
  {
    path: 'bar',
    component: BarChartComponent,
  },
  {
    path: 'doughnut',
    component: DoughnutChartComponent,
  },
  {
    path: 'radar',
    component: RadarChartComponent,
  },
  {
    path: 'pie',
    component: PieChartComponent,
  },
  {
    path: 'polar-area',
    component: PolarAreaChartComponent,
  },
  {
    path: 'bubble',
    component: BubbleChartComponent,
  },
  {
    path: 'scatter',
    component: ScatterChartComponent,
  },
  {
    path: 'dynamic',
    component: DynamicChartComponent,
  },
  {
    path: 'financial',
    component: FinancialChartComponent,
  },
  { path: '', component: LandingComponent },
];

const hljsLanguages = (): { [name: string]: Partial<LanguageFn> } => ({
  typescript: () => import('highlight.js/lib/languages/typescript'),
  xml: () => import('highlight.js/lib/languages/xml'),
});

export const provideHighlightjs = (): Provider[] => [
  {
    provide: HIGHLIGHT_OPTIONS,
    useValue: {
      coreLibraryLoader: () => import('highlight.js/lib/core'),
      languages: hljsLanguages(),
    },
  },
];

// Style existing scales without creating x/y axes or recoloring arc borders.
const labelColor = ({ chart }: { chart: Chart }) =>
  typeof chart.options.color === 'string' ? chart.options.color : undefined;
const gridColor = ({ chart }: { chart: Chart }) =>
  chart.options.color === 'white'
    ? 'rgba(255,255,255,0.35)'
    : 'rgba(0,0,0,0.1)';

export const appConfig: ApplicationConfig = {
  providers: [
    provideMarkdown({ loader: HttpClient }),
    provideAnimations(),
    provideCharts(
      withDefaultRegisterables(
        CandlestickController,
        CandlestickElement,
        OhlcController,
        OhlcElement,
        DataLabelsPlugin,
        AnnotationPlugin,
      ),
      {
        defaults: {
          // For consistent rendering across CI and local envs
          font: { family: 'Arial' },
          scale: {
            ticks: { color: labelColor },
            grid: { color: gridColor },
          },
          scales: {
            radialLinear: {
              angleLines: { color: gridColor },
              pointLabels: { color: labelColor },
            },
          },
        },
      },
    ),
    provideHighlightjs(),
    provideHttpClient(withXhr(), withInterceptorsFromDi()),
    provideAnimations(),
    provideRouter(routes),
    provideClientHydration(withNoIncrementalHydration()),
  ],
};
