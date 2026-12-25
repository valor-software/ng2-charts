# ng2-charts [![npm version](https://badge.fury.io/js/ng2-charts.svg)](http://badge.fury.io/js/ng2-charts) [![npm downloads](https://img.shields.io/npm/dm/ng2-charts.svg)](https://npmjs.org/ng2-charts) [![Build and test](https://github.com/valor-software/ng2-charts/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/valor-software/ng2-charts/actions/workflows/ci.yml) [slack](https://ngx-home.slack.com)

Beautiful charts for Angular based on Chart.js

## Getting started

[Explore the chart examples](https://valor-software.com/ng2-charts/) or [upgrade from v11](#upgrading-from-v11).

### Installation

Choose the library major for your Angular version in the [compatibility table](#angular-version-compatibility-table).
ng2-charts 12 requires Angular 22 or later and supports Chart.js `^3.4.0` or `^4.0.0`.
For a new installation, run the Angular CLI command below.

```bash
ng add ng2-charts@12
```

In a workspace with several applications, pass `--project my-app` to target one.
The bundled installer adds Chart.js and registers the chart providers. Import
`BaseChartDirective` wherever you use its selector.

#### Troubleshooting older Angular workspaces

If `ng add` selects `0.0.0` and reports that the package has no schematics,
the CLI selected an old release before the installer ran. Remove that version with
`npm uninstall ng2-charts` and specify the matching major explicitly.

If npm reports an `ERESOLVE` conflict with Angular CDK, select the CDK major
that matches your application first. Use the row for your Angular version.

| Angular | Install the matching CDK      | Run the installer     |
| ------- | ----------------------------- | --------------------- |
| 17      | `npm install @angular/cdk@17` | `ng add ng2-charts@6` |
| 18      | `npm install @angular/cdk@18` | `ng add ng2-charts@7` |
| 20      | `npm install @angular/cdk@20` | `ng add ng2-charts@9` |

These commands address version selection. On Angular 18 with bundler resolution
and `skipLibCheck: false`, v7 can still report `TS2307` because its declarations
import the private Chart.js path `chart.js/dist/types/utils`.

Version 12 has no CDK peer. Its Angular peers specify a minimum version.
Use the [compatibility table](#angular-version-compatibility-table) to choose a tested
combination or follow [manual setup](#manual-setup) for Angular 22.

### Upgrading from v11

Keep your existing Angular 22 and Chart.js versions and leave your chart providers in place.

```bash
npm install ng2-charts@12
```

**Check your dependencies.** Version 12 removes the `@angular/cdk` peer dependency.
If your app imports `@angular/cdk` or `@angular/forms`, declare each package you use directly
in your application's `package.json` at a version compatible with your Angular installation.

Review these changes if your application relies on chart state.

- `isDatasetHidden(index)` now returns `true` for a hidden dataset and `false` for a visible one,
  even before the first toggle. It returns `undefined` for a missing chart or dataset.
  To distinguish an unset override from an explicit choice, read `chart.getDatasetMeta(index).hidden`.
- When the legend, data and plugins change together, the directive applies them in one update.
  Replacing the [plugin list](#plugins-and-updates) removes plugins that are no longer bound.
- Clearing a [theme](#dynamic-theming) removes its overrides, including axes added by that theme.

The [click and hover events](#events) keep their v11 types, including `object[]` for `active`.

### Manual setup

```bash
npm install ng2-charts@12 chart.js@4
```

Register the Chart.js components once in your application's providers.

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

export const appConfig: ApplicationConfig = {
  providers: [provideCharts(withDefaultRegisterables())],
};
```

To create a chart component, run `ng generate component sales-chart` and adapt the example below.
The separate legacy `ng2-charts-schematics` generators use an outdated schema.

```typescript
import { Component } from '@angular/core';
import { ChartData } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

@Component({
  selector: 'app-sales-chart',
  standalone: true,
  imports: [BaseChartDirective],
  template: '<canvas baseChart type="pie" [data]="sales"></canvas>',
})
export class SalesChartComponent {
  sales: ChartData<'pie', number[], string> = {
    labels: ['Online', 'In store'],
    datasets: [{ data: [65, 35] }],
  };
}
```

#### Migrating from NgChartsModule

Since v6, import the standalone directive in the module that declares your chart component.
Register providers once at the application level. This example shows the relevant fields for a single-module app.

```typescript
import { NgModule } from '@angular/core';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';

@NgModule({
  imports: [BaseChartDirective],
  providers: [provideCharts(withDefaultRegisterables())],
})
export class AppModule {}
```

### Angular version compatibility table

| Angular | ng2-charts |
| ------- | ---------- |
| 22      | 12.x, 11.x |
| 21      | 10.x       |
| 20      | 9.x        |
| 19      | 8.x        |
| 18      | 7.x        |
| 17      | 6.x, 5.x   |
| 16      | 5.x        |
| 14–15   | 4.x, 3.x   |
| 13      | 3.x        |
| 10–12   | 2.x        |
| 2–9     | 1.x        |

### Stackblitz Starting Templates

- Line Chart - https://stackblitz.com/github/santam85/ng2-charts-line-template?preset=node
- Pie Chart - https://stackblitz.com/github/santam85/ng2-charts-pie-template?preset=node
- Bar Chart - https://stackblitz.com/github/santam85/ng2-charts-bar-template?preset=node
- Doughnut Chart - https://stackblitz.com/github/santam85/ng2-charts-doughnut-template?preset=node
- Radar Chart - https://stackblitz.com/github/santam85/ng2-charts-radar-template?preset=node
- Polar Area Chart - https://stackblitz.com/github/santam85/ng2-charts-polar-area-template?preset=node
- Bubble Chart - https://stackblitz.com/github/santam85/ng2-charts-bubble-template?preset=node
- Scatter Chart - https://stackblitz.com/github/santam85/ng2-charts-scatter-template?preset=node

## API

### Chart types

Use the `baseChart` directive on a canvas for all eight built-in Chart.js types
(`line`, `bar`, `radar`, `pie`, `polarArea`, `doughnut`, `bubble` and `scatter`).

```html
<canvas baseChart type="bar" [data]="barChartData" [options]="barChartOptions"></canvas>
```

### Properties

**Note**: For more information about possible options please refer to original [chart.js](http://www.chartjs.org/docs)
documentation

- `type` (`ChartType`) selects a built-in chart or a custom type registered with Chart.js. The default is `bar`.
- `data`: (`ChartData<TType, TData, TLabel>`) - the whole data structure to be rendered in the chart. Support different
  flexible formats and parsing options,
  see [here](https://www.chartjs.org/docs/latest/general/data-structures.html#object). In alternative, and depending on
  the `type` of your chart, you can use the `labels` and `datasets` properties to specify individual options.
- `labels`: (`TLabel[]`) - Datasets labels. It's necessary for charts: `line`, `bar` and `radar`. And just labels (on
  hover) for charts: `polarArea`, `pie` and `doughnut`. Labels are matched in order with the `datasets` array.
- `datasets`: (` ChartDataset<TType, TData>[]`) - Same as the `datasets` property of the `data` input.
  See [here](https://www.chartjs.org/docs/latest/general/data-structures.html#dataset-configuration) for details.
- `options`: (`ChartOptions<TType>`) - chart options (as
  per [chart.js documentation](https://www.chartjs.org/docs/latest/general/options.html)).
- `legend` (`boolean`) overrides `options.plugins.legend.display`. Omit it to use your chart options and Chart.js defaults.
- `plugins` (`Plugin[]`) supplies local plugin implementations. Replace the array to add or remove plugins.

Use `isDatasetHidden(index)` to read effective visibility, including the dataset's initial `hidden` flag.
It returns `undefined` for a missing chart or dataset. To check whether visibility was explicitly overridden,
read `chart.getDatasetMeta(index).hidden` on the Chart.js instance. An unset override is `null`.

### Events

`chartClick` and `chartHover` emit a Chart.js event and an array of active elements.
The `active` array has type `object[]`. Both click fields are optional.
To read Chart.js hit indices, narrow the first element in your handler. A click outside the chart data
may have no hits.

```typescript
import type { ActiveElement } from 'chart.js';

function onChartClick({ active }: { active?: object[] }) {
  const hit = active?.[0] as ActiveElement | undefined;
  if (hit) console.log(hit.datasetIndex, hit.index);
}
```

Custom `options.onClick` and `options.onHover` callbacks replace the corresponding output handlers.
A legend click uses the separate `options.plugins.legend.onClick` callback.
Chart.js can run this callback outside Angular. Update a signal read by your template
or call `ChangeDetectorRef.markForCheck()` after changing a field. The
[bar example](https://valor-software.com/ng2-charts/bar) calls the default legend
handler to toggle the dataset and uses a signal to display its new visibility.

### Plugins and updates

Each chart keeps its own plugin list and wraps plain data objects. Writable class instances keep
their original identity so plugins can call their methods. Replacing a binding leaves the previous
input unchanged, even if another chart uses it. Direct edits to `chart.data.labels` and
`chart.data.datasets` still reach the current mutable `[data]` input. To update only one of
several charts sharing data, supply a new data object to that chart.

To animate from the current values, keep the dataset object and replace its `data`
array. For example, set `sales.datasets[0].data = [20, 35]` and call `directive.update()`.
Replacing the dataset object can restart its animation in Chart.js, even if the chart
instance stays the same. Call `directive.update('none')` for an immediate redraw.

Use `[plugins]` to manage the bound list. Replacing it keeps plugins added directly to the live chart
unless the new input supplies a plugin with the same ID. After an in-place change to the bound array,
call `update()` on the directive or Chart.js instance.

Configure registered plugins in `options.plugins`. For data labels, install
`chartjs-plugin-datalabels`, import its default export as `DataLabelsPlugin` and use
`provideCharts(withDefaultRegisterables(DataLabelsPlugin))`. Importing the plugin also provides
the typings for `options.plugins.datalabels`. See the [pie example](https://valor-software.com/ng2-charts/pie).

For [decimation](https://www.chartjs.org/docs/latest/configuration/decimation.html), use a line chart
with mutable datasets of sorted numeric `{ x, y }` points. This Chart.js 4 example starts decimating above
150 points. On Chart.js 3.4, omit `threshold`. That version uses four times the available width.

```typescript
import { ChartOptions } from 'chart.js';

const options: ChartOptions<'line'> = {
  parsing: false,
  scales: { x: { type: 'linear' } },
  plugins: {
    decimation: { enabled: true, algorithm: 'lttb', samples: 100, threshold: 150 },
  },
};
```

Replace the bound options object when toggling a plugin. For example, disable tooltips with
`this.options = { ...this.options, plugins: { ...this.options.plugins, tooltip: { enabled: false } } }`.
Calling `directive.update()` redraws the live Chart.js configuration. It does not reread nested changes
made only to the input options.

### Colors

By default, this library uses the colors as [defined by Chart.js](https://www.chartjs.org/docs/latest/general/colors.html#default-color-palette).
If you need more control on colors, eg: generating colors on the fly, see [the advanced color palettes](https://www.chartjs.org/docs/latest/general/colors.html#advanced-color-palettes).

### Dynamic Theming

Inject `ThemeService` to apply shared Chart.js options to charts using that service.
Chart-specific options take precedence. Set axis colors on individual Cartesian charts
if the same view contains pie or doughnut charts, since global x and y scales add axes there too.

```typescript
import { inject } from '@angular/core';
import { ThemeService } from 'ng2-charts';

// Inside your component
private readonly theme = inject(ThemeService);

setDarkMode(dark: boolean) {
  this.theme.setColorschemesOptions(
    dark ? { plugins: { legend: { labels: { color: 'white' } } } } : undefined,
  );
}
```

Use `undefined` or `{}` to clear theme overrides. Pass a new options object for each theme change.

## Troubleshooting

Please follow this guidelines when reporting bugs and feature requests:

1. Use [GitHub Issues](https://github.com/valor-software/ng2-charts/issues) board to report bugs and feature requests (
   not our email address)
2. Please **always** write steps to reproduce the error. That way we can focus on fixing the bug, not scratching our
   heads trying to reproduce it.

Thanks for understanding!

### License

The MIT License (see the [LICENSE](https://github.com/valor-software/ng2-charts/blob/master/LICENSE) file for the full
text)

If you like this library and want to say thanks, consider [buying me a coffee](https://www.buymeacoffee.com/santam)!

[//]: # 'super hidden section about running `npm test:ci` in win11 wsl2'
[//]: # 'export CHROME_BIN=/mnt/c/Program\\ Files\\ (x86)/Google/Chrome/Application/chrome.exe'
