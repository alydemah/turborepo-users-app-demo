import { Component } from '@angular/core';

@Component({
  selector: 'app-smiley',
  imports: [],
  template: `
    <div class="smiley-container">
      <div class="face">
        <div class="eyes">
          <div class="eye"></div>
          <div class="eye"></div>
        </div>

        <div class="mouth">
          <div class="tongue"></div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .smiley-container {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        padding: 2rem;
        box-sizing: border-box;
      }

      .face {
        --face-size: clamp(220px, 52vmin, 420px);
        --face-color: var(--mat-sys-tertiary, #f7d87b);
        --feature-color: #6b4b13;
        --tongue-color: #e57a88;
        --tongue-line: #cc5a68;

        width: var(--face-size);
        aspect-ratio: 1;
        background: var(--face-color);
        border-radius: 50%;
        display: grid;
        grid-template-rows: 1.1fr 1fr;
        align-items: center;
        justify-items: center;
        gap: calc(var(--face-size) * 0.05);
        padding-top: calc(var(--face-size) * 0.1);
        box-sizing: border-box;
        box-shadow:
          inset calc(var(--face-size) * -0.05) calc(var(--face-size) * -0.05)
            calc(var(--face-size) * 0.1) rgba(0, 0, 0, 0.08),
          0 calc(var(--face-size) * 0.04) calc(var(--face-size) * 0.1) rgba(0, 0, 0, 0.18);
      }

      .eyes {
        width: 55%;
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: calc(var(--face-size) * 0.06);
      }

      .eye {
        width: calc(var(--face-size) * 0.14);
        height: calc(var(--face-size) * 0.22);
        background: var(--feature-color);
        border-radius: 50%;
      }

      .mouth {
        width: 66%;
        height: calc(var(--face-size) * 0.34);
        background: var(--feature-color);
        border-radius: 0 0 50% 50% / 0 0 70% 70%;
        display: flex;
        align-items: flex-end;
        justify-content: center;
        padding-bottom: calc(var(--face-size) * 0.03);
        box-sizing: border-box;
        overflow: hidden;
      }

      .tongue {
        width: 58%;
        height: 76%;
        background: var(--tongue-color);
        border-radius: 0 0 60% 60% / 0 0 70% 70%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: inset 0 calc(var(--face-size) * 0.02) calc(var(--face-size) * 0.04)
          rgba(0, 0, 0, 0.12);
      }

      .tongue::after {
        content: '';
        width: 10%;
        height: 70%;
        background: var(--tongue-line);
        border-radius: 999px;
        margin-bottom: 10%;
      }
    `,
  ],
})
export class Smiley {}
