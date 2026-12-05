import katex from "katex";
import "katex/dist/katex.min.css";
import GalleryImage from "../components/gallery_image";

// Rendered to HTML at build time, so the page ships no math JavaScript.
function TeX({ children, block = false }: { children: string; block?: boolean }) {
  const html = katex.renderToString(children, {
    displayMode: block,
    throwOnError: true,
    output: "html",
  });
  if (block) {
    return <div style={{ overflowX: "auto", overflowY: "hidden" }} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

const FLUX = String.raw`\Phi = \frac{dQ}{dt}`;
const IRRADIANCE = String.raw`E(p) = \frac{d\Phi(p)}{dA}`;
const INTENSITY = String.raw`I = \frac{d\Phi}{d\omega}`;
const RADIANCE = String.raw`L(p, \omega) = \frac{dE_\omega(p)}{d\omega} = \frac{d^2\Phi}{d\omega \, dA^{\perp}}`;

const ENERGY_BALANCE = String.raw`\Phi_o - \Phi_i = \Phi_e - \Phi_a`;

const LTE = String.raw`
L_o(p, \omega_o) = L_e(p, \omega_o) + \int_{\mathcal{S}^2} f(p, \omega_o, \omega_i)\, L_i(p, \omega_i)\, \lvert \cos\theta_i \rvert \, d\omega_i
`;

const INCIDENT = String.raw`L_i(p, \omega_i) = L_o\big(t(p, \omega_i), -\omega_i\big)`;

const SURFACE_FORM = String.raw`
L(p' \to p) = L_e(p' \to p)
+ \int_{A} f(p'' \to p' \to p)\, L(p'' \to p')\, G(p'' \leftrightarrow p')\, dA(p'')
`;

const GEOMETRY_TERM = String.raw`
G(p'' \leftrightarrow p') = V(p'' \leftrightarrow p')\, \frac{\lvert \cos\theta'' \rvert \, \lvert \cos\theta' \rvert}{\lVert p'' - p' \rVert^2}
`;

const PATH = String.raw`\bar{p}_n = p_0 \to p_1 \to p_2 \to \cdots \to p_n`;

const EXPANSION = String.raw`
\begin{aligned}
L(p_1 \to p_0) = {} & L_e(p_1 \to p_0) \\
& + \int_A L_e(p_2 \to p_1)\, f(p_2 \to p_1 \to p_0)\, G(p_2 \leftrightarrow p_1)\, dA(p_2) \\
& + \int_A \int_A L_e(p_3 \to p_2)\, f(p_3 \to p_2 \to p_1)\, G(p_3 \leftrightarrow p_2) \\
& \qquad \times f(p_2 \to p_1 \to p_0)\, G(p_2 \leftrightarrow p_1)\, dA(p_3)\, dA(p_2) + \cdots
\end{aligned}
`;

const PATH_SUM = String.raw`L(p_1 \to p_0) = \sum_{n=1}^{\infty} P(\bar{p}_n)`;

export default function LightTransport() {
  return (
    <div>
      <h1>Light Transport</h1>

      <GalleryImage
        src="/images/light-transport/glass-dispersion.webp"
        alt="Blue glasswork showing dispersion"
        caption="Shimmer render of frame675.pbrt. The effects of dispersion are visible in the top-right portion of the image. The intricate glasswork requires a high maximum depth for paths traced in the scene."
      />

      <p>
        I think spectral rendering and Rust are cool and spent a year obsessively coding a rendering engine about it. I hope you also think it&apos;s cool! This page is meant to help interested readers build an intuition for ray tracing and spectral rendering.
      </p>

      <p>
        Renders are from{" "}
        <a href="https://github.com/jalberse/shimmer">Shimmer</a>, the aforementioned engine.
      </p>

      <h2 id="pbr"><a href="#pbr"></a> Physically Based Rendering</h2>
      <p>
        The goal of physically based rendering (PBR) is to transform scene descriptions into synthesized images that
        are perceptually and measurably equivalent to images captured by a physical camera. A key approach is to frame
        the problem as one of electromagnetic radiation. While light can be understood as a wave, at the scale of
        rendered scenes it is well described by geometric optics: energy travelling along rays.
      </p>
      <p>
        This leads to the ray tracing algorithm. The algorithm follows the paths of sampled rays of light through a
        scene as they interact with surfaces and participating media. The energy arriving at a camera&apos;s film is
        estimated over many sampled rays, and that film is converted to an image in a similar manner to a real camera.
      </p>

      <h2 id="radiometry"><a href="#radiometry"></a> Radiometry</h2>
      <p>
        To model the transport of light energy, it is necessary to establish the radiometric quantities that describe
        it. A photon at wavelength <TeX>{String.raw`\lambda`}</TeX> carries energy{" "}
        <TeX>{String.raw`Q = hc/\lambda`}</TeX>, where <TeX>{String.raw`h`}</TeX> is Planck&apos;s constant and{" "}
        <TeX>{String.raw`c`}</TeX> is the speed of light.
      </p>
      <p>
        Most rendering models assume that lighting is in equilibrium and does not change over time. Under this steady
        state assumption, we measure light at an instant. This is <strong>radiant flux</strong>, or power, in watts:
      </p>
      <TeX block>{FLUX}</TeX>
      <p>
        <strong>Irradiance</strong> is the area density of flux arriving at a surface (or, for flux leaving a surface,
        radiant exitance), in <TeX>{String.raw`\mathrm{W/m^2}`}</TeX>. <strong>Intensity</strong> is the angular
        density of flux about a solid angle, in <TeX>{String.raw`\mathrm{W/sr}`}</TeX>:
      </p>
      <TeX block>{IRRADIANCE}</TeX>
      <TeX block>{INTENSITY}</TeX>
      <p>
        <strong>Radiance</strong> additionally considers the directional distribution of light. It is the flux density
        per unit area, per unit solid angle, where <TeX>{String.raw`dA^{\perp}`}</TeX> is the projected area
        perpendicular to <TeX>{String.raw`\omega`}</TeX>:
      </p>
      <TeX block>{RADIANCE}</TeX>
      <p>
        Radiance is the key quantity. Intensity, irradiance, flux and energy can all be found by integrating it, and
        it is constant along rays through empty space, which makes it well suited to ray tracing.
      </p>

      <h2 id="lte"><a href="#lte"></a> The Light Transport Equation</h2>
      <p>
        The light transport equation (LTE) describes the equilibrium distribution of radiance in a scene. It gives the
        exitant radiance at a point on a surface in terms of the surface&apos;s emission, its scattering properties,
        and the distribution of incident illumination. It was introduced independently in 1986 by Kajiya at Caltech
        and by Immel, Cohen and Greenberg at Cornell.
      </p>
      <p>
        The basis for the LTE is conservation of energy. The difference between the flux leaving an object and the
        flux entering it equals the difference between the flux it emits and the flux it absorbs:
      </p>
      <TeX block>{ENERGY_BALANCE}</TeX>
      <p>
        That is, light entering a surface is either scattered or absorbed, and light exiting a surface either
        originates from incoming illumination or from emission. This gives the LTE: exitant radiance{" "}
        <TeX>{String.raw`L_o`}</TeX> is the sum of emitted radiance <TeX>{String.raw`L_e`}</TeX> and scattered
        radiance.
      </p>
      <TeX block>{LTE}</TeX>
      <p>
        Here <TeX>{String.raw`f`}</TeX> is the bidirectional scattering distribution function (BSDF), which describes
        how light arriving from direction <TeX>{String.raw`\omega_i`}</TeX> is scattered toward{" "}
        <TeX>{String.raw`\omega_o`}</TeX> at <TeX>{String.raw`p`}</TeX>. The material of the surface dictates the
        BSDF. The <TeX>{String.raw`\lvert\cos\theta_i\rvert`}</TeX> term accounts for the angle between{" "}
        <TeX>{String.raw`\omega_i`}</TeX> and the surface normal.
      </p>
      <p>
        In a scene with no participating media, the incident radiance at <TeX>{String.raw`p`}</TeX> is the exitant
        radiance from the first surface hit along <TeX>{String.raw`\omega_i`}</TeX>, where{" "}
        <TeX>{String.raw`t(p, \omega_i)`}</TeX> is the ray-casting function:
      </p>
      <TeX block>{INCIDENT}</TeX>
      <p>
        So the unknown radiance appears on both sides of the equation. The LTE only has an analytic solution in very
        limited scenarios, and a numerical solution is necessary in the vast majority of cases. To develop one, it is
        useful to express the LTE in terms of paths of vertices.
      </p>

      <GalleryImage
        src="/images/light-transport/pbr-book.webp"
        alt="A floating copy of the Physically Based Rendering book"
        caption="Shimmer render of book.pbrt. This scene includes image textures and a layered BSDF, CoatedDiffuse: a thin dielectric coating on a diffuse material."
      />

      <h2 id="surface-form"><a href="#surface-form"></a> Surface Form of the LTE</h2>
      <p>
        Foregoing a full derivation, the LTE can be rewritten as an integral over the surfaces of the scene rather than
        over directions. For points <TeX>{String.raw`p`}</TeX>, <TeX>{String.raw`p'`}</TeX> and{" "}
        <TeX>{String.raw`p''`}</TeX> on surfaces in the scene, with{" "}
        <TeX>{String.raw`L(p' \to p) = L(p', \omega)`}</TeX> for <TeX>{String.raw`\omega`}</TeX> pointing from{" "}
        <TeX>{String.raw`p'`}</TeX> toward <TeX>{String.raw`p`}</TeX>:
      </p>
      <TeX block>{SURFACE_FORM}</TeX>
      <p>
        The parallels to <TeX>{String.raw`L_o`}</TeX>, <TeX>{String.raw`L_e`}</TeX> and{" "}
        <TeX>{String.raw`L_i`}</TeX> in the first form are clear upon examination. The BSDF is rewritten in its
        three-point form, <TeX>{String.raw`f(p'' \to p' \to p) = f(p', \omega_o, \omega_i)`}</TeX>, and{" "}
        <TeX>{String.raw`G`}</TeX> is a geometric coupling term:
      </p>
      <TeX block>{GEOMETRY_TERM}</TeX>
      <p>
        where <TeX>{String.raw`V(p'' \leftrightarrow p')`}</TeX> is 1 when the two points are mutually unoccluded and
        0 otherwise.
      </p>

      <GalleryImage
        src="/images/shimmer_crown.webp"
        alt="An ornate jeweled crown"
        caption="Shimmer render of crown.pbrt. This scene shows off a variety of materials."
      />

      <h2 id="paths"><a href="#paths"></a> The Ray Tracing Algorithm: Integrating over Paths</h2>
      <p>
        Consider that the surface form of the LTE is recursive: the <TeX>{String.raw`L(p'' \to p')`}</TeX> term can
        itself be defined by the surface form. We can define a path traced through a scene with vertices
      </p>
      <TeX block>{PATH}</TeX>
      <p>
        Then to find the exitant radiance from <TeX>{String.raw`p_1`}</TeX> to <TeX>{String.raw`p_0`}</TeX>, we
        repeatedly substitute the right-hand side into itself:
      </p>
      <TeX block>{EXPANSION}</TeX>
      <p>More compactly,</p>
      <TeX block>{PATH_SUM}</TeX>
      <p>
        where <TeX>{String.raw`P(\bar{p}_n)`}</TeX> is the radiance scattered over all paths with{" "}
        <TeX>{String.raw`n + 1`}</TeX> vertices.
      </p>
      <p>
        Fundamentally, the ray tracing algorithm is a Monte Carlo method for solving this integral. If{" "}
        <TeX>{String.raw`p_0`}</TeX> is on the film plane, a path can be sampled in the scene to find the radiance
        that path contributes at <TeX>{String.raw`p_0`}</TeX>. Across many such sampled paths for many points on the
        film, weighted by their sampling density, the film&apos;s response can be estimated and then transformed into
        an image.
      </p>
      <p>
        Much work in ray tracing then stems from how to efficiently and accurately converge on that image. Paths may be
        sampled more intelligently, lights may be sampled directly (an infinitesimally small light would never be hit
        by a random walk), and so on. But this provides the basis for the ray tracing algorithm.
      </p>

      <GalleryImage
        src="/images/kroken-10k-spp.webp"
        alt="A sunlit living room with a lounge chair and shelves"
        caption="Shimmer render of kroken/camera-1.pbrt. This is a large, complex scene with geometry and textures that combine to 2.93GB in size."
      />

      <h2 id="spectral"><a href="#spectral"></a> Spectral Rendering</h2>
      <p>
        Many renderers represent light strictly in terms of RGB values. A spectral renderer instead transports a set
        of sampled wavelengths along each ray, along with the spectral values at those wavelengths, converting from RGB
        for scene input and back to RGB for the final image. This allows modelling behaviors of light that depend on
        wavelength, such as dispersion, iridescence, diffraction, metamerism and fluorescence.
      </p>
      <p>
        It also avoids a problematic property of RGB light transport: the multiplication of two RGB values depends on
        the choice of color space. Pure green in sRGB, <TeX>{String.raw`(0, 1, 0)`}</TeX>, is{" "}
        <TeX>{String.raw`(0.38, 0.82, 0.12)`}</TeX> in ACES2065-1. Squaring the sRGB value leaves it unchanged, but
        squaring the ACES value gives <TeX>{String.raw`(0.14, 0.67, 0.01)`}</TeX>, a different color which lies
        outside the gamut of physically realizable colors entirely. The equivalent operations in the spectral domain
        are physical, and do not depend on a choice of basis colors or whitepoint.
      </p>

      <GalleryImage
        src="/images/light-transport/ganesha.webp"
        alt="A carved Ganesha statue"
        caption="Shimmer render of ganesha.pbrt. This scene shows off image textures and coated diffuse materials, and contains over 4.3 million triangles."
      />

      <GalleryImage
        src="/images/light-transport/transparent-machine.webp"
        alt="Intricate blue glass machinery"
        caption="Shimmer render of transparent_machine.pbrt."
      />

      <h2 id="references"><a href="#references"></a> References</h2>
      <ul>
        <li>
          Matt Pharr, Wenzel Jakob and Greg Humphreys. <a href="https://pbr-book.org/">
          <em>Physically Based Rendering: From Theory to Implementation</em></a>, 4th ed. (2023).
        </li>
        <li>James T. Kajiya. &quot;The Rendering Equation.&quot; SIGGRAPH 1986.</li>
        <li>
          David S. Immel, Michael F. Cohen and Donald P. Greenberg. &quot;A Radiosity Method for Non-Diffuse
          Environments.&quot; SIGGRAPH 1986.
        </li>
        <li>
          Shimmer source: <a href="https://github.com/jalberse/shimmer">github.com/jalberse/shimmer</a>. Scenes:{" "}
          <a href="https://github.com/jalberse/shimmer-scenes">github.com/jalberse/shimmer-scenes</a>.
        </li>
      </ul>
    </div>
  );
}
