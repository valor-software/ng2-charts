import { ArcElement, BarController, LineController } from 'chart.js';
import { provideCharts } from './ng-charts.provider';

describe('provideCharts', () => {
  it('should combine registerables from every configuration', () => {
    const { useValue } = provideCharts(
      { registerables: [BarController, LineController] },
      { registerables: [ArcElement] },
    );

    expect(useValue.registerables).toEqual([
      BarController,
      LineController,
      ArcElement,
    ]);
  });

  it('should keep the registerables when a later configuration has none', () => {
    const { useValue } = provideCharts(
      { registerables: [BarController] },
      { registerables: undefined },
    );

    expect(useValue.registerables).toEqual([BarController]);
  });
});
