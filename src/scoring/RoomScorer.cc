#include "scoring/RoomScorer.hh"

#include <algorithm>
#include <cmath>
#include <ctime>
#include <fstream>
#include <iomanip>
#include <sstream>

namespace orci {

std::mutex RoomScorer::sMergeMutex;

const std::vector<ScoringPositionDef>& RoomScorer::Positions() {
    // Physically sized non-overlapping air spheres:
    //   P01-P03 (near head & patient plane): R = 12.0 cm (clears phantom top z=0 by 3 cm)
    //   P04-P11 (room walls, floor/ceiling, maze & door): R = 25.0 cm (6.25x larger area,
    //            clears every concrete wall & shielded door face by >= 11 cm)
    static const std::vector<ScoringPositionDef> kPos = {
        {"P01", "Near LINAC head",         0.0,    0.0,   80.0, 12.0, "Neutron source leakage"},
        {"P02", "Isocentre (above ph.)",   0.0,    0.0,   20.0, 12.0, "Treatment centre neutron field"},
        {"P03", "Patient plane (50cm)",    0.0,  -50.0,   20.0, 12.0, "Out-of-field couch exposure"},
        {"P04", "Near primary wall",     280.0,    0.0,    0.0, 25.0, "Primary wall-scattered field"},
        {"P05", "Near secondary wall",     0.0, -260.0,    0.0, 25.0, "Secondary wall spatial field"},
        {"P06", "Near floor",            120.0,    0.0, -100.0, 25.0, "Lower-region room scatter"},
        {"P07", "Near ceiling",          120.0,    0.0,  140.0, 25.0, "Upper-region room scatter"},
        {"P08", "Inner maze opening",   -405.0,  210.0,    0.0, 25.0, "NCRP-151 Location A (maze entry)"},
        {"P09", "Midway along maze",    -560.0,    0.0,    0.0, 25.0, "Maze thermalization & attenuation"},
        {"P10", "Inside maze door",     -560.0, -270.0,    0.0, 25.0, "Wu-McGinley outer maze entrance"},
        {"P11", "Outside shielded door",-560.0, -355.0,    0.0, 25.0, "TAEC/ICRP occupational boundary"}
    };
    return kPos;
}

// Official ICRP Publication 74 (Table A.42) / ICRU Report 57 h*(10, E) [pSv * cm^2]
G4double RoomScorer::ICRP74_hStar10_pSvCm2(G4double energyMeV) {
    static constexpr int kN = 47;
    static constexpr double kE[kN] = {
        1.00e-09, 1.00e-08, 2.53e-08, 1.00e-07, 2.00e-07, 5.00e-07,
        1.00e-06, 2.00e-06, 5.00e-06, 1.00e-05, 2.00e-05, 5.00e-05,
        1.00e-04, 2.00e-04, 5.00e-04, 1.00e-03, 2.00e-03, 5.00e-03,
        1.00e-02, 2.00e-02, 3.00e-02, 5.00e-02, 7.00e-02, 1.00e-01,
        1.50e-01, 2.00e-01, 3.00e-01, 5.00e-01, 7.00e-01, 9.00e-01,
        1.00e+00, 1.20e+00, 2.00e+00, 3.00e+00, 4.00e+00, 5.00e+00,
        6.00e+00, 7.00e+00, 8.00e+00, 9.00e+00, 1.00e+01, 1.20e+01,
        1.40e+01, 1.50e+01, 1.60e+01, 1.80e+01, 2.00e+01
    };
    static constexpr double kH[kN] = {
         6.60,   9.00,  10.60,  12.90,  13.50,  13.60,
        13.30,  12.90,  12.00,  11.30,  10.60,   9.90,
         9.40,   8.90,   8.30,   7.90,   7.70,   8.00,
        10.50,  16.60,  23.70,  41.10,  60.00,  88.00,
       132.00, 170.00, 233.00, 322.00, 375.00, 400.00,
       416.00, 425.00, 420.00, 412.00, 408.00, 405.00,
       400.00, 405.00, 409.00, 420.00, 440.00, 480.00,
       520.00, 540.00, 555.00, 570.00, 600.00
    };

    if (energyMeV <= kE[0]) return kH[0];
    if (energyMeV >= kE[kN - 1]) return kH[kN - 1];

    int lo = 0, hi = kN - 1;
    while (hi - lo > 1) {
        int mid = (lo + hi) / 2;
        if (kE[mid] <= energyMeV) lo = mid;
        else hi = mid;
    }
    const double t = (std::log10(energyMeV) - std::log10(kE[lo]))
                   / (std::log10(kE[hi]) - std::log10(kE[lo]));
    return std::pow(10.0, std::log10(kH[lo]) + t * (std::log10(kH[hi]) - std::log10(kH[lo])));
}

// ICRU Report 95 (2020) / ICRP-ICRU Joint Report Ambient Dose h*_Phi(E) [pSv * cm^2]
// (Maximum effective dose per unit fluence over AP/PA/LLAT/RLAT/ROT/ISO from ICRP 116)
G4double RoomScorer::ICRU95_hStar_pSvCm2(G4double energyMeV) {
    static constexpr int kN = 36;
    static constexpr double kE[kN] = {
        1.00e-09, 1.00e-08, 2.53e-08, 1.00e-07, 2.00e-07, 5.00e-07,
        1.00e-06, 2.00e-06, 5.00e-06, 1.00e-05, 2.00e-05, 5.00e-05,
        1.00e-04, 2.00e-04, 5.00e-04, 1.00e-03, 2.00e-03, 5.00e-03,
        1.00e-02, 2.00e-02, 5.00e-02, 1.00e-01, 2.00e-01, 5.00e-01,
        1.00e+00, 1.50e+00, 2.00e+00, 3.00e+00, 5.00e+00, 7.00e+00,
        1.00e+01, 1.20e+01, 1.40e+01, 1.50e+01, 1.80e+01, 2.00e+01
    };
    static constexpr double kH[kN] = {
         3.16,   4.12,   5.18,   6.97,   7.88,   8.82,
         9.47,  10.00,  10.40,  10.70,  10.90,  11.10,
        11.20,  11.30,  11.50,  11.70,  12.10,  13.20,
        15.20,  19.80,  34.60,  59.20, 108.00, 226.00,
       340.00, 405.00, 434.00, 456.00, 467.00, 464.00,
       466.00, 472.00, 477.00, 479.00, 480.00, 478.00
    };

    if (energyMeV <= kE[0]) return kH[0];
    if (energyMeV >= kE[kN - 1]) return kH[kN - 1];

    int lo = 0, hi = kN - 1;
    while (hi - lo > 1) {
        int mid = (lo + hi) / 2;
        if (kE[mid] <= energyMeV) lo = mid;
        else hi = mid;
    }
    const double t = (std::log10(energyMeV) - std::log10(kE[lo]))
                   / (std::log10(kE[hi]) - std::log10(kE[lo]));
    return std::pow(10.0, std::log10(kH[lo]) + t * (std::log10(kH[hi]) - std::log10(kH[lo])));
}

int RoomScorer::EnergyBin(G4double energyMeV) {
    if (energyMeV <= kEMinMeV) return 0;
    if (energyMeV >= kEMaxMeV) return kNBins - 1;
    const double frac = (std::log10(energyMeV) - std::log10(kEMinMeV))
                      / (std::log10(kEMaxMeV) - std::log10(kEMinMeV));
    int idx = static_cast<int>(frac * kNBins);
    return std::clamp(idx, 0, kNBins - 1);
}

G4double RoomScorer::BinEdgeMeV(int edgeIdx) {
    const double frac = static_cast<double>(edgeIdx) / static_cast<double>(kNBins);
    return std::pow(10.0, std::log10(kEMinMeV) + frac * (std::log10(kEMaxMeV) - std::log10(kEMinMeV)));
}

RoomScorer::RoomScorer()
    : fGridTotal(kGridNx * kGridNy, 0.0),
      fGridFast(kGridNx * kGridNy, 0.0),
      fGridThermal(kGridNx * kGridNy, 0.0),
      fGridHStar10(kGridNx * kGridNy, 0.0),
      fVol3DPhiTotal(kGridNx * kGridNy * kVolNz, 0.0),
      fVol3DPhiFast(kGridNx * kGridNy * kVolNz, 0.0),
      fVol3DPhiThermal(kGridNx * kGridNy * kVolNz, 0.0),
      fVol3DHStar10(kGridNx * kGridNy * kVolNz, 0.0),
      fVol3DSumW2(kGridNx * kGridNy * kVolNz, 0.0),
      fVol3DHits(kGridNx * kGridNy * kVolNz, 0) {}

void RoomScorer::Reset() {
    for (auto& p : fPos) {
        p = PositionAccumulator{};
    }
    for (auto& o : fOrgans) {
        o = OrganAccumulator{};
    }
    std::fill(fGridTotal.begin(), fGridTotal.end(), 0.0);
    std::fill(fGridFast.begin(), fGridFast.end(), 0.0);
    std::fill(fGridThermal.begin(), fGridThermal.end(), 0.0);
    std::fill(fGridHStar10.begin(), fGridHStar10.end(), 0.0);
    std::fill(fVol3DPhiTotal.begin(), fVol3DPhiTotal.end(), 0.0);
    std::fill(fVol3DPhiFast.begin(), fVol3DPhiFast.end(), 0.0);
    std::fill(fVol3DPhiThermal.begin(), fVol3DPhiThermal.end(), 0.0);
    std::fill(fVol3DHStar10.begin(), fVol3DHStar10.end(), 0.0);
    std::fill(fVol3DSumW2.begin(), fVol3DSumW2.end(), 0.0);
    std::fill(fVol3DHits.begin(), fVol3DHits.end(), 0);
    fTrajPoints.clear();
}

void RoomScorer::ScoreSphereStep(int posIdx,
                                 G4int eventId,
                                 G4double stepLenCm,
                                 G4double sphereVolCm3,
                                 G4double ekinMeV,
                                 G4double weight,
                                 G4bool isNeutron,
                                 G4bool hasScattered) {
    if (posIdx < 0 || posIdx >= kNumPositions || stepLenCm <= 0.0 || sphereVolCm3 <= 0.0) return;
    auto& acc = fPos[posIdx];
    const G4double dPhi = (stepLenCm * weight) / sphereVolCm3;

    if (!isNeutron) {
        acc.gammaFluence += dPhi;
        return;
    }

    // Flush previous event before accumulating into new event (exact per-history variance)
    if (acc.lastEventId != eventId) {
        acc.FlushCurrentEvent();
        acc.lastEventId = eventId;
    }
    acc.curEventPhi += dPhi;

    const G4double h74 = ICRP74_hStar10_pSvCm2(ekinMeV);
    const G4double h95 = ICRU95_hStar_pSvCm2(ekinMeV);
    const G4double dH74 = dPhi * h74;
    const G4double dH95 = dPhi * h95;

    acc.totalFluence += dPhi;
    acc.fluenceEnergySum += dPhi * ekinMeV;
    acc.hStar10_pSv += dH74;
    acc.hStarICRU95_pSv += dH95;
    acc.stepCount += 1;

    // ORTHOGONAL CLASSIFICATION A: Transport history (mutually exclusive, sums to 100%)
    if (!hasScattered) {
        acc.uncollidedFluence += dPhi;
        acc.hStar10Uncollided_pSv += dH74;
    } else {
        acc.roomScatteredFluence += dPhi;
        acc.hStar10RoomScattered_pSv += dH74;
    }

    // ORTHOGONAL CLASSIFICATION B: Kinetic energy group (mutually exclusive, sums to 100%)
    // Thermal: E < 0.5 eV | Epithermal: 0.5 eV <= E < 0.1 MeV | Fast: E >= 0.1 MeV
    if (ekinMeV < 5.0e-7) {
        acc.thermalFluence += dPhi;
        acc.hStar10Thermal_pSv += dH74;
        if (hasScattered) acc.roomScatThermalFluence += dPhi;
    } else if (ekinMeV < 0.1) {
        acc.epithermalFluence += dPhi;
        acc.hStar10Epithermal_pSv += dH74;
        if (hasScattered) acc.roomScatEpithermalFluence += dPhi;
    } else {
        acc.fastFluence += dPhi;
        acc.hStar10Fast_pSv += dH74;
        if (hasScattered) acc.roomScatFastFluence += dPhi;
    }

    acc.spectrum[EnergyBin(ekinMeV)] += dPhi;
}

void RoomScorer::ScoreGridStep(G4double xCm,
                               G4double yCm,
                               G4double zCm,
                               G4double stepLenCm,
                               G4double ekinMeV,
                               G4double weight) {
    if (xCm < kGridXMin || xCm >= kGridXMax || yCm < kGridYMin || yCm >= kGridYMax) return;

    const G4double dx = (kGridXMax - kGridXMin) / kGridNx;
    const G4double dy = (kGridYMax - kGridYMin) / kGridNy;
    const int ix = std::clamp(static_cast<int>((xCm - kGridXMin) / dx), 0, kGridNx - 1);
    const int iy = std::clamp(static_cast<int>((yCm - kGridYMin) / dy), 0, kGridNy - 1);
    const G4double hCoef = ICRP74_hStar10_pSvCm2(ekinMeV);

    // 1. 2D horizontal isocentre-plane slice (z in [-25, +25] cm)
    if (std::abs(zCm) <= kGridZHalf) {
        const G4double cellVol2D = dx * dy * (2.0 * kGridZHalf);
        const int idx2D = iy * kGridNx + ix;
        const G4double dPhi = (stepLenCm * weight) / cellVol2D;
        fGridTotal[idx2D] += dPhi;
        if (ekinMeV >= 0.1) fGridFast[idx2D] += dPhi;
        if (ekinMeV < 5.0e-7) fGridThermal[idx2D] += dPhi;
        fGridHStar10[idx2D] += dPhi * hCoef;
    }

    // 2. Full 3D volumetric voxel grid (z in [-140, +210] cm, 25 cm cubic voxels)
    if (zCm >= kVolZMin && zCm < kVolZMax) {
        const G4double dz = (kVolZMax - kVolZMin) / kVolNz;
        const int iz = std::clamp(static_cast<int>((zCm - kVolZMin) / dz), 0, kVolNz - 1);
        const G4double cellVol3D = dx * dy * dz;
        const int idx3D = (iz * kGridNy + iy) * kGridNx + ix;
        const G4double dPhi3D = (stepLenCm * weight) / cellVol3D;
        fVol3DPhiTotal[idx3D] += dPhi3D;
        if (ekinMeV >= 0.1) fVol3DPhiFast[idx3D] += dPhi3D;
        if (ekinMeV < 5.0e-7) fVol3DPhiThermal[idx3D] += dPhi3D;
        fVol3DHStar10[idx3D] += dPhi3D * hCoef;
        fVol3DSumW2[idx3D] += dPhi3D * dPhi3D;
        fVol3DHits[idx3D] += 1;
    }
}

void RoomScorer::ScoreOrganEdep(int organIdx, G4double edepJoules, G4double weight) {
    if (organIdx < 0 || organIdx >= 6 || edepJoules <= 0.0) return;
    const G4double dE = edepJoules * weight;
    fOrgans[organIdx].edepJoules += dE;
    fOrgans[organIdx].sumE2 += dE * dE;
    fOrgans[organIdx].hits += 1;
}

void RoomScorer::RecordTrajectoryPoint(G4int trackId,
                                       G4int pdg,
                                       G4double xCm,
                                       G4double yCm,
                                       G4double zCm,
                                       G4double ekinMeV,
                                       G4double timeNs,
                                       G4bool scattered,
                                       G4int interaction) {
    if (fTrajPoints.size() >= 18000) return;
    fTrajPoints.push_back({trackId, pdg, xCm, yCm, zCm, ekinMeV, timeNs, scattered ? 1 : 0, interaction});
}

void RoomScorer::FinalizeThread() {
    for (auto& p : fPos) {
        p.FlushCurrentEvent();
    }
}

void RoomScorer::MergeFrom(RoomScorer& other) {
    other.FinalizeThread();
    std::lock_guard<std::mutex> lock(sMergeMutex);
    for (int i = 0; i < kNumPositions; ++i) {
        fPos[i].totalFluence             += other.fPos[i].totalFluence;
        fPos[i].fluenceEnergySum         += other.fPos[i].fluenceEnergySum;
        fPos[i].gammaFluence             += other.fPos[i].gammaFluence;
        fPos[i].uncollidedFluence        += other.fPos[i].uncollidedFluence;
        fPos[i].roomScatteredFluence     += other.fPos[i].roomScatteredFluence;
        fPos[i].thermalFluence           += other.fPos[i].thermalFluence;
        fPos[i].epithermalFluence        += other.fPos[i].epithermalFluence;
        fPos[i].fastFluence              += other.fPos[i].fastFluence;
        fPos[i].roomScatThermalFluence   += other.fPos[i].roomScatThermalFluence;
        fPos[i].roomScatEpithermalFluence+= other.fPos[i].roomScatEpithermalFluence;
        fPos[i].roomScatFastFluence      += other.fPos[i].roomScatFastFluence;
        fPos[i].hStar10_pSv              += other.fPos[i].hStar10_pSv;
        fPos[i].hStar10Uncollided_pSv    += other.fPos[i].hStar10Uncollided_pSv;
        fPos[i].hStar10RoomScattered_pSv += other.fPos[i].hStar10RoomScattered_pSv;
        fPos[i].hStar10Thermal_pSv       += other.fPos[i].hStar10Thermal_pSv;
        fPos[i].hStar10Epithermal_pSv    += other.fPos[i].hStar10Epithermal_pSv;
        fPos[i].hStar10Fast_pSv          += other.fPos[i].hStar10Fast_pSv;
        fPos[i].hStarICRU95_pSv          += other.fPos[i].hStarICRU95_pSv;
        fPos[i].sumEventPhi2             += other.fPos[i].sumEventPhi2;
        fPos[i].scoringEvents            += other.fPos[i].scoringEvents;
        fPos[i].stepCount                += other.fPos[i].stepCount;
        for (int b = 0; b < kNBins; ++b) {
            fPos[i].spectrum[b] += other.fPos[i].spectrum[b];
        }
    }
    for (std::size_t k = 0; k < fGridTotal.size(); ++k) {
        fGridTotal[k]   += other.fGridTotal[k];
        fGridFast[k]    += other.fGridFast[k];
        fGridThermal[k] += other.fGridThermal[k];
        fGridHStar10[k] += other.fGridHStar10[k];
    }
    for (std::size_t k = 0; k < fVol3DHStar10.size(); ++k) {
        fVol3DPhiTotal[k]   += other.fVol3DPhiTotal[k];
        fVol3DPhiFast[k]    += other.fVol3DPhiFast[k];
        fVol3DPhiThermal[k] += other.fVol3DPhiThermal[k];
        fVol3DHStar10[k]    += other.fVol3DHStar10[k];
        fVol3DSumW2[k]      += other.fVol3DSumW2[k];
        fVol3DHits[k]       += other.fVol3DHits[k];
    }
    for (int o = 0; o < 6; ++o) {
        fOrgans[o].edepJoules += other.fOrgans[o].edepJoules;
        fOrgans[o].sumE2      += other.fOrgans[o].sumE2;
        fOrgans[o].hits       += other.fOrgans[o].hits;
    }
    if (fTrajPoints.size() < 20000) {
        const std::size_t take = std::min<std::size_t>(other.fTrajPoints.size(), 20000 - fTrajPoints.size());
        fTrajPoints.insert(fTrajPoints.end(), other.fTrajPoints.begin(), other.fTrajPoints.begin() + take);
    }
}

void RoomScorer::WriteOutputs(const G4String& prefix, const StageBRunMetadata& meta) const {
    const auto& defs = Positions();
    const G4double invGy = (meta.stageAIsoDoseGyPerE > 0.0) ? (1.0 / meta.stageAIsoDoseGyPerE) : 0.0;
    const G4double srcUnc = meta.stageASourceRelUnc;

    // Timestamp (UTC ISO-8601)
    std::time_t now = std::time(nullptr);
    std::tm utcTm{};
#ifdef _WIN32
    gmtime_s(&utcTm, &now);
#else
    gmtime_r(&now, &utcTm);
#endif
    std::ostringstream tsStream;
    tsStream << std::put_time(&utcTm, "%Y-%m-%dT%H:%M:%SZ");
    const std::string timestampUtc = tsStream.str();

    // 1. P01-P11 Spatial Fluence, Orthogonal Classifications & Dual H*(10) / H* Dosimetry Table
    {
        std::ofstream out(std::string(prefix.c_str()) + "_positions.csv");
        out << "pos_id,label,x_cm,y_cm,z_cm,radius_cm,"
            << "phi_total_per_Gy,mean_energy_MeV,"
            << "phi_uncollided_per_Gy,phi_room_scattered_per_Gy,"
            << "phi_thermal_per_Gy,phi_epithermal_per_Gy,phi_fast_per_Gy,"
            << "phi_room_scat_thermal_per_Gy,phi_room_scat_epithermal_per_Gy,phi_room_scat_fast_per_Gy,"
            << "phi_gamma_per_Gy,"
            << "Hstar10_mSv_per_Gy,Hstar_ICRU95_mSv_per_Gy,"
            << "Hstar10_uncollided_mSv_per_Gy,Hstar10_room_scattered_mSv_per_Gy,"
            << "Hstar10_thermal_mSv_per_Gy,Hstar10_epithermal_mSv_per_Gy,Hstar10_fast_mSv_per_Gy,"
            << "rel_stat_unc_stageB,rel_stat_unc_combined,scoring_events,step_count\n";

        G4cout << "\n================ ORCI STAGE B SPATIAL DOSIMETRY SUMMARY ================\n"
               << "  Gantry : " << std::fixed << std::setprecision(1) << meta.gantryAngleDeg
               << " deg | Concrete H : " << std::setprecision(2) << (100.0 * meta.concreteHFraction)
               << " wt% | Stage B N : " << meta.nStageBEvents
               << " | Stage A Src 1s : " << std::setprecision(1) << (100.0 * srcUnc) << "%\n"
               << "  Pos  Location               Phi [n/cm2/Gy]  H*(10) [mSv/Gy]  H*95 [mSv/Gy]  Uncol%  Th/Epi/Fast%   1s_B%\n";

        for (int i = 0; i < kNumPositions; ++i) {
            const auto& d = defs[i];
            const auto& a = fPos[i];

            // True per-event relative standard error of the mean for Stage B transport
            G4double relUncB = 0.0;
            if (a.totalFluence > 0.0 && a.scoringEvents > 0) {
                const G4double nN = static_cast<G4double>(std::max(1, meta.nStageBEvents));
                const G4double varSum = std::max(0.0, a.sumEventPhi2 - (a.totalFluence * a.totalFluence) / nN);
                relUncB = std::sqrt(varSum) / a.totalFluence;
                if (a.scoringEvents == 1) relUncB = 1.0;
            }
            const G4double relUncComb = (a.totalFluence > 0.0)
                ? std::sqrt(relUncB * relUncB + srcUnc * srcUnc)
                : 0.0;

            const G4double meanE = (a.totalFluence > 0.0) ? (a.fluenceEnergySum / a.totalFluence) : 0.0;

            const G4double phiTot   = a.totalFluence * invGy;
            const G4double phiUnc   = a.uncollidedFluence * invGy;
            const G4double phiRScat = a.roomScatteredFluence * invGy;
            const G4double phiTh    = a.thermalFluence * invGy;
            const G4double phiEpi   = a.epithermalFluence * invGy;
            const G4double phiFast  = a.fastFluence * invGy;
            const G4double phiRSTh  = a.roomScatThermalFluence * invGy;
            const G4double phiRSEpi = a.roomScatEpithermalFluence * invGy;
            const G4double phiRSFst = a.roomScatFastFluence * invGy;
            const G4double phiGam   = a.gammaFluence * invGy;

            const G4double h74Tot   = a.hStar10_pSv * 1e-9 * invGy;
            const G4double h95Tot   = a.hStarICRU95_pSv * 1e-9 * invGy;
            const G4double h74Unc   = a.hStar10Uncollided_pSv * 1e-9 * invGy;
            const G4double h74RScat = a.hStar10RoomScattered_pSv * 1e-9 * invGy;
            const G4double h74Th    = a.hStar10Thermal_pSv * 1e-9 * invGy;
            const G4double h74Epi   = a.hStar10Epithermal_pSv * 1e-9 * invGy;
            const G4double h74Fast  = a.hStar10Fast_pSv * 1e-9 * invGy;

            out << d.id << ",\"" << d.label << "\","
                << std::fixed << std::setprecision(1) << d.x_cm << "," << d.y_cm << "," << d.z_cm << "," << d.radius_cm << ","
                << std::scientific << std::setprecision(5)
                << phiTot << "," << meanE << ","
                << phiUnc << "," << phiRScat << ","
                << phiTh << "," << phiEpi << "," << phiFast << ","
                << phiRSTh << "," << phiRSEpi << "," << phiRSFst << ","
                << phiGam << ","
                << h74Tot << "," << h95Tot << ","
                << h74Unc << "," << h74RScat << ","
                << h74Th << "," << h74Epi << "," << h74Fast << ","
                << std::fixed << std::setprecision(4) << relUncB << "," << relUncComb << ","
                << a.scoringEvents << "," << a.stepCount << "\n";

            const G4double uncPct  = (a.totalFluence > 0.0) ? (100.0 * a.uncollidedFluence / a.totalFluence) : 0.0;
            const G4double thPct   = (a.totalFluence > 0.0) ? (100.0 * a.thermalFluence / a.totalFluence) : 0.0;
            const G4double epiPct  = (a.totalFluence > 0.0) ? (100.0 * a.epithermalFluence / a.totalFluence) : 0.0;
            const G4double fastPct = (a.totalFluence > 0.0) ? (100.0 * a.fastFluence / a.totalFluence) : 0.0;

            G4cout << "  " << d.id << "  " << std::left << std::setw(22) << d.label << std::right
                   << std::scientific << std::setprecision(2) << std::setw(12) << phiTot << "  "
                   << std::setw(14) << h74Tot << "  "
                   << std::setw(13) << h95Tot << "  "
                   << std::fixed << std::setprecision(0)
                   << std::setw(5) << uncPct << "%  "
                   << std::setw(3) << thPct << "/" << std::setw(2) << epiPct << "/" << std::setw(2) << fastPct << "%  "
                   << std::setprecision(1) << std::setw(5) << (100.0 * relUncB) << "%\n";
        }
        G4cout << "========================================================================\n" << G4endl;
    }

    // 2. 60-Bin Logarithmic Neutron Energy Spectra at P01-P11
    {
        std::ofstream out(std::string(prefix.c_str()) + "_spectra.csv");
        out << "bin_idx,E_low_MeV,E_high_MeV,E_mid_MeV";
        for (int i = 0; i < kNumPositions; ++i) out << "," << defs[i].id << "_phi_per_Gy";
        out << "\n";
        out << std::scientific << std::setprecision(5);

        for (int b = 0; b < kNBins; ++b) {
            const G4double eLo = BinEdgeMeV(b);
            const G4double eHi = BinEdgeMeV(b + 1);
            const G4double eMid = std::sqrt(eLo * eHi);
            out << b << "," << eLo << "," << eHi << "," << eMid;
            for (int i = 0; i < kNumPositions; ++i) {
                out << "," << (fPos[i].spectrum[b] * invGy);
            }
            out << "\n";
        }
    }

    // 3. 2D Horizontal Room Floorplan Map (isocentre plane z in [-25, +25] cm)
    {
        std::ofstream out(std::string(prefix.c_str()) + "_2d_map.csv");
        out << "x_cm,y_cm,phi_total_per_Gy,phi_fast_per_Gy,phi_thermal_per_Gy,Hstar10_mSv_per_Gy\n";
        out << std::scientific << std::setprecision(5);

        const G4double dx = (kGridXMax - kGridXMin) / kGridNx;
        const G4double dy = (kGridYMax - kGridYMin) / kGridNy;
        for (int iy = 0; iy < kGridNy; ++iy) {
            const G4double yc = kGridYMin + (iy + 0.5) * dy;
            for (int ix = 0; ix < kGridNx; ++ix) {
                const G4double xc = kGridXMin + (ix + 0.5) * dx;
                const int idx = iy * kGridNx + ix;
                out << std::fixed << std::setprecision(1) << xc << "," << yc << ","
                    << std::scientific << std::setprecision(5)
                    << (fGridTotal[idx] * invGy) << ","
                    << (fGridFast[idx] * invGy) << ","
                    << (fGridThermal[idx] * invGy) << ","
                    << (fGridHStar10[idx] * 1e-9 * invGy) << "\n";
            }
        }
    }

    // 4. Sampled 3D Time-Resolved Particle Trajectories inside the ORCI Vault & Maze
    {
        std::ofstream out(std::string(prefix.c_str()) + "_trajectories.csv");
        out << "track_id,pdg,x_cm,y_cm,z_cm,E_kin_MeV,t_ns,scattered,interaction\n";
        for (const auto& pt : fTrajPoints) {
            out << pt.trackId << "," << pt.pdg << ","
                << std::fixed << std::setprecision(2) << pt.x_cm << "," << pt.y_cm << "," << pt.z_cm << ","
                << std::scientific << std::setprecision(4) << pt.ekin_MeV << ","
                << std::scientific << std::setprecision(5) << pt.time_ns << ","
                << pt.scattered << "," << pt.interaction << "\n";
        }
    }

    // 5. Rich 3D Volumetric Grid JSON with total/scored/reliable voxel counts & uncertainty
    {
        const int totalVoxels = kGridNx * kGridNy * kVolNz;
        int scoredVoxels = 0;
        int reliableVoxels = 0;
        for (int k = 0; k < totalVoxels; ++k) {
            if (fVol3DPhiTotal[k] > 0.0) {
                scoredVoxels += 1;
                const G4double ru = std::sqrt(fVol3DSumW2[k]) / fVol3DPhiTotal[k];
                if (ru < 0.25 && fVol3DHits[k] >= 16) reliableVoxels += 1;
            }
        }

        const G4double dx = (kGridXMax - kGridXMin) / kGridNx;
        const G4double dy = (kGridYMax - kGridYMin) / kGridNy;
        const G4double dz = (kVolZMax - kVolZMin) / kVolNz;

        std::ofstream out(std::string(prefix.c_str()) + "_3d_volume.json");
        out << "{\"nx\":" << kGridNx << ",\"ny\":" << kGridNy << ",\"nz\":" << kVolNz
            << ",\"total_voxels\":" << totalVoxels
            << ",\"scored_voxels\":" << scoredVoxels
            << ",\"reliable_voxels\":" << reliableVoxels
            << ",\"voxel_size_cm\":[" << std::fixed << std::setprecision(1) << dx << "," << dy << "," << dz << "]"
            << ",\"xmin\":" << kGridXMin << ",\"xmax\":" << kGridXMax
            << ",\"ymin\":" << kGridYMin << ",\"ymax\":" << kGridYMax
            << ",\"zmin\":" << kVolZMin  << ",\"zmax\":" << kVolZMax
            << ",\"fields\":[\"ix\",\"iy\",\"iz\",\"hstar10\",\"phi_total\",\"phi_fast\",\"phi_thermal\",\"rel_unc\"]"
            << ",\"voxels\":[";
        bool first = true;
        for (int iz = 0; iz < kVolNz; ++iz) {
            for (int iy = 0; iy < kGridNy; ++iy) {
                for (int ix = 0; ix < kGridNx; ++ix) {
                    const int idx = (iz * kGridNy + iy) * kGridNx + ix;
                    const G4double phiT = fVol3DPhiTotal[idx] * invGy;
                    if (phiT <= 0.0) continue;
                    const G4double hVal  = fVol3DHStar10[idx] * 1e-9 * invGy;
                    const G4double phiF  = fVol3DPhiFast[idx] * invGy;
                    const G4double phiTh = fVol3DPhiThermal[idx] * invGy;
                    const G4double ru    = std::min(1.0, std::sqrt(fVol3DSumW2[idx]) / fVol3DPhiTotal[idx]);
                    if (!first) out << ",";
                    first = false;
                    out << "[" << ix << "," << iy << "," << iz << ","
                        << std::scientific << std::setprecision(2)
                        << hVal << "," << phiT << "," << phiF << "," << phiTh << ","
                        << std::fixed << std::setprecision(2) << ru << "]";
                }
            }
        }
        out << "]}\n";
    }

    // 6. Anthropomorphic Phantom Organ-Level Neutron Absorbed Dose CSV
    {
        static const char* kOrganNames[6] = {
            "Tumour Target (Isocentre)",
            "Lungs (Left + Right)",
            "Skeleton / Spine (Bone)",
            "Torso Soft Tissue",
            "Head / Brain",
            "Pelvis & Legs"
        };
        static const char* kOrganMats[6] = {
            "ORCI_SoftTissue_TS",
            "ORCI_Lung_TS",
            "ORCI_Bone_TS",
            "ORCI_SoftTissue_TS",
            "ORCI_SoftTissue_TS",
            "ORCI_SoftTissue_TS"
        };
        std::ofstream out(std::string(prefix.c_str()) + "_organ_doses.csv");
        out << "organ_id,organ_name,material,mass_kg,absorbed_dose_mGy_per_Gy,rel_stat_unc,hits\n";
        for (int o = 0; o < 6; ++o) {
            const G4double mKg = meta.organMassesKg[o];
            const G4double doseGyPerE = (mKg > 0.0) ? (fOrgans[o].edepJoules / mKg) : 0.0;
            const G4double dose_mGy_per_Gy = doseGyPerE * 1000.0 * invGy;
            const G4double ru = (fOrgans[o].edepJoules > 0.0)
                ? (std::sqrt(fOrgans[o].sumE2) / fOrgans[o].edepJoules)
                : 0.0;
            out << o << ",\"" << kOrganNames[o] << "\"," << kOrganMats[o] << ","
                << std::fixed << std::setprecision(3) << mKg << ","
                << std::scientific << std::setprecision(4) << dose_mGy_per_Gy << ","
                << std::fixed << std::setprecision(4) << ru << ","
                << fOrgans[o].hits << "\n";
        }
    }

    // 7. Comprehensive Run Metadata & Data Provenance JSON
    {
        const std::string runMode = (meta.nStageBEvents >= 60000) ? "Production"
                                  : (meta.nStageBEvents >= 20000) ? "Development" : "Preview";
        std::ofstream out(std::string(prefix.c_str()) + "_room_meta.json");
        out << "{\n"
            << "  \"geant4_version\": \"11.5.0 MT\",\n"
            << "  \"physics_list\": \"QGSP_BIC_HP + G4EmStandardPhysics_option4 + G4ThermalNeutrons S(alpha,beta)\",\n"
            << "  \"nuclear_data\": \"G4NDL4.7.1 + G4PARTICLEXS4.2 + PhotonEvaporation6.1.2 + RadioactiveDecay6.1.4\",\n"
            << "  \"run_timestamp_utc\": \"" << timestampUtc << "\",\n"
            << "  \"run_mode\": \"" << runMode << "\",\n"
            << "  \"phantom_mode\": \"" << meta.phantomMode << "\",\n"
            << "  \"phase_space_source\": \"" << meta.phaseSpacePrefix << "\",\n"
            << "  \"n_stageB_histories\": " << meta.nStageBEvents << ",\n"
            << "  \"n_stageA_primary_electrons\": " << meta.nStageAElectrons << ",\n"
            << "  \"n_stageA_phsp_records\": " << meta.nStageAPhspRecords << ",\n"
            << "  \"stageA_total_leaked_weight\": " << std::scientific << std::setprecision(6) << meta.stageATotalLeakedWeight << ",\n"
            << "  \"stageA_source_rel_unc\": " << std::fixed << std::setprecision(4) << meta.stageASourceRelUnc << ",\n"
            << "  \"stageA_iso_dose_Gy_per_e\": " << std::scientific << std::setprecision(6) << meta.stageAIsoDoseGyPerE << ",\n"
            << "  \"gantry_angle_deg\": " << std::fixed << std::setprecision(2) << meta.gantryAngleDeg << ",\n"
            << "  \"concrete_hydrogen_mass_fraction\": " << std::setprecision(4) << meta.concreteHFraction << ",\n"
            << "  \"icrp74_and_icru95_scored_in_geant4\": true,\n"
            << "  \"geometry_status\": \"baseline_estimate_pending_ORCI_TAEC_drawings\"\n"
            << "}\n";
    }
}

} // namespace orci
