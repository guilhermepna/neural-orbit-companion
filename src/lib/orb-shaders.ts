// Ported from the JARVIS 3D Neural Orb reference (cyan-indigo palette).
export const noiseGLSL = /* glsl */ `
      vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
      vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

      float snoise(vec3 v){
        const vec2  C = vec2(1.0/6.0, 1.0/3.0);
        const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);

        vec3 i  = floor(v + dot(v, C.yyy));
        vec3 x0 = v - i + dot(i, C.xxx);

        vec3 g = step(x0.yzx, x0.xyz);
        vec3 l = 1.0 - g;
        vec3 i1 = min(g.xyz, l.zxy);
        vec3 i2 = max(g.xyz, l.zxy);

        vec3 x1 = x0 - i1 + 1.0 * C.xxx;
        vec3 x2 = x0 - i2 + 2.0 * C.xxx;
        vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;

        i = mod(i, 289.0);
        vec4 p = permute(permute(permute(
                   i.z + vec4(0.0, i1.z, i2.z, 1.0))
                 + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                 + i.x + vec4(0.0, i1.x, i2.x, 1.0));

        float n_ = 0.142857142857;
        vec3 ns = n_ * D.wyz - D.xzx;

        vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

        vec4 x_ = floor(j * ns.z);
        vec4 y_ = floor(j - 7.0 * x_);

        vec4 x = x_ * ns.x + ns.yyyy;
        vec4 y = y_ * ns.x + ns.yyyy;
        vec4 h = 1.0 - abs(x) - abs(y);

        vec4 b0 = vec4(x.xy, y.xy);
        vec4 b1 = vec4(x.zw, y.zw);

        vec4 s0 = floor(b0)*2.0 + 1.0;
        vec4 s1 = floor(b1)*2.0 + 1.0;
        vec4 sh = -step(h, vec4(0.0));

        vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
        vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;

        vec3 p0 = vec3(a0.xy,h.x);
        vec3 p1 = vec3(a0.zw,h.y);
        vec3 p2 = vec3(a1.xy,h.z);
        vec3 p3 = vec3(a1.zw,h.w);

        vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
        p0 *= norm.x;
        p1 *= norm.y;
        p2 *= norm.z;
        p3 *= norm.w;

        vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
        m = m * m;
        return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
      }
    `;

export const orbVertexShader = /* glsl */ `
      ${noiseGLSL}

      uniform float uTime;
      uniform float uDisplacement;
      uniform float uPulse;

      varying vec3 vNormal;
      varying vec3 vPosition;
      varying vec3 vWorldPosition;
      varying vec3 vViewDir;
      varying float vNoise;
      varying float vHeight;

      float getDisplacement(vec3 p) {
        float time = uTime * 0.35;
        float n1 = snoise(p * 0.58 + vec3(time * 0.22, time * 0.28, time * 0.18));
        float n2 = snoise(p * 1.15 - vec3(time * 0.16, time * 0.12, time * 0.22)) * 0.22;
        float combined = n1 + n2;
        
        float pulse = sin(uTime * 1.5) * 0.06 * uPulse;
        return (combined * uDisplacement) + pulse;
      }

      void main() {
        vPosition = position;
        float disp = getDisplacement(position);
        vNoise = disp;

        vec3 newPosition = position + normal * disp;

        float eps = 0.025;
        vec3 tangent = normalize(cross(normal, vec3(0.0, 1.0, 0.0)));
        if (length(tangent) < 0.001) {
          tangent = normalize(cross(normal, vec3(1.0, 0.0, 0.0)));
        }
        vec3 bitangent = normalize(cross(normal, tangent));

        vec3 pTang = position + tangent * eps;
        pTang += normal * getDisplacement(pTang);

        vec3 pBitang = position + bitangent * eps;
        pBitang += normal * getDisplacement(pBitang);

        vec3 calcNormal = normalize(cross(pTang - newPosition, pBitang - newPosition));
        
        vec4 worldPos = modelMatrix * vec4(newPosition, 1.0);
        vWorldPosition = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * calcNormal);
        vViewDir = normalize(cameraPosition - vWorldPosition);
        vHeight = (newPosition.y + 2.1) / 4.2;

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `;

