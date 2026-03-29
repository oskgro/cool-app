import { isPlatformBrowser } from '@angular/common';
import { Component, ElementRef, ViewChild, AfterViewInit, signal, NgModule, inject, PLATFORM_ID } from '@angular/core';
//import { RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatSliderModule } from '@angular/material/slider'

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, MatSliderModule],
  templateUrl: './home.html',
  styleUrls: ['./home.css']
})
export class Home {
  protected readonly title = signal('cool-app');

  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private ctx!: CanvasRenderingContext2D;

  cachedFractalImageData!: ImageData;

  sliderValue = 50;

  maxIterations = 50;
  veryLarge = 50;

  displayCoordinates = "0, 0";

  middleCoordinate: [number, number] = [-0.5, 0];
  relativeY0coordinate: number = 1.5;

  boxDrawStartX = 0;
  boxDrawStartY = 0;
  boxDrawWidth = 0;
  boxDrawHeight = 0;
  isDragging = false;

  ngAfterViewInit() {
    if (!this.isBrowser) return;

    const canvas = this.canvasRef.nativeElement;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    this.ctx = canvas.getContext('2d')!;
  
    this.renderFractal();

    this.renderCanvas();
  }

  renderCanvas() {
    this.ctx.putImageData(this.cachedFractalImageData, 0, 0);
  }

  requestRenderFractal() {
    this.middleCoordinate = [-0.5, 0];
    this.relativeY0coordinate = 1.5;

    this.renderFractal();
  }

  renderFractal() {
    const canvas = this.canvasRef.nativeElement;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const width = canvas.width;
    const height = canvas.height;

    const imageData = this.ctx.createImageData(width, height);
    const data = imageData.data;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {

        let c: [number, number] = pixelToCoordinate(x, y, width, height, this.middleCoordinate, this.relativeY0coordinate);
        let z: [number, number] = [0, 0];
        
        var partOfSet: boolean = true;
        var itsBeforeVeryLarge = 0;

        for (let it = 0; it < this.maxIterations; it++) {
          z = nextZ(z[0], z[1], c[0], c[1]);

          if (absoluteValue(z[0], z[1]) > this.veryLarge) {
            partOfSet = false;
            itsBeforeVeryLarge = it;
            break;
          }
        }

        let color: [number, number, number, number] = [0, 0, 0, 255];

        if (!partOfSet) {
          color[0] = Math.floor(252 * (itsBeforeVeryLarge / this.maxIterations));
          color[1] = Math.floor(144 * (itsBeforeVeryLarge / this.maxIterations));
          color[2] = Math.floor(43 * (itsBeforeVeryLarge / this.maxIterations));
        }

        const i = (y * width + x) * 4;

        data[i] = color[0]; // R
        data[i + 1] = color[1]; // G
        data[i + 2] = color[2]; // B
        data[i + 3] = color[3]; // A (opacity)
      }
    }

    this.cachedFractalImageData = imageData;

    this.renderCanvas();
  } 

  onMouseMove(event: MouseEvent) {
    const canvas = this.canvasRef.nativeElement;

    //const rect = canvas.getBoundingClientRect();

    //const xPos = Math.floor((event.clientX - rect.left) * (canvas.width / rect.width));
    //const yPos = Math.floor((event.clientY - rect.top) * (canvas.height / rect.height));
    const xPos = event.clientX;
    const yPos = event.clientY;

    const coordinateResult = pixelToCoordinate(xPos, yPos, window.innerWidth, window.innerHeight, this.middleCoordinate, this.relativeY0coordinate);

    this.displayCoordinates = `${coordinateResult[0].toFixed(2)}, ${coordinateResult[1].toFixed(2)}`

    this.renderCanvas();

    if (this.isDragging) {
      const ratio = canvas.width/canvas.height;

      this.boxDrawWidth = xPos - this.boxDrawStartX;
      this.boxDrawHeight = yPos - this.boxDrawStartY;

      if (Math.abs(this.boxDrawWidth / this.boxDrawHeight) > ratio) {
        this.boxDrawWidth = Math.sign(this.boxDrawWidth) * Math.abs(this.boxDrawHeight * ratio);
      } else {
        this.boxDrawHeight = Math.sign(this.boxDrawHeight) * Math.abs(this.boxDrawWidth / ratio);
      }

      this.ctx.strokeStyle = 'red';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(
        this.boxDrawStartX,
        this.boxDrawStartY,
        this.boxDrawWidth,
        this.boxDrawHeight
      );
    }
  }

  onMouseDown(event: MouseEvent) {
    const rect = this.canvasRef.nativeElement.getBoundingClientRect();
    this.boxDrawStartX = event.clientX - rect.left;
    this.boxDrawStartY = event.clientY - rect.top;
    this.isDragging = true;
  }

  onMouseUp(event: MouseEvent) {
    this.isDragging = false;

    const canvas = this.canvasRef.nativeElement;

    const newMiddlePixel: [number, number] = [this.boxDrawStartX + (this.boxDrawWidth / 2), this.boxDrawStartY + (this.boxDrawHeight / 2)]
    const newMiddleCoordinate = pixelToCoordinate(newMiddlePixel[0], newMiddlePixel[1], canvas.width, canvas.height, this.middleCoordinate, this.relativeY0coordinate);
    
    const newRelativeY0Pixel = Math.min(this.boxDrawStartY, this.boxDrawStartY + this.boxDrawHeight);
    const newRelativeY0Coordinate = pixelToCoordinate(0, newRelativeY0Pixel, canvas.width, canvas.height, this.middleCoordinate, this.relativeY0coordinate);
    const newRelativeY0CoordinateDistance = newRelativeY0Coordinate[1] - newMiddleCoordinate[1];

    this.middleCoordinate = newMiddleCoordinate;
    this.relativeY0coordinate = newRelativeY0CoordinateDistance

    console.log(this.middleCoordinate + " " + this.relativeY0coordinate);

    this.renderFractal();
  }

  onSliderChange(event: any) {
    this.maxIterations = this.sliderValue;

    this.renderFractal();
  }
}

function absoluteValue(re: number, im: number): number {
  return Math.sqrt((re * re) + (im * im));
}

function pixelToCoordinate(x: number, y: number, width: number, height: number, middleCoordinate: [number, number], relativeY0coordinate: number): [number, number] {
  const yCoordinateMax = middleCoordinate[1] + relativeY0coordinate;
  const xCoordinateMax = middleCoordinate[0] + ((width / height) * relativeY0coordinate);

  const ratio = width / height;
  const xc = xCoordinateMax - ((1 - (x / width)) * ratio * relativeY0coordinate * 2)
  const yc = yCoordinateMax - ((y / height) * relativeY0coordinate * 2);
  return [xc, yc];
}

function nextZ(zRe: number, zIm: number, cRe: number, cIm: number): [number, number] {
  const newRe = (zRe * zRe) + (zIm * zIm * -1) + cRe;
  const newIm = (zRe * zIm * 2) + cIm;
  return [newRe, newIm];
}

