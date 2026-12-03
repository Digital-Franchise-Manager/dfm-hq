# Starter Precinct — Colour Science & Lighting QA Baseline

**Status:** Preliminary engineering/visual-QA specification  
**Scope:** Starter Precinct materials, architectural finishes, playing surfaces, landscape, signage and rendered captures  
**Implementation:** `src/graphics/color/ciede2000.ts`  
**Cost:** $0 AUD; no paid service, API or runtime dependency

## 1. Purpose and measurement discipline

Colour QA must distinguish three different questions:

1. **Surface-colour difference:** how different are two measured samples under a declared measurement condition?
2. **Perceptual colour appearance:** how do colours relate in a defined viewing/appearance condition?
3. **Lighting colour rendition:** how does a light source alter the appearance of the materials and colours it illuminates?

These questions are related but are not interchangeable. A low CIEDE2000 value under one reference illuminant does not establish that two materials will look alike under the Starter Precinct's night floodlights, street lights, daylight, shade or mixed illumination.

Every comparison record should identify the sample/material, measurement instrument or capture method, illuminant, standard observer, geometry, calibration state, date, and whether the value is a physical sample measurement or a display screenshot. Do not compare values obtained under undisclosed or incompatible conditions.

## 2. CIEDE2000 (ΔE00)

CIEDE2000 is the primary colour-difference calculation for paired CIELAB measurements. It applies corrections for lightness, chroma and hue non-uniformity and includes a chroma–hue interaction term.

The implemented function accepts two CIELAB samples and returns ΔE00. The component function also exposes the intermediate differences, weighting functions and rotation term for engineering inspection. Parametric factors default to (k_L=k_C=k_H=1), the general reference condition.

### 2.1 Blue-region rotation interaction

The implementation includes the CIEDE2000 rotation term:

[
R_T=-sin(2Delta	heta)R_C
]

[
R_C=2sqrt{rac{\bar C'^7}{\bar C'^7+25^7}}
]

[
Delta\theta=30\exp\left[-\left(\frac{\bar h'-275^\circ}{25}\right)^2\right]
]

In the full ΔE00 equation, (R_T) multiplies the normalized chroma and hue differences inside the square-root expression. It adjusts the local chroma–hue interaction in the blue region, centred near a mean hue angle of 275°. The sign and geometric description of the resulting contour tilt depend on the plotting-axis and sign convention; implementation and QA should verify the numerical term rather than rely on a verbal clockwise/counter-clockwise label.

When (R_T) is approximately zero, CIEDE2000 does **not** become CIE94. The remaining CIEDE2000 corrections and weighting functions still apply.

### 2.2 Reference and provenance

The rotation interaction and the CIEDE2000 formula originate in the work by Luo, Cui and Rigg (2001), were published in CIE Publication 142-2001, and are standardised in ISO/CIE 11664-6. The underlying colour-difference research has been evaluated against colour-difference datasets including RIT–DuPont, Witt, Leeds and BFD-P. These datasets are research/training and evaluation provenance; the game must not claim that it has trained or validated a model against them unless a documented, reproducible validation has actually been performed.

## 3. Supporting appearance and lighting methods

### CAM02-UCS

Use CAM02-UCS when evaluating perceptual colour relationships and appearance beyond a simple pairwise CIELAB colour-difference question. The viewing conditions and conversion assumptions must be recorded. It is not a substitute for physical spectral measurement.

### IES TM-30

Use IES TM-30 to evaluate light-source colour rendition. Record the applicable edition, test conditions, fidelity index (Rf), gamut index (Rg), and relevant hue-bin information. Do not infer TM-30 results from a Three.js light colour, RGB value, or rendered screenshot.

### Spectral measurements

Where material appearance under multiple illuminants matters, obtain spectral reflectance data for the material and spectral power distribution data for the light source. This is the evidence needed to assess metamerism and changes in appearance across daylight, shade and artificial lighting. RGB material values alone do not contain this information.

## 4. Application to Starter Precinct assets

Apply the QA approach to:

- Playing-field turf, painted field lines and in-goal surfaces.
- Clubhouse, change-room and storage-shed cladding, roofs, concrete and metal.
- Glass, timber, seating and signage.
- Road asphalt, concrete paths, kerbs and car-park markings.
- Landscape foliage, mulch and soil.
- Floodlight, street-light and bollard-light illumination.

For each asset, retain the intended sRGB/linear rendering values as implementation data, but keep measured CIELAB/spectral values as separate QA evidence. A shader/material colour is not itself a measured Lab sample.

## 5. Validation procedure

1. Define the target material and the reference sample.
2. Record measurement conditions: illuminant, observer, instrument/capture calibration and sample geometry.
3. Convert calibrated sRGB samples to CIELAB with the provided D65/2° helper only when the source data genuinely represents sRGB under that reference condition. Prefer instrument-reported Lab for physical samples.
4. Calculate ΔE00 with (k_L=k_C=k_H=1), unless a documented application-specific condition justifies other factors.
5. Inspect the returned (R_T) and the lightness/chroma/hue components when diagnosing blue-region or chroma–hue differences.
6. Separately assess perceptual appearance using CAM02-UCS where appropriate.
7. Assess the actual lighting system with TM-30 evidence and, for material changes under different lights, spectral reflectance/SPD data.
8. Capture the same asset under controlled daylight, shade and night-floodlight scenes for visual review. Treat screenshots as rendering QA, not as spectrophotometric measurements.
9. Record results and unresolved limitations. Do not invent universal pass/fail ΔE00 thresholds; establish tolerances by material, use case and measured reference.

## 6. Software verification

The CIEDE2000 implementation should be checked against published reference pairs (for example, the Sharma, Wu and Dalal supplemental test data) before it is used to make acceptance decisions. A commonly cited pair is:

- Sample 1: (L^*=50, a^*=2.6772, b^*=-79.7751)
- Sample 2: (L^*=50, a^*=0, b^*=-82.7485)
- Expected ΔE00: approximately **2.0425**

This vector is a regression check, not a colour-tolerance threshold. Further published test pairs, especially hue-wrap, zero-chroma and blue-region cases, should be included in automated tests when a test runner is introduced.

## 7. Known limitations

- CIEDE2000 is a colour-difference formula, not a complete colour-appearance model or lighting simulation.
- The sRGB-to-Lab helper assumes sRGB and D65/2°; it cannot recover the spectrum of a material or display.
- Three.js material parameters (base colour, roughness, metalness, transparency and emissive values) affect rendered appearance but do not establish physical reflectance.
- Rendered screenshots are affected by tone mapping, exposure, display calibration, environment lighting and viewing conditions.
- No TM-30 score, spectral reflectance, SPD, or CAM02-UCS result is generated by this code.
- No paid dependencies or external runtime services are required.

## 8. References

- Luo, M. R., Cui, G. and Rigg, B. (2001), “The development of the CIE 2000 colour-difference formula: CIEDE2000”, *Color Research & Application*, 26(5), 340–350.
- CIE 142:2001, *Improvement to Industrial Colour-Difference Evaluation*.
- ISO/CIE 11664-6, *Colorimetry — Part 6: CIEDE2000 Colour-Difference Formula*.
- Sharma, G., Wu, W. and Dalal, E. N. (2005), “The CIEDE2000 Color-Difference Formula: Implementation Notes, Supplementary Test Data, and Mathematical Observations”, *Color Research & Application*, 30(1), 21–30.
- CIE 159:2004, *A Colour Appearance Model for Colour Management Systems: CIECAM02*.
- IES TM-30, *Method for Evaluating Light Source Color Rendition* (record the edition used in any formal assessment).
