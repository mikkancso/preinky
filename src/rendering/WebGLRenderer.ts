import { mat4, vec3 } from 'gl-matrix';

export class WebGLRenderer {
  private gl: WebGLRenderingContext;
  private program: WebGLProgram | null = null;
  private sphereVertexBuffer: WebGLBuffer | null = null;
  private sphereNormalBuffer: WebGLBuffer | null = null;
  private sphereIndexBuffer: WebGLBuffer | null = null;
  private sphereVertexCount: number = 0;

  // Shader locations
  private positionLocation: number = -1;
  private normalLocation: number = -1;
  private mvpMatrixLocation: WebGLUniformLocation | null = null;
  private modelMatrixLocation: WebGLUniformLocation | null = null;
  private viewMatrixLocation: WebGLUniformLocation | null = null;
  private projectionMatrixLocation: WebGLUniformLocation | null = null;

  constructor(gl: WebGLRenderingContext) {
    this.gl = gl;
    this.initShaders();
    this.createSphere();
  }

  private initShaders() {
    const vertexShaderSource = `#version 300 es
      in vec3 position;
      in vec3 normal;
      
      uniform mat4 mvpMatrix;
      uniform mat4 modelMatrix;
      
      out vec3 worldPosition;
      out vec3 worldNormal;
      
      void main() {
        worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
        worldNormal = (modelMatrix * vec4(normal, 0.0)).xyz;
        gl_Position = mvpMatrix * vec4(position, 1.0);
      }
    `;

    const fragmentShaderSource = `#version 300 es
      precision highp float;
      
      in vec3 worldPosition;
      in vec3 worldNormal;
      
      out vec4 fragColor;
      
      void main() {
        // Simple lighting
        vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
        vec3 normal = normalize(worldNormal);
        float diff = max(dot(normal, lightDir), 0.0);
        
        // Ocean color
        vec3 oceanColor = vec3(0.1, 0.3, 0.8);
        vec3 landColor = vec3(0.2, 0.6, 0.2);
        
        // Simple land/ocean based on Y coordinate (simplified)
        float landFactor = smoothstep(-0.1, 0.1, worldPosition.y);
        vec3 baseColor = mix(oceanColor, landColor, landFactor);
        
        vec3 finalColor = baseColor * (0.3 + 0.7 * diff);
        fragColor = vec4(finalColor, 1.0);
      }
    `;

    const vertexShader = this.createShader(
      this.gl.VERTEX_SHADER,
      vertexShaderSource
    );
    const fragmentShader = this.createShader(
      this.gl.FRAGMENT_SHADER,
      fragmentShaderSource
    );

    if (!vertexShader || !fragmentShader) {
      throw new Error('Failed to create shaders');
    }

    this.program = this.createProgram(vertexShader, fragmentShader);
    if (!this.program) {
      throw new Error('Failed to create shader program');
    }

    this.gl.useProgram(this.program);

    // Get attribute and uniform locations
    this.positionLocation = this.gl.getAttribLocation(this.program, 'position');
    this.normalLocation = this.gl.getAttribLocation(this.program, 'normal');
    this.mvpMatrixLocation = this.gl.getUniformLocation(
      this.program,
      'mvpMatrix'
    );
    this.modelMatrixLocation = this.gl.getUniformLocation(
      this.program,
      'modelMatrix'
    );
  }

  private createShader(type: number, source: string): WebGLShader | null {
    const shader = this.gl.createShader(type);
    if (!shader) return null;

    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);

    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      console.error(
        'Shader compilation error:',
        this.gl.getShaderInfoLog(shader)
      );
      this.gl.deleteShader(shader);
      return null;
    }

    return shader;
  }

  private createProgram(
    vertexShader: WebGLShader,
    fragmentShader: WebGLShader
  ): WebGLProgram | null {
    const program = this.gl.createProgram();
    if (!program) return null;

    this.gl.attachShader(program, vertexShader);
    this.gl.attachShader(program, fragmentShader);
    this.gl.linkProgram(program);

    if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
      console.error(
        'Program linking error:',
        this.gl.getProgramInfoLog(program)
      );
      this.gl.deleteProgram(program);
      return null;
    }

    return program;
  }

  private createSphere() {
    const segments = 32;
    const rings = 16;
    const vertices: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];

    // Generate vertices
    for (let ring = 0; ring <= rings; ring++) {
      const v = ring / rings;
      const phi = v * Math.PI;

      for (let segment = 0; segment <= segments; segment++) {
        const u = segment / segments;
        const theta = u * Math.PI * 2;

        const x = Math.cos(theta) * Math.sin(phi);
        const y = Math.cos(phi);
        const z = Math.sin(theta) * Math.sin(phi);

        vertices.push(x, y, z);
        normals.push(x, y, z);
      }
    }

    // Generate indices
    for (let ring = 0; ring < rings; ring++) {
      for (let segment = 0; segment < segments; segment++) {
        const current = ring * (segments + 1) + segment;
        const next = current + segments + 1;

        indices.push(current, next, current + 1);
        indices.push(current + 1, next, next + 1);
      }
    }

    this.sphereVertexCount = indices.length;

    // Create VAO
    this.sphereVertexBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.sphereVertexBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      new Float32Array(vertices),
      this.gl.STATIC_DRAW
    );

    // Create normal buffer
    this.sphereNormalBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.sphereNormalBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      new Float32Array(normals),
      this.gl.STATIC_DRAW
    );

    // Create index buffer
    this.sphereIndexBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.sphereIndexBuffer);
    this.gl.bufferData(
      this.gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array(indices),
      this.gl.STATIC_DRAW
    );

    // Unbind
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, null);
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, null);
  }

  public render(mvpMatrix: mat4, modelMatrix: mat4) {
    if (
      !this.program ||
      !this.sphereVertexBuffer ||
      !this.sphereNormalBuffer ||
      !this.sphereIndexBuffer
    )
      return;

    this.gl.useProgram(this.program);

    // Set up vertex attributes
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.sphereVertexBuffer);
    this.gl.enableVertexAttribArray(this.positionLocation);
    this.gl.vertexAttribPointer(
      this.positionLocation,
      3,
      this.gl.FLOAT,
      false,
      0,
      0
    );

    // Set up normal attributes
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.sphereNormalBuffer);
    this.gl.enableVertexAttribArray(this.normalLocation);
    this.gl.vertexAttribPointer(
      this.normalLocation,
      3,
      this.gl.FLOAT,
      false,
      0,
      0
    );

    // Set uniforms
    this.gl.uniformMatrix4fv(this.mvpMatrixLocation, false, mvpMatrix);
    this.gl.uniformMatrix4fv(this.modelMatrixLocation, false, modelMatrix);

    // Draw sphere
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, this.sphereIndexBuffer);
    this.gl.drawElements(
      this.gl.TRIANGLES,
      this.sphereVertexCount,
      this.gl.UNSIGNED_SHORT,
      0
    );

    // Cleanup
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, null);
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, null);
  }

  public clear() {
    this.gl.clearColor(0.0, 0.0, 0.0, 1.0);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
  }

  public enableDepthTest() {
    this.gl.enable(this.gl.DEPTH_TEST);
    this.gl.depthFunc(this.gl.LEQUAL);
  }
}
