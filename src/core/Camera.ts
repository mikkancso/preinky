import { mat4, vec3 } from 'gl-matrix';

export class Camera {
  private position: vec3;
  private target: vec3;
  private up: vec3;
  private fov: number;
  private aspect: number;
  private near: number;
  private far: number;
  private viewMatrix: mat4;
  private projectionMatrix: mat4;
  private viewProjectionMatrix: mat4;

  // Orbit controls
  private distance: number;
  private azimuth: number;
  private elevation: number;
  private minDistance: number = 1.5;
  private maxDistance: number = 10.0;

  constructor(width: number, height: number) {
    this.position = vec3.fromValues(0, 0, 5);
    this.target = vec3.fromValues(0, 0, 0);
    this.up = vec3.fromValues(0, 1, 0);
    this.fov = 45;
    this.aspect = width / height;
    this.near = 0.1;
    this.far = 1000.0;

    this.distance = 3.0;
    this.azimuth = 0;
    this.elevation = Math.PI / 4;

    this.viewMatrix = mat4.create();
    this.projectionMatrix = mat4.create();
    this.viewProjectionMatrix = mat4.create();

    this.updateMatrices();
  }

  private updateMatrices() {
    // Update position based on orbit controls
    this.position[0] =
      this.distance * Math.cos(this.elevation) * Math.sin(this.azimuth);
    this.position[1] = this.distance * Math.sin(this.elevation);
    this.position[2] =
      this.distance * Math.cos(this.elevation) * Math.cos(this.azimuth);

    // Update view matrix
    mat4.lookAt(this.viewMatrix, this.position, this.target, this.up);

    // Update projection matrix
    mat4.perspective(
      this.projectionMatrix,
      (this.fov * Math.PI) / 180,
      this.aspect,
      this.near,
      this.far
    );

    // Update view-projection matrix
    mat4.multiply(
      this.viewProjectionMatrix,
      this.projectionMatrix,
      this.viewMatrix
    );
  }

  public updateAspectRatio(width: number, height: number) {
    this.aspect = width / height;
    this.updateMatrices();
  }

  public orbit(deltaAzimuth: number, deltaElevation: number) {
    this.azimuth += deltaAzimuth;
    this.elevation += deltaElevation;

    // Clamp elevation
    this.elevation = Math.max(
      -Math.PI / 2 + 0.1,
      Math.min(Math.PI / 2 - 0.1, this.elevation)
    );

    this.updateMatrices();
  }

  public zoom(delta: number) {
    this.distance += delta;
    this.distance = Math.max(
      this.minDistance,
      Math.min(this.maxDistance, this.distance)
    );
    this.updateMatrices();
  }

  public getViewProjectionMatrix(): mat4 {
    return this.viewProjectionMatrix;
  }

  public getViewMatrix(): mat4 {
    return this.viewMatrix;
  }

  public getProjectionMatrix(): mat4 {
    return this.projectionMatrix;
  }

  public getPosition(): vec3 {
    return this.position;
  }

  public getTarget(): vec3 {
    return this.target;
  }
}
