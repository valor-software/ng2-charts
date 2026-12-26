import { InjectionToken } from '@angular/core';
import {
  ChartComponentLike,
  Defaults,
  registerables as defaultRegisterables,
} from 'chart.js';
import { DeepPartial } from './utils';
import { mergeWith } from 'es-toolkit';

export const NG_CHARTS_CONFIGURATION =
  new InjectionToken<NgChartsConfiguration>('Configuration for ngCharts');

export type NgChartsConfiguration = {
  /**
   * Any registerable that can be used with `Chart.register()`, such as plugins, controllers, scales, and elements.
   */
  registerables?: readonly ChartComponentLike[];

  /**
   * Default configuration that can be used with `defaults.set()`.
   */
  defaults?: DeepPartial<Defaults>;
};

/**
 * Provide all the default registerable as defined by Chart.js
 */
export function withDefaultRegisterables(
  ...registerables: ChartComponentLike[]
): NgChartsConfiguration {
  return { registerables: [...defaultRegisterables, ...registerables] };
}

/**
 * Provide configuration for ngCharts. In most cases, you have to pass it some registerables. So either
 * `withDefaultRegisterables()`, or a custom list of registerables tailored to your needs to reduce bundle size.
 */
export function provideCharts(
  ...configurations: readonly NgChartsConfiguration[]
) {
  const config: NgChartsConfiguration = configurations.reduce(
    (target, source) =>
      mergeWith(target, source, (targetValue, sourceValue, key) =>
        key === 'registerables' &&
        Array.isArray(targetValue) &&
        Array.isArray(sourceValue)
          ? [...targetValue, ...sourceValue]
          : undefined,
      ),
    {},
  );
  return { provide: NG_CHARTS_CONFIGURATION, useValue: config };
}