export const orbFragmentShader = /* glsl */ `
      uniform float uTime;
      uniform float uSparklesEnabled;
      uniform float uEnergy;
      uniform vec3 uColorCore;    // Pure bright cyan-white
      uniform vec3 uColorCyan;    // Vivid Electric Cyan (#00E6FF)
      uniform vec3 uColorBlue;    // Electric Sky Blue (#1590FF)
      uniform vec3 uColorIndigo;  // Deep Indigo / Purple (#2D54E6 / #6C52FF)
      uniform vec3 uColorDeep;    // Midnight Navy (#071225)

      varying vec3 vNormal;
      varying vec3 vPosition;
      varying vec3 vWorldPosition;
      varying vec3 vViewDir;
      varying float vNoise;
      varying float vHeight;

      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewDir);

        vec3 keyLight = normalize(vec3(1.6, 2.2, 2.4));
        vec3 rimLight = normalize(vec3(-2.2, -1.8, -1.2));

        float gradFactor = clamp(vHeight + vNoise * 0.22, 0.0, 1.0);
        
        vec3 baseColor;
        if (gradFactor > 0.68) {
          float t = (gradFactor - 0.68) / 0.32;
          baseColor = mix(uColorCyan, uColorCore, smoothstep(0.0, 1.0, t));
        } else if (gradFactor > 0.35) {
          float t = (gradFactor - 0.35) / 0.33;
          baseColor = mix(uColorBlue, uColorCyan, smoothstep(0.0, 1.0, t));
        } else if (gradFactor > 0.15) {
          float t = (gradFactor - 0.15) / 0.20;
          baseColor = mix(uColorIndigo, uColorBlue, smoothstep(0.0, 1.0, t));
        } else {
          float t = gradFactor / 0.15;
          baseColor = mix(uColorDeep, uColorIndigo, smoothstep(0.0, 1.0, t));
        }

        // Subsurface scattering & internal light glow
        float sss1 = pow(clamp(dot(V, -keyLight) * 0.6 + 0.4, 0.0, 1.0), 2.2);
        float sss2 = pow(clamp(dot(V, -rimLight) * 0.6 + 0.4, 0.0, 1.0), 2.0);
        vec3 internalGlow = uColorCyan * (sss1 * 0.5) + uColorIndigo * (sss2 * 0.65);

        // Diffuse
        float diff1 = max(dot(N, keyLight), 0.0);

        // Fresnel Rim Glow (Cyan halo ring around edges)
        float NdotV = max(dot(N, V), 0.0);
        float fresnel = pow(1.0 - NdotV, 2.8);
        vec3 fresnelColor = mix(uColorIndigo, uColorCyan, smoothstep(0.2, 0.8, gradFactor)) * fresnel * 2.4;

        // Specular highlights
        vec3 H1 = normalize(keyLight + V);
        float spec1 = pow(max(dot(N, H1), 0.0), 42.0) * 1.6;
        vec3 H2 = normalize(rimLight + V);
        float spec2 = pow(max(dot(N, H2), 0.0), 48.0) * 1.2;

        vec3 specular = vec3(1.0) * spec1 + uColorCyan * spec2;

        // Micro-sparkles in diamond cyan/white
        float sparkles = 0.0;
        if (uSparklesEnabled > 0.5) {
          vec3 spPos = vPosition * 40.0;
          vec3 id = floor(spPos);
          vec3 f = fract(spPos) - 0.5;
          float dist = length(f);
          
          float rnd = hash3(id);
          float flicker = sin(rnd * 628.3 + uTime * 6.5);
          
          if (rnd > 0.88 && flicker > 0.4 && dist < 0.42) {
            float shape = smoothstep(0.42, 0.05, dist);
            float intensity = smoothstep(0.4, 1.0, flicker) * shape * 3.6;
            sparkles = intensity * pow(max(dot(N, V), 0.2), 0.6);
          }
        }

        vec3 col = baseColor * (0.4 + 0.6 * diff1) + internalGlow + fresnelColor + specular;
        col += vec3(0.85, 0.98, 1.0) * sparkles * 1.8;
        col += fresnelColor * uEnergy * 0.8;
        col = pow(col, vec3(1.04));

        gl_FragColor = vec4(col, 1.0);
      }
    `;
