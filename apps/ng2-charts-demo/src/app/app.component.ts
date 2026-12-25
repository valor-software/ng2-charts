import {
  AfterViewInit,
  Component,
  ElementRef,
  QueryList,
  Renderer2,
  ViewChild,
  ViewChildren,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { MatTabGroup } from '@angular/material/tabs';
import { ThemeService } from 'ng2-charts';
import { MatToolbar } from '@angular/material/toolbar';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { FormsModule } from '@angular/forms';
import { MatAnchor, MatButton, MatIconButton } from '@angular/material/button';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatIcon } from '@angular/material/icon';

const darkThemeClass = 'dark-theme';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatAnchor,
    MatToolbar,
    RouterOutlet,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MatButton,
    RouterLink,
    MatIcon,
    MatIconButton,
    MatSlideToggle,
    FormsModule,
  ],
})
export class AppComponent implements AfterViewInit {
  public isDarkTheme = false;

  public themeChanged() {
    this.renderer.removeClass(this.document.body, darkThemeClass);

    if (this.isDarkTheme) {
      this.renderer.addClass(this.document.body, darkThemeClass);

      this.themeService.setColorschemesOptions({
        color: 'white',
        plugins: {
          legend: {
            labels: {
              color: 'white',
            },
          },
          datalabels: {
            color: 'white',
          },
        },
      });
    } else {
      this.themeService.setColorschemesOptions(undefined);
    }
  }

  @ViewChild('tabGroup', { static: true }) tabGroup: MatTabGroup | undefined;
  @ViewChildren('tab', { read: ElementRef }) tabElements:
    QueryList<ElementRef> | undefined;
  tabLabels: string[] = [];

  private document = inject(DOCUMENT);
  private renderer = inject(Renderer2);
  private themeService = inject(ThemeService);
  private router = inject(Router);

  ngAfterViewInit(): void {
    if (this.tabElements) {
      this.tabLabels = this.tabElements.map((r) =>
        r.nativeElement.getAttribute('label').replace(/ /g, ''),
      );
    }
  }
}
