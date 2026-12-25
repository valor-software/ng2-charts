# ng2-charts [![npm version](https://badge.fury.io/js/ng2-charts.svg)](http://badge.fury.io/js/ng2-charts) [![npm downloads](https://img.shields.io/npm/dm/ng2-charts.svg)](https://npmjs.org/ng2-charts) ![Travis CI](https://travis-ci.org/valor-software/ng2-charts.svg?branch=development) [slack](https://ngx-home.slack.com)

Beautiful charts for Angular based on Chart.js

# Usage & Demo

Samples using `ng2-charts`

https://valor-software.com/ng2-charts/

---

### Installation

Choose the library major for your Angular version in the [compatibility table](#angular-version-compatibility-table).
For Angular 22, install the library and configure an application with the Angular CLI.

```bash
ng add ng2-charts@11
```

In a workspace with several applications, pass `--project my-app` to target one.
The bundled installer adds Chart.js and registers the chart providers. Import
`BaseChartDirective` wherever you use its selector.

If the CLI selects version 0.0.0, specify the matching major explicitly or use the manual steps below.
For older versions that require Angular CDK, install a CDK major matching Angular.
For example, Angular 18 uses `ng2-charts@7` and `@angular/cdk@18`.

When upgrading from 11.0.0, check your application's dependencies. The updated installer no longer needs
Angular CDK. If your application imports `@angular/cdk` or `@angular/forms`, declare those packages
directly with versions compatible with your Angular installation.

#### Manual setup

```bash
npm install ng2-charts@11 chart.js@4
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

<table role="table">
 <tbody><tr>
  <td></td>
  <td colspan="11">ng2-chart version</td>
 </tr>

 <tr>
  <td>Angular version</td>
  <td>v1.x</td>
  <td>v2.x</td>
  <td>v3.x</td>
  <td>v4.x</td>
  <td>v5.x</td>
  <td>v6.x</td>
  <td>v7.x</td>
  <td>v8.x</td>
  <td>v9.x</td>
  <td>v10.x</td>
  <td>v11.x</td>
 </tr>

 <tr>
  <td>2 - 9</td>
  <td>✓</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>10</td>
  <td></td>
  <td>✓</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>11</td>
  <td></td>
  <td>✓</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>12</td>
  <td></td>
  <td>✓</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>13</td>
  <td></td>
  <td></td>
  <td>✓</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>14</td>
  <td></td>
  <td></td>
  <td>✓</td>
  <td>✓</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>15</td>
  <td></td>
  <td></td>
  <td>✓</td>
  <td>✓</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>16</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td>✓</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>17</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td>✓</td>
  <td>✓</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>18</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td>✓</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>19</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td>✓</td>
  <td></td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>20</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td>✓</td>
  <td></td>
  <td></td>
 </tr>

 <tr>
  <td>21</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td>✓</td>
  <td></td>
 </tr>

 <tr>
  <td>22</td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td></td>
  <td>✓</td>
 </tr>

</tbody></table>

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

There is one directive for all chart types: `baseChart`, and there are 8 types of charts: `line`, `bar`, `radar`, `pie`
, `polarArea`, `doughnut`, `bubble` and `scatter`. You can use the directive on a `canvas` element as follows:

```html
<canvas baseChart [data]="barChartData" [options]="barChartOptions" [type]="'bar'"> </canvas>
```

### Properties

**Note**: For more information about possible options please refer to original [chart.js](http://www.chartjs.org/docs)
documentation

- `type`: (`ChartType`) - indicates the type of chart, it can be: `line`, `bar`, `radar`, `pie`, `polarArea`, `doughnut`
  or any custom type added to Chart.js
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
The public v11 type of `active` remains `object[]`. Both click fields are optional.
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

### Plugins and updates

Each chart keeps its own plugin list and wraps plain data objects. Writable class instances keep
their original identity so plugins can call their methods. Replacing a binding leaves the previous
input unchanged, even if another chart uses it. Direct edits to `chart.data.labels` and
`chart.data.datasets` still reach the current mutable `[data]` input. To update only one of
several charts sharing data, supply a new data object to that chart.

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
