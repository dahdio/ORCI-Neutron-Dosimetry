#ifndef ORCI_ROOM_SCORER_HH
#define ORCI_ROOM_SCORER_HH

#include "globals.hh"
#include <array>
#include <mutex>
#include <string>
#include <vector>

namespace orci {

// Scoring definitions for Stage B (ORCI Bunker P01-P11 + 2D/3D spatial fluence & dose grids)
struct ScoringPositionDef {
    std::string id;
    std::string label;
    G4double x_cm;
    G4double y_cm;
    G4double z_cm;
    G4double radius_cm;
    std::string purpose;
};

struct PositionAccumulator {
    // Total fluence & energy-weighted mean energy numerator
    G4double totalFluence = 0.0;       // [n / cm^2 / StageA_e-]
    G4double fluenceEnergySum = 0.0;   // sum(dPhi * E_MeV) for mean energy
    G4double gammaFluence = 0.0;       // Secondary capture gammas

    // ORTHOGONAL CLASSIFICATION A: Transport History (uncollided + roomScattered == total)
    G4double uncollidedFluence = 0.0;
    G4double roomScatteredFluence = 0.0;

    // ORTHOGONAL CLASSIFICATION B: Kinetic Energy Group (thermal + epithermal + fast == total)
    // Thermal: E < 0.5 eV | Epithermal: 0.5 eV <= E < 0.1 MeV | Fast: E >= 0.1 MeV
    G4double thermalFluence = 0.0;
    G4double epithermalFluence = 0.0;
    G4double fastFluence = 0.0;

    // CROSS-TABULATION (History x Energy): room-scattered subset by energy group
    G4double roomScatThermalFluence = 0.0;
    G4double roomScatEpithermalFluence = 0.0;
    G4double roomScatFastFluence = 0.0;

    // Legacy Operational Quantity: ICRP Publication 74 Table A.42 H*(10) [pSv / StageA_e-]
    G4double hStar10_pSv = 0.0;
    G4double hStar10Uncollided_pSv = 0.0;
    G4double hStar10RoomScattered_pSv = 0.0;
    G4double hStar10Thermal_pSv = 0.0;
    G4double hStar10Epithermal_pSv = 0.0;
    G4double hStar10Fast_pSv = 0.0;

    // Updated Operational Quantity: ICRU Report 95 (2020) Ambient Dose H* [pSv / StageA_e-]
    G4double hStarICRU95_pSv = 0.0;

    // True per-history variance tracking (eliminates multi-step correlation bias)
    G4double sumEventPhi2 = 0.0;
    G4double curEventPhi = 0.0;
    G4int    lastEventId = -1;
    G4int    scoringEvents = 0;
    G4int    stepCount = 0;

    static constexpr int kNBins = 60; // Log-spaced 1e-9 MeV to 15 MeV
    std::array<G4double, kNBins> spectrum{};

    void FlushCurrentEvent() {
        if (lastEventId >= 0 && curEventPhi > 0.0) {
            sumEventPhi2 += curEventPhi * curEventPhi;
            scoringEvents += 1;
            curEventPhi = 0.0;
        }
        lastEventId = -1;
    }
};

struct TrajectoryPoint {
    G4int trackId;
    G4int pdg;          // 2112 = neutron, 22 = capture gamma, 11 = e-
    G4double x_cm;
    G4double y_cm;
    G4double z_cm;
    G4double ekin_MeV;
    G4double time_ns;   // Exact Geant4 global simulation time [ns]
    G4int scattered;    // 0 = uncollided, 1 = room-scattered
    G4int interaction;  // 0 = init/transport, 1 = scatter, 2 = nCapture/absorption
};

struct OrganAccumulator {
    G4double edepJoules = 0.0; // Weighted energy deposition [J / StageA_e-]
    G4double sumE2 = 0.0;
    G4int    hits = 0;
};

struct StageBRunMetadata {
    G4int nStageBEvents = 0;
    G4int nStageAElectrons = 1;
    G4int nStageAPhspRecords = 0;
    G4double stageATotalLeakedWeight = 0.0;
    G4double stageASourceRelUnc = 0.0;
    G4double stageAIsoDoseGyPerE = 0.0;
    G4double gantryAngleDeg = 0.0;
    G4double concreteHFraction = 0.01;
    G4String phaseSpacePrefix;
    G4String phantomMode = "anthro";
    std::array<G4double, 6> organMassesKg{};
};

class RoomScorer {
public:
    static constexpr int kNumPositions = 11; // P01..P11
    static constexpr int kNBins = PositionAccumulator::kNBins;
    static constexpr G4double kEMinMeV = 1.0e-9;
    static constexpr G4double kEMaxMeV = 15.0;

