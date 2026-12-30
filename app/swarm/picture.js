import { nearness } from "./maths";

// Draws the walls of the city and every dot in one go, with WebGL.

const NIGHT = [0.022, 0.022, 0.038];
const FAR_WALL = [0.036, 0.037, 0.058];
const NEAR_WALL = [0.056, 0.058, 0.09];

// A dot that moves fast gets longer. Each one is a rectangle just big enough
// for that, and the second shader cuts the round shape out of it.
const VERTEX = `#version 300 es
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aPlace; // where, and half of its trail
layout(location = 2) in vec2 aLight; // radius and brightness
uniform vec2 uRoom;
out vec2 vAt;
flat out vec2 vShape;
flat out vec3 vColor;

void main() {
  float trail = length(aPlace.zw);
  float radius = aLight.x;
  vec2 along = trail > .001 ? aPlace.zw / trail : vec2(1., 0.);
  vAt = aCorner * vec2(trail + radius + 1., radius + 1.);
  vShape = vec2(trail, radius);

  vec2 place = aPlace.xy + along * vAt.x + vec2(-along.y, along.x) * vAt.y;
  if (radius < .06) place = vec2(-99.);
  gl_Position = vec4(place.x / uRoom.x * 2. - 1., 1. - place.y / uRoom.y * 2., 0., 1.);

  // the three add up to white
  int which = gl_InstanceID % 3;
  vec3 color = vec3(1., .13, .07);
  if (which == 1) color = vec3(.07, .92, .30);
  if (which == 2) color = vec3(.17, .26, 1.);
  vColor = color * aLight.y;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
flat in vec2 vShape;
flat in vec3 vColor;
uniform float uSharpness; // pixels per unit
out vec4 color;

void main() {
  float edge = length(vec2(max(abs(vAt.x) - vShape.x, 0.), vAt.y)) - vShape.y;
  color = vec4(vColor * clamp(.5 - edge * uSharpness, 0., 1.), 1.);
}`;

// Gives back null where there is no WebGL.
export function createPicture(canvas, count) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return null;

  const FIELDS = 6;
  const data = new Float32Array(count * FIELDS);
  let uniforms;
  let lost = false;
  let width = 1;
  let height = 1;
  let sharpness = 1;

  function shader(type, source) {
    const made = gl.createShader(type);
    gl.shaderSource(made, source);
    gl.compileShader(made);
    if (!gl.getShaderParameter(made, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(made));
    return made;
  }

  function setUp() {
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    uniforms = {
      room: gl.getUniformLocation(program, "uRoom"),
      sharpness: gl.getUniformLocation(program, "uSharpness"),
    };

    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (const [location, size, offset] of [[1, 4, 0], [2, 2, 16]]) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, FIELDS * 4, offset);
      gl.vertexAttribDivisor(location, 1);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE); // lights add up
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // Browsers may take the graphics card away for a while, on phones above all.
  const onLost = (event) => {
    event.preventDefault();
    lost = true;
  };
  const onRestored = () => {
    setUp();
    lost = false;
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  setUp();

  return {
    gl,

    resize(newWidth, newHeight, newSharpness) {
      width = newWidth;
      height = newHeight;
      sharpness = newSharpness;
      canvas.width = Math.round(width * sharpness);
      canvas.height = Math.round(height * sharpness);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },

    draw(dots, walls, eye) {
      if (lost) return;
      const { x, y, z, vx, vy, cx, cy, size } = dots;
      for (let i = 0, at = 0; i < count; i++, at += FIELDS) {
        const near = nearness(z[i], eye.far);
        const speedX = vx[i] + cx[i];
        const speedY = vy[i] + cy[i];
        const speed = Math.sqrt(speedX * speedX + speedY * speedY);
        const radius = size[i] * near;
        const trail = speed > 60 ? Math.min(26, (speed - 60) * 0.0085) * near : 0;
        data[at] = eye.x + (x[i] - eye.x) * near;
        data[at + 1] = eye.y + (y[i] - eye.y) * near;
        data[at + 2] = trail ? (speedX / speed) * trail : 0;
        data[at + 3] = trail ? (speedY / speed) * trail : 0;
        data[at + 4] = radius;
        // the same light, spread over more room
        data[at + 5] = trail ? (1 + trail / (radius * 2 + 0.5)) ** -0.85 : 1;
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.uniform2f(uniforms.room, width, height);
      gl.uniform1f(uniforms.sharpness, sharpness);

      gl.clearColor(...NIGHT, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST);
      for (const near of [false, true]) {
        gl.clearColor(...(near ? NEAR_WALL : FAR_WALL), 1);
        for (const wall of walls) {
          if (wall.near !== near) continue;
          const left = Math.round(wall.x * sharpness);
          const right = Math.round((wall.x + wall.width) * sharpness);
          gl.scissor(left, 0, right - left, Math.max(0, Math.round((height - wall.y) * sharpness)));
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
      }
      gl.disable(gl.SCISSOR_TEST);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    },

    stop() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    },
  };
}
