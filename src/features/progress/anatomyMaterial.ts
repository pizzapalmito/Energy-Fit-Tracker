import { ShaderMaterial } from 'three'

// Bundle coordinates follow the anatomy. Filter the small fibers using screen
// derivatives so they resolve on zoom without flickering as the model turns.
export function anatomyMaterial(pose = '') {
  return new ShaderMaterial({
    vertexColors: true,
    uniforms: { xray: { value: 1 } },
    vertexShader: `
      attribute vec3 bundle;
      varying vec3 tint;
      varying vec3 surfaceNormal;
      varying vec3 tissue;
      ${pose}
      void main() {
        tint = color;
        vec3 point = position, direction = normal;
        ${pose ? 'deform(point, direction); tint *= 1. + effort * step(color.g, color.r * .68);' : ''}
        surfaceNormal = normalMatrix * direction;
        tissue = bundle;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.);
      }
    `,
    fragmentShader: `
      uniform float xray;
      varying vec3 tint;
      varying vec3 surfaceNormal;
      varying vec3 tissue;

      float ridge(float phase) {
        float amplitude = 1. - smoothstep(1., 3.1, fwidth(phase));
        return sin(phase) * amplitude;
      }

      void main() {
        vec3 n = normalize(surfaceNormal);
        float key = max(0., dot(n, normalize(vec3(-.68, .86, .56))));
        float fill = max(0., dot(n, normalize(vec3(.88, .32, -.26))));
        float rim = pow(1. - clamp(n.z, 0., 1.), 2.45);
        float reflection = max(0., dot(n, normalize(vec3(-.54,.86,1.28))));
        float t = tissue.y;
        float u = tissue.x + .19 * sin(5. * t + .63 * tissue.x) + .048 * sin(13. * t + 3.82 * tissue.x);
        float coarse = ridge(3.88 * u + 1.7 * sin(1.4 * u + 3. * t));
        float fine = ridge(16.9 * u + 2. * sin(4.7 * u + 4. * t));
        float filament = ridge(36. * u + 1.6 * sin(11. * u + 7. * t) + .4 * sin(35. * t));
        vec3 ice = vec3(.49,.77,1.);
        vec3 lit = tint * (.14 + .89 * key + .54 * fill + .093 * n.z);
        if (tissue.z >= 0.) {
          float envelope = .68 + .32 * cos(1.2 * u + 9. * t);
          float striation = coarse * .15 + fine * (.19 + .17 * envelope) + filament * .25;
          float tendon = smoothstep(.12,1.,tissue.z + .2 * striation);
          lit *= (1. + striation) * (1. - .21 * xray);
          lit = mix(lit, ice * (.24 + key * .34), tendon * .54);
          lit += ice * (pow(reflection, 14.) * .097 + rim * .17) * (1. + striation);
          lit += xray * (.06 * ice + .17 * tint) * (rim + max(0., fine) * .63);
        } else {
          lit += ice * (.059 * key + .113 * pow(reflection, 13.) + .032 * xray);
        }
        lit += ice * rim * (.14 + .17 * xray + .19 * max(n.y,0.));
        gl_FragColor = vec4(lit, 1.);
        #include <colorspace_fragment>
      }
    `,
  })
}

// The internal layer is independent of the surface depth and never receives
// taps. Bones on the far side of the figure contribute less to the image.
export function skeletonMaterial(pose = '') {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { opacity: { value: 1 } },
    vertexShader: `
      varying vec3 surfaceNormal;
      varying float depth;
      varying float scatter;
      ${pose}
      void main() {
        vec3 point = position, direction = normal;
        ${pose ? 'deform(point, direction);' : ''}
        surfaceNormal = normalMatrix * direction;
        depth = (mat3(modelViewMatrix) * position).z;
        float head = smoothstep(67.,74.,position.y);
        float eyeSocket = smoothstep(3.,6.,position.z) * (1. - smoothstep(-.4,.15,modelViewMatrix[2].z));
        scatter = mix(1., .71 * (1. - eyeSocket), head);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 surfaceNormal;
      varying float depth;
      varying float scatter;
      uniform float opacity;
      void main() {
        vec3 n = normalize(surfaceNormal);
        float contour = pow(1. - clamp(n.z, 0., 1.), 1.65);
        float strength = mix(.24, 1., smoothstep(-8., 6., depth));
        vec3 light = mix(vec3(.41,.69,.87), vec3(.86,.97,1.), contour + .18 * max(0., n.y));
        gl_FragColor = vec4(light, opacity * scatter * strength * (.2 + .45 * contour));
        #include <colorspace_fragment>
      }
    `,
  })
}