    // 2D horizontal grid at isocentre plane (z in [-25, +25] cm): 25 cm x 25 cm cells
    static constexpr int kGridNx = 48;
    static constexpr int kGridNy = 32;
    static constexpr G4double kGridXMin = -750.0; // cm
    static constexpr G4double kGridXMax = +450.0; // cm
    static constexpr G4double kGridYMin = -400.0; // cm
    static constexpr G4double kGridYMax = +400.0; // cm
    static constexpr G4double kGridZHalf = 25.0;  // cm (50 cm slab thickness)

    // 3D volumetric grid covering floor-to-ceiling & concrete walls (25 cm cubic voxels)
    // x in [-750,+450] (48), y in [-400,+400] (32), z in [-140,+210] (14) => 21,504 voxels
    static constexpr int kVolNz = 14;
    static constexpr G4double kVolZMin = -140.0;  // cm
    static constexpr G4double kVolZMax = +210.0;  // cm

    static const std::vector<ScoringPositionDef>& Positions();
    static G4double ICRP74_hStar10_pSvCm2(G4double energyMeV);
    static G4double ICRU95_hStar_pSvCm2(G4double energyMeV);
    static int EnergyBin(G4double energyMeV);
    static G4double BinEdgeMeV(int edgeIdx);

    RoomScorer();
    void Reset();

    // Thread-local accumulation
    void ScoreSphereStep(int posIdx,
                         G4int eventId,
                         G4double stepLenCm,
                         G4double sphereVolCm3,
                         G4double ekinMeV,
                         G4double weight,
                         G4bool isNeutron,
                         G4bool hasScattered);

    void ScoreGridStep(G4double xCm,
                       G4double yCm,
                       G4double zCm,
                       G4double stepLenCm,
                       G4double ekinMeV,
                       G4double weight);

    void ScoreOrganEdep(int organIdx, G4double edepJoules, G4double weight);

    void RecordTrajectoryPoint(G4int trackId,
                               G4int pdg,
                               G4double xCm,
                               G4double yCm,
                               G4double zCm,
                               G4double ekinMeV,
                               G4double timeNs,
                               G4bool scattered,
                               G4int interaction);

    void FinalizeThread();

    // Thread-safe merge into master scorer
    void MergeFrom(RoomScorer& other);

    // Export CSV & JSON outputs normalized per Stage A primary electron and per Gy at isocentre
    void WriteOutputs(const G4String& prefix, const StageBRunMetadata& meta) const;

private:
    std::array<PositionAccumulator, kNumPositions> fPos{};
    std::array<OrganAccumulator, 6> fOrgans{};
    std::vector<G4double> fGridTotal;
    std::vector<G4double> fGridFast;
    std::vector<G4double> fGridThermal;
    std::vector<G4double> fGridHStar10;

    // 3D Volumetric Grid (21,504 voxels) with per-voxel uncertainty & energy bands
    std::vector<G4double> fVol3DPhiTotal;
    std::vector<G4double> fVol3DPhiFast;
    std::vector<G4double> fVol3DPhiThermal;
    std::vector<G4double> fVol3DHStar10;
    std::vector<G4double> fVol3DSumW2;
    std::vector<G4int>    fVol3DHits;

    std::vector<TrajectoryPoint> fTrajPoints;

    static std::mutex sMergeMutex;
};

} // namespace orci

#endif // ORCI_ROOM_SCORER_HH
