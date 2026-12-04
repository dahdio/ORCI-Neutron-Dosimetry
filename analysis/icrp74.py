"""
ICRP Publication 74 (Table A.42) / ICRU Report 57
Fluence-to-Ambient Dose Equivalent Conversion Coefficients h*(10, E) for Neutrons.

Units:
  - Energy E : MeV
  - h*(10,E) : pSv * cm^2
"""

from __future__ import annotations
import numpy as np

# Official ICRP 74 Table A.42 grid (1e-9 MeV to 20 MeV)
ICRP74_ENERGY_MEV = np.array([
    1.00e-09, 1.00e-08, 2.53e-08, 1.00e-07, 2.00e-07, 5.00e-07,
    1.00e-06, 2.00e-06, 5.00e-06, 1.00e-05, 2.00e-05, 5.00e-05,
    1.00e-04, 2.00e-04, 5.00e-04, 1.00e-03, 2.00e-03, 5.00e-03,
    1.00e-02, 2.00e-02, 3.00e-02, 5.00e-02, 7.00e-02, 1.00e-01,
    1.50e-01, 2.00e-01, 3.00e-01, 5.00e-01, 7.00e-01, 9.00e-01,
    1.00e+00, 1.20e+00, 2.00e+00, 3.00e+00, 4.00e+00, 5.00e+00,
    6.00e+00, 7.00e+00, 8.00e+00, 9.00e+00, 1.00e+01, 1.20e+01,
    1.40e+01, 1.50e+01, 1.60e+01, 1.80e+01, 2.00e+01,
], dtype=float)

ICRP74_HSTAR10_PSV_CM2 = np.array([
     6.60,   9.00,  10.60,  12.90,  13.50,  13.60,
    13.30,  12.90,  12.00,  11.30,  10.60,   9.90,
     9.40,   8.90,   8.30,   7.90,   7.70,   8.00,
    10.50,  16.60,  23.70,  41.10,  60.00,  88.00,
   132.00, 170.00, 233.00, 322.00, 375.00, 400.00,
   416.00, 425.00, 420.00, 412.00, 408.00, 405.00,
   400.00, 405.00, 409.00, 420.00, 440.00, 480.00,
   520.00, 540.00, 555.00, 570.00, 600.00,
], dtype=float)


def h_star_10(energy_mev: np.ndarray | float) -> np.ndarray | float:
    """Log-log interpolation of ICRP 74 h*(10, E) [pSv * cm^2]."""
    e = np.asarray(energy_mev, dtype=float)
    e_clipped = np.clip(e, ICRP74_ENERGY_MEV[0], ICRP74_ENERGY_MEV[-1])
    log_h = np.interp(
        np.log10(e_clipped),
        np.log10(ICRP74_ENERGY_MEV),
        np.log10(ICRP74_HSTAR10_PSV_CM2),
    )
    res = 10.0 ** log_h
    return float(res) if np.ndim(energy_mev) == 0 else res


def fold_spectrum_to_hstar10_msv(
    bin_mid_mev: np.ndarray,
    fluence_n_per_cm2: np.ndarray,
) -> float:
    """Fold discrete neutron fluence spectrum [n/cm^2] into H*(10) [mSv]."""
    h_psv_cm2 = h_star_10(bin_mid_mev)
    h_psv = float(np.sum(fluence_n_per_cm2 * h_psv_cm2))
    return h_psv * 1e-9  # pSv -> mSv
